"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=Acct.esc;
Acct.init("amb");
const thumb=(id,q="mq")=>"https://i.ytimg.com/vi/"+id+"/"+q+"default.jpg";
const watchUrl=v=>"https://www.youtube.com/watch?v="+v;
let toastT;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2600)};

// ---------- look ----------
let prefs={t:"indigo",size:"m",auto:false,sort:"new",calm:false,...Acct.rd("amb-prefs",{})};
const savePrefs=()=>Acct.wr("amb-prefs",prefs);
function applyLook(){const r=document.documentElement;
 if(prefs.t&&prefs.t!=="steel")r.dataset.t=prefs.t;else delete r.dataset.t;
 prefs.calm?r.setAttribute("data-calm",""):r.removeAttribute("data-calm");
 r.style.setProperty("--min",{s:"150px",m:"210px",l:"300px"}[prefs.size]||"210px");
 $$("#themes .dot").forEach(d=>d.setAttribute("aria-pressed",String(prefs.t===d.dataset.t)));
 $$("#sizes button").forEach(b=>b.setAttribute("aria-pressed",String(prefs.size===b.dataset.s)));
 $("#auto").checked=!!prefs.auto;$("#calm").checked=!!prefs.calm;$("#sort").value=prefs.sort}
$("#gear").onclick=e=>{e.stopPropagation();const s=$("#set");s.hidden=!s.hidden;$("#gear").setAttribute("aria-expanded",String(!s.hidden))};
document.addEventListener("click",e=>{const s=$("#set");if(!s.hidden&&!e.target.closest("#set,#gear")){s.hidden=true;$("#gear").setAttribute("aria-expanded","false")}});
$("#themes").addEventListener("click",e=>{const d=e.target.closest(".dot");if(!d)return;prefs.t=d.dataset.t;savePrefs();applyLook()});
$("#sizes").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;prefs.size=b.dataset.s;savePrefs();applyLook()});
$("#auto").onchange=e=>{prefs.auto=e.target.checked;savePrefs()};
$("#calm").onchange=e=>{prefs.calm=e.target.checked;savePrefs();applyLook()};
$("#sort").onchange=e=>{prefs.sort=e.target.value;savePrefs();shown=120;animate=true;drawGrid()};

// ---------- data ----------
const col=Acct.collection("amb",{onChange:()=>draw(),dedupe:x=>x.v});
Acct.mount($("#acct"));
let q="",view="all",tag="",shown=120,now="",allTags=false,seed=Math.random(),list=[],animate=true;
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0)/4294967296};
const tagsFromText=t=>[...new Set(String(t||"").split(",").map(x=>x.trim().toLowerCase().slice(0,24)).filter(Boolean))].slice(0,10);
function visible(){const s=q.trim().toLowerCase();let a=col.all().filter(x=>x.v);
 a=view==="hid"?a.filter(x=>x.hide):a.filter(x=>!x.hide);
 if(view==="fav")a=a.filter(x=>x.fav);
 if(view==="rec")a=a.filter(x=>x.last);
 if(tag)a=a.filter(x=>(x.tags||[]).includes(tag));
 if(s)a=a.filter(x=>(x.t+" "+(x.tags||[]).join(" ")+" "+(x.note||"")).toLowerCase().includes(s));
 const by={new:(x,y)=>(y.added||0)-(x.added||0)||x.t.localeCompare(y.t),az:(x,y)=>x.t.localeCompare(y.t,undefined,{sensitivity:"base"}),plays:(x,y)=>(y.plays||0)-(x.plays||0)||x.t.localeCompare(y.t),shuffle:(x,y)=>hash(x.id+seed)-hash(y.id+seed)};
 return view==="rec"?a.sort((x,y)=>y.last-x.last):a.sort(by[prefs.sort]||by.new)}

