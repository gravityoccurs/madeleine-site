const ST={watching:["Watching","var(--watching)"],completed:["Completed","var(--completed)"],plan:["Plan to watch","var(--plan)"],hold:["On hold","var(--hold)"],dropped:["Dropped","var(--dropped)"]};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let formCover="",list=[],tab="all",grid=true,editing=null,formRate=0,lastDel=null,tmr;
const KEY="anime-log-v1";
const rd=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const wr=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
// Sync bookkeeping: a fingerprint per show (to notice edits), which shows still need sending, and deletions.
let sigs=rd("anime-sigs",{}),dirty=new Set(rd("anime-dirty",[])),tombs=rd("anime-tombs",{}),meta=rd("anime-meta",{}),session=rd("anime.session",null);
function h53(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)}
const sg=x=>h53(JSON.stringify({...x,u:0}));
function load(){list=rd(KEY,[]);if(!Array.isArray(list))list=[]}
function persist(){const ok=wr(KEY,list);wr("anime-sigs",sigs);wr("anime-dirty",[...dirty]);wr("anime-tombs",tombs);wr("anime-meta",meta);return ok}
function save(){const now=Date.now(),have=new Set();
 for(const x of list){const id=String(x.id);have.add(id);const g=sg(x);if(sigs[id]!==g){sigs[id]=g;x.u=now;dirty.add(id);delete tombs[id]}}
 for(const id of Object.keys(sigs))if(!have.has(id)){delete sigs[id];tombs[id]=now;dirty.add(id)}
 if(!persist())toast("Couldn’t save. Browser storage may be full, so try smaller images.");
 if(dirty.size)schedule()}
function hue(t){let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))%360;return h}
function starsHTML(r,interactive,id){let h='<span class="stars"'+(interactive?' data-id="'+id+'"':'')+' aria-label="Rating '+r+' of 5">';
 for(let i=1;i<=5;i++){const w=Math.max(0,Math.min(1,r-(i-1)))*100;h+='<span class="star" data-i="'+i+'">★<span class="f" style="width:'+w+'%">★</span></span>'}return h+'</span>'}
