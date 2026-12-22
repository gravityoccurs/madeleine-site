"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=Acct.esc;
Acct.init("her");
let toastT;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2600)};
const copyText=async t=>{try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement("textarea");a.style.cssText="position:fixed;opacity:0";a.value=t;document.body.append(a);a.select();try{document.execCommand("copy")}catch{}a.remove()}};

// ---------- look and settings ----------
let prefs={t:"rose",calm:false,tab:"wish",ws:"want",sort:"new",...Acct.rd("her-prefs",{})};
const savePrefs=()=>Acct.wr("her-prefs",prefs);
function applyLook(){const r=document.documentElement;if(prefs.t&&prefs.t!=="steel")r.dataset.t=prefs.t;else r.dataset.t="steel";prefs.calm?r.setAttribute("data-calm",""):r.removeAttribute("data-calm");
 $$("#themes .dot").forEach(d=>d.setAttribute("aria-pressed",String(prefs.t===d.dataset.t)));$("#calm").checked=!!prefs.calm}
$("#gear").onclick=e=>{e.stopPropagation();const s=$("#set");s.hidden=!s.hidden;$("#gear").setAttribute("aria-expanded",String(!s.hidden))};
document.addEventListener("click",e=>{const s=$("#set");if(!s.hidden&&!e.target.closest("#set,#gear")){s.hidden=true;$("#gear").setAttribute("aria-expanded","false")}});
$("#themes").addEventListener("click",e=>{const d=e.target.closest(".dot");if(!d)return;prefs.t=d.dataset.t;savePrefs();applyLook()});
$("#calm").onchange=e=>{prefs.calm=e.target.checked;savePrefs();applyLook()};

// ---------- data ----------
const col=Acct.collection("her",{onChange:()=>refresh(),dedupe:x=>[x.k,x.t,x.v,x.d].map(s=>String(s||"").trim().toLowerCase()).join("|")});
Acct.mount($("#acct"));
const OCC=["Birthday","Christmas","Anniversary","Valentine’s Day","Just because","Someday"];
const CATS=["Drink","Starbucks order","Candy","Snacks","Flower","Scent","Color","Food","Dessert","Restaurant","Hobbies","Ring size","Shirt size","Shoe size","Allergies","Other"];
const PRI=["Normal","Would love","Really want","Top pick"],RX=["Not recorded","Not for her","She liked it","She loved it"];
const TABS=[["wish","Wishlist"],["fav","Favorites"],["date","Dates"],["gift","Gifts given"],["store","Stores"]];
const of=k=>col.all().filter(x=>x.k===k);
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch{return""}};
const priceNum=p=>{const n=parseFloat(String(p||"").replace(/[^\d.]/g,""));return isFinite(n)?n:null};
const today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const fmtDate=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})};
function nextOf(x){const[y,m,d]=x.d.split("-").map(Number),t=today0();let dt=new Date(y,m-1,d);if(x.yr){dt=new Date(t.getFullYear(),m-1,d);if(dt<t)dt=new Date(t.getFullYear()+1,m-1,d)}return{dt,days:Math.round((dt-t)/864e5)}}
const hit=(x,q)=>!q||[x.t,x.v,x.note,x.occ,x.price,host(x.url)].join(" ").toLowerCase().includes(q);
let q="",occ="",animate=true,shown=0;

// ---------- drawing ----------
function refresh(){drawTabs();drawNext();drawView()}
function drawTabs(){const n={};col.all().forEach(x=>n[x.k]=(n[x.k]||0)+1);
 $("#tabs").innerHTML=TABS.map(([k,l])=>'<button data-tab="'+k+'" aria-pressed="'+(prefs.tab===k)+'">'+l+(n[k]?" <em>"+n[k]+"</em>":"")+"</button>").join("")}