// ---------- drawing ----------
const tileHTML=(x,i)=>'<article class="vid glass'+(x.id===now?" now":"")+'" data-id="'+esc(x.id)+'" style="--i:'+(i%24)+'">'
 +'<button class="cv" type="button" data-act="play" aria-label="Play '+esc(x.t)+'"><img src="'+thumb(x.v)+'" alt="" loading="lazy" decoding="async"><span class="pb" aria-hidden="true"></span><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></button>'
 +'<button class="fv" type="button" data-act="fav" aria-pressed="'+!!x.fav+'" aria-label="Favorite">'+(x.fav?"♥":"♡")+'</button>'
 +'<div class="vt"><b title="'+esc(x.t)+'">'+esc(x.t)+'</b><div class="vm"><small>'+(x.tags||[]).slice(0,3).map(t=>"<span>"+esc(t)+"</span>").join("")+'</small><button class="mo" type="button" data-act="edit" aria-label="Edit '+esc(x.t)+'">⋯</button></div></div></article>';
const emptyHTML=()=>'<section class="empty glass"><h2>Bring in your ambience</h2><p>Export your bookmarks folder from your browser, and Ambient turns every YouTube link into a cover you can tap. Your phone gets them through your account.</p><ol><li>On your computer, export your bookmarks as an HTML file.</li><li>Choose it here and pick the folders with your ambient music.</li><li>Tap a cover to play.</li></ol><div class="rowf"><button class="btn pri" type="button" data-act="import">Import bookmarks</button><button class="btn" type="button" data-act="paste">Paste links instead</button></div></section>';
function drawGrid(){list=visible();const g=$("#grid");g.classList.toggle("anim",animate);animate=false;
 if(!col.all().length){g.innerHTML=emptyHTML();$("#more").textContent="";return}
 if(!list.length){g.innerHTML='<p class="none">Nothing matches. Try another mood, or clear the search.</p>';$("#more").textContent="";return}
 g.innerHTML=list.slice(0,shown).map(tileHTML).join("");more()}
const more=()=>{$("#more").textContent=list.length>shown?"Showing "+shown+" of "+list.length+". Keep scrolling for more.":""};
new IntersectionObserver(es=>{if(es[0].isIntersecting&&list.length>shown){const from=shown;shown+=120;$("#grid").insertAdjacentHTML("beforeend",list.slice(from,shown).map((x,i)=>tileHTML(x,i)).join(""));more()}},{rootMargin:"600px"}).observe($("#more"));
function drawBars(){const all=col.all().filter(x=>x.v),vis=all.filter(x=>!x.hide);
 const n={all:vis.length,fav:vis.filter(x=>x.fav).length,rec:vis.filter(x=>x.last).length,hid:all.length-vis.length};
 if(view!=="all"&&!n[view])view="all";
 $("#views").innerHTML=[["all","All"],["fav","Favorites"],["rec","Recent"],["hid","Hidden"]].filter(([k])=>k==="all"||n[k]).map(([k,l])=>'<button data-v="'+k+'" aria-pressed="'+(view===k)+'">'+l+(n[k]?" <em>"+n[k]+"</em>":"")+"</button>").join("");
 const cnt={};vis.forEach(x=>(x.tags||[]).forEach(t=>cnt[t]=(cnt[t]||0)+1));
 if(tag&&!cnt[tag])tag="";
 let ts=Object.entries(cnt).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));const total=ts.length;if(!allTags)ts=ts.slice(0,16);
 if(tag&&!ts.some(t=>t[0]===tag))ts.push([tag,cnt[tag]]);
 $("#chips").innerHTML=ts.map(([t,c])=>'<button class="tg" type="button" data-tag="'+esc(t)+'" aria-pressed="'+(tag===t)+'">'+esc(t)+" <em>"+c+"</em></button>").join("")+(total>16?'<button class="tg" type="button" data-more="1">'+(allTags?"Fewer":"+"+(total-16)+" more")+"</button>":"");
 $("#tagList").innerHTML=Object.keys(cnt).map(t=>'<option value="'+esc(t)+'">').join("")}
