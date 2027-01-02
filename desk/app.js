"use strict";
// Madeleine's Desk. Everything is saved to her own account (the "desk" list on the shared server).
// Claims on her public wishlists are never sent here on purpose: gifts stay a surprise.
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=Acct.esc;
Acct.init("desk");
let toastT;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2800)};
// On a phone, opening a pop-up should not throw the keyboard up. She taps the box she wants.
const caret=el=>{if(!matchMedia("(pointer:coarse)").matches)el.focus()};
const calm=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
const WINGS='<div class="wings" aria-hidden="true"><img src="img/wing-l.webp" alt=""><img src="img/wing-r.webp" alt=""></div>';
const STRIPE="repeating-linear-gradient(90deg,#fde3ea 0 22px,#fff 22px 44px)",tex=n=>n==="stripe"?STRIPE:n==="black"?"linear-gradient(#111,#111)":"url(img/"+n+".webp)";
const FOLDERS=[
 {id:"wishlist",n:"Wishlist",tex:"black"},{id:"board",n:"Vision Board",tex:"leopard"},
 {id:"money",n:"Money",tex:"foil"},
 {id:"planner",n:"Planner",tex:"stripe"},
 {id:"social",n:"Social",tex:"dots"},
 {id:"wellness",n:"Wellness",tex:"wings"}];

// ---------- data ----------
const col=Acct.collection("desk",{onChange:()=>{still=true;render()}});
const norm=s=>String(s||"").trim().toLowerCase();
const mine=()=>Acct.session&&(!col.meta.owner||col.meta.owner===norm(Acct.session.user)); // never show one person's desk to another
const of=k=>mine()?col.all().filter(x=>x.k===k):[];
const DEF=[{id:"holidays",k:"list",t:"Holidays",occ:["Birthday","Christmas"],added:1},{id:"self",k:"list",t:"Self-Love",occ:[],added:2}];
const lists=()=>{const m=new Map(DEF.map(l=>[l.id,l]));of("list").forEach(l=>m.set(l.id,l));return[...m.values()].filter(l=>!l.gone).sort((a,b)=>a.added-b.added)};
const me=()=>(col.get("me")||{}).t||"Madeleine";
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch{return""}};
const plural=(n,w)=>n+" "+w+(n===1?"":w.endsWith("sh")?"es":"s");
const day=t=>new Date(t).toLocaleDateString(undefined,{month:"short",day:"numeric"});
let links=Acct.rd("desk-links",{}),linksAt=0;
async function loadLinks(force){if(!Acct.session||(!force&&Date.now()-linksAt<60000))return;linksAt=Date.now();try{const r=await Acct.call("/desk/links");links=Object.fromEntries(r.links.map(l=>[l.list,l.token]));Acct.wr("desk-links",links);still=true;render()}catch{}}
const linkFor=id=>links[id]?location.origin+"/wish/#"+links[id]:"";

