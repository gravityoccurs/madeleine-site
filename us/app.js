"use strict";
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=Acct.esc;
Acct.init("us");
let toastT;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("on"),2600)};

// ---------- look ----------
let prefs={t:"rose",calm:false,tab:"plan",day:"",...Acct.rd("us-prefs",{})};
const savePrefs=()=>Acct.wr("us-prefs",prefs);
function applyLook(){const r=document.documentElement;r.dataset.t=prefs.t||"rose";prefs.calm?r.setAttribute("data-calm",""):r.removeAttribute("data-calm");
 $$("#themes .dot").forEach(d=>d.setAttribute("aria-pressed",String(prefs.t===d.dataset.t)));$("#calm").checked=!!prefs.calm}
$("#gear").onclick=e=>{e.stopPropagation();const s=$("#set");s.hidden=!s.hidden;$("#gear").setAttribute("aria-expanded",String(!s.hidden))};
document.addEventListener("click",e=>{const s=$("#set");if(!s.hidden&&!e.target.closest("#set,#gear")){s.hidden=true;$("#gear").setAttribute("aria-expanded","false")}});
$("#themes").addEventListener("click",e=>{const d=e.target.closest(".dot");if(!d)return;prefs.t=d.dataset.t;savePrefs();applyLook()});
$("#calm").onchange=e=>{prefs.calm=e.target.checked;savePrefs();applyLook()};

// ---------- data ----------
const col=Acct.collection("us",{path:"/us/sync",shared:true,onChange:()=>refresh(),onUnlinked:()=>{if(link.state!=="none"){link.state="none";checkLink()}}});
Acct.mount($("#acct"));
const me=()=>Acct.session?String(Acct.session.user):"";
const of=k=>col.all().filter(x=>x.k===k);
const trip=()=>col.get("trip");
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const parse=s=>{const[y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const today0=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const dayDiff=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const tripDays=()=>{const t=trip();if(!t||!t.day)return[];const out=[],end=t.end&&t.end>=t.day?t.end:t.day;let d=parse(t.day);for(let i=0;i<40&&ymd(d)<=end;i++){out.push(ymd(d));d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)}return out};
const fmtLong=s=>parse(s).toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"});
const fmtShort=s=>parse(s).toLocaleDateString(undefined,{month:"short",day:"numeric"});
const fmtTime=t=>{if(!t)return"";const[h,m]=t.split(":").map(Number);return(h%12||12)+":"+String(m).padStart(2,"0")+" "+(h<12?"AM":"PM")};
const mapUrl=p=>"https://maps.apple.com/?q="+encodeURIComponent(p);

// ---------- linking with your person (same link as Watch Together in the Anime Log) ----------
let link={state:"none",partner:"",incoming:[],outgoing:[],err:"",busy:false};
async function checkLink(){
 if(!Acct.session||!Acct.API){link.state="out";drawLink();return}
 try{const r=await Acct.call("/together/status",{});link.incoming=r.incoming||[];link.outgoing=r.outgoing||[];link.err="";
  const was=link.state;link.partner=r.partner||"";link.state=r.partner?"on":"none";
  if(link.state==="on"&&was!=="on"){col.reset();col.sync()}}
 catch(e){link.err=e.offline?"Can’t connect right now.":e.status===404?"Linking needs the newest server file. Paste worker.js into Cloudflare to switch it on.":e.message||"";if(link.state==="out")link.state="none"}
 drawLink()}
function drawLink(){const b=$("#link");
 $("#unlinkbox").hidden=link.state!=="on";$("#unlinkTxt").textContent="Shared with "+link.partner+". Unlinking also ends Watch Together in the Anime Log; shared shows stay saved.";
 if(link.state==="on"){b.innerHTML='<div class="lk ok glass">Shared with <b>'+esc(link.partner)+"</b></div>";return}
 if(link.state==="out"){b.innerHTML='<div class="lk glass"><p style="margin:0">Sign in, then link up with your person to plan together. Until then everything is saved on this device.</p></div>';return}
 b.innerHTML='<div class="lk glass"><h2>Link up with your person</h2><p>You each need an account. Once you’re linked, your plans and lists are shared and update on both phones.</p>'
  +link.incoming.map(n=>'<div class="rowf" style="margin-bottom:8px"><span><b>'+esc(n)+"</b> wants to link with you.</span>"+'<button class="btn pri sm" data-accept="'+esc(n)+'">Accept</button></div>').join("")
  +(link.outgoing.length?'<p>Invite sent to <b>'+esc(link.outgoing.join(", "))+"</b>. It will link as soon as they accept.</p>":"")
  +'<form class="rowf" id="linkf"><input type="text" id="linkU" class="grow" placeholder="Their username" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="40" aria-label="Their username"><button class="btn pri">Send invite</button></form>'
  +(link.err?'<p class="note bad" style="margin-top:8px">'+esc(link.err)+"</p>":"")+"</div>"}
$("#link").addEventListener("submit",async e=>{e.preventDefault();const u=$("#linkU").value.trim();if(!u)return;try{const r=await Acct.call("/together/invite",{user:u});toast(r.linked?"Linked!":"Invite sent");link.err=""}catch(x){link.err=x.message}checkLink()});
$("#link").addEventListener("click",async e=>{const b=e.target.closest("[data-accept]");if(!b)return;try{await Acct.call("/together/accept",{user:b.dataset.accept});toast("Linked!")}catch(x){link.err=x.message}checkLink()});
$("#unlink").onclick=async()=>{const b=$("#unlink");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Really unlink?";setTimeout(()=>{b.dataset.sure="";b.textContent="Unlink"},4000);return}
 try{await Acct.call("/together/leave",{});link.state="none";link.partner="";toast("Unlinked")}catch(x){toast(x.message)}$("#set").hidden=true;checkLink()};
Acct.onSignIn=()=>{checkLink()};Acct.on(()=>{if(!Acct.session&&link.state!=="out"){link.state="out";drawLink()}});
setInterval(()=>{if(Acct.session&&link.state!=="on"&&document.visibilityState==="visible")checkLink()},10000);
setInterval(()=>{if(link.state==="on"&&document.visibilityState==="visible")col.sync()},15000); // pick up your person’s changes quickly
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&Acct.session&&link.state!=="on")checkLink()});