function draw(){drawBars();drawGrid();updateDock()}

$("#q").addEventListener("input",e=>{q=e.target.value;shown=120;drawGrid()});
document.addEventListener("keydown",e=>{if(e.key==="/"&&!/input|textarea|select/i.test((document.activeElement||{}).tagName)&&!document.querySelector("dialog[open]")){e.preventDefault();$("#q").focus()}});
$("#views").addEventListener("click",e=>{const b=e.target.closest("[data-v]");if(!b)return;view=b.dataset.v;shown=120;animate=true;drawBars();drawGrid()});
$("#chips").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.more){allTags=!allTags}else tag=tag===b.dataset.tag?"":b.dataset.tag;shown=120;animate=true;drawBars();drawGrid()});
$("#grid").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act;
 if(a==="import")return openImport("bm");if(a==="paste")return openImport("links");
 const id=b.closest(".vid")?.dataset.id;if(!id)return;
 if(a==="play")play(id);else if(a==="fav")col.patch(id,{fav:col.get(id).fav?0:1});else if(a==="edit")openEdit(id)});
$("#grid").addEventListener("error",e=>{const i=e.target;if(i.tagName!=="IMG")return;if(!i.dataset.f){i.dataset.f=1;i.src=i.src.replace("/mqdefault","/hqdefault")}else i.closest(".cv")?.classList.add("noimg")},true);

// ---------- player ----------
const embed=v=>"https://www.youtube-nocookie.com/embed/"+v+"?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin="+encodeURIComponent(location.origin);
const frame=()=>$("#dock iframe");
const cmd=(func,args=[])=>{const f=frame();if(f&&f.contentWindow)try{f.contentWindow.postMessage(JSON.stringify({event:"command",func,args}),"*")}catch{}};
function openDock(x){const d=$("#dock");d.hidden=false;document.body.classList.add("docked");
 d.innerHTML='<div class="dbg" style="background-image:url('+thumb(x.v,"hq")+')"></div><div class="dpl"><iframe title="Player" src="'+embed(x.v)+'" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><div class="dinfo" id="dinfo"></div>';
 const f=d.querySelector("iframe");f.addEventListener("load",()=>{try{f.contentWindow.postMessage(JSON.stringify({event:"listening",id:1,channel:"widget"}),"*")}catch{}});
 updateDock()}
function updateDock(){const d=$("#dinfo");if(!now||!d)return;const x=col.get(now);if(!x){closeDock();return}
 const msg=$("#dmsg"),keep=msg?{t:msg.textContent,bad:msg.classList.contains("bad")}:null;
 d.innerHTML='<div class="dt"><b>'+esc(x.t)+'</b><small id="dmsg"></small></div><div class="dctl"><button class="btn sm" data-d="fav" aria-pressed="'+!!x.fav+'">'+(x.fav?"♥ Saved":"♡ Favorite")+'</button><button class="btn sm" data-d="next">Another</button>'
  +'<select id="slp" aria-label="Sleep timer"><option value="0">Sleep timer</option>'+[15,30,45,60,90,120].map(m=>'<option value="'+m+'">'+m+" min</option>").join("")+'</select><small id="slpl"></small>'
  +'<a class="btn sm" target="_blank" rel="noopener" href="'+watchUrl(x.v)+'">Open in YouTube</a><button class="btn sm" data-d="edit">Edit</button><button class="btn sm" data-d="close">Close</button></div>';
 const m=$("#dmsg");m.textContent=keep?keep.t:(x.tags||[]).join(" · ");m.classList.toggle("bad",!!keep&&keep.bad);
 $("#slp").value=String(sl.min);tickSleep(true)}
function play(id){const x=col.get(id);if(!x||!x.v)return;now=id;
 col.put({...x,plays:(x.plays||0)+1,last:Date.now()});openDock(col.get(id))}
