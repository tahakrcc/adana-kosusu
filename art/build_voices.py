"""Regenerate the Turkish dialogue pack with Python + edge-tts."""
import asyncio, json, pathlib, edge_tts
root=pathlib.Path(__file__).resolve().parents[1]/'assets'
lines=json.loads((root/'lines.js').read_text().split('=',1)[1].strip().rstrip(';'))
async def main():
    guard=asyncio.Semaphore(3)
    async def make(i,k,text):
        f=root/f'rol-{i}-{k}.mp3'
        if (i,k)==(3,0) or f.exists() and f.stat().st_size>1500:return
        async with guard:
            for n in range(3):
                try:
                    name='Emel' if i==1 else 'Ahmet'
                    c=edge_tts.Communicate(text,'tr-TR-'+name+'Neural',rate=['+12%','+5%','-7%','+14%','+2%'][i],pitch=['+6Hz','-7Hz','-11Hz','+33Hz','-3Hz'][i])
                    tmp=f.with_suffix('.part')
                    await c.save(str(tmp))
                    assert tmp.stat().st_size>1500
                    tmp.replace(f)
                    print(i,k,flush=True)
                    return
                except Exception as err:
                    print(i,k,str(err)[:150],flush=True)
                    await asyncio.sleep(1+n*2)
    await asyncio.gather(*(make(i,k,t) for k in range(len(lines[0])) for i,tbl in enumerate(lines) for t in [tbl[k]]))
asyncio.run(main())