$("#tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;prefs.tab=b.dataset.tab;savePrefs();occ="";animate=true;refresh()});
function drawNext(){const up=of("date").map(x=>({x,...nextOf(x)})).filter(r=>r.days>=0&&r.days<=60).sort((a,b)=>a.days-b.days)[0];
 $("#next").innerHTML=up?'<div class="nx glass"><b>'+(up.days===0?"Today":up.days===1?"Tomorrow":"In "+up.days+" days")+"</b><span>"+esc(up.x.t)+"</span></div>":""}
const emptyBox=(h,p,btn)=>'<section class="empty glass"><h2>'+h+"</h2><p>"+p+'</p><div class="rowf"><button class="btn pri" type="button" data-act="add">'+btn+"</button></div></section>";
function drawView(){const t=prefs.tab,v=$("#view"),all=of(t),s=q.trim().toLowerCase();let tools="",chips="";
 if(t==="wish"){
  const c={want:0,bought:0,gifted:0};all.forEach(x=>c[["want","bought","gifted"][x.st]||"want"]++);
  chips=[["want","Wanted"],["bought","Bought"],["gifted","Gifted"],["all","All"]].map(([k,l])=>'<button class="tg" data-ws="'+k+'" aria-pressed="'+(prefs.ws===k)+'">'+l+(k!=="all"&&c[k]?" <em>"+c[k]+"</em>":"")+"</button>").join("");
  const oc=[...new Set(all.map(x=>x.occ).filter(Boolean))].sort();if(occ&&!oc.includes(occ))occ="";
  chips+=(oc.length?'<span class="sep"></span>':"")+oc.map(o=>'<button class="tg" data-occ="'+esc(o)+'" aria-pressed="'+(occ===o)+'">'+esc(o)+"</button>").join("");
  tools='<label class="sortl"><span class="sr">Sort</span><select id="sort" aria-label="Sort"><option value="new">Newest</option><option value="pri">Most wanted</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option><option value="az">A to Z</option></select></label>';
  let a=all.filter(x=>hit(x,s));if(prefs.ws!=="all")a=a.filter(x=>(["want","bought","gifted"][x.st]||"want")===prefs.ws);if(occ)a=a.filter(x=>x.occ===occ);
  const by={new:(x,y)=>y.added-x.added,pri:(x,y)=>y.pri-x.pri||y.added-x.added,low:(x,y)=>(priceNum(x.price)??9e9)-(priceNum(y.price)??9e9),high:(x,y)=>(priceNum(y.price)??-1)-(priceNum(x.price)??-1),az:(x,y)=>x.t.localeCompare(y.t,undefined,{sensitivity:"base"})};
  a.sort(by[prefs.sort]||by.new);
  v.innerHTML=!all.length?emptyBox("Nothing on the list yet","Paste a link from any shop and I’ll fill in the name, price, and picture. You can also type it in and add your own photo.","Add the first thing"):!a.length?'<p class="none mute">Nothing here. Try another filter.</p>':'<div class="wg'+(animate?" anim":"")+'">'+a.map(wishCard).join("")+"</div>"}
 else if(t==="fav"){
  const cats=new Map();all.filter(x=>hit(x,s)).forEach(x=>{const k=x.t.trim().toLowerCase();if(!cats.has(k))cats.set(k,{name:x.t.trim(),items:[]});cats.get(k).items.push(x)});
  const order=n=>{const i=CATS.findIndex(c=>c.toLowerCase()===n.toLowerCase());return i<0?99:i};
  const list=[...cats.values()].sort((a,b)=>order(a.name)-order(b.name)||a.name.localeCompare(b.name));
  const have=new Set(all.map(x=>x.t.trim().toLowerCase())),missing=CATS.filter(c=>!have.has(c.toLowerCase()));
  v.innerHTML=(list.length?'<div class="fg">'+list.map(g=>'<section class="fc glass"><h3><span>'+esc(g.name)+'</span><button class="ib" data-act="addcat" data-cat="'+esc(g.name)+'" aria-label="Add another '+esc(g.name)+'">+</button></h3>'+g.items.sort((a,b)=>a.added-b.added).map(x=>'<div class="fe"><div>'+esc(x.v)+(x.note?"<small class=\"mute\">"+esc(x.note)+"</small>":"")+'</div><button class="ib" data-act="copy" data-id="'+esc(x.id)+'" aria-label="Copy" title="Copy">⧉</button><button class="ib" data-act="edit" data-id="'+esc(x.id)+'" aria-label="Edit" title="Edit">✎</button></div>').join("")+"</section>").join("")+"</div>":all.length?'<p class="none mute">Nothing matches.</p>':"")
   +(s?"":(all.length?'<h3 class="mute" style="margin:18px 0 8px;font-size:13px">Still to fill in</h3>':emptyBox("Her favorites","Her drink, Starbucks order, candy, flower, sizes, and anything else you’d want to remember when picking a gift. Tap one to start.","Add a favorite")+'<div style="height:6px"></div>')+'<div class="starter">'+missing.map(c=>'<button class="tg" data-act="addcat" data-cat="'+esc(c)+'">+ '+esc(c)+"</button>").join("")+"</div>")}
 else if(t==="date"){
  const a=all.filter(x=>hit(x,s)).map(x=>({x,...nextOf(x)})).sort((a,b)=>(a.days<0)-(b.days<0)||(a.days<0?b.days-a.days:a.days-b.days));
  v.innerHTML=!all.length?emptyBox("Important dates","Her birthday, your anniversary, the day you visit. They count down here, and the next one shows at the top of every page.","Add a date"):!a.length?'<p class="none mute">Nothing matches.</p>':'<div class="lr">'+a.map(r=>'<div class="rw glass'+(r.days<0?" past":"")+'"><div class="th">'+(r.x.yr?"🎂":"📅")+'</div><div class="bd"><b>'+esc(r.x.t)+"</b><small>"+esc(fmtDate(r.x.d))+(r.x.yr?" · every year":"")+"</small>"+(r.x.note?'<small>'+esc(r.x.note)+"</small>":"")+'</div><div class="cd'+(r.days===0?" today":"")+'">'+(r.days<0?"<b>—</b><small>passed</small>":r.days===0?"<b>Today</b>":"<b>"+r.days+"</b><small>day"+(r.days===1?"":"s")+"</small>")+'</div><button class="ib" data-act="edit" data-id="'+esc(r.x.id)+'" aria-label="Edit">✎</button></div>').join("")+"</div>"}
 else if(t==="gift"){
  const a=all.filter(x=>hit(x,s)).sort((x,y)=>(y.d||"").localeCompare(x.d||"")||y.added-x.added);
  v.innerHTML=!all.length?emptyBox("Gifts you’ve given","Log what you gave her and what she thought, so you never repeat a gift by accident. Marking a wish as gifted adds it here.","Log a gift"):!a.length?'<p class="none mute">Nothing matches.</p>':'<div class="lr">'+a.map(x=>'<div class="rw glass"><div class="th">'+(x.img?'<img src="'+x.img+'" alt="" loading="lazy">':"🎁")+'</div><div class="bd"><b>'+esc(x.t)+"</b><small>"+esc([x.d?fmtDate(x.d):"",x.occ,x.price].filter(Boolean).join(" · "))+"</small>"+(x.rx?'<small class="hearts">'+(x.rx===1?"Not for her":"♥".repeat(x.rx-1)+" "+RX[x.rx])+"</small>":"")+(x.note?"<small>"+esc(x.note)+"</small>":"")+'</div>'+(x.url?'<a class="btn sm" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">Open</a>':"")+'<button class="ib" data-act="edit" data-id="'+esc(x.id)+'" aria-label="Edit">✎</button></div>').join("")+"</div>"}
 else{
  const a=all.filter(x=>hit(x,s)).sort((x,y)=>x.t.localeCompare(y.t,undefined,{sensitivity:"base"}));
  v.innerHTML=!all.length?emptyBox("Stores she likes","Favorite shops and brands, with a link and a note about what she gets there.","Add a store"):!a.length?'<p class="none mute">Nothing matches.</p>':'<div class="lr">'+a.map(x=>'<div class="rw glass"><div class="th">🛍</div><div class="bd"><b>'+esc(x.t)+"</b>"+(x.note?"<small>"+esc(x.note)+"</small>":"")+(x.url?"<small>"+esc(host(x.url))+"</small>":"")+"</div>"+(x.url?'<a class="btn sm" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">Open</a>':"")+'<button class="ib" data-act="edit" data-id="'+esc(x.id)+'" aria-label="Edit">✎</button></div>').join("")+"</div>"}
 $("#chips").innerHTML=chips;$("#tools").innerHTML=tools;const so=$("#sort");if(so)so.value=prefs.sort;animate=false}
const wishCard=(x,i)=>{const st=x.st===2?"gifted":x.st===1?"bought":"",img=x.img?'<img src="'+x.img+'" alt="" loading="lazy" decoding="async">':"",cls="wi"+(x.img?"":" none");
 const ph=x.url?'<a class="'+cls+'" href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer" aria-label="Open '+esc(x.t)+' in the shop">'+img+"</a>":'<button class="'+cls+'" type="button" data-act="edit" data-id="'+esc(x.id)+'" aria-label="Edit '+esc(x.t)+'">'+img+"</button>";
 return'<article class="wc glass '+st+'" style="--i:'+(i%16)+'">'+ph+(st||x.occ?'<span class="ribbon">'+esc(st==="gifted"?"Gifted":st==="bought"?"Bought":x.occ)+"</span>":"")
 +'<div class="wt"><b>'+esc(x.t)+'</b><div class="wm"><span class="pr">'+esc(x.price||"")+'</span><span>'+(x.pri?'<span class="hearts" title="'+PRI[x.pri]+'">'+"♥".repeat(x.pri)+"</span>":esc(host(x.url)))+"</span></div>"+(x.note?'<small class="mute">'+esc(x.note)+"</small>":"")
 +'<div class="wa"><button class="btn" data-act="edit" data-id="'+esc(x.id)+'">Edit</button>'+(x.st?'<button class="btn" data-act="want" data-id="'+esc(x.id)+'">Back to wanted</button>':'<button class="btn" data-act="bought" data-id="'+esc(x.id)+'">Bought</button><button class="btn" data-act="gifted" data-id="'+esc(x.id)+'">Gave it</button>')+"</div></div></article>"};
$("#view").addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b)return;const a=b.dataset.act,x=b.dataset.id?col.get(b.dataset.id):null;
 if(a==="add")return openItem(prefs.tab);
 if(a==="addcat")return openItem("fav",null,{t:b.dataset.cat});
 if(a==="edit"&&x)return openItem(x.k,x);
 if(a==="copy"&&x){copyText(x.v);toast("Copied")}
 if(a==="bought"&&x){col.patch(x.id,{st:1});toast("Marked as bought")}
 if(a==="want"&&x)col.patch(x.id,{st:0});
 if(a==="gifted"&&x){col.patch(x.id,{st:2});col.put({k:"gift",t:x.t,v:"",url:x.url||"",img:x.img||"",price:x.price||"",note:"",occ:x.occ||"",pri:0,st:0,rx:0,d:ymd(new Date()),yr:0,added:Date.now()});toast("Logged in Gifts given")}});