// ---------- tabs and drawing ----------
let openList="";
const TABS=[["plan","Plan"],["lists","Lists"]];
// Ideas used to be plans with no day. They live in a list now; keeping each id means two phones doing this can't make doubles.
let moving=false;
function moveIdeas(){if(moving)return;const old=of("ev").filter(x=>!x.day);if(!old.length)return;moving=true;
 let l=of("list").find(x=>x.t.toLowerCase()==="ideas");
 if(!l)l=col.put({id:"ideas-list",k:"list",t:"Ideas",e:"💡",who:me(),added:Date.now(),o:Date.now()});
 old.forEach(x=>col.patch(x.id,{k:"li",list:l.id}));moving=false}
function refresh(){moveIdeas();if(moving)return;drawTabs();drawView()}
function drawTabs(){const n={plan:of("ev").length,lists:of("list").length};
 $("#tabs").innerHTML=TABS.map(([k,l])=>'<button data-tab="'+k+'" aria-pressed="'+(prefs.tab===k)+'">'+l+(n[k]?" <em>"+n[k]+"</em>":"")+"</button>").join("")}
$("#tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(!b)return;prefs.tab=b.dataset.tab;openList="";savePrefs();refresh()});
const by=x=>x.who&&x.who!==me()?'<span class="by"> · added by '+esc(x.who)+"</span>":"";
function drawView(){const v=$("#view");if(prefs.tab==="plan")v.innerHTML=planHTML();else v.innerHTML=listsHTML()}

const site=u=>{try{return new URL(u).hostname.replace(/^www\./,"")}catch{return"Open link"}};
const info=x=>(x.place?'<small>📍 <a href="'+esc(mapUrl(x.place))+'" target="_blank" rel="noopener noreferrer">'+esc(x.place)+"</a></small>":"")+(x.url?'<small>🔗 <a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(site(x.url))+"</a></small>":"")+(x.note?'<small class="mute">'+esc(x.note)+"</small>":"")+(by(x)?"<small>"+by(x)+"</small>":"");

function planHTML(){const t=trip(),days=tripDays();
 if(!t||!days.length)return'<section class="empty glass"><h2>Plan your time together</h2><p>Set the dates she’s here, then add what you’ll do each day. Start with whatever you already know and fill the rest in together.</p><form id="tripf" class="stack"><label class="f"><span>What’s it called?</span><input type="text" id="tN" maxlength="150" placeholder="Madeleine’s visit" value="'+esc(t?t.t:"")+'"></label><div class="grid3"><label class="f"><span>First day</span><input type="date" required id="tS" required></label><label class="f"><span>Last day</span><input type="date" required id="tE" required></label></div><p class="err" id="tErr" role="alert"></p><div class="rowf"><button class="btn pri">Start planning</button></div></form></section>';
 const tdy=ymd(new Date());let sel=prefs.day;if(!days.includes(sel))sel=days.includes(tdy)?tdy:days[0];
 const d0=dayDiff(t.day,tdy),inside=days.includes(tdy),big=d0>0?[d0,d0===1?"day to go":"days to go"]:inside?[days.indexOf(tdy)+1,"of "+days.length+" days"]:["·","finished"];
 const evs=of("ev"),cnt=d=>evs.filter(x=>x.day===d).length;
 let h='<div class="trip glass"><div><h2>'+esc(t.t||"Our time together")+"</h2><small class=\"mute\">"+esc(fmtShort(days[0]))+(days.length>1?" to "+esc(fmtShort(days[days.length-1])):"")+'</small></div><button class="ib" data-act="trip" aria-label="Edit dates" title="Edit dates">✎</button><div class="big"><b>'+big[0]+"</b><span>"+big[1]+"</span></div></div>";
 h+='<div class="days" role="group" aria-label="Days">'+days.map(d=>'<button class="dy'+(d===tdy?" today":"")+'" data-day="'+d+'" aria-pressed="'+(d===sel)+'"><small>'+esc(parse(d).toLocaleDateString(undefined,{weekday:"short"}))+"</small><b>"+parse(d).getDate()+"</b><em>"+(cnt(d)?cnt(d)+" plan"+(cnt(d)>1?"s":""):"")+"</em></button>").join("")+'<button class="dy" data-act="lists"><small>Lists</small><b>📝</b><em>'+(of("list").length?of("list").length+" saved":"")+"</em></button></div>";
 const list=evs.filter(x=>x.day===sel).sort((a,b)=>(a.tm||"99:99").localeCompare(b.tm||"99:99")||(a.o||0)-(b.o||0));
 h+='<h3 style="font:700 18px/1.2 var(--f);margin:6px 2px 8px">'+esc(fmtLong(sel))+"</h3>";
 h+='<form class="qa" id="qaf" data-day="'+sel+'"><input type="text" id="qaT" maxlength="150" placeholder="Add a plan for this day" aria-label="Add a plan" autocomplete="off"><button class="btn pri">Add</button><button class="btn" type="button" data-act="addev" data-day="'+sel+'">More details</button></form>';
 h+=list.length?'<div class="evs">'+list.map(x=>'<div class="ev glass'+(x.done?" done":"")+'"><input type="checkbox" data-done="'+esc(x.id)+'"'+(x.done?" checked":"")+' aria-label="Done"><div class="tm">'+esc(fmtTime(x.tm))+'</div><div class="eb"><div class="et">'+esc(x.t)+"</div>"+info(x)+'</div><button class="ib" data-act="editev" data-id="'+esc(x.id)+'" aria-label="Edit" title="Edit">✎</button></div>').join("")+"</div>":'<p class="none mute">Nothing here yet.</p>';
 return h}

const SUGG=[["🎬","Movies to watch"],["🍽","Places to eat"],["📍","Things to do"],["💌","Date ideas"],["🛒","Groceries"],["🎁","Gift ideas"]];
function listsHTML(){
 if(openList){const l=col.get(openList);if(!l||l.k!=="list"){openList="";return listsHTML()}
  const items=of("li").filter(x=>x.list===l.id).sort((a,b)=>(a.done-b.done)||(b.o||0)-(a.o||0));
  return'<div class="lh"><button class="btn sq" data-act="back" aria-label="Back to lists">←</button><h2>'+esc((l.e?l.e+" ":"")+l.t)+'</h2><button class="ib" data-act="editlist" aria-label="Rename or delete" title="Rename or delete">✎</button></div>'
   +'<form class="qa" id="liF"><input type="text" id="liT" maxlength="150" placeholder="Add something" aria-label="Add an item" autocomplete="off"><button class="btn pri">Add</button><button class="btn" type="button" data-act="addli">More details</button></form>'
   +(items.length?'<div class="lis">'+items.map(x=>'<div class="li glass'+(x.done?" done":"")+'"><input type="checkbox" data-lidone="'+esc(x.id)+'"'+(x.done?" checked":"")+' aria-label="Done"><div class="eb lt"><div class="et">'+esc(x.t)+"</div>"+info(x)+'</div><button class="ib" data-act="editli" data-id="'+esc(x.id)+'" aria-label="Edit" title="Edit">✎</button><button class="ib" data-lirm="'+esc(x.id)+'" aria-label="Remove" title="Remove">×</button></div>').join("")+"</div>"+(items.some(x=>x.done)?'<div class="rowf" style="margin-top:12px"><button class="btn sm" data-act="clear">Clear checked</button></div>':""):'<p class="none mute">Nothing here yet.</p>')}
 const ls=of("list").sort((a,b)=>(a.o||0)-(b.o||0)||a.added-b.added);
 return(ls.length?'<div class="lg">'+ls.map(l=>{const it=of("li").filter(x=>x.list===l.id),open=it.filter(x=>!x.done).length;return'<button class="lc glass" data-list="'+esc(l.id)+'"><span class="em">'+esc(l.e||"📝")+"</span><b>"+esc(l.t)+"</b><small class=\"mute\">"+(it.length?open+" to do · "+it.length+" total":"Empty")+"</small></button>"}).join("")+"</div>":"")
  +'<section class="empty glass"><h2>'+(ls.length?"New list":"Shared lists")+"</h2><p>"+(ls.length?"Start another one.":"Things to watch, eat, and do. Both of you can add to them and check things off.")+'</p><div class="starter">'+SUGG.filter(s=>!ls.some(l=>l.t.toLowerCase()===s[1].toLowerCase())).map(s=>'<button class="tg" data-newlist="'+esc(s[1])+'" data-e="'+s[0]+'">'+s[0]+" "+esc(s[1])+"</button>").join("")+'</div><div class="rowf"><button class="btn pri" data-act="newlist">Make your own</button></div></section>'}

// ---------- actions ----------
$("#view").addEventListener("submit",e=>{e.preventDefault();
 if(e.target.id==="tripf"){const s=$("#tS").value,en=$("#tE").value;if(!s||!en||en<s){$("#tErr").textContent=!s||!en?"Pick both dates.":"The last day can’t be before the first.";return}if(dayDiff(en,s)>39){$("#tErr").textContent="That’s more than 40 days. Plan a shorter stretch.";return}
  col.put({id:"trip",k:"trip",t:$("#tN").value.trim()||"Our time together",day:s,end:en,who:me(),added:Date.now()});prefs.day="";return}
 if(e.target.id==="qaf"){const i=$("#qaT"),t=i.value.trim();if(!t)return;col.put({k:"ev",t,day:e.target.dataset.day,who:me(),added:Date.now(),o:Date.now()});i.value="";setTimeout(()=>{const n=$("#qaT");n&&n.focus()},0);return}
 if(e.target.id==="liF"){const i=$("#liT"),t=i.value.trim();if(!t)return;col.put({k:"li",t,list:openList,who:me(),added:Date.now(),o:Date.now()});i.value="";setTimeout(()=>{const n=$("#liT");n&&n.focus()},0)}});
$("#view").addEventListener("change",e=>{const d=e.target.dataset;if(d.done){const x=col.get(d.done);x&&col.patch(x.id,{done:x.done?0:1})}if(d.lidone){const x=col.get(d.lidone);x&&col.patch(x.id,{done:x.done?0:1})}});
$("#view").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
 if(d.day!==undefined&&b.classList.contains("dy")&&!d.act){prefs.day=d.day;savePrefs();drawView();return}
 if(d.list){openList=d.list;drawView();return}
 if(d.newlist){col.put({k:"list",t:d.newlist,e:d.e,who:me(),added:Date.now(),o:Date.now()});return}
 if(d.lirm){col.remove(d.lirm);return}
 const a=d.act;if(a==="back"){openList="";drawView()}
 else if(a==="newlist")openItem("list");
 else if(a==="editlist")openItem("list",col.get(openList));
 else if(a==="clear")of("li").filter(x=>x.list===openList&&x.done).forEach(x=>col.remove(x.id));
 else if(a==="trip")openItem("trip",trip());
 else if(a==="addev")openItem("ev",null,{day:d.day});
 else if(a==="editev")openItem("ev",col.get(d.id));
 else if(a==="lists"){prefs.tab="lists";openList="";savePrefs();refresh()}
 else if(a==="addli")openItem("li",null,{list:openList,t:$("#liT").value.trim()});
 else if(a==="editli")openItem("li",col.get(d.id))});

