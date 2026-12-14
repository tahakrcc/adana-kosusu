let playerKey = gameStorage.getItem(storeKey);
const pendingKey = 'adana.finishes';
function newKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
    v.toString(16).padStart(2, '0'),
  ).join('');
}
let player,
  runId = '',
  peers = [],
  soundOn = gameStorage.getItem('adana.sound') !== 'off',
  sending = false;
const itemNames = {
  cap01: '01 şapka ve zincir',
  flowers: 'Portakal çiçeği sepeti',
  samovar: 'Çaycı semaveri',
  wings: 'Pembe papyon ve kanatlar',
  pepper: 'Acı biber dizisi',
  scarf: 'Turuncu fular',
  pack: 'Gezgin sırt çantası',
  demir: 'Adana Demirspor forması',
  adanaspor: 'Adanaspor forması',
};
const currency = (n) => (n * 0.5).toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' ₺';
async function api(route, data = {}, credential = playerKey) {
  if (!credential) throw Error('Önce oyuncu adını gir.');
  const res = await fetch('/api/game?action=' + encodeURIComponent(route), {
    signal: globalThis.AbortSignal?.timeout?.(route === 'live' ? 3500 : 16000),
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + credential },
    body: JSON.stringify(data),
  });
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error('Oyun sunucusuna bağlanılamadı.');
  const result = await res.json();
  if (!res.ok) throw Object.assign(new Error(result.error), { status: res.status });
  return result;
}
function balance() {
  $('#funds01').textContent = $('#wallet').textContent = currency(player.coins);
  $('#user').textContent = player.name;
  $('#best').textContent = 'Rekor  ' + player.best.toLocaleString('tr-TR') + ' m';
}
// Keep unsent runs in memory if storage fills up mid-run.
let memoryQueue, flushTask;
function queuedScores() {
  if (memoryQueue) return memoryQueue;
  try {
    const list = JSON.parse(gameStorage.getItem(pendingKey) || '[]');
    if (Array.isArray(list)) return list.filter((s) => s && typeof s.run === 'string');
  } catch {}
  return [];
}
function saveQueue(list) {
  memoryQueue = gameStorage.setItem(pendingKey, JSON.stringify(list)) ? null : list;
  if (memoryQueue?.length) notice('Depolama dolu. Koşun kaydedilene kadar sayfayı açık tut.');
}
function flushScores() {
  if (flushTask) return flushTask;
  flushTask = (async () => {
    while (true) {
      const score = queuedScores()[0];
      if (!score) break;
      try {
        player = await api('finish', score);
        balance();
      } catch (error) {
        if (error.status !== 400) throw error;
        gameStorage.setItem('adana.lastRejected', JSON.stringify(score));
        notice('Koşu kaydedilemedi. ' + error.message);
        if ($('#share').dataset.race === score.run) $('#share').hidden = true;
      }
      if ($('#share').dataset.race === score.run) $('#share').disabled = false;
      const rest = queuedScores().filter((x) => x.run !== score.run);
      saveQueue(rest);
    }
  })().finally(() => {
    flushTask = null;
  });
  return flushTask;
}
function bankRun() {
  if (!runId) return;
  const pending = queuedScores();
  $('#share').dataset.race = runId;
  pending.push({
    run: runId,
    dist: Math.floor(dist),
    coins: coins - run.bonus,
    bonus: run.bonus,
    trace: run.trace,
    turns: run.turns,
  });
  runId = '';
  peers = [];
  saveQueue(pending);
  syncPending();
}
function notice(text) {
  document.querySelector('#status').textContent = text;
}
function previewCast(id,slug='') {
  previewLegend=slug;
  castPreview = id;
  const desc = $('#ability');
  if (desc) desc.textContent = skills[id] || '';
  const line = specials[slug]?.line ||
    [
      'Gardaş, bi elli kuruşun var mı?',
      'He komşum, dinliyorum!',
      'Çaylar benden gardaş!',
      'Lülülü!',
      'Sıcak sıcak! Kebabın dumanı üstünde!',
    ][id] || '';
  $('#castLine').textContent = line;
  for (const b of document.querySelectorAll('[data-preview]')) {
    b.setAttribute('aria-pressed', String(Number(b.dataset.preview) === id && (b.dataset.legend||"")===slug));
  }
  if(slug)gameSound.shout(slug,id);else gameSound.voice(id, line);
}
const signatures = ['cap01', 'flowers', 'samovar', 'wings', 'pepper'];
let fittingRoom = null;
let spinStart;
canvas.addEventListener('pointerdown', (e) => {
  if (!fittingRoom) return;
  spinStart = { x: e.clientX, spin: fittingRoom.spin, id: e.pointerId };
  fittingRoom.dragging = true;
});
canvas.addEventListener('pointermove', (e) => {
  if (!fittingRoom || spinStart?.id !== e.pointerId) return;
  fittingRoom.spin =
    spinStart.spin +
    ((e.clientX - spinStart.x) * Math.PI * 2) / Math.max(280, Math.min(canvas.clientWidth, 620));
});
for (const event of ['pointercancel', 'lostpointercapture', 'pointerup'])
  canvas.addEventListener(event, () => {
    if (fittingRoom) fittingRoom.dragging = false;
    spinStart = null;
  });

