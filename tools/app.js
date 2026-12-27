/* Tools: shell, router, and shared helpers. Everything runs in the browser. */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const PROPS=new Set(["value","checked","disabled","selected","indeterminate"]);
function add(e,kids){for(const c of kids.flat(9)){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)))}}
function h(tag,props,...kids){
 const e=document.createElement(tag);
 for(const[n,v]of Object.entries(props||{})){
  if(v==null||v===false)continue;
  if(n==="class")e.className=v;
  else if(n==="html")e.innerHTML=v;
  else if(n.startsWith("on"))e.addEventListener(n.slice(2),v);
  else if(n==="style"&&typeof v==="object"){for(const[k,x]of Object.entries(v)){if(k.startsWith("--"))e.style.setProperty(k,x);else e.style[k]=x}}
  else if(PROPS.has(n))e[n]=v;
  else e.setAttribute(n,v===true?"":v);
 }
 add(e,kids);return e;
}
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* ---------- icons ---------- */
const ICONS={
 convert:"M17 1l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3",
 image:"M3 5h18v14H3zM8.5 10.5a1.5 1.5 0 1 0 .01 0M21 15l-5-5L5 19",
 compress:"M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7",
 resize:"M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
 crop:"M6 2v14a2 2 0 0 0 2 2h14M18 22V8a2 2 0 0 0-2-2H2",
 file:"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8",
 layers:"M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5",
 grid:"M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
 key:"M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4",
 type:"M4 7V4h16v3M9 20h6M12 4v16",
 code:"M16 18l6-6-6-6M8 6l-6 6 6 6",
 diff:"M18 21a3 3 0 1 0 .01 0M6 3a3 3 0 1 0 .01 0M13 6h3a2 2 0 0 1 2 2v7M6 9v12",
 hash:"M4 9h16M4 15h16M10 3L8 21M16 3l-2 18",
 drop:"M12 2.7l5.7 5.7a8 8 0 1 1-11.4 0z",
 clock:"M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
 timer:"M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z",
 dice:"M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 8h.01M16 8h.01M8 16h.01M16 16h.01M12 12h.01",
 ruler:"M3 8h18v8H3zM7 8v4M11 8v3M15 8v4M19 8v3",
 percent:"M19 5L5 19M6.5 9a2.5 2.5 0 1 0 .01 0M17.5 20a2.5 2.5 0 1 0 .01 0",
 link:"M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
 film:"M2 2h20v20H2zM7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5",
 music:"M9 18V5l12-2v13M6 21a3 3 0 1 0 .01 0M18 19a3 3 0 1 0 .01 0",
 phone:"M6 2h12a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM12 18h.01",
 qr:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4",
 upload:"M12 16V4M7 9l5-5 5 5M4 20h16",
 scissors:"M6 9a3 3 0 1 0 .01 0M6 21a3 3 0 1 0 .01 0M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12",
 download:"M12 4v12M7 11l5 5 5-5M4 20h16",
 rotate:"M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5",
 list:"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
 wand:"M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5",
};
function icon(name){const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 24 24");s.setAttribute("aria-hidden","true");const p=document.createElementNS("http://www.w3.org/2000/svg","path");p.setAttribute("d",ICONS[name]||ICONS.grid);s.append(p);return s}

/* ---------- small helpers ---------- */
const T={h,$,$$,store,icon};
T.bytes=n=>{if(n==null||isNaN(n))return"";if(n<1024)return n+" B";const u=["KB","MB","GB"];let i=-1;do{n/=1024;i++}while(n>=1024&&i<2);return n.toFixed(n>=100?0:n>=10?1:2)+" "+u[i]};
T.stem=n=>n.replace(/\.[^.]+$/,"");
T.ext=n=>(n.match(/\.([^.]+)$/)||[,""])[1].toLowerCase();
let toastT;
T.toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2200)};
T.copy=async txt=>{try{await navigator.clipboard.writeText(txt)}catch{const a=h("textarea",{style:{position:"fixed",opacity:0}});a.value=txt;document.body.append(a);a.select();try{document.execCommand("copy")}catch{}a.remove()}T.toast("Copied")};
T.save=(blob,name)=>{const u=URL.createObjectURL(blob);const a=h("a",{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)};
T.saveBtns=(blob,name)=>{
 const box=h("span",{class:"acts"},h("button",{class:"btn sm pri",type:"button",onclick:()=>T.save(blob,name)},icon("download"),"Save"));
 try{const f=new File([blob],name,{type:blob.type});if(navigator.canShare&&navigator.canShare({files:[f]}))box.append(h("button",{class:"btn sm",type:"button",onclick:async()=>{try{await navigator.share({files:[f]})}catch{}}},"Share"))}catch{}
 return box};
const loaded={};
T.load=src=>loaded[src]||(loaded[src]=new Promise((ok,no)=>{const s=h("script",{src:new URL(src,document.baseURI).href});s.onload=()=>ok();s.onerror=()=>{delete loaded[src];no(new Error("Could not load "+src))};document.head.append(s)}));
T.mod=src=>import(new URL(src,document.baseURI).href);
T.blobURL=async(url,type)=>{
 let r;
 try{const c=await caches.open("tools-core-v1");r=await c.match(url);if(!r){r=await fetch(url);if(!r.ok)throw new Error("Download failed ("+r.status+")");await c.put(url,r.clone())}}
 catch(e){if(!r){r=await fetch(url);if(!r.ok)throw new Error("Download failed ("+r.status+")")}}
 return URL.createObjectURL(new Blob([await r.arrayBuffer()],{type}))};
T.zip=async files=>{await T.load("vendor/jszip.min.js");const z=new JSZip();const seen={};for(const f of files){let n=f.name;if(seen[n]){const e=T.ext(n);n=T.stem(n)+" ("+seen[n]+")"+(e?"."+e:"")}seen[f.name]=(seen[f.name]||0)+1;z.file(n,f.blob)}return z.generateAsync({type:"blob"})};
T.canvasBlob=(c,type="image/png",q=.92)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error("This browser can't make that format")),type,q));
const isHeic=f=>/hei[cf]$/i.test(f.name)||/hei[cf]/i.test(f.type);
T.isHeic=isHeic;
T.toBitmapSrc=async f=>{ // returns a Blob a browser can decode
 if(!isHeic(f))return f;
 await T.load("vendor/heic2any.min.js");
 const o=await heic2any({blob:f,toType:"image/jpeg",quality:.95});return Array.isArray(o)?o[0]:o};
