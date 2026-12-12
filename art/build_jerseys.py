"""Paint matching home and away-facing kit regions on the cast's existing UV sheet."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

im=np.array(Image.open(sys.argv[1]).convert('RGB'))
h,w=im.shape[:2]
r,g,b=im.astype(float).transpose(2,0,1)
mask=(g-np.maximum(r,b)<35)|(g<65)
names={'demir':('DEMİRSPOR',[63,163,222],[24,44,84]),'adanaspor':('ADANASPOR',[227,100,28],[247,238,218])}
for key,(club,color,accent) in names.items():
    out=im.copy();labels=[]
    for row in range(2):
        for col in range(4):
            x0=col*w//4;y0=row*h//2
            region=out[y0:y0+h//2,x0:x0+w//4]
            cut=mask[y0:y0+h//2,x0:x0+w//4]
            yy,xx=np.indices(cut.shape); ys,xs=np.where(cut)
            top=ys.min();height=ys.max()-top
            cx=np.median(xs[(ys>top+.24*height)&(ys<top+.4*height)])
            u=(xx-cx)/height;v=(yy-top)/height
            collar=.169+.032*np.maximum(0,1-np.abs(u)/.043)
            field=(v>collar)&(v<.484)&((np.abs(u)<.108)|(v<.315))
            stripe=(np.floor((u+.014)/.035)%2==0) if key=='demir' else ((np.abs(u)>.078)&(v<.315))
            kit=np.where(stripe[:,:,None],accent,color).astype(float)
            kit[(v<collar+.009)|( (v>.30)&(abs(u)>.108))]=accent
            luma=region.mean(axis=2)
            light=np.clip(.81+.22*(luma-np.mean(luma[cut&field]))/62,.56,1.17)
            region[field]=(kit*light[:,:,None]).clip(0,255).astype('uint8')[field]
            labels.append((int(x0+cx+(0 if row else .049)*height),int(y0+top+(.258 if row else .235)*height),height,row))
    for y in range(h):
        ix=np.flatnonzero(mask[y])
        if len(ix):
            for k in range(3):out[y,:,k]=np.interp(np.arange(w),ix,out[y,ix,k])
    result=Image.fromarray(out);draw=ImageDraw.Draw(result)
    for x,y,height,row in labels:
        def font(size):return ImageFont.truetype(sys.argv[3],max(7,round(height*size)))
        ink='#fff4dc' if key=='demir' else '#452615'
        if row:
            draw.text((x,y),club,font=font(.020),fill=ink,anchor='mm')
            draw.text((x,y+height*.061),'01',font=font(.084),fill=ink,anchor='mm',stroke_width=1,stroke_fill='#39414a')
        else:
            draw.polygon([(x-6,y-7),(x+6,y-7),(x+5,y+3),(x,y+8),(x-5,y+3)],fill=ink)
            draw.text((x,y),'01',font=font(.014),anchor='mm',fill='#26384b')
    result.save(Path(sys.argv[2])/(key+'.jpg'),quality=93,subsampling=0)
