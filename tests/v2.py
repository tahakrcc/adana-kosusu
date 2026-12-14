"""Isolated tests. Never connect to production data."""
import os, secrets, time, unittest, sqlite3, tempfile, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import gamecore,server
from unittest.mock import patch

pg='--pg' in sys.argv
if pg:
    sys.argv.remove('--pg')
    assert os.getenv('ADANA_TEST_DB')=='temporary'
    from api.game import Database
    import psycopg

class City(unittest.TestCase):
    def setUp(self):
        folder=tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        path=folder.name+'/test.sqlite'
        if pg:
            self.db=psycopg.connect(os.environ['DATABASE_URL'])
            schema='t'+secrets.token_hex(8)
            self.db.execute('CREATE SCHEMA '+schema)
            self.db.execute('SET search_path TO '+schema)
            for statement in gamecore.SCHEMA.split(';'):
                if statement.strip():self.db.execute(statement)
            def close():
                self.db.rollback()
                self.db.execute('DROP SCHEMA IF EXISTS '+schema+' CASCADE')
                self.db.commit()
                self.db.close()
            self.addCleanup(close)
            self.db.commit()
        else:
            server.setup(path)
            self.db=sqlite3.connect(path)
            self.addCleanup(self.db.close)
        self.key=secrets.token_hex(32)
        self.secret=secrets.token_hex(32)
        env=patch.dict(os.environ,ADANA_ADMIN_KEY=self.secret)
        env.start();self.addCleanup(env.stop)
        self.call('register',name='Deneme')
    def call(self,route,**values):
        if pg:
            with self.db.transaction():
                return gamecore.handle_game('/api/'+route,Database(self.db),self.key,values)
        with self.db:
            return gamecore.handle_game('/api/'+route,self.db,self.key,values)
    def manage(self,op,**values):
        return self.call('admin',op=op,admin=self.secret,**values)
    def test_admin(self):
        with self.assertRaises(ValueError):self.call('admin',admin='x')
        self.call('ig');self.call('ig')
        self.assertEqual(self.manage('list')['metrics']['Instagram • bugün'],1)
        self.manage('campaign',label='Test',hours=1,kind='festival')
        self.assertEqual(self.call('start')['festival'],'Test')
        self.manage('clear',kind='festival')
        self.assertIsNone(self.call('start')['festival'])
    def test_codes(self):
        self.manage('create',code='TEST01',hours=1,count=1,reward='sun')
        with self.assertRaises(ValueError):self.call('equip',item='sun')
        self.assertIn('sun',self.call('promo',code='test01')['player']['owned'])
        self.assertEqual(self.call('equip',item='sun')['jersey'],'sun')
        with self.assertRaises(ValueError):self.call('promo',code='TEST01')
        self.key=secrets.token_hex(32)
        self.call('register',name='Deneme 2')
        with self.assertRaises(ValueError):self.call('promo',code='TEST01')
        self.manage('create',code='TEST02',hours=1,count=4,reward='night')
        with patch('gamecore.time.time',return_value=time.time()+3700):
            with self.assertRaises(ValueError):self.call('promo',code='TEST02')
    def test_garage(self):
        plate=self.call('resume')['car']['plate']
        self.assertRegex(plate,r'^01 [A-Z]{3} [0-9]{4}$')
        self.assertEqual(self.call('resume')['car']['plate'],plate)
        self.db.execute("UPDATE players SET coins=1089")
        self.db.commit()
        offer=dict(plate='01 A 01',previousPlate=plate,platePrice=1000,paint='red',price=90)
        with self.assertRaises(ValueError):self.call('garage',**offer)
        self.assertEqual(self.call('resume')['coins'],1089)
        self.db.execute("UPDATE players SET coins=1150")
        self.db.commit()
        with self.assertRaises(ValueError):self.call('garage',**dict(offer,platePrice=0))
        a=self.call('garage',**offer)
        b=self.call('garage',plate='01 a 01',paint='red',price=90)
        self.assertEqual(a['coins'],60);self.assertEqual(b['coins'],60)
        self.assertEqual(b['car']['plate'],'01 A 01')
        with self.assertRaises(ValueError):self.call('tuning',price=150)
        self.db.execute('UPDATE players SET coins=175')
        for _ in range(2):self.assertEqual(self.call('tuning',price=150)['coins'],25)
        with self.assertRaises(ValueError):self.call('garage',plate='34 A 12',paint='cream')
    def test_plate_owner(self):
        first=self.key
        old=self.call('resume')['car']['plate']
        self.key=secrets.token_hex(32)
        other=self.call('register',name='Rakip')['car']['plate']
        self.assertNotEqual(old,other)
        self.db.execute("UPDATE players SET coins=2000")
        self.db.commit()
        offer=dict(plate=old.lower(),paint='cream',platePrice=1000,previousPlate=other)
        with self.assertRaisesRegex(ValueError,'başkasına ait'):self.call('garage',**offer)
        self.assertEqual(self.call('resume')['coins'],2000)
        second=self.key
        self.key=first
        args=dict(plate=' 01  tk 01 ',paint='cream',platePrice=1000,previousPlate=old)
        self.assertEqual(self.call('garage',**args)['coins'],1000)
        self.assertEqual(self.call('garage',plate='01 TK 01',paint='blue',price=90)['coins'],910)
        with self.assertRaises(ValueError):self.call('garage',**dict(args,plate='01 TK 02'))
        self.key=second
        self.assertEqual(self.call('garage',**offer)['coins'],1000)

    def test_migration(self):
        self.db.execute("DROP INDEX garage_plate_unique")
        self.db.execute("UPDATE garage SET plate='01 ABC 11'")
        self.db.execute("INSERT INTO garage VALUES('duplicate','01 ABC 11','blue')")
        self.db.execute("INSERT INTO garage VALUES('unique','01 A 22','red')")
        gamecore.migrate_plates(Database(self.db) if pg else self.db)
        self.db.execute("CREATE UNIQUE INDEX garage_plate_unique ON garage(plate)")
        self.assertEqual(self.db.execute("SELECT count(*) FROM garage WHERE plate='01 ABC 11'").fetchone()[0],1)
        self.assertEqual(self.db.execute("SELECT paint FROM garage WHERE player='duplicate'").fetchone()[0],'blue')
        self.assertEqual(self.db.execute("SELECT plate FROM garage WHERE player='unique'").fetchone()[0],'01 A 22')

    def test_teams(self):
        self.assertEqual(len(self.call('season',district=14)['teams']),15)
        self.call('community',op='school',school=4)
        self.assertEqual(self.call('community',op='school',school=3)['selected'],4)
        s=self.call('start')
        for zone in range(17):self.call('live',run=s['run'],dist=1,lane=0,hero=0,zone=zone)
        self.call('finish',run=s['run'],dist=10,coins=2)
        self.assertEqual(self.call('community')['schools'][4]['best'],10)
        with patch('gamecore.time.time',return_value=time.time()+7*86400):
            self.assertEqual(self.call('start')['flag'],'Yumurtalık')
            self.call('community',op='prize')
            self.assertIn('gold',self.call('profile')['owned'])
    def test_permission(self):
        data=dict(op='apply',handle='deneme',photo='/9j/'+'A'*132,hero=0)
        with self.assertRaises(ValueError):self.call('community',**data)
        with self.assertRaises(ValueError):self.call('community',consent=True,**data)
        self.assertNotIn('legends',self.call('community'))
        ref=secrets.token_hex(10)
        db=Database(self.db) if pg else self.db
        db.execute("INSERT INTO submissions VALUES(?,?,?,?,?,?,?)",(self.key,ref,'deneme',data['photo'],0,time.time(),'approved'))
        self.db.commit()
        with self.assertRaises(ValueError):self.call('portrait',ref=ref)
        self.assertEqual(self.call('community')['status'],'approved')
        self.assertIsNone(self.call('community',op='withdraw')['status'])
if __name__=='__main__':unittest.main()
