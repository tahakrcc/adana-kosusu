const kitsV2={sun:'Adana sıcağı',night:'Seyhan gecesi',gold:'Altın 01'};
function fieldV2(parent,label,max=24){
 const input=line(parent,'','input');input.placeholder=label;input.maxLength=max;
 input.setAttribute('aria-label',label);input.autocomplete='off';return input;
}
function promoPage(body){
 body.append(document.querySelector('[data-page=promo] svg').cloneNode(true));
 line(body,'@adanakosusu hikâyesindeki kodu gir, formanı dolabına ekle.');
 const code=fieldV2(body,'Instagram kodu');code.autocapitalize='characters';
 const claim=button('Hediyemi al',async()=>{
   const result=await api('promo',{code:code.value.trim()});player=result.player;
   openPage('shop');notice(kitsV2[result.reward]+' dolabında!');
 });
 claim.disabled=true;code.oninput=()=>claim.disabled=!code.value.trim();
 code.onkeydown=e=>{if(e.key==='Enter')claim.click()};
 body.append(claim);
 body.append(button('Mağazaya git',()=>openPage('shop')));
}
async function shareCard(title,score,detail){
 const c=document.createElement('canvas');c.width=1080;c.height=1920;
 const g=c.getContext('2d'),pic=new Image();pic.src='assets/seyhan.jpg';await pic.decode();
 const w=1920*pic.width/pic.height;g.drawImage(pic,(1080-w)*.37,0,w,1920);
 const grad=g.createLinearGradient(0,300,0,1740);
 grad.addColorStop(0,'#08233130');grad.addColorStop(.62,'#082331ee');grad.addColorStop(1,'#081c29');
 g.fillStyle=grad;g.fillRect(0,0,1080,1920);
 const type=(t,y,h,color='#fff4d2')=>{
  g.font='italic 1000 '+h+'px system-ui';g.textAlign='center';g.lineJoin='round';g.strokeStyle='#102c39';g.lineWidth=12;
  g.strokeText(t,540,y,935);g.fillStyle=color;g.fillText(t,540,y,935)
 };
 type('ADANA KOŞUSU',315,98,'#ffd245');type(title,865,64);type(score,1090,193,'#ffd245');type(detail,1220,61);
 type([player.name,player.district].filter(Boolean).join(' · '),1430,54);
 type('@adanakosusu',1550,52,'#ffd245');type('adana-kosusu.vercel.app',1620,38);
 const file=new File([await new Promise(done=>c.toBlob(done))],'Adana-Kosusu.png',{type:'image/png'});
 if(navigator.canShare?.({files:[file]}))try{return await navigator.share({files:[file]})}catch(e){if(e.name==='AbortError')return}
 const a=document.createElement('a');a.download=file.name;a.href=URL.createObjectURL(file);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#cardShare').onclick=()=>shareCard($('#zone').textContent,Math.floor(dist)+' m','Geçebilir misin gardaş?').catch(()=>notice('Kart oluşturulamadı.'));
