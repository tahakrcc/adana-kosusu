// Unlock on the initiating click, before the run's network request.
const gameSound=(()=>{
 const cues=['stepLeft','stepRight','jump','land','slide','coin','fire','drink','shield','impact','break','pickup','spice'];
 const synth=window.speechSynthesis;
 const recordings=new Map([
   ['Gardaş, bi elli kuruşun var mı?','keko-menu'],['Çeken olmadı dimi?','keko-dusme'],
   ['Gardaş, elli kuruş versene!','keko-sokak'],['Acılı mı olsun gardaş, acısız mı?','keko-acili'],
   ['He komşum, dinliyorum!','teyze-menu'],['Şalgam döküldü mü?','teyze-dusme'],
   ['Gel hele, buz gibi bici bici!','teyze-bici'],['Çaylar benden gardaş!','dayi-menu'],
   ['Bu demin burda mıydı?','dayi-dusme'],['Sıcak sıcak! Kebabın dumanı üstünde!','dayi-kebap'],
   ['Duktur yok mu, duktur!','hamam-dusme']
 ]);
 const decoded=new Map();
 let speakingClip=null,voiceTurn=0;
 const sources=new Set();
 let river,riverGain,riverBuffer,riverLoading;
 function bridge(mix){
   if(!enabled||document.hidden||ctx?.state!=='running')mix=0;
   if(!mix){
     if(river){river.stop();river.disconnect();river=null}
     return;
   }
   if(!riverBuffer)return;
   if(!river){
     river=ctx.createBufferSource();river.buffer=riverBuffer;river.loop=true;
     river.connect(riverGain);river.start();
   }
   riverGain.gain.setTargetAtTime(.53*mix,ctx.currentTime,.09);
 }
 const levels=JSON.parse(gameStorage.getItem('adana.levels')||'{"music":24,"speech":94,"effects":68}');
 let music,dialogue,effects,nextBeat=0,beat=0;
 const tune=[0,1,4,5,4,1,0,-2,0, 7,5,4,5,4,1,0,1,4, 5,7,8,7,5,4,1,4,1, 4,1,0,-2,0,1,0,-2,0];
 function mix(){
   if(!music)return;
   effects.gain.value=levels.effects/100;
   dialogue.gain.value=levels.speech/100;
   music.gain.setTargetAtTime(levels.music/100*((speech||speakingClip) ? .26 : 1),ctx.currentTime,.09);
 }
 function setLevel(name,value){
   levels[name]=value;gameStorage.setItem('adana.levels',JSON.stringify(levels));mix();
 }
 function tone(when,pitch,volume,length,wave='triangle',end=pitch,bus=music){
   const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=wave;
   osc.frequency.setValueAtTime(pitch,when);osc.frequency.exponentialRampToValueAtTime(end,when+length);
   gain.gain.setValueAtTime(.0001,when);gain.gain.linearRampToValueAtTime(volume,when+.007);
   gain.gain.exponentialRampToValueAtTime(.0001,when+length);
   osc.connect(gain);gain.connect(bus);sources.add(osc);
   osc.onended=()=>{sources.delete(osc);osc.disconnect();gain.disconnect()};
   osc.start(when);osc.stop(when+length);
 }
 function horn(){
   if(!enabled||ctx?.state!=='running')return;
   for(const delay of [0,.26]){
     for(const pitch of [370,466]){
       const osc=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+delay;
       osc.type='sawtooth';osc.frequency.value=pitch;
       gain.gain.setValueAtTime(.034,start);gain.gain.exponentialRampToValueAtTime(.0001,start+.23);
       osc.connect(gain);gain.connect(effects);sources.add(osc);
       osc.onended=()=>{sources.delete(osc);osc.disconnect();gain.disconnect()};
       osc.start(start);osc.stop(start+.24);
     }
   }
 }
 function score(zone){
   if(!enabled||!levels.music||document.hidden||ctx?.state!=='running')return;
   if(nextBeat<ctx.currentTime)nextBeat=ctx.currentTime+.01;
   if(nextBeat>ctx.currentTime+.09)return;
   mix();
   const position=beat%9;
   const pitch=220*Math.pow(2,(tune[beat%tune.length]+[0,5,0,-5,3,-2,5,2,7,3,-3,5,3,0,-2,5,7][zone])/12);
   if(position===0||position===4||position===6)tone(nextBeat,128,.48,.22,'sine',47);
   if(position===2||position===8)tone(nextBeat,820,.095,.074,'triangle',320);
   if(beat%36<27||position%2===0){
     tone(nextBeat,pitch,.28,.48);tone(nextBeat,pitch*2.006,.08,.21);
   }
   nextBeat += (zone===6 || zone===8) ? .155 : .184;beat++;
 }
 let ctx,master,bank,loading,enabled=gameStorage.getItem('adana.sound')!=='off';
 let speech=null;
 synth?.getVoices();
 function unlock(){
   if(!enabled||document.hidden)return;
   try{
     if(!ctx){
       ctx=new (window.AudioContext||window.webkitAudioContext)();
       master=ctx.createGain();master.gain.value=.69;master.connect(ctx.destination);
       music=ctx.createGain();effects=ctx.createGain();dialogue=ctx.createGain();
       for(const track of [music,effects,dialogue])track.connect(master);
       mix();riverGain=ctx.createGain();riverGain.gain.value=0;riverGain.connect(effects);
     }
     if(ctx.state!=='running')ctx.resume().catch(()=>{});
     if(!riverBuffer&&!riverLoading){
       riverLoading=fetch('assets/seyhan-ambiyans.wav').then(r=>r.arrayBuffer()).then(raw=>ctx.decodeAudioData(raw))
         .then(decoded=>{riverBuffer=decoded}).catch(()=>{}).finally(()=>{riverLoading=null});
     }
     if(!bank&&!loading){
       loading=fetch('assets/parkur.wav?v=baharat9').then(r=>{
         if(!r.ok)throw Error('Ses dosyası yüklenemedi');
         return r.arrayBuffer();
       }).then(raw=>ctx.decodeAudioData(raw)).then(b=>{bank=b}).catch(()=>{}).finally(()=>{loading=null});
     }
   }catch{}
 }
 function play(name,rate=1){
   const slot=cues.indexOf(name);
   if(!enabled||document.hidden||ctx?.state!=='running'||!bank||slot<0)return;
   const source=ctx.createBufferSource();source.buffer=bank;
   source.playbackRate.value=rate;source.connect(effects);sources.add(source);
   source.onended=()=>{source.disconnect();sources.delete(source)};
   source.start(0,slot*.75,.75);
 }
 function quietVoice(){
   ++voiceTurn;
   if(speech){speech=null;synth?.cancel()}
   if(speakingClip){speakingClip.stop();speakingClip=null}
 }
 function limits(buffer){
   const pcm=buffer.getChannelData(0),hz=buffer.sampleRate;
   let a=0,b=pcm.length;
   while(a<b&&Math.abs(pcm[a])<.005)a++;
   while(b>a&&Math.abs(pcm[b-1])<.005)b--;
   return {buffer,from:Math.max(0,a/hz-.05),to:Math.min(buffer.duration,b/hz+.09)};
 }
 async function playClip(url,turn,hero=0){
   if(!url||!ctx)return;
   try{
     if(!decoded.has(url)){
       const load=fetch(url).then(r=>{
         if(!r.ok)throw Error('Ses kaydı yüklenemedi');
         return r.arrayBuffer();
       }).then(data=>ctx.decodeAudioData(data)).then(limits).catch(err=>{decoded.delete(url);throw err});
       if(decoded.size>=24)decoded.delete(decoded.keys().next().value);
       decoded.set(url,load);
     }
     const {buffer,from,to}=await decoded.get(url);
     if(turn!==voiceTurn||!enabled||document.hidden)return;
     const src=ctx.createBufferSource();src.buffer=buffer;
     const eq=ctx.createBiquadFilter();eq.type='peaking';
     eq.frequency.value=[2700,1950,175,3200,360][hero];
     eq.gain.value=[1.8,1.2,3.5,2.3,2.3][hero];eq.Q.value=.85;
     src.playbackRate.value=[1.02,1,.96,1.13,.99][hero];
     src.connect(eq);eq.connect(dialogue);
     speakingClip=src;src.onended=()=>{if(speakingClip===src)speakingClip=null;src.disconnect();eq.disconnect();mix()};
     mix();src.start(0,from,to-from);return true;
   }catch{return false}
 }
 async function voice(hero,line){
   quietVoice();
   if(!enabled||!levels.speech||document.hidden||!line)return;
   unlock();
   const turn=voiceTurn;
   if(hero===3&&line==='Lülülü!'){playClip('assets/lululu.wav',turn);return}
   const k=castLines[hero]?.indexOf(line)??-1;
   if(k>=0&&await playClip('assets/rol-'+hero+'-'+k+'.mp3',turn,hero))return;
   if(turn!==voiceTurn||!enabled||document.hidden)return;
   const name=recordings.get(line);
   const url=name&&'assets/ses-'+name+'.mp3';
   const requested=hero===1?/elif/i:/kaan/i;
   const installed=synth?.getVoices().find(v=>/^tr([_-]|$)/i.test(v.lang)&&requested.test(v.name+' '+v.voiceURI));
   if(!installed||typeof SpeechSynthesisUtterance==='undefined'){playClip(url,turn);return}
   const u=new SpeechSynthesisUtterance(line);u.lang='tr-TR';u.voice=installed;
   u.pitch=[1,1,.91,1.20,.91][hero];u.rate=[1.04,.98,.91,1.13,.95][hero];u.volume=levels.speech/100;
   u.onend=()=>{if(speech===u)speech=null};
   u.onerror=()=>{if(speech===u&&voiceTurn===turn){speech=null;playClip(url,turn)}};
   speech=u;synth.speak(u);
 }
 function stop(){
   bridge(0);quietVoice();
   for(const s of sources)s.stop();
   sources.clear();
 }
 function setEnabled(value){
   enabled=value;
   if(enabled)unlock();else stop();
 }
 function ding(){
   if(!enabled||ctx?.state!=='running')return;
   for(const [delay,hz] of [[0,988],[.145,1318]]){
     const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
     o.frequency.value=hz;g.gain.setValueAtTime(.065,t);g.gain.exponentialRampToValueAtTime(.0001,t+.36);
     o.connect(g);g.connect(effects);sources.add(o);
     o.onended=()=>{sources.delete(o);o.disconnect();g.disconnect()};
     o.start(t);o.stop(t+.38);
   }
 }
 function clang(){
   if(!enabled||ctx?.state!=='running')return;
   for(const delay of [0,.18,.49])for(const f of [880,1536,2651])
     tone(ctx.currentTime+delay,f,.042,.19,'sine',f*.98,effects);
 }
 function signature(id){
   unlock();if(!enabled||!ctx)return;
   if(id===4){play('fire',.82);return}
   const sounds=[[[0,1100,80,.055],[.16,1400,95,.04]],[[0,820,130,.25],[.23,660,105,.25]],[[0,1410,1400,.48],[.1,2550,2540,.38]],[[0,250,650,.22],[.15,300,850,.17],[.28,330,1150,.18]]];
   for(const [delay,hz,end,len] of sounds[id])tone(ctx.currentTime+delay,hz,.09,len,id===2?'sine':'triangle',end,effects);
 }
 function shout(key,who=0,chant=false){
   if(!enabled||!levels.speech||document.hidden)return;
   quietVoice();unlock();const turn=voiceTurn;
   playClip('assets/olay-'+key+'.mp3',turn,who);
   if(chant && ctx){
     for(let i=0;i<7;i++)tone(ctx.currentTime+i*.29,92,.16,.17,'triangle',46,effects);
     for(let i=1;i<=4;i++)setTimeout(()=>{
       if(turn!==voiceTurn||!enabled||document.hidden)return;
       const buf=decoded.get('assets/olay-'+key+'.mp3');
       buf?.then(({buffer})=>{
         if(turn!==voiceTurn||!enabled)return;
         const src=ctx.createBufferSource(),g=ctx.createGain();
         src.buffer=buffer;src.playbackRate.value=.77+.084*i;g.gain.value=.28;
         src.connect(g);g.connect(dialogue);sources.add(src);
         src.onended=()=>{sources.delete(src);src.disconnect();g.disconnect()};src.start();
       }).catch(()=>{});
     },i*58);
   }
 }
 let motorBeat=-1;
 function motor(n,speed){
   if(!enabled||!ctx||n===motorBeat)return;motorBeat=n;
   tone(ctx.currentTime,44+speed*2.5,.043,.24,'sawtooth',49+speed*2.5);
 }
 function event01(k){
   if(!enabled||!ctx)return;
   const notes={beat:[164],slipper:[740,355],rain:[540,410,310],drum:[116,440,466,523,110,466,440],dance:[392,415,493,523,493],convoy:[392,523,659,523],melon:[140,110,80],heat:[587,370]};
   notes[k]?.forEach((p,i)=>tone(ctx.currentTime+i*.143,p,.125,.20,p<180?'sine':'triangle',p<180?50:p*1.02))
 }
 return {event01,motor,shout,get mixer(){return master},signature,clang,unlock,play,ding,horn,voice,quietVoice,bridge,stop,setEnabled,levels,setLevel,score,
   speaking:()=>Boolean(speakingClip||speech)};
})();