function closeDock(){now="";clearInterval(sl.t);sl={min:0,end:0,t:0};const d=$("#dock");d.innerHTML="";d.hidden=true;document.body.classList.remove("docked");$$(".vid.now").forEach(e=>e.classList.remove("now"))}
function pick(){const a=visible().filter(x=>x.id!==now);if(!a.length)return null;const old=a.filter(x=>!x.last||Date.now()-x.last>2*864e5),pool=old.length?old:a;return pool[Math.floor(Math.random()*pool.length)]}
function another(){const x=pick();if(x)play(x.id);else toast("That’s the only one here")}
$("#surprise").onclick=()=>{const x=pick();x?play(x.id):toast(col.all().length?"Nothing to pick from in this view":"Add some ambience first")};
$("#dock").addEventListener("click",e=>{const b=e.target.closest("[data-d]");if(!b)return;const a=b.dataset.d,x=col.get(now);
 if(a==="close")closeDock();else if(a==="next")another();else if(a==="fav"&&x)col.patch(now,{fav:x.fav?0:1});else if(a==="edit")openEdit(now)});
$("#dock").addEventListener("change",e=>{if(e.target.id==="slp")setSleep(+e.target.value)});
// sleep timer: fades the volume over the last 20 seconds, then removes the player
let sl={min:0,end:0,t:0};
function setSleep(min){clearInterval(sl.t);sl={min,end:min?Date.now()+min*6e4:0,t:0};cmd("setVolume",[100]);if(min){sl.t=setInterval(tickSleep,1000)}tickSleep(true)}
function tickSleep(quiet){const l=$("#slpl");if(!sl.end){if(l)l.textContent="";return}
 const left=sl.end-Date.now();if(l)l.textContent="Stops in "+Math.floor(Math.max(0,left)/6e4)+":"+String(Math.floor(Math.max(0,left)/1e3)%60).padStart(2,"0");
 if(quiet===true)return;
 if(left<=20000&&left>0)cmd("setVolume",[Math.max(0,Math.round(left/200))]);
 if(left<=0){closeDock();toast("Sleep timer finished. Sweet dreams.")}}
// messages from YouTube's own player (state changes and errors)
addEventListener("message",e=>{if(!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin))return;let d=e.data;try{if(typeof d==="string")d=JSON.parse(d)}catch{return}
 if(!d||!now)return;
 const st=d.event==="onStateChange"?d.info:d.event==="infoDelivery"&&d.info&&typeof d.info.playerState==="number"?d.info.playerState:null;
 if(st===0&&prefs.auto)another();
 if(d.event==="onError"){const c=+d.info,m=$("#dmsg"),cur=now;if(m){m.textContent=[101,150,153].includes(c)?"The owner doesn’t allow this one to play here. Use “Open in YouTube”.":c===100?"This video isn’t available anymore.":"This one couldn’t play. Use “Open in YouTube”.";m.classList.add("bad")}
  if(prefs.auto)setTimeout(()=>{if(now===cur)another()},2500)}});

// ---------- edit ----------
let editing="";
function openEdit(id){const x=col.get(id);if(!x)return;editing=id;$("#eT").value=x.t;$("#eTags").value=(x.tags||[]).join(", ");$("#eN").value=x.note||"";$("#eFav").checked=!!x.fav;$("#eHide").checked=!!x.hide;
 $("#eDel").textContent="Delete";$("#eDel").dataset.sure="";$("#dEdit").showModal()}
$("#eX").onclick=()=>$("#dEdit").close();
$("#dEdit").addEventListener("click",e=>{if(e.target===$("#dEdit"))$("#dEdit").close()});
$("#fEdit").addEventListener("submit",e=>{e.preventDefault();const x=col.get(editing);if(!x)return;
 col.put({...x,t:$("#eT").value.trim().slice(0,150)||x.t,tags:tagsFromText($("#eTags").value),note:$("#eN").value.trim().slice(0,300),fav:$("#eFav").checked?1:0,hide:$("#eHide").checked?1:0});$("#dEdit").close()});