// ---------- pages ----------
const homeBox=document.createElement("div");homeBox.style.display="contents";
let still=false,homeHtml="",homeSeen=false,cur="holidays",occ="",got=false,arrange=false,busyPin=false;
const route=()=>location.hash.replace(/^#\/?/,"").split("/")[0];
const top0=()=>{const s=Acct.status,bad=/Unknown list|switched on/.test(s);return'<div class="bar"><span>'+new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"})+'</span><button class="btn txt sm" data-a="settings">'+(bad?"Not saving yet":/Offline/.test(s)?"Offline":"Settings")+"</button></div>"};
const heroTex=f=>f.tex==="wings"?"":' style="--tex:'+esc(tex(/stripe|black/.test(f.tex)?f.tex:"hero-"+f.tex))+'"';
const head=(f,acts)=>'<div class="hero cover t-'+f.tex+'"'+heroTex(f)+'></div><div class="bar"><a class="btn txt sm" href="#/" data-a="home">‹ Desk</a><button class="btn txt sm" data-a="settings">Settings</button></div><div class="ptop"><h1 class="script'+(f.n.length>9?" long":"")+'">'+f.n+"</h1>"+(acts?'<div class="acts">'+acts+"</div>":"")+"</div>";
const shot=()=>{const m=new Map();$$("#app img").forEach(i=>{const k=i.getAttribute("src");if(k.startsWith("data:"))m.set(k,i)});return m};
const reuse=m=>{if(m.size)$$("#app img").forEach(i=>{const k=i.getAttribute("src"),o=m.get(k);if(o&&o!==i&&!o.isConnected){m.delete(k);o.style.cssText=i.style.cssText;i.replaceWith(o)}})};
function render(){if(busyPin)return;const m=shot();paint();reuse(m)}
function paint(){
 const app=$("#app"),f=FOLDERS.find(x=>x.id===route());if(!Acct.session)homeHtml="";document.body.dataset.room=Acct.session&&f?f.id:"";app.classList.toggle("still",still||(!f&&homeSeen));still=false;
 if(!Acct.session){app.innerHTML='<div class="gate">'+WINGS+'<h1 class="script">'+"Madeleine’s Desk"+'</h1><p>Your wishes, plans, and pretty things, all in one place.</p><button class="btn pri" data-a="login">Sign in</button></div>';return}
 if(!f)return home(app);if(f.id==="wishlist")return wishlist(app,f);if(f.id==="board")return board(app,f);if(f.id==="planner")return planner(app,f);if(f.id==="money")return money(app,f);if(f.id==="wellness")return wellness(app,f);if(f.id==="social")return social(app,f);
 app.innerHTML=head(f)+'<p class="mute" style="margin-bottom:12px">This folder is still being made. Here’s what’s going inside.</p><ul class="soon">'+f.soon.map(s=>"<li>"+s+"</li>").join("")+"</ul>"}
function home(app){
 const w=of("wish").filter(x=>!x.st),n={wishlist:w.length?plural(w.length,"wish"):"",social:(x=>x?plural(x,"idea"):"")(of("post").filter(p=>p.st!=="posted").length),...(s=>({money:s,wellness:s}))(Vault.open?"Unlocked":Vault.state==="ready"?"Locked":""),planner:(x=>x?plural(x,"to-do"):"Open")(of("todo").filter(t=>!t.done).length),board:of("pin").length?plural(of("pin").length,"pin"):""};
 const last=w.sort((a,b)=>b.added-a.added).slice(0,8);
 const html='<div class="hero" style="--tex:url(img/hero-leopard.webp)"></div>'+top0()+'<section class="welcome glass"><h1 class="hello script"><span>Welcome, </span><span>'+esc(me())+'</span></h1>'+todayStrip()+'</section><ul class="folds">'+FOLDERS.map((f,i)=>'<li style="--i:'+i+'"><a class="fold" data-f="'+f.id+'" href="#/'+f.id+'" style="--tex:'+esc(tex(f.tex))+'"><span class="fbox" aria-hidden="true"><i class="ftab"></i><i class="fback"></i><i class="pap b"></i><i class="pap"></i><i class="ffront"></i></span><span class="fname">'+f.n+"<small>"+(f.soon?"Coming soon":n[f.id]||"Start here")+"</small></span></a></li>").join("")+"</ul>"
  +(last.length?'<section class="lately"><h2>Newest wishes</h2><div class="lrow">'+last.map(x=>'<a href="#/wishlist" data-list="'+esc(x.list)+'">'+pic(x)+esc(x.t.length>34?x.t.slice(0,32).trim()+"…":x.t)+"</a>").join("")+"</div></section>":"");
 // the folders only make their entrance once, and an unchanged home screen is left alone so nothing blinks
 if(html!==homeHtml){homeHtml=html;homeBox.innerHTML=html}
 if(homeBox.parentNode!==app){homeBox.querySelectorAll(".fold").forEach(a=>a.classList.remove("open"));homeBox.querySelectorAll(".ffront").forEach(x=>x.style.viewTransitionName="");app.replaceChildren(homeBox)}
 homeSeen=true}
const pic=x=>x.img?'<span class="pic"><img src="'+x.img+'" alt="" loading="lazy" decoding="async"></span>':'<span class="pic none"></span>';
const HEART='<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M12 20.5S3.5 15.6 3.5 9.3A4.8 4.8 0 0 1 12 6.300a4.800 4.800 0 0 1 8.500 3c0 6.300-8.500 11.200-8.500 11.200z"/></svg>';
function wishlist(app,f){
 const L=lists();if(!L.some(l=>l.id===cur))cur=L[0]?L[0].id:"";const l=L.find(x=>x.id===cur);
 if(!l){app.innerHTML=head(f)+'<div class="empty">'+WINGS+'<h2>No lists yet</h2><button class="btn pri" data-a="newlist">Make a list</button></div>';return}
 const all=of("wish").filter(x=>x.list===cur),want=all.filter(x=>!x.st),have=all.filter(x=>x.st);if(!have.length)got=false;if(occ&&!l.occ.includes(occ))occ="";
 const a=(got?have:want).filter(x=>!occ||x.occ===occ).sort((a,b)=>b.pri-a.pri||b.added-a.added);
 const keep=$("#paste")&&document.activeElement===$("#paste")?$("#paste").value:"";
 app.innerHTML=head(f,'<button class="btn txt" data-a="editlist">Edit list</button><button class="btn" data-a="share">'+(links[cur]?"Shared":"Share list")+"</button>")
 +'<div class="tabs" role="tablist" aria-label="Lists">'+L.map(x=>'<button role="tab" data-tab="'+esc(x.id)+'" aria-selected="'+(x.id===cur)+'">'+esc(x.t)+"</button>").join("")+'<button data-a="newlist">+ New list</button></div>'
 +'<form class="addbar" id="addbar"><input id="paste" type="text" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste a link from any shop" aria-label="Paste a link from any shop"><button class="btn pri">Add</button></form>'
 +'<div class="filters">'+(l.occ.length?[["","Everything"],...l.occ.map(o=>[o,o])].map(([v,t])=>'<button class="btn sm" data-occ="'+esc(v)+'" aria-pressed="'+(occ===v)+'">'+esc(t)+"</button>").join(""):"")+'<span class="end"></span>'+(have.length?'<button class="btn sm txt" data-a="got" aria-pressed="'+got+'">Got it ('+have.length+")</button>":"")+'</div>'
 +(a.length?'<div class="grid">'+a.map((x,i)=>'<article class="wish" style="--i:'+Math.min(i,12)+'"><button class="open" data-wish="'+esc(x.id)+'">'+pic(x)+'<span class="wn">'+esc(x.t)+'</span><span class="wp"><span>'+esc(x.price||"")+"</span><span>"+esc(host(x.url))+'</span></span></button><button class="heart" data-heart="'+esc(x.id)+'" aria-pressed="'+!!x.pri+'" aria-label="Really want '+esc(x.t)+'">'+HEART+"</button></article>").join("")+"</div>"
  :'<div class="empty">'+WINGS+"<h2>"+(occ?"Nothing for "+esc(occ)+" yet":"Nothing here yet")+'</h2><p>Copy a link from any shop and paste it above. The picture, name, and price fill themselves in.</p><button class="btn" data-a="byhand">Add one by hand</button></div>');
 if(keep){const p=$("#paste");p.value=keep;p.focus()}loadLinks()}

// ---------- pictures ----------
function toJpeg(src,max=800,cap=150000){return new Promise((res,rej)=>{const im=new Image();im.onerror=rej;im.onload=()=>{let w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)return rej();let k=Math.min(1,max/Math.max(w,h)),q=.84,d="";
 for(let i=0;i<9;i++){const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);d=c.toDataURL("image/jpeg",q);if(d.length<cap)return res({img:d,ar:w/h});if(q>.55)q-=.1;else k*=.82}rej()};im.src=src})}
