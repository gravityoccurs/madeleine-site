"use strict";
// Planner: her calendar and to-dos. Events are private unless "share" is on for that event.
// The linked person (same link as the Us, Anime, and Pet apps) sees shared events only, and can't change them.
const pad=n=>String(n).padStart(2,"0"),dn=s=>{const[y,m,d]=s.split("-").map(Number);return Date.UTC(y,m-1,d)/864e5},ds=n=>new Date(n*864e5).toISOString().slice(0,10);
const now0=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
const fmtD=(s,o)=>new Date(dn(s)*864e5).toLocaleDateString(undefined,{timeZone:"UTC",...o});
const fmtT=t=>{if(!t)return"";const[h,m]=t.split(":").map(Number);return(h%12||12)+(m?":"+pad(m):"")+(h<12?" AM":" PM")};
const TZ=Intl.DateTimeFormat().resolvedOptions().timeZone||"";
const tzShort=(tz,day)=>{try{return new Intl.DateTimeFormat("en-US",{timeZone:tz,timeZoneName:"short"}).formatToParts(new Date(day+"T18:00:00Z")).find(p=>p.type==="timeZoneName").value}catch{return""}};
const REP=[["","Doesn’t repeat"],["d","Every day"],["w","Every week"],["b","Every 2 weeks"],["m","Every month"],["y","Every year"]];
const COLS=[["pink","Pink"],["rose","Rose"],["gold","Gold"],["tan","Tan"],["black","Black"]];
let sel=now0(),mon=sel.slice(0,7),showDone=false,showPal=Acct.rd("desk-showpal",true),slide="";
let pal=Acct.rd("desk-pal",null),palAt=0,inv=[],sv=Acct.rd("desk-sv",0),ready2=Acct.rd("desk-planner-ok",false),oldServer=false;
const palOk=()=>pal&&Acct.session&&pal.me===norm(Acct.session.user)?pal:null;
async function loadPal(force){if(!Acct.session||(!force&&Date.now()-palAt<45000))return;palAt=Date.now();
 try{const r=await Acct.call("/desk/partner");ready2=true;oldServer=false;sv=r.v||1;Acct.wr("desk-sv",sv);Acct.wr("desk-planner-ok",true);pal={me:norm(Acct.session.user),name:(r.name||"").replace(/^./,c=>c.toUpperCase()),ev:r.events||[]};inv=r.incoming||[];Acct.wr("desk-pal",pal)}
 catch(e){if(e.status===404)oldServer=true;else return}
 if(/^(planner|social)?$/.test(route())){still=true;render()}}
function starts(e,n){ // does a copy of this event begin on day n?
 const s=dn(e.day);if(n<s||(e.un&&e.rep&&n>dn(e.un)))return false;if(n===s)return true;const k=n-s;
 if(e.rep==="d")return true;if(e.rep==="w")return k%7===0;if(e.rep==="b")return k%14===0;
 if(e.rep==="m"||e.rep==="y"){const a=new Date(s*864e5),b=new Date(n*864e5);if(e.rep==="y"&&a.getUTCMonth()!==b.getUTCMonth())return false;const last=new Date(Date.UTC(b.getUTCFullYear(),b.getUTCMonth()+1,0)).getUTCDate();return b.getUTCDate()===Math.min(a.getUTCDate(),last)}
 return false}
const spanOf=e=>e.end&&e.end>e.day?Math.min(60,dn(e.end)-dn(e.day)):0;
function onDay(day){const n=dn(day),out=[],P=palOk();
 const scan=(e,his)=>{const L=spanOf(e);for(let i=0;i<=L;i++)if(starts(e,n-i)){out.push({e,his,part:L?i+1:0,len:L+1});break}};
 of("ev").forEach(e=>scan(e,""));if(P&&P.name&&showPal)P.ev.forEach(e=>scan(e,P.name));
 return out.sort((a,b)=>(a.part>1||!a.e.tm?"":a.e.tm).localeCompare(b.part>1||!b.e.tm?"":b.e.tm)||a.e.t.localeCompare(b.e.t))}
