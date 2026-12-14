function districtMap(parent,info){
 const cells=[[2,6],[3,6],[2,5],[3,5],[4,6],[4,3],[2,3],[3,2],[4,4],[1,4],[2,7],[1,3],[3,1],[3,0],[4,7]];
 const map=line(parent,'','div');map.className='districtMap';
 const top=Math.max(1,...info.teams.map(t=>t.best));
 info.teams.forEach((t,i)=>{
   const cell=line(map,t.name,'span'),[x,y]=cells[i];
   cell.style.gridColumn=x;cell.style.gridRow=y+1;
   cell.title=t.best+' m';cell.style.background=t.best===top?'#ffc354':t.best?'#51d0b4':'#a8bfd1';
   if(i===info.selected)cell.style.boxShadow='inset 0 0 0 3px #fff'
 });
 line(parent,'Şematik harita • Altın lider, yeşil puan alan ilçeler.');
}
async function communityPage(body,view){
 const district=view==='district',route=district?'season':'community';
 line(body,'Yükleniyor…');
 const data=await api(route);
 if(body.dataset.view!==view)return;
 body.replaceChildren();
 const teams=district?data.teams:data.schools,chosen=teams[data.selected];
 line(body,chosen?'✓ '+chosen.name:district?'İlçeni seç':'Okulunu destekle','h3');
 line(body,'Seçimin pazartesiye kadar geçerli.');
 const search=fieldV2(body,district?'İlçe ara':'Okul ara',64);
 search.type='search';
 const normalize=v=>v.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i');
 search.oninput=()=>{
   let visible=0;
   for(const row of list.children){
     row.hidden=!normalize(row.dataset.name).includes(normalize(search.value.trim()));
     if(!row.hidden)visible++;
   }
   empty.hidden=visible>0;
 };
 const list=line(body,'','div');list.className='teamList';
 for(const t of [...teams].sort((a,b)=>b.best-a.best)){
   const row=line(list,'','div');row.className='shopRow';row.dataset.name=t.name;
   const label=line(row,t.name,'strong');
   line(label,t.count+' kişi · '+t.best.toLocaleString('tr-TR')+' m','small');
   if(t===chosen)line(row,'Seçili','b').className='joined';
   if(!chosen)row.append(button('Katıl',async()=>{
     if(list.inert)return;
     list.inert=true;
     try{
       const i=teams.indexOf(t);
       const result=await api(route,district?{district:i}:{op:'school',school:i});
       if(district)player.district=result.teams[result.selected].name;
       if(body.contains(list))openPage(view);
     }finally{list.inert=false}
   }));
 }
 const empty=line(body,'Eşleşme bulunamadı.');empty.hidden=true;
 if(district)return;
 const c=data.champ;
 if(c){
   line(body,'🏆 '+c.name+' · '+c.best+' m','h3');
   if(c.mine&&!player.owned.includes('gold'))body.append(button('Altın 01 formamı al',async()=>{await api('community',{op:'prize'});player=await api('profile');openPage('shop')}));
 }
 if(data.status)body.append(button('Eski başvurumu ve fotoğrafımı kaldır',async()=>{
   await api('community',{op:'withdraw'});if(body.contains(list))openPage(view);
 }));
}
