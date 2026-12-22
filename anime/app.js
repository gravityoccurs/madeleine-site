const ST={watching:["Watching","var(--watching)"],completed:["Completed","var(--completed)"],plan:["Plan to watch","var(--plan)"],hold:["On hold","var(--hold)"],dropped:["Dropped","var(--dropped)"]};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let formCover="",formWatch=[],formKind="",formPoster="",list=[],tab="all",genre="",lst="",formLists=[],recs=[],recSeen=new Set(),mode="lib",editing=null,formRate=0,tmr,lastKey="",popId=null;
const KEY="anime-log-v1";
const rd=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const wr=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
// Sync bookkeeping: a fingerprint per show (to notice edits), which shows still need sending, and deletions.
let sigs=rd("anime-sigs",{}),dirty=new Set(rd("anime-dirty",[])),tombs=rd("anime-tombs",{}),meta=rd("anime-meta",{}),session=rd("anime.session",null);
function h53(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
 a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)}
const sg=x=>h53(JSON.stringify({...x,u:0}));
function load(){list=rd(KEY,[]);if(!Array.isArray(list))list=[];list.forEach(x=>{x.genres=Array.isArray(x.genres)?x.genres:[];x.notes=x.notes||"";x.rating=+x.rating||0;x.seen=+x.seen||0})}
function persist(){const ok=wr(KEY,list);wr("anime-sigs",sigs);wr("anime-dirty",[...dirty]);wr("anime-tombs",tombs);wr("anime-meta",meta);return ok}
function save(){const now=Date.now(),have=new Set();
 for(const x of list){const id=String(x.id);have.add(id);const g=sg(x);if(sigs[id]!==g){sigs[id]=g;x.u=now;dirty.add(id);delete tombs[id]}}
 for(const id of Object.keys(sigs))if(!have.has(id)){delete sigs[id];tombs[id]=now;dirty.add(id)}
 if(!persist())toast("Couldn’t save. Browser storage may be full, so try smaller images.");
 if(dirty.size)schedule()}

// ---------- look and feel ----------
const PATS=["aurora","mesh","noir","none"],THEMES=["steel","crimson","forest","ember","indigo","graphite"];
const prefs=Object.assign({t:"steel",p:"aurora",v:"poster",calm:false},rd("anime-prefs",{}));
(()=>{let t;try{t=localStorage.getItem("anime-theme")}catch(e){}if(!rd("anime-prefs",null)&&THEMES.includes(t))prefs.t=t})();
const saveP=()=>wr("anime-prefs",prefs);
const reduce=()=>prefs.calm||matchMedia("(prefers-reduced-motion:reduce)").matches;
function applyLook(){const r=document.documentElement;r.dataset.t=THEMES.includes(prefs.t)?prefs.t:"steel";r.dataset.p=PATS.includes(prefs.p)?prefs.p:"aurora";
 if(prefs.calm)r.dataset.calm="";else delete r.dataset.calm;
 document.querySelectorAll("#themes .dot").forEach(d=>d.setAttribute("aria-pressed",d.dataset.t===prefs.t));
 document.querySelectorAll("#pats button").forEach(d=>d.setAttribute("aria-pressed",d.dataset.p===prefs.p));
 document.querySelectorAll("#views button").forEach(d=>d.setAttribute("aria-pressed",d.dataset.v===prefs.v));
 $("#calm").checked=!!prefs.calm;
 const m=document.querySelector('meta[name=theme-color]');if(m)m.content=getComputedStyle(r).getPropertyValue("--bg").trim()||"#0d1117"}
$("#themes").addEventListener("click",e=>{const d=e.target.closest(".dot");if(d){prefs.t=d.dataset.t;saveP();applyLook()}});
$("#pats").addEventListener("click",e=>{const d=e.target.closest("button");if(d){prefs.p=d.dataset.p;saveP();applyLook()}});
$("#calm").onchange=e=>{prefs.calm=e.target.checked;saveP();applyLook()};
$("#views").addEventListener("click",e=>{const d=e.target.closest("button");if(d){prefs.v=d.dataset.v;saveP();applyLook();render(1)}});
const gear=$("#gear"),setp=$("#set");
function togglePop(on){setp.hidden=!on;gear.setAttribute("aria-expanded",on)}
gear.onclick=e=>{e.stopPropagation();togglePop(setp.hidden)};
document.addEventListener("click",e=>{if(!setp.hidden&&!setp.contains(e.target))togglePop(false)});
// ---------- helpers ----------
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
function hue(t){let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))%360;return h}
function starsHTML(r,interactive,id){let h='<span class="stars"'+(interactive?' data-id="'+id+'"':'')+' aria-label="Rating '+r+' of 5">';
 for(let i=1;i<=5;i++){const w=Math.max(0,Math.min(1,r-(i-1)))*100;h+='<span class="star" data-i="'+i+'">★<span class="f" style="width:'+w+'%">★</span></span>'}return h+'</span>'}
const fmtHours=()=>{const eps=list.reduce((a,x)=>a+(+x.seen||0),0);return{eps,h:Math.round(eps*24/60)}};
const pctOf=x=>x.total?Math.min(100,x.seen/x.total*100):(x.status==="completed"?100:0);
function artHTML(x){return '<div class="art"><b>'+esc([...(x.title||"?")][0].toUpperCase())+'</b></div>'+(x.cover?'<img src="'+esc(x.cover)+'" alt="" loading="lazy" onerror="this.remove()">':'')}
function countTo(el,to,suffix){if(reduce()||!isFinite(to)){el.textContent=to+(suffix||"");return}
 const from=+el.dataset.n||0;el.dataset.n=to;if(from===to){el.textContent=to+(suffix||"");return}
 const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/600),v=Math.round(from+(to-from)*(1-Math.pow(1-k,3)));el.textContent=v+(suffix||"");if(k<1)requestAnimationFrame(f)})(t0)}
function buzz(n=8){if(!reduce()&&navigator.vibrate)try{navigator.vibrate(n)}catch(e){}}
const L=x=>x.lists||[];
const dayStr=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function logEps(x,n){if(n<=0)return;const w={...(x.wd||{})},t=today();w[t]=(w[t]||0)+n;const k=Object.keys(w).sort();x.wd=Object.fromEntries(k.slice(-400).map(d=>[d,w[d]]))}
function dayMap(){const m={};list.forEach(x=>Object.entries(x.wd||{}).forEach(([d,n])=>m[d]=(m[d]||0)+n));return m}
function streakInfo(m){m=m||dayMap();const ds=Object.keys(m).sort();let best=0,run=0,prev=null;
 for(const d of ds){const t=new Date(d+"T00:00:00");run=prev&&Math.round((t-prev)/864e5)===1?run+1:1;prev=t;if(run>best)best=run}
 let cur=0,c=new Date();c.setHours(0,0,0,0);if(!m[dayStr(c)])c.setDate(c.getDate()-1);
 while(m[dayStr(c)]){cur++;c.setDate(c.getDate()-1)}
 return{cur,best,days:ds.length,max:Math.max(0,...Object.values(m))}}
// status changes keep the start and finish dates tidy
function setStatus(x,s){const was=x.status;x.status=s;
 if(s!=="plan"&&!x.started)x.started=today();
 if(s==="completed"){if(x.total)x.seen=x.total;if(!x.finished)x.finished=today()}
 if(s==="plan"){x.seen=0}
 return was!==s}
function finish(x){const b0=x.seen;if(setStatus(x,"completed")){logEps(x,x.seen-b0);popId=x.id;confetti();buzz(20);toast("Finished "+x.title+"!")}}

// ---------- render ----------
function render(skip){
 if(mode==="tog"){if(skip!==1)save();return}
 if(mode==="stats"){renderStats();if(skip!==1)save();return}
 const {eps,h}=fmtHours(),rated=list.filter(x=>x.rating>0),avg=rated.length?(rated.reduce((a,x)=>a+x.rating,0)/rated.length).toFixed(1):"–";
 const rb=$("#stats");
 if(!rb.children.length)rb.innerHTML=["Anime logged","Completed","Episodes watched","Hours watched","Average rating","Day streak"].map((l,i)=>'<div class="stat"><b data-k="'+i+'"></b><span>'+l+'</span></div>').join("");
 const vals=[list.length,list.filter(x=>x.status==="completed").length,eps,h,avg,streakInfo().cur];
 vals.forEach((v,i)=>{const b=rb.querySelector('[data-k="'+i+'"]');if(typeof v==="number")countTo(b,v,i===3?"h":"");else b.innerHTML=v+(rated.length?' <em>★</em>':"")});
 const n=list.length||1;$("#bar").innerHTML=Object.keys(ST).map(k=>'<i title="'+ST[k][0]+'" style="background:'+ST[k][1]+';width:'+(list.filter(x=>x.status===k).length/n*100)+'%"></i>').join("");
 // continue watching
 const cw=list.filter(x=>x.status==="watching").sort((a,b)=>(b.u||0)-(a.u||0)).slice(0,10),ce=$("#cont");
 ce.hidden=!cw.length;
 ce.innerHTML=cw.length?'<h2>Continue watching</h2><div class="strip">'+cw.map((x,i)=>{const p=pctOf(x),C=2*Math.PI*18;
  return '<div class="frame" style="--h:'+hue(x.title)+';animation-delay:'+i*50+'ms"><div class="mini poster-s" data-edit="'+x.id+'"><div class="art" style="position:absolute"><b style="font-size:30px;-webkit-text-stroke-width:1.5px">'+esc([...x.title][0].toUpperCase())+'</b></div>'+(x.cover?'<img src="'+esc(x.cover)+'" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()">':'')+'</div>'+
  '<div class="info"><h3 data-edit="'+x.id+'">'+esc(x.title)+'</h3><small>Ep '+x.seen+(x.total?' of '+x.total:'')+'</small></div>'+
  '<div class="ring"><svg viewBox="0 0 44 44"><circle class="t" cx="22" cy="22" r="18"/><circle class="p" cx="22" cy="22" r="18" stroke-dasharray="'+(C*p/100).toFixed(1)+' '+C.toFixed(1)+'"/></svg><button data-splus="'+x.id+'" aria-label="Add one episode to '+esc(x.title)+'">+1</button></div></div>'}).join("")+'</div>':"";
 // tabs
 const tabs=[["all","All","var(--a)"],["fav","Favorites","#ff4d6d"],...Object.keys(ST).map(k=>[k,ST[k][0],ST[k][1]])];
 $("#tabs").querySelectorAll(".tab").forEach(t=>t.remove());
 $("#tabs").insertAdjacentHTML("beforeend",tabs.map(t=>{const c=t[0]==="all"?list.length:t[0]==="fav"?list.filter(x=>x.fav).length:list.filter(x=>x.status===t[0]).length;
  return '<button class="tab" role="tab" data-tab="'+t[0]+'" data-c="'+t[2]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'<em>'+c+'</em></button>'}).join(""));
 moveInd();
 // genre chips
 const gc={};list.forEach(x=>x.genres.forEach(g=>gc[g]=(gc[g]||0)+1));
 const top=Object.entries(gc).sort((a,b)=>b[1]-a[1]).slice(0,12).map(e=>e[0]);if(genre&&!top.includes(genre)&&gc[genre])top.push(genre);if(genre&&!gc[genre])genre="";
 $("#chips").innerHTML=top.map(g=>'<button class="chip" data-g="'+esc(g)+'" aria-pressed="'+(genre===g)+'">'+esc(g)+'</button>').join("");
 // your lists
 const lc={};list.forEach(x=>L(x).forEach(n=>lc[n]=(lc[n]||0)+1));if(lst&&!lc[lst])lst="";
 $("#lchips").innerHTML=Object.keys(lc).sort((a,b)=>a.localeCompare(b)).map(n=>'<button class="chip lst" data-l="'+esc(n)+'" aria-pressed="'+(lst===n)+'">'+esc(n)+' <em>'+lc[n]+'</em></button>').join("");
 // cards
 const q=$("#q").value.trim().toLowerCase(),s=$("#sort").value;
 let v=list.filter(x=>(tab==="all"||(tab==="fav"?x.fav:x.status===tab))&&(!genre||x.genres.includes(genre))&&(!lst||L(x).includes(lst))&&(!q||(x.title+" "+x.genres.join(" ")+" "+x.notes).toLowerCase().includes(q)));
 v.sort((a,b)=>s==="title"?a.title.localeCompare(b.title):s==="rating"?b.rating-a.rating:s==="year"?(b.year||0)-(a.year||0):s==="upd"?(b.u||0)-(a.u||0):b.added-a.added);
 const key=[tab,genre,lst,q,s,prefs.v,list.length].join("|"),anim=key!==lastKey&&!reduce();lastKey=key;
 const g=$("#grid");g.className="grid"+(prefs.v==="poster"?"":" "+prefs.v);
 g.innerHTML=v.length?v.map((x,i)=>{const p=pctOf(x),c=ST[x.status][1],pop=popId===x.id;
  return '<article class="card'+(anim?" in":"")+(pop?" pop":"")+'" style="--h:'+hue(x.title)+';--c:'+c+';animation-delay:'+Math.min(i,14)*35+'ms" data-id="'+x.id+'">'+
  '<div class="poster">'+artHTML(x)+'<span class="pill">'+ST[x.status][0]+'</span>'+
  '<button class="heart'+(x.fav?" on":"")+'" data-fav="'+x.id+'" aria-label="Favorite" aria-pressed="'+!!x.fav+'">'+(x.fav?"♥":"♡")+'</button>'+
  (x.status==="completed"?'<span class="stamp">COMPLETED</span>':"")+
  '<div class="quick">'+(x.watch&&x.watch.length?'<button data-watch="'+x.id+'" title="Watch on '+esc(x.watch[0].site)+'">▶ Watch</button>':"")+(x.status!=="completed"?'<button data-done="'+x.id+'" title="Mark as finished">✓ Done</button>':"")+'<button data-edit="'+x.id+'">Edit</button></div><div class="glare"></div></div>'+
  '<div class="info"><h3 class="title" data-edit="'+x.id+'" tabindex="0">'+esc(x.title)+'</h3>'+
  '<div class="meta">'+esc([x.year,x.kind,x.seasons>1?x.seasons+" seasons":"",x.genres.slice(0,2).join(", ")].filter(Boolean).join(" · "))+'</div>'+
  starsHTML(x.rating,true,x.id)+
  (x.status!=="plan"?'<div class="prog"><i style="width:'+p+'%"></i></div><div class="ep"><span>Ep '+x.seen+(x.total?' / '+x.total:'')+(x.rewatch?' · ×'+(x.rewatch+1):'')+'</span>'+(x.status==="watching"||x.status==="hold"?'<button data-plus="'+x.id+'" aria-label="Add one episode">+1</button>':'')+'</div>':'<div class="meta" style="margin-top:6px">Waiting on your watchlist</div>')+
  '</div></article>'}).join(""):
  '<div class="empty"><b>'+(list.length?"Nothing matches":"Your log is empty")+'</b>'+(list.length?($("#q").value.trim()?"Press Enter in search to add “"+esc($("#q").value.trim())+"”.":"Try a different tab or filter."):"Press “Add anime” to log your first show.")+'</div>';
 popId=null;
 if(skip!==1)save()}
