// Each challenge is server-seeded. A duel room is private to its two runners.
let competition={},previewLegend='',waiting=null;
const invitation=new URL(location.href).searchParams.get('duel')?.toUpperCase();
let usedInvite=false;
const specials={
  efe:{hero:0,name:'Efe 01',line:'Söz sözdür gardaş! Zirveden geldik!'},
  pilot:{hero:0,name:'Portakal Pilot',line:'Kemerler bağlı mı gardaş?'},
  farmer:{hero:2,name:'Pamuk Ağası',line:'Pamuğu topladık, haydi eve!'}
};
window.cityPlay={
  call(kind){
    const names={dust:'rug',derby:course.seed%2?'blue':'red'};
    const k=names[kind]||kind;
    const msg={hose:'Çekil yeğenim, suluyom!',chair:'Dur hele yeğenim!',motor:'Gardaş nereye böyle?',
      minibus:'Cemalpaşa! Cemalpaşa!',red:'Kaplanlar! Adanaspor!',blue:'Şimşekler! Mavi Şimşekler!',
      efe:specials.efe.line,rug:'Çekilin hele, halı silkiyom!',pilot:specials.pilot.line,farmer:specials.farmer.line}[k];
    if(!msg)return;
    neighbourhood.hide();
    gameSound.shout(k,k==='rug'?1:k==='motor'?0:2,kind==='derby');
    say(msg);
  }
};
function showSecrets(body,champions=false){

  for(const [slug,v] of Object.entries(specials)){
    if((slug==='efe')!==champions)continue;
    const row=line(body,'','div'),target=player.unlocks[slug];
    row.className='shopRow';
    const preview=button(champions?'🏆 Efe 01':v.name,()=>{
      previewCast(v.hero,slug);

    });
    preview.dataset.preview=v.hero;
    preview.dataset.legend=slug;
    preview.className='castChoice';
    preview.setAttribute('aria-pressed',String(slug===previewLegend));
    const use=button(slug===player.legend?'Seçili':player.best>=target?'Seç':target.toLocaleString('tr-TR')+' m rekor',async()=>{
      player=await api('legend',{slug});
      runner.selectedIndex=player.hero;balance();
      $('#info').textContent=v.name;
      if($('#pageBody').dataset.view==='cast')await page('cast');
    });
    use.setAttribute('aria-label',v.name+' · '+use.textContent);
    use.disabled=player.best<target||player.legend===slug;
    row.append(preview,use);
  }
}
async function scoreTabs(body,scores,tab='Genel',data){
  body.replaceChildren();
  const tabs=line(body,'','div');tabs.className='scoreTabs';
  const content=line(body,'','div');
  const names=['Genel','Günlük','Haftalık','Mahalle'];
  let current;
  async function chooseTab(name){
    current=name;body.scrollTop=0;
    Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(name===names[i])));
    content.replaceChildren();
    if(name==='Genel')return showLeaders(content,scores);
    line(content,'Yükleniyor…');
    const info=data ||= await api('season');
    if(current!==name || !body.contains(content))return;
    content.replaceChildren();
    if(name==='Günlük'){
      content.append(button('Günün parkurunda koş →',()=>begin({daily:true})));
      line(content,'Bugün herkes aynı parkurda. Gece yarısı yenilenir.');
      return showLeaders(content,info.daily);
    }
    if(name==='Haftalık'){
      line(content,'Pazartesi günü birinci olan koşucu, bir hafta boyunca şehir panolarında.');
      return showLeaders(content,info.weekly);
    }
    const map=line(content,'','details');line(map,'İlçe haritası','summary');districtMap(map,info);
    const selected=info.teams[info.selected];
    line(content,selected?'Takımın · '+selected.name:'İlçeni seç','h3');
    line(content,'Her koşucunun haftalık rekoru takımına eklenir. Seçimin pazartesiye kadar geçerli.');
    const top=Math.max(1,...info.teams.map(t=>t.best));
    for(const t of [...info.teams].sort((a,b)=>b.best-a.best)){
      const card=line(content,'','div');card.className='teamCard';
      const title=line(card,t.name+' · '+t.count+' kişi','strong');
      line(title,t.best.toLocaleString('tr-TR')+' m','b');
      const bar=line(card,'','i');bar.style.width=t.best/top*100+'%';
      if(t===selected)card.classList.add('selected');
      if(!selected)card.append(button('Katıl',async()=>{
        const result=await api('season',{district:info.teams.indexOf(t)});
        player.district=t.name; if(body.contains(card))scoreTabs(body,scores,'Mahalle',result);
      }));
    }
  }
  for(const name of names)tabs.append(button(name,()=>chooseTab(name)));
  await chooseTab(tab);
}
function cancelRoom(){
  const state=waiting;waiting=null;
  if(state?.code)api('room',{op:'cancel',code:state.code}).catch(()=>{});
}
function racesPage(body){

  const feature=line(body,'','div');feature.className='daily01';
  feature.append(document.querySelector('[data-page=races] svg').cloneNode(true));
  const text=line(feature,'','div');line(text,'Günün parkuru','strong');line(text,'Herkes aynı rotada yarışıyor.');
  const daily=button('Yarışa başla  ›',()=>begin({daily:true}));
  daily.className='goRace';body.append(daily);

  line(body,'Canlı düello','h3');
  line(body,'Düelloda mola yok. Sayfadan ayrılırsan koşun biter.');
  body.append(button('Düello odası kur',()=>waitRoom(body,'new')));
  const form=line(body,'','form');form.className='rename';
  const field=line(form,'','input');field.maxLength=8;field.oninput=()=>field.value=field.value.toUpperCase();field.placeholder='Düello kodu';
  field.setAttribute('aria-label','Düello kodu');field.autocomplete='off';field.autocapitalize='characters';
  if(/^[A-F0-9]{8}$/.test(invitation))field.value=invitation;
  const join=button('Katıl',()=>waitRoom(body,'join',field.value.trim().toUpperCase()));
  form.onsubmit=e=>{e.preventDefault();join.click()};form.append(join);
}
const delayMs=n=>new Promise(resolve=>setTimeout(resolve,n));
async function waitRoom(body,op,code){
  if(waiting)return;
  const state=waiting={};
  gameSound.unlock();
  try{
    await flushScores();
    if(waiting!==state)return;
    let info=await api('room',{op,code});
    if(state!==waiting){api('room',{op:'cancel',code:info.code}).catch(()=>{});return}
    state.code=info.code;
    body.replaceChildren();
    line(body,info.code,'strong').className='roomCode';
    const msg=line(body,'Arkadaşın bekleniyor · 10 dk');
    const url=new URL(location.pathname,location.origin);url.searchParams.set('duel',info.code);
    body.append(button('Davet bağlantısını kopyala',async()=>{
      try{await navigator.clipboard.writeText(url.href);notice('Davet bağlantısı kopyalandı.')}
      catch{notice(url.href)}
    }));
    while(state===waiting && info.wait==null){
      await delayMs(2400);
      if(state!==waiting)return;
      if(document.hidden)continue;
      info=await api('room',{op:'poll',code:info.code});
    }
    if(waiting!==state)return;
    msg.textContent=info.opponent+' katıldı!';
    await begin({room:info.code,state,msg,opponent:info.opponent});
  }catch(e){
    if(waiting===state){cancelRoom();openPage('races');notice(e.message)}
  }
}
function showRival(peer){
  const out=$('#rival');
  if(peer.name)competition.opponent=peer.name;
  const score=peer.score??peer.dist;
  out.textContent=(competition.opponent||'Rakip')+' · '+(score==null?'Bağlanıyor…':Math.floor(score)+' m'+(peer.score!=null?' · Bitti':''));
  if(peer.score!=null){competition.finalPeer=peer.score;return []}
  if(peer.dist==null){competition.far=true;return []}
  const gap=Math.abs(peer.dist+Math.min(peer.delay||0,3.2)*runSpeed(peer.dist,false,course.version)-dist);
  competition.far=gap>(competition.far?36:48);
  if(gap>=65)return [];
  peer.received=performance.now();
  return [peer];
}
async function finishDuel(){
  const race=competition;
  if(!race.code)return;
  const mine=Math.floor(dist);
  $('#start').textContent='Yeni düello';
  const status=$('#duelResult');
  status.textContent='Rakibin bekleniyor…';
  let lastSeen=performance.now(),retry=4000;
  const deadline=lastSeen+240000;
  while(performance.now()<deadline && competition===race && mode==='over'){
    if(document.hidden){await delayMs(4000);continue}
    try{
      const info=race.finalPeer!=null?{score:race.finalPeer,opponent:race.opponent}
        :await api('room',{op:'poll',code:race.code});
      retry=4000;
      if(competition!==race||mode!=='over')return;
      if(info.score!=null){
        status.textContent=(info.score===mine?'Berabere':info.score>mine?'Kaybettin':'Kazandın!')+' · '+info.opponent+' '+info.score+' m';
        return;
      }
      if(info.live!=null)lastSeen=performance.now();
      if(info.live!=null)status.textContent=info.opponent+' koşuyor · '+Math.floor(info.live)+' m';
      else if(performance.now()-lastSeen>=16000){status.textContent='Rakibin bağlantısı kesildi.';return}
    }catch{retry=Math.min(16000,retry*2)}
    await delayMs(retry);
  }
  if(competition===race && mode==='over')status.textContent='Sonuç henüz alınamadı.';
}