$("#chips").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.ws){prefs.ws=b.dataset.ws;savePrefs()}else if(b.dataset.occ)occ=occ===b.dataset.occ?"":b.dataset.occ;animate=true;drawView()});
$("#tools").addEventListener("change",e=>{if(e.target.id==="sort"){prefs.sort=e.target.value;savePrefs();animate=true;drawView()}});
$("#q").addEventListener("input",e=>{q=e.target.value;drawView()});
document.addEventListener("keydown",e=>{if(e.key==="/"&&!/input|textarea|select/i.test((document.activeElement||{}).tagName)&&!document.querySelector("dialog[open]")){e.preventDefault();$("#q").focus()}});
$("#add").onclick=()=>openItem(prefs.tab);

// ---------- photos ----------
function toJpeg(src){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{let w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)return rej();const k=Math.min(1,900/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);
 const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);
 let q=.82,d=c.toDataURL("image/jpeg",q);while(d.length>190000&&q>.3){q-=.1;d=c.toDataURL("image/jpeg",q)}
 if(d.length>=220000){c.width=Math.round(w*.7);c.height=Math.round(h*.7);const g2=c.getContext("2d");g2.fillStyle="#fff";g2.fillRect(0,0,c.width,c.height);g2.drawImage(im,0,0,c.width,c.height);d=c.toDataURL("image/jpeg",.6)}
 d.length<220000?res(d):rej()};im.onerror=rej;im.src=src})}