const fromFile=async f=>{const u=URL.createObjectURL(f);try{return await toJpeg(u)}finally{URL.revokeObjectURL(u)}};
function sparkle(x,y,n=16){if(calm())return;let B=$("#sparks");if(!B){B=document.createElement("div");B.id="sparks";B.setAttribute("aria-hidden","true");document.body.append(B)}for(let i=0;i<n;i++){const s=document.createElement("i"),a=Math.random()*6.28,d=50+Math.random()*110;s.className="spk";s.style.cssText="left:"+x+"px;top:"+y+"px;--s:"+(8+Math.random()*16)+"px;--dx:"+Math.cos(a)*d+"px;--dy:"+(Math.sin(a)*d-20)+"px;animation-delay:"+Math.random()*120+"ms";B.append(s);setTimeout(()=>s.remove(),1200)}}

// ---------- keep pop-ups above the phone keyboard ----------
// The keyboard covers the bottom of the page without resizing it, so measure what is still visible and lift the pop-up into it.
const vv=window.visualViewport;
function fitKeys(){if(!vv)return;const H=document.documentElement.clientHeight,kb=Math.round(H-vv.height-vv.offsetTop),typing=vv.scale<1.05&&H-vv.height>120&&!!document.activeElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
 document.querySelectorAll("dialog").forEach(d=>{const on=d.open&&typing,was=d.classList.contains("kb");d.classList.toggle("kb",on);if(!on)return;d.style.setProperty("--kb",Math.max(0,kb)+"px");d.style.setProperty("--vh",Math.round(vv.height)+"px");
  const a=document.activeElement;if(!was&&d.contains(a))requestAnimationFrame(()=>{const f=(a.closest(".fl")||a).getBoundingClientRect(),b=d.getBoundingClientRect();d.scrollTop+=f.top-b.top-70})})}
if(vv){vv.addEventListener("resize",fitKeys);vv.addEventListener("scroll",fitKeys)}
addEventListener("focusin",()=>[60,350,800].forEach(t=>setTimeout(fitKeys,t)));addEventListener("focusout",()=>setTimeout(fitKeys,60));

// ---------- sheets ----------
const sheet=$("#sheet");
function open(html,label){sheet.setAttribute("aria-label",label);sheet.innerHTML=html;if(!sheet.open){sheet.tabIndex=-1;sheet.showModal();sheet.focus()}sheet.scrollTop=0}
sheet.addEventListener("pointerdown",e=>{sheet._out=e.target===sheet});sheet.addEventListener("click",e=>{if(e.target===sheet&&sheet._out||e.target.closest("[data-x]"))sheet.close()});
const fl=(l,i)=>'<label class="fl"><span>'+l+"</span>"+i+"</label>";
const confirmBtn=(b,fn)=>{b.onclick=()=>{if(b.dataset.sure)return fn();const t=b.textContent;b.dataset.sure=1;b.textContent="Tap again to delete";setTimeout(()=>{b.dataset.sure="";b.textContent=t},3500)}};