function moveInd(){const t=$("#tabs [aria-selected=true]"),i=$("#ind");if(!t){i.style.width=0;return}
 i.style.setProperty("--c",t.dataset.c);i.style.width=t.offsetWidth+"px";i.style.transform="translateX("+t.offsetLeft+"px)"}
addEventListener("resize",moveInd);
function toast(msg,act){$("#tmsg").textContent=msg;const t=$("#toast");t.classList.add("show");$("#tact").hidden=!act;$("#tact").onclick=()=>{act&&act();t.classList.remove("show")};clearTimeout(tmr);tmr=setTimeout(()=>t.classList.remove("show"),4500)}

// ---------- stats view ----------
function renderStats(){
 const sv=$("#statview");if(!list.length){sv.innerHTML='<div class="empty" style="margin-top:20px"><b>No stats yet</b>Log a few shows and your charts will show up here.</div>';return}
 const C=100,cnt=k=>list.filter(x=>x.status===k).length;let off=0;
 const segs=Object.keys(ST).map(k=>{const n=cnt(k),l=n/list.length*C,s='<circle class="seg1" cx="21" cy="21" r="15.9155" stroke="'+ST[k][1]+'" stroke-dasharray="'+Math.max(0,l-.6).toFixed(2)+' '+(C-Math.max(0,l-.6)).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'"/>';off+=l;return s}).join("");
 const hist=Array.from({length:10},(_,i)=>list.filter(x=>x.rating===(i+1)/2).length),hm=Math.max(1,...hist);
 const gc={};list.forEach(x=>x.genres.forEach(g=>gc[g]=(gc[g]||0)+1));const gt=Object.entries(gc).sort((a,b)=>b[1]-a[1]).slice(0,8),gmax=gt.length?gt[0][1]:1;
 const yr={};list.forEach(x=>{const d=(x.finished||x.started||"").slice(0,4)||new Date(x.added||Date.now()).getFullYear();if(x.status==="completed"||x.finished)yr[d]=(yr[d]||0)+1});
 const ys=Object.keys(yr).sort().slice(-8),ym=Math.max(1,...ys.map(y=>yr[y]));
 const best=[...list].filter(x=>x.rating>0).sort((a,b)=>b.rating-a.rating)[0],long=[...list].sort((a,b)=>b.seen-a.seen)[0],rew=[...list].sort((a,b)=>(b.rewatch||0)-(a.rewatch||0))[0],{eps,h}=fmtHours();
 const hl=(t,x,extra)=>x?'<div><small>'+t+'</small><b data-edit="'+x.id+'">'+esc(x.title)+'</b><small>'+extra+'</small></div>':"";
 const si=streakInfo(),dm=dayMap(),dots=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=dayStr(d);dots.push('<i class="'+(dm[k]?"on":"")+'" title="'+k+(dm[k]?": "+dm[k]+" ep":"")+'"></i>')}
 const done=cnt("completed"),fives=list.filter(x=>x.rating===5).length,rated=list.filter(x=>x.rating>0).length,gset=new Set();list.forEach(x=>x.genres.forEach(g=>gset.add(g)));
 const lnames=new Set();list.forEach(x=>L(x).forEach(n=>lnames.add(n)));
 const BD=[["Getting started","Log 5 shows",list.length,5],["Finisher","Complete 10 shows",done,10],["Completionist","Complete 50 shows",done,50],["First hundred","Watch 100 episodes",eps,100],["Five hundred","Watch 500 episodes",eps,500],["One thousand","Watch 1,000 episodes",eps,1000],["On a roll","Watch 3 days in a row",si.best,3],["Week warrior","Watch 7 days in a row",si.best,7],["Unstoppable","Watch 30 days in a row",si.best,30],["Marathon","12 episodes in one day",si.max,12],["Critic","Rate 25 shows",rated,25],["Five-star taste","Give five 5-star ratings",fives,5],["Explorer","Watch across 10 genres",gset.size,10],["Curator","Make 3 lists",lnames.size,3],["Rewatcher","Rewatch a show once",list.filter(x=>x.rewatch>0).length,1]];
 const got=BD.filter(b=>b[2]>=b[3]).length;
 sv.innerHTML='<div class="yrrow"><button class="btn pri" id="yrb" type="button">Year in review</button></div><div class="sgrid">'+
 '<section class="panel"><h2>By status</h2><div class="donut"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.9155" stroke="var(--line)"/>'+segs+'</svg><div class="mid"><div><b>'+list.length+'</b><br><span>shows</span></div></div><div class="legend">'+Object.keys(ST).map(k=>'<span><i style="background:'+ST[k][1]+'"></i>'+ST[k][0]+' · '+cnt(k)+'</span>').join("")+'</div></div></section>'+
 '<section class="panel"><h2>Your ratings</h2><div class="cols">'+hist.map((n,i)=>'<div class="col" title="'+(i+1)/2+' stars: '+n+'"><b>'+(n||"")+'</b><i style="height:'+(n/hm*100)+'%;animation-delay:'+i*40+'ms"></i><span>'+(i%2?(i+1)/2:"")+'</span></div>').join("")+'</div></section>'+
 '<section class="panel"><h2>Top genres</h2>'+(gt.length?gt.map(e=>'<div class="hbar"><span>'+esc(e[0])+'</span><span class="t"><i style="width:'+e[1]/gmax*100+'%"></i></span><span>'+e[1]+'</span></div>').join(""):'<p class="nodata">Add genres to see them here.</p>')+'</section>'+
 '<section class="panel"><h2>Finished per year</h2>'+(ys.length?'<div class="cols">'+ys.map((y,i)=>'<div class="col"><b>'+yr[y]+'</b><i style="height:'+yr[y]/ym*100+'%;animation-delay:'+i*40+'ms"></i><span>'+y+'</span></div>').join("")+'</div>':'<p class="nodata">Finish a show and it will appear here.</p>')+'</section>'+
 '<section class="panel"><h2>Streak</h2><div class="streak"><div><b>'+si.cur+'</b><span>day streak</span></div><div><b>'+si.best+'</b><span>best</span></div><div><b>'+si.days+'</b><span>days logged</span></div></div><div class="sdots">'+dots.join("")+'</div><p class="nodata" style="margin-top:10px;font-size:13px">Days count when you tap +1 or log episodes. Counting starts from your first log after this update.</p></section>'+
 '<section class="panel wide"><h2>Badges · '+got+' of '+BD.length+'</h2><div class="badges">'+BD.map(b=>{const ok=b[2]>=b[3];return '<div class="badge'+(ok?" got":"")+'"><div class="bic">'+(ok?"✓":Math.round(Math.min(1,b[2]/b[3])*100)+"%")+'</div><div><b>'+b[0]+'</b><small>'+(ok?b[1]:b[1]+" · "+Math.min(b[2],b[3])+"/"+b[3])+'</small></div></div>'}).join("")+'</div></section>'+
 '<section class="panel wide"><h2>Highlights</h2><div class="hl">'+hl("Top rated",best,best?best.rating+" ★":"")+hl("Most episodes watched",long,long?long.seen+" episodes":"")+(rew&&rew.rewatch?hl("Most rewatched",rew,"×"+(rew.rewatch+1)):"")+'<div><small>Total time</small><b style="cursor:default">'+h+' hours</b><small>'+eps+' episodes at about 24 minutes</small></div></div></section></div>'}
function setMode(m){mode=m;$("#libview").hidden=m!=="lib";$("#statview").hidden=m!=="stats";$("#togview").hidden=m!=="tog";$("#mLib").classList.toggle("on",m==="lib");$("#mStats").classList.toggle("on",m==="stats");$("#mTog").classList.toggle("on",m==="tog");lastKey="";if(m==="tog")togOpen();else render(1);if(m==="lib")requestAnimationFrame(moveInd)}
$("#mLib").onclick=()=>setMode("lib");$("#mStats").onclick=()=>setMode("stats");$("#mTog").onclick=()=>setMode("tog");

// ---------- interactions ----------
const byId=id=>list.find(z=>String(z.id)===String(id));
function rateFromEvent(e){const star=e.target.closest(".star");if(!star)return null;const r=star.getBoundingClientRect(),i=+star.dataset.i;return e.clientX-r.left<r.width/2?i-.5:i}
function plusOne(x){if(x.status==="plan")setStatus(x,"watching");if(!x.started)x.started=today();x.seen++;logEps(x,1);buzz();
 if(x.total&&x.seen>=x.total){x.seen=x.total;finish(x)}render()}
