import * as T from 'three';
import { add, lathe, oval, ring, roll, start, tau } from './mesh.js';
const {PI,sin,cos}=Math;
export function milk(){
 start('muzluSut',.32,.025);
 const cream='#fff7d8',honey='#ffb312',rim='#e8fcff';
 // Thick glass foot, faceted lower wall and a rolled lip.
 lathe((p,n)=>{
   const a=Math.atan2(p.x,p.z);
   const glint=Math.pow(Math.abs(cos(a+.92)),84)+.47*Math.pow(Math.abs(cos(a-.72)),150);
   const body=new T.Color(honey).lerp(new T.Color('#fff5af'),.28+.68*(p.y+.25)/.52);
   return body.lerp(new T.Color('#fffefa'),Math.min(1,glint+.12*Math.max(n.y,0)));
 },[[.002,-.264],[.131,-.264],[.149,-.255],[.15,-.22],[.166,-.147],[.184,.058],[.199,.209],[.201,.236],[.185,.247],[.001,.247]],[0,0,0],80);
 lathe((p,n)=>n.y>.15?'#f7ffff':'#bad9dc',[[.001,-.285],[.143,-.285],[.154,-.279],[.154,-.263],[.144,-.253],[.128,-.258] ]);
 ring(rim,[0,-.261,0],.148,.005);
 ring(rim,[0,.235,0],.2,.009);
 ring('#ffedbe',[0,.213,0],.198,.003);
 for(let i=0;i<24;i++){
   const a=tau*i/24;
   oval('#ffdf73',[.155*sin(a),-.201,.155*cos(a)],[.005,.047,.005],[.16*cos(a),0,-.16*sin(a)],6);
 }
 // Separate printed front and rear panels wrap around the taper.
 lathe('#075545',[[.166,-.154],[.195,.132]]);
 for(const [y,r] of [[-.151,.166],[.13,.195]])ring('#ffbe2e',[0,y,0],r,.004);
 for(const angle of [0,PI]){
   const arc=2.87,band=new T.CylinderGeometry(.196,.1665,.274,40,1,true,-arc/2,arc);
   add(band,'#ffffff',[0,-.011,0],[0,angle,0],(p,n,i)=>[band.attributes.uv.getX(i),1-band.attributes.uv.getY(i)]);
 }
 oval(cream,[0,.241,0],[.198,.056,.198],[],32);
 for(let i=0;i<79;i++){
   const a=i*2.4,r=.184*Math.sqrt(i/79),b=.007+roll()*.012;
   oval(i%3?'#fffaf0':'#ffe79b',[r*sin(a),.239+.055*Math.sqrt(1-(r/.198)**2),r*cos(a)],[b,.68*b,b],[],7);
 }
 // Two cut banana wheels, with peel, core and triangular clusters of seeds.
 for(let i=0;i<2;i++){
   const tilt=.22+i*.34;
   const x=-.161+i*.073,y=.273+i*.033,z=.02+i*.058;
   const at=(dx,dy,dz)=>[x+dx,y+dy*cos(tilt)+dz*sin(tilt),z+dz*cos(tilt)-dy*sin(tilt)];
   add(new T.CylinderGeometry(.095,.095,.049,32),honey,[x,y,z],[PI/2-tilt,0,0]);
   for(const side of [-1,1]){
     add(new T.CircleGeometry(.085,32),'#fff1a1',at(0,0,.025*side),[-tilt,0,0]);
     for(let j=0;j<6;j++){
       const a=j*PI/3;
       oval(j%2?'#ffdd78':'#ffe289',at(.041*sin(a),.041*cos(a),.026*side),[.014,.029,.002],[-tilt,0,-a],7);
       oval('#a3631a',at(.016*sin(a),.016*cos(a),.029*side),[.003,.007,.002],[-tilt,0,-a],7);
     }
   }
 }
 // Hollow paper straw with a helical red stripe.
 const angle=-.32,tip=[.211,.507,-.046];
 const origin=[tip[0]+.147*sin(angle),tip[1]-.147*cos(angle),tip[2]];
 const straw=new T.CylinderGeometry(.018,.018,.294,18,1,true);
 add(straw,'#fffdf6',origin,[0,0,angle]);
 for(let j=0;j<6;j++){
   const stripe=new T.PlaneGeometry(1,1,32,1);
   const pos=stripe.attributes.position;
   for(let k=0;k<pos.count;k++){
     const a=pos.getX(k)*tau,t=pos.getY(k);
     const yy=Math.min(.147,.147-.049*(j+.5+a/tau)-t*.022);
     pos.setXYZ(k,.0184*sin(a),Math.max(-.147,yy),.0184*cos(a));
   }
   stripe.computeVertexNormals();
   add(stripe,'#e22e26',origin,[0,0,angle]);
 }
 ring('#fff3df',tip,.017,.0025,[PI/2,angle,0],18);
 add(new T.CircleGeometry(.016,18),'#602219',tip,[PI/2,angle,0]);
}
