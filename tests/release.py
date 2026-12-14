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
        self.assertEqual(start['version'],8)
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
        self.assertEqual((replay['version'],replay['seed']),(8,start['seed']))
        if not pg:
            for version in (1,2,3,4,5,6,7):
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
    def test_visibility(self):
        # Only public attributes of nearby runners may cross a session boundary.
        mine=self.key
        self.call('register',name='A')
        start=self.call('start')
        payload=dict(run=start['run'],dist=10,lane=0,hero=0,zone=16)
        self.call('live',**payload)
        self.key=secrets.token_hex(32)
        self.call('register',name='B')
        with self.assertRaises(ValueError):self.call('live',**payload)
        other=self.call('start')['run']
        nearby=self.call('live',**dict(payload,run=other))
        self.assertIn(start['run'],[row['id'] for row in nearby])
        self.assertTrue(all('player' not in row and 'key' not in row for row in nearby))
        away=self.call('live',**dict(payload,run=other,zone=15))
        self.assertNotIn(start['run'],[row['id'] for row in away])
        self.call('finish',run=other,dist=9,coins=0)
        self.key=mine
        self.call('finish',run=start['run'],dist=10,coins=0)
        a=self.call('leaderboard')
        self.key=secrets.token_hex(32)
        self.call('profile')
        b=self.call('leaderboard')
        self.assertTrue(any(score['me'] for score in a))
        self.assertFalse(any(score['me'] for score in b))
    def test_champion(self):
        self.call('register',name='Seyhan')
        p=self.call('legend',slug='efe')
        self.assertEqual((p['hero'],p['legend'],p['coins']),(0,'efe',0))
        self.assertEqual(self.call('resume')['legend'],'efe')
        with self.assertRaises(ValueError): self.call('equip',item='demir',hero=0,price=0)
        self.assertEqual(self.call('hero',hero=0)['legend'],'')
    def test_daily_route_and_legend(self):
        from unittest.mock import patch
        self.call('register',name='Ova')
        with patch.object(gamecore.time,'time',return_value=1910198800) as clock:
            r=self.call('start',daily=True)
            clock.return_value+=110
            trace=[[i*10,i*125,0,0,0,0] for i in range(101)]
            turns=[(((r['seed']^0x17b3)*1664525+i*1013904223)>>31)&1 for i in range(4)]
            with self.assertRaisesRegex(ValueError,'rotası'):
                self.call('finish',run=r['run'],dist=1250,coins=0,trace=trace,turns=[])
            self.call('finish',run=r['run'],dist=1250,coins=0,trace=trace,turns=turns)
            self.assertEqual(self.call('legend',slug='pilot')['hero'],0)
            self.assertEqual(self.call('legend',slug='farmer')['hero'],2)
            self.assertEqual(self.call('resume')['legend'],'farmer')
            self.assertEqual(self.call('hero',hero=0)['legend'],'')
    def test_competitions(self):
        from unittest.mock import patch
        a,b,c=self.key,secrets.token_hex(32),secrets.token_hex(32)
        with patch.object(gamecore.time,'time',return_value=1810198800+604800*secrets.randbelow(10000)) as clock:
            for key in (a,b,c):
                self.key=key
                self.call('register',name='Koşucu')
            self.key=a
            with self.assertRaises(ValueError): self.call('legend',slug='farmer')
            with self.assertRaises(ValueError): self.call('season',district=15)
            self.assertEqual(self.call('season',district=1)['selected'],1)
            self.assertEqual(self.call('season',district=2)['selected'],1)
            r=self.call('start',daily=True)
            self.assertTrue(r['fixed'])
            self.call('finish',run=r['run'],dist=20,coins=0)
            self.call('finish',run=self.call('start',daily=True)['run'],dist=10,coins=0)
            prior=self.call('season')
            self.assertEqual(prior['teams'][1]['best'],20)
            self.assertEqual(prior['daily'][0]['best'],20)
            code=self.call('room',op='new')['code']
            with self.assertRaises(ValueError):self.call('room',op='join',code=code)
            self.assertIsNone(self.call('room',op='poll',code=code)['wait'])
            with self.assertRaises(ValueError):self.call('start',room=code)
            self.key=b
            self.assertEqual(self.call('start',daily=True)['seed'],r['seed'])
            self.call('room',op='join',code=code)
            self.key=c
            with self.assertRaises(ValueError):self.call('room',op='poll',code=code)
            with self.assertRaises(ValueError):self.call('room',op='join',code=code)
            self.key=b
            r2=self.call('start',room=code)
            self.assertFalse(self.call('room',op='poll',code=code)['ready'])
            with self.assertRaises(ValueError):self.call('start',room=code)
            self.key=a
            r1=self.call('start',room=code)
            self.assertTrue(self.call('room',op='poll',code=code)['ready'])
            self.assertEqual(r1['seed'],r2['seed'])
            self.assertEqual(r1['wait'],5)
            clock.return_value+=6
            self.call('live',run=r1['run'],hero=0,lane=-1,dist=11,zone=10,duel=True)
            self.key=b
            other=self.call('live',run=r2['run'],hero=0,lane=1,dist=9,zone=9,duel=True)
            self.assertEqual(other['dist'],11)
            self.call('finish',run=r2['run'],dist=9,coins=1)
            self.key=a
            self.assertEqual(self.call('room',op='poll',code=code)['score'],9)
            self.call('finish',run=r1['run'],dist=11,coins=0)
            self.assertEqual(self.call('season')['teams'][1]['best'],20)
            self.assertEqual(self.call('start')['champion']['best'],20)
            self.assertFalse(self.call('start')['fixed'])
            clock.return_value+=86400
            self.assertNotEqual(self.call('start',daily=True)['seed'],r['seed'])
            self.assertEqual(self.call('season')['daily'],[])
            clock.return_value+=6*86400
            self.assertIsNone(self.call('season')['selected'])
            self.assertEqual(self.call('start')['champion']['best'],20)

if __name__=="__main__":unittest.main()