function fmtHours(){const eps=list.reduce((a,x)=>a+(+x.seen||0),0);return{eps,h:Math.round(eps*24/60)}}
function render(skip){
 const {eps,h}=fmtHours(),rated=list.filter(x=>x.rating>0),avg=rated.length?(rated.reduce((a,x)=>a+x.rating,0)/rated.length).toFixed(1):"–";
 $("#stats").innerHTML=[[list.length,"Anime logged"],[list.filter(x=>x.status==="completed").length,"Completed"],[eps,"Episodes watched"],["~"+h+"h","Time watched"],[avg+(rated.length?" ★":""),"Average rating"]].map(s=>'<div class="stat"><b>'+s[0]+'</b><span>'+s[1]+'</span></div>').join("");
 const n=list.length||1;$("#bar").innerHTML=Object.keys(ST).map(k=>'<i title="'+ST[k][0]+'" style="background:'+ST[k][1]+';width:'+(list.filter(x=>x.status===k).length/n*100)+'%"></i>').join("");
 const tabs=[["all","All","var(--a)"],["fav","Favorites","#ff4d6d"],...Object.keys(ST).map(k=>[k,ST[k][0],ST[k][1]])];
 $("#tabs").innerHTML=tabs.map(t=>{const c=t[0]==="all"?list.length:t[0]==="fav"?list.filter(x=>x.fav).length:list.filter(x=>x.status===t[0]).length;
  return '<button class="tab" role="tab" data-tab="'+t[0]+'" style="--c:'+t[2]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'<em>'+c+'</em></button>'}).join("");
 const q=$("#q").value.trim().toLowerCase(),s=$("#sort").value;
 let v=list.filter(x=>(tab==="all"||(tab==="fav"?x.fav:x.status===tab))&&(!q||(x.title+" "+x.genres.join(" ")+" "+x.notes).toLowerCase().includes(q)));
 v.sort((a,b)=>s==="title"?a.title.localeCompare(b.title):s==="rating"?b.rating-a.rating:s==="year"?(b.year||0)-(a.year||0):b.added-a.added);
 const g=$("#grid");g.className="grid"+(grid?"":" list");
 g.innerHTML=v.length?v.map((x,i)=>{const hu=hue(x.title),pct=x.total?Math.min(100,x.seen/x.total*100):(x.status==="completed"?100:0);
  return '<article class="card" style="animation-delay:'+Math.min(i,12)*40+'ms" data-id="'+x.id+'">'+
  '<div class="cover" style="background:linear-gradient(135deg,hsl('+hu+' 60% 38%),hsl('+(hu+40)+' 65% 22%))"><b>'+esc([...x.title][0].toUpperCase())+'</b>'+(x.cover?'<img src="'+esc(x.cover)+'" alt="" onerror="this.remove()">':'')+
  '<span class="badge" style="background:'+ST[x.status][1]+'">'+ST[x.status][0]+'</span>'+
  '<button class="heart'+(x.fav?" on":"")+'" data-fav="'+x.id+'" aria-label="Favorite" aria-pressed="'+!!x.fav+'">'+(x.fav?"♥":"♡")+'</button></div>'+
  '<div class="body"><h3 class="title" data-edit="'+x.id+'" tabindex="0" style="font-size:16px">'+esc(x.title)+'</h3>'+
  '<div class="meta">'+esc([x.year,x.seasons>1?x.seasons+" seasons":"",x.genres.slice(0,3).join(", ")].filter(Boolean).join(" • "))+'</div>'+
  starsHTML(x.rating,true,x.id)+
  (x.status!=="plan"?'<div class="prog"><i style="width:'+pct+'%"></i></div><div class="ep"><span>Ep '+x.seen+(x.total?' / '+x.total:'')+'</span>'+(x.status==="watching"||x.status==="hold"?'<button data-plus="'+x.id+'" aria-label="Add one episode">+1</button>':'')+'</div>':'<div class="meta" style="margin-top:8px">Waiting on your watchlist</div>')+
  '</div></article>'}).join(""):
  '<div class="empty"><b>'+(list.length?"Nothing matches":"Your log is empty")+'</b>'+(list.length?"Try a different tab or search.":"Press “Add anime” to log your first show.")+'</div>';
 if(skip!==1)save()}
function toast(msg,act){$("#tmsg").textContent=msg;const t=$("#toast");t.classList.add("show");$("#tact").hidden=!act;$("#tact").onclick=()=>{act();t.classList.remove("show")};clearTimeout(tmr);tmr=setTimeout(()=>t.classList.remove("show"),4500)}
// rating widget
function rateFromEvent(e,el){const star=e.target.closest(".star");if(!star)return null;const r=star.getBoundingClientRect(),i=+star.dataset.i;return e.clientX-r.left<r.width/2?i-.5:i}
$("#grid").addEventListener("click",e=>{
 const c=e.target.closest(".card");if(!c)return;const x=list.find(z=>z.id==c.dataset.id);
 if(e.target.closest("[data-fav]")){x.fav=!x.fav;render();return}
 if(e.target.closest("[data-plus]")){x.seen++;if(x.total&&x.seen>=x.total){x.seen=x.total;x.status="completed";confetti();toast("Finished "+x.title+"!")}render();return}
 const st=e.target.closest(".stars");if(st){const r=rateFromEvent(e);if(r!==null){x.rating=x.rating===r?0:r;render()}return}
 if(e.target.closest("[data-edit]"))openDlg(x)});