$("#eDel").onclick=e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Really delete?";return}
 const id=editing;$("#dEdit").close();if(id===now)closeDock();col.remove(id);toast("Deleted")};

// ---------- adding: bookmarks file or pasted links ----------
const dec=(()=>{const t=document.createElement("textarea");return s=>{t.innerHTML=s;return t.value}})();
const txt=s=>dec(String(s).replace(/<[^>]*>/g,"")).replace(/\s+/g," ").trim();
const cleanTitle=s=>txt(s).replace(/^\(\d+\)\s*/,"").replace(/\s+[-–|]\s+YouTube$/i,"").slice(0,150)||"Untitled";
function ytId(u){try{const x=new URL(u),h=x.hostname.replace(/^(www|m|music)\./,""),ok=s=>/^[\w-]{11}$/.test(s||"")?s:"";
 if(h==="youtu.be")return ok(x.pathname.slice(1).split("/")[0]);
 if(h==="youtube.com"||h==="youtube-nocookie.com"){if(x.pathname==="/watch")return ok(x.searchParams.get("v"));const m=x.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);if(m)return m[1]}}catch{}return""}
function parseBookmarks(html){const out=[],path=[];let pend=null;
 const re=/<h3\b[^>]*>([\s\S]*?)<\/h3>|<dl\b[^>]*>|<\/dl\s*>|<a\b([^>]*)>([\s\S]*?)<\/a>/gi;let m;
 while((m=re.exec(html))){
  if(m[1]!==undefined){pend=txt(m[1]);continue}
  if(/^<dl/i.test(m[0])){path.push(pend);pend=null;continue}
  if(/^<\/dl/i.test(m[0])){path.pop();continue}
  const href=/href\s*=\s*"([^"]*)"/i.exec(m[2])||/href\s*=\s*'([^']*)'/i.exec(m[2]);if(!href)continue;
  const v=ytId(dec(href[1]));if(!v)continue;const add=/add_date\s*=\s*"(\d+)"/i.exec(m[2]);
  out.push({v,t:cleanTitle(m[3]),path:path.filter(Boolean),add:add?+add[1]*1000:0})}
 return out}
const KW=[["rain",/rain|storm|thunder|drizzle/],["forest",/forest|woods?\b|jungle|nature|bird/],["fantasy",/fantasy|medieval|elven|elf\b|wizard|dragon|magic|castle|kingdom|village|rpg/],["tavern",/tavern|\binn\b|pub\b/],["cozy",/cozy|cosy|fireplace|crackling|cabin|blanket|hearth/],["lofi",/lo-?fi/],["cafe",/caf[eé]|coffee|bookstore|bookshop|library/],["study",/study|focus|concentrat|homework/],["sleep",/sleep|dream|lullaby|bedtime|insomnia/],["night",/\bnight|midnight|moonlit/],["ocean",/ocean|\bsea\b|waves?\b|beach|underwater|harbor|harbour|coast/],["snow",/snow|winter|blizzard|frozen|christmas/],["space",/\bspace\b|galaxy|sci-?fi|starship|cosmic|nebula|spaceship/],["city",/\bcity|cyberpunk|neon|rooftop|tokyo|downtown/],["piano",/piano|violin|cello|harp|orchestra/],["game",/zelda|skyrim|elder scrolls|genshin|baldur|witcher|minecraft|final fantasy|pok[eé]mon|animal crossing|stardew|hollow knight|dark souls|kingdom hearts|star stable/],["anime",/anime|ghibli/]];
const autoTags=t=>KW.filter(([,re])=>re.test(t.toLowerCase())).map(k=>k[0]).slice(0,4);
const GENERIC=/^(bookmarks?( bar| menu| toolbar)?|other bookmarks|favorites|favourites|mobile bookmarks|reading list|imported.*)$/i;
let imp={links:[],groups:[]};
function openImport(tab){$$("#impTabs button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.t===tab)));$("#tBm").hidden=tab!=="bm";$("#tLinks").hidden=tab!=="links";
 $("#bm1").hidden=false;$("#bm2").hidden=true;$("#bmErr").textContent="";if(!$("#dImp").open)$("#dImp").showModal()}
$("#add").onclick=()=>openImport("bm");
$("#impX").onclick=$("#impX2").onclick=()=>$("#dImp").close();
$("#dImp").addEventListener("click",e=>{if(e.target===$("#dImp"))$("#dImp").close()});
$("#impTabs").addEventListener("click",e=>{const b=e.target.closest("button");if(b)openImport(b.dataset.t)});
$("#bmFile").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;$("#bmErr").textContent="";
 let text="";try{text=await f.text()}catch{$("#bmErr").textContent="I couldn’t read that file.";return}
 const links=parseBookmarks(text);const seen=new Set();imp.links=links.filter(l=>!seen.has(l.v)&&seen.add(l.v));
 if(!imp.links.length){$("#bmErr").textContent=/<dt|<a\s/i.test(text)?"That file doesn’t have any YouTube video links in it.":"That doesn’t look like a bookmarks export. It should be an .html file from your browser.";return}
 const g=new Map();imp.links.forEach(l=>{const k=l.path.join(" › ")||"(not in a folder)";if(!g.has(k))g.set(k,{key:k,name:l.path[l.path.length-1]||"",items:[]});g.get(k).items.push(l)});
 imp.groups=[...g.values()].sort((a,b)=>b.items.length-a.items.length);
 const guess=imp.groups.filter(x=>/ambien|chill|relax|lo-?fi|sleep|calm|study|cozy|music|sounds?/i.test(x.key));
 (guess.length?guess:[imp.groups[0]]).forEach(x=>x.on=true);
 $("#bm1").hidden=true;$("#bm2").hidden=false;$("#fq").value="";drawFolders()};