const todosOn=day=>of("todo").filter(t=>!t.done&&t.day===day);
const when=o=>{const e=o.e;if(!e.tm||o.part>1)return o.len>1?"Day "+o.part+" of "+o.len:"All day";const z=o.his&&e.tz&&e.tz!==TZ?tzShort(e.tz,e.day):"";return fmtT(e.tm)+(e.te&&o.len===1?" to "+fmtT(e.te):"")+(z&&z!==tzShort(TZ,e.day)?" "+z:"")};
const evRow=o=>'<li><'+(o.his?'div':'button data-ev="'+esc(o.e.id)+'"')+' class="er'+(o.his?" his":"")+'"><i class="dotc c-'+esc(o.e.col||"pink")+'"></i><span><b>'+esc(o.e.t)+"</b><small>"+esc(when(o))+(o.his?" · "+esc(o.his):o.e.sh?" · Shared":"")+"</small>"+(o.e.note?'<small class="nt">'+esc(o.e.note)+"</small>":"")+"</span></"+(o.his?"div":"button")+"></li>";
const CHECK='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>';
function due(t){if(!t.day)return"";const k=dn(t.day)-dn(now0());return k===0?"Today":k===1?"Tomorrow":k===-1?"Yesterday":fmtD(t.day,{month:"short",day:"numeric",weekday:k>0&&k<7?"short":undefined})}
const tdRow=t=>'<li class="td'+(t.done?" done":"")+'" data-row="'+esc(t.id)+'"><button class="ck" role="checkbox" aria-checked="'+!!t.done+'" data-ck="'+esc(t.id)+'" aria-label="'+esc(t.t)+'">'+CHECK+'</button><button class="tt" data-td="'+esc(t.id)+'"><span>'+esc(t.t)+"</span>"+(t.day&&!t.done?'<small'+(t.day<now0()?' class="late"':"")+">"+due(t)+"</small>":"")+"</button></li>";
function monthHtml(){const first=mon+"-01",f=dn(first),lead=new Date(f*864e5).getUTCDay(),[y,m]=mon.split("-").map(Number),len=new Date(Date.UTC(y,m,0)).getUTCDate(),rows=Math.ceil((lead+len)/7),T=now0();let h="";
 for(let i=0;i<rows*7;i++){const d=ds(f-lead+i),out=d.slice(0,7)!==mon,a=onDay(d),td=todosOn(d).length,n=a.length+td;
  h+='<button class="dy'+(out?" out":"")+(d===T?" now":"")+'" data-day="'+d+'" aria-pressed="'+(d===sel)+'" aria-label="'+fmtD(d,{weekday:"long",month:"long",day:"numeric"})+(n?", "+plural(n,"thing"):"")+'"><span class="num">'+(+d.slice(8))+'</span><span class="dots" aria-hidden="true">'+a.slice(0,3).map(o=>'<i class="c-'+esc(o.e.col||"pink")+(o.his?" his":"")+'"></i>').join("")+(td&&a.length<4?'<i class="tdm"></i>':"")+'</span><span class="chs" aria-hidden="true">'+a.slice(0,2).map(o=>'<i class="ch c-'+esc(o.e.col||"pink")+(o.his?" his":"")+'">'+esc(o.e.t)+"</i>").join("")+(a.length>2?'<i class="more">'+(a.length-2)+" more</i>":"")+"</span></button>"}
 return h}
