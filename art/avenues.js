import * as T from 'three';
import {batch} from './seyhan.js';
const names={2:'BÜYÜK SAAT',3:'ZİYAPAŞA',5:'BARAJ YOLU',11:'MENDERES',12:'GAZİPAŞA',13:'UĞUR MUMCU MEYDANI',14:'DÖRTYOL AĞZI',15:'ADANA GARI',16:'ÇUKUROVA ÜNİVERSİTESİ'};
const crown=new T.IcosahedronGeometry(1,0);
function facade(i,signboard){
 const g=new T.Group(),b=batch(),stone='#efd5a1',brick='#a44932',glass='#244251';
 function label(title,height,width=6,bg='#123945',z=.3){
  signboard(g,title,height,z,width,.83,'#fff2ce',bg)
 }
 if(i===15||i===13){
  // Twin wings, red tile cornices, high central arcade.
  for(let j=-3;j<=3;j++){
   const h=Math.abs(j)===3?6.5:j===0?7:5.4;
   b.box(stone,j*2.1,h/2,-2,2.11,h,4);
   b.box(brick,j*2.1,h+.18,-2,2.21,.39,4.5);
   b.box('#fff5ce',j*2.1,h-.2,.09,2.1,.17,.22);
   for(const y of [1.46,4.06]){
    b.box(glass,j*2.1,y,.052,1.15,1.66,.11);
    b.box('#e5c58c',j*2.1,y,.136,.07,1.7,.07);
   }
   b.box(brick,j*2.1-1,1.75,.06,.15,3.5,.18);
  }
  label('ADANA',5.98,3,brick);
  if(i===13){
   b.box('#c8b59b',0,.45,2,2.3,.9,1.6);
   b.box('#466a65',0,2.1,2,.85,2.9,.65,0,0,-.19);
   label('UĞUR MUMCU MEYDANI',.58,4,glass,2.93)
  }
 }else if(i===16||i===14){
  for(const d of [-1,1]){
   b.box(stone,3*d,2.4,0,.6,4.8,1);
   if(i===14)for(let j=0;j<3;j++)b.part(crown,['#ff2727','#ffaf20','#12e38e'][j],3*d,3.91-j*.48,.58,.2,.2,.13)
  }
  b.box(i===16?brick:glass,0,4.9,0,7.6,1.22,1);label(names[i],4.92,7,glass,.56);
  b.box('#677476',0,.05,-3,8,.08,7);
  if(i===14)for(let n=0;n<8;n++)b.box('#ffefcb',n-3.5,.11,.2,.63,.03,2.32)
 }else if(i===11||i===5){
  b.box('#1c9eb6',0,-.12,-12,23,.16,25);
  for(let n=0;n<40;n++)b.box('#8de6d4',9*Math.sin(n*23),-.03,-n*.57,1.6,.04,.12);
  for(let j=-5;j<=5;j++)b.box(stone,2*j,.47,.3,.17,.93,.17);
  b.box(stone,0,.94,.3,21,.12,.15);
  b.box('#fff1c9',0,.31,-3,4,.54,1.7);b.box(brick,0,.65,-3,3.86,.18,1.64);
  b.box(stone,0,2.33,-3,.086,4,.09);b.box('#fff9da',.75,2.7,-3,1.45,2.55,.09);
  label(names[i],1.4,4,glass,.46)
 }else{
  const h=i===2?3.8:i===12?10:7;
  b.box(i===12?'#f4b986':stone,0,h/2,-2,10,h,4);
  for(let j=-2;j<=2;j++){
   for(let y=1.4;y<h-1;y+=2.4){
    b.box(glass,j*1.86,y,.02,1.33,1.48,.11);
    b.box('#fff2ca',j*1.86,y-.71,.17,1.62,.22,.41);
   }
   b.box(i===2?brick:'#117c73',j*1.86,2.65,.55,1.87,.18,1.44,.2)
  }
  label(i===2?'BAKIRCILAR':i===12?'GAZİPAŞA • KİTAP':'ZİYAPAŞA • KAHVE',3.55,6)
 }
 for(const d of [-1,1]){
  const x=d*(i===15?8:4);
  b.box('#895231',x,1.18,1,.22,2.36,.22);
  for(let n=0;n<5;n++)b.part(crown,n%2?'#52933e':'#89aa39',x+Math.cos(n*3)*.55,2.8+Math.sin(n*2)*.55,1+Math.sin(n)*.5,.92,1.12,.91)
 }
 g.add(b.finish());return g
}
export function avenues(scene,signboard){
 const cache=new Map();
 return (s,place)=>{
  for(const g of cache.values())g.visible=false;
  const n=Math.floor(s.dist/320),i=s.routes[n],ahead=157-s.dist%320;
  if(!names[i]||ahead>88||ahead< -16)return;
  if(!cache.has(i)){const g=facade(i,signboard);cache.set(i,g);scene.add(g)}
  const g=cache.get(i);g.visible=true;g.rotation.y=-1.17;
  place(g,ahead,i===13?8.7:7.2)
 }
}
