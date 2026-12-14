"""Transient positions only. PostgreSQL remains authoritative for every run."""
import hashlib
import json
import math
import os
import re
import time
from functools import lru_cache
from urllib.parse import urlsplit
import redis

# All keys for one deployment use one cluster slot. The index is ordered by
# distance; remove expired members in bounded batches even in a busy zone.
NEAR = """
local z, expiry, me = KEYS[1], KEYS[2], KEYS[3]
local now, dist = tonumber(ARGV[1]), tonumber(ARGV[2])
local stale = redis.call('ZRANGEBYSCORE',expiry,'-inf',now-4,'LIMIT',0,32)
if #stale>0 then
 redis.call('ZREM',z,unpack(stale))
 redis.call('ZREM',expiry,unpack(stale))
end
redis.call('SET',me,ARGV[3],'EX',5)
redis.call('ZADD',z,dist,me)
redis.call('ZADD',expiry,now,me)
redis.call('EXPIRE',z,12)
redis.call('EXPIRE',expiry,12)
local out={}
local function take(keys)
 for _,k in ipairs(keys) do
  if k~=me then
   local val=redis.call('GET',k)
   if val then table.insert(out,val) end
  end
 end
end
take(redis.call('ZRANGEBYSCORE',z,dist,dist+76,'LIMIT',0,10))
take(redis.call('ZREVRANGEBYSCORE',z,'('..dist,dist-12,'LIMIT',0,10))
return out
"""
@lru_cache(maxsize=1)
def backend():
    url=os.getenv('ADANA_REDIS_URL')
    if not url:return None
    parsed=urlsplit(url)
    if parsed.scheme!='rediss' and not (parsed.scheme=='redis' and parsed.hostname in ('localhost','127.0.0.1','::1')):
        raise ValueError('Remote Redis requires TLS')
    client=redis.Redis.from_url(url,decode_responses=True,socket_connect_timeout=.35,
        socket_timeout=.25,max_connections=32,retry_on_timeout=False)
    return client,client.register_script(NEAR)

def prefix():
    scope=os.getenv('VERCEL_ENV','local')+':'+os.getenv('VERCEL_PROJECT_ID','adana')
    return 'ak:{'+hashlib.sha256(scope.encode()).hexdigest()[:16]+'}:'

retry_after=0
def cached(fn):
    global retry_after
    if time.monotonic()<retry_after:return None
    try:
        store=backend()
        if store:return fn(*store)
    except (redis.RedisError,ValueError,OSError,TypeError,KeyError):
        retry_after=time.monotonic()+10
        print('presence: Redis unavailable, SQL fallback for 10s',flush=True)
    return None

def cleanup(run):
    cached(lambda client,_:client.delete(prefix()+'run:'+run))

def opponent(run):
    if not run:return None
    val=cached(lambda client,_:client.get(prefix()+'run:'+run))
    return json.loads(val) if val else None

def resolve(db,key,d,now):
    run=d['run']
    if not isinstance(run,str) or not re.fullmatch('[a-f0-9]{32}',run):raise ValueError('Geçersiz koşu.')
    # Device binding, ownership, active hero and optional opponent in a single round trip.
    row=db.execute("""SELECT u.player,u.started,u.done,r.hero,p.name,COALESCE(o.jersey,p.jersey),
        e.legend,e.room,b.run,q.name,b.hero,b.legend,b.distance
        FROM runs u JOIN players p ON p.id=u.player JOIN races r ON r.run=u.id
        LEFT JOIN entries e ON e.run=u.id
        LEFT JOIN outfits o ON o.player=p.id AND o.hero=r.hero
        LEFT JOIN LATERAL (
          SELECT t.run,t.player,v.hero,t.legend,s.distance FROM entries t
          JOIN races v ON v.run=t.run LEFT JOIN results s ON s.run=t.run
          WHERE t.room=e.room AND t.player<>u.player LIMIT 1
        ) b ON TRUE LEFT JOIN players q ON q.id=b.player
        WHERE u.id=? AND u.player=COALESCE((SELECT player FROM player_devices WHERE device=?),?)""",
        (run,key,key)).fetchone()
    if not row:raise ValueError('Koşu bulunamadı.')
    key,start,done,hero,name,jersey,legend,room,rid,rname,rhero,rlegend,score=row
    if done:return None
    dist,lane,height=float(d['dist']),float(d['lane']),float(d.get('height',0))
    zone=int(d.get('zone',0))
    if not math.isfinite(dist) or not 0<=dist<=(now-start+3)*39:raise ValueError('Geçersiz mesafe.')
    if not -1<=lane<=1 or hero!=int(d['hero']) or not 0<=height<=6 or not 0<=zone<=16:
        raise ValueError('Geçersiz konum.')
    if bool(room)!=bool(d.get('duel')):raise ValueError('Geçersiz yarış türü.')
    public=dict(id=run,name=name,hero=hero,jersey=jersey,legend=legend,dist=dist,lane=lane,height=height)
    rival=dict(id=rid,name=rname,hero=rhero,legend=rlegend,score=score) if rid else {}
    return key,public,zone,room,rival

