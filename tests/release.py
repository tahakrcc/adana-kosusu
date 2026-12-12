"""Test locally with python3 tests/release.py. Use --pg ONLY on a disposable, empty database."""
import io, json, os, secrets, sqlite3, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server, gamecore
pg='--pg' in sys.argv
if pg:
    from api.game import app, pool
    assert os.getenv("ADANA_TEST_DB")=="temporary"
    sys.argv.remove('--pg')

class Release(unittest.TestCase):
    def setUp(self):
        self.key=secrets.token_hex(32)
        if not pg:
            tmp=tempfile.TemporaryDirectory()
            self.addCleanup(tmp.cleanup)
            path=tmp.name+'/scores.sqlite'
            server.setup(path)
            self.db=sqlite3.connect(path)
            self.addCleanup(self.db.close)
    def call(self,action,**data):
        if not pg:
            with self.db:
                return gamecore.handle_game('/api/'+action,self.db,self.key,data)
        raw=json.dumps(data).encode()
        env={'REQUEST_METHOD':'POST','HTTP_AUTHORIZATION':'Bearer '+self.key,'QUERY_STRING':'action='+action,
            'CONTENT_LENGTH':str(len(raw)),'CONTENT_TYPE':'application/json','wsgi.input':io.BytesIO(raw)}
        status=[]
        result=json.loads(app(env,lambda s,h:status.append(s))[0])
        if status[0].startswith('4'):raise ValueError(result['error'])
        self.assertTrue(status[0].startswith('2'),result)
        return result
    def wallet(self, coins, owned=()):
        # Fixture for a pre-existing save, only in the disposable test databases.
        args=(coins,json.dumps(owned),self.key)
        if pg:
            import hashlib
            with pool().connection() as db:
                db.execute("UPDATE players SET coins=%s,owned=%s WHERE id=%s",
                           (coins,args[1],hashlib.sha256(self.key.encode()).hexdigest()))
        else:
            with self.db:
                self.db.execute("UPDATE players SET coins=?,owned=? WHERE id=?",args)
    def test_prices(self):
        p=self.call('profile')
        self.assertEqual({int(i):v for i,v in p['heroPrices'].items()},
                         {0:0,1:240,2:420,3:840,4:600})
        self.assertEqual(p['prices'],dict(scarf=60,pack=140,demir=240,adanaspor=240,
                         cap01=120,flowers=120,samovar=170,wings=220,pepper=180))
        self.assertEqual(self.call('hero',hero=0)['coins'],0)
        for hero,cost in gamecore.HEROES.items():
            if cost==0:continue
            self.wallet(cost-1)
            with self.assertRaisesRegex(ValueError,'Bakiye'):self.call('hero',hero=hero,price=cost)
            self.wallet(cost)
            with self.assertRaisesRegex(ValueError,'Fiyat'):self.call('hero',hero=hero)
            self.assertEqual(self.call('profile')['coins'],cost)
            self.assertEqual(self.call('hero',hero=hero,price=cost)['coins'],0)
            self.call('hero',hero=0)
            self.assertEqual(self.call('hero',hero=hero,price=0)['hero'],hero)
            self.call('hero',hero=0)
        scarf=p['prices']['scarf']
        self.wallet(scarf)
        with self.assertRaisesRegex(ValueError,'Fiyat'): self.call('equip',item='scarf',price=50)
        with self.assertRaisesRegex(ValueError,'Bakiye'): self.call('equip',item='pack',price=p['prices']['pack'])
        self.assertEqual(self.call('profile')['coins'],scarf)
        self.assertEqual(self.call('equip',item='scarf',price=scarf)['coins'],0)
        self.call('equip',item='')
        self.assertEqual(self.call('equip',item='scarf',price=0)['equipped'],'scarf')
    def test_flow(self):
        self.assertFalse(self.call('profile')['named'])
        with self.assertRaises(ValueError):self.call('start')
        self.call('name',name='Deneme')
        self.wallet(0,['hero4','scarf'])
        self.assertEqual(self.call('hero',hero=4)['coins'],0)
        start=self.call('start')
        self.assertEqual(start['version'],6)
        run=start['run']
        self.call('live',run=run,dist=2,hero=4,lane=0,height=0)
        self.call('live',run=run,dist=3,hero=4,lane=0,height=4.55,zone=8)
        with self.assertRaises(ValueError): self.call('live',run=run,dist=3,hero=4,lane=0,height=7,zone=8)
        data=dict(run=run,dist=30,coins=16,bonus=1,trace=[[0,0,0,0,0],[10,150,0,0,0,455],[21,300,0,0,0]])
        with self.assertRaises(ValueError): self.call('finish',**dict(data,dist=5000))
        with self.assertRaises(ValueError): self.call('finish',**dict(data,trace=[]))
        for i in range(2):
            result=self.call('finish',**data)
            self.assertEqual(result['coins'],17)
            self.assertEqual(result['xp'],3)
            self.assertNotIn('goals',result)
        for i in range(2):self.assertEqual(self.call('equip',hero=4,item='scarf')['coins'],17)
        replay=self.call('start',race=run)
        self.assertEqual(replay['ghost']['hero'],4)
        self.assertEqual((replay['version'],replay['seed']),(6,start['seed']))
        if not pg:
            for version in (1,2,3,4,5):
                with self.db:
                    self.db.execute('UPDATE races SET version=? WHERE run=?',(version,run))
                self.assertEqual(self.call('start',race=run)['version'],version)
        with self.assertRaises(ValueError):self.call('challenge')
    def test_return_and_transfer(self):
        owner=self.key
        self.assertIsNone(self.call('resume'))
        with self.assertRaises(ValueError): self.call('register',name=' ')
        self.assertIsNone(self.call('resume'))
        self.call('profile')  # credential created before the new flow
        with self.assertRaises(ValueError): self.call('code',kind='backup')
        self.call('name',name='Seyhan')
        self.wallet(601)
        self.call('hero',hero=2,price=420)
        self.call('equip',hero=2,item='samovar',price=170)
        saved=self.call('finish',run=self.call('start')['run'],dist=21,coins=3)
        self.assertEqual(saved,self.call('resume'))
        self.assertEqual(saved,self.call('register',name='Başka'))
        backup=self.call('code',kind='backup')['code']
        transfer=self.call('code',kind='transfer')['code']
        with self.assertRaises(ValueError): self.call('redeem',code=transfer)
        self.key=secrets.token_hex(32)
        self.assertEqual(saved,self.call('redeem',code=transfer.lower().replace('-',' ')))
        self.assertEqual(saved,self.call('resume'))
        self.assertEqual(saved,self.call('profile'))
        self.call('name',name='Yeni ad')
        self.key=secrets.token_hex(32)
        with self.assertRaises(ValueError): self.call('redeem',code=transfer)
        self.assertIsNone(self.call('resume'))
        restored=self.call('redeem',code=backup)
        self.assertEqual(restored,dict(saved,name='Yeni ad'))
        self.key=secrets.token_hex(32)
        with self.assertRaises(ValueError): self.call('redeem',code=backup)
        self.key=owner
        self.assertEqual(restored,self.call('resume'))
    def test_code_lifetime(self):
        from unittest.mock import patch
        self.call('register',name='Toros')
        old=self.call('code',kind='backup')['code']
        new=self.call('code',kind='backup')['code']
        with patch('gamecore.time.time',return_value=1000):
            transfer=self.call('code',kind='transfer')['code']
        self.key=secrets.token_hex(32)
        for invalid in (old,transfer,None,'','1234','a'*1024):
            with self.assertRaises(ValueError): self.call('redeem',code=invalid)
        self.assertEqual(self.call('redeem',code=new)['name'],'Toros')
    def test_leaders(self):
        own=self.key
        for i in range(53):
            self.key=own if not i else secrets.token_hex(32)
            self.call('profile')
            self.call('name',name='Adana'+str(i))
            self.call('finish',run=self.call('start')['run'],dist=15 if i else 1,coins=1)
        self.key=own
        rows=self.call('leaderboard')
        self.assertEqual(len(rows),51)
        self.assertGreaterEqual(rows[-1]['place'],53)
        self.assertTrue(rows[-1]['me'])
        self.assertEqual(rows,self.call('leaderboard'))
        self.assertTrue(all(set(r)=={'name','place','best','me'} for r in rows))
if __name__=="__main__":unittest.main()