T.loadImage=async f=>{
 const b=await T.toBitmapSrc(f);const u=URL.createObjectURL(b);
 try{const im=new Image();im.decoding="async";im.src=u;await im.decode();return im}
 catch(e){throw new Error("Couldn't read "+f.name+" as an image")}
 finally{setTimeout(()=>URL.revokeObjectURL(u),10000)}};
T.mime={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp"};
T.canWebp=(()=>{try{return document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp")}catch{return false}})();

T.drop=({accept,multiple=true,title="Drop files here",sub="or tap to choose",small=false,onFiles})=>{
 const inp=h("input",{type:"file",class:"sr",multiple,tabindex:"-1"});if(accept)inp.accept=accept;
 const z=h("label",{class:"drop"+(small?" small":""),tabindex:"0"},icon("upload"),h("b",{},title),sub?h("span",{},sub):null,inp);
 const take=fs=>{fs=[...fs];if(!fs.length)return;if(!multiple)fs=fs.slice(0,1);onFiles(fs)};
 inp.addEventListener("change",()=>{take(inp.files);inp.value=""});
 z.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();inp.click()}});
 ["dragenter","dragover"].forEach(n=>z.addEventListener(n,e=>{e.preventDefault();z.classList.add("over")}));
 z.addEventListener("dragleave",()=>z.classList.remove("over"));
 z.addEventListener("drop",e=>{e.preventDefault();z.classList.remove("over");take(e.dataTransfer.files)});
 return z};

T.row=()=>{
 const bar=h("i",{class:"bar"}),th=h("div",{class:"thumb"}),nm=h("div",{class:"name"}),sb=h("div",{class:"sub"}),ac=h("div",{class:"acts"});
 const el=h("div",{class:"row"},th,h("div",{class:"meta"},nm,sb),ac,bar);
 const api={el,
  thumb(x){th.replaceChildren(x&&x.nodeType?x:document.createTextNode(x||""));return api},
  name(t){nm.textContent=t;nm.title=t;return api},
  sub(t){sb.replaceChildren(...[].concat(t).map(x=>x&&x.nodeType?x:document.createTextNode(x)));return api},
  acts(...x){ac.replaceChildren(...x.flat().filter(Boolean));return api},
  progress(p){bar.classList.remove("busy");bar.style.setProperty("--p",Math.max(0,Math.min(1,p))*100+"%");return api},
  busy(b){bar.classList.toggle("busy",!!b);if(!b)bar.style.setProperty("--p","0%");return api},
 };return api};

T.seg=(opts,val,onChange)=>{
 const el=h("div",{class:"seg",role:"group"});let cur=val;
 const draw=()=>$$("button",el).forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.v===String(cur))));
 for(const o of opts){const[v,l]=Array.isArray(o)?o:[o,o];el.append(h("button",{type:"button","data-v":v,onclick:()=>{cur=v;draw();onChange&&onChange(v)}},l))}
 draw();return{el,get:()=>cur,set(v){cur=v;draw()}}};