$("#grid").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.dataset.edit)openDlg(list.find(z=>z.id==e.target.dataset.edit))});
$("#tabs").addEventListener("click",e=>{const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;render(1)}});
$("#q").oninput=()=>render(1);$("#sort").onchange=()=>render(1);
$("#view").onclick=()=>{grid=!grid;$("#view").textContent=grid?"List view":"Grid view";render(1)};
$("#rand").onclick=()=>{const p=list.filter(x=>x.status==="plan");if(!p.length){toast("Add some shows to Plan to watch first");return}
 const x=p[Math.floor(Math.random()*p.length)];tab="plan";$("#q").value="";render(1);toast("Tonight: "+x.title);setTimeout(()=>{const el=document.querySelector('[data-id="'+x.id+'"]');if(el){el.scrollIntoView({behavior:"smooth",block:"center"});el.animate([{transform:"scale(1)"},{transform:"scale(1.08) rotate(2deg)"},{transform:"scale(1)"}],{duration:700,iterations:2})}},60);confetti(40)};
// dialog
const dlg=$("#dlg");$("#fStatus").innerHTML=Object.keys(ST).map(k=>'<option value="'+k+'">'+ST[k][0]+'</option>').join("");
function setFormRate(r){formRate=r;$("#fRate").innerHTML=starsHTML(r,false)+' <small style="font-weight:500">'+(r?r+" / 5":"Not rated")+'</small>'}
$("#fRate").addEventListener("click",e=>{const r=rateFromEvent(e);if(r!==null)setFormRate(formRate===r?0:r)});
function openDlg(x){editing=x||null;$("#dt").textContent=x?"Edit anime":"Add anime";$("#del").hidden=!x;
 $("#fTitle").value=x?x.title:"";$("#fStatus").value=x?x.status:(tab in ST?tab:"plan");$("#fYear").value=x?.year||"";$("#fSeen").value=x?x.seen:0;$("#fTotal").value=x?.total||"";$("#fSeasons").value=x?.seasons||"";
 $("#fGenres").value=x?x.genres.join(", "):"";$("#fNotes").value=x?x.notes:"";setCover(x?x.cover||"":"");setFormRate(x?x.rating:0);$("#del").textContent="Delete";$("#del").dataset.sure="";dlg.showModal();$("#fTitle").focus()}
$("#add").onclick=()=>openDlg();$("#cancel").onclick=()=>dlg.close();
dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
$("#del").onclick=()=>{const b=$("#del");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Really delete?";return}
 const i=list.findIndex(z=>z.id===editing.id),it=list.splice(i,1)[0];dlg.close();render();toast("Deleted "+it.title,()=>{list.splice(i,0,it);render()})};
$("#f").addEventListener("submit",e=>{e.preventDefault();
 const total=+$("#fTotal").value||0;let seen=Math.max(0,+$("#fSeen").value||0),status=$("#fStatus").value;
 if(total&&seen>total)seen=total;if(status==="completed"&&total)seen=total;if(status==="plan")seen=0;
 const d={title:$("#fTitle").value.trim(),status,year:+$("#fYear").value||"",seen,total,seasons:+$("#fSeasons").value||"",cover:formCover,genres:$("#fGenres").value.split(",").map(s=>s.trim()).filter(Boolean),rating:formRate,notes:$("#fNotes").value.trim()};
 if(!d.title)return;const wasDone=editing&&editing.status==="completed";
 if(editing)Object.assign(editing,d);else list.push({id:Date.now(),fav:false,added:Date.now(),...d});
 if(status==="completed"&&!wasDone)confetti();dlg.close();render()});
// cover image
function setCover(src){formCover=src||"";const p=$("#cprev");p.innerHTML=formCover?'<img alt="Cover preview">':'<span>No image</span>';
 if(formCover){const im=p.querySelector("img");im.onerror=()=>{p.innerHTML="<span>Image failed to load</span>"};im.src=formCover}
 $("#curl").value=formCover.startsWith("data:")?"":formCover}
