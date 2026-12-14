"""Paced, loopback-only WSGI benchmark. Start an empty disposable DB on 55482."""
import os,sys,io,time,json,hashlib,uuid,statistics
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
if os.getenv('ADANA_TEST_DB')!='temporary':raise SystemExit('Disposable DB required')
os.environ['DATABASE_URL']='postgresql://postgres@127.0.0.1:55482/postgres'
os.environ.pop('ADANA_REDIS_URL',None)
if '--redis' in sys.argv:os.environ['ADANA_REDIS_URL']='redis://127.0.0.1:56382/14'
from api import game
from psycopg_pool import ConnectionPool
import gamecore
long_run="--sustain" in sys.argv
schema='load'+uuid.uuid4().hex[:10]
def load(n,duel):
    interval=(.57 if '--legacy' in sys.argv else 2.85 if '--far' in sys.argv else 1.71) if duel else 1.71
    rounds=round(30/interval) if long_run else 3
    def request(i,deadline,repeat):
        body=json.dumps(dict(run=runs[i],hero=0,lane=0,dist=i%40,zone=0,duel=duel)).encode()
        env=dict(REQUEST_METHOD='POST',CONTENT_TYPE='application/json',CONTENT_LENGTH=str(len(body)),
                 HTTP_AUTHORIZATION='Bearer '+tokens[i],QUERY_STRING='action=live')
        env['wsgi.input']=io.BytesIO(body)
        status=[]
        reply=json.loads(game.app(env,lambda s,h:status.append(s))[0])
        ok=status[0]=='200 OK' and isinstance(reply,dict if duel else list)
        if duel:ok=ok and reply.get('id')==runs[i^1] and (not repeat or reply.get('dist') is not None)
        return time.monotonic()-deadline,ok
    with ThreadPoolExecutor(max_workers=24) as threads:
        start=time.monotonic()
        tasks=[]
        for j in range(n*rounds):
            deadline=start+j*interval/n
            time.sleep(max(0,deadline-time.monotonic()))
            tasks.append(threads.submit(request,j%n+(1000 if duel else 0),deadline,j>=n))
        results=[f.result() for f in tasks]
    latency=sorted(t for t,_ in results)
    print(json.dumps(dict(interval=interval,players=n,duel=duel,total=len(results),errors=sum(not ok for _,ok in results),
        late=sum(t>3.5 for t in latency),p50=round(statistics.median(latency)*1000,1),
        p95=round(latency[int(.95*len(latency))]*1000,1),seconds=round(time.monotonic()-start,2))),flush=True)
if __name__=='__main__':
    import psycopg
    url=os.environ['DATABASE_URL']
    tokens=[uuid.uuid4().hex+uuid.uuid4().hex for _ in range(2000)]
    keys=[hashlib.sha256(t.encode()).hexdigest() for t in tokens]
    runs=[uuid.uuid4().hex for _ in keys]
    with psycopg.connect(url,autocommit=True) as db:
        db.execute('CREATE SCHEMA '+schema)
        db.execute('SET search_path TO '+schema)
        for q in gamecore.SCHEMA.split(';'):
            if q.strip():db.execute(q)
        db.execute("""CREATE TABLE load_sample AS SELECT a.k,a.r,a.i FROM unnest(%s::text[],%s::text[]) WITH ORDINALITY AS a(k,r,i)""",(keys,runs))
        db.execute("INSERT INTO players(id,name,named) SELECT k,'Test'||i,1 FROM load_sample")
        db.execute("INSERT INTO runs SELECT r,k,%s,0 FROM load_sample",(time.time()-12,))
        db.execute("INSERT INTO races(run,seed,hero) SELECT r,10,0 FROM load_sample")
        db.execute("INSERT INTO entries SELECT r,k,CASE WHEN i>1000 THEN 'D'||((i-1)/2) END,0,'' FROM load_sample")
        db.execute("ANALYZE")
    def setup(c):
        c.execute('SET search_path TO '+schema)
        c.commit()
    with ConnectionPool(url,min_size=1,max_size=3,configure=setup,kwargs=dict(prepare_threshold=None),timeout=7) as pool:
        game._pool=pool
        for duel in ([True] if '--duel' in sys.argv else [False,True]):
            for n in ([1000] if long_run else [50,100,250,500,1000]):load(n,duel)
    with psycopg.connect(url,autocommit=True) as db:
        if '--redis' in sys.argv:
            assert db.execute('SELECT count(*) FROM '+schema+'.presence').fetchone()[0]==0, 'unexpected fallback'
        db.execute('DROP SCHEMA '+schema+' CASCADE')
        db.execute('RESET search_path')
