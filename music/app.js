const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rd=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch(e){return d}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const API=(window.SONNY_API||"").replace(/\/+$/,"");
let session=rd("music.session",null),
 draft=rd("music-draft",{id:String(Date.now()),name:"",songs:[]}),   // the playlist being built
 saved=rd("music-saved",[]),                                          // finished playlists
 skips=rd("music-skips",[]),                                          // songs you rejected, so Claude avoids them
 sugs=[],busy=false,tmr;
const key=s=>(s.title+"|"+s.artist).toLowerCase();
const mins=ms=>Math.round(ms/60000);
const art=u=>/^https:\/\//.test(u||"")?u:"";
function persist(){wr("music-draft",draft);wr("music-saved",saved);wr("music-skips",skips.slice(-80))}
function toast(msg,act){$("#tmsg").textContent=msg;const t=$("#toast");t.classList.add("show");$("#tact").hidden=!act;$("#tact").onclick=()=>{act();t.classList.remove("show")};clearTimeout(tmr);tmr=setTimeout(()=>t.classList.remove("show"),4000)}

// ---- preview player: one song at a time ----
const audio=new Audio();audio.preload="none";let nowId=null;
function setPlaying(id){nowId=id;document.querySelectorAll("[data-art]").forEach(e=>{e.classList.toggle("on",e.dataset.art===id);if(e.dataset.art!==id)e.style.setProperty("--p",0)});
 document.querySelectorAll(".play").forEach(b=>b.setAttribute("aria-label",(b.closest("[data-art]").dataset.art===id?"Pause ":"Play preview of ")+b.dataset.name))}
function toggle(song){if(nowId===song.id&&!audio.paused){audio.pause();setPlaying(null);return}
 audio.src=song.preview;audio.play().then(()=>setPlaying(song.id)).catch(()=>toast("That preview couldn’t play"))}
audio.addEventListener("timeupdate",()=>{const p=audio.duration?audio.currentTime/audio.duration*100:0;document.querySelectorAll('[data-art="'+nowId+'"]').forEach(e=>e.style.setProperty("--p",p))});
audio.addEventListener("ended",()=>setPlaying(null));

// ---- drawing ----
function songRow(s,kind,i){
 const q=encodeURIComponent(s.title+" "+s.artist);
 return '<div class="song" style="animation-delay:'+Math.min(i,10)*40+'ms" data-id="'+esc(s.id)+'" data-kind="'+kind+'">'+
  '<div class="art '+(nowId===s.id?"on":"")+'" data-art="'+esc(s.id)+'" style="background-image:url(\''+esc(art(s.art))+'\')"><span class="ring"></span>'+
  ''+(s.preview?'<button class="play" data-act="play" data-name="'+esc(s.title)+'" aria-label="Play preview of '+esc(s.title)+'"><span class="i">▶</span><span class="eq"><i></i><i></i><i></i></span></button>':'<span class="np" aria-hidden="true">♪</span>')+'</div>'+
  '<div class="meta"><div class="t">'+esc(s.title)+(s.preview?"":'<span class="nop">no preview</span>')+'</div><div class="ar">'+esc(s.artist)+(s.ms?" • "+Math.floor(s.ms/60000)+":"+String(Math.round(s.ms/1000)%60).padStart(2,"0"):"")+'</div>'+
  (kind==="sug"&&s.why?'<div class="why">'+esc(s.why)+'</div>':'')+
  '<div class="links">'+(s.url?'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">Apple Music</a>':'')+'<a href="https://open.spotify.com/search/'+q+'" target="_blank" rel="noopener">Spotify</a></div></div>'+
  '<div class="acts2">'+(kind==="sug"?'<button class="ib" data-act="skip" aria-label="Skip '+esc(s.title)+'" title="Not for this playlist">✕</button><button class="ib add" data-act="add" aria-label="Add '+esc(s.title)+' to playlist" title="Add">+</button>'
   :'<button class="ib sm" data-act="up" aria-label="Move up">↑</button><button class="ib sm" data-act="down" aria-label="Move down">↓</button><button class="ib sm" data-act="rm" aria-label="Remove '+esc(s.title)+'">✕</button>')+'</div></div>'}
