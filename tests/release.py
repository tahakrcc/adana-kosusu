"""Test locally with python3 tests/release.py. Use --pg ONLY on a disposable, empty database."""
import io, json, os, secrets, sqlite3, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server, gamecore
pg='--pg' in sys.argv
if pg:
    from api.game import app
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
    def test_flow(self):
        self.assertFalse(self.call('profile')['named'])
        with self.assertRaises(ValueError):self.call('start')
        self.call('name',name='Deneme')
        self.assertEqual(self.call('hero',hero=4)['coins'],0)
        run=self.call('start')['run']
        self.call('live',run=run,dist=2,hero=4,lane=0,height=0)
        data=dict(run=run,dist=30,coins=16,bonus=1,trace=[[0,0,0,0,0],[10,150,0,0,0],[21,300,0,0,0]])
        with self.assertRaises(ValueError): self.call('finish',**dict(data,dist=5000))
        with self.assertRaises(ValueError): self.call('finish',**dict(data,trace=[]))
        for i in range(2):
            result=self.call('finish',**data)
            self.assertEqual(result['coins'],17)
            self.assertEqual(result['xp'],3)
            self.assertNotIn('goals',result)
        for i in range(2):self.assertEqual(self.call('equip',hero=4,item='scarf')['coins'],5)
        self.assertEqual(self.call('start',race=run)['ghost']['hero'],4)
        with self.assertRaises(ValueError):self.call('challenge')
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
