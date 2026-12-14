"""Shared rules for the local game and the Vercel API."""
import hashlib
import json
import math
import re
import secrets
import time
import unicodedata

# Listed in lira. Wallet balances and API prices use 50-kuruş coins.
SHOP_TL = {
    "scarf": 30, "pack": 70, "demir": 120, "adanaspor": 120,
    "cap01": 60, "flowers": 60, "samovar": 85, "wings": 110, "pepper": 90,
}
HERO_TL = {0: 0, 1: 120, 2: 210, 3: 420, 4: 300}
SHOP = {item: tl * 2 for item, tl in SHOP_TL.items()}
HEROES = {hero: tl * 2 for hero, tl in HERO_TL.items()}
SPECIAL = {"cap01":0, "flowers":1, "samovar":2, "wings":3, "pepper":4}
RANKS = ("Çaylak", "Mahalle Çocuğu", "Delikanlı", "Mahalle Abisi", "Adana Efsanesi")

SCHEMA = """
CREATE TABLE IF NOT EXISTS campaigns(kind TEXT PRIMARY KEY,label TEXT,expires DOUBLE PRECISION);
CREATE TABLE IF NOT EXISTS reviewed(run TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS ig_visits(player TEXT,day INTEGER,PRIMARY KEY(player,day));
CREATE TABLE IF NOT EXISTS schools(player TEXT,week INTEGER,school INTEGER,PRIMARY KEY(player,week));
CREATE TABLE IF NOT EXISTS submissions(player TEXT PRIMARY KEY,ref TEXT UNIQUE,handle TEXT,photo TEXT,hero INTEGER,created DOUBLE PRECISION,status TEXT);
CREATE TABLE IF NOT EXISTS garage(player TEXT PRIMARY KEY,plate TEXT,paint TEXT);
CREATE TABLE IF NOT EXISTS promos(code TEXT PRIMARY KEY,reward TEXT,expires DOUBLE PRECISION,remaining INTEGER);
CREATE TABLE IF NOT EXISTS promo_claims(player TEXT,code TEXT,PRIMARY KEY(player,code));
CREATE TABLE IF NOT EXISTS players(
 id TEXT PRIMARY KEY,name TEXT NOT NULL,coins INTEGER DEFAULT 0,best INTEGER DEFAULT 0,
 owned TEXT DEFAULT '[]',equipped TEXT DEFAULT '',xp INTEGER DEFAULT 0,named INTEGER DEFAULT 0,
 hero INTEGER DEFAULT 0,jersey TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS access_codes(
 player TEXT NOT NULL REFERENCES players(id),kind TEXT NOT NULL,digest TEXT UNIQUE NOT NULL,
 expires DOUBLE PRECISION,PRIMARY KEY(player,kind));
CREATE TABLE IF NOT EXISTS player_devices(
 device TEXT PRIMARY KEY,player TEXT NOT NULL REFERENCES players(id));
CREATE TABLE IF NOT EXISTS outfits(player TEXT,hero INTEGER,accessory TEXT,jersey TEXT,PRIMARY KEY(player,hero));
CREATE TABLE IF NOT EXISTS races(run TEXT PRIMARY KEY,seed BIGINT,hero INTEGER,trace TEXT,version INTEGER DEFAULT 1,
 distance INTEGER DEFAULT 0,turns TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS runs(id TEXT PRIMARY KEY,player TEXT,started DOUBLE PRECISION,done INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS locations(player TEXT PRIMARY KEY,zone INTEGER,height DOUBLE PRECISION DEFAULT 0);
CREATE TABLE IF NOT EXISTS presence(player TEXT PRIMARY KEY,run TEXT,updated DOUBLE PRECISION,distance DOUBLE PRECISION,lane DOUBLE PRECISION,hero INTEGER);
CREATE TABLE IF NOT EXISTS districts(player TEXT,week INTEGER,district INTEGER,PRIMARY KEY(player,week));
CREATE TABLE IF NOT EXISTS duels(code TEXT PRIMARY KEY,host TEXT,guest TEXT,created DOUBLE PRECISION,kickoff DOUBLE PRECISION,seed BIGINT);
CREATE TABLE IF NOT EXISTS legends(player TEXT PRIMARY KEY,slug TEXT);
CREATE TABLE IF NOT EXISTS entries(run TEXT PRIMARY KEY,player TEXT,room TEXT,daily INTEGER,legend TEXT,UNIQUE(room,player));
CREATE TABLE IF NOT EXISTS results(run TEXT PRIMARY KEY,player TEXT,day INTEGER,week INTEGER,daily INTEGER,distance INTEGER,hero INTEGER,legend TEXT);
CREATE INDEX IF NOT EXISTS week_scores ON results(week,player,distance DESC);
CREATE INDEX IF NOT EXISTS daily_scores ON results(day,daily,player,distance DESC);
CREATE INDEX IF NOT EXISTS players_top ON players(best DESC,name,id) WHERE best>0 AND named=1;
CREATE INDEX IF NOT EXISTS nearby ON presence(updated,distance);
CREATE INDEX IF NOT EXISTS runs_player ON runs(player,started);
CREATE UNIQUE INDEX IF NOT EXISTS garage_plate_unique ON garage(plate);
"""