function draw(){
 const inPl=new Set(draft.songs.map(s=>s.id));
 $("#sug").innerHTML=busy?'<div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div>':
  sugs.length?sugs.filter(s=>!inPl.has(s.id)).map((s,i)=>songRow(s,"sug",i)).join("")||'<div class="empty">You’ve added every suggestion. Press “More like my picks” for another round.</div>'
  :'<div class="empty">Describe a vibe above and press “Find songs”. Tap ▶ to hear a 30-second preview, + to add, ✕ to skip.</div>';
 $("#pl").innerHTML=draft.songs.length?draft.songs.map((s,i)=>songRow(s,"pl",i)).join(""):'<div class="empty">Songs you add show up here.</div>';
 $("#more").hidden=!(sugs.length||draft.songs.length);
 const total=draft.songs.reduce((a,s)=>a+(s.ms||0),0);
 $("#stat").textContent=draft.songs.length?draft.songs.length+" song"+(draft.songs.length>1?"s":"")+" • about "+mins(total)+" min":"";
 $("#plc").textContent=draft.songs.length;
 if($("#plname")!==document.activeElement)$("#plname").value=draft.name;
 $("#saved").innerHTML=saved.length?saved.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name||"Untitled")+" ("+p.songs.length+")</option>").join(""):'<option value="">None yet</option>';
 setPlaying(nowId&&!audio.paused?nowId:null);persist()}
const find=id=>sugs.find(s=>s.id===id)||draft.songs.find(s=>s.id===id);
document.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b)return;const row=b.closest(".song"),s=row&&find(row.dataset.id),a=b.dataset.act;if(!s)return;
 if(a==="play")toggle(s);
 if(a==="add"){if(!draft.songs.some(x=>x.id===s.id))draft.songs.push(s);draw()}
 if(a==="skip"){skips.push({title:s.title,artist:s.artist});sugs=sugs.filter(x=>x.id!==s.id);draw();toast("Skipped “"+s.title+"”",()=>{skips=skips.filter(x=>key(x)!==key(s));sugs.unshift(s);draw()})}
 if(a==="rm"){const i=draft.songs.findIndex(x=>x.id===s.id);draft.songs.splice(i,1);draw();toast("Removed “"+s.title+"”",()=>{draft.songs.splice(i,0,s);draw()})}
 if(a==="up"||a==="down"){const i=draft.songs.findIndex(x=>x.id===s.id),j=a==="up"?i-1:i+1;if(j>=0&&j<draft.songs.length){[draft.songs[i],draft.songs[j]]=[draft.songs[j],draft.songs[i]];draw()}}});

// ---- finding previews: Apple's free iTunes search, asked from this device (JSONP is how Apple supports browsers) ----
function jsonp(url,ms=8000){return new Promise((res,rej)=>{const cb="__it"+Math.random().toString(36).slice(2),sc=document.createElement("script");let t;
 const done=(v,e)=>{clearTimeout(t);delete window[cb];sc.remove();e?rej(e):res(v)};
 window[cb]=d=>done(d);sc.onerror=()=>done(null,new Error("the request was blocked"));t=setTimeout(()=>done(null,new Error("it timed out")),ms);
 sc.src=url+"&callback="+cb;document.head.appendChild(sc)})}
const plain=x=>String(x||"").toLowerCase().replace(/\(.*?\)|\[.*?\]|feat\.?.*$|ft\.?.*$/g," ").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const sim=(a,b)=>a===b?4:(a&&b&&(a.includes(b)||b.includes(a)))?2:0;
async function lookup(p){
 const u="https://itunes.apple.com/search?media=music&entity=song&limit=8&country=US&term="+encodeURIComponent(p.title+" "+p.artist);let d;
 try{d=await jsonp(u)}catch(e){await new Promise(r=>setTimeout(r,700));d=await jsonp(u)}   // one retry
 const t=plain(p.title),a=plain(p.artist),best=(d.results||[]).filter(h=>h.previewUrl&&h.trackName).map(h=>[sim(plain(h.trackName),t)+sim(plain(h.artistName),a),h]).sort((x,y)=>y[0]-x[0])[0];
 if(!best||best[0]<4)return null;   // not sure it is the right song: don't guess
 const h=best[1];return{id:String(h.trackId),title:h.trackName,artist:h.artistName,album:h.collectionName||"",preview:h.previewUrl,art:String(h.artworkUrl100||"").replace(/\/\d+x\d+bb/,"/300x300bb"),url:h.trackViewUrl||"",ms:h.trackTimeMillis||0}}
async function resolveAll(picks){const out=new Array(picks.length),errs=[];let i=0;
 await Promise.all(Array.from({length:4},async()=>{while(i<picks.length){const n=i++;try{out[n]=await lookup(picks[n])}catch(e){errs.push(e.message);out[n]=null}}}));return{out,errs}}