T.field=(label,ctl,cls="")=>h("label",{class:"f "+cls},h("span",{},label),ctl);
T.sel=(opts,val,onChange)=>{const s=h("select",{});for(const o of opts){const[v,l]=Array.isArray(o)?o:[o,o];s.append(h("option",{value:v},l))}s.value=val;if(onChange)s.addEventListener("change",()=>onChange(s.value));return s};
T.copyBtn=(get,label="Copy")=>h("button",{class:"btn sm",type:"button",onclick:()=>T.copy(get())},label);
T.panel=(title,...k)=>h("section",{class:"panel"},title?h("h2",{},title):null,...k);
T.scaleFor=(w,h,max=16000000)=>w*h>max?Math.sqrt(max/(w*h)):1; // Safari canvas limit
T.sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- registry + router ---------- */
const list=[];
const CATS=[["convert","Convert"],["audio","Audio"],["image","Images"],["pdf","PDF"],["text","Text and code"],["everyday","Everyday"],["discord","Discord"]];
const Tools={list,add(t){list.push(t)},T};
window.Tools=Tools;window.T=T;
let ctx=null,curId=null;
function mkctx(){const c={cleanups:[],onPaste:null,cleanup(f){c.cleanups.push(f)},url(b){const u=URL.createObjectURL(b);c.cleanups.push(()=>URL.revokeObjectURL(u));return u},revoke(u){URL.revokeObjectURL(u)}};return c}
T.ctx=()=>ctx;
const view=()=>$("#view");

function matches(t,q){q=q.trim().toLowerCase();if(!q)return true;const hay=(t.name+" "+t.desc+" "+(t.kw||"")+" "+t.cat).toLowerCase();return q.split(/\s+/).every(w=>hay.includes(w))}
function card(t,i){
 const fav=store.get("tools-fav",[]).includes(t.id);
 const star=h("button",{class:"star",type:"button","aria-pressed":String(fav),"aria-label":(fav?"Unpin ":"Pin ")+t.name,title:fav?"Unpin":"Pin to top",onclick:e=>{e.preventDefault();e.stopPropagation();const f=store.get("tools-fav",[]);const n=f.includes(t.id)?f.filter(x=>x!==t.id):[...f,t.id];store.set("tools-fav",n);home()}},fav?"★":"☆");
 return h("div",{class:"card",style:{"--i":i,"--c":t.color||"var(--a)"}},
  h("a",{class:"main",href:"#/"+t.id},h("div",{class:"tile"},icon(t.icon)),h("div",{},h("h3",{},t.name),h("p",{},t.desc))),star)}
