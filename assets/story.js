// Intro and reaction clocks are independent of the seeded course and race timer.
window.story=(()=>{
 const stage=$('#cinema'), caption=stage.querySelector('strong'), place=stage.querySelector('small');
 const locations=['Seyhan • Mahalle arası','Yüreğir • Komşu penceresi','Büyük Saat • Kıraathane','Çukurova • Lavabo','Kazancılar • Ocakbaşı'];
 const callers=[4,4,1,2],hunters=[0,3,3,2,1];
 const toggle='adana.cinema';
 let clip=null,nextVoice=0,nextClang=0,recorded=false;
 const seen=id=>'adana.scene18.'+id;
 function launch(id,preview=false){
   const slug=preview?previewLegend:player.legend;
   const pref=gameStorage.getItem(toggle);
   stage.style.setProperty('--cut',0);
   const short=!preview&&pref!=='always'&&gameStorage.getItem(seen(id));
   if(!preview&&(pref==='off'||reducedMotion||challenge)){finishIntro();return}
   clip={id,slug,preview,seconds:short?1.05:3.85,t:short?.73:0,elapsed:0,short,spoken:false};
   mode='intro';$('main').dataset.state='intro';
   panel.hidden=true;$('#pause').hidden=true;$('#skip').hidden=false;$('#castLine').textContent='';
   stage.hidden=false;place.textContent=locations[id];caption.textContent=short?'':(specials[slug]?.name||runner.options[id].text);
   gameSound.quietVoice();
   if(!short)gameSound.signature(id);
   if(!preview)gameStorage.setItem(seen(id),'yes');
 }
 function finishIntro(){
   const preview=clip?.preview,id=clip?.id;
   clip=null;stage.hidden=true;$('#skip').hidden=true;gameSound.quietVoice();
   if(preview){
     mode='menu';$('main').dataset.state='menu';panel.hidden=false;
     $('#castLine').textContent=specials[previewLegend]?.line||castLines[id][0];return;
   }
   mode='run';$('main').dataset.state='run';$('#pause').hidden=false;
   const shout=chaseLines[run.chase];
   $('#pursuit').textContent=roleNames[run.chase]+' • '+shout;
   gameSound.voice(callers[run.chase],shout);
 }
 function tick(dt){
   if(document.hidden||!clip)return;
   const c=clip;
   c.elapsed+=dt;
   c.t=Math.min(1,(c.short?.73:0)+c.elapsed/c.seconds*(c.short?.27:1));
   if(!c.spoken&&!c.short&&c.t>(c.id===2?.064:.175)){
     c.spoken=true;caption.textContent=specials[c.slug]?.line||castLines[c.id][1];
     if(c.slug)gameSound.shout(c.slug,c.id);else gameSound.voice(c.id,caption.textContent);
   }
   if(c.t>.72&&!c.cut){c.cut=true;gameSound.play('jump',.8);place.textContent='01   /   ADANA KOŞUSU';caption.textContent='Koş!'}
   stage.style.setProperty('--cut',String(c.short||reducedMotion?0:Math.max(0,1-Math.abs(c.t-.72)*17)));
   stage.style.setProperty('--elapsed',String(c.t));
   if(c.t>=1)finishIntro();
 }
 function talk(k,optional=false){
   if(mode!=='run'||age<nextVoice||gameSound.speaking()||!$('#streetCall').hidden||optional&&Math.random()>.28)return;
   const id=runner.selectedIndex,line=castLines[id][k];
   nextVoice=age+5.2;gameSound.voice(id,line);
   if(!speech)say(line);
 }
 function progress(){
   if(Math.max(player.best,record)>0&&!recorded&&dist>Math.max(player.best,record)+1){talk(17);recorded=true}
   if(run.collected>=10&&run.collected%10===0&&run.lastMilestone!==run.collected){run.lastMilestone=run.collected;talk(19,true)}
   if(course.routes[Math.floor(dist/320)]===1&&dist>nextClang){gameSound.clang();nextClang=dist+48+Math.random()*36}
   const bus=run.bus;
   if(bus?.vehicles&&bus.at+bus.offset-dist<28&&!bus.called){
     bus.called=true;gameSound.horn();
     if(bus.name==='Cemalpaşa' && window.cityPlay){
       cityPlay.call('minibus');nextVoice=age+4;
     }else if(!gameSound.speaking()&&$('#streetCall').hidden){
       const line=castLines[2][20];gameSound.voice(2,line);say(line);nextVoice=age+4;
     }
   }
   if(run.boarded&&!run.onTop)talk(20,true);
   run.onTop=run.boarded;
 }
 function crashLine(id){
   const key='adana.catch.'+id;
   run.gag=(Number(gameStorage.getItem(key)??Math.floor(Math.random()*3))+1)%3;
   gameStorage.setItem(key,String(run.gag));
   return castLines[id][2+run.gag];
 }
 function caught(){
   if(fall<1.38||run.responded||fall<1.96&&gameSound.speaking())return;
   run.responded=true;
   const id=runner.selectedIndex,line=castLines[id][5+run.gag];
   say(line);gameSound.voice(id,line);
 }
 function settings(body){
   const titles=['Otomatik','Her koşuda','Kapalı'];
   const prefs=['auto','always','off'];
   let index=Math.max(0,prefs.indexOf(gameStorage.getItem(toggle)));
   const text=()=>'Açılışlar · '+titles[index];
   const toggleBtn=button(text(),()=>{index=(index+1)%3;gameStorage.setItem(toggle,prefs[index]);toggleBtn.textContent=text()});
   body.append(toggleBtn);const details=line(body,'','details');line(details,'Sesleri dene','summary');
   const samples=document.createElement('div');samples.className='sampleGrid';details.append(samples);
   const sub=line(details,'');sub.setAttribute('aria-live','polite');
   Array.from(runner.options).forEach((opt,id)=>{
     let k=0;
     samples.append(button('▶ '+opt.text,()=>{
       if(!soundOn||!gameSound.levels.speech){sub.textContent='Oyun seslerini ve konuşma seviyesini aç.';return}
       sub.textContent=castLines[id][[1,0,2,8,17,3,4,5,6,7,9,10,11,12,13,14,15,16,18,19,20,21][k++%22]];gameSound.voice(id,sub.textContent);
     }));
   });
 }
 return {launch,finishIntro,tick,progress,crashLine,caught,talk,settings,get clip(){return clip},
   reset(id){run.chase=hunters[id];nextVoice=3;nextClang=0;recorded=false;launch(id)}};
})();