document.addEventListener("click",e=>{
 const sp=e.target.closest("[data-splus]");if(sp){const x=byId(sp.dataset.splus);if(x)plusOne(x);return}
 if(e.target.closest("#yrb")){openYear();return}
 const ed=e.target.closest("[data-edit]");
 if(ed&&!e.target.closest(".quick,.heart")&&(ed.closest("#cont")||ed.closest("#statview")||ed.closest("#grid"))){const x=byId(ed.dataset.edit);if(x)openDlg(x);return}
 const c=e.target.closest("#grid .card");if(!c)return;const x=byId(c.dataset.id);if(!x)return;
 if(e.target.closest("[data-fav]")){x.fav=!x.fav;buzz(6);render();return}
 if(e.target.closest("[data-plus]")){plusOne(x);return}
 if(e.target.closest("[data-done]")){finish(x);render();return}
 if(e.target.closest("[data-watch]")){window.open(x.watch[0].url,"_blank","noopener");return}
 if(e.target.closest("[data-edit]")){openDlg(x);return}
 const st=e.target.closest(".stars");if(st){const r=rateFromEvent(e);if(r!==null){x.rating=x.rating===r?0:r;render()}}});
$("#grid").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.dataset.edit)openDlg(byId(e.target.dataset.edit))});
$("#tabs").addEventListener("click",e=>{const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;render(1)}});
$("#lchips").addEventListener("click",e=>{const c=e.target.closest("[data-l]");if(c){lst=lst===c.dataset.l?"":c.dataset.l;render(1)}});
$("#chips").addEventListener("click",e=>{const c=e.target.closest("[data-g]");if(c){genre=genre===c.dataset.g?"":c.dataset.g;render(1)}});
$("#q").oninput=()=>{if(mode!=="lib")setMode("lib");else render(1)};$("#sort").onchange=()=>render(1);
$("#q").addEventListener("keydown",e=>{if(e.key==="Enter"){const q=$("#q").value.trim();if(q&&!$("#grid .card")){e.preventDefault();openDlg(null,q);$("#q").value="";render(1)}}
 if(e.key==="Escape"){$("#q").value="";$("#q").blur();render(1)}});
// pointer tilt on posters
const fine=matchMedia("(hover:hover) and (pointer:fine)");
$("#grid").addEventListener("pointermove",e=>{if(e.pointerType!=="mouse"||!fine.matches||reduce()||prefs.v!=="poster")return;
 const c=e.target.closest(".card");if(!c)return;const p=c.querySelector(".poster"),r=p.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 c.classList.add("tilting");p.style.setProperty("--ry",((x-.5)*12).toFixed(1)+"deg");p.style.setProperty("--rx",((.5-y)*12).toFixed(1)+"deg");p.style.setProperty("--gx",x*100+"%");p.style.setProperty("--gy",y*100+"%")});
$("#grid").addEventListener("pointerout",e=>{const c=e.target.closest(".card");if(c&&!c.contains(e.relatedTarget)){c.classList.remove("tilting");const p=c.querySelector(".poster");p.style.setProperty("--rx","0deg");p.style.setProperty("--ry","0deg")}});
// pick for me
let pickX=null,reelT=0;
function spin(src){pickSrc=src||pickSrc;const p=pickSrc==="tog"?tog.items.filter(x=>x.status==="plan"):list.filter(x=>x.status==="plan");if(!p.length){toast("Add some shows to Plan to watch first");return}
 const pd=$("#pdlg"),rl=$("#reel");if(!pd.open)pd.showModal();pickX=p[Math.floor(Math.random()*p.length)];$("#reelM").textContent="";$("#pgo").disabled=true;rl.className="reel spin";
 clearInterval(reelT);let n=0;const total=reduce()?1:14;reelT=setInterval(()=>{n++;$("#reelT").textContent=n>=total?pickX.title:p[Math.floor(Math.random()*p.length)].title;
  if(n>=total){clearInterval(reelT);rl.className="reel done";$("#reelM").textContent=[pickX.year,pickX.total?pickX.total+" episodes":"",pickX.genres.slice(0,3).join(", ")].filter(Boolean).join(" · ");$("#pgo").disabled=false;confetti(40)}},reduce()?10:90)}
$("#rand").onclick=()=>spin("lib");$("#pagain").onclick=()=>spin();$("#pclose").onclick=()=>{clearInterval(reelT);$("#pdlg").close()};
$("#pgo").onclick=()=>{clearInterval(reelT);$("#pdlg").close();if(pickSrc==="tog"){pickX.status="watching";togTab="watching";drawTogList();togPush(pickX);toast("Enjoy "+pickX.title+" together");return}setStatus(pickX,"watching");tab="watching";render();toast("Enjoy "+pickX.title)};
$("#pdlg").addEventListener("close",()=>clearInterval(reelT));
// help and shortcuts
$("#helpb").onclick=()=>{togglePop(false);$("#hdlg").showModal()};$("#hclose").onclick=()=>$("#hdlg").close();
addEventListener("keydown",e=>{
 if(e.key==="Escape"&&!setp.hidden){togglePop(false);return}
 if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector("dialog[open]"))return;
 const t=e.target;if(t.matches&&t.matches("input,textarea,select"))return;
 if(e.key==="/"){e.preventDefault();setMode("lib");$("#q").focus()}
 else if(e.key==="n"){e.preventDefault();openDlg()}
 else if(e.key==="g"){prefs.v=prefs.v==="poster"?"list":prefs.v==="list"?"compact":"poster";saveP();applyLook();render(1)}
 else if(e.key==="s"){setMode(mode==="lib"?"stats":"lib")}
 else if(e.key==="t")setMode(mode==="tog"?"lib":"tog")
 else if(e.key==="r")$("#recb").click()
 else if(e.key==="y")openYear()
 else if(e.key==="?")$("#hdlg").showModal()});

// ---------- add and edit dialog ----------
const dlg=$("#dlg");
$("#fSeg").innerHTML=Object.keys(ST).map(k=>'<button type="button" data-s="'+k+'" style="--c:'+ST[k][1]+'" aria-pressed="false">'+ST[k][0]+'</button>').join("");
function setFormStatus(s){$("#fStatus").value=s;document.querySelectorAll("#fSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s===s))}
$("#fSeg").addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(!b)return;setFormStatus(b.dataset.s);
 const tot=+$("#fTotal").value||0;if(b.dataset.s==="completed"&&tot)$("#fSeen").value=tot;if(b.dataset.s==="plan")$("#fSeen").value=0;
 if(b.dataset.s!=="plan"&&!$("#fStart").value)$("#fStart").value=today();if(b.dataset.s==="completed"&&!$("#fEnd").value)$("#fEnd").value=today()});
function step(id,d,min=0){const el=$(id),tot=id==="#fSeen"?(+$("#fTotal").value||0):0;let v=Math.max(min,(+el.value||0)+d);if(tot&&v>tot)v=tot;el.value=v}
dlg.addEventListener("click",e=>{const s=e.target.closest("[data-step]"),r=e.target.closest("[data-rew]");if(s)step("#fSeen",+s.dataset.step);if(r)step("#fRew",+r.dataset.rew);if(e.target===dlg)dlg.close()});
function setFormRate(r){formRate=r;$("#fRate").innerHTML=starsHTML(r,false)+' <small style="font-weight:500;color:var(--mute)">'+(r?r+" / 5":"Not rated")+'</small>'}
$("#fRate").addEventListener("click",e=>{const r=rateFromEvent(e);if(r!==null)setFormRate(formRate===r?0:r)});
const SEARCH={Crunchyroll:"https://www.crunchyroll.com/search?q=",Prime:"https://www.primevideo.com/search/?phrase="};
function drawWatch(){const t=$("#fTitle").value.trim(),box=$("#watchbox");let h='<h3>Where to watch</h3>';
 h+=formWatch.map(w=>'<a href="'+esc(w.url)+'" target="_blank" rel="noopener noreferrer">▶ '+esc(w.site)+'</a>').join("");
 if(t.length>1)h+=Object.keys(SEARCH).map(k=>'<a class="alt" href="'+SEARCH[k]+encodeURIComponent(t)+'" target="_blank" rel="noopener noreferrer">Search '+k+'</a>').join("");
 h+='<p>These open the service in a new tab. Streaming sites don’t allow their video to play inside other websites.</p>';box.innerHTML=h}
function openDlg(x,title){editing=x||null;$("#dt").textContent=x?"Edit anime":"Add anime";$("#del").hidden=!x;$("#tsend").hidden=!(x&&tog.partner);if(tog.partner)$("#tsend").textContent="Send to "+tog.partner;
 $("#fTitle").value=x?x.title:(title||"");setFormStatus(x?x.status:(tab in ST?tab:"plan"));$("#fYear").value=x?.year||"";$("#fSeen").value=x?x.seen:0;$("#fTotal").value=x?.total||"";$("#fSeasons").value=x?.seasons||"";
 $("#fGenres").value=x?x.genres.join(", "):"";$("#fNotes").value=x?x.notes:"";formLists=x?[...L(x)]:[];if(!x&&lst)formLists=[lst];drawFormLists();$("#fListNew").value="";$("#fStart").value=x?.started||"";$("#fEnd").value=x?.finished||"";$("#fRew").value=x?.rewatch||0;
 formWatch=x&&Array.isArray(x.watch)?x.watch.map(w=>({...w})):[];formKind=x?.kind||"";formPoster="";$("#cposter").hidden=true;
 setCover(x?x.cover||"":"");setFormRate(x?x.rating:0);drawWatch();$("#del").textContent="Delete";$("#del").dataset.sure="";dlg.showModal();$("#fTitle").focus();
 if(!x&&title)$("#fTitle").dispatchEvent(new Event("input"))}
$("#add").onclick=()=>openDlg();$("#cancel").onclick=()=>dlg.close();
$("#fTitle").addEventListener("input",()=>drawWatch());
$("#del").onclick=()=>{const b=$("#del");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Really delete?";return}
 const i=list.findIndex(z=>z.id===editing.id),it=list.splice(i,1)[0];dlg.close();render();toast("Deleted "+it.title,()=>{list.splice(i,0,it);render()})};
$("#f").addEventListener("submit",e=>{e.preventDefault();
 const total=+$("#fTotal").value||0;let seen=Math.max(0,+$("#fSeen").value||0),status=$("#fStatus").value;
 if(total&&seen>total)seen=total;if(status==="completed"&&total)seen=total;if(status==="plan")seen=0;
 const dv=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)?v:"";
 const d={title:$("#fTitle").value.trim(),status,year:+$("#fYear").value||"",seen,total,seasons:+$("#fSeasons").value||"",cover:formCover,genres:$("#fGenres").value.split(",").map(s=>s.trim()).filter(Boolean),rating:formRate,notes:$("#fNotes").value.trim(),
  started:dv($("#fStart").value)||(status!=="plan"?today():""),finished:dv($("#fEnd").value)||(status==="completed"?today():""),rewatch:Math.max(0,+$("#fRew").value||0),kind:formKind,watch:formWatch,lists:[...formLists]};
 if(seen>(editing?editing.seen:0)){const t=today(),w={...(editing&&editing.wd||{})};w[t]=(w[t]||0)+seen-(editing?editing.seen:0);d.wd=Object.fromEntries(Object.keys(w).sort().slice(-400).map(k=>[k,w[k]]))}
 else if(editing&&editing.wd)d.wd=editing.wd;
 if(!d.title)return;const wasDone=editing&&editing.status==="completed";
 if(editing)Object.assign(editing,d);else list.push({id:Date.now(),fav:false,added:Date.now(),...d});
 if(status==="completed"&&!wasDone){confetti();popId=editing?editing.id:list[list.length-1].id}dlg.close();render()});