function home(){
 leave();curId=null;document.title="Tools";
 const q=$("#q").value,v=view();v.replaceChildren();v.className="view";
 let n=0;const cards=ts=>h("div",{class:"cards"},ts.map(t=>card(t,n++)));
 if(q.trim()){
  const r=list.filter(t=>matches(t,q));
  if(r.length)v.append(h("div",{class:"sect"},r.length+(r.length===1?" tool":" tools")),cards(r));else v.append(h("div",{class:"none"},"Nothing matches “"+q+"”."));return}
 v.append(h("div",{class:"hero"},h("h1",{},"Everything you need,",h("br"),h("em",{},"right in your browser.")),h("p",{},"Convert files, fix images, work with PDFs, and use handy everyday tools. Your files never leave your device.")));
 const favs=store.get("tools-fav",[]).map(id=>list.find(t=>t.id===id)).filter(Boolean);
 if(favs.length)v.append(h("div",{class:"sect"},"Pinned"),cards(favs));
 const rec=store.get("tools-recent",[]).map(id=>list.find(t=>t.id===id)).filter(t=>t&&!favs.includes(t)).slice(0,4);
 if(rec.length)v.append(h("div",{class:"sect"},"Recent"),cards(rec));
 for(const[c,label]of CATS){const ts=list.filter(t=>t.cat===c);if(ts.length)v.append(h("div",{class:"sect"},label),cards(ts))}
}
function leave(){if(ctx){for(const f of ctx.cleanups.splice(0)){try{f()}catch{}}}ctx=null}
function openTool(t){
 leave();curId=t.id;ctx=mkctx();document.title=t.name+" · Tools";
 const rec=[t.id,...store.get("tools-recent",[]).filter(x=>x!==t.id)].slice(0,8);store.set("tools-recent",rec);
 const v=view();v.replaceChildren();v.className="view";
 const root=h("div",{class:"stack"});
 v.append(h("div",{class:"thead"},h("a",{class:"btn sq back",href:"#/","aria-label":"Back to all tools",title:"Back (Esc)"},"←"),h("div",{},h("h1",{},t.name),h("p",{},t.desc))),root);
 window.scrollTo(0,0);
 try{const r=t.render(root,ctx);if(r&&r.catch)r.catch(e=>root.append(h("p",{class:"badc"},"Something went wrong: "+e.message)))}
 catch(e){root.append(h("p",{class:"badc"},"Something went wrong: "+e.message))}
}
function route(){
 const id=location.hash.replace(/^#\/?/,"").trim();
 const t=id&&list.find(x=>x.id===id);
 if(t)openTool(t);else home();
}

/* ---------- look and feel ---------- */
function applyLook(){const p=store.get("tools-prefs",{});const r=document.documentElement;if(p.t&&p.t!=="steel")r.dataset.t=p.t;else delete r.dataset.t;if(p.calm)r.dataset.calm="";else delete r.dataset.calm;
 $$("#themes .dot").forEach(d=>d.setAttribute("aria-pressed",String((p.t||"steel")===d.dataset.t)));$("#calm").checked=!!p.calm}

Tools.start=function(){
 applyLook();
 const set=$("#set"),gear=$("#gear");
 const closeSet=()=>{set.hidden=true;gear.setAttribute("aria-expanded","false")};
 gear.onclick=e=>{e.stopPropagation();set.hidden=!set.hidden;gear.setAttribute("aria-expanded",String(!set.hidden))};
 document.addEventListener("click",e=>{if(!set.hidden&&!set.contains(e.target))closeSet()});
 $("#themes").addEventListener("click",e=>{const d=e.target.closest(".dot");if(!d)return;const p=store.get("tools-prefs",{});p.t=d.dataset.t;store.set("tools-prefs",p);applyLook()});
 $("#calm").onchange=e=>{const p=store.get("tools-prefs",{});p.calm=e.target.checked;store.set("tools-prefs",p);applyLook()};
 const q=$("#q");
 q.addEventListener("input",()=>{if(curId!==null)location.hash="#/";else home()});
 q.addEventListener("keydown",e=>{
  if(e.key==="Enter"){const r=list.filter(t=>matches(t,q.value));if(r[0]){q.value="";location.hash="#/"+r[0].id;q.blur()}}
  if(e.key==="Escape"){q.value="";q.blur();if(curId===null)home()}});
 document.addEventListener("keydown",e=>{
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)||document.activeElement.isContentEditable;
  if(e.key==="/"&&!typing&&!e.metaKey&&!e.ctrlKey){e.preventDefault();q.focus();q.select()}
  else if(e.key==="Escape"){if(!set.hidden)closeSet();else if(!typing&&curId)location.hash="#/"}});
 window.addEventListener("hashchange",route);
 window.addEventListener("dragover",e=>e.preventDefault());
 window.addEventListener("drop",e=>e.preventDefault());
 document.addEventListener("paste",e=>{
  if(!ctx||!ctx.onPaste)return;const fs=[...(e.clipboardData?e.clipboardData.files:[])];
  if(fs.length){e.preventDefault();ctx.onPaste(fs)}});
 route();
 if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
};
})();
