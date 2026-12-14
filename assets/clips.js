// Bounded rolling buffer. Only game pixels and the in-game mix are retained.
window.clips=(()=>{
  const btn=$('#clip');
  const supported=!!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && window.createImageBitmap);
  let enabled=gameStorage.getItem('adana.clip')!=='off';
  const still=document.createElement('canvas'),movie=document.createElement('canvas');
  const sky=new Map();
  let frames=[],sound=[],tap,bus,session=0,file,rec,playing,last=-1,pending=0;
  function unplug(){
    if(!tap)return;
    try{bus.disconnect(tap);tap.disconnect()}catch{}
    tap.onaudioprocess=null;tap=null;
  }
  function clear(){
    session++;btn.hidden=true;frames=[];sound=[];file=null;pending=0;last=-1;
    unplug();playing?.stop();playing=null;
    if(rec?.state==='recording')rec.stop();
    rec=null;
  }
  function reset(){
    clear();
    if(!supported||!enabled)return;
    still.width=movie.width=lowQuality?360:540;
    still.height=movie.height=lowQuality?640:960;
    bus=gameSound.mixer;
    if(!bus?.context?.createScriptProcessor)return;
    try{
      tap=bus.context.createScriptProcessor(4096,1,1);
      tap.onaudioprocess=e=>{
        if(mode!=='run'&&mode!=='falling')return;
        sound.push(e.inputBuffer.getChannelData(0).slice());
        if(sound.length>Math.ceil(e.inputBuffer.sampleRate*10/4096))sound.shift();
      };
      bus.connect(tap);tap.connect(bus.context.destination);
    }catch{unplug()}
  }
  function sample(screen,s,layer){
    if(!enabled||!supported||pending>=2)return;
    const now=performance.now(),tick=1000/(s.lowQuality?12:18);
    if(last<0&&still.width===300)return;
    if(now-last<tick-2)return;
    const elapsed=last<0?tick:Math.min(1000,now-last);last=now;
    const g=still.getContext('2d',{alpha:false}),w=still.width,h=still.height;
    try{
      g.fillStyle='#658ca1';g.fillRect(0,0,w,h);
      const url=layer.style.backgroundImage.split('"')[1];
      if(url&&!sky.has(url)){const img=new Image();img.src=url;sky.set(url,img)}
      const bg=sky.get(url);
      if(bg?.naturalWidth){
        const bw=bg.width*.63*h/bg.height;
        g.drawImage(bg,(w-bw)/2,0,bw,.63*h);
        if(s.run.night){g.fillStyle='rgba(8,16,58,'+.74*s.run.night+')';g.fillRect(0,0,w,.63*h)}
      }
      const sw=Math.min(screen.width,screen.height*w/h);
      const dh=screen.height*w/sw;
      g.drawImage(screen,(screen.width-sw)/2,0,sw,screen.height,0,(h-dh)/2,w,dh);
      g.save();g.scale(w/540,h/960);g.textAlign='center';
      g.strokeStyle='#0b2f3d';g.lineWidth=8;g.lineJoin='round';
      function sticker(text,y,size,color){
        g.font='italic 1000 '+size+'px system-ui';g.strokeText(text,270,y,482);g.fillStyle=color;g.fillText(text,270,y,482);
      }
      sticker('ADANA KOŞUSU',105,43,'#ffcc41');
      sticker($('#zone').textContent+'  •  '+Math.floor(s.dist)+' m',144,26,'#fff8d4');
      sticker([player.name,player.district].filter(Boolean).join(' · '),181,23,'#fff8d4');
      sticker('@adanakosusu',870,24,'#ffce46');
      const say=$('#quip').textContent||$('#warning').textContent;
      if(say)sticker(say,326,26,'#fff8d4');
      sticker(s.fall?'Sıra sende!':'adana-kosusu.vercel.app',829,26,'#ffe277');
      g.restore();
      const frame={elapsed,blob:null},id=session;
      frames.push(frame);pending++;
      if(frames.length>200)frames.shift();
      still.toBlob(blob=>{if(session===id){frame.blob=blob;pending--}},'image/jpeg',.78);
    }catch{clear();enabled=false}
  }
  async function encode(id,mimeType){
    const list=[];let duration=0;
    for(const f of frames.slice().reverse()){
      if(!f.blob)continue;
      const ms=Math.min(f.elapsed,10000-duration);
      list.unshift({blob:f.blob,ms});duration+=ms;
      if(duration>=10000)break;
    }
    if(list.length<2)return;
    const g=movie.getContext('2d',{alpha:false}),stream=movie.captureStream(24);
    let source;
    try{
      if(bus&&sound.length&&bus.context.state==='running'){
        const ctx=bus.context,sink=ctx.createMediaStreamDestination();
        const buf=ctx.createBuffer(1,sound.length*4096,ctx.sampleRate);
        sound.forEach((a,i)=>buf.copyToChannel(a,0,i*4096));
        source=ctx.createBufferSource();source.buffer=buf;source.connect(sink);
        stream.addTrack(sink.stream.getAudioTracks()[0]);
      }
      const recorder=rec=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:2400000});
      const parts=[];
      let error=null;
      recorder.onerror=e=>{error=e.error||Error('Kodlama başarısız')};
      const stopped=new Promise(resolve=>{recorder.onstop=resolve});
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      const start=performance.now();let target=start;
      for(const f of list){
        if(id!==session)return;
        if(error)throw error;
        const bitmap=await createImageBitmap(f.blob);
        if(id!==session){bitmap.close();return}
        g.drawImage(bitmap,0,0);bitmap.close();
        if(target===start){
          recorder.start();
          if(source){source.start(0,Math.max(0,source.buffer.duration-duration/1000));playing=source}
        }
        target+=f.ms;
        btn.textContent='Klip hazırlanıyor · %'+Math.min(99,Math.round((target-start)*100/duration));
        await delayMs(Math.max(0,target-performance.now()));
      }
      if(id!==session)return;
      if(error)throw error;
      recorder.stop();await stopped;
      if(id!==session)return;
      if(!parts.length)throw Error();
      const type=recorder.mimeType.split(';')[0];
      file=new File(parts,'Adana-Kosusu.'+(type==='video/mp4'?'mp4':'webm'),{type});
      btn.textContent=navigator.canShare?.({files:[file]})?'Klibi paylaş':'Klibi indir';
      btn.disabled=false;
      frames=[];sound=[];
    }finally{stream.getTracks().forEach(t=>t.stop());source?.disconnect()}
  }
  async function finish(){
    unplug();
    if(!enabled||!supported||frames.length<2)return;
    const id=session;
    btn.hidden=false;btn.disabled=true;btn.textContent='Klip hazırlanıyor…';
    await delayMs(85);
    if(id!==session)return;
    try{
      const formats=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'];
      const choices=formats.filter(t=>MediaRecorder.isTypeSupported(t));
      // Some browsers report H.264 support even if the device encoder is busy.
      const fallback=choices.find(t=>t.startsWith('video/webm'));
      try{await encode(id,choices[0])}
      catch(err){
        if(id!==session)return;
        if(!fallback||fallback===choices[0])throw err;
        playing?.stop();playing=null;
        await encode(id,fallback);
      }
    }
    catch(e){console.warn('Klip oluşturulamadı',e);if(id===session){btn.hidden=true;notice('Bu tarayıcıda klip oluşturulamadı.')}}
    if(id===session&&!file)btn.hidden=true;
  }
  btn.onclick=async()=>{
    if(!file)return;
    try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}}
    catch(e){if(e.name==='AbortError')return}
    const url=URL.createObjectURL(file),a=document.createElement('a');
    a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
  };
  return {resume(){last=-1},supported,reset,sample,finish,clear,get enabled(){return enabled},toggle(){
    enabled=!enabled;gameStorage.setItem('adana.clip',enabled?'on':'off');return enabled;
  }};
})();