function drawFormLists(){const all=[...new Set([...list.flatMap(L),...formLists])].sort((a,b)=>a.localeCompare(b));
 $("#fLists").innerHTML=all.length?all.map(n=>'<button type="button" class="chip lst" data-fl="'+esc(n)+'" aria-pressed="'+formLists.includes(n)+'">'+esc(n)+'</button>').join(""):'<small>No lists yet. Type a name below to make one.</small>'}
$("#fLists").addEventListener("click",e=>{const b=e.target.closest("[data-fl]");if(!b)return;const n=b.dataset.fl;formLists=formLists.includes(n)?formLists.filter(z=>z!==n):[...formLists,n].slice(0,12);drawFormLists()});
$("#fListNew").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();const n=e.target.value.trim().slice(0,30);if(n&&!formLists.includes(n)&&formLists.length<12)formLists.push(n);e.target.value="";drawFormLists()}});
// cover image: your own photo by default; the official poster is one tap away
function setCover(src){formCover=src||"";const p=$("#cprev");p.innerHTML=formCover?'<img alt="Cover preview">':'<span>No image</span>';
 if(formCover){const im=p.querySelector("img");im.onerror=()=>{p.innerHTML="<span>Image failed to load</span>"};im.src=formCover}
 $("#curl").value=formCover.startsWith("data:")?"":formCover}
$("#cpick").onclick=()=>$("#cfile").click();
$("#cclear").onclick=()=>{setCover("");$("#cfile").value=""};
$("#cposter").onclick=()=>{if(formPoster){setCover(formPoster);$("#cposter").hidden=true}};
$("#curl").addEventListener("change",e=>setCover(e.target.value.trim()));
$("#cfile").onchange=e=>{const f=e.target.files[0];if(!f)return;const fr=new FileReader();
 fr.onload=()=>{const im=new Image();im.onload=()=>{const W=360,sc=Math.min(1,W/im.width),c=document.createElement("canvas");
  c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext("2d").drawImage(im,0,0,c.width,c.height);setCover(c.toDataURL("image/jpeg",.82))};
  im.onerror=()=>toast("That file couldn’t be read as an image");im.src=fr.result};fr.readAsDataURL(f)};

// ---------- auto-fill: AniList first, Jikan (MyAnimeList) as backup. Both are free and need no key. ----------
// One entry per series: later seasons are hidden from results and counted into the first one.
let sTimer,sSeq=0,found=[];const sug=$("#sug");
function showSug(h){sug.innerHTML=h;sug.hidden=!h}
async function tfetch(url,opt,ms=7000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
 try{const r=await fetch(url,{...opt,signal:c.signal});if(!r.ok)throw new Error("HTTP "+r.status);return await r.json()}finally{clearTimeout(t)}}
const gql=(query,variables)=>tfetch("https://graphql.anilist.co",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({query,variables})});
const isTV=f=>f==="TV"||f==="TV_SHORT";
const KIND={TV:"TV",TV_SHORT:"Short",MOVIE:"Movie",OVA:"OVA",ONA:"ONA",SPECIAL:"Special",MUSIC:"Music"};
function streamLinks(ls){const seen=new Set(),out=[];for(const l of ls||[]){if(l.type!=="STREAMING"||!/^https:\/\//.test(l.url||"")||l.url.length>400)continue;const k=(l.site||"").toLowerCase();if(!k||seen.has(k))continue;seen.add(k);out.push({site:String(l.site).slice(0,30),url:l.url})}return out.slice(0,6)}
async function searchAniList(q){
 const d=await gql("query($q:String){Page(perPage:12){media(search:$q,type:ANIME,sort:SEARCH_MATCH,isAdult:false){id title{romaji english} seasonYear startDate{year} episodes format genres coverImage{large} externalLinks{site url type} relations{edges{relationType node{id format type}}}}}}",{q});
 return d.data.Page.media
  .filter(m=>!m.relations.edges.some(e=>e.relationType==="PREQUEL"&&e.node.type==="ANIME"&&isTV(e.node.format)&&isTV(m.format)))
  .slice(0,6).map(m=>({id:m.id,title:m.title.english||m.title.romaji,year:m.seasonYear||m.startDate?.year||"",eps:m.episodes||"",genres:(m.genres||[]).slice(0,4),type:m.format||"",kind:KIND[m.format]||"",poster:m.coverImage&&m.coverImage.large||"",watch:streamLinks(m.externalLinks)}))}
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
  .map(a=>({title:a.title_english||a.title,year:a.year||a.aired?.prop?.from?.year||"",eps:a.episodes||"",genres:(a.genres||[]).slice(0,4).map(g=>g.name),type:a.type||"",kind:a.type||"",poster:a.images?.jpg?.large_image_url||"",watch:[]}))}
$("#fTitle").addEventListener("input",e=>{clearTimeout(sTimer);const q=e.target.value.trim();
 if(q.length<3){sSeq++;showSug("");return}
 sTimer=setTimeout(async()=>{const my=++sSeq;showSug('<div class="note">Searching…</div>');
  let res=null,err="";
  try{res=await searchAniList(q)}catch(e1){err="AniList: "+e1.message;
   try{res=await searchJikan(q)}catch(e2){err+=" | Jikan: "+e2.message}}
  if(my!==sSeq)return;
  if(!res){showSug('<div class="note">Couldn’t reach the anime database ('+esc(err)+'). Check your internet connection or fill in the details by hand.</div>');return}
  found=res;
  showSug(res.length?res.map((a,i)=>'<button type="button" role="option" data-i="'+i+'">'+(a.poster?'<img src="'+esc(a.poster)+'" alt="">':'')+'<span>'+esc(a.title)+'<small>'+esc([a.type,a.year,a.eps?a.eps+" eps":"ongoing or unknown length"].filter(Boolean).join(" • "))+'</small></span></button>').join(""):'<div class="note">No matches. You can still fill it in by hand.</div>')},450)});
sug.addEventListener("mousedown",async e=>{const b=e.target.closest("[data-i]");if(!b)return;e.preventDefault();
 const a=found[+b.dataset.i];$("#fTitle").value=a.title;$("#fYear").value=a.year;$("#fTotal").value=a.eps;$("#fSeasons").value=1;$("#fGenres").value=a.genres.join(", ");showSug("");sSeq++;
 formKind=a.kind||"";formWatch=a.watch||[];formPoster=/^https:\/\/.{1,480}$/.test(a.poster||"")?a.poster:"";$("#cposter").hidden=!formPoster||!!formCover;drawWatch();
 if(a.id){try{const c=await aniChain(a.id);if($("#fTitle").value===a.title){$("#fSeasons").value=c.seasons;$("#fTotal").value=c.eps}}catch(_){}}});
$("#fTitle").addEventListener("blur",()=>setTimeout(()=>showSug(""),150));
$("#fTitle").addEventListener("keydown",e=>{if(e.key==="Escape"&&!sug.hidden){e.stopPropagation();e.preventDefault();showSug("")}});

// ---------- backup ----------
$("#exp").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:"application/json"}));a.download="anime-log.json";a.click();toast("Backup downloaded")};
$("#imp").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!Array.isArray(d))throw 0;
 const norm=v=>String(v||"").trim().toLowerCase(),titles=new Set(list.map(x=>norm(x.title))),ids=new Set(list.map(x=>String(x.id)));let add=0;
 d.forEach((x,i)=>{if(!x||titles.has(norm(x.title)))return;let id=x.id||Date.now()+i;if(ids.has(String(id)))id=Date.now()*1000+i+Math.floor(Math.random()*999);
  titles.add(norm(x.title));ids.add(String(id));add++;
  list.push({id,title:String(x.title||"Untitled"),status:ST[x.status]?x.status:"plan",year:x.year||"",seen:+x.seen||0,total:+x.total||0,genres:Array.isArray(x.genres)?x.genres:[],rating:+x.rating||0,notes:x.notes||"",fav:!!x.fav,seasons:+x.seasons||"",cover:x.cover||"",added:x.added||Date.now()+i,
   started:x.started||"",finished:x.finished||"",rewatch:+x.rewatch||0,kind:x.kind||"",watch:Array.isArray(x.watch)?x.watch:[],lists:Array.isArray(x.lists)?x.lists:[],wd:x.wd&&typeof x.wd==="object"?x.wd:{}})});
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
function signedIn(r){useSession(r);$("#ldlg").close();drawAcct();render(1);toast("Signed in as "+r.user);sync();togBoot()}
$("#lcancel").onclick=()=>$("#ldlg").close();
$("#ldlg").addEventListener("click",e=>{if(e.target===$("#ldlg"))$("#ldlg").close()});
async function busyDo(btn,fn){const t=btn.textContent;btn.disabled=true;btn.textContent="Signing in…";$("#lErr").textContent="";
 try{await fn()}catch(x){$("#lErr").textContent=x.name==="NotAllowedError"?"Face ID was cancelled.":x.message||"Something went wrong."}finally{btn.disabled=false;btn.textContent=t}}
$("#lf").addEventListener("submit",e=>{e.preventDefault();const user=$("#lUser").value.trim();
 busyDo($("#lgo"),async()=>signedIn(await call("/login",{user,key:await stretch(user,$("#lPass").value)},false)))});
$("#lface").onclick=e=>busyDo(e.currentTarget,async()=>{
 const o=await call("/passkey/start",{for:"login"},false),c=await navigator.credentials.get({publicKey:{challenge:unb64(o.challenge),rpId:location.hostname,userVerification:"required",timeout:90000}});
 signedIn(await call("/passkey/login",{id:c.id,clientData:b64(c.response.clientDataJSON),authData:b64(c.response.authenticatorData),sig:b64(c.response.signature)},false))});
// ---------- watch together: one shared list with another account (Madeleine) ----------
let tog=Object.assign({partner:null,incoming:[],outgoing:[],items:[],since:0,owner:"",inbox:[],match:null},rd("anime-tog",{})),togDirty=new Map(),togPickA=null,togShell="",togBusy=false,togTimer=0,togTab=null,togNotes={},togOpenN=new Set(),noteDraft={},pickSrc="lib";
tog.loaded=false;tog.err="";tog.match=null;
const togSave=()=>wr("anime-tog",{partner:tog.partner,incoming:tog.incoming,outgoing:tog.outgoing,items:tog.items,since:tog.since,owner:tog.owner,inbox:tog.inbox});
const TS={plan:"Plan",watching:"Watching",done:"Done"},EMO=["😂","😭","🔥","😮","❤️","😴"];
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?"just now":m<60?m+"m ago":m<1440?Math.round(m/60)+"h ago":Math.round(m/1440)+"d ago"};
const who=()=>esc(tog.partner||"them");
function togApply(items){for(const it of items){const i=tog.items.findIndex(z=>z.id===it.id);
 if(it.del){if(i>=0)tog.items.splice(i,1);continue}
 const x={...it.data,id:it.id,u:it.u};if(i>=0)tog.items[i]=x;else tog.items.push(x)}}
async function togPull(items){let r=await call("/together/sync",{since:tog.since,items:items||[]});togApply(r.items);tog.partner=r.partner||tog.partner;const now=r.now;
 while(r.more){r=await call("/together/sync",{since:r.cursor,items:[]});togApply(r.items)}
 tog.since=Math.max(tog.since||0,now-60000)}