const fileToJpeg=f=>new Promise((res,rej)=>{const u=URL.createObjectURL(f);toJpeg(u).then(d=>{URL.revokeObjectURL(u);res(d)},e=>{URL.revokeObjectURL(u);rej(e)})});

// ---------- add and edit ----------
let ed={kind:"",id:"",img:""};
const f=(id,label,inner)=>'<label class="f"><span>'+label+"</span>"+inner+"</label>";
const inp=(id,v,more="")=>'<input type="text" id="'+id+'" value="'+esc(v||"")+'" '+more+">";
const sel=(id,arr,v)=>'<select id="'+id+'">'+arr.map((l,i)=>'<option value="'+i+'"'+(i===v?" selected":"")+">"+esc(l)+"</option>").join("")+"</select>";
const TITLES={wish:["Add to wishlist","Edit wish"],fav:["Add a favorite","Edit favorite"],date:["Add a date","Edit date"],gift:["Log a gift","Edit gift"],store:["Add a store","Edit store"]};
function openItem(kind,x,pre){ed={kind,id:x?x.id:"",img:x?x.img||"":""};const d=x||pre||{};
 const photo='<div class="rowf aph"><img id="iPrev" alt="" hidden><label class="btn sm" for="iPhoto">Add or change photo</label><input type="file" id="iPhoto" accept="image/*" hidden><button class="btn sm" id="iNoPhoto" type="button" hidden>Remove photo</button></div>';
 const link=lab=>f("iUrl",lab,'<div class="fetchrow"><input type="url" id="iUrl" inputmode="url" placeholder="https://" value="'+esc(d.url||"")+'" autocomplete="off" autocapitalize="none" spellcheck="false">'+(kind==="store"?"":'<button class="btn" id="iFetch" type="button">Fill in</button>')+"</div>")+'<p class="note" id="iMsg" role="status"></p>';
 let h="";
 if(kind==="wish")h=link("Link to the item (optional)")+photo+f("iT","Name",inp("iT",d.t,'maxlength="150" required'))+'<div class="grid3">'+f("iPrice","Price",inp("iPrice",d.price,'maxlength="20" placeholder="$24.99"'))+f("iOcc","Occasion",inp("iOcc",d.occ,'maxlength="30" list="occList" placeholder="Birthday"'))+f("iPri","How much she wants it",sel("iPri",PRI,d.pri||0))+'</div><datalist id="occList">'+OCC.map(o=>'<option value="'+o+'">').join("")+"</datalist>"+f("iNote","Note (size, color, where to find it)",'<textarea id="iNote" rows="2" maxlength="400">'+esc(d.note||"")+"</textarea>");
 else if(kind==="fav")h=f("iT","What is it? (a category)",inp("iT",d.t,'maxlength="150" list="catList" required placeholder="Starbucks order"'))+'<datalist id="catList">'+[...new Set([...CATS,...of("fav").map(x=>x.t.trim())])].map(o=>'<option value="'+esc(o)+'">').join("")+"</datalist>"+f("iV","Details",'<textarea id="iV" rows="3" maxlength="400" required placeholder="Grande iced vanilla latte with oat milk">'+esc(d.v||"")+"</textarea>")+f("iNote","Note (optional)",inp("iNote",d.note,'maxlength="400"'));
 else if(kind==="date")h=f("iT","What is it?",inp("iT",d.t,'maxlength="150" required placeholder="Her birthday"'))+f("iD","Date",'<input type="date" id="iD" value="'+esc(d.d||"")+'" required>')+'<label class="chk"><input type="checkbox" id="iYr"'+(d.yr?" checked":"")+"> Every year</label>"+f("iNote","Note (optional)",inp("iNote",d.note,'maxlength="400"'));
 else if(kind==="gift")h=link("Link (optional)")+photo+f("iT","What you gave her",inp("iT",d.t,'maxlength="150" required'))+'<div class="grid3">'+f("iD","Date",'<input type="date" id="iD" value="'+esc(d.d||ymd(new Date()))+'">')+f("iOcc","Occasion",inp("iOcc",d.occ,'maxlength="30" list="occList"'))+f("iPrice","Price",inp("iPrice",d.price,'maxlength="20"'))+'</div><datalist id="occList">'+OCC.map(o=>'<option value="'+o+'">').join("")+"</datalist>"+f("iRx","How it went",sel("iRx",RX,d.rx||0))+f("iNote","Note",'<textarea id="iNote" rows="2" maxlength="400">'+esc(d.note||"")+"</textarea>");
 else h=f("iT","Store or brand",inp("iT",d.t,'maxlength="150" required'))+link("Link (optional)")+f("iNote","What she gets there",inp("iNote",d.note,'maxlength="400"'));
 $("#iH").textContent=TITLES[kind][x?1:0];
 $("#fItem").innerHTML=h+'<p class="err" id="iErr" role="alert"></p><div class="acts">'+(x?'<button type="button" class="btn danger" id="iDel">Delete</button>':"")+'<button type="button" class="btn" id="iX">Cancel</button><button class="btn pri" id="iSave">Save</button></div>';
 const sync=()=>{const p=$("#iPrev");if(!p)return;p.hidden=!ed.img;if(ed.img)p.src=ed.img;$("#iNoPhoto").hidden=!ed.img};sync();
 if($("#iPhoto")){$("#iPhoto").onchange=async e=>{const fl=e.target.files[0];e.target.value="";if(!fl)return;try{ed.img=await fileToJpeg(fl)}catch{toast("I couldn’t use that photo. Try a different one.")}sync()};$("#iNoPhoto").onclick=()=>{ed.img="";sync()}}
 $("#iX").onclick=()=>$("#dItem").close();
 if($("#iDel"))$("#iDel").onclick=()=>{const b=$("#iDel");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to delete";setTimeout(()=>{b.dataset.sure="";b.textContent="Delete"},3500);return}col.remove(ed.id);$("#dItem").close();toast("Deleted")};
 if($("#iFetch"))$("#iFetch").onclick=fetchLink;
 $("#dItem").showModal();if(!x&&!pre)setTimeout(()=>{const u=$("#iUrl")||$("#iT");u&&u.focus()},50)}
async function fetchLink(){const m=$("#iMsg"),url=$("#iUrl").value.trim();m.className="note";
 if(!/^https:\/\//i.test(url)){m.textContent="Paste a full link that starts with https://";m.className="note bad";return}
 const b=$("#iFetch");b.disabled=true;m.textContent="Reading the page…";
 try{const r=await Acct.call("/her/preview",{url});if(r.title&&!$("#iT").value.trim())$("#iT").value=r.title;if(r.price&&$("#iPrice")&&!$("#iPrice").value.trim())$("#iPrice").value=r.price;
  let got=false;if(r.img&&!ed.img){try{const im=await Acct.call("/her/image",{url:r.img});ed.img=await toJpeg(im.img);got=true;const p=$("#iPrev");p.src=ed.img;p.hidden=false;$("#iNoPhoto").hidden=false}catch{}}
  m.textContent=(r.title?"Found “"+r.title.slice(0,60)+(r.title.length>60?"…":"")+"”":"Found the page")+(got?" and its picture.":ed.img?".":". I couldn’t get a picture, so add your own below.");m.className="note good"}
 catch(e){m.textContent=(e&&e.message)||"I couldn’t read that page. You can type the details instead.";m.className="note bad"}
 b.disabled=false}
$("#fItem").addEventListener("submit",e=>{e.preventDefault();const k=ed.kind,g=id=>{const el=$("#"+id);return el?el.value.trim():""},err=$("#iErr"),t=g("iT");
 if(!t){err.textContent="Give it a name.";return}if(k==="fav"&&!g("iV")){err.textContent="Add the details.";return}if(k==="date"&&!g("iD")){err.textContent="Pick a date.";return}
 const url=g("iUrl");if(url&&!/^https:\/\//i.test(url)){err.textContent="The link needs to start with https://";return}
 const base={k,t:t.slice(0,150),v:g("iV").slice(0,400),url,img:ed.img||"",price:g("iPrice").slice(0,20),note:g("iNote").slice(0,400),occ:g("iOcc").slice(0,30),pri:+g("iPri")||0,rx:+g("iRx")||0,d:g("iD"),yr:$("#iYr")&&$("#iYr").checked?1:0};
 if(ed.id){col.patch(ed.id,base)}else col.put({...base,st:0,added:Date.now()});
 $("#dItem").close();toast("Saved")});
$$("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d)d.close()}));

// ---------- backup ----------
$("#exp").onclick=()=>{const b=new Blob([JSON.stringify({app:"her",v:1,when:new Date().toISOString(),items:col.all()},null,1)],{type:"application/json"}),a=document.createElement("a");
 a.href=URL.createObjectURL(b);a.download="her-backup-"+ymd(new Date())+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$("#imp").onchange=async e=>{const fl=e.target.files[0];e.target.value="";if(!fl)return;try{const d=JSON.parse(await fl.text());if(!d||d.app!=="her"||!Array.isArray(d.items))throw 0;const have=new Set(col.all().map(x=>x.id)),n=d.items.filter(x=>x&&x.id&&x.k&&x.t&&!have.has(x.id));col.putMany(n);toast(n.length?"Restored "+n.length+" item"+(n.length>1?"s":""):"Nothing new in that backup")}catch{toast("That doesn’t look like a backup from this app")}};

// ---------- go ----------
applyLook();col.ready.then(()=>{refresh();Acct.sync()});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