// Shop links come with long tracking tails. Keep the part that matters.
function cleanUrl(s){const m=String(s).match(/https?:\/\/[^\s"'<>]+/i)||(/^[\w-]+(\.[\w-]+)+\/\S*$/.test(s.trim())?["https://"+s.trim()]:null);if(!m)return"";let u;try{u=new URL(m[0].replace(/^http:/i,"https:"))}catch{return""}
 if(/(^|\.)amazon\./.test(u.hostname)){const d=u.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})/i);if(d)return u.origin+"/dp/"+d[1]}
 for(const k of[...u.searchParams.keys()])if(/^(utm_|fbclid|gclid|gbraid|wbraid|msclkid|ttclid|igsh|mc_|_ga|srsltid|epik|pin_)/i.test(k))u.searchParams.delete(k);
 return u.href.length<=500?u.href:(u.origin+u.pathname).slice(0,500)}
function wishSheet(x,url){
 const isNew=!x,d=x||{t:"",url:url||"",img:"",price:"",note:"",list:cur,occ,pri:0,st:0,pd:0};let img=d.img,ar=1,pd=d.pd,run=0;const L=lists();
 open("<h2>"+(isNew?"New wish":"Edit wish")+'</h2><form id="wf"><div class="edpic"><span class="pic'+(img?"":" none")+'" id="wpic"></span><div><label class="btn sm">'+(img?"Change photo":"Add a photo")+'<input type="file" id="wfile" accept="image/*" hidden></label>'+(d.url?'<a class="btn sm" href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">Open shop</a>':"")+"</div></div>"
 +fl("Link",'<input id="wurl" type="text" inputmode="url" autocapitalize="none" spellcheck="false" value="'+esc(d.url)+'">')+'<p class="msg" id="wmsg" role="status">'+(!isNew&&d.price&&pd?"Price from "+day(pd)+".":"")+'</p>'
 +fl("Name",'<input id="wt" maxlength="150" value="'+esc(d.t)+'">')+'<div class="two">'+fl("Price",'<input id="wprice" maxlength="20" value="'+esc(d.price)+'">')+fl("List",'<select id="wlist">'+L.map(l=>'<option value="'+esc(l.id)+'"'+(l.id===d.list?" selected":"")+">"+esc(l.t)+"</option>").join("")+"</select>")+'</div><div id="woccw"></div>'
 +fl("Note for whoever buys it (size, color)",'<textarea id="wnote" rows="2" maxlength="300">'+esc(d.note)+"</textarea>")+'<p class="err" id="werr" role="alert"></p><div class="foot">'+(isNew?"":'<button type="button" class="btn txt bad" id="wdel">Delete</button><button type="button" class="btn" id="wgot">'+(d.st?"Still want it":"I got it")+"</button>")+'<span class="gap"></span><button type="button" class="btn txt" data-x>Cancel</button><button class="btn pri">Save</button></div></form>',isNew?"New wish":"Edit wish");
 const show=()=>{const p=$("#wpic");p.className="pic"+(img?"":" none");p.innerHTML=img?'<img src="'+img+'" alt="">':""};show();
 const occs=()=>{const l=L.find(l=>l.id===$("#wlist").value),v=$("#wocc")?$("#wocc").value:d.occ;$("#woccw").innerHTML=l&&l.occ.length?fl("For",'<select id="wocc"><option value="">Any time</option>'+l.occ.map(o=>"<option"+(o===v?" selected":"")+">"+esc(o)+"</option>").join("")+"</select>"):""};occs();$("#wlist").onchange=occs;
 const say=(t,c="")=>{const m=$("#wmsg");if(m){m.textContent=t;m.className="msg "+c}};
 async function look(u,again){const my=++run;say(again?"Checking the price":"Getting the details","load");
  try{const r=await Acct.call("/her/preview",{url:u});if(my!==run||!$("#wf"))return;
   if(r.title&&!$("#wt").value.trim())$("#wt").value=r.title;
   if(r.price&&(again||!$("#wprice").value.trim())){$("#wprice").value=r.price;pd=Date.now()}
   if(r.img&&!img)try{const j=await Acct.call("/her/image",{url:r.img}),p=await toJpeg(j.img);if(my!==run||!$("#wf"))return;img=p.img;show()}catch{}
   say(!r.price?"This shop hides its price, so type it in below.":!img?"Got the details, but not the picture. Add a photo above.":again?"Price is up to date.":"All filled in. Check it over, then save.")
  }catch(e){if(my===run)say(e.status===401?"Please sign in again.":"This shop blocks lookups. Type the name and price, and add a photo or screenshot.")}}
 const ul=$("#wurl");let lastU=d.url;const maybe=()=>{const u=cleanUrl(ul.value);if(u&&u!==lastU){lastU=u;ul.value=u;look(u)}};ul.addEventListener("paste",()=>setTimeout(maybe));ul.addEventListener("change",maybe);
 if(isNew&&url)look(url);else if(!isNew&&d.url){const b=document.createElement("button");b.type="button";b.className="btn sm";b.textContent="Check price";b.onclick=()=>look(cleanUrl(ul.value)||d.url,true);$(".edpic div:last-child")?.append(b)}
 $("#wfile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{img=(await fromFile(f)).img;show()}catch{say("That photo didn’t work. Try a different one.")}};
 if(!isNew){confirmBtn($("#wdel"),()=>{sheet.close();col.remove(x.id);toast("Deleted")});$("#wgot").onclick=e=>{const r=e.target.getBoundingClientRect();sheet.close();col.patch(x.id,{st:d.st?0:1});if(!d.st){sparkle(r.left+r.width/2,r.top,26);toast("Yay! Moved to Got it")}}}
 $("#wf").onsubmit=e=>{e.preventDefault();const t=$("#wt").value.trim();if(!t){$("#werr").textContent="Give it a name first.";$("#wt").focus();return}
  const u=ul.value.trim()?cleanUrl(ul.value):"";if(ul.value.trim()&&!u){$("#werr").textContent="That link doesn’t look right. Copy it again from the shop.";return}
  const price=$("#wprice").value.trim(),r=e.submitter?e.submitter.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0};run++;
  const rec={k:"wish",t,url:u,img,price:/^\d+([.,]\d+)?$/.test(price)?"$"+price:price,pd:price!==d.price&&pd===d.pd?Date.now():pd,note:$("#wnote").value.trim(),list:$("#wlist").value,occ:$("#wocc")?$("#wocc").value:"",pri:d.pri,st:d.st,added:d.added||Date.now()};
  cur=rec.list;if(occ&&occ!==rec.occ)occ="";sheet.close();got=!!rec.st;x?col.put({...x,...rec}):col.put(rec);if(isNew){sparkle(r.left+r.width/2,r.top);toast("Added to "+(L.find(l=>l.id===cur)||{}).t)}else toast("Saved")}}
