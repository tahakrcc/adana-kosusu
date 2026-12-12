"""Build textured, jointed runner GLBs from a two-row front/back reference sheet.
Usage: python build_cast.py REFERENCE.png OUTPUT.glb (NumPy and Pillow).
"""
import io
import json
import math
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

image = np.array(Image.open(sys.argv[1]).convert("RGB"))
height, width = image.shape[:2]
efe = "--efe" in sys.argv
chef = "--chef" in sys.argv or efe
r, g, b = image.astype(float).transpose(2, 0, 1)
mask = (g - np.maximum(r, b) < 35) | (g < 65)
# Extend boundary colours into the background so filtering doesn't leave a green outline.
paint = image.copy()
for y, row in enumerate(mask):
    ix = np.flatnonzero(row)
    if len(ix):
        for channel in range(3):
            paint[y, :, channel] = np.interp(np.arange(width), ix, image[y, ix, channel])
atlas = io.BytesIO()
Image.fromarray(paint).save(atlas, "JPEG", quality=94, subsampling=0)
blob = bytearray()
doc = dict(asset=dict(version="2.0", generator="Adana cast workshop"), scenes=[dict(nodes=[])],scene=0,
           nodes=[], meshes=[], bufferViews=[], accessors=[], materials=[], images=[], textures=[])
def view(data):
    while len(blob)%4: blob.append(0)
    offset=len(blob);blob.extend(data)
    doc['bufferViews'].append(dict(buffer=0,byteOffset=offset,byteLength=len(data)))
    return len(doc['bufferViews'])-1
def attribute(data,kind):
    a=np.asarray(data,dtype='<u2' if kind=='SCALAR' else '<f4')
    item=dict(bufferView=view(a.tobytes()),componentType=5123 if kind=='SCALAR' else 5126,
              count=len(a),type=kind)
    if kind=='VEC3':
        item.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    doc['accessors'].append(item);return len(doc['accessors'])-1
def node(name,parent=None,translation=(0,0,0)):
    i=len(doc['nodes']);doc['nodes'].append(dict(name=name,translation=list(translation)))
    if parent is None:doc['scenes'][0]['nodes'].append(i)
    else:doc['nodes'][parent].setdefault('children',[]).append(i)
    return i
doc['images'].append(dict(mimeType='image/jpeg',bufferView=view(atlas.getvalue())))
doc['textures'].append(dict(source=0))
doc['materials'].append(dict(name='Cloth and skin',doubleSided=True,
    pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.94)))

class Figure:
    def __init__(self,i,back):
        x0=i*width//4;x1=(i+1)*width//4;y0=back*height//2;y1=(back+1)*height//2
        if chef:
            x0=back*width//2;x1=(back+1)*width//2;y0=0;y1=height
        ys,xs=np.where(mask[y0:y1,x0:x1])
        self.top=y0+ys.min();self.h=ys.max()-ys.min()
        self.cx=x0+np.median(xs[(ys>ys.min()+self.h*.25)&(ys<ys.min()+self.h*.4)])
        self.x0=x0;self.x1=x1;self.back=back;self.antennae=(i==3)
    def span(self,t,part,side):
        y=round(self.top+t*self.h)
        xx=np.flatnonzero(mask[y,self.x0:self.x1])+self.x0
        side=side*(-1 if self.back else 1)
        cutoff=np.interp(t,[.16,.205,.29,.38,.49,.575],[.072,.086,.099,.103,.11,.128])*self.h
        if chef:
            cutoff=np.interp(t,[.16,.205,.29,.34,.40,.49,.55,.61],[.071,.094,.095,.094,.103,.117,.122,.12])*self.h
        if efe:
            cutoff=np.interp(t,[.16,.195,.235,.31,.38,.49,.57,.61],[.074,.094,.090,.085,.093,.111,.107,.104])*self.h
        if part=='arm':
            xx=xx[(xx-self.cx)*side>cutoff]
            if t>(.302 if efe else .32) and len(xx):
                # Separate sleeve and hand from the jacket hem behind them.
                runs=np.split(xx,np.flatnonzero(np.diff(xx)>2)+1)
                xx=runs[-1] if side>0 else runs[0]
        elif part=='body' and .167<t<.58:xx=xx[abs(xx-self.cx)<=cutoff+1]
        elif part=='body' and t<.16:xx=xx[abs(xx-self.cx)<.095*self.h]
        elif part=='leg':
            xx=xx[(xx-self.cx)*side>=0]
            # At hip height the relaxed hands share scanlines with the thighs.
            # Keep only the trouser silhouette nearest the central seam.
            if t<.62 and len(xx):
                runs=np.split(xx,np.where(np.diff(xx)>2)[0]+1)
                xx=min((seg for seg in runs if len(seg)>0),key=lambda seg:abs(np.mean(seg)-self.cx))
        if self.antennae and part=='body' and t<.074 and len(xx):
            # Antennae are separate tubes in the scene. Trace only the central
            # shell here so disconnected antenna pixels never form a solid brim.
            runs=np.split(xx,np.flatnonzero(np.diff(xx)>1)+1)
            xx=next((run for run in runs if run[0]<=self.cx<=run[-1]),[])
        if len(xx)<2:return None
        return xx[0]+min(1.6,(xx[-1]-xx[0])*.15),xx[-1]-min(1.6,(xx[-1]-xx[0])*.15)