function planner(app,f){const P=palOk(),keep=$("#tdn")?$("#tdn").value:"",foc=document.activeElement&&document.activeElement.id==="tdn",a=onDay(sel),T=now0();
 const all=of("todo"),open_=all.filter(t=>!t.done).sort((x,y)=>(x.day||"9999").localeCompare(y.day||"9999")||x.added-y.added),done=all.filter(t=>t.done).sort((x,y)=>y.dn-x.dn).slice(0,60),g=[["",open_.filter(t=>t.day&&t.day<=T)],["Coming up",open_.filter(t=>t.day>T)],["Whenever",open_.filter(t=>!t.day)]].filter(x=>x[1].length);
 if(g.length&&g[0][0]==="")g[0][0]=g[0][1].every(t=>t.day===T)?"Today":"Today and overdue";
 const tdd=todosOn(sel);
 app.innerHTML=head(f,(P&&P.name?'<button class="btn" data-p="pal" aria-pressed="'+showPal+'">'+(showPal?"Showing ":"Show ")+esc(P.name)+"</button>":'<button class="btn" data-p="link">Share calendar</button>')+'<button class="btn pri" data-p="add">Add event</button>')
 +(oldServer?'<p class="note2">The planner isn’t switched on at the server yet, so adding is paused to keep anything from getting lost.</p>':"")
 +(inv.length&&!(P&&P.name)?'<div class="note2 row2"><span>'+esc(inv[0])+' wants to link calendars.</span><button class="btn sm" data-p="accept">Accept</button></div>':"")
 +'<div class="plan"><section class="cal" aria-label="Calendar"><div class="calh"><h2 aria-live="polite">'+fmtD(mon+"-01",{month:"long",year:"numeric"})+'</h2><span>'+(mon!==T.slice(0,7)||sel!==T?'<button class="btn sm txt" data-p="today">Today</button>':"")+'<button class="arw" data-p="prev" aria-label="Previous month">‹</button><button class="arw" data-p="next" aria-label="Next month">›</button></span></div><div class="dows" aria-hidden="true">'+["S","M","T","W","T","F","S"].map(x=>"<span>"+x+"</span>").join("")+'</div><div class="days '+slide+'" id="days">'+monthHtml()+'</div></section>'
 +'<section class="dayp" aria-label="Selected day"><h2>'+(sel===T?"Today, ":"")+fmtD(sel,{weekday:sel===T?undefined:"long",month:"long",day:"numeric"})+'</h2>'+(a.length||tdd.length?'<ul class="evs">'+a.map(evRow).join("")+"</ul>"+(tdd.length?'<ul class="tds">'+tdd.map(tdRow).join("")+"</ul>":""):'<p class="mute">Nothing planned.</p>')+'<button class="btn sm" data-p="add">Add something</button></section></div>'
 +'<section class="todo" aria-label="To-do list"><h2>To-do</h2><form class="addbar" id="tdf"><input id="tdn" maxlength="150" autocomplete="off" placeholder="What needs doing?" aria-label="New to-do"><button class="btn pri">Add</button></form>'
 +(g.length?g.map(([h,l])=>'<h3>'+h+'</h3><ul class="tds">'+l.map(tdRow).join("")+"</ul>").join(""):'<p class="mute">'+(done.length?"All done. Look at you!":"Your list is empty.")+"</p>")
 +(done.length?'<button class="btn sm txt" style="margin:14px 0 0 -10px" data-p="done" aria-expanded="'+showDone+'">'+(showDone?"Hide finished":"Show finished ("+done.length+")")+"</button>"+(showDone?'<ul class="tds">'+done.map(tdRow).join("")+"</ul>":""):"")+"</section>";
 slide="";if(keep||foc){const i=$("#tdn");i.value=keep;if(foc)i.focus()}loadPal()}
// what the home screen shows for today
function todayStrip(){const T=now0(),a=onDay(T),t=of("todo").filter(x=>!x.done&&x.day&&x.day<=T);const po=of("post").filter(p=>p.st!=="posted"&&p.day&&p.day===T);if(!a.length&&!t.length&&!po.length)return"";const L=[...po.map(p=>[p.t,"To post"+(p.tm?" at "+fmtT(p.tm):"")]),...a.map(o=>[o.e.t,when(o)+(o.his?" · "+o.his:"")]),...t.map(x=>[x.t,x.day<T?"Overdue":"To-do"])];
 return'<a class="tday" href="#/planner" data-f="planner" aria-label="Today, open planner"><b>Today</b><span>'+L.slice(0,3).map(([x,y])=>"<span>"+esc(x)+" <small>"+esc(y)+"</small></span>").join("")+(L.length>3?"<small>and "+(L.length-3)+" more</small>":"")+"</span></a>"}