$("#cpick").onclick=()=>$("#cfile").click();
$("#cclear").onclick=()=>{setCover("");$("#cfile").value=""};
$("#curl").addEventListener("change",e=>setCover(e.target.value.trim()));
$("#cfile").onchange=e=>{const f=e.target.files[0];if(!f)return;const fr=new FileReader();
 fr.onload=()=>{const im=new Image();im.onload=()=>{const W=360,sc=Math.min(1,W/im.width),c=document.createElement("canvas");
  c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext("2d").drawImage(im,0,0,c.width,c.height);setCover(c.toDataURL("image/jpeg",.82))};
  im.onerror=()=>toast("That file couldn’t be read as an image");im.src=fr.result};fr.readAsDataURL(f)};
// auto-fill: AniList first, Jikan (MyAnimeList) as backup. Both are free and need no key.
// One entry per series: later seasons are hidden from results and counted into the first one.
let sTimer,sSeq=0,found=[];const sug=$("#sug");
function showSug(h){sug.innerHTML=h;sug.hidden=!h}
async function tfetch(url,opt,ms=7000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
 try{const r=await fetch(url,{...opt,signal:c.signal});if(!r.ok)throw new Error("HTTP "+r.status);return await r.json()}finally{clearTimeout(t)}}
const gql=(query,variables)=>tfetch("https://graphql.anilist.co",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({query,variables})});
const isTV=f=>f==="TV"||f==="TV_SHORT";
async function searchAniList(q){
 const d=await gql("query($q:String){Page(perPage:12){media(search:$q,type:ANIME,sort:SEARCH_MATCH,isAdult:false){id title{romaji english} seasonYear startDate{year} episodes format genres relations{edges{relationType node{id format type}}}}}}",{q});
 return d.data.Page.media
  .filter(m=>!m.relations.edges.some(e=>e.relationType==="PREQUEL"&&e.node.type==="ANIME"&&isTV(e.node.format)&&isTV(m.format)))
  .slice(0,6).map(m=>({id:m.id,title:m.title.english||m.title.romaji,year:m.seasonYear||m.startDate?.year||"",eps:m.episodes||"",genres:(m.genres||[]).slice(0,4),type:m.format||""}))}
async function aniChain(id){
 let cur=id,seen=new Set(),eps=0,n=0,unknown=false;
 for(let i=0;i<15&&cur&&!seen.has(cur);i++){seen.add(cur);
  const m=(await gql("query($id:Int){Media(id:$id){episodes format relations{edges{relationType node{id format type}}}}}",{id:cur})).data.Media;
  if(i===0||isTV(m.format)){n++;if(m.episodes)eps+=m.episodes;else unknown=true}
  const nx=m.relations.edges.find(e=>e.relationType==="SEQUEL"&&e.node.type==="ANIME"&&isTV(e.node.format));cur=nx&&nx.node.id}
 return{seasons:n,eps:unknown?"":eps}}
async function searchJikan(q){
 const d=await tfetch("https://api.jikan.moe/v4/anime?sfw=true&limit=10&q="+encodeURIComponent(q));
 return (d.data||[]).filter(a=>!/(season|part|cour)\s*\d+|\d+(st|nd|rd|th) season|\s(ii|iii|iv)$/i.test(a.title_english||a.title)).slice(0,6)
  .map(a=>({title:a.title_english||a.title,year:a.year||a.aired?.prop?.from?.year||"",eps:a.episodes||"",genres:(a.genres||[]).slice(0,4).map(g=>g.name),type:a.type||""}))}
