let lowQuality = gameStorage.getItem('adana.low') === 'yes';

let runVersion = courseVersion,
  runSeed,
  ghost,
  ghostIndex = 0;
let reducedMotion =
  gameStorage.getItem('adana.motion') === 'off' || matchMedia('(prefers-reduced-motion:reduce)').matches;
const challenge = new URLSearchParams(location.search).get('race');
const skills = [
  'Her 10 parada bir ekstra 50 kuruş',
  'Terlikle bir kasayı devirir',
  'Çayla bir çarpışmadan kurtulur',
  'Tentenin altında küçülür',
  'Kebapla bir saniye daha hızlı koşar',
];
function visiblePeers() {
  if(competition.code && mode==='run' && peers[0]?.received){
    const p=peers[0],lag=(performance.now()-p.received)/1000+(p.delay||0);
    if(lag>5)return [];
    return [{...p,dist:p.dist+lag*runSpeed(p.dist,false,course.version),duel:true}];
  }
  if (!ghost || mode !== 'run' || !ghost.trace.length) return peers;
  const list = ghost.trace,
    t = run.clock * 10;
  while (ghostIndex + 1 < list.length && list[ghostIndex + 1][0] <= t) ghostIndex++;
  const a = list[ghostIndex],
    b = list[ghostIndex + 1];
  if (!b) return peers;
  const ratio = Math.max(0, (t - a[0]) / Math.max(1, b[0] - a[0]));
  const at = (i) => a[i] + (b[i] - a[i]) * ratio;
  if (Math.abs(at(1) / 10 - dist) > 65) return peers;
  return [
    ...peers,
    {
      id: 'ghost',
      ghost: true,
      name: ghost.name + ' · Hayalet',
      hero: ghost.hero,
      legend: ghost.legend,
      dist: at(1) / 10,
      lane: at(2) / 100,
      jump: at(3) / 100,
      slide: at(4) / 100,
      height: a.length > 5 && b.length > 5 ? at(5) / 100 : 0,
    },
  ];
}
function line(parent, text, tag = 'p') {
  const el = document.createElement(tag);
  el.textContent = text;
  parent.append(el);
  return el;
}
function showLeaders(body, scores) {
  if (!scores.length) {
    line(body, 'İlk koşunu tamamla ve sıralamaya gir.');
    return;
  }
  const current = scores.find((score) => score.me);
  const card = line(body, '', 'div');
  card.className = 'myScore';
  line(card, current ? '#' + current.place : '—', 'strong');
  line(card, 'Sıralamam', 'span');
  line(card, (current?.best || 0).toLocaleString('tr-TR') + ' m', 'b');
  const table = line(body, '', 'table');
  table.setAttribute('aria-label', 'En uzun koşular');
  const tr = table.createTHead().insertRow();
  for (const name of ['Sıra', 'Oyuncu', 'Mesafe']) line(tr, name, 'th').scope = 'col';
  const list = table.createTBody();
  for (const { place, name, me, best } of scores.slice(0, 50)) {
    const row = list.insertRow();
    if (me) {
      row.className = 'mine';
      row.setAttribute('aria-current', 'true');
    }
    line(row.insertCell(), String(place), 'b');
    const title = row.insertCell();
    title.dir = 'auto';
    title.textContent = name;
    row.insertCell().textContent = best.toLocaleString('tr-TR') + ' m';
  }
}
$('#share').onclick = async () => {
  const url = new URL(location.href);
  url.search = '';
  url.searchParams.set('race', $('#share').dataset.race);
  try {
    if(navigator.share)return await navigator.share({title:'Adana Koşusu',text:player.name+' ile aynı parkurda yarış! '+Math.floor(dist)+' metreyi geçebilir misin?',url:url.href});
    await navigator.clipboard.writeText(url.href);
    notice('Yarış bağlantısı kopyalandı.');
  } catch (e) {
    if(e.name!=="AbortError")notice(url.href);
  }
};