function badge(){const n=(tog.inbox||[]).length,b=$("#mTog");let e=b.querySelector(".nb");if(!n){e&&e.remove();return}if(!e){e=document.createElement("em");e.className="nb";b.appendChild(e)}e.textContent=n}
async function inboxLoad(){if(!API||!session||!tog.partner)return;try{const r=await call("/together/inbox",{});tog.inbox=r.items||[];togSave();badge();if(mode==="tog"&&$("#tinbox"))drawInbox()}catch(e){}}
async function togRefresh(){if(togBusy||!API||!session)return;togBusy=true;
 try{const me=normT(session.user);if(tog.owner!==me){tog={partner:null,incoming:[],outgoing:[],items:[],since:0,owner:me,inbox:[],match:null,loaded:false,err:""};togDirty.clear();togNotes={}}
  const st=await call("/together/status",{});tog.partner=st.partner;tog.incoming=st.incoming||[];tog.outgoing=st.outgoing||[];
  if(!st.partner){tog.items=[];tog.since=0;tog.inbox=[]}else{
   const send=[...togDirty.values()].slice(0,20);await togPull(send.map(x=>({id:x.id,u:x.u,data:x})));send.forEach(x=>{if(togDirty.get(x.id)===x)togDirty.delete(x.id)});
   try{const r=await call("/together/inbox",{});tog.inbox=r.items||[]}catch(_){}}
  tog.loaded=true;tog.err="";togSave();badge()
 }catch(e){tog.err=e.offline?"Can’t connect right now.":(e.status===404?"Watch together needs the newest server file. Paste worker.js into Cloudflare to switch it on.":e.message)}
 finally{togBusy=false;if(mode==="tog")renderTog()}}
async function matchLoad(){if(!tog.partner)return;try{tog.match=await call("/together/match",{})}catch(e){tog.match=null}if(mode==="tog")drawMatch()}
function togOpen(){clearInterval(togTimer);renderTog();togRefresh().then(matchLoad);togTimer=setInterval(()=>{if(mode!=="tog"){clearInterval(togTimer);return}if(!document.hidden)togRefresh()},15000)}
document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(mode==="tog")togRefresh();else inboxLoad()}});
setInterval(()=>{if(mode!=="tog"&&!document.hidden)inboxLoad()},60000);
async function togBoot(){if(!API||!session)return;try{const st=await call("/together/status",{});tog.partner=st.partner;tog.owner=normT(session.user)}catch(e){}inboxLoad()}
async function togPush(x){x.u=Date.now();togDirty.set(x.id,x);togSave();
 try{await togPull([{id:x.id,u:x.u,data:x}]);if(togDirty.get(x.id)===x)togDirty.delete(x.id);togSave()}catch(e){toast(e.offline?"Offline. Will retry in a moment.":e.message)}
 if(mode==="tog")drawTogList()}
async function togRemove(x){const i=tog.items.findIndex(z=>z.id===x.id);if(i>=0)tog.items.splice(i,1);drawTogList();
 try{await togPull([{id:x.id,u:Date.now(),del:1}])}catch(e){toast(e.message)}}
function renderTog(){const v=$("#togview");
 if(!API||!session){togShell="";v.innerHTML='<div class="empty"><b>Watch together</b>Sign in to share a watch list with Madeleine, or anyone with an account.<br><br><button class="btn pri" id="tsign" type="button">Sign in</button></div>';return}
 if(!tog.loaded){togShell="";v.innerHTML='<div class="empty"><b>'+(tog.err?"Couldn’t load":"Loading…")+'</b>'+esc(tog.err||"")+(tog.err?'<br><br><button class="btn" id="tretry" type="button">Try again</button>':"")+'</div>';return}
 const key=[tog.partner,tog.incoming.join(","),tog.outgoing.join(",")].join("|");
 if(key!==togShell){togShell=key;
  if(!tog.partner){v.innerHTML='<section class="panel tpanel"><h2>Watch together</h2><p class="soft">Link up with one other person and you will share a list of shows, send each other recommendations, and trade spoiler-safe notes on episodes.</p>'+
   (tog.incoming.length?'<h3 class="sec">Invites for you</h3>'+tog.incoming.map(n=>'<div class="trow"><b>'+esc(n)+'</b><button class="btn pri" data-tacc="'+esc(n)+'" type="button">Accept</button><button class="btn" data-tleave type="button">Decline</button></div>').join(""):"")+
   (tog.outgoing.length?'<h3 class="sec">Waiting</h3>'+tog.outgoing.map(n=>'<div class="trow"><span>Waiting for <b>'+esc(n)+'</b> to accept</span><button class="btn" data-tleave type="button">Cancel</button></div>').join(""):"")+
   '<h3 class="sec">Invite someone</h3><form id="tinv" class="trow"><input id="tuser" placeholder="Their username" autocomplete="off" autocapitalize="none" required maxlength="30"><button class="btn pri" type="submit">Send invite</button></form><p class="err" id="tmsg" role="status"></p></section>'}
  else{v.innerHTML='<section class="tpanel"><div class="thead"><h2>You and '+who()+'</h2><div class="hbtns"><button class="btn" id="tspin" type="button">Tonight’s pick</button><button class="btn" id="tyr" type="button">Our year</button><button class="btn" data-tleave id="tleave" type="button">Unlink</button></div></div>'+
   '<div id="tinbox"></div><div id="tmatch"></div>'+
   '<div class="tadd panel"><div style="position:relative;flex:1 1 260px"><input id="tTitle" placeholder="Add a show to watch together" autocomplete="off" maxlength="120" aria-label="Add a show"><div class="sug" id="tsug" hidden></div></div><button class="btn pri" id="tadd" type="button">Add</button>'+
   '<select id="tpick" aria-label="Add from my list"></select></div><div id="tnow"></div><div class="seg" id="ttabs" role="group" aria-label="Status"></div><div id="tlist" class="tlist"></div></section>'}}
 if(tog.partner){drawInbox();drawMatch();drawTogList()}}
function showCard(x,btns){return '<div class="rec" style="--h:'+hue(x.title)+'"><div class="rp"><div class="art"><b>'+esc([...x.title][0].toUpperCase())+'</b></div>'+(x.cover?'<img src="'+esc(x.cover)+'" alt="" loading="lazy" onerror="this.remove()">':"")+'</div><div class="rb">'+btns+'</div></div>'}
function drawInbox(){const b=$("#tinbox");if(!b)return;const it=tog.inbox||[];
 b.innerHTML=it.length?'<h3 class="sec">From '+who()+'</h3><div class="rlist">'+it.map(r=>{const x=r.data;return showCard(x,'<h3>'+esc(x.title)+'</h3><small>'+esc([x.kind,x.year,x.total?x.total+" eps":"",(x.genres||[]).slice(0,3).join(", ")].filter(Boolean).join(" · "))+'</small>'+(x.note?'<p>“'+esc(x.note)+'”</p>':"")+
  '<div class="acts"><button class="btn pri" data-iadd="'+esc(r.id)+'" type="button">Add to my plan</button><button class="btn" data-iour="'+esc(r.id)+'" type="button">Add to ours</button><button class="btn" data-idis="'+esc(r.id)+'" type="button">Dismiss</button></div>')}).join("")+'</div>':""}
function drawMatch(){const b=$("#tmatch");if(!b)return;const m=tog.match;if(!m){b.innerHTML="";return}
 const li=(t,a)=>a&&a.length?'<div><small>'+t+'</small><b>'+a.map(esc).join(", ")+'</b></div>':"";
 b.innerHTML='<div class="panel tmatchp"><div class="mring"><b>'+(m.score===null?"–":m.score+"%")+'</b><span>taste match</span></div><div class="mtxt">'+
  (m.score===null?'<p class="soft">Rate at least 3 of the same shows in your own lists to see how alike your taste is.</p>':'<p class="soft">Based on '+m.count+' shows you have both rated in your own lists.</p>')+
  li("You both loved",m.loved)+(m.apart&&m.apart.length?'<div><small>Biggest splits</small><b>'+m.apart.map(x=>esc(x.title)+" (you "+x.mine+", "+who()+" "+x.theirs+")").join(", ")+'</b></div>':"")+li("On both your plan lists",m.plans)+'</div></div>'}
function itemHTML(x,i){const both=x.mine&&x.theirs,d=Math.abs(x.mine-x.theirs),p=who(),tot=x.total||0,pc=n=>tot?Math.min(100,n/tot*100):(n?50:0),open=togOpenN.has(x.id),nd=togNotes[x.id];
 return '<article class="titem" data-tid="'+esc(x.id)+'" style="--h:'+hue(x.title)+';animation-delay:'+Math.min(i,10)*40+'ms"><div class="tp"><div class="art"><b>'+esc([...x.title][0].toUpperCase())+'</b></div>'+(x.cover?'<img src="'+esc(x.cover)+'" alt="" loading="lazy" onerror="this.remove()">':"")+'</div>'+
 '<div class="tb"><h3>'+esc(x.title)+'</h3><small>'+esc([x.year,x.kind,(x.genres||[]).slice(0,2).join(", "),x.mineBy?"added by you":"added by "+(tog.partner||"them")].filter(Boolean).join(" · "))+'</small>'+
 '<div class="segs tseg">'+Object.keys(TS).map(k=>'<button type="button" data-tst="'+k+'" style="--c:'+(k==="done"?ST.completed[1]:k==="watching"?ST.watching[1]:ST.plan[1])+'" aria-pressed="'+(x.status===k)+'">'+TS[k]+'</button>').join("")+'</div>'+
 (x.status!=="plan"?'<div class="tprog"><div><small>You</small><div class="prog"><i style="width:'+pc(x.mySeen)+'%"></i></div><span>Ep '+x.mySeen+(tot?'/'+tot:"")+'</span></div><div><small>'+p+'</small><div class="prog"><i style="width:'+pc(x.theirSeen)+'%"></i></div><span>Ep '+x.theirSeen+(tot?'/'+tot:"")+'</span></div></div>'+
  (x.status==="watching"?'<div class="stepper tstep"><button type="button" data-tep="-1" aria-label="One fewer">−</button><span>You: ep '+x.mySeen+'</span><button type="button" data-tep="1" aria-label="One more">+</button></div>':""):"")+
 '<div class="trates"><div><small>You</small>'+starsHTML(x.mine,true,x.id)+'</div><div><small>'+p+'</small>'+starsHTML(x.theirs,false)+'</div></div>'+
 (both?'<p class="tmatch">'+(d===0?"You rated it the same":d<=.5?"Almost the same":d>=2?"Split decision":"A little apart")+'</p>':"")+
 '<div class="acts"><button class="btn" data-tnotes type="button" aria-expanded="'+open+'">Notes</button><button class="btn" data-tcopy type="button">Copy to my list</button><span style="flex:1"></span><button class="btn danger" data-trm type="button">Remove</button></div>'+
 (open?notesHTML(x,nd):"")+'</div></article>'}
function notesHTML(x,nd){if(!nd)return '<div class="tnotes"><p class="soft">Loading…</p></div>';
 const seen=nd.seen,dr=noteDraft[x.id]||{},ep=dr.ep||seen||1;
 const rows=nd.notes.map(n=>'<div class="tn"><span class="tep">Ep '+n.ep+'</span><div>'+
  (n.theirs?(n.theirs.locked?'<p class="lock">🔒 '+who()+' left a note. Watch episode '+n.ep+' to see it.</p>':'<p><b>'+who()+'</b> '+esc((n.theirs.emoji||"")+" "+(n.theirs.text||""))+'</p>'):"")+
  (n.mine?'<p><b>You</b> '+esc((n.mine.emoji||"")+" "+(n.mine.text||""))+' <button class="lnk" data-ndel="'+n.ep+'" type="button">remove</button></p>':"")+'</div></div>').join("");
 const form=seen>=1?'<div class="nform"><select data-nep aria-label="Episode">'+Array.from({length:seen},(_,i)=>'<option value="'+(i+1)+'"'+((i+1)==ep?" selected":"")+'>Episode '+(i+1)+'</option>').join("")+'</select><div class="nemo">'+EMO.map(e=>'<button type="button" data-nemo="'+e+'" aria-pressed="'+(dr.emo===e)+'">'+e+'</button>').join("")+'</div><input data-ntext maxlength="280" placeholder="A thought on this episode" value="'+esc(dr.text||"")+'"><button class="btn pri" data-nsave type="button">Save note</button></div><p class="soft" style="font-size:12px;margin-top:6px">'+who()+' only sees your note after they have watched that episode too.</p>':'<p class="soft">Mark an episode as watched to leave a note.</p>';
 return '<div class="tnotes">'+(rows||'<p class="soft">No notes yet.</p>')+form+'</div>'}