// ---- asking Claude ----
const parseSeeds=t=>t.split("\n").map(l=>l.trim()).filter(Boolean).slice(0,30).map(l=>{const m=l.split(/\s+(?:-|–|—|by)\s+/i);return{title:m[0],artist:m.slice(1).join(" - ")}});
async function ask(more){
 if(busy)return;const prompt=$("#vibe").value.trim(),seeds=parseSeeds($("#seeds").value);
 if(!session){$("#msg").className="msg bad";$("#msg").textContent="Sign in first so suggestions can use your Claude key.";openLogin();return}
 if(!prompt&&!seeds.length&&!draft.songs.length){$("#msg").className="msg bad";$("#msg").textContent="Describe the vibe or add a few songs you like.";$("#vibe").focus();return}
 busy=true;$("#msg").className="msg";$("#msg").textContent="Asking Claude…";$("#find").disabled=$("#more").disabled=true;if(!more){sugs=[];$("#read").hidden=true}draw();
 try{
  const count=+$("#count").value,like=[...seeds,...draft.songs.slice(-20).map(s=>({title:s.title,artist:s.artist}))].slice(0,40);
  const have=[...draft.songs,...sugs].slice(-80).map(s=>({title:s.title,artist:s.artist}));
  const r=await call("/music/suggest",{prompt,like,skip:skips.slice(-80),have,count});
  if(r.read){$("#read").innerHTML="<b>How I’m hearing it:</b> "+esc(r.read);$("#read").hidden=false}
  const old=r.v!==2,picks=r.songs||[],need=picks.filter(p=>!p.preview);
  if(old&&!picks.length){$("#msg").className="msg bad";$("#msg").textContent="The server is still running the old version, which can’t find songs. Paste the newest tools/sonny/worker.js into your Cloudflare Worker, then try again.";return}
  $("#msg").textContent="Finding previews…";
  const {out,errs}=need.length?await resolveAll(need):{out:[],errs:[]};let k=0;
  const seen=new Set([...sugs,...draft.songs].map(s=>s.id)),got=[],miss=[];
  for(const p of picks){let song=p;if(!p.preview){const m=out[k++];if(m)song={...m,why:p.why};else{miss.push(p);song={id:"x"+plain(p.title+p.artist).replace(/ /g,"-").slice(0,60),title:p.title,artist:p.artist,why:p.why,preview:"",art:"",url:"",ms:0}}}
   if(!seen.has(song.id)){seen.add(song.id);got.push(song)}}
  got.sort((a,b)=>!!b.preview-!!a.preview);   // songs you can preview first
  sugs=[...sugs,...got.slice(0,count)];
  let m=got.length?"Found "+got.length+" song"+(got.length>1?"s":"")+".":"Nothing new came back. Try describing it a different way.";
  if(errs.length)m+=" Apple’s preview search didn’t respond for "+errs.length+" song"+(errs.length>1?"s":"")+" ("+errs[0]+"), so they show without previews. Press “Find songs” again to retry.";
  else if(miss.length)m+=" "+miss.length+" couldn’t be matched to a playable preview and show without one.";
  if(old)m+=" The server is on an older version, so suggestions aren’t matched by sound yet. Paste the newest tools/sonny/worker.js into Cloudflare to fix that.";
  $("#msg").className=errs.length||old?"msg bad":"msg";$("#msg").textContent=m;
 }catch(e){$("#msg").className="msg bad";$("#msg").textContent=e.message}
 finally{busy=false;$("#find").disabled=$("#more").disabled=false;draw()}}
$("#find").onclick=()=>ask(false);$("#more").onclick=()=>ask(true);
$("#ideas").innerHTML=["Late night drive","Gym, heavy and fast","Rainy day study","Road trip singalong","Cozy dinner","Epic anime openings"].map(t=>'<button class="idea" type="button">'+t+'</button>').join("");
$("#ideas").addEventListener("click",e=>{if(e.target.classList.contains("idea")){$("#vibe").value=e.target.textContent;$("#vibe").focus()}});

