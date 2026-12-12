"""Make transparent cast portraits and a seamless river ambience for the game."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
import wave

root=Path(__file__).resolve().parents[1]
sheet=Image.open(root/'generated_images/exec-26a3340a-6bd6-4af3-b1bf-14093826f8ff.png').convert('RGB')
portraits=Image.new('RGBA',(4*112,112))
for i,(cx,top) in enumerate([(195,12),(575,17),(959,13),(1343,12)]):
    pix=np.asarray(sheet.crop((cx-48,top-3,cx+48,top+93))).astype(float)
    excess=pix[:,:,1]-np.maximum(pix[:,:,0],pix[:,:,2])
    alpha=np.clip((45-excess)/22,0,1)
    pix[:,:,1]=np.minimum(pix[:,:,1],np.maximum(pix[:,:,0],pix[:,:,2])+7)
    img=Image.fromarray(np.dstack((pix,alpha*255)).astype('uint8')).resize((112,112),Image.Resampling.LANCZOS)
    portraits.paste(img,(112*i,0))
portraits.save(root/'assets/mahalle-yuzleri.png')

rate=22050
seconds=8
t=np.arange(rate*seconds)/rate
freq=np.fft.rfftfreq(len(t),1/rate)
rng=np.random.default_rng(89)
def current():
    spectrum=np.fft.rfft(rng.standard_normal(len(t)))
    spectrum*=freq/(freq+105)/(1+(freq/1350)**1.5)
    stream=np.fft.irfft(spectrum,n=len(t))
    return stream*(.83+.12*np.sin(2*np.pi*t/4)+.05*np.sin(2*np.pi*t/seconds))
channels=[current(),current()]
for start,length,base,sweep,side in [(1.5,.21,2200,530,0),(1.79,.13,2480,280,0),(4.7,.33,1670,680,1),(6.4,.19,2090,510,0)]:
    sl=slice(int(start*rate),int((start+length)*rate))
    u=np.linspace(0,1,len(t[sl]))
    phase=np.cumsum(base+sweep*np.sin(3.8*u)+56*np.sin(26*u))*2*np.pi/rate
    bird=.17*np.sin(np.pi*u)**2*(np.sin(phase)+.13*np.sin(2*phase))
    channels[side][sl]+=bird
    channels[1-side][sl]+=.42*bird
data=np.stack(channels,axis=1)
with wave.open(str(root/'assets/seyhan-ambiyans.wav'),'wb') as f:
    f.setparams((2,2,rate,0,'NONE',''))
    f.writeframes((data/np.max(abs(data))*21000).astype('<i2').tobytes())