function listSheet(l){open("<h2>"+(l?"Edit list":"New list")+'</h2><form id="lf">'+fl("Name",'<input id="lt" maxlength="40" required value="'+esc(l?l.t:"")+'">')+fl("Categories inside it (optional, with commas)",'<input id="lo" value="'+esc(l?l.occ.join(", "):"")+'" placeholder="Birthday, Christmas">')+'<div class="foot">'+(l?'<button type="button" class="btn txt bad" id="ldel">Delete list</button>':"")+'<span class="gap"></span><button type="button" class="btn txt" data-x>Cancel</button><button class="btn pri">Save</button></div></form>',"List");
 $("#lf").onsubmit=e=>{e.preventDefault();const t=$("#lt").value.trim();if(!t)return;const o=[...new Set($("#lo").value.split(",").map(s=>s.trim().slice(0,24)).filter(Boolean))].slice(0,8);sheet.close();cur=(l?col.put({...l,t,occ:o}):col.put({k:"list",t,occ:o,added:Date.now()})).id;occ="";still=true;render()};
 if(l)confirmBtn($("#ldel"),()=>{if(of("wish").some(w=>w.list===l.id)){toast("Move or delete its wishes first");return}sheet.close();if(links[l.id]){delete links[l.id];Acct.call("/desk/share",{list:l.id,on:0}).catch(()=>{})}col.put({...l,gone:1});toast("List deleted")})}
function shareSheet(l){const draw=()=>{const u=linkFor(l.id);open("<h2>Share "+esc(l.t)+'</h2><label class="sw"><span>Public link</span><input type="checkbox" role="switch" id="shon"'+(u?" checked":"")+"></label>"
  +(u?'<input class="linkbox" readonly aria-label="Public link" value="'+esc(u)+'"><div class="foot" style="margin-top:0"><button class="btn pri" id="shcopy">Copy link</button>'+(navigator.share?'<button class="btn" id="shsend">Send to someone</button>':"")+'<a class="btn txt" href="'+esc(u)+'" target="_blank" rel="noopener">See it</a></div><p class="mute" style="margin-top:20px;font-size:17px">Friends can open it, buy from the shop, and mark what they’re getting. You won’t see that part, so gifts stay a surprise. Turning the link off makes it stop working for good.</p>'
   :'<p class="mute" style="margin-top:8px;font-size:17px">Turn this on to get a link anyone can open, no account needed. Only this list is shared, and never anything else on your desk.</p>')+'<p class="err" id="sherr" role="alert"></p><div class="foot"><span class="gap"></span><button class="btn" data-x>Done</button></div>',"Share list");
  $("#shon").onchange=async e=>{const on=e.target.checked;e.target.disabled=true;try{if(on){if(!col.get("me"))col.put({id:"me",k:"me",t:me()},true);if(!col.get(l.id))col.put({...l},true);await col.sync()}
    const r=await Acct.call("/desk/share",{list:l.id,on:on?1:0});if(r.token)links[l.id]=r.token;else delete links[l.id];Acct.wr("desk-links",links);still=true;render();if(sheet.open)draw()}
   catch(x){if($("#shon")){$("#shon").checked=!on;$("#shon").disabled=false;$("#sherr").textContent=x.status===404?"Sharing isn’t switched on at the server yet.":x.message}}};
  if(u){$("#shcopy").onclick=async()=>{try{await navigator.clipboard.writeText(u)}catch{$(".linkbox").select();document.execCommand("copy")}toast("Link copied")};if($("#shsend"))$("#shsend").onclick=()=>navigator.share({title:me()+"’s wishlist",url:u}).catch(()=>{})}};draw()}