// ---- playlist actions ----
$("#plname").oninput=e=>{draft.name=e.target.value;persist()};
const listText=()=>draft.songs.map(s=>s.title+" - "+s.artist).join("\n");
$("#copy").onclick=async()=>{if(!draft.songs.length)return toast("Add some songs first");try{await navigator.clipboard.writeText(listText());toast("Copied "+draft.songs.length+" songs")}catch(e){toast("Couldn’t copy. Try Download CSV instead")}};
const cell=v=>{v=String(v??"");if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
$("#csv").onclick=()=>{if(!draft.songs.length)return toast("Add some songs first");
 const csv=["Title,Artist,Album,Apple Music link",...draft.songs.map(s=>[s.title,s.artist,s.album,s.url].map(cell).join(","))].join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv"}));a.download=((draft.name||"playlist").replace(/[^\w -]+/g,"").trim()||"playlist")+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast("CSV downloaded")};
$("#save").onclick=()=>{if(!draft.songs.length)return toast("Add some songs first");if(!draft.name.trim())draft.name="Playlist "+(saved.length+1);
 const i=saved.findIndex(p=>p.id===draft.id),copy=JSON.parse(JSON.stringify(draft));if(i>=0)saved[i]=copy;else saved.unshift(copy);draw();$("#saved").value=draft.id;toast("Saved “"+draft.name+"”")};
$("#open").onclick=()=>{const p=saved.find(x=>x.id===$("#saved").value);if(!p)return;draft=JSON.parse(JSON.stringify(p));draw();toast("Opened “"+p.name+"”")};
$("#newpl").onclick=()=>{draft={id:String(Date.now()),name:"",songs:[]};sugs=[];draw();$("#msg").textContent=""};
$("#delpl").onclick=()=>{const i=saved.findIndex(x=>x.id===$("#saved").value);if(i<0)return;const [p]=saved.splice(i,1);draw();toast("Deleted “"+p.name+"”",()=>{saved.splice(i,0,p);draw()})};
$("#tabs2").addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(!b)return;$("#cols").dataset.v=b.dataset.v;document.querySelectorAll("#tabs2 button").forEach(x=>x.setAttribute("aria-selected",x===b))});

// ---- sign in: the same accounts as Madeleine's Angels and the anime log ----
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
async function stretch(user,pass){const e=new TextEncoder(),k=await crypto.subtle.importKey("raw",e.encode(pass.normalize("NFKC")),"PBKDF2",false,["deriveBits"]);
 return b64(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:e.encode("sonny-angels:"+user.trim().toLowerCase()),iterations:400000},k,256))}
async function call(path,body,auth=true){let r;
 try{r=await fetch(API+path,{method:"POST",headers:{"content-type":"application/json",...(auth&&session?{authorization:"Bearer "+session.token}:{})},body:JSON.stringify(body||{})})}
 catch(e){throw new Error("Can’t connect right now. Check your internet and try again.")}
 const j=await r.json().catch(()=>({}));
 if(!r.ok){if(r.status===401&&auth&&session){session=null;wr("music.session",null);drawAcct()}
  throw Object.assign(new Error(r.status===404?"The server needs its update before suggestions work.":j.error||"Something went wrong. Please try again."),{status:r.status})}
 return j}
const hasFace=()=>!!(window.PublicKeyCredential&&navigator.credentials);
function drawAcct(){const a=$("#acct");if(!API){a.innerHTML="";return}
 a.innerHTML=session?'<span class="who">'+esc(session.user)+'</span><button class="btn" id="out">Sign out</button>':'<small>Sign in to get suggestions</small><button class="btn pri" id="inb">Sign in</button>'}
function openLogin(){$("#lErr").textContent="";$("#lface").hidden=!hasFace();$("#ldlg").showModal();$("#lUser").focus()}
$("#acct").addEventListener("click",async e=>{
 if(e.target.id==="inb")openLogin();
 if(e.target.id==="out"){await call("/logout",{}).catch(()=>{});session=null;wr("music.session",null);drawAcct();toast("Signed out")}});
function signedIn(r){session={token:r.token,user:r.user,face:r.face};wr("music.session",session);$("#ldlg").close();drawAcct();$("#msg").textContent="";toast("Signed in as "+r.user)}
$("#lcancel").onclick=()=>$("#ldlg").close();
$("#ldlg").addEventListener("click",e=>{if(e.target===$("#ldlg"))$("#ldlg").close()});
async function busyDo(btn,fn){const t=btn.textContent;btn.disabled=true;btn.textContent="Signing in…";$("#lErr").textContent="";
 try{await fn()}catch(x){$("#lErr").textContent=x.name==="NotAllowedError"?"Face ID was cancelled.":x.message||"Something went wrong."}finally{btn.disabled=false;btn.textContent=t}}
$("#lf").addEventListener("submit",e=>{e.preventDefault();const user=$("#lUser").value.trim();
 busyDo($("#lgo"),async()=>signedIn(await call("/login",{user,key:await stretch(user,$("#lPass").value)},false)))});
$("#lface").onclick=e=>busyDo(e.currentTarget,async()=>{
 const o=await call("/passkey/start",{for:"login"},false),c=await navigator.credentials.get({publicKey:{challenge:unb64(o.challenge),rpId:location.hostname,userVerification:"required",timeout:90000}});
 signedIn(await call("/passkey/login",{id:c.id,clientData:b64(c.response.clientDataJSON),authData:b64(c.response.authenticatorData),sig:b64(c.response.signature)},false))});
if(!session&&API){const s=rd("sonny.session",null)||rd("anime.session",null);if(s&&s.token&&s.user){session={token:s.token,user:s.user,face:s.face};wr("music.session",session)}}
drawAcct();draw();
if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
