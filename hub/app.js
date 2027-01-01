(function(){
const $=s=>document.querySelector(s);
const rd=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const wr=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* Everything on the site. img = the app's own icon; g = glyph for pages without one. */
const GROUPS=[
 {name:"Us",items:[
  {id:"pet",name:"Our Pet",desc:"A 3D pet to raise together, with capsules and rewards.",href:"../pet/",img:"../pet/icon-192.png",kw:"pet game gacha capsule coins rewards mini-games"},
  {id:"us",name:"Us",desc:"Trips, plans, and shared lists with Madeleine.",href:"../us/",img:"../us/icon-192.png",kw:"trip plan itinerary shared list together visit"},
  {id:"desk",name:"Madeleine's Desk",desc:"Her wishlist, vision board, and more to come.",href:"../desk/",img:"../desk/icon-192.png",kw:"madeleine desk wishlist vision board planner money wellness"},
  {id:"her",name:"Her",desc:"Wishlist, favorites, dates, and gift history.",href:"../her/",img:"../her/icon-192.png",kw:"gifts wishlist favorites birthday dates madeleine",hideable:true},
  {id:"sonny",name:"Madeleine's Angels",desc:"Sonny Angel collection tracker.",href:"../sonny/",img:"../sonny/icon-192.png",kw:"sonny angel collection figures"},
  {id:"gifts",name:"Gift Parcel Scrapbook",desc:"A scrapbook of gifts and parcels.",href:"../gifts/",img:"../gifts/icon-192.png",kw:"gift parcel scrapbook"},
  {id:"mem",name:"Memories",desc:"Our memories page.",href:"../memories.html",g:"♡",kw:"memories photos"},
  {id:"msg",name:"Message",desc:"A message for Madeleine.",href:"../message.html",g:"✉",kw:"message letter"},
  {id:"bday",name:"Birthday page",desc:"The Happy 18th Birthday homepage.",href:"../",g:"✦",kw:"birthday homepage"}]},
 {name:"Watch and listen",items:[
  {id:"anime",name:"Anime Log",desc:"Watched, plan to watch, ratings, and Together.",href:"../anime/",img:"../anime/icon-192.png",kw:"anime watchlist crunchyroll together"},
  {id:"music",name:"Playlist Builder",desc:"Build Spotify and Apple Music playlists.",href:"../music/",img:"../music/icon-192.png",kw:"spotify apple music playlist songs"},
  {id:"ambient",name:"Ambient",desc:"Sounds and mixes for focus and sleep.",href:"../ambient/",img:"../ambient/icon-192.png",kw:"ambience youtube background sounds focus sleep"}]},
 {name:"Kitchen",items:[
  {id:"recipes",name:"Recipe Box",desc:"Saved recipes, scaling, timers, and shopping list.",href:"../recipes/",img:"../recipes/icon-192.png",kw:"recipes cooking food shopping list"}]},
 {name:"Tools",items:[
  {id:"tools",name:"Tools",desc:"Converters, image and PDF tools, and everyday utilities.",href:"../tools/",img:"../tools/icon-192.png",kw:"utilities converter pdf image"}],
  quick:[["Collage maker","collage"],["Compress images","compress"],["Resize images","resize"],["Crop and rotate","crop"],["Convert files","convert"],["Images to PDF","img2pdf"],["QR codes","qr"],["Password maker","password"],["Color picker","color"],["Discord timestamps","dtime"],["Discord message builder","dembed"],["Timer","timer"]]}
];
const hidden=new Set(rd("hub-hidden",[]));
let prefs={t:"dusk",calm:false,...rd("hub-prefs",{})};
function look(){const r=document.documentElement;r.dataset.t=prefs.t;prefs.calm?r.setAttribute("data-calm",""):r.removeAttribute("data-calm");
 document.querySelectorAll("#themes .dot").forEach(d=>d.setAttribute("aria-pressed",String(d.dataset.t===prefs.t)));$("#calm").checked=!!prefs.calm}
document.querySelectorAll("#themes .dot").forEach(d=>d.onclick=()=>{prefs.t=d.dataset.t;wr("hub-prefs",prefs);look()});
$("#calm").onchange=e=>{prefs.calm=e.target.checked;wr("hub-prefs",prefs);look()};
$("#gear").onclick=()=>{const p=$("#set"),o=p.hidden;p.hidden=!o;$("#gear").setAttribute("aria-expanded",String(o))};
document.addEventListener("click",e=>{if(!e.target.closest("#set,#gear")){$("#set").hidden=true;$("#gear").setAttribute("aria-expanded","false")}});

/* Greeting by the time of day */
const hr=new Date().getHours();
$("#hi").textContent=hr<5?"Up late?":hr<12?"Good morning":hr<18?"Good afternoon":"Good evening";

/* Settings: hide an app on this device */
$("#hideList").replaceChildren(...GROUPS.flatMap(g=>g.items).filter(i=>i.hideable).map(i=>{
 const l=document.createElement("label"),c=document.createElement("input");l.className="chk";c.type="checkbox";c.checked=hidden.has(i.id);
 c.onchange=()=>{c.checked?hidden.add(i.id):hidden.delete(i.id);wr("hub-hidden",[...hidden]);render()};
 l.append(c," "+i.name+" tile");return l}));

let n=0;
function tile(i){
 const a=document.createElement("a");a.className="hbt glass";a.href=i.href;a.style.setProperty("--i",n++);
 a.innerHTML='<span class="hbi'+(i.g?' hbg1':'')+'">'+(i.img?'<img src="'+i.img+'" alt="" width="56" height="56">':esc(i.g))+'</span><span><h3>'+esc(i.name)+'</h3><p>'+esc(i.desc)+'</p></span><span class="hbarrow" aria-hidden="true">→</span>';
 return a}
function render(){
 n=0;const q=$("#q").value.trim().toLowerCase(),root=$("#groups");root.replaceChildren();let any=false;
 const has=(s)=>!q||s.toLowerCase().includes(q);
 for(const g of GROUPS){
  const items=g.items.filter(i=>!hidden.has(i.id)&&has(i.name+" "+i.desc+" "+(i.kw||"")));
  const quick=(g.quick||[]).filter(([l,id])=>has(l+" "+id));
  if(!items.length&&!quick.length)continue;any=true;
  const sec=document.createElement("section");sec.innerHTML='<div class="hbs">'+esc(g.name)+'</div>';
  if(items.length){const grid=document.createElement("div");grid.className="hbg";items.forEach(i=>grid.append(tile(i)));sec.append(grid)}
  if(quick.length){const s=document.createElement("div");s.className="hbs";s.style.marginTop="22px";s.textContent="Quick tools";const row=document.createElement("div");row.className="hbq";
   quick.forEach(([l,id])=>{const a=document.createElement("a");a.className="hbc glass";a.href="../tools/#/"+id;a.textContent=l;a.style.setProperty("--i",n++);row.append(a)});sec.append(s,row)}
  root.append(sec)}
 if(!any){const p=document.createElement("p");p.className="hbnone";p.textContent="Nothing matches that.";root.append(p)}
}
$("#q").addEventListener("input",render);
$("#q").addEventListener("keydown",e=>{if(e.key==="Enter"){const a=document.querySelector("#groups a");if(a)location.href=a.href}if(e.key==="Escape"){e.target.value="";render();e.target.blur()}});
addEventListener("keydown",e=>{if(e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();$("#q").focus()}});

/* Tilt and light that follows the pointer (mouse and pen only) */
const rg=$("#groups");
rg.addEventListener("pointermove",e=>{
 if(e.pointerType==="touch")return;
 const t=e.target.closest(".hbt");if(!t)return;
 const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
 t.style.setProperty("--mx",x*100+"%");t.style.setProperty("--my",y*100+"%");
 t.style.setProperty("--ry",((x-.5)*8)+"deg");t.style.setProperty("--rx",((.5-y)*6)+"deg")});
rg.addEventListener("pointerout",e=>{const t=e.target.closest(".hbt");if(t&&!t.contains(e.relatedTarget)){t.style.setProperty("--rx","0deg");t.style.setProperty("--ry","0deg")}});

try{sessionStorage.setItem("from-hub","1")}catch(e){}
look();render();
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