DISTRICTS = ("Seyhan", "Yüreğir", "Çukurova", "Sarıçam", "Ceyhan","Kozan","Aladağ","Feke","İmamoğlu","Karaisalı","Karataş","Pozantı","Saimbeyli","Tufanbeyli","Yumurtalık")
# The two bonus runners share skeletons and apparel with their base characters.
LEGENDS = {"efe": (0, 0), "pilot": (0, 650), "farmer": (2, 1250)}

def calendar(now):
    day = int((now + 10800) // 86400)
    return day, day - (day + 3) % 7  # Istanbul, Monday

def board_rows(db,tag,fetch):
    return db.snapshot(tag,fetch) if hasattr(db,'snapshot') else tuple(fetch())

def tops(db, key, day, week, daily=False, limit=50):
    col, period = ("day", day) if daily else ("week", week)
    cond = " AND daily=1" if daily else ""
    rows = board_rows(db,(col,period,limit),lambda: db.execute(f"""SELECT p.name,s.distance,s.hero,s.legend,s.player FROM
        (SELECT a.*,ROW_NUMBER() OVER(PARTITION BY player ORDER BY distance DESC,run) AS n
         FROM results a WHERE {col}=? AND distance>0{cond}) s JOIN players p ON p.id=s.player
        WHERE s.n=1 ORDER BY s.distance DESC,p.name,p.id LIMIT ?""", (period,limit)))
    return [dict(name=name,best=m,hero=h,legend=l,place=i,me=me==key)
            for i,(name,m,h,l,me) in enumerate(rows,1)]

def season(db,key,now):
    day,week = calendar(now)
    selection = db.execute("SELECT district FROM districts WHERE player=? AND week=?", (key,week)).fetchone()
    teams=teams_for(db,week)
    return dict(selected=selection[0] if selection else None,teams=teams,
        daily=tops(db,key,day,week,True),weekly=tops(db,key,day,week),day=day,week=week)

def poll_room(db,device,code,now):
    if not isinstance(code,str) or not re.fullmatch('[A-F0-9]{8}',code):
        raise ValueError("Düello kodu 8 karakter olmalı.")
    row=db.execute("""WITH viewer AS (SELECT COALESCE(
        (SELECT player FROM player_devices WHERE device=?),?) AS id)
        SELECT d.created,d.kickoff,d.guest,p.name,s.distance,q.distance,q.updated,e.run
        FROM duels d JOIN viewer v ON v.id=d.host OR v.id=d.guest
        JOIN players me ON me.id=v.id AND me.named=1
        LEFT JOIN players p ON p.id=CASE WHEN v.id=d.host THEN d.guest ELSE d.host END
        LEFT JOIN entries e ON e.player=p.id AND e.room=d.code
        LEFT JOIN results s ON s.run=e.run
        LEFT JOIN presence q ON q.player=p.id AND q.run=e.run
        WHERE d.code=?""",(device,device,code)).fetchone()
    if not row or now-row[0]>(3600 if row[2] else 600):
        raise ValueError("Oda kapalı veya süresi doldu.")
    _,kickoff,_,name,score,distance,updated,rid=row
    result=dict(code=code,wait=kickoff-now if kickoff else None,opponent=name,
                ready=bool(rid),score=score,live=distance if updated and now-updated<8 else None)
    if rid and getattr(db,"cache_presence",False):result["_peer"]=rid
    return result

def room(db,key,d,now):
    op=d.get('op')
    if op=='new':
        db.execute("DELETE FROM duels WHERE created<? OR (host=? AND guest IS NULL)",(now-86400,key))
        code=secrets.token_hex(4).upper()
        db.execute("INSERT INTO duels(code,host,created,seed) VALUES(?,?,?,?)",(code,key,now,secrets.randbits(31)))
    else:
        code=d.get('code')
        if not isinstance(code,str) or not re.fullmatch('[A-F0-9]{8}',code):
            raise ValueError("Düello kodu 8 karakter olmalı.")
    suffix=" FOR UPDATE" if getattr(db,"postgres",False) else ""
    r=db.execute("SELECT host,guest,created,kickoff,seed FROM duels WHERE code=?"+suffix,(code,)).fetchone()
    if not r or now-r[2]>(3600 if r[1] else 600): raise ValueError("Oda kapalı veya süresi doldu.")
    host,guest,created,kickoff,seed=r
    if op=='join' and key==host:raise ValueError('Kendi odana katılamazsın. Kodu arkadaşına gönder.')
    if op=='join' and not guest:
        guest=key
        kickoff=now+5
        db.execute("UPDATE duels SET guest=?,kickoff=? WHERE code=?",(guest,kickoff,code))
    if key not in (host,guest): raise ValueError("Oda dolu.")
    if op=='cancel' and (not kickoff or now<kickoff):
        db.execute("DELETE FROM duels WHERE code=?",(code,))
        return {}
    if op=='start':
        if not guest or now>kickoff+3: raise ValueError("Başlangıç kaçtı. Yeni düello oluştur.")
        if db.execute("SELECT 1 FROM entries WHERE room=? AND player=?",(code,key)).fetchone():
            raise ValueError("Düello başlamış.")
        return seed,kickoff
    rival=guest if host==key else host
    other=None
    if rival:
        other=db.execute("""SELECT p.name,s.distance,q.distance,q.updated,e.run FROM players p
            LEFT JOIN entries e ON e.player=p.id AND e.room=?
            LEFT JOIN results s ON s.run=e.run LEFT JOIN presence q ON q.run=e.run
            WHERE p.id=?""",(code,rival)).fetchone()
    response=dict(code=code,wait=None if not kickoff else kickoff-now,
        opponent=other[0] if other else None,score=other[1] if other else None,
        live=other[2] if other and other[3] and now-other[3]<8 else None)
    if getattr(db,"cache_presence",False) and other:response["_peer"]=other[4]
    return response


def identity(value):
    if not re.fullmatch(r'Bearer [a-f0-9]{64}',value):
        raise ValueError('Oyuncu kimliği eksik.')
    return value[7:]

def ranking(db,key):
    # The private player identifier never leaves the server.
    rows = board_rows(db,"general",lambda: db.execute("""SELECT name,best,id FROM players
            WHERE best>0 AND named=1 ORDER BY best DESC,name,id LIMIT 50"""))
    scores = [dict(place=i,name=n,best=b,me=m==key) for i,(n,b,m) in enumerate(rows,1)]
    if len(rows)==50 and not any(r['me'] for r in scores):
        n,b=db.execute("SELECT name,best FROM players WHERE id=?",(key,)).fetchone()
        if b>0:
            pos=db.execute("""SELECT count(*)+1 FROM players WHERE named=1 AND best>0 AND
                (best>? OR (best=? AND (name<? OR (name=? AND id<?))))""",(b,b,n,n,key)).fetchone()[0]
            scores.append(dict(place=pos,name=n,best=b,me=True))
    return scores

PLATE_PRICE = 1000  # 500 TL in 50-kuruş units

def random_plate():
    letters = ''.join(secrets.choice('ABCDEFGHJKLMNPRSTUVYZ') for _ in range(3))
    return f'01 {letters} {secrets.randbelow(9000)+1000}'

def migrate_plates(db):
    # Original garage rows have no creation time. Keep one stable owner per plate.
    duplicates = db.execute("""SELECT player FROM (
        SELECT player,plate,ROW_NUMBER() OVER(PARTITION BY plate ORDER BY player) AS rn
        FROM garage) ranked WHERE rn>1 OR plate IS NULL""").fetchall()
    for (player,) in duplicates:
        while True:
            plate = random_plate()
            if not db.execute("SELECT 1 FROM garage WHERE plate=?",(plate,)).fetchone():
                db.execute("UPDATE garage SET plate=? WHERE player=?",(plate,player))
                break

def player_car(db,key):
    for _ in range(12):
        car=db.execute("SELECT plate,paint FROM garage WHERE player=?",(key,)).fetchone()
        if car:return car
        plate=random_plate()
        if db.execute("INSERT INTO garage(player,plate,paint) VALUES(?,?,'cream') ON CONFLICT DO NOTHING",
                      (key,plate)).rowcount:
            return plate,'cream'
    raise ValueError('Plaka oluşturulamadı. Tekrar dene.')

def profile(db, key):
    name, coins, best, owned, equipped, named, hero, jersey, xp = db.execute(
        "SELECT name, coins, best, owned, equipped, named, hero, jersey, xp FROM players WHERE id=?", (key,)).fetchone()
    outfits = [dict(equipped=equipped, jersey=jersey) for _ in HEROES]
    for i, acc, kit in db.execute("SELECT hero,accessory,jersey FROM outfits WHERE player=?", (key,)):
        outfits[i] = dict(equipped=acc, jersey=kit)
    equipped, jersey = outfits[hero]["equipped"], outfits[hero]["jersey"]
    legend=db.execute("SELECT slug FROM legends WHERE player=?",(key,)).fetchone()
    district=db.execute("SELECT district FROM districts WHERE player=? AND week=?",(key,calendar(time.time())[1])).fetchone()
    car=player_car(db,key)
    return dict(car=dict(plate=car[0],paint=car[1],platePrice=PLATE_PRICE),district=DISTRICTS[district[0]] if district else "",legend=legend[0] if legend else '',unlocks={k:m for k,(h,m) in LEGENDS.items()},outfits=outfits, xp=xp, rank=RANKS[min(4,xp//1000)], name=name, coins=coins, best=best, owned=json.loads(owned), equipped=equipped, jersey=jersey, prices=SHOP, named=bool(named), hero=hero, heroPrices=HEROES)

def trace_json(trace, distance):
    if not isinstance(trace,list) or len(trace)>1800:
        raise ValueError("Geçersiz yarış kaydı.")
    last_time = last_pos = -1
    for sample in trace:
        if not isinstance(sample,list) or len(sample) not in (5,6) or not all(type(n) is int for n in sample):
            raise ValueError("Geçersiz yarış noktası.")
        t,pos,lane,jump,slide = sample[:5]
        if len(sample)==6 and not 0<=sample[5]<=600: raise ValueError("Geçersiz yükseklik.")
        if not (last_time<=t<=max(4000,distance*2) and last_pos<=pos<=distance*10+10 and abs(lane)<=100 and 0<=jump<=78 and 0<=slide<=80):
            raise ValueError("Geçersiz yarış konumu.")
        last_time,last_pos=t,pos
    return json.dumps(trace,separators=(",",":"))

def purchase(db, key, player, unlock, price, quoted):
    if unlock in player["owned"]:
        return
    # An older tab may still show the former price or a free character.
    if type(quoted) is not int or quoted != price:
        raise ValueError("Fiyat değişti. Sayfayı yenile.")
    if player["coins"] < price:
        raise ValueError("Bakiye yetersiz.")
    db.execute("UPDATE players SET coins=coins-?,owned=? WHERE id=?",
               (price, json.dumps(player["owned"] + [unlock]), key))

# Codes are independent of the original device credential. Only their hashes persist.
CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"

def code_hash(code):
    return hashlib.sha256(code.encode("ascii")).hexdigest()

def issue_code(db, key, kind, now):
    if kind not in ("backup", "transfer"):
        raise ValueError("Geçersiz kod türü.")
    if not db.execute("SELECT named FROM players WHERE id=?", (key,)).fetchone()[0]:
        raise ValueError("Önce oyuncu adını gir.")
    length = 16 if kind == "transfer" else 24
    code = "".join(secrets.choice(CODE_ALPHABET) for _ in range(length))
    expires = now + 600 if kind == "transfer" else None
    db.execute("""INSERT INTO access_codes(player,kind,digest,expires) VALUES(?,?,?,?)
        ON CONFLICT(player,kind) DO UPDATE SET digest=excluded.digest,expires=excluded.expires""",
        (key, kind, code_hash(code), expires))
    return {"code": "-".join(code[i:i+4] for i in range(0,length,4))}

def redeem_code(db, device, raw, now):
    error = "Kod hatalı, kullanılmış veya süresi dolmuş."
    if not isinstance(raw,str) or len(raw)>64 or not raw.isascii():
        raise ValueError(error)
    code = re.sub(r"[\s-]", "", raw).upper()
    if len(code) not in (16,24) or any(c not in CODE_ALPHABET for c in code):
        raise ValueError(error)
    if db.execute("SELECT 1 FROM players WHERE id=?", (device,)).fetchone():
        raise ValueError("Yeni bir cihaz anahtarı gerekli.")
    # Consume and bind in one transaction. A concurrent redemption must not succeed twice.
    row = db.execute("""DELETE FROM access_codes WHERE digest=? AND (expires IS NULL OR expires>?)
        RETURNING player,kind""", (code_hash(code),now)).fetchone()
    if not row:
        raise ValueError(error)
    key, kind = row
    db.execute("INSERT INTO player_devices(device,player) VALUES(?,?)", (device,key))
    if kind == "backup":
        db.execute("DELETE FROM access_codes WHERE player=? AND kind='transfer'", (key,))
    return profile(db,key)

def handle_game(route, db, key, d):
    if not isinstance(d,dict): raise ValueError("Geçersiz istek.")
    now = time.time()
    if route=="/api/admin":return dashboard(db,d,now)
    if route=="/api/room" and d.get("op")=="poll":return poll_room(db,key,d.get("code"),now)
    device = db.execute("SELECT player FROM player_devices WHERE device=?", (key,)).fetchone()
    if route == "/api/redeem":
        if device:
            raise ValueError("Bu cihaz daha önce bağlanmış.")
        return redeem_code(db,key,d.get("code"),now)
    if device:
        key = device[0]
    if route == "/api/resume":
        return profile(db,key) if db.execute("SELECT 1 FROM players WHERE id=?", (key,)).fetchone() else None
    if route == "/api/profile":
        db.execute("INSERT INTO players(id,name) VALUES(?,?) ON CONFLICT(id) DO NOTHING",(key,"Koşucu "+key[:5].upper()))
        return profile(db,key)
    if route == "/api/register":
        db.execute("INSERT INTO players(id,name) VALUES(?,?) ON CONFLICT(id) DO NOTHING",(key,""))
    lock = " FOR UPDATE" if getattr(db,"postgres",False) and route!="/api/leaderboard" else ""
    if not db.execute("SELECT 1 FROM players WHERE id=?"+lock,(key,)).fetchone():
        raise ValueError("Oyuncu bulunamadı.")
    if route=="/api/ig":
        db.execute('INSERT INTO ig_visits VALUES(?,?) ON CONFLICT(player,day) DO NOTHING',(key,calendar(now)[0]))
        return {}
    if route=="/api/community":return community(db,key,d,now)
    if route=="/api/portrait":raise ValueError("Topluluk koşucuları kaldırıldı.")
    if route=="/api/tuning":
        p=profile(db,key)
        purchase(db,key,p,"trackKit",150,d.get("price"))
        return profile(db,key)
    if route=="/api/garage":
        paint=str(d.get('paint'))
        plate=' '.join(str(d.get('plate')).upper().split())
        costs=dict(cream=0,red=90,blue=90,black=120)
        if paint not in costs or not re.fullmatch('01 [A-Z]{1,3} [0-9]{2,4}',plate):
            raise ValueError('Örnek plaka 01 AK 01')
        owner=profile(db,key)
        current=owner['car']['plate']
        changing=plate!=current
        if changing and db.execute("SELECT 1 FROM garage WHERE plate=?",(plate,)).fetchone():
            raise ValueError("Bu plaka başkasına ait!")
        if d.get('previousPlate',current)!=current:
            raise ValueError("Plakan değişmiş. Sayfayı yenile.")
        if changing and (d.get('previousPlate')!=current or d.get('platePrice')!=PLATE_PRICE):
            raise ValueError("Özel plaka 500 ₺. Sayfayı yenile.")
        price=PLATE_PRICE if changing else 0
        paint_cost=0 if 'paint_'+paint in owner['owned'] else costs[paint]
        if owner['coins']<price+paint_cost:
            raise ValueError("Bakiye yetersiz.")
        if paint_cost:
            purchase(db,key,owner,'paint_'+paint,paint_cost,d.get('price'))
        if changing:
            # Both statements and all debits belong to the same request transaction.
            # The unique index arbitrates simultaneous purchases on different devices.
            db.execute("DELETE FROM garage WHERE player=?",(key,))
            if not db.execute("""INSERT INTO garage(player,plate,paint) VALUES(?,?,?)
                    ON CONFLICT(plate) DO NOTHING""",(key,plate,paint)).rowcount:
                raise ValueError("Bu plaka başkasına ait!")
            db.execute("UPDATE players SET coins=coins-? WHERE id=?",(price,key))
        else:
            db.execute("UPDATE garage SET paint=? WHERE player=?",(paint,key))
        return profile(db,key)
    if route=="/api/promo":
        return claim(db,key,d,now)
    if route=="/api/room":
        if d.get("op") not in ("new","join","cancel"): raise ValueError("Geçersiz oda işlemi.")
        if not db.execute("SELECT 1 FROM players WHERE id=? AND named=1",(key,)).fetchone():
            raise ValueError("Önce oyuncu adını gir.")
        return room(db,key,d,now)
    if route in ("/api/season","/api/legend"):
        p=profile(db,key)
        if not p["named"]: raise ValueError("Önce oyuncu adını gir.")
        if route=="/api/season":
            if "district" in d:
                index=d["district"]
                if type(index)!=int or not 0<=index<len(DISTRICTS): raise ValueError("Geçersiz ilçe.")
                db.execute("INSERT INTO districts VALUES(?,?,?) ON CONFLICT(player,week) DO NOTHING",(key,calendar(now)[1],index))
            return season(db,key,now)
        if route=="/api/legend":
            slug=d.get("slug")
            if not isinstance(slug,str) or slug not in LEGENDS or p["best"]<LEGENDS[slug][1]:
                raise ValueError("Önce mesafe rekorunu geliştir.")
            db.execute("INSERT INTO legends VALUES(?,?) ON CONFLICT(player) DO UPDATE SET slug=excluded.slug",(key,slug))
            db.execute("UPDATE players SET hero=? WHERE id=?",(LEGENDS[slug][0],key))
            return profile(db,key)
    if route == "/api/code":
        return issue_code(db,key,d.get("kind"),now)
    if route in ("/api/name","/api/register"):
        if route == "/api/register" and db.execute("SELECT named FROM players WHERE id=?", (key,)).fetchone()[0]:
            return profile(db,key)
        if not isinstance(d["name"],str): raise ValueError("Geçersiz ad.")
        name=' '.join(unicodedata.normalize("NFC",d["name"]).split())
        if not any(c.isalnum() for c in name) or any(unicodedata.category(c) in ("Cc","Cf","Cs") for c in name):
            raise ValueError("Adında harf veya rakam kullan.")
        if not 1<=len(name)<=24: raise ValueError("İsim 1–24 karakter olmalı.")
        db.execute("UPDATE players SET named=1,name=? WHERE id=?",(name,key))
    elif route == "/api/leaderboard":
        return ranking(db,key)
    elif route == "/api/equip":
        item=d["item"]; p=profile(db,key)
        if not isinstance(item,str) or (item and item not in SHOP and not(item in REWARDS and item in p["owned"])): raise ValueError("Aksesuar bulunamadı.")
        if d.get("hero",p["hero"])!=p["hero"] or SPECIAL.get(item,p["hero"])!=p["hero"]:
            raise ValueError("Önce bu koşucuyu seç.")
        if p["legend"] == "efe": raise ValueError("Efe’nin şampiyon kıyafeti sabit.")
        if item in SHOP:
            purchase(db, key, p, item, SHOP[item], d.get("price"))
        column="jersey" if item in ("demir","adanaspor",*REWARDS) or (not item and d.get("slot")=="jersey") else "equipped"
        outfit=p["outfits"][p["hero"]]
        outfit[column]=item
        db.execute("INSERT INTO outfits VALUES(?,?,?,?) ON CONFLICT(player,hero) DO UPDATE SET accessory=excluded.accessory,jersey=excluded.jersey",
                   (key,p["hero"],outfit["equipped"],outfit["jersey"]))
    elif route == "/api/hero":
        hero=d["hero"]; p=profile(db,key)
        if type(hero) is not int or hero not in HEROES: raise ValueError("Karakter bulunamadı.")
        db.execute("DELETE FROM legends WHERE player=?",(key,))
        if HEROES[hero]:
            purchase(db, key, p, f"hero{hero}", HEROES[hero], d.get("price"))
        db.execute("UPDATE players SET hero=? WHERE id=?",(hero,key))
    elif route == "/api/start":
        named,active_hero=db.execute("SELECT named,hero FROM players WHERE id=?", (key,)).fetchone()
        if not named: raise ValueError("Önce oyuncu adını gir.")
        recent=db.execute("SELECT COUNT(*) FROM runs WHERE player=? AND started>?",(key,now-60)).fetchone()[0]
        if recent>=30: raise ValueError("Lütfen biraz bekle.")
        version=8
        seed=secrets.randbits(31) + (2**31 if d.get("intro") else 0)
        ghost=None
        daily=d.get("daily") is True
        code=d.get("room") or None
        day,week=calendar(now)
        kickoff=now
        if sum(map(bool,(daily,code,d.get("race"))))>1: raise ValueError("Tek bir yarış seç.")
        if daily: seed=int.from_bytes(hashlib.sha256(f"Adana8/{day}".encode()).digest()[:4],"big")&0x7fffffff
        if code: seed,kickoff=room(db,key,dict(op="start",code=code),now)
        if d.get("race"):
            if not isinstance(d["race"],str) or not re.fullmatch("[a-f0-9]{32}",d["race"]):
                raise ValueError("Geçersiz yarış bağlantısı.")
            ref=db.execute("""SELECT r.seed,r.hero,r.trace,p.name,r.turns,r.version,e.legend FROM races r JOIN runs u ON u.id=r.run LEFT JOIN entries e ON e.run=r.run
                JOIN players p ON p.id=u.player WHERE r.run=? AND r.version IN (1,2,3,4,5,6,7,8) AND u.done=1""",(d["race"],)).fetchone()
            if not ref or not ref[2]:
                raise ValueError("Yarış kaydı bulunamadı.")
            seed,hero,trace,name,turns,version,look=ref
            ghost=dict(hero=hero,legend=look,trace=json.loads(trace),name=name,turns=json.loads(turns))
        run=secrets.token_hex(16)
        db.execute("INSERT INTO races(run,seed,hero,version) VALUES(?,?,?,?)",
                   (run,seed,active_hero,version))
        db.execute("INSERT INTO runs(id,player,started) VALUES(?,?,?)",(run,key,kickoff))
        legend=db.execute("SELECT slug FROM legends WHERE player=?",(key,)).fetchone()
        db.execute("INSERT INTO entries VALUES(?,?,?,?,?)",(run,key,code,int(daily),legend[0] if legend else ''))
        champions=tops(db,key,day,week-7,limit=1) or tops(db,key,day,week,limit=1)
        leader=max(board_rows(db,('district',week-7),lambda:teams_for(db,week-7)),key=lambda t:t['best'])
        live=campaign(db,now)
        return {"sponsor":live.get("sponsor"),"festival":live.get("festival"),"flag":leader['name'] if leader['best'] else '',"wait":kickoff-now,"fixed":bool(daily or code),"champion":champions[0] if champions else None,"run":run,"version":version,"seed":seed,"ghost":ghost,"hero":active_hero}
    elif route in ("/api/finish","/api/live"):
        run=d["run"]
        if not isinstance(run,str) or not re.fullmatch("[a-f0-9]{32}",run):raise ValueError("Geçersiz koşu.")
        row=db.execute("SELECT started,done FROM runs WHERE id=? AND player=?",(run,key)).fetchone()
        if not row: raise ValueError("Koşu bulunamadı.")
        if row[1]: return profile(db,key) if route.endswith("finish") else []
        dist=float(d["dist"])
        if not math.isfinite(dist) or not 0<=dist<=(now-row[0]+3)*39: raise ValueError("Geçersiz mesafe.")
        if route.endswith("finish"):
            coins=int(d["coins"])
            if not 0<=coins<=dist/1.7+2: raise ValueError("Geçersiz para sayısı.")
            bonus=int(d.get("bonus",0))
            if not 0<=bonus<=coins*2+coins//10+6*(int(dist)//320+1):
                raise ValueError("Geçersiz kombo ödülü.")
            trace=trace_json(d.get("trace",[]),int(dist))
            samples=d.get("trace",[])
            if dist>25:
                if not samples or samples[0][1]>25 or samples[-1][0]>10*(now-row[0]+3):
                    raise ValueError("Eksik koşu kaydı.")
                for a,b in zip(samples,samples[1:]):
                    if b[1]-a[1]>39*(b[0]-a[0]+1)+5:
                        raise ValueError("Geçersiz hız.")
                if dist*10-samples[-1][1]>max(150,dist*.024):
                    raise ValueError("Eksik koşu kaydı.")
            turns=d.get("turns",[])
            if not isinstance(turns,list) or len(turns)>int(dist)//320+1 or any(t not in (0,1) for t in turns):
                raise ValueError("Geçersiz rota.")
            fixed=db.execute("""SELECT r.seed FROM entries e JOIN races r ON r.run=e.run
                WHERE e.run=? AND (e.daily=1 OR e.room IS NOT NULL)""",(run,)).fetchone()
            if fixed:
                expected=[(((fixed[0]^0x17b3)*1664525+i*1013904223)>>31)&1 for i in range((int(dist)+49)//320)]
                if turns!=expected: raise ValueError("Yarış rotası uyuşmuyor.")
            db.execute("UPDATE races SET trace=?,turns=?,distance=? WHERE run=?",(trace,json.dumps(turns),int(dist),run))
            db.execute("UPDATE players SET coins=coins+?,best=CASE WHEN best<? THEN ? ELSE best END,xp=xp+? WHERE id=?",
                    (coins+bonus,int(dist),int(dist),int(dist)//10,key))
            day,week=calendar(row[0])
            db.execute("""INSERT INTO results(run,player,day,week,daily,distance,hero,legend)
                SELECT r.run,e.player,?,?,e.daily,?,r.hero,e.legend FROM races r
                JOIN entries e ON r.run=e.run WHERE r.run=?""",(day,week,int(dist),run))
            db.execute("UPDATE runs SET done=1 WHERE id=?",(run,))
            db.execute("DELETE FROM presence WHERE player=? AND run=?",(key,run))
        else:
            lane=float(d["lane"]);hero=int(d["hero"])
            active=db.execute("SELECT hero FROM races WHERE run=?", (run,)).fetchone()
            if not -1<=lane<=1 or hero != (active[0] if active else profile(db,key)["hero"]): raise ValueError("Geçersiz konum.")
            db.execute("INSERT INTO presence VALUES(?,?,?,?,?,?) ON CONFLICT(player) DO UPDATE SET run=excluded.run,updated=excluded.updated,distance=excluded.distance,lane=excluded.lane,hero=excluded.hero",(key,run,now,dist,lane,hero))
            zone=int(d.get("zone",0))
            height=float(d.get("height",0))
            if not 0<=zone<=16 or not 0<=height<=6: raise ValueError("Geçersiz yükseklik.")
            db.execute("INSERT INTO locations(player,zone,height) VALUES(?,?,?) ON CONFLICT(player) DO UPDATE SET zone=excluded.zone,height=excluded.height",(key,zone,height))
            if d.get("duel"):
                rival=db.execute("""SELECT t.run,p.name,r.hero,t.legend,s.distance,q.distance,q.lane,l.height,q.updated
                    FROM entries a JOIN entries t ON t.room=a.room AND t.player<>a.player
                    JOIN players p ON p.id=t.player
                    JOIN races r ON r.run=t.run LEFT JOIN results s ON s.run=t.run
                    LEFT JOIN presence q ON q.run=t.run LEFT JOIN locations l ON l.player=t.player
                    WHERE a.run=?""",(run,)).fetchone()
                if not rival: return {}
                rid,n,h,slug,score,m,lane,height,updated=rival
                return dict(id=rid,name=n,hero=h,legend=slug,score=score,delay=max(0,now-updated) if updated else 0,dist=m if updated and now-updated<5 else None,lane=lane,height=height)
            return [dict(id=r,name=n,dist=x,lane=l,hero=h,jersey=j,height=y,legend=slug) for r,n,x,l,h,j,y,slug in db.execute(
                "SELECT q.run,p.name,q.distance,q.lane,q.hero,COALESCE(o.jersey,p.jersey),l.height,e.legend FROM presence q LEFT JOIN entries e ON e.run=q.run JOIN players p ON p.id=q.player LEFT JOIN outfits o ON o.player=q.player AND o.hero=q.hero JOIN locations l ON l.player=q.player WHERE e.room IS NULL AND l.zone=? AND q.player<>? AND q.updated>? AND q.distance BETWEEN ? AND ? ORDER BY abs(q.distance-?) LIMIT 6",
                (zone,key,now-4,dist-12,dist+76,dist))]
    else: raise ValueError("Bilinmeyen işlem.")
    return profile(db,key)


REWARDS=('sun','night','gold')

def claim(db,key,d,now):
    code=str(d.get('code','')).strip().upper()
    p=profile(db,key)
    if not p['named'] or not re.fullmatch('[A-Z0-9]{5,24}',code):
        raise ValueError('Kodu kontrol et.')
    if db.execute('SELECT 1 FROM promo_claims WHERE player=? AND code=?',(key,code)).fetchone():
        raise ValueError('Bu kodu zaten kullandın.')
    row=db.execute('UPDATE promos SET remaining=remaining-1 WHERE code=? AND remaining>0 AND expires>? RETURNING reward',(code,now)).fetchone()
    if not row: raise ValueError('Kod geçersiz, süresi veya kontenjanı bitti.')
    reward=row[0]
    if reward in p['owned']: raise ValueError('Bu forma zaten dolabında.')
    db.execute('INSERT INTO promo_claims VALUES(?,?)',(key,code))
    db.execute('UPDATE players SET owned=? WHERE id=?',(json.dumps(p['owned']+[reward]),key))
    return dict(player=profile(db,key),reward=reward)

SCHOOLS=('Çukurova Üniversitesi','Adana Alparslan Türkeş BTÜ','Adana Anadolu Lisesi','Adana Fen Lisesi','Adana Erkek Lisesi','Adana Kız Lisesi')
def teams_for(db,week,school=False):
    table,col,names=('schools','school',SCHOOLS) if school else ('districts','district',DISTRICTS)
    teams=[dict(name=name,best=0,count=0) for name in names]
    for i,total,n in db.execute(f"""SELECT d.{col},SUM(b.m),COUNT(*) FROM {table} d JOIN
        (SELECT player,MAX(distance) m FROM results WHERE week=? AND distance>0 GROUP BY player) b
        ON b.player=d.player WHERE d.week=? GROUP BY d.{col}""",(week,week)):
        teams[i].update(best=total,count=n)
    return teams

def podium(db,key,week):
    top=db.execute("""SELECT r.player,p.name,MAX(r.distance) AS m FROM results r JOIN players p ON r.player=p.id
        WHERE r.week=? AND r.distance>0 GROUP BY r.player,p.name ORDER BY m DESC,p.name,r.player LIMIT 1""",(week-7,)).fetchone()
    return dict(name=top[1],best=top[2],mine=top[0]==key) if top else None

def community(db,key,d,now):
    day,week=calendar(now)
    p=profile(db,key)
    if not p['named']:raise ValueError('Önce isim seç.')
    op=d.get('op')
    if op=='apply':raise ValueError('Başvurular kapandı.')
    if op=='withdraw': db.execute('DELETE FROM submissions WHERE player=?',(key,))
    if op=='school':
        i=d.get('school')
        if type(i)!=int or not 0<=i<len(SCHOOLS):raise ValueError('Okul bulunamadı.')
        db.execute('INSERT INTO schools VALUES(?,?,?) ON CONFLICT(player,week) DO NOTHING',(key,week,i))
    champ=podium(db,key,week)
    if op=='prize':
        if not champ or not champ['mine']:raise ValueError('Bu ödül geçen haftanın liderine ait.')
        if 'gold' not in p['owned']:
            db.execute('UPDATE players SET owned=? WHERE id=?',(json.dumps(p['owned']+['gold']),key))
    chosen=db.execute('SELECT school FROM schools WHERE player=? AND week=?',(key,week)).fetchone()
    submission=db.execute('SELECT status FROM submissions WHERE player=?',(key,)).fetchone()
    return dict(schools=teams_for(db,week,True),selected=chosen[0] if chosen else None,
        status=submission[0] if submission else None,champ=champ)

def campaign(db,now):
    return dict(db.execute("SELECT kind,label FROM campaigns WHERE expires>?",(now,)))

def dashboard(db,d,now):
    import os
    secret=os.environ.get('ADANA_ADMIN_KEY','')
    given=str(d.get('admin',''))
    if len(secret)<32 or not secrets.compare_digest(secret.encode(),given.encode()):
        raise ValueError('Yönetici erişimi kapalı veya anahtar yanlış.')
    op=d.get('op','list')
    if op=='create':
        code=str(d.get('code','')).strip().upper()
        reward=d.get('reward')
        hours=int(d.get('hours',0))
        count=int(d.get('count',0))
        if reward not in ('sun','night') or not 1<=hours<=744 or not 1<=count<=100000 or not re.fullmatch('[A-Z0-9]{5,24}',code):
            raise ValueError('5–24 harf/rakam, 1–744 saat ve geçerli adet gir.')
        if not db.execute("INSERT INTO promos VALUES(?,?,?,?) ON CONFLICT(code) DO NOTHING RETURNING code",
                          (code,reward,now+3600*hours,count)).fetchone():
            raise ValueError('Bu kod daha önce kullanılmış.')
    elif op=='stop':
        db.execute('UPDATE promos SET remaining=0 WHERE code=?',(str(d.get('code')),))
    elif op in ('approve','reject'):
        db.execute("UPDATE submissions SET status=?,photo=CASE WHEN ?=1 THEN '' ELSE photo END WHERE ref=?",
                   ('approved' if op=='approve' else 'rejected',int(op=='reject'),str(d.get('ref'))))
    elif op=='inspect':
        p=db.execute("SELECT photo FROM submissions WHERE ref=?",(str(d.get('ref')),)).fetchone()
        if not p:raise ValueError('Başvuru artık yok.')
        return dict(photo=p[0])
    elif op in ('campaign','clear'):
        k=d.get('kind')
        if k not in ('sponsor','festival'):raise ValueError('Geçersiz alan.')
        if op=='clear':db.execute('DELETE FROM campaigns WHERE kind=?',(k,))
        else:
            label=' '.join(str(d.get('label','')).split())
            hours=int(d.get('hours',0))
            if not 1<=len(label)<=32 or not 1<=hours<=744:raise ValueError('Başlık ve süre gerekli.')
            db.execute('INSERT INTO campaigns VALUES(?,?,?) ON CONFLICT(kind) DO UPDATE SET label=excluded.label,expires=excluded.expires',
                       (k,label,now+3600*hours))
    elif op=='review':
        db.execute('INSERT INTO reviewed VALUES(?) ON CONFLICT(run) DO NOTHING',(str(d.get('run')),))
    elif op!='list': raise ValueError('İşlem bulunamadı.')
    day=calendar(now)[0]
    def n(q,*args):return db.execute(q,args).fetchone()[0]
    metrics={'Çevrimiçi • 30 sn':n('SELECT COUNT(*) FROM presence WHERE updated>?',now-30),
             'Bugün koşan':n('SELECT COUNT(DISTINCT player) FROM runs WHERE started>=?',day*86400-10800),
             'Instagram • bugün':n('SELECT COUNT(*) FROM ig_visits WHERE day=?',day),
             'Kayıtlı':n('SELECT COUNT(*) FROM players WHERE named=1')}
    codes=list(db.execute('SELECT code,reward,expires,remaining FROM promos ORDER BY expires DESC LIMIT 60'))
    entries=list(db.execute("SELECT ref,handle,status FROM submissions WHERE status!='rejected' ORDER BY created DESC LIMIT 50"))
    flagged=list(db.execute("""SELECT p.name,r.distance,r.run FROM results r JOIN players p ON p.id=r.player
       LEFT JOIN reviewed v ON v.run=r.run WHERE v.run IS NULL AND r.distance>5000
       ORDER BY r.distance DESC LIMIT 30"""))
    return dict(metrics=metrics,codes=codes,entries=entries,flagged=flagged,live=campaign(db,now))