function settings(){open('<h2>Settings</h2><div id="acct"></div><form id="sf" style="margin-top:24px">'+fl("Name on your desk",'<input id="sn" maxlength="30" value="'+esc(me())+'">')+'<div class="foot"><small class="mute gap">Version 9</small><button type="button" class="btn txt" data-x>Close</button><button class="btn pri">Save</button></div></form>',"Settings");
 const a=$("#acct"),s=Acct.status;if(/Unknown list/.test(s))a.innerHTML='<p class="mute">Saving to your account isn’t switched on at the server yet. Everything is safe on this device.</p>';
 else Acct.mount(a);$("#sf").onsubmit=e=>{e.preventDefault();const t=$("#sn").value.trim();if(t)col.put({...(col.get("me")||{}),id:"me",k:"me",t});sheet.close()}}

// ---------- vision board: x, y, and w are all percent of the board's width, so it looks the same on every screen ----------
const pinH=p=>p.img?p.w/p.ar+(p.style==="white"?4:0):0;
function board(app,f){const P=of("pin").sort((a,b)=>a.z-b.z||a.added-b.added);if(!P.length)arrange=false;
 app.innerHTML=head(f,(P.length?'<button class="btn" data-a="arr" aria-pressed="'+arrange+'">'+(arrange?"Done":"Arrange")+"</button>":"")+'<button class="btn" data-a="quote">Add words</button><label class="btn pri">Add photos<input type="file" id="bfile" accept="image/*" multiple hidden></label>')
 +(P.length?'<p class="hint">'+(arrange?"Drag things around. Pull the gold dot to resize.":"Tap anything to change it.")+'</p><div class="board'+(arrange?" arr":"")+'" id="board">'+P.map((p,i)=>'<div class="pin" role="button" tabindex="0" data-pin="'+esc(p.id)+'" aria-label="'+esc(p.t||"Photo")+'" style="--i:'+Math.min(i,14)+";--r:"+p.r+"deg;--w:"+p.w+";left:"+p.x+"%;width:"+p.w+'%">'+(p.img?'<span class="ph '+esc(p.style)+'"><img src="'+p.img+'" alt="" style="aspect-ratio:'+p.ar+'"></span>':'<span class="q '+esc(p.style)+'"><span>'+esc(p.t)+"</span></span>")+'<span class="size" aria-hidden="true"></span></div>').join("")+"</div>"
  :'<div class="empty">'+WINGS+"<h2>Dream a little</h2><p>Add photos of the life you want, and words that keep you going. Then drag them wherever you like.</p></div>");
 $("#bfile").onchange=async e=>{let bad=0,n=0;for(const fl of[...e.target.files].slice(0,20)){try{const p=await fromFile(fl);addPin({img:p.img,ar:Math.round(p.ar*100)/100,t:"",style:["white","plain","gold"][n++%3]},true)}catch{bad++}}col.schedule();still=false;render();if(n)sparkle(innerWidth/2,innerHeight/2,22);if(bad)toast(plural(bad,"photo")+" didn’t work")};
 layout()}
function layout(){const b=$("#board");if(!b)return;const W=b.clientWidth;let H=45;$$(".pin").forEach(el=>{const p=col.get(el.dataset.pin);if(!p)return;el.style.top=p.y*W/100+"px";H=Math.max(H,p.y+el.offsetHeight/W*100+5)});b.style.height=H*W/100+"px"}
addEventListener("resize",()=>{if(!busyPin)layout()});
const topZ=()=>Math.max(0,...of("pin").map(p=>p.z))+1;
const estH=p=>{const b=document.querySelector('[data-pin="'+p.id+'"]'),B=$("#board");return b&&B?b.offsetHeight/B.clientWidth*100:p.img?pinH(p):18};
function addPin(d,quiet){const c=[3,35.5,68].map(x=>({x,y:Math.max(3,...of("pin").filter(p=>p.x<x+29&&p.x+p.w>x).map(p=>p.y+estH(p)+4))})).sort((a,b)=>a.y-b.y||a.x-b.x)[0];
 return col.put({k:"pin",w:29,r:Math.round((Math.random()*5-2.5)*10)/10,z:topZ(),added:Date.now(),...c,...d},quiet)}
