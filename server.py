"""Local server. SQLite is never shipped to production."""
import argparse
import json
import sqlite3
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,parse_qs
from gamecore import SCHEMA,handle_game,identity,migrate_plates

ROOT=Path(__file__).resolve().parent

def setup(path):
    Path(path).parent.mkdir(exist_ok=True,parents=True)
    with sqlite3.connect(path) as db:
        schema,indexes=SCHEMA.split('CREATE INDEX',1)
        db.executescript('PRAGMA journal_mode=WAL;'+schema)
        if "height" not in {row[1] for row in db.execute("PRAGMA table_info(locations)")}:
            db.execute("ALTER TABLE locations ADD COLUMN height REAL DEFAULT 0")
        if "distance" not in {row[1] for row in db.execute("PRAGMA table_info(races)")}:
            db.execute("ALTER TABLE races ADD COLUMN distance INTEGER DEFAULT 0")
        if "turns" not in {row[1] for row in db.execute("PRAGMA table_info(races)")}:
            db.execute("ALTER TABLE races ADD COLUMN turns TEXT DEFAULT '[]'")
        if "xp" not in {row[1] for row in db.execute("PRAGMA table_info(players)")}:
            db.execute("ALTER TABLE players ADD COLUMN xp INTEGER DEFAULT 0")
        cols = {row[1] for row in db.execute("PRAGMA table_info(players)")}
        for name, definition in [("named","INTEGER DEFAULT 0"),("hero","INTEGER DEFAULT 0"),("jersey","TEXT DEFAULT ''")]:
            if name not in cols:
                db.execute(f"ALTER TABLE players ADD COLUMN {name} {definition}")
                if name == "named":
                    db.execute("UPDATE players SET named=1 WHERE name <> 'Koşucu ' || upper(substr(id,1,5))")

        db.execute("BEGIN IMMEDIATE")
        if not db.execute("SELECT 1 FROM sqlite_master WHERE type='index' AND name='garage_plate_unique'").fetchone():
            migrate_plates(db)
        for stmt in ("CREATE INDEX"+indexes).split(";"):
            if stmt.strip(): db.execute(stmt)

class Game(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/":
            self.path = "/adana-kosusu.html"
        elif path not in {"/adana-kosusu.html","/yonetim.html"} and path not in {
                "/assets/"+p.name for p in (ROOT/"assets").iterdir() if p.is_file()}:
            return self.send_error(404)
        super().do_GET()

    do_HEAD = do_GET

    def reply(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size < 100000 or self.headers.get_content_type() != "application/json":
                raise ValueError("Geçersiz istek.")
            d = json.loads(self.rfile.read(size))
            key=identity(self.headers.get("Authorization",""))
            url=urlsplit(self.path)
            route=url.path
            if route=="/api/game":
                route="/api/"+parse_qs(url.query).get("action",[""])[0]
            with sqlite3.connect(args.db, timeout=5) as db:
                db.execute("BEGIN" if route=="/api/leaderboard" else "BEGIN IMMEDIATE")
                result = handle_game(route,db,key,d)
            self.reply(result)
        except (ValueError, TypeError, KeyError, OverflowError) as exc:
            self.reply({"error":str(exc)},400)
        except sqlite3.Error:
            self.reply({"error":"Kayıt servisine ulaşılamadı."},503)

if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8173)
    parser.add_argument("--db", default=str(ROOT / ".game-data" / "players.sqlite"))
    parser.add_argument("--built",action="store_true",help="Use local public/ assets from node build.mjs")
    args = parser.parse_args()
    if args.built:
        ROOT=ROOT/"public"
    setup(args.db)
    ThreadingHTTPServer((args.bind,args.port),Game).serve_forever()
