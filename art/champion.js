import * as T from 'three';

// Keep the original joints and animation channels. Each costume has its own
// geometry, including the face and shoes, and follows the same pivot points.
export function bindChampion(base,source) {
  const joints=[];
  source.updateMatrixWorld(true);
  base.updateMatrixWorld(true);
  source.traverse(part=>{
    if(!part.isMesh)return;
    const name=part.name.replace('efe_body','genc_body');
    const old=base.getObjectByName(name);
    const offset=part.getWorldPosition(new T.Vector3()).sub(old.getWorldPosition(new T.Vector3()));
    joints.push({name,old,offset,part});
  });
  for(const {name,old,offset,part} of joints){
    const pivot=new T.Group();
    pivot.name=name;
    pivot.position.copy(old.position);
    old.parent.add(pivot);
    pivot.add(...old.children.slice(),old);
    old.position.set(0,0,0);
    old.name=name+'_surface';
    old.userData.championPart=false;
    const alt=new T.Mesh(part.geometry,part.material);
    alt.name='efe_'+name;
    alt.position.copy(offset);
    alt.visible=false;
    alt.userData.championPart=true;
    pivot.add(alt);
  }
  for(const name of ['features_0','hand-1_0','hand1_0','sole-1_0','sole1_0'])
    base.getObjectByName(name).userData.championPart=false;
  base.userData.efe=false;
}
export function showChampion(actor,on){
  if(actor.userData.efe===undefined||actor.userData.efe===on)return;
  actor.userData.efe=on;
  actor.traverse(o=>{
    if(o.userData.championPart!==undefined)o.visible=o.userData.championPart===on;
  });
}