const PS=[["white","White frame"],["gold","Gold frame"],["leopard","Leopard frame"],["plain","No frame"]],QS=[["stripe","Pink stripes"],["pink","Pink"],["leopard","Leopard"],["black","Black"],["plain","White"]];
function pinSheet(p){const ph=p&&p.img,o=ph?PS:QS;let st=p?p.style:"stripe";
 open("<h2>"+(ph?"Photo":p?"Words":"Add words")+'</h2><form id="pf">'+(ph?"":fl("What should it say?",'<textarea id="pt" rows="3" maxlength="280" required>'+esc(p?p.t:"")+"</textarea>"))+'<div class="opts" role="group" aria-label="Style">'+o.map(([v,l])=>'<button type="button" class="btn sm" data-st="'+v+'" aria-pressed="'+(v===st)+'">'+l+"</button>").join("")+"</div>"
 +(p?'<div class="opts" role="group" aria-label="Move"><button type="button" class="btn sm" data-m="big">Bigger</button><button type="button" class="btn sm" data-m="small">Smaller</button><button type="button" class="btn sm" data-m="tl">Tilt left</button><button type="button" class="btn sm" data-m="tr">Tilt right</button><button type="button" class="btn sm" data-m="front">Bring to front</button></div>':"")+'<div class="foot">'+(p?'<button type="button" class="btn txt bad" id="pdel">Delete</button>':"")+'<span class="gap"></span><button type="button" class="btn txt" data-x>Cancel</button><button class="btn pri">'+(p?"Done":"Add")+"</button></div></form>",ph?"Photo":"Words");
 $$("[data-st]").forEach(b=>b.onclick=()=>{st=b.dataset.st;$$("[data-st]").forEach(x=>x.setAttribute("aria-pressed",x===b));if(p)col.patch(p.id,{style:st})});
 $$("[data-m]").forEach(b=>b.onclick=()=>{const q=col.get(p.id);if(!q)return;const m=b.dataset.m,w=Math.max(12,Math.min(85,q.w+(m==="big"?5:-5)));col.patch(p.id,m==="front"?{z:topZ()}:m==="tl"?{r:Math.max(-20,q.r-3)}:m==="tr"?{r:Math.min(20,q.r+3)}:{w,x:Math.min(q.x,99-w)})});
 if(p)confirmBtn($("#pdel"),()=>{sheet.close();col.remove(p.id)});
 $("#pf").onsubmit=e=>{e.preventDefault();const t=ph?"":$("#pt").value.trim();if(!ph&&!t)return;sheet.close();if(!p){addPin({t,img:"",ar:1,style:st});sparkle(innerWidth/2,innerHeight/2)}else if(!ph&&t!==p.t)col.patch(p.id,{t})}}
// dragging: a mouse can always drag; fingers drag after tapping Arrange, so the page still scrolls
let dragged=0;
$("#app").addEventListener("pointerdown",e=>{const el=e.target.closest(".pin");if(!el||e.button>0||(!arrange&&e.pointerType!=="mouse"))return;
 const p=col.get(el.dataset.pin),B=$("#board"),W=B.clientWidth,sz=!!e.target.closest(".size"),sx=e.clientX,sy=e.clientY;if(!p)return;let on=false,n={x:p.x,y:p.y,w:p.w};
 const mv=v=>{const dx=(v.clientX-sx)/W*100,dy=(v.clientY-sy)/W*100;if(!on){if(Math.hypot(v.clientX-sx,v.clientY-sy)<5)return;on=busyPin=true;el.classList.add("drag");el.style.zIndex=9999;try{el.setPointerCapture(e.pointerId)}catch{}}
  v.preventDefault();if(sz){n.w=Math.max(12,Math.min(99-p.x,p.w+dx));el.style.width=n.w+"%";el.style.setProperty("--w",n.w)}
  else{n.x=Math.max(-3,Math.min(103-p.w,p.x+dx));n.y=Math.max(0,p.y+dy);el.style.left=n.x+"%";el.style.top=n.y*W/100+"px";const need=n.y*W/100+el.offsetHeight+40;if(need>B.clientHeight)B.style.height=need+"px"}};
 const up=()=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);removeEventListener("pointercancel",up);if(!on)return;busyPin=false;dragged=Date.now();col.patch(p.id,{...n,z:topZ()})};
 addEventListener("pointermove",mv,{passive:false});addEventListener("pointerup",up);addEventListener("pointercancel",up)});
$("#app").addEventListener("dragstart",e=>{if(e.target.closest(".pin"))e.preventDefault()});
$("#app").addEventListener("keydown",e=>{const el=e.target.closest(".pin");if(!el)return;const p=col.get(el.dataset.pin),k={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key];
 if(e.key==="Enter"||e.key===" "){e.preventDefault();pinSheet(p)}else if(k){e.preventDefault();col.patch(p.id,{x:Math.max(-3,Math.min(103-p.w,p.x+k[0])),y:Math.max(0,p.y+k[1])});document.querySelector('[data-pin="'+p.id+'"]')?.focus()}});