// ---------- dialog ----------
let ed={kind:"",id:""};
const f=(label,inner)=>'<label class="f"><span>'+label+"</span>"+inner+"</label>";
const inp=(id,v,more="")=>'<input type="text" id="'+id+'" value="'+esc(v||"")+'" '+more+">";
function openItem(kind,x,pre){ed={kind,id:x?x.id:""};const d=x||pre||{};let h="";
 const dayOpts=(sel,none)=>(none?'<option value="">'+none+"</option>":"")+tripDays().map(v=>'<option value="'+v+'"'+(v===sel?" selected":"")+">"+esc(fmtShort(v))+"</option>").join("");
 const extra=()=>f("Where (opens in Maps)",inp("iPlace",d.place,'maxlength="150"'))+f("Website",inp("iUrl",d.url,'inputmode="url" maxlength="500" placeholder="https://" autocapitalize="none" autocorrect="off" spellcheck="false"'))+f("Note",'<textarea id="iNote" rows="2" maxlength="400">'+esc(d.note||"")+"</textarea>");
 if(kind==="ev")h=f("What",inp("iT",d.t,'maxlength="150" required'))+'<div class="grid3">'+f("Day",'<select id="iDay">'+dayOpts(d.day)+"</select>")+f("Time",'<input type="time" id="iTm" value="'+esc(d.tm||"")+'">')+"<span></span></div>"+extra();
 else if(kind==="li")h=f("What",inp("iT",d.t,'maxlength="150" required'))+extra()+f("List",'<select id="iList">'+of("list").map(l=>'<option value="'+esc(l.id)+'"'+(l.id===d.list?" selected":"")+">"+esc((l.e?l.e+" ":"")+l.t)+"</option>").join("")+"</select>")+(tripDays().length?f("Move to a day in the plan",'<select id="iDay">'+dayOpts("","Keep it on the list")+"</select>"):"");
 else if(kind==="list")h=f("Name",inp("iT",d.t,'maxlength="150" required'))+f("Emoji (optional)",inp("iE",d.e,'maxlength="4" placeholder="🎬"'));
 else h=f("Name",inp("iT",d.t,'maxlength="150" placeholder="Madeleine’s visit"'))+'<div class="grid3">'+f("First day",'<input type="date" required id="iDay" value="'+esc(d.day||"")+'" required>')+f("Last day",'<input type="date" required id="iEnd" value="'+esc(d.end||"")+'" required>')+"<span></span></div>";
 $("#iH").textContent=({ev:["Add a plan","Edit plan"],li:["Add to list","Edit item"],list:["New list","Edit list"],trip:["Dates","Dates"]})[kind][x?1:0];
 $("#fItem").innerHTML=h+'<p class="err" id="iErr" role="alert"></p><div class="acts">'+(x&&kind!=="trip"?'<button type="button" class="btn danger" id="iDel">Delete</button>':"")+'<button type="button" class="btn" id="iX">Cancel</button><button class="btn pri">Save</button></div>';
 $("#iX").onclick=()=>$("#dItem").close();
 if($("#iDel"))$("#iDel").onclick=()=>{const b=$("#iDel");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to delete";setTimeout(()=>{b.dataset.sure="";b.textContent="Delete"},3500);return}
  if(kind==="list"){of("li").filter(i=>i.list===ed.id).forEach(i=>col.remove(i.id));openList=""}col.remove(ed.id);$("#dItem").close();toast("Deleted")};
 $("#dItem").showModal()}