function drawFolders(){const s=$("#fq").value.trim().toLowerCase(),have=new Set(col.all().map(x=>x.v));
 $("#folders").innerHTML=imp.groups.map((g,i)=>({g,i})).filter(({g})=>!s||g.key.toLowerCase().includes(s)).map(({g,i})=>{const nw=g.items.filter(l=>!have.has(l.v)).length;
  return '<label class="fo"><input type="checkbox" data-i="'+i+'"'+(g.on?" checked":"")+'><span class="fn">'+esc(g.key)+'</span><em>'+g.items.length+(nw<g.items.length?" ("+nw+" new)":"")+"</em></label>"}).join("")||'<p class="mute">No folders match.</p>';
 sum()}
function sum(){const have=new Set(col.all().map(x=>x.v)),pick=imp.groups.filter(g=>g.on),all=pick.flatMap(g=>g.items),nw=all.filter(l=>!have.has(l.v));
 $("#impSum").textContent=pick.length?nw.length+" new video"+(nw.length===1?"":"s")+" will be added"+(all.length>nw.length?" ("+(all.length-nw.length)+" already in your wall)":"")+".":"Tick the folders you want.";
 $("#impGo").disabled=!nw.length;$("#impGo").textContent=nw.length?"Add "+nw.length+" video"+(nw.length===1?"":"s"):"Add videos"}
$("#folders").addEventListener("change",e=>{const i=e.target.dataset.i;if(i==null)return;imp.groups[+i].on=e.target.checked;sum()});
$("#fq").addEventListener("input",drawFolders);
$("#fAll").onclick=()=>{const s=$("#fq").value.trim().toLowerCase();imp.groups.forEach(g=>{if(!s||g.key.toLowerCase().includes(s))g.on=true});drawFolders()};
$("#fNone").onclick=()=>{imp.groups.forEach(g=>g.on=false);drawFolders()};
$("#impBack").onclick=()=>{$("#bm1").hidden=false;$("#bm2").hidden=true};
$("#impGo").onclick=()=>{const have=new Set(col.all().map(x=>x.v)),useF=$("#useF").checked,autoT=$("#autoT").checked,recs=[],base=Date.now();
 for(const g of imp.groups.filter(g=>g.on))for(const l of g.items){if(have.has(l.v))continue;have.add(l.v);
  const tags=[];if(useF&&g.name&&!GENERIC.test(g.name))tags.push(g.name.toLowerCase().slice(0,24));if(autoT)tags.push(...autoTags(l.t));
  recs.push({v:l.v,t:l.t,tags:[...new Set(tags)].slice(0,8),fav:0,hide:0,plays:0,last:0,note:"",added:l.add||base-recs.length})}
 col.putMany(recs);$("#dImp").close();toast("Added "+recs.length+" video"+(recs.length===1?"":"s"))};