// ---------- taps ----------
const ACT={login:()=>Acct.openLogin(),settings,share:()=>shareSheet(lists().find(l=>l.id===cur)),newlist:()=>listSheet(),editlist:()=>listSheet(lists().find(l=>l.id===cur)),byhand:()=>wishSheet(),got:()=>{got=!got;render()},arr:()=>{arrange=!arrange;still=true;render()},quote:()=>pinSheet()};
$("#app").addEventListener("click",e=>{const t=e.target.closest("[data-a],[data-tab],[data-occ],[data-wish],[data-heart],[data-pin],[data-f],[data-list]");if(!t)return;const d=t.dataset;
 if(d.f||d.a==="home"){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();return go(d.f||"",t)}
 if(d.list){cur=d.list;occ="";got=false;return}
 if(d.a)return ACT[d.a]();
 if(d.tab){cur=d.tab;occ="";got=false;return render()}
 if("occ"in d){occ=d.occ;return render()}
 if(d.wish)return wishSheet(col.get(d.wish));
 if(d.heart){const x=col.get(d.heart);if(!x.pri){const r=t.getBoundingClientRect();sparkle(r.left+22,r.top+22,9)}return col.patch(x.id,{pri:x.pri?0:1})}
 if(d.pin&&Date.now()-dragged>300){if(!arrange)pinSheet(col.get(d.pin))}});
$("#app").addEventListener("submit",e=>{if(e.target.id!=="addbar")return;e.preventDefault();addLink($("#paste").value)});
$("#app").addEventListener("paste",e=>{if(e.target.id!=="paste")return;setTimeout(()=>{if(cleanUrl($("#paste").value))addLink($("#paste").value)})});
function addLink(v){const u=cleanUrl(v);if(!v.trim())return wishSheet();if(!u)return toast("That doesn’t look like a shop link");$("#paste").value="";wishSheet(null,u)}

// The folder opens, then its cover grows into the page header (and shrinks back when she returns)
let moving=false;const wait=ms=>new Promise(r=>setTimeout(r,ms));
let homeY=0;history.scrollRestoration="manual";
const arrive=()=>{const id=route();arrange=false;if(id==="planner"||id==="social")palAt=0;if(/money|wellness/.test(id)&&!Vault.open)Vault.load();still=!id;render();scrollTo(0,id?0:homeY)};
async function go(id,el){if(moving)return;if(!route())homeY=scrollY;
 if(!id&&history.state&&history.state.desk)return history.back(); // so the phone's own back swipe stays in step
 moving=true;
 if(id&&!el.classList.contains("fold"))el=document.querySelector('.fold[data-f="'+id+'"]')||el;
 if(id&&!calm()){el.classList.add("open");await wait(240)}
 const swap=()=>{history.pushState(id?{desk:1}:null,"",id?"#/"+id:"#/");arrive();const c=$(".cover");if(c&&document.startViewTransition&&!calm())c.style.viewTransitionName="cover"};
 if(!id||!document.startViewTransition||calm()){swap();moving=false}
 else{const s=el.querySelector(".ffront");if(s)s.style.viewTransitionName="cover";const t=document.startViewTransition(swap);t.ready.catch(()=>{});t.finished.catch(()=>{}).finally(()=>{$$(".cover,.ffront").forEach(x=>x.style.viewTransitionName="");moving=false})}}
addEventListener("popstate",()=>{if(sheet.open)sheet.close();arrive()});

// ---------- go ----------
let was=!!Acct.session;
Acct.onSignIn=()=>{links={};linksAt=0;was=true;pal=null;Vault.out();render();loadLinks(true);loadPal(true);Vault.load()};
Acct.on(()=>{if(was!==!!Acct.session){was=!!Acct.session;if(!was){links={};Acct.wr("desk-links",null);pal=null;Acct.wr("desk-pal",null);Vault.out();if(sheet.open)sheet.close()}render()}else if(!route()&&was){const b=$('.bar [data-a="settings"]');if(b)b.textContent=/Unknown list|switched on/.test(Acct.status)?"Not saving yet":/Offline/.test(Acct.status)?"Offline":"Settings"}});
const boot=()=>Promise.all([col.ready,Promise.race([document.fonts.load("40px Aston"),wait(1500)]),wait(calm()?0:550)]).then(()=>{render();$("#splash").classList.add("off");Acct.sync();loadLinks();loadPal();Vault.load()});
// Opens instantly from the saved copy. If a newer version arrives in the first moments, switch to it; otherwise it's there next time.
if("serviceWorker"in navigator){const had=!!navigator.serviceWorker.controller;let once=false;
 addEventListener("load",()=>navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>{}));
 navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!had||once||performance.now()>20000||Vault.open||document.querySelector("dialog[open]")||/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||""))return;once=true;location.reload()})}