async function notesLoad(id){try{togNotes[id]=await call("/together/notes",{item:id})}catch(e){togNotes[id]={seen:0,notes:[]};toast(e.message)}drawTogList()}
function drawTogList(){const l=$("#tlist");if(!l)return;
 const cnt=k=>tog.items.filter(x=>x.status===k).length;
 if(!togTab||!TS[togTab])togTab=cnt("watching")?"watching":"plan";
 $("#ttabs").innerHTML=Object.keys(TS).map(k=>'<button type="button" data-ttab="'+k+'" aria-pressed="'+(togTab===k)+'">'+TS[k]+' '+cnt(k)+'</button>').join("");
 const have=new Set(tog.items.map(x=>normT(x.title))),opts=list.filter(x=>!have.has(normT(x.title))).sort((a,b)=>a.title.localeCompare(b.title));
 const pk=$("#tpick");if(pk){const keep=pk.value;pk.innerHTML='<option value="">Add from my list…</option>'+opts.map(x=>'<option value="'+x.id+'">'+esc(x.title)+'</option>').join("");pk.value=keep}
 // now watching strip
 const nw=tog.items.filter(x=>x.status==="watching").sort((a,b)=>(b.u||0)-(a.u||0)).slice(0,8);
 $("#tnow").innerHTML=nw.length?'<h3 class="sec">Now watching</h3><div class="strip">'+nw.map(x=>{const tot=x.total||0,pc=n=>tot?Math.min(100,n/tot*100):(n?50:0);
  return '<div class="frame tframe" data-tid="'+esc(x.id)+'" style="--h:'+hue(x.title)+'"><div class="mini"><div class="art" style="position:absolute"><b style="font-size:28px">'+esc([...x.title][0].toUpperCase())+'</b></div>'+(x.cover?'<img src="'+esc(x.cover)+'" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" onerror="this.remove()">':"")+'</div><div class="info"><h3>'+esc(x.title)+'</h3>'+
  '<div class="tdual"><span>You · ep '+x.mySeen+'</span><div class="prog"><i style="width:'+pc(x.mySeen)+'%"></i></div><span>'+who()+' · ep '+x.theirSeen+'</span><div class="prog"><i style="width:'+pc(x.theirSeen)+'%"></i></div></div><small>'+(x.lastByMe?"You":who())+' · '+ago(x.u)+'</small></div>'+
  '<div class="ring"><button data-tnow="'+esc(x.id)+'" aria-label="Add one episode to '+esc(x.title)+'" style="inset:4px;font-size:13px">+1</button></div></div>'}).join("")+'</div>':"";
 const v=tog.items.filter(x=>x.status===togTab).sort((a,b)=>(b.u||0)-(a.u||0));
 const keep=[...l.querySelectorAll("[data-ntext]")].map(i=>i);
 l.innerHTML=v.length?v.map(itemHTML).join(""):'<div class="empty"><b>Nothing here yet</b>'+(togTab==="plan"?"Add a show above and pick it together.":"Move a show to this tab as you go.")+'</div>';
 v.forEach(x=>{if(togOpenN.has(x.id)&&!togNotes[x.id]&&!togNotes[x.id+"~l"]){togNotes[x.id+"~l"]=1;notesLoad(x.id).then(()=>delete togNotes[x.id+"~l"])}})}
const togFind=id=>tog.items.find(z=>z.id===id);
function togStep(x,d){let v=Math.max(0,(x.mySeen||0)+d);if(x.total&&v>=x.total){v=x.total;if(x.status!=="done"){x.status="done";confetti(60);togTab="done"}}
 else if(x.status==="plan"&&v>0){x.status="watching";togTab="watching"}
 x.mySeen=v;x.seen=Math.max(x.seen||0,v);buzz();drawTogList();togPush(x)}