async function fetchTitle(v){for(const ep of ["https://www.youtube.com/oembed?format=json&url=","https://noembed.com/embed?url="]){
  try{const c=new AbortController(),t=setTimeout(()=>c.abort(),7000),r=await fetch(ep+encodeURIComponent(watchUrl(v)),{signal:c.signal});clearTimeout(t);if(!r.ok)continue;const j=await r.json();if(j&&j.title)return cleanTitle(String(j.title))}catch{}}return""}
$("#plGo").onclick=async()=>{const raw=$("#pl").value,ids=[];
 for(const m of raw.match(/https?:\/\/[^\s"'<>]+|(?:^|\s)[\w-]{11}(?=\s|$)/g)||[]){const s=m.trim(),v=/^https?:/.test(s)?ytId(s):s;if(v&&/^[\w-]{11}$/.test(v)&&!ids.includes(v))ids.push(v)}
 if(!ids.length){toast("I didn’t find any YouTube links");return}
 const have=new Set(col.all().map(x=>x.v)),tags=tagsFromText($("#plTags").value),fresh=ids.filter(v=>!have.has(v)),base=Date.now();
 if(!fresh.length){toast("Those are already in your wall");return}
 const recs=fresh.map((v,i)=>({v,t:"Loading title…",tags,fav:0,hide:0,plays:0,last:0,note:"",added:base-i}));
 col.putMany(recs);$("#pl").value="";$("#dImp").close();toast("Adding "+fresh.length+" video"+(fresh.length===1?"":"s")+"…");
 const todo=recs.map(r=>r.v);let n=0;
 await Promise.all([0,1,2].map(async()=>{while(todo.length){const v=todo.shift(),x=col.all().find(z=>z.v===v);if(!x)continue;const t=await fetchTitle(v);const y=col.get(x.id);if(y)col.put({...y,t:t||"YouTube video "+v});if(t)n++}}));
 if(n<fresh.length)toast("Added. "+(fresh.length-n)+" title"+(fresh.length-n===1?"":"s")+" couldn’t be looked up; rename them with ⋯")};

// ---------- backup ----------
$("#exp").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(col.all().map(({id,u,...d})=>d),null,2)],{type:"application/json"}));a.download="ambient-backup.json";a.click();toast("Backup downloaded")};
$("#imp").onchange=e=>{const f=e.target.files[0];e.target.value="";if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!Array.isArray(d))throw 0;const have=new Set(col.all().map(x=>x.v)),recs=[];
 for(const x of d){if(!x||!/^[\w-]{11}$/.test(x.v||"")||have.has(x.v))continue;have.add(x.v);recs.push({v:x.v,t:String(x.t||"Untitled").slice(0,150),tags:tagsFromText((x.tags||[]).join(",")),fav:x.fav?1:0,hide:x.hide?1:0,plays:+x.plays||0,last:+x.last||0,note:String(x.note||"").slice(0,300),added:+x.added||Date.now()})}
 col.putMany(recs);toast(recs.length?"Restored "+recs.length+" video"+(recs.length===1?"":"s"):"Everything in that backup was already here")}catch{toast("That file isn’t a valid backup")}})};

// ---------- start ----------
applyLook();
col.ready.then(()=>{draw();Acct.sync()});
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
