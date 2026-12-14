"""Vercel Python Function. Configure a dedicated PostgreSQL URL on the server."""
import hashlib
import json
import os
import threading
import time
import presence01
from http import HTTPStatus
from urllib.parse import parse_qs
import psycopg
from psycopg_pool import ConnectionPool, PoolTimeout
from gamecore import handle_game, identity, SCHEMA, migrate_plates

_lock = threading.Lock()
_pool = None

_boards = {}
_board_lock = threading.Lock()

def invalidate():
    with _board_lock:
        _boards.clear()

class Database:
    def snapshot(self, tag, fetch):
        now = time.monotonic()
        with _board_lock:
            hit = _boards.get(tag)
            if hit and now < hit[0]:
                return hit[1]
        rows = tuple(fetch())
        with _board_lock:
            if len(_boards) >= 16:
                _boards.clear()
            _boards[tag] = (now + 5, rows)
        return rows

    postgres = True
    cache_presence = True
    def __init__(self, connection):
        self.connection = connection
    def execute(self, sql, values=()):
        return self.connection.execute(sql.replace("?", "%s"), values)

def pool():
    global _pool
    if _pool is not None:
        return _pool
    with _lock:
        if _pool is None:
            url = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")
            if not url:
                raise RuntimeError("No database")
            db = ConnectionPool(url, min_size=0, max_size=3, max_idle=45, timeout=7,
                kwargs=dict(prepare_threshold=None,connect_timeout=5), open=True)
            try:
                with db.connection() as conn:
                    conn.execute("SELECT pg_advisory_xact_lock(190101)")
                    if not conn.execute("SELECT to_regclass('garage_plate_unique')").fetchone()[0]:
                        for stmt in SCHEMA.split(';'):
                            if 'garage_plate_unique' in stmt:
                                conn.execute("LOCK TABLE garage IN SHARE ROW EXCLUSIVE MODE")
                                migrate_plates(Database(conn))
                            if stmt.strip(): conn.execute(stmt)
            except Exception:
                db.close()
                raise
            _pool = db
    return _pool

def app(environ, start_response):
    def reply(code, value):
        data=json.dumps(value,ensure_ascii=False,separators=(',',':')).encode()
        start_response(f"{code} {HTTPStatus(code).phrase}", [
            ("Content-Type","application/json; charset=utf-8"),
            ("Cache-Control","private, no-store"),("Content-Length",str(len(data)))])
        return [data]
    if environ.get("REQUEST_METHOD")!="POST":
        return reply(405,{"error":"POST gerekli."})
    try:
        token=identity(environ.get("HTTP_AUTHORIZATION",""))
    except ValueError as e:
        return reply(401,{"error":str(e)})
    try:
        action=parse_qs(environ.get("QUERY_STRING",""),max_num_fields=3).get("action",[""])[0]
        if action not in {"promo","garage","community","portrait","admin","ig","tuning","profile","resume","register","code","redeem","name","leaderboard","equip","hero","start","finish","live","season","room","legend"}:
            return reply(404,{"error":"Geçersiz işlem."})
        size=int(environ.get("CONTENT_LENGTH") or 0)
        if not 0<size<100000 or environ.get("CONTENT_TYPE","").split(';')[0]!="application/json":
            return reply(400,{"error":"Geçersiz istek."})
        data=json.loads(environ["wsgi.input"].read(size))
        key=hashlib.sha256(token.encode()).hexdigest()
        if not isinstance(data,dict): raise ValueError("Geçersiz istek.")
        if action=="live":
            return reply(200,presence01.live(pool(),Database,key,data))
        with pool().connection() as conn:
            result=handle_game("/api/"+action,Database(conn),key,data)
        if action in ("finish","name","register"):
            invalidate()
        if action=="finish":
            presence01.cleanup(data['run'])
        if action=="room" and isinstance(result,dict) and "_peer" in result:
            rid=result.pop("_peer")
            if rid and result.get("score") is None:
                pos=presence01.opponent(rid)
                if pos and time.time()-pos[0]<8:result["live"]=pos[1]
        return reply(200,result)
    except (KeyError,TypeError,OverflowError,UnicodeError,json.JSONDecodeError):
        return reply(400,{"error":"Geçersiz istek."})
    except ValueError as exc:
        return reply(400,{"error":str(exc)[:100]})
    except (psycopg.Error, PoolTimeout, RuntimeError):
        return reply(503,{"error":"Kayıt servisine ulaşılamadı."})