async function inboxAct(id,action){const r=tog.inbox.find(z=>z.id===id);tog.inbox=tog.inbox.filter(z=>z.id!==id);badge();drawInbox();try{await call("/together/inbox/act",{id,action})}catch(e){}return r}
$("#togview").addEventListener("click",async e=>{
 if(e.target.closest("#tsign")){$("#lErr").textContent="";$("#lface").hidden=!hasFace();$("#ldlg").showModal();return}
 if(e.target.closest("#tretry")){tog.err="";renderTog();togRefresh();return}
 if(e.target.closest("#tspin")){spin("tog");return}
 if(e.target.closest("#tyr")){openTogYear();return}
 const acc=e.target.closest("[data-tacc]");if(acc){try{await call("/together/accept",{user:acc.dataset.tacc});toast("Linked! Add something to watch.")}catch(x){toast(x.message)}togRefresh();return}
 const lv=e.target.closest("[data-tleave]");if(lv){if(lv.id==="tleave"&&!lv.dataset.sure){lv.dataset.sure=1;lv.textContent="Really unlink?";setTimeout(()=>{if(lv.isConnected){lv.dataset.sure="";lv.textContent="Unlink"}},4000);return}
  try{await call("/together/leave",{});tog.items=[];tog.partner=null;tog.since=0;tog.inbox=[];tog.match=null;badge()}catch(x){toast(x.message)}togRefresh();return}
 const ia=e.target.closest("[data-iadd]"),io=e.target.closest("[data-iour]"),idd=e.target.closest("[data-idis]");
 if(ia||io||idd){const id=(ia||io||idd).dataset.iadd||(io&&io.dataset.iour)||(idd&&idd.dataset.idis);const r=await inboxAct(id,idd?"dismissed":"added");if(!r||idd)return;const x=r.data;
  if(ia){if(list.some(z=>normT(z.title)===normT(x.title)))toast("Already in your list");else{list.push({id:Date.now(),title:x.title,status:"plan",year:x.year||"",seen:0,total:x.total||0,seasons:1,genres:x.genres||[],rating:0,notes:"",fav:false,added:Date.now(),cover:x.cover||"",kind:x.kind||"",watch:[],lists:[],started:"",finished:"",rewatch:0});save();toast("Added to your plan")}}
  else togAdd({title:x.title,year:x.year,total:x.total,kind:x.kind,genres:x.genres||[],cover:x.cover||"",status:"plan",mySeen:0,theirSeen:0,seen:0});return}
 const tb=e.target.closest("[data-ttab]");if(tb){togTab=tb.dataset.ttab;drawTogList();return}
 if(e.target.closest("#tadd")){togAddTyped();return}
 const nowb=e.target.closest("[data-tnow]");if(nowb){const x=togFind(nowb.dataset.tnow);if(x)togStep(x,1);return}
 const card=e.target.closest("[data-tid]");if(!card)return;const x=togFind(card.dataset.tid);if(!x)return;
 const st=e.target.closest("[data-tst]");if(st){const s=st.dataset.tst;if(x.status!==s){x.status=s;if(s==="done"){if(x.total)x.mySeen=x.total;confetti(60);buzz(15)}if(s==="plan")x.mySeen=0;x.seen=Math.max(x.mySeen||0,x.theirSeen||0);togTab=s;drawTogList();togPush(x)}return}
 const ep=e.target.closest("[data-tep]");if(ep){togStep(x,+ep.dataset.tep);return}
 const stars=e.target.closest(".stars[data-id]");if(stars){const r=rateFromEvent(e);if(r!==null){x.mine=x.mine===r?0:r;drawTogList();togPush(x)}return}
 if(e.target.closest("[data-tnotes]")){if(togOpenN.has(x.id))togOpenN.delete(x.id);else{togOpenN.add(x.id);delete togNotes[x.id]}drawTogList();return}
 const em=e.target.closest("[data-nemo]");if(em){const d=noteDraft[x.id]=noteDraft[x.id]||{};d.emo=d.emo===em.dataset.nemo?"":em.dataset.nemo;drawTogList();return}
 if(e.target.closest("[data-nsave]")){const d=noteDraft[x.id]||{},ep2=+(card.querySelector("[data-nep]").value),text=(card.querySelector("[data-ntext]").value||"").trim();
  if(!text&&!d.emo){toast("Add an emoji or a few words first");return}
  try{await call("/together/note",{item:x.id,ep:ep2,text,emoji:d.emo||""});delete noteDraft[x.id];await notesLoad(x.id);toast("Note saved")}catch(err){toast(err.message)}return}
 const nd=e.target.closest("[data-ndel]");if(nd){try{await call("/together/note",{item:x.id,ep:+nd.dataset.ndel,text:"",emoji:""});await notesLoad(x.id)}catch(err){toast(err.message)}return}
 if(e.target.closest("[data-tcopy]")){if(list.some(z=>normT(z.title)===normT(x.title))){toast("That’s already in your list");return}
  list.push({id:Date.now(),title:x.title,status:x.status==="done"?"completed":x.status,year:x.year||"",seen:x.mySeen||0,total:x.total||0,seasons:1,genres:x.genres||[],rating:x.mine||0,notes:"",fav:false,added:Date.now(),cover:x.cover||"",kind:x.kind||"",watch:[],lists:["Watch together"],started:x.status!=="plan"?today():"",finished:x.status==="done"?today():"",rewatch:0});
  save();drawTogList();toast("Copied to your list");return}
 if(e.target.closest("[data-trm]")){const b=e.target.closest("[data-trm]");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Really remove?";setTimeout(()=>{if(b.isConnected){b.dataset.sure="";b.textContent="Remove"}},4000);return}togRemove(x)}});
$("#togview").addEventListener("input",e=>{const c=e.target.closest("[data-tid]");if(!c)return;const id=c.dataset.tid;
 if(e.target.matches("[data-ntext]")){(noteDraft[id]=noteDraft[id]||{}).text=e.target.value}
 if(e.target.matches("[data-nep]")){(noteDraft[id]=noteDraft[id]||{}).ep=+e.target.value}});
$("#togview").addEventListener("submit",async e=>{if(e.target.id!=="tinv")return;e.preventDefault();const m=$("#tmsg");m.textContent="";
 try{const r=await call("/together/invite",{user:$("#tuser").value.trim()});if(r.linked)toast("Linked!");togShell="";togRefresh()}catch(x){m.style.color="";m.textContent=x.message}});
$("#togview").addEventListener("change",async e=>{if(e.target.id!=="tpick"||!e.target.value)return;const x=byId(e.target.value);e.target.value="";if(!x)return;
 togAdd({title:x.title,year:x.year,total:x.total,kind:x.kind,genres:x.genres,cover:/^https:\/\//.test(x.cover||"")?x.cover:"",status:"plan",mySeen:0,theirSeen:0,seen:0})});
function togAdd(d){if(tog.items.some(z=>normT(z.title)===normT(d.title))){toast("That’s already on your shared list");return}
 const x={id:"t"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),mine:0,theirs:0,mineBy:true,notes:"",seen:0,mySeen:0,theirSeen:0,...d};tog.items.push(x);togTab="plan";drawTogList();togPush(x);toast("Added "+x.title);return x}
async function togAddTyped(){const t=$("#tTitle").value.trim();if(!t)return;const a=togPickA&&normT(togPickA.title)===normT(t)?togPickA:null;togPickA=null;$("#tTitle").value="";$("#tsug").hidden=true;
 const x=togAdd(a?{title:a.title,year:a.year,total:a.eps||0,kind:a.kind,genres:a.genres||[],cover:/^https:\/\/.{1,480}$/.test(a.poster||"")?a.poster:"",status:"plan"}:{title:t,status:"plan",year:"",total:0,kind:"",genres:[],cover:""});
 if(x&&a&&a.id)try{const c=await aniChain(a.id);x.total=c.eps||x.total;drawTogList();togPush(x)}catch(_){}}
let tsT,tsSeq=0,tsFound=[];
$("#togview").addEventListener("input",e=>{if(e.target.id!=="tTitle")return;clearTimeout(tsT);const q=e.target.value.trim(),sg=$("#tsug");
 if(q.length<3){tsSeq++;sg.hidden=true;return}
 tsT=setTimeout(async()=>{const my=++tsSeq;let res=null;try{res=await searchAniList(q)}catch(_){try{res=await searchJikan(q)}catch(__){}}
  if(my!==tsSeq)return;tsFound=res||[];if(!tsFound.length){sg.hidden=true;return}
  sg.innerHTML=tsFound.map((a,i)=>'<button type="button" data-ts="'+i+'">'+(a.poster?'<img src="'+esc(a.poster)+'" alt="">':"")+'<span>'+esc(a.title)+'<small>'+esc([a.type,a.year,a.eps?a.eps+" eps":""].filter(Boolean).join(" • "))+'</small></span></button>').join("");sg.hidden=false},400)});
$("#togview").addEventListener("mousedown",e=>{const b=e.target.closest("[data-ts]");if(!b)return;e.preventDefault();togPickA=tsFound[+b.dataset.ts];$("#tTitle").value=togPickA.title;$("#tsug").hidden=true;tsSeq++});
$("#togview").addEventListener("keydown",e=>{if(e.target.id==="tTitle"&&e.key==="Enter"){e.preventDefault();togAddTyped()}
 if(e.target.matches&&e.target.matches("[data-ntext]")&&e.key==="Enter"){e.preventDefault();e.target.closest(".nform").querySelector("[data-nsave]").click()}});
$("#togview").addEventListener("focusout",e=>{if(e.target.id==="tTitle")setTimeout(()=>{const s=$("#tsug");if(s)s.hidden=true},150)});

// send a show to your partner from the edit dialog
const sdlg=$("#sdlg");
$("#tsend").onclick=()=>{if(!editing)return;$("#sTitle").textContent=editing.title;$("#sTo").textContent=tog.partner||"them";$("#sNote").value="";$("#sErr").textContent="";sdlg.showModal();$("#sNote").focus()};
$("#scancel").onclick=()=>sdlg.close();sdlg.addEventListener("click",e=>{if(e.target===sdlg)sdlg.close()});
$("#sgo").onclick=async()=>{const x=editing;if(!x)return;$("#sgo").disabled=true;
 try{await call("/together/send",{show:{title:x.title,year:x.year,kind:x.kind,total:x.total,genres:x.genres,cover:/^https:\/\//.test(x.cover||"")?x.cover:""},note:$("#sNote").value.trim()});sdlg.close();toast("Sent to "+tog.partner)}
 catch(e){$("#sErr").textContent=e.status===404?"Needs the newest server file. Paste worker.js into Cloudflare.":e.message}finally{$("#sgo").disabled=false}};
// our year
function togRecap(y){y=String(y);const fin=tog.items.filter(x=>x.status==="done"&&x.doneAt&&new Date(x.doneAt).getFullYear()==y),eps=fin.reduce((a,x)=>a+(x.total||x.seen||0),0),rt=fin.filter(x=>x.mine&&x.theirs);
 const avg=k=>{const a=fin.filter(x=>x[k]>0);return a.length?(a.reduce((t,x)=>t+x[k],0)/a.length).toFixed(1):""};
 const top=[...rt].sort((a,b)=>(b.mine+b.theirs)-(a.mine+a.theirs))[0],same=[...rt].sort((a,b)=>Math.abs(a.mine-a.theirs)-Math.abs(b.mine-b.theirs))[0],split=[...rt].sort((a,b)=>Math.abs(b.mine-b.theirs)-Math.abs(a.mine-a.theirs))[0];
 return{y,fin,eps,hours:Math.round(eps*24/60),avgMine:avg("mine"),avgTheirs:avg("theirs"),top,same,split:split&&Math.abs(split.mine-split.theirs)>=1?split:null,score:tog.match?tog.match.score:null,notes:tog.match?tog.match.notes:0}}
function togYears(){const s=new Set([String(new Date().getFullYear())]);tog.items.forEach(x=>{if(x.doneAt)s.add(String(new Date(x.doneAt).getFullYear()))});return[...s].sort().reverse()}
function drawTogYear(){const r=togRecap($("#tySel").value),b=$("#tyBody"),p=who();$("#tyT").textContent="You and "+(tog.partner||"them")+" in "+r.y;
 if(!r.fin.length){b.innerHTML='<p class="soft">No shows finished together in '+r.y+' yet. Mark a shared show as Done and it will appear here.</p>';$("#tyimg").disabled=true;return}
 $("#tyimg").disabled=false;
 const big=[[r.fin.length,"shows finished"],[r.eps,"episodes"],[r.hours,"hours"],[r.score===null?"–":r.score+"%","taste match"]];
 const ln=(t,x,extra)=>x?'<div><small>'+t+'</small><b>'+esc(x.title)+'</b><small>'+extra+'</small></div>':"";
 b.innerHTML='<div class="ygrid">'+big.map((x,i)=>'<div class="ybig" style="animation-delay:'+i*90+'ms"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join("")+'</div><div class="ylines">'+
  (r.avgMine?'<div><small>Your average</small><b>'+r.avgMine+' ★</b></div>':"")+(r.avgTheirs?'<div><small>'+p+'’s average</small><b>'+r.avgTheirs+' ★</b></div>':"")+(r.notes?'<div><small>Notes traded</small><b>'+r.notes+'</b></div>':"")+'</div>'+
  '<div class="ylines hl">'+ln("Your favorite together",r.top,r.top?"you "+r.top.mine+" · "+p+" "+r.top.theirs:"")+ln("Most alike",r.same,r.same?"you "+r.same.mine+" · "+p+" "+r.same.theirs:"")+ln("Biggest split",r.split,r.split?"you "+r.split.mine+" · "+p+" "+r.split.theirs:"")+'</div>'+
  '<h3 class="sec">Finished together</h3><ol class="ytop">'+r.fin.slice(0,8).map((x,i)=>'<li style="animation-delay:'+(200+i*60)+'ms"><span class="rk">'+(i+1)+'</span><span class="yp" style="--h:'+hue(x.title)+'"><span class="art"><b>'+esc([...x.title][0].toUpperCase())+'</b></span>'+(x.cover?'<img src="'+esc(x.cover)+'" alt="" onerror="this.remove()">':"")+'</span><span class="yt">'+esc(x.title)+'</span><span></span></li>').join("")+'</ol>'}
function openTogYear(){const ys=togYears();$("#tySel").innerHTML=ys.map(y=>'<option>'+y+'</option>').join("");$("#tySel").value=ys.find(y=>togRecap(y).fin.length)||ys[0];drawTogYear();$("#tydlg").showModal()}
$("#tySel").onchange=drawTogYear;$("#tyclose").onclick=()=>$("#tydlg").close();$("#tydlg").addEventListener("click",e=>{if(e.target===$("#tydlg"))$("#tydlg").close()});
$("#tyimg").onclick=()=>{const r=togRecap($("#tySel").value),W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d"),cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue(n).trim(),F='-apple-system,"SF Pro Display","Inter","Segoe UI",system-ui,sans-serif';
 g.fillStyle=v("--bg")||"#07090f";g.fillRect(0,0,W,H);
 const orb=(x,y,rad,col)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,col);gr.addColorStop(1,"transparent");g.fillStyle=gr;g.globalAlpha=.6;g.fillRect(0,0,W,H);g.globalAlpha=1};
 orb(150,120,800,v("--a")||"#4c9bff");orb(980,1250,850,v("--a3")||"#8a7dff");orb(900,200,500,v("--a2")||"#34d4f0");
 const rr=(x,y,w,h,rad)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,rad):g.rect(x,y,w,h);g.fillStyle="rgba(255,255,255,.09)";g.fill();g.strokeStyle="rgba(255,255,255,.22)";g.lineWidth=2;g.stroke()};
 g.fillStyle="#fff";g.font="800 60px "+F;g.fillText("Us in "+r.y+", in anime",70,140);g.fillStyle="rgba(255,255,255,.7)";g.font="600 34px "+F;g.fillText("You and "+(tog.partner||"them"),70,190);
 [[r.fin.length,"shows finished"],[r.eps,"episodes"],[r.hours,"hours"],[r.score===null?"–":r.score+"%","taste match"]].forEach((b,i)=>{const x=70+(i%2)*480,y=240+Math.floor(i/2)*200;rr(x,y,450,170,36);g.fillStyle="#fff";g.font="800 88px "+F;g.fillText(String(b[0]),x+36,y+100);g.fillStyle="rgba(255,255,255,.7)";g.font="600 30px "+F;g.fillText(b[1],x+38,y+144)});
 let y=690;const line=(a,b)=>{if(!b)return;g.fillStyle="rgba(255,255,255,.65)";g.font="600 28px "+F;g.fillText(a,70,y);g.fillStyle="#fff";g.font="700 34px "+F;let t=b;while(g.measureText(t).width>560&&t.length>4)t=t.slice(0,-2);if(t!==b)t+="…";g.fillText(t,400,y);y+=52};
 line("Favorite together",r.top&&r.top.title);line("Most alike",r.same&&r.same.title);line("Biggest split",r.split&&r.split.title);
 y+=20;g.fillStyle="rgba(255,255,255,.65)";g.font="700 28px "+F;g.fillText("FINISHED TOGETHER",70,y);y+=26;
 r.fin.slice(0,5).forEach((x,i)=>{rr(70,y,940,80,26);g.fillStyle=v("--a2")||"#34d4f0";g.font="800 40px "+F;g.fillText(String(i+1),104,y+56);g.fillStyle="#fff";g.font="700 34px "+F;let t=x.title;while(g.measureText(t).width>780&&t.length>4)t=t.slice(0,-2);if(t!==x.title)t+="…";g.fillText(t,170,y+54);y+=94});
 c.toBlob(b=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="us-"+r.y+".png";a.click();toast("Image saved")})};

// ---------- what to watch next (Claude) ----------
const rdlg=$("#rdlg");
function recCards(){$("#rout").innerHTML=recs.map((r,i)=>{const a=r.a||{};return '<div class="rec" data-i="'+i+'" style="--h:'+hue(r.title)+';animation-delay:'+i*70+'ms"><div class="rp"><div class="art"><b>'+esc([...r.title][0].toUpperCase())+'</b></div>'+(a.poster?'<img src="'+esc(a.poster)+'" alt="" loading="lazy" onerror="this.remove()">':'')+'</div>'+
 '<div class="rb"><h3>'+esc(r.title)+'</h3><small>'+esc([a.kind,a.year,a.eps?a.eps+" eps":"",(a.genres||[]).slice(0,3).join(", ")].filter(Boolean).join(" · "))+'</small><p>'+esc(r.why)+'</p><div class="acts"><button class="btn pri" data-radd="'+i+'" type="button">Add to plan</button><button class="btn" data-rno="'+i+'" type="button">Not for me</button></div></div></div>'}).join("")}
async function recGo(){const st=$("#rstat");
 if(!session){st.innerHTML='Sign in to get recommendations. <button class="btn" id="rsign" type="button">Sign in</button>';return}
 const loved=[...list].filter(x=>x.rating>=4||(x.fav&&x.rating>=3)).sort((a,b)=>b.rating-a.rating).slice(0,40).map(x=>({title:x.title,rating:x.rating,genres:x.genres})),
  disliked=list.filter(x=>(x.rating>0&&x.rating<=2)||x.status==="dropped").slice(0,25).map(x=>({title:x.title})),mood=$("#rmood").value.trim();
 if(!loved.length&&!mood){st.textContent="Rate a few shows 4 stars or higher first, or tell me what you’re in the mood for.";return}
 st.textContent="Thinking about your taste…";$("#rgo").disabled=true;$("#rout").innerHTML="";recs=[];
 try{
  const r=await call("/anime/recommend",{loved,disliked,have:[...list.map(x=>x.title),...recSeen],mood,count:6});
  if(r.v!==1)throw new Error("The server is still running an older version. Paste the newest worker.js into Cloudflare to turn this on.");
  st.textContent=r.read||"";
  const have=new Set(list.map(x=>normT(x.title)));
  recs=await Promise.all(r.shows.map(async x=>{let a=null;try{a=(await searchAniList(x.title))[0]||null}catch(e){}return{title:a?a.title:x.title,why:x.why,a}}));
  recs=recs.filter(x=>!have.has(normT(x.title))).slice(0,7);
  if(!recs.length)st.textContent="Nothing new this time. Try describing a mood.";recCards();
 }catch(e){st.textContent=e.status===404||/Not found/.test(e.message)?"Recommendations need the newest server file. Paste worker.js into Cloudflare to switch them on.":e.message}
 finally{$("#rgo").disabled=false}}
$("#recb").onclick=()=>{rdlg.showModal();if(!recs.length&&!$("#rstat").textContent)$("#rstat").textContent="Ask for a few ideas, or add a mood like “short and cozy”."};
$("#rgo").onclick=recGo;$("#rclose").onclick=()=>rdlg.close();
$("#rmood").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();recGo()}});
rdlg.addEventListener("click",async e=>{
 if(e.target===rdlg){rdlg.close();return}
 if(e.target.id==="rsign"){rdlg.close();$("#lErr").textContent="";$("#lface").hidden=!hasFace();$("#ldlg").showModal();return}
 const ad=e.target.closest("[data-radd]"),no=e.target.closest("[data-rno]"),b=ad||no;if(!b)return;
 const i=+(ad?ad.dataset.radd:no.dataset.rno),r=recs[i];if(!r)return;recSeen.add(r.title);recs[i]=null;
 const card=b.closest(".rec");card.style.transition="all .35s";card.style.opacity=0;card.style.transform="scale(.94)";setTimeout(()=>card.remove(),300);
 if(no)return;
 const a=r.a||{},x={id:Date.now()+i,title:r.title,status:"plan",year:a.year||"",seen:0,total:a.eps||0,seasons:1,genres:a.genres||[],rating:0,notes:"",fav:false,added:Date.now(),cover:"",started:"",finished:"",rewatch:0,kind:a.kind||"",watch:a.watch||[],lists:[]};
 list.push(x);render();toast("Added "+r.title+" to your plan");
 if(a.id)try{const c=await aniChain(a.id);x.seasons=c.seasons;x.total=c.eps;render(1);save()}catch(_){}});

// ---------- year in review ----------
const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
function recap(y){y=String(y);const fin=list.filter(x=>(x.finished||"").startsWith(y)),dm={};
 list.forEach(x=>Object.entries(x.wd||{}).forEach(([d,n])=>{if(d.startsWith(y))dm[d]=(dm[d]||0)+n}));
 let eps=Object.values(dm).reduce((a,b)=>a+b,0);if(!eps)eps=fin.reduce((a,x)=>a+(x.seen||0),0);
 const gc={};fin.forEach(x=>x.genres.forEach(g=>gc[g]=(gc[g]||0)+1));const tg=Object.entries(gc).sort((a,b)=>b[1]-a[1])[0];
 const mc=Array(12).fill(0);if(Object.keys(dm).length)Object.entries(dm).forEach(([d,n])=>mc[+d.slice(5,7)-1]+=n);else fin.forEach(x=>{const m=+x.finished.slice(5,7)-1;if(m>=0)mc[m]++});
 const bm=Math.max(...mc),rated=fin.filter(x=>x.rating>0);
 return{y,fin,eps,hours:Math.round(eps*24/60),genre:tg?tg[0]:"",month:bm>0?MONTHS[mc.indexOf(bm)]:"",avg:rated.length?(rated.reduce((a,x)=>a+x.rating,0)/rated.length).toFixed(1):"",
  top:[...fin].sort((a,b)=>b.rating-a.rating||a.title.localeCompare(b.title)).slice(0,5),streak:streakInfo(dm).best,added:list.filter(x=>x.added&&new Date(x.added).getFullYear()==y).length}}
function yearsWithData(){const s=new Set([String(new Date().getFullYear())]);list.forEach(x=>{if(x.finished)s.add(x.finished.slice(0,4));Object.keys(x.wd||{}).forEach(d=>s.add(d.slice(0,4)))});return[...s].sort().reverse()}
function drawYear(){const y=$("#ySel").value,r=recap(y),b=$("#yBody");$("#yT").textContent="Your "+y+" in anime";
 if(!r.fin.length&&!r.eps){b.innerHTML='<p class="soft">Nothing logged for '+y+' yet. Finish a show or tap +1 on an episode and it will show up here.</p>';$("#yimg").disabled=true;return}
 $("#yimg").disabled=false;
 const big=[[r.fin.length,"shows finished"],[r.eps,"episodes"],[r.hours,"hours"],[r.streak,"day best streak"]];
 b.innerHTML='<div class="ygrid">'+big.map((x,i)=>'<div class="ybig" style="animation-delay:'+i*90+'ms"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>').join("")+'</div>'+
  '<div class="ylines">'+(r.genre?'<div><small>Top genre</small><b>'+esc(r.genre)+'</b></div>':"")+(r.month?'<div><small>Busiest month</small><b>'+r.month+'</b></div>':"")+(r.avg?'<div><small>Average rating</small><b>'+r.avg+' ★</b></div>':"")+(r.added?'<div><small>New in your list</small><b>'+r.added+'</b></div>':"")+'</div>'+
  (r.top.length?'<h3 class="sec">'+(r.top.length>1?'Your top '+r.top.length:'Your top show')+'</h3><ol class="ytop">'+r.top.map((x,i)=>'<li style="animation-delay:'+(300+i*80)+'ms"><span class="rk">'+(i+1)+'</span><span class="yp" style="--h:'+hue(x.title)+'"><span class="art"><b>'+esc([...x.title][0].toUpperCase())+'</b></span>'+(x.cover?'<img src="'+esc(x.cover)+'" alt="" onerror="this.remove()">':'')+'</span><span class="yt">'+esc(x.title)+'</span>'+starsHTML(x.rating,false)+'</li>').join("")+'</ol>':"")}
function openYear(){const ys=yearsWithData(),cur=String(new Date().getFullYear());$("#ySel").innerHTML=ys.map(y=>'<option>'+y+'</option>').join("");
 const withData=ys.find(y=>recap(y).fin.length||recap(y).eps);$("#ySel").value=ys.includes(cur)&&(recap(cur).fin.length||recap(cur).eps)?cur:(withData||cur);drawYear();$("#ydlg").showModal()}
$("#ySel").onchange=drawYear;$("#yclose").onclick=()=>$("#ydlg").close();$("#ydlg").addEventListener("click",e=>{if(e.target===$("#ydlg"))$("#ydlg").close()});
$("#yimg").onclick=()=>{const r=recap($("#ySel").value),W=1080,H=1350,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d"),cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue(n).trim(),F='-apple-system,"SF Pro Display","Inter","Segoe UI",system-ui,sans-serif';
 g.fillStyle=v("--bg")||"#07090f";g.fillRect(0,0,W,H);
 const orb=(x,y,rad,col)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,col);gr.addColorStop(1,"transparent");g.fillStyle=gr;g.globalAlpha=.6;g.fillRect(0,0,W,H);g.globalAlpha=1};
 orb(150,120,800,v("--a")||"#4c9bff");orb(980,1250,850,v("--a3")||"#8a7dff");orb(900,200,500,v("--a2")||"#34d4f0");
 const rr=(x,y,w,h,rad)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,rad):g.rect(x,y,w,h);g.fillStyle="rgba(255,255,255,.09)";g.fill();g.strokeStyle="rgba(255,255,255,.22)";g.lineWidth=2;g.stroke()};
 g.fillStyle="#fff";g.font="800 76px "+F;g.fillText("My "+r.y+" in anime",70,150);
 const big=[[r.fin.length,"shows finished"],[r.eps,"episodes watched"],[r.hours,"hours"],[r.streak,"day best streak"]];
 big.forEach((b,i)=>{const x=70+(i%2)*480,y=210+Math.floor(i/2)*200;rr(x,y,450,170,36);g.fillStyle="#fff";g.font="800 88px "+F;g.fillText(String(b[0]),x+36,y+100);g.fillStyle="rgba(255,255,255,.7)";g.font="600 30px "+F;g.fillText(b[1],x+38,y+144)});
 let y=660;const line=(a,b)=>{if(!b)return;g.fillStyle="rgba(255,255,255,.65)";g.font="600 28px "+F;g.fillText(a,70,y);g.fillStyle="#fff";g.font="700 34px "+F;g.fillText(b,330,y);y+=52};
 line("Top genre",r.genre);line("Busiest month",r.month);line("Average rating",r.avg?r.avg+" stars":"");
 y+=24;if(r.top.length){g.fillStyle="rgba(255,255,255,.65)";g.font="700 28px "+F;g.fillText((r.top.length>1?"MY TOP "+r.top.length:"MY TOP SHOW"),70,y);y+=30;
  r.top.forEach((x,i)=>{rr(70,y,940,92,28);g.fillStyle=v("--a2")||"#34d4f0";g.font="800 44px "+F;g.fillText(String(i+1),104,y+63);g.fillStyle="#fff";g.font="700 36px "+F;let t=x.title;while(g.measureText(t).width>680&&t.length>4)t=t.slice(0,-2);if(t!==x.title)t+="…";g.fillText(t,170,y+60);g.fillStyle="#ffc53d";g.font="700 32px "+F;if(x.rating)g.fillText(x.rating+" ★",880,y+58);y+=108})}
 c.toBlob(b=>{const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="anime-"+r.y+".png";a.click();toast("Image saved")})};