$("#fTitle").addEventListener("input",e=>{clearTimeout(sTimer);const q=e.target.value.trim();
 if(q.length<3){sSeq++;showSug("");return}
 sTimer=setTimeout(async()=>{const my=++sSeq;showSug('<div class="note">Searching…</div>');
  let res=null,err="";
  try{res=await searchAniList(q)}catch(e1){err="AniList: "+e1.message;
   try{res=await searchJikan(q)}catch(e2){err+=" | Jikan: "+e2.message}}
  if(my!==sSeq)return;
  if(!res){showSug('<div class="note">Couldn’t reach the anime database ('+esc(err)+'). Check your internet connection or fill in the details by hand.</div>');return}
  found=res;
  showSug(res.length?res.map((a,i)=>'<button type="button" role="option" data-i="'+i+'">'+esc(a.title)+'<small>'+esc([a.type,a.year,a.eps?a.eps+" eps":"ongoing or unknown length"].filter(Boolean).join(" • "))+'</small></button>').join(""):'<div class="note">No matches. You can still fill it in by hand.</div>')},450)});
sug.addEventListener("mousedown",async e=>{const b=e.target.closest("[data-i]");if(!b)return;e.preventDefault();
 const a=found[+b.dataset.i];$("#fTitle").value=a.title;$("#fYear").value=a.year;$("#fTotal").value=a.eps;$("#fSeasons").value=1;$("#fGenres").value=a.genres.join(", ");showSug("");sSeq++;
 if(a.id){try{const c=await aniChain(a.id);if($("#fTitle").value===a.title){$("#fSeasons").value=c.seasons;$("#fTotal").value=c.eps}}catch(_){}}});
$("#fTitle").addEventListener("blur",()=>setTimeout(()=>showSug(""),150));
$("#fTitle").addEventListener("keydown",e=>{if(e.key==="Escape"&&!sug.hidden){e.stopPropagation();e.preventDefault();showSug("")}});
// themes
function setTheme(t){document.documentElement.dataset.t=t;document.querySelectorAll(".dot").forEach(d=>d.setAttribute("aria-pressed",d.dataset.t===t));try{localStorage.setItem("anime-theme",t)}catch(e){}}
document.querySelectorAll(".dot").forEach(d=>d.onclick=()=>setTheme(d.dataset.t));
// backup
$("#exp").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:"application/json"}));a.download="anime-log.json";a.click();toast("Backup downloaded")};
$("#imp").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!Array.isArray(d))throw 0;
 const norm=v=>String(v||"").trim().toLowerCase(),titles=new Set(list.map(x=>norm(x.title))),ids=new Set(list.map(x=>String(x.id)));let add=0;
 d.forEach((x,i)=>{if(!x||titles.has(norm(x.title)))return;let id=x.id||Date.now()+i;if(ids.has(String(id)))id=Date.now()*1000+i+Math.floor(Math.random()*999);
  titles.add(norm(x.title));ids.add(String(id));add++;
  list.push({id,title:String(x.title||"Untitled"),status:ST[x.status]?x.status:"plan",year:x.year||"",seen:+x.seen||0,total:+x.total||0,genres:Array.isArray(x.genres)?x.genres:[],rating:+x.rating||0,notes:x.notes||"",fav:!!x.fav,seasons:+x.seasons||"",cover:x.cover||"",added:x.added||Date.now()+i})});
 render();toast(add?"Added "+add+" anime from the backup"+(d.length>add?" ("+(d.length-add)+" already in your list)":""):"Everything in that backup was already in your list")}catch(_){toast("That file isn’t a valid backup")}})};

// ---- Accounts and sync: the same login as Madeleine's Angels (same server, same usernames) ----
const API=(window.SONNY_API||"").replace(/\/+$/,"");
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
// The password never leaves this device; a slow, salted key made from it does. Must match the Angels app exactly.
async function stretch(user,pass){const e=new TextEncoder(),k=await crypto.subtle.importKey("raw",e.encode(pass.normalize("NFKC")),"PBKDF2",false,["deriveBits"]);
 return b64(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:e.encode("sonny-angels:"+user.trim().toLowerCase()),iterations:400000},k,256))}