const canAdd=()=>{if(ready2&&!oldServer)return true;toast(oldServer?"The planner isn’t switched on at the server yet":"Connect to the internet once to start your planner");loadPal(true);return false};
const sw=(id,l,on)=>'<label class="sw"><span>'+l+'</span><input type="checkbox" role="switch" id="'+id+'"'+(on?" checked":"")+"></label>";
function evSheet(x){const P=palOk(),who=P&&P.name,d=x||{t:"",day:sel,end:"",tm:"",te:"",rep:"",un:"",col:Acct.rd("desk-col","pink"),note:"",sh:who&&Acct.rd("desk-sh",false)?1:0};let c=d.col||"pink";
 open("<h2>"+(x?"Edit event":"New event")+'</h2><form id="ef">'+fl("What’s happening?",'<input id="et" maxlength="150" value="'+esc(d.t)+'">')+sw("eall","All day",!d.tm)
 +'<div class="two">'+fl("Starts",'<input id="ed" type="date" required value="'+d.day+'">')+fl("Ends",'<input id="ee" type="date" value="'+(d.end||d.day)+'">')+'</div><div class="two" id="ehr">'+fl("From",'<input id="em" type="time" value="'+(d.tm||"12:00")+'">')+fl("To (optional)",'<input id="en" type="time" value="'+d.te+'">')+"</div>"
 +'<div class="two">'+fl("Repeat",'<select id="er">'+REP.map(([v,l])=>'<option value="'+v+'"'+(v===d.rep?" selected":"")+">"+l+"</option>").join("")+"</select>")+'<div id="euw">'+fl("Until (optional)",'<input id="eu" type="date" value="'+d.un+'">')+"</div></div>"
 +'<div class="opts" role="group" aria-label="Color">'+COLS.map(([v,l])=>'<button type="button" class="cdot c-'+v+'" data-c="'+v+'" aria-pressed="'+(v===c)+'" aria-label="'+l+'" title="'+l+'"></button>').join("")+"</div>"+fl("Note (optional)",'<textarea id="eo" rows="2" maxlength="400">'+esc(d.note)+"</textarea>")+(who?sw("es","Share with "+esc(who),d.sh):"")
 +'<p class="err" id="eerr" role="alert"></p><div class="foot">'+(x?'<button type="button" class="btn txt bad" id="edel">Delete</button>':"")+'<span class="gap"></span><button type="button" class="btn txt" data-x>Cancel</button><button class="btn pri">Save</button></div></form>',"Event");
 const upd=()=>{$("#ehr").hidden=$("#eall").checked;$("#euw").style.visibility=$("#er").value?"":"hidden"};upd();$("#eall").onchange=$("#er").onchange=upd;let ld=d.day;
 $("#ed").onchange=e=>{const v=e.target.value,en=$("#ee");if(!v)return;if(en.value)en.value=ds(dn(en.value)+dn(v)-dn(ld));ld=v};
 $$("[data-c]").forEach(b=>b.onclick=()=>{c=b.dataset.c;$$("[data-c]").forEach(z=>z.setAttribute("aria-pressed",z===b))});if(!x)$("#et").focus();
 if(x)confirmBtn($("#edel"),()=>{sheet.close();col.remove(x.id);toast(x.rep?"Every one was deleted":"Deleted")});
 $("#ef").onsubmit=e=>{e.preventDefault();const E=t=>{$("#eerr").textContent=t},t=$("#et").value.trim(),day=$("#ed").value,end=$("#ee").value,all=$("#eall").checked,tm=all?"":$("#em").value,te=all?"":$("#en").value,rep=$("#er").value,un=rep?$("#eu").value:"";
  if(!t)return E("Give it a name first.");if(!day)return E("Pick a day.");if(end&&end<day)return E("It can’t end before it starts.");if(!all&&!tm)return E("Pick a time, or switch on All day.");if(te&&te<=tm&&(!end||end===day))return E("The end time is before the start time.");if(un&&un<day)return E("The repeat ends before it starts.");
  const sh=$("#es")?($("#es").checked?1:0):d.sh||0;Acct.wr("desk-col",c);if($("#es"))Acct.wr("desk-sh",!!sh);sheet.close();sel=day;mon=day.slice(0,7);
  col.put({...(x||{added:Date.now()}),k:"ev",t,day,end:end===day?"":end,tm,te,rep,un,col:c,note:$("#eo").value.trim(),sh,tz:x&&x.tz&&x.tm===tm?x.tz:TZ});toast(x?"Saved":"Added to your calendar")}}