$("#fItem").addEventListener("submit",e=>{e.preventDefault();const k=ed.kind,g=id=>{const el=$("#"+id);return el?el.value.trim():""},err=$("#iErr");
 if(k==="trip"){const s=g("iDay"),en=g("iEnd");if(!s||!en||en<s){err.textContent="Pick both dates, with the last day on or after the first.";return}if(dayDiff(en,s)>39){err.textContent="That’s more than 40 days.";return}col.patch("trip",{t:g("iT")||"Our time together",day:s,end:en});$("#dItem").close();return}
 const t=g("iT");if(!t){err.textContent="Give it a name.";return}
 if(k==="ev"||k==="li"){let url=g("iUrl");if(url){url=/^https?:\/\//i.test(url)?url.replace(/^http:/i,"https:").replace(/^https:/i,"https:"):"https://"+url;
   if(!/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/.test(url)||url.length>500){err.textContent="That website doesn’t look right. Try pasting the whole address.";return}}
  const base={t,place:g("iPlace"),url,note:g("iNote")},fresh={who:me(),added:Date.now(),o:Date.now()};
  if(k==="ev"){Object.assign(base,{day:g("iDay"),tm:g("iTm")});prefs.day=base.day;savePrefs()}
  else{base.list=g("iList");const day=g("iDay");if(day){Object.assign(base,{k:"ev",day,list:""});prefs.day=day;savePrefs()}else openList=base.list;const q=$("#liT");q&&(q.value="")}
  if(ed.id)col.patch(ed.id,base);else col.put({k,...base,...fresh})}
 else{if(ed.id)col.patch(ed.id,{t,e:g("iE")});else col.put({k:"list",t,e:g("iE"),who:me(),added:Date.now(),o:Date.now()})}
 $("#dItem").close();toast("Saved")});
$$("dialog").forEach(d=>d.addEventListener("click",e=>{if(e.target===d)d.close()}));

// ---------- backup ----------
$("#exp").onclick=()=>{const b=new Blob([JSON.stringify({app:"us",v:1,when:new Date().toISOString(),items:col.all()},null,1)],{type:"application/json"}),a=document.createElement("a");
 a.href=URL.createObjectURL(b);a.download="us-backup-"+ymd(new Date())+".json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)};
$("#imp").onchange=async e=>{const fl=e.target.files[0];e.target.value="";if(!fl)return;try{const d=JSON.parse(await fl.text());if(!d||d.app!=="us"||!Array.isArray(d.items))throw 0;const have=new Set(col.all().map(x=>x.id)),n=d.items.filter(x=>x&&x.id&&x.k&&!have.has(x.id));col.putMany(n);toast(n.length?"Restored "+n.length+" item"+(n.length>1?"s":""):"Nothing new in that backup")}catch{toast("That doesn’t look like a backup from this app")}};

// ---------- go ----------
applyLook();col.ready.then(()=>{refresh();checkLink()});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