function outfitForFrame() {
  const hero = fittingRoom?.hero ?? (castPreview >= 0 ? castPreview : runner.selectedIndex);
  return fittingRoom?.look || player?.outfits?.[hero] || player || {};
}
function shop(
  body,
  hero = player.hero,
  item = signatures[hero],
  back = [1, 2, 3].includes(hero),
  showActual = false,
) {
  const actual = player.outfits[hero],
    slot = ['demir', 'adanaspor',...Object.keys(kitsV2)].includes(item) ? 'jersey' : 'equipped';
  const active = actual[slot] === item,
    owned = player.owned.includes(item),
    price = owned ? 0 : player.prices[item];
  const state = {
    hero,
    look: showActual ? actual : { ...actual, [slot]: item },
    back,
    spin: 0,
    close: fittingRoom?.close ?? false,
  };
  fittingRoom = state;
  body.replaceChildren();
  const bar = document.createElement('div');
  bar.className = 'fittingBar';
  const available = 5;
  const change = (step) => shop(body, (hero + step + available) % available);
  const prev = button('‹', () => change(-1)),
    next = button('›', () => change(1));
  prev.setAttribute('aria-label', 'Önceki karakter');
  next.setAttribute('aria-label', 'Sonraki karakter');
  bar.append(prev);
  line(bar, runner.options[hero].text, 'strong');
  bar.append(next);
  const tools = document.createElement('div');
  tools.className = 'turntable';
  const flip = button('Çevir', () => {
    state.spin = 0;
    state.back = !state.back;
  });
  const zoom = button('', () => {
    state.close = !state.close;
    labelView();paintTools();
  });
  function labelView() {
    zoom.textContent = state.close ? 'Tam boy' : 'Yakınlaş';
    zoom.setAttribute('aria-pressed', String(state.close));
  }
  labelView();
  function toolIcon(el,paths){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',paths);svg.append(path);
    const label=document.createElement('span');label.textContent=el.textContent;
    el.setAttribute('aria-label',el.textContent);el.title=el.textContent;
    el.replaceChildren(svg,label);
  }
  const paintTools=()=>{
    toolIcon(zoom,state.close?'M7 8V3M7 8H2M17 8V3M17 8H22M7 16V21M7 16H2M17 16V21M17 16H22':'M4 9V4H9M15 4H20V9M4 15V20H9M15 20H20V15');
  };
  toolIcon(flip,'M5 6V11H10M5 11A8 8 0 1 1 6 17');paintTools();
  tools.append(flip, zoom);
  body.append(bar);
  const categories=tabs01(body,['Aksesuar','Forma'],slot==='jersey'?1:0,i=>{
    shop(body,hero,i?'demir':signatures[hero],!i&&[1,2,3].includes(hero));
  });
  categories.append(tools);
  const rack = document.createElement('div');
  rack.className = 'rack';
  body.append(rack);
  for (const id of [signatures[hero], 'scarf', 'pack', 'demir', 'adanaspor',...Object.keys(kitsV2).filter(k=>player.owned.includes(k))]) {
    if((slot==='jersey')!==(['demir','adanaspor',...Object.keys(kitsV2)].includes(id)))continue;
    const chosen = actual.equipped === id || actual.jersey === id;
    const b = button('', () =>
      shop(body, hero, id, id === 'pack' || ['flowers', 'samovar', 'wings'].includes(id)),
    );
    b.dataset.item = id;
    b.setAttribute('aria-pressed', String(id === item));
    const icon = document.createElement('i');
    icon.setAttribute('aria-hidden', 'true');
    b.append(icon);
    const name = line(b, kitsV2[id]||itemNames[id], 'span');
    line(
      name,
      chosen ? 'Üzerinde' : player.owned.includes(id) ? 'Dolabında' : currency(player.prices[id]),
      'small',
    );
    rack.append(b);
    if(id===item)requestAnimationFrame(()=>{if(b.isConnected)rack.scrollTop=Math.max(0,b.offsetTop-rack.offsetTop-rack.clientHeight+b.offsetHeight)});
  }
  const champion=player.legend==='efe';
  const different = champion || hero !== player.hero || (player.legend && slot!=='jersey');
  if(champion)line(body,'Efe’nin şampiyon kıyafeti sabit.');
  else if(player.legend && hero===player.hero && slot!=='jersey')line(body,'Bu aksesuar temel karaktere özel.');
  const label = different
    ? 'Karakteri seç'
    : active
      ? 'Çıkar'
      : owned
        ? 'Giy'
        : 'Satın al ve giy · ' + currency(price);
  const action = button(label, async () => {
    if (different) {
      fittingRoom = null;
      body.dataset.view = 'cast';
      await page('cast');
      if (body.dataset.view === 'cast'){
        body.querySelector('.tabs01 button').click();previewCast(hero);
      }
      return;
    }
    player = await api('equip', { hero, item: active ? '' : item, slot, price });
    balance();
    if (fittingRoom !== state) return;
    shop(body, hero, item, back, active);
  });
  action.id = 'wear';
  action.disabled = !different && player.coins < price;
  if (action.disabled) action.textContent = currency(price - player.coins) + ' eksik';
  body.append(action,button('Hediye kodu kullan',()=>openPage('promo')));
}
function home() {
  menuGrid(false);
  delete run.previewCar;
  $('#quip').textContent='';window.speechSynthesis?.cancel();
  cancelRoom();
  fittingRoom = null;
  previewCast(-1);
  $('#pageBody').dataset.view = '';
  $('#pageBody').replaceChildren();
  document.querySelector('#sheet').hidden = true;
  document.querySelector('#home').hidden = false;
  notice('');
}
function button(title, fn) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = title;
  b.onclick = async () => {
    b.disabled = true;
    try {
      await fn();
    } catch (e) {
      notice(e.message);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
const pageNames={races:'Yarışlar',cast:'Karakterler',garage:'Garaj',shop:'Mağaza',leaders:'Liderlik',district:'İlçe',community:'Tribün',quiz:'Adanalılık testi',promo:'Hediye kodu',settings:'Ayarlar'};
const quick=$('#pageLinks'),jumpPages=$('#jumpPages');
function menuGrid(open){
  quick.hidden=!open;jumpPages.setAttribute('aria-expanded',String(open));
  if(open)quick.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
jumpPages.onclick=()=>menuGrid(quick.hidden);
for(const [id,title] of Object.entries(pageNames)){
  const link=button(title,()=>{home();openPage(id)});
  link.dataset.target=id;
  const art=document.querySelector('[data-page="'+id+'"] svg');
  if(art)link.prepend(art.cloneNode(true));
  quick.append(link);
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&mode==='menu'&&!$('#sheet').hidden&&!document.querySelector('#access:not([hidden])')){
   e.preventDefault();$('#back').click();
 }
});
function tabs01(parent,labels,active,change){
 const nav=line(parent,'','div');nav.className='tabs01';
 labels.forEach((name,i)=>{
   const el=line(nav,name,'button');el.type='button';
   el.onclick=()=>{
     Array.from(nav.querySelectorAll(':scope > button')).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
     change(i);
   };
   el.setAttribute('aria-pressed',String(i===active));
 });
 return nav;
}
async function page(view) {
  menuGrid(false);
  for(const el of quick.children)el.disabled=el.dataset.target===view;
  document.querySelector('#home').hidden = true;
  panel.scrollTop = 0;
  document.querySelector('#sheet').hidden = false;
  const title01=$('#pageTitle');
  title01.textContent=pageNames[view];
  const icon=document.querySelector('[data-page="'+view+'"] svg');
  if(icon)title01.prepend(icon.cloneNode(true));
  title01.focus({preventScroll:true});
  const body = document.querySelector('#pageBody');
  body.replaceChildren();body.scrollTop=0;
  notice('');
  if(view!=='shop')fittingRoom=null;
  if(view!=='garage')delete run.previewCar;
  if(view==='promo')return promoPage(body);
  if(view==='community'||view==='district')return communityPage(body,view);
  if(view==='garage')return garagePage(body);
  if(view==='quiz')return quizPage(body);
  if(view==='races')return racesPage(body);
  if (view === 'cast') {
    line(body, '').id = 'ability';
    body.append(button('▶ Açılışı izle', () => story.launch(castPreview, true)));
    previewCast(player.hero,player.legend);
    await flushScores();
    if (body.dataset.view !== view) return;
    const bio=line(body,'','div');bio.className='bio01';bio.append(body.firstChild,body.children[1]);
    const groups=[];
    const active=player.legend==='efe'?1:player.legend?2:0;
    tabs01(body,['Mahalle','Şampiyon','Gizli'],active,i=>{
      groups.forEach((el,j)=>el.hidden=i!==j);
      groups[i].querySelector('[data-preview]')?.click();
    });
    for(let i=0;i<3;i++){const g=line(body,'','div');g.className='castGroup';g.hidden=i!==active;groups.push(g)}
    showSecrets(groups[1],true);
    for (const [i, opt] of Array.from(runner.options).entries()) {
      const price = player.owned.includes('hero' + i) ? 0 : player.heroPrices[i];
      const row = document.createElement('div');
      row.className = 'shopRow';
      const title = document.createElement('button');
      title.type = 'button';
      title.className = 'castChoice';
      title.textContent = opt.textContent;
      title.dataset.preview = i;
      title.setAttribute('aria-label', opt.textContent + ' sahnesini göster');
      title.setAttribute('aria-pressed', String(!previewLegend && castPreview === i));
      title.onclick = () => previewCast(i);
      const action = button(
        !player.legend && i === player.hero ? 'Seçili' : price === 0 ? 'Seç' : currency(price) + ' · Aç',
        async () => {
          player = await api('hero', { hero: i, price });
          balance();
          runner.selectedIndex = player.hero;
          $('#info').textContent = opt.textContent;
          if (body.dataset.view === 'cast') await page('cast');
        },
      );
      action.disabled = (!player.legend && i === player.hero) || player.coins < price;
      row.append(title, action);
      groups[0].append(row);
    }
    showSecrets(groups[2]);
  } else if (view === 'leaders') {
    line(body, 'Yükleniyor…');
    await flushScores().catch(() => {});
    const scores = await api('leaderboard');
    if (body.dataset.view !== 'leaders') return;
    body.replaceChildren();
    await scoreTabs(body, scores);
  } else if (view === 'shop') {
    await flushScores();
    if (body.dataset.view !== view) return;
    shop(body);
  } else {
    settingsPage(body);
  }
}
function settingsPage(body) {
  const blocks=[];
  tabs01(body,['Oyun','Ses','Hesap'],0,i=>{blocks.forEach((el,j)=>el.hidden=i!==j);body.scrollTop=0});
  for(let i=0;i<3;i++){const block=line(body,'','div');block.className='settingGroup';block.hidden=i!==0;blocks.push(block)}
  const [display,audio,profile]=blocks;
  line(profile,'Oyuncu adı','h3');
  const account = line(profile, '', 'form');
  account.className = 'rename';
  const input = document.createElement('input');
  input.value = player.name;
  input.maxLength = 24;
  input.required = true;
  input.setAttribute('aria-label', 'Oyuncu adı');
  input.autocomplete = 'nickname';
  const save = button('Kaydet', async () => {
    player = await api('name', { name: input.value });
    balance();
    input.value = player.name;
    notice('Adın kaydedildi.');
  });
  account.onsubmit = (e) => {
    e.preventDefault();
    save.click();
  };
  account.append(input, save);
  function toggle(title, value, fn) {
    const item = button('', () => {
      value = fn();
      draw();
    });
    function draw() {
      item.replaceChildren();
      line(item, title, 'span');
      line(item, value, 'b');
    }
    draw();
    item.className = 'pref';
    (title==='Ses'?audio:display).append(item);
  }
  const switchText = (on) => (on ? 'Açık' : 'Kapalı');
  toggle('Grafik', lowQuality ? 'Performans' : 'Yüksek', () => {
    lowQuality = !lowQuality;
    gameStorage.setItem('adana.low', lowQuality ? 'yes' : 'no');
    return lowQuality ? 'Performans' : 'Yüksek';
  });
  toggle('Azaltılmış hareket', switchText(reducedMotion), () => {
    reducedMotion = !reducedMotion;
    gameStorage.setItem('adana.motion', reducedMotion ? 'off' : 'on');
    return switchText(reducedMotion);
  });
  toggle('Ses', switchText(soundOn), () => {
    soundOn = !soundOn;
    gameSound.setEnabled(soundOn);
    gameStorage.setItem('adana.sound', soundOn ? 'on' : 'off');
    return switchText(soundOn);
  });
  for (const [key, title] of Object.entries({ music: 'Müzik', effects: 'Efektler', speech: 'Konuşma' })) {
    const row = line(audio, title, 'label'),
      level = document.createElement('input');
    level.type = 'range';
    level.min = 0;
    level.max = 100;
    level.value = gameSound.levels[key];
    const percent=line(row,level.value+'%','b');
    level.setAttribute('aria-label',title);
    level.oninput = () => {gameSound.setLevel(key, Number(level.value));percent.textContent=level.value+'%'};
    row.append(level);
  }
  if(window.clips?.supported)toggle('Son 10 saniyeyi kaydet',switchText(clips.enabled),()=>clips.toggle());
  story.settings(display);
  audio.append(display.querySelector('details'));
  accountSettings(profile);
}
function openPage(view) {
  const body = $('#pageBody');
  body.dataset.view = view;
  page(view).catch((e) => {
    if (body.dataset.view !== view) return;
    body.replaceChildren(button('Yenile', () => openPage(view)));
    notice(e.message);
  });
}
document.querySelectorAll('[data-page]').forEach((b) => (b.onclick = () => openPage(b.dataset.page)));
document.querySelector('#back').onclick = () => {
  if(!quick.hidden){menuGrid(false);jumpPages.focus();return}
  const origin=$('#pageBody').dataset.view;
  requestAnimationFrame(()=>document.querySelector('[data-page="'+origin+'"]')?.focus({preventScroll:true}));
  document.querySelector('#pageBody').dataset.view = '';
  home();
};
async function begin(opts={}) {
  if(mode==='over'&&competition.code){enterLobby();openPage('races');return}
  if(mode==='over'&&competition.daily)opts={daily:true};
  if($('#start').disabled)return;
  gameSound.quietVoice();
  gameSound.unlock();
  const b = document.querySelector('#start');
  b.disabled = true;
  notice('');
  try {
    if (mode !== 'paused') {
      await flushScores();
      const sent=performance.now();
      const info = await api('start', { race: opts.daily||opts.room?null:challenge,daily:opts.daily,room:opts.room, intro: !gameStorage.getItem('adana.intro') });
      if(opts.room){
        const target=(sent+performance.now())/2+info.wait*1000;
        let ready=false;
        while(waiting===opts.state){
          const left=target-performance.now();
          if(document.hidden || left < -3000)throw Error('Başlangıç kaçtı. Yeni düello oluştur.');
          if(!ready && left<950){
            const check=await api('room',{op:'poll',code:opts.room});
            if(!check.ready && left<400)throw Error('Rakip hazır değil. Yeni düello oluştur.');
            ready=check.ready;
            if(!ready)await delayMs(350);
            continue;
          }
          if(left<=0)break;
          opts.msg.textContent=opts.opponent+' • '+Math.ceil(left/1000);
          await delayMs(45);
        }
        if(waiting!==opts.state)return;
        waiting=null;
      }
      if(opts.daily||opts.room||opts.community)home();
      competition={sponsor:info.sponsor,festival:info.festival,guest:opts.community,flag:info.flag,code:opts.room,opponent:opts.opponent,daily:opts.daily,fixed:info.fixed,champion:info.champion};
      $('#duelResult').textContent=$('#rival').textContent='';
      $('#clip').hidden=true;
      if (!challenge) gameStorage.setItem('adana.intro', 'done');
      runner.selectedIndex = info.hero;
      runId = info.run;
      runVersion = info.version || 1;
      runSeed = info.seed;
      ghost = info.ghost;
      ghostIndex = 0;
      peers = [];
    }
    start();
  } catch (e) {
    if(opts.room)throw e;
    notice(e.message);
  } finally {
    b.disabled = false;
  }
}
let lastLiveRun='',liveTick=0,lastSentTick=0,liveFailures=0;
setInterval(async () => {
  if (mode !== 'run' || document.hidden || !runId) {
    if (mode !== 'run') peers = [];
    return;
  }
  if(lastLiveRun!==runId){
    lastLiveRun=runId;
    liveTick=lastSentTick=liveFailures=0;
  }
  // Keep the last runner visible to the results page within its 8 s window.
  const cadence=competition.finalPeer!=null?7:competition.far?5:3;
  liveTick++;
  if(sending || liveTick-lastSentTick<Math.max(cadence,2**liveFailures))return;
  lastSentTick=liveTick;
  sending = true;
  const id = runId;
  try {
    const others = await api('live', {
      run: id,duel:!!competition.code,
      dist,
      lane: x,
      height: run.deck + run.air,
      hero: runner.selectedIndex,
      zone: course.routes[Math.floor(dist / 320)],
    });
    if (runId !== id || mode!=='run')return;
    liveFailures=0;
    peers = competition.code?showRival(others):others;
  } catch {
    if(runId!==id)return;
    liveFailures=Math.min(4,liveFailures+1);
    peers = [];
  } finally {
    sending = false;
  }
}, 570);
let countedIG=false;
function enterLobby() {
  if(player.named&&!countedIG&&(instagram||new URLSearchParams(location.search).get('utm_source')==='instagram'||/^https:\/\/([a-z]+\.)?instagram\.com\//.test(document.referrer))){
    countedIG=true;api('ig').catch(()=>{countedIG=false});
  }
  competition={};$('#duelResult').textContent=$('#rival').textContent='';
  window.clips?.clear();
  $('#installHint').hidden = true;
  clearRunUI();
  run = newRun();
  ghost = null;
  gameSound.stop();
  $('#share').hidden = true;
  mode = 'menu';
  $('main').dataset.state = 'menu';
  dist = coins = lane = x = jump = slide = fall = boost = spice = 0;
  shield = '';
  objects = [];
  course = newCourse();
  extendCourse();
  peers = [];
  balance();
  runner.selectedIndex = player.hero;
  $('#quip').textContent = '';
  $('#pause').hidden = true;
  $('#toMenu').hidden = true;
  panel.hidden = false;
  $('#home h1').textContent = 'Adana Koşusu';
  $('#info').textContent = specials[player.legend]?.name||runner.options[runner.selectedIndex].text;
  $('#start').textContent = challenge ? 'Yarış' : 'Oyna';
  home();
  hud();
  if (challenge) {
    $('#exitRace').hidden = false;
  }
  $('#home').hidden = !player.named;
  $('#nameGate').hidden = player.named;
  $('.wallet').hidden = !player.named;
  if(player.named&&!usedInvite&&/^[A-F0-9]{8}$/.test(invitation)){usedInvite=true;openPage('races')}
  if(player.named && new URLSearchParams(location.search).get('test')==='01'){history.replaceState(null,'',location.pathname);openPage('quiz')}
  if (!player.named && !matchMedia('(pointer: coarse)').matches) $('#entryName').focus();
}
$('#toMenu').onclick = () => {
  if (mode === 'paused' && runId) bankRun();
  enterLobby();
};
$('#nameGate').onsubmit = async (e) => {
  e.preventDefault();
  const submit = $('#nameGate button[type=submit]');
  submit.disabled = true;
  $('#restore').disabled = true;
  try {
    if (!playerKey) {
      const key = newKey();
      if (!gameStorage.setItem(storeKey, key)) throw Error('Kayıt için tarayıcı depolamasını aç.');
      playerKey = key;
    }
    player = await api('register', { name: $('#entryName').value });
    enterLobby();
  } catch (err) {
    notice(err.message);
  } finally {
    submit.disabled = false;
    $('#restore').disabled = false;
  }
};