# Longitudinal sections measured against each character's own reference.
# Each row is (height from crown in body lengths, front depth, back depth),
# with depths in metres. Ears, hat brims and collars affect width independently.
head_sections = [
    [(0,.012,.014),(.018,.062,.075),(.042,.084,.099),(.074,.085,.101),
     (.100,.083,.096),(.117,.080,.084),(.129,.071,.075),(.141,.055,.069),(.168,.061,.068),(.205,.092,.089)],
    [(0,.014,.017),(.022,.071,.080),(.052,.090,.100),(.09,.095,.107),
     (.123,.090,.103),(.15,.077,.090),(.181,.082,.085),(.205,.096,.094)],
    [(0,.025,.029),(.020,.091,.095),(.043,.107,.109),(.057,.094,.107),
     (.076,.088,.103),(.11,.087,.095),(.132,.082,.083),(.148,.059,.074),
     (.17,.061,.072),(.205,.092,.090)],
    [(.056,.014,.017),(.069,.064,.073),(.088,.095,.104),(.116,.103,.111),
     (.145,.092,.102),(.165,.071,.083),(.18,.061,.070),(.205,.092,.088)]
]

def head_depth(t, back):
    rows = head_sections[i]
    # Average over a few image rows for smooth tangents at section boundaries.
    heights = [row[0] for row in rows]
    depths = [row[1+back] for row in rows]
    return np.interp(t + np.array([-.004, 0, .004]), heights, depths) @ [.25, .5, .25]

def make_mesh(owner,part,side,t0,t1,pivot):
    positions=[];uv=[];indices=[]
    for back in (0,1):
        base=len(positions);shape=views[back];rings=[]
        levels=np.linspace(t0,t1,max(8,round((t1-t0)*135)))
        segments=20
        if part=='body':
            levels=np.unique(np.r_[levels,np.linspace(t0,.19,74)])
            segments=48
        for t in levels:
            span=views[0].span(t,part,side);texspan=shape.span(t,part,side)
            if span is None or texspan is None:continue
            left,right=span
            if part=='body' and t<.24:
                # Smooth the traced outline over neighbouring image rows. Keep UVs
                # on the original row so the eyes, beard and scarf stay registered.
                samples=[(views[0].span(np.clip(t+d,.001,.998),part,side),w)
                         for d,w in [(-.006,1),(-.003,3),(0,5),(.003,3),(.006,1)]]
                valid=[(edge,w) for edge,w in samples if edge is not None]
                left,right=np.average([edge for edge,w in valid],axis=0,weights=[w for edge,w in valid])
            cx=((left+right)*.5-views[0].cx)*scale
            radius=max(.003,(right-left)*.5*scale)
            depth=radius*(.85 if part!='body' or t<.17 else .68)
            if part=='leg' and t>.90:depth=max(depth,.099)
            offset=.043*max(0,(t-.89)/.11) if part=='leg' else 0
            if efe and part=='leg':
                depth=max(depth, np.interp(t,[.49,.58,.71,.9,.94,.99],[.116,.098,.074,.053,.084,.124]))
            face=part=='body' and t<.24
            if face:
                blend=np.clip((t-.195)/.045,0,1)
                blend=blend*blend*(3-2*blend)
                depth=(1-blend)*head_depth(t,back)+blend*depth
            row=len(positions);rings.append(row)
            for a in np.linspace(0,math.pi,segments+1):
                lateral=-math.cos(a)
                f=(1+lateral)*.5
                tx=texspan[0]+(texspan[1]-texspan[0])*(1-f if back else f)
                curve=math.sin(a)
                relief=0
                if face and not back:
                    # Broad facial plane, rounded temples. Confine nose relief
                    # to its actual position in the sheet rather than the entire row.
                    curve=(1-blend)*math.sqrt(max(0,1-lateral**4))+blend*curve
                    if i<3:
                        nose_y=.094 if efe else (.076,.083,.096)[i]
                        tip=math.exp(-((t-nose_y)/.010)**2-(lateral/.19)**2)
                        bridge=math.exp(-((t-nose_y+.015)/.022)**2-(lateral/.15)**2)
                        relief=.012*tip+.008*bridge
                x=cx+radius*lateral
                if face and i in (0,2):
                    ear_y=.092 if efe else (.081 if i==0 else .086)
                    ear_band=math.exp(-((t-ear_y)/.022)**4)
                    # An ear sits back from the cheek. Let it project sideways
                    # only near the seam shared by the front and back surfaces.
                    ear=ear_band*abs(lateral)**4
                    x-=.009*lateral*ear
                    if not back:
                        curve*=1-.42*ear
                z=offset+(1 if not back else -1)*depth*curve+relief
                positions.append(np.array([x,H*(1-t),z])-pivot)
                uv.append((tx/width,(shape.top+t*shape.h)/height))
        for first,following in zip(rings,rings[1:]):
            for k in range(segments):
                a=first+k;b=following+k
                indices.extend([a,b,a+1,a+1,b,b+1] if not back else [a,a+1,b,a+1,b+1,b])
    if not indices:return
    pos=np.array(positions);idx=np.array(indices).reshape(-1,3);norm=np.zeros_like(pos)
    faces=np.cross(pos[idx[:,1]]-pos[idx[:,0]],pos[idx[:,2]]-pos[idx[:,0]])
    for k in range(3):np.add.at(norm,idx[:,k],faces)
    norm/=np.maximum(1e-10,np.linalg.norm(norm,axis=1)[:,None])
    primitive=dict(attributes=dict(POSITION=attribute(pos,'VEC3'),NORMAL=attribute(norm,'VEC3'),TEXCOORD_0=attribute(uv,'VEC2')),
                   indices=attribute(indices,'SCALAR'),material=0)
    mesh=doc['nodes'][owner].get('mesh')
    if mesh is None:
        mesh=len(doc['meshes']);doc['nodes'][owner]['mesh']=mesh;doc['meshes'].append(dict(primitives=[]))
    doc['meshes'][mesh]['primitives'].append(primitive)