def redis_live(state,now):
    key,p,zone,room,rival=state
    def exchange(client,script):
        base=prefix()
        if room:
            pipe=client.pipeline(transaction=False)
            pipe.setex(base+'run:'+p['id'],8,json.dumps([now,p['dist'],p['lane'],p['height']]))
            if rival:pipe.get(base+'run:'+rival['id'])
            result=pipe.execute()
            if not rival:return {}
            pos=json.loads(result[1]) if result[1] else None
            return duel_view(rival,pos,now)
        group=base+'zone:'+str(zone)
        me=base+'p:'+hashlib.sha256(key.encode()).hexdigest()
        values=script(keys=[group,group+':time',me],args=[now,p['dist'],json.dumps([now,zone,p])])
        peers=[v for stamp,z,v in map(json.loads,values)
               if z==zone and now-stamp<4 and -12<=v['dist']-p['dist']<=76]
        return sorted(peers,key=lambda v:abs(v['dist']-p['dist']))[:6]
    return cached(exchange)

def duel_view(rival,pos,now):
    stamp,dist,lane,height=pos or (None,None,None,None)
    return dict(rival,delay=max(0,now-stamp) if stamp else 0,
        dist=dist if stamp and now-stamp<5 and rival['score'] is None else None,lane=lane,height=height)

def sql_live(db,state,now):
    key,p,zone,room,rival=state
    # Data-modifying CTEs execute once. The outer query only reads other players.
    sql="""WITH pos AS (
      INSERT INTO presence VALUES(?,?,?,?,?,?) ON CONFLICT(player) DO UPDATE SET
      run=excluded.run,updated=excluded.updated,distance=excluded.distance,lane=excluded.lane,hero=excluded.hero
      WHERE presence.updated<=excluded.updated
    ), loc AS (INSERT INTO locations VALUES(?,?,?) ON CONFLICT(player) DO UPDATE SET
      zone=excluded.zone,height=excluded.height) """
    dist=p['dist']
    params=(key,p['id'],now,dist,p['lane'],p['hero'],key,zone,p['height'])
    if room:
        pos=db.execute(sql+"""SELECT q.updated,q.distance,q.lane,l.height FROM presence q
          LEFT JOIN locations l ON l.player=q.player WHERE q.run=?""",params+(rival.get('id'),)).fetchone()
        return duel_view(rival,pos,now) if rival else {}
    rows=db.execute(sql+"""SELECT q.run,p.name,q.distance,q.lane,q.hero,COALESCE(o.jersey,p.jersey),q.height,q.legend
      FROM (SELECT a.*,l.height,e.legend FROM presence a JOIN locations l ON l.player=a.player
       LEFT JOIN entries e ON e.run=a.run WHERE e.room IS NULL AND l.zone=? AND a.player<>?
       AND a.updated>? AND a.distance BETWEEN ? AND ? ORDER BY abs(a.distance-?) LIMIT 6) q
      JOIN players p ON p.id=q.player LEFT JOIN outfits o ON o.player=q.player AND o.hero=q.hero
      ORDER BY abs(q.distance-?)""",params+(zone,key,now-4,dist-12,dist+76,dist,dist))
    return [dict(id=r,name=n,dist=x,lane=l,hero=h,jersey=j,height=y,legend=g) for r,n,x,l,h,j,y,g in rows]

def live(pool,adapter,key,data):
    now=time.time()
    with pool.connection() as conn:
        db=adapter(conn)
        state=resolve(db,key,data,now)
        if not state:return []
        if not os.getenv('ADANA_REDIS_URL') or time.monotonic()<retry_after:
            return sql_live(db,state,now)
    # Do not occupy a PostgreSQL connection while waiting on Redis.
    result=redis_live(state,now)
    if result is not None:return result
    with pool.connection() as conn:return sql_live(adapter(conn),state,now)