async function call(path,body,auth=true){let r;
 try{r=await fetch(API+path,{method:"POST",headers:{"content-type":"application/json",...(auth&&session?{authorization:"Bearer "+session.token}:{})},body:JSON.stringify(body||{})})}
 catch(e){throw Object.assign(new Error("Can’t connect right now. Check your internet and try again."),{offline:true})}
 const j=await r.json().catch(()=>({}));
 if(!r.ok){if(r.status===401&&auth&&session){session=null;wr("anime.session",null);drawAcct()}
  throw Object.assign(new Error(j.error||"Something went wrong. Please try again."),{status:r.status})}
 return j}
const normT=v=>String(v||"").trim().toLowerCase();
function useSession(s){const who=normT(s.user);
 if(meta.owner&&meta.owner!==who){list=[];sigs={};dirty=new Set();tombs={};meta={}} // a different account: never mix two people's lists
 meta.owner=who;session={token:s.token,user:s.user,face:s.face};wr("anime.session",session);persist()}
function adoptSonny(){if(session||!API)return;const s=rd("sonny.session",null);if(s&&s.token&&s.user)useSession(s)}
let st="",syncing=false,again=false,syncOff=false;
function setSt(t){st=t;const e=$("#sstat");if(e)e.textContent=t}
function schedule(){if(!session||!API||syncOff)return;clearTimeout(schedule.t);schedule.t=setTimeout(sync,1500)}
const mk=it=>({...it.data,id:/^\d+$/.test(it.id)?+it.id:it.id,u:it.u});
function applyRemote(items,first){let changed=false;
 for(const it of items){const id=String(it.id),i=list.findIndex(z=>String(z.id)===id),loc=list[i];
  if(it.del){if(loc&&(loc.u||0)<=it.u){list.splice(i,1);delete sigs[id];dirty.delete(id);changed=true}continue}
  if(loc){if(it.u>(loc.u||0)){list[i]=mk(it);sigs[id]=sg(list[i]);dirty.delete(id);changed=true}continue}
  if(tombs[id]&&tombs[id]>=it.u)continue;
  if(first){const j=list.findIndex(z=>dirty.has(String(z.id))&&normT(z.title)===normT(it.data.title));
   if(j>=0){const o=String(list[j].id);dirty.delete(o);delete sigs[o];list.splice(j,1)}} // same show added on both sides: keep the saved one
  const x=mk(it);list.push(x);sigs[id]=sg(x);changed=true}
 return changed}
async function exchange(items,first){let since=meta.since||0,r=await call("/anime/sync",{since,items}),changed=applyRemote(r.items,first),now=r.now;
 while(r.more){r=await call("/anime/sync",{since:r.cursor,items:[]});changed=applyRemote(r.items,first)||changed}
 meta.since=Math.max(meta.since||0,now-60000);return changed}
async function sync(){
 if(!API||!session||syncOff)return;if(syncing){again=true;return}
 syncing=true;setSt("Syncing…");let changed=false;
 try{
  let pulled=false;
  if(!meta.synced){changed=await exchange([],true);meta.synced=1;pulled=true}
  while(dirty.size){
   const sent={},items=[];
   for(const id of [...dirty].slice(0,25)){const x=list.find(z=>String(z.id)===id);
    if(x){sent[id]=x.u;items.push({id,u:x.u,data:x})}else if(tombs[id]){sent[id]=tombs[id];items.push({id,u:tombs[id],del:1})}else dirty.delete(id)}
   if(!items.length)continue;
   changed=await exchange(items,false)||changed;pulled=true;
   for(const id of Object.keys(sent)){const x=list.find(z=>String(z.id)===id);
    if(x?x.u===sent[id]:tombs[id]===sent[id]){dirty.delete(id);if(!x)delete tombs[id]}}
   persist()}
  if(!pulled)changed=await exchange([],false);
  persist();if(changed)render(1);setSt("Synced")
 }catch(e){
  if(e.status===404){syncOff=true;setSt("Sync isn’t switched on at the server yet")}
  else if(e.offline){setSt("Offline. Will sync when you’re back online")}
  else if(e.status!==401){setSt(e.message);clearTimeout(schedule.t);schedule.t=setTimeout(sync,30000)}
  persist()
 }finally{syncing=false;if(again){again=false;sync()}}}
