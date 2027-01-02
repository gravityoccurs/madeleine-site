"use strict";
// A public wishlist. The link's code is after the # so it never reaches web server logs.
// Claimed gifts only appear after someone says they're shopping, so the person whose list it is keeps her surprises.
const $=s=>document.querySelector(s),esc=Acct.esc;Acct.init("desk"); // if she opens her own link while signed in, the server knows and hides claims
let L=location.hash.slice(1),data=null,occ="",pics={},toastT;
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),3200)};
const WINGS='<div class="wings" aria-hidden="true"><img src="../desk/img/wing-l.webp" alt=""><img src="../desk/img/wing-r.webp" alt=""></div>';
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch{return""}};
let role=Acct.rd("wish-role-"+L,"");
function key(){let k=Acct.rd("wish-key",null);if(!k){k=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replace(/\+/g,"-").replace(/\//g,"_");Acct.wr("wish-key",k)}return k}
const call=(p,b={})=>Acct.call("/wish/"+p,{l:L,...b},!!Acct.session);
async function load(first){try{const shop=role==="shop";data=await call("view",{shop:shop?1:0,keys:shop?[key()]:[]});document.title=data.who+"’s "+data.list.t+" wishlist";draw(first)}
 catch(e){if(first||e.status===404)$("#app").innerHTML='<div class="gate">'+WINGS+'<p style="color:var(--ink);font-size:20px">'+esc(e.message)+'</p>'+(e.status===404?"":'<button class="btn" id="again">Try again</button>')+"</div>";const b=$("#again");if(b)b.onclick=()=>load(true)}}
function draw(first){
 const d=data;if(!role&&!d.owner){$("#app").innerHTML='<div class="gate">'+WINGS+'<h1 class="script">'+esc(d.who)+"’s Wishlist</h1><p>Who’s looking?</p><div class=\"ask\"><button class=\"btn pri\" data-role=\"shop\">I’m shopping for "+esc(d.who)+'</button><button class="btn txt" data-role="self">I’m '+esc(d.who)+"</button></div></div>";return}
 const a=d.items.filter(x=>!occ||x.occ===occ||!x.occ),shop=role==="shop"&&!d.owner;
 $("#app").classList.toggle("still",!first);const old=new Map();document.querySelectorAll("#app [data-pic] img").forEach(i=>old.set(i.parentNode.dataset.pic,i));
 $("#app").innerHTML='<div class="hero cover t-black"></div><header class="intro"><h1 class="script">'+esc(d.list.t)+"</h1><p>"+(shop?"From "+esc(d.who)+"’s wishlist. Buy it from the shop, then mark it so nobody else gets the same thing. "+esc(d.who)+" can’t see what’s been claimed.":"This is how your list looks to friends. Anything they claim stays hidden from you.")+"</p></header>"
 +(d.list.occ.length&&d.items.some(x=>x.occ)?'<div class="filters">'+[["","Everything"],...d.list.occ.map(o=>[o,o])].map(([v,t])=>'<button class="btn sm" data-occ="'+esc(v)+'" aria-pressed="'+(occ===v)+'">'+esc(t)+"</button>").join("")+"</div>":"")
 +(a.length?'<div class="grid">'+a.map((x,i)=>{const t=x.taken&&!x.mine,im='<span class="pic'+(x.pic?"":" none")+'" data-pic="'+esc(x.pic?x.id:"")+'">'+(pics[x.id]?'<img src="'+pics[x.id]+'" alt="">':"")+"</span>";
  return'<article class="wish'+(t?" taken":"")+'" style="--i:'+Math.min(i,12)+'">'+(x.url?'<a class="open" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer" aria-label="Open '+esc(x.t)+' in the shop">'+im+"</a>":im)+(x.mine?'<span class="tag">You’ve got this</span>':t?'<span class="tag">Taken</span>':x.pri?'<span class="tag love">Really wants</span>':"")
  +'<span class="wn">'+esc(x.t)+'</span><span class="wp"><span>'+esc(x.price)+"</span><span>"+esc(host(x.url))+"</span></span>"+(x.note?'<p class="wnote">'+esc(x.note)+"</p>":"")
  +(shop&&!t?'<div class="row">'+(x.url&&!x.mine?'<a class="btn sm pri" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">Buy</a>':"")+'<button class="btn sm" data-'+(x.mine?"un":"")+'claim="'+esc(x.id)+'">'+(x.mine?"Never mind":"I’m getting this")+"</button></div>":"")+"</article>"}).join("")+'</div><p class="mute" style="margin-top:48px;font-size:14px">Prices are from when each gift was added and may have changed.</p>':'<div class="empty">'+WINGS+"<h2>Nothing here yet</h2><p>Check back soon.</p></div>");
 old.forEach((i,k)=>{const n=document.querySelector('[data-pic="'+k+'"] img');if(n)n.replaceWith(i)}); // keep pictures that are already showing, so they don't flash
 fill()}
async function fill(){const q=data.items.filter(x=>x.pic&&!pics[x.id]);const next=async()=>{const x=q.shift();if(!x)return;try{pics[x.id]=(await call("img",{id:x.id})).img;const el=document.querySelector('[data-pic="'+x.id+'"]');if(el&&!el.firstChild)el.innerHTML='<img src="'+pics[x.id]+'" alt="">'}catch{pics[x.id]=""}return next()};await Promise.all([next(),next(),next(),next()])}
$("#app").addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.role){role=d.role;Acct.wr("wish-role-"+L,role);return load(true)}
 if("occ"in d){occ=d.occ;return draw(true)}
 const id=d.claim||d.unclaim;if(!id)return;b.disabled=true;
 try{await call(d.claim?"claim":"unclaim",{id,key:key()});toast(d.claim?"It’s yours to give. "+data.who+" won’t know.":"Back on the list for someone else")}catch(x){toast(x.message)}
 load()});
addEventListener("hashchange",()=>location.reload());
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&data)load()});
if(L)load(true);else $("#app").innerHTML='<div class="gate">'+WINGS+'<p style="color:var(--ink);font-size:20px">This wishlist link is missing its ending. Ask for it again.</p></div>';