function tdSheet(t){open('<h2>To-do</h2><form id="tf">'+fl("What needs doing?",'<input id="tx" maxlength="150" value="'+esc(t.t)+'">')+fl("Due (optional)",'<input id="ty" type="date" value="'+t.day+'">')+'<div class="foot"><button type="button" class="btn txt bad" id="tz">Delete</button><span class="gap"></span><button type="button" class="btn txt" data-x>Cancel</button><button class="btn pri">Save</button></div></form>',"To-do");
 confirmBtn($("#tz"),()=>{sheet.close();col.remove(t.id)});$("#tf").onsubmit=e=>{e.preventDefault();const v=$("#tx").value.trim();if(!v)return;const day=$("#ty").value;sheet.close();col.patch(t.id,{t:v,day})}}
function linkSheet(){open('<h2>Share calendar</h2><p class="mute" style="margin-bottom:16px;font-size:16px">Link with one person by their username here. They only see events you choose to share, and you see theirs. The same link is used by the Us, Anime, and Pet apps.</p><form id="kf">'+fl("Their username",'<input id="ku" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="30">')+'<p class="err" id="kerr" role="alert"></p><div class="foot"><span class="gap"></span><button type="button" class="btn txt" data-x>Cancel</button><button class="btn pri">Send invite</button></div></form>',"Share calendar");
 $("#kf").onsubmit=async e=>{e.preventDefault();const u=$("#ku").value.trim();if(!u)return;try{const r=await Acct.call("/together/invite",{user:u});sheet.close();toast(r.linked?"You’re linked!":"Invite sent. They can accept it in their Planner.");loadPal(true)}catch(x){if($("#kerr"))$("#kerr").textContent=x.message}}}
function move(n){const[y,m]=mon.split("-").map(Number),d=new Date(Date.UTC(y,m-1+n,1));mon=d.toISOString().slice(0,7);sel=mon===now0().slice(0,7)?now0():mon+"-01";slide=n>0?"sl-n":"sl-p";still=true;render()}
const PA={add:()=>canAdd()&&evSheet(),prev:()=>move(-1),next:()=>move(1),today:()=>{sel=now0();mon=sel.slice(0,7);still=true;render()},done:()=>{showDone=!showDone;still=true;render()},pal:()=>{showPal=!showPal;Acct.wr("desk-showpal",showPal);still=true;render()},link:linkSheet,
 accept:async()=>{try{await Acct.call("/together/accept",{user:inv[0]});inv=[];toast("You’re linked!");loadPal(true)}catch(e){toast(e.message)}}};
$("#app").addEventListener("click",e=>{const t=e.target.closest("[data-p],[data-day],[data-ev],[data-ck],[data-td]");if(!t||e.target.closest("[data-f]"))return;const d=t.dataset;
 if(d.p)return PA[d.p]();
 if(d.day){const again=d.day===sel;sel=d.day;mon=sel.slice(0,7);still=true;render();if(again&&matchMedia("(min-width:901px)").matches&&canAdd())evSheet();else document.querySelector('[data-day="'+sel+'"]')?.focus({preventScroll:true});return}
 if(d.ev)return evSheet(col.get(d.ev));if(d.td)return tdSheet(col.get(d.td));
 if(d.ck){const x=col.get(d.ck);if(!x)return;const on=!x.done;if(on){const r=t.getBoundingClientRect();sparkle(r.left+14,r.top+14,10);$$('[data-row="'+d.ck+'"]').forEach(r=>r.classList.add("done"))}setTimeout(()=>col.patch(x.id,{done:on?1:0,dn:on?Date.now():0}),on&&!calm()?420:0)}});
$("#app").addEventListener("submit",e=>{if(e.target.id!=="tdf")return;e.preventDefault();const i=$("#tdn"),t=i.value.trim();if(!t||!canAdd())return;i.value="";i.focus();col.put({k:"todo",t,day:"",done:0,dn:0,added:Date.now()})});
let tx0=null;$("#app").addEventListener("touchstart",e=>{tx0=e.target.closest("#days")&&e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
$("#app").addEventListener("touchend",e=>{if(!tx0)return;const x=e.changedTouches[0].clientX-tx0[0],y=e.changedTouches[0].clientY-tx0[1];tx0=null;if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)*2)move(x<0?1:-1)},{passive:true});
setInterval(()=>{if(document.visibilityState==="visible"&&route()==="planner"&&!sheet.open)loadPal()},60000);