addEventListener("online",()=>sync());
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")sync()});
const hasFace=()=>!!(window.PublicKeyCredential&&navigator.credentials);
function drawAcct(){const a=$("#acct");if(!API){a.innerHTML="";return}
 a.innerHTML=session?'<span class="who">'+esc(session.user)+'</span><small id="sstat">'+esc(st||"Signed in")+'</small><button class="btn" id="out">Sign out</button>'
  :'<small>Saved on this device only</small><button class="btn pri" id="inb">Sign in to sync</button>'}
$("#acct").addEventListener("click",async e=>{
 if(e.target.id==="inb"){$("#lErr").textContent="";$("#lface").hidden=!hasFace();$("#ldlg").showModal();$("#lUser").focus()}
 if(e.target.id==="out"){const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Really sign out?";setTimeout(()=>{if(b.isConnected){b.dataset.sure="";b.textContent="Sign out"}},4000);return}
  await call("/logout",{}).catch(()=>{});session=null;wr("anime.session",null);st="";drawAcct();toast("Signed out. Your list stays on this device")}});
function signedIn(r){useSession(r);$("#ldlg").close();drawAcct();render(1);toast("Signed in as "+r.user);sync()}
$("#lcancel").onclick=()=>$("#ldlg").close();
$("#ldlg").addEventListener("click",e=>{if(e.target===$("#ldlg"))$("#ldlg").close()});
async function busyDo(btn,fn){const t=btn.textContent;btn.disabled=true;btn.textContent="Signing in…";$("#lErr").textContent="";
 try{await fn()}catch(x){$("#lErr").textContent=x.name==="NotAllowedError"?"Face ID was cancelled.":x.message||"Something went wrong."}finally{btn.disabled=false;btn.textContent=t}}
$("#lf").addEventListener("submit",e=>{e.preventDefault();const user=$("#lUser").value.trim();
 busyDo($("#lgo"),async()=>signedIn(await call("/login",{user,key:await stretch(user,$("#lPass").value)},false)))});
$("#lface").onclick=e=>busyDo(e.currentTarget,async()=>{
 const o=await call("/passkey/start",{for:"login"},false),c=await navigator.credentials.get({publicKey:{challenge:unb64(o.challenge),rpId:location.hostname,userVerification:"required",timeout:90000}});
 signedIn(await call("/passkey/login",{id:c.id,clientData:b64(c.response.clientDataJSON),authData:b64(c.response.authenticatorData),sig:b64(c.response.signature)},false))});
// confetti
const cv=$("#fx"),cx=cv.getContext("2d");let parts=[],raf;
function confetti(n=120){if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;cv.width=innerWidth;cv.height=innerHeight;
 const cols=["#3b82f6","#f97316","#22d3ee","#dc2626","#e5e7eb"];
 for(let i=0;i<n;i++)parts.push({x:innerWidth/2,y:innerHeight*.6,vx:(Math.random()-.5)*16,vy:-Math.random()*16-4,s:Math.random()*8+4,c:cols[i%5],r:Math.random()*6,l:100});
 cancelAnimationFrame(raf);(function f(){cx.clearRect(0,0,cv.width,cv.height);parts=parts.filter(p=>p.l>0);
  parts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.45;p.r+=.2;p.l--;cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.globalAlpha=Math.min(1,p.l/30);cx.fillStyle=p.c;cx.fillRect(-p.s/2,-p.s/2,p.s,p.s*.6);cx.restore()});
  if(parts.length)raf=requestAnimationFrame(f);else cx.clearRect(0,0,cv.width,cv.height)})()}
let th;try{th=localStorage.getItem("anime-theme")}catch(e){}
setTheme(["steel","crimson","forest","ember","graphite"].includes(th)?th:"steel");load();adoptSonny();render();drawAcct();if(session)sync();

if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