for i,name in ([(0,'efe' if efe else 'usta')] if chef else enumerate(('genc','teyze','dayi','hamam'))):
    views=[Figure(i,j) for j in (0,1)]
    H=2.0 if chef else [2.02,1.90,1.98,2.09][i];scale=H/views[0].h
    root=node(name);zero=np.zeros(3)
    suffix=4 if chef and not efe else i
    top=.056 if i==3 else .001
    make_mesh(node(name+'_body',root),'body',0,top,.532 if efe else .54 if chef else .612 if i==1 else .515,zero)
    for side in (-1,1):
        def pivot(part,t):
            a,b=views[0].span(t,part,side)
            return np.array([((a+b)*.5-views[0].cx)*scale,H*(1-t),0])
        shoulder=pivot('arm',.21);arm=node(f'arm{side}_{suffix}',root,shoulder)
        make_mesh(arm,'arm',side,.192 if efe else .176,.36,shoulder)
        elbow=pivot('arm',.35);forearm=node(f'elbow{side}_{suffix}',arm,elbow-shoulder)
        make_mesh(forearm,'arm',side,.34,.600 if efe else .598 if chef else .576,elbow)
        hip=pivot('leg',.50);leg=node(f'leg{side}_{suffix}',root,hip)
        make_mesh(leg,'leg',side,.505 if efe else .527 if chef else .592 if i==1 else .493,.746,hip)
        knee=pivot('leg',.725);lower=node(f'knee{side}_{suffix}',leg,knee-hip)
        make_mesh(lower,'leg',side,.713,.944 if efe else .923,knee)
        ankle=pivot('leg',.923 if efe else .911);foot=node(f'foot{side}_{suffix}',lower,ankle-knee)
        make_mesh(foot,'leg',side,.928 if efe else .899,.999,ankle)

while len(blob)%4:blob.append(0)
doc['buffers']=[dict(byteLength=len(blob))]
raw=json.dumps(doc,separators=(',',':')).encode()
raw+=b' '*((-len(raw))%4)
out=struct.pack('<4sII',b'glTF',2,28+len(raw)+len(blob))+struct.pack('<I4s',len(raw),b'JSON')+raw+struct.pack('<I4s',len(blob),b'BIN\0')+blob
Path(sys.argv[2]).write_bytes(out)