// confetti, in the theme colors
const cv=$("#fx"),cx=cv.getContext("2d");let parts=[],raf;
function confetti(n=120){if(reduce())return;cv.width=innerWidth;cv.height=innerHeight;
 const cs=getComputedStyle(document.documentElement),cols=[cs.getPropertyValue("--a"),cs.getPropertyValue("--a2"),"#f5b928","#ff4d6d","#e6edf3"].map(s=>s.trim()||"#3b82f6");
 for(let i=0;i<n;i++)parts.push({x:innerWidth/2,y:innerHeight*.6,vx:(Math.random()-.5)*16,vy:-Math.random()*16-4,s:Math.random()*8+4,c:cols[i%5],r:Math.random()*6,l:100});
 cancelAnimationFrame(raf);(function f(){cx.clearRect(0,0,cv.width,cv.height);parts=parts.filter(p=>p.l>0);
  parts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.45;p.r+=.2;p.l--;cx.save();cx.translate(p.x,p.y);cx.rotate(p.r);cx.globalAlpha=Math.min(1,p.l/30);cx.fillStyle=p.c;cx.fillRect(-p.s/2,-p.s/2,p.s,p.s*.6);cx.restore()});
  if(parts.length)raf=requestAnimationFrame(f);else cx.clearRect(0,0,cv.width,cv.height)})()}
applyLook();load();adoptSonny();render();drawAcct();if(session){sync();togBoot()}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(moveInd);

if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
