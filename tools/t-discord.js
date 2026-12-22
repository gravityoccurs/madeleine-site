/* Discord tools: timestamp maker and message/embed builder. Runs in the browser; nothing is sent anywhere unless you press Send. */
(function(){
const T=Tools.T;
const {h,icon}=T;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- time helpers ---------- */
const localTz=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}catch{return"UTC"}};
function tzOffset(tz,ms){ // minutes-as-ms the zone is ahead of UTC at that instant
 const p={};for(const x of new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric"}).formatToParts(new Date(ms)))p[x.type]=+x.value;
 return Date.UTC(p.year,p.month-1,p.day,p.hour%24,p.minute,p.second)-Math.floor(ms/1000)*1000}
function zonedToMs(y,mo,d,hh,mi,tz){const g=Date.UTC(y,mo-1,d,hh,mi);const o1=tzOffset(tz,g);let t=g-o1;const o2=tzOffset(tz,t);if(o2!==o1)t=g-o2;return t}
function msToZoned(ms,tz){const p={};for(const x of new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(new Date(ms)))p[x.type]=x.value;return{date:p.year+"-"+p.month+"-"+p.day,time:(p.hour==="24"?"00":p.hour)+":"+p.minute}}
const REL=(()=>{try{return new Intl.RelativeTimeFormat("en",{numeric:"auto"})}catch{return null}})();
function relative(ms,now=Date.now()){const s=Math.round((ms-now)/1000),a=Math.abs(s);if(!REL)return s<0?"in the past":"in the future";
 const U=[["year",31536000],["month",2592000],["day",86400],["hour",3600],["minute",60],["second",1]];for(const[u,n]of U)if(a>=n||u==="second")return REL.format(Math.round(s/n),u)}
const FMT={
 t:["Short time",{timeStyle:"short"}],T:["Long time",{timeStyle:"medium"}],d:["Short date",{dateStyle:"short"}],D:["Long date",{dateStyle:"long"}],
 f:["Short date and time",{dateStyle:"long",timeStyle:"short"}],F:["Full date and time",{dateStyle:"full",timeStyle:"short"}]};
function fmtTs(sec,style){const ms=sec*1000;if(style==="R")return relative(ms);const o=FMT[style]||FMT.f;try{return new Intl.DateTimeFormat("en-US",o[1]).format(new Date(ms))}catch{return""}}
T.discordTs=fmtTs;

const COMMON=["UTC","America/New_York","America/Chicago","America/Denver","America/Los_Angeles","America/Phoenix","America/Anchorage","Pacific/Honolulu","America/Toronto","America/Mexico_City","America/Sao_Paulo","Europe/London","Europe/Paris","Europe/Berlin","Europe/Madrid","Europe/Moscow","Asia/Dubai","Asia/Kolkata","Asia/Bangkok","Asia/Shanghai","Asia/Tokyo","Asia/Seoul","Australia/Sydney","Pacific/Auckland"];
const allZones=()=>{let z=[];try{z=Intl.supportedValuesOf("timeZone")}catch{}const l=localTz();return[...new Set([l,...COMMON,...z])]};

/* ---------- Timestamp maker ---------- */
Tools.add({id:"dtime",cat:"discord",name:"Discord timestamps",desc:"Pick a date and time, and get codes that show in everyone's own time zone.",icon:"clock",color:"#7289da",kw:"discord timestamp time unix epoch relative countdown t:",
render(root,ctx){
 const tzs=allZones(),now=new Date(),st={tz:localTz()};
 const d0=msToZoned(Math.ceil(now.getTime()/1800000)*1800000,st.tz);
 const date=h("input",{type:"date",value:d0.date,oninput:run}),time=h("input",{type:"time",value:d0.time,oninput:run});
 const tz=T.sel(tzs.map(z=>[z,z===st.tz?"Your time zone ("+z+")":z]),st.tz,v=>{st.tz=v;run()});
 const unixBox=h("input",{type:"text",class:"mono",readonly:true}),paste=h("input",{type:"text",placeholder:"Paste a code like <t:1766426400:F> or a Unix number",oninput:read});
 const rows=h("div",{class:"stack"}),msg=h("p",{class:"note"});
 let sec=0,timer=0;
 function quick(label,fn){return h("button",{class:"btn sm",type:"button",onclick:()=>{const v=msToZoned(fn(Date.now()),st.tz);date.value=v.date;time.value=v.time;run()}},label)}
 function run(){
  const[y,m,d]=(date.value||"").split("-").map(Number),[hh,mi]=(time.value||"").split(":").map(Number);
  if(!y||!m||!d||isNaN(hh)||isNaN(mi)){msg.textContent="Pick a date and a time.";msg.className="note badc";rows.replaceChildren();unixBox.value="";return}
  msg.textContent="Everyone who reads it sees it in their own time zone. The examples below use yours.";msg.className="note";
  sec=Math.floor(zonedToMs(y,m,d,hh,mi,st.tz)/1000);unixBox.value=String(sec);
  const order=["t","T","d","D","f","F","R"],names={...Object.fromEntries(Object.entries(FMT).map(([k,v])=>[k,v[0]])),R:"Relative"};
  rows.replaceChildren(...order.map(k=>{const code="<t:"+sec+":"+k+">";
   return h("div",{class:"panel tsrow",style:{padding:"12px 14px",marginBottom:"0"}},h("div",{class:"tsx"},h("b",{},fmtTs(sec,k)),h("small",{},names[k])),h("code",{class:"tscode"},code),T.copyBtn(()=>code))}));
 }
 function read(){const s=paste.value.trim();const m=/^<t:(-?\d{1,14})(?::[tTdDfFR])?>$/.exec(s)||/^(-?\d{1,14})$/.exec(s);if(!m)return;let n=+m[1];if(Math.abs(n)>=1e11)n=Math.floor(n/1000);const v=msToZoned(n*1000,st.tz);date.value=v.date;time.value=v.time;run()}
 root.append(T.panel("When",h("div",{class:"grid3"},T.field("Date",date),T.field("Time",time),T.field("Time zone",tz)),
   h("div",{class:"rowf",style:{marginTop:"10px"}},quick("Now",n=>n),quick("In 1 hour",n=>n+3600000),quick("Tonight, 8 PM",n=>{const v=msToZoned(n,st.tz),[y,m,d]=v.date.split("-").map(Number);let t=zonedToMs(y,m,d,20,0,st.tz);if(t<=n)t+=86400000;return t}),quick("Tomorrow, 12 PM",n=>{const v=msToZoned(n+86400000,st.tz),[y,m,d]=v.date.split("-").map(Number);return zonedToMs(y,m,d,12,0,st.tz)}))),
  msg,rows,T.panel("Unix time",h("div",{class:"rowf"},h("div",{class:"grow"},unixBox),T.copyBtn(()=>unixBox.value,"Copy number"))),
  T.panel("Read a code back",h("p",{class:"note"},"Paste a Discord timestamp or Unix number to see what time it means."),paste));
 run();timer=setInterval(()=>{const r=rows.querySelectorAll(".tsrow");if(r.length===7)r[6].querySelector("b").textContent=fmtTs(sec,"R")},30000);ctx.cleanup(()=>clearInterval(timer));
}});

/* ---------- Message and embed builder ---------- */
const LIM={title:256,desc:4096,fname:256,fval:1024,fields:25,author:256,footer:2048,content:2000,embeds:10,total:6000};
const blank=()=>({title:"",url:"",desc:"",color:"#5865f2",useColor:true,authorName:"",authorIcon:"",authorUrl:"",thumb:"",image:"",footerText:"",footerIcon:"",ts:"",fields:[]});
const KEY="tools-discord-draft",HOOK="tools-discord-hook";
const isUrl=s=>/^https?:\/\/\S+$/i.test(s||"");
function toPayload(st){
 const embeds=st.embeds.map(e=>{const o={};
  if(e.title)o.title=e.title;if(e.url&&isUrl(e.url))o.url=e.url;if(e.desc)o.description=e.desc;if(e.useColor&&/^#[0-9a-f]{6}$/i.test(e.color))o.color=parseInt(e.color.slice(1),16);
  if(e.authorName){o.author={name:e.authorName};if(isUrl(e.authorIcon))o.author.icon_url=e.authorIcon;if(isUrl(e.authorUrl))o.author.url=e.authorUrl}
  if(isUrl(e.thumb))o.thumbnail={url:e.thumb};if(isUrl(e.image))o.image={url:e.image};
  if(e.footerText){o.footer={text:e.footerText};if(isUrl(e.footerIcon))o.footer.icon_url=e.footerIcon}
  if(e.ts)o.timestamp=e.ts==="now"?new Date().toISOString():e.ts;
  const f=e.fields.filter(x=>x.n&&x.v).map(x=>({name:x.n,value:x.v,...(x.i?{inline:true}:{})}));if(f.length)o.fields=f;
  return Object.keys(o).length?o:null}).filter(Boolean);
 const p={};if(st.content)p.content=st.content;if(st.username)p.username=st.username;if(isUrl(st.avatar))p.avatar_url=st.avatar;if(embeds.length)p.embeds=embeds;return p}
function fromPayload(p){const st={content:"",username:"",avatar:"",embeds:[]};if(typeof p!=="object"||!p)throw 0;if(Array.isArray(p.embeds)===false&&p.embed)p.embeds=[p.embed];
 st.content=String(p.content||"");st.username=String(p.username||"");st.avatar=String(p.avatar_url||"");
 for(const o of(p.embeds||[]).slice(0,LIM.embeds)){const e=blank();e.title=String(o.title||"");e.url=String(o.url||"");e.desc=String(o.description||"");
  if(typeof o.color==="number"){e.color="#"+o.color.toString(16).padStart(6,"0");e.useColor=true}else e.useColor=false;
  const a=o.author||{};e.authorName=String(a.name||"");e.authorIcon=String(a.icon_url||"");e.authorUrl=String(a.url||"");
  e.thumb=String((o.thumbnail||{}).url||"");e.image=String((o.image||{}).url||"");const f=o.footer||{};e.footerText=String(f.text||"");e.footerIcon=String(f.icon_url||"");
  e.ts=o.timestamp?String(o.timestamp):"";e.fields=(o.fields||[]).slice(0,LIM.fields).map(x=>({n:String(x.name||""),v:String(x.value||""),i:!!x.inline}));st.embeds.push(e)}
 return st}
function md(src,inEmbed){ // a small piece of Discord's text styling, enough to preview
 const keep=[];let s=esc(src).replace(/```(?:\w+\n)?([\s\S]*?)```/g,(_,c)=>{keep.push('<pre class="dpre">'+c.replace(/\n$/,"")+"</pre>");return"\u0000"+(keep.length-1)+"\u0000"})
  .replace(/`([^`\n]+)`/g,(_,c)=>{keep.push('<code class="dcode">'+c+"</code>");return"\u0000"+(keep.length-1)+"\u0000"});
 s=s.replace(/&lt;t:(-?\d{1,14})(?::([tTdDfFR]))?&gt;/g,(_,n,f)=>'<span class="dment">'+esc(fmtTs(+n,f||"f"))+"</span>")
  .replace(/&lt;@[!&]?\d+&gt;/g,'<span class="dment">@user</span>').replace(/&lt;#\d+&gt;/g,'<span class="dment">#channel</span>').replace(/&lt;a?:(\w+):\d+&gt;/g,":$1:")
  .replace(/@(everyone|here)\b/g,'<span class="dment">@$1</span>');
 if(inEmbed)s=s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
 s=s.replace(/\|\|([\s\S]+?)\|\|/g,'<span class="dspoil">$1</span>').replace(/\*\*([\s\S]+?)\*\*/g,"<b>$1</b>").replace(/__([\s\S]+?)__/g,"<u>$1</u>").replace(/~~([\s\S]+?)~~/g,"<s>$1</s>")
  .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\*)/g,"$1<i>$2</i>").replace(/(^|[^\w_])_([^_\n]+)_(?![\w_])/g,"$1<i>$2</i>")
  .replace(/^&gt; (.*)$/gm,'<span class="dquote">$1</span>').replace(/^#{1,3} (.*)$/gm,"<b class=\"dh\">$1</b>").replace(/\n/g,"<br>");
 return s.replace(/\u0000(\d+)\u0000/g,(_,i)=>keep[+i])}
const initials=n=>(n||"B").trim().slice(0,1).toUpperCase();
function previewEmbed(e,i){
 let h2='<div class="demb" style="--ec:'+(e.useColor?esc(e.color):"#4f545c")+'"><div class="demain">';
 if(e.authorName)h2+='<div class="dea">'+(isUrl(e.authorIcon)?'<img src="'+esc(e.authorIcon)+'" alt="">':"")+"<span>"+esc(e.authorName)+"</span></div>";
 if(e.title)h2+='<div class="det">'+(isUrl(e.url)?'<a href="'+esc(e.url)+'" target="_blank" rel="noopener noreferrer">'+esc(e.title)+"</a>":esc(e.title))+"</div>";
 if(e.desc)h2+='<div class="ded">'+md(e.desc,true)+"</div>";
 const fs=e.fields.filter(x=>x.n||x.v);if(fs.length)h2+='<div class="def">'+fs.map(x=>'<div class="dfi'+(x.i?" inl":"")+'"><b>'+esc(x.n)+"</b><div>"+md(x.v,true)+"</div></div>").join("")+"</div>";
 if(isUrl(e.image))h2+='<img class="dei" src="'+esc(e.image)+'" alt="">';
 if(e.footerText||e.ts){const t=e.ts?(e.ts==="now"?new Date():new Date(e.ts)):null;h2+='<div class="dfo">'+(isUrl(e.footerIcon)?'<img src="'+esc(e.footerIcon)+'" alt="">':"")+"<span>"+esc([e.footerText,t&&!isNaN(t)?t.toLocaleString():""].filter(Boolean).join(" • "))+"</span></div>"}
 h2+="</div>"+(isUrl(e.thumb)?'<img class="deth" src="'+esc(e.thumb)+'" alt="">':"")+"</div>";return h2}
const TEMPLATES={
 "Announcement":{content:"",username:"",avatar:"",embeds:[{...blank(),title:"Big news",desc:"Write your announcement here.\n\n**Bold**, *italic*, and [links](https://example.com) work.",color:"#f97316",footerText:"Posted by the team"}]},
 "Event":()=>{const d=new Date();d.setDate(d.getDate()+((6-d.getDay()+7)%7||7));d.setHours(20,0,0,0);const n=Math.floor(d/1000);return{content:"@everyone",username:"",avatar:"",embeds:[{...blank(),title:"Movie night",desc:"Join us for a watch party.",color:"#5865f2",fields:[{n:"When",v:"<t:"+n+":F>\n(<t:"+n+":R>)",i:false},{n:"Where",v:"Voice channel",i:true},{n:"What",v:"To be voted on",i:true}]}]}},
 "Rules":{content:"",username:"",avatar:"",embeds:[{...blank(),title:"Server rules",desc:"**1.** Be kind.\n**2.** No spam.\n**3.** Keep topics in the right channels.",color:"#ef4444"}]}};
Tools.add({id:"dembed",cat:"discord",name:"Discord message builder",desc:"Build a message with embeds, see a preview, and copy the code or send it to a webhook.",icon:"code",color:"#5865f2",kw:"discord embed webhook message json bot rich",
render(root,ctx){
 const saved=T.store.get(KEY,null);let st;
 st={content:"",username:"",avatar:"",embeds:[blank()],...(saved&&Array.isArray(saved.embeds)&&saved.embeds.length?{content:saved.content||"",username:saved.username||"",avatar:saved.avatar||"",embeds:saved.embeds.map(e=>({...blank(),...e,fields:Array.isArray(e.fields)?e.fields:[]}))}:{})};
 let cur=0;const form=h("div",{class:"stack"}),prev=h("div",{class:"dprev"}),json=h("textarea",{readonly:true,rows:10}),warn=h("p",{class:"note"}),tabsHost=h("div");
 const persist=()=>T.store.set(KEY,st);
 const live=()=>{persist();renderPrev();renderJson()};
 function bind(o,k,el,type){el.value=o[k]??"";el.addEventListener("input",()=>{o[k]=el.value;live()});return el}
 const tx=(o,k,ph,max)=>bind(o,k,h("input",{type:"text",placeholder:ph||"",maxlength:max||null}));
 const ta=(o,k,ph,max,rows)=>{const e=h("textarea",{placeholder:ph||"",maxlength:max||null,rows:rows||4,style:{minHeight:"90px"}});return bind(o,k,e)};
 function renderPrev(){
  const name=st.username||"Webhook",p=toPayload(st);
  prev.innerHTML='<div class="dmsg"><div class="dav">'+(isUrl(st.avatar)?'<img src="'+esc(st.avatar)+'" alt="">':esc(initials(name)))+'</div><div class="dbody"><div class="dwho"><b>'+esc(name)+'</b><span class="dbot">BOT</span><small>Today</small></div>'
   +(st.content?'<div class="dcont">'+md(st.content,false)+"</div>":"")+st.embeds.map((e,i)=>previewEmbed(e,i)).join("")+(!st.content&&!p.embeds?'<div class="dcont dmute">Nothing to show yet.</div>':"")+"</div></div>"}
 function checks(){const w=[];if(st.content.length>LIM.content)w.push("The message text is over "+LIM.content+" characters.");
  let total=0;st.embeds.forEach((e,i)=>{const n="Embed "+(i+1)+": ";total+=e.title.length+e.desc.length+e.authorName.length+e.footerText.length+e.fields.reduce((a,x)=>a+x.n.length+x.v.length,0);
   if(e.title.length>LIM.title)w.push(n+"title is over "+LIM.title+".");if(e.desc.length>LIM.desc)w.push(n+"description is over "+LIM.desc+".");if(e.fields.length>LIM.fields)w.push(n+"more than "+LIM.fields+" fields.");
   e.fields.forEach((x,j)=>{if(x.n.length>LIM.fname)w.push(n+"field "+(j+1)+" name is too long.");if(x.v.length>LIM.fval)w.push(n+"field "+(j+1)+" value is over "+LIM.fval+".");if((x.n||x.v)&&!(x.n&&x.v))w.push(n+"field "+(j+1)+" needs both a name and a value, or it’s left out.")});
   if(e.footerText.length>LIM.footer)w.push(n+"footer is too long.");if(e.authorName.length>LIM.author)w.push(n+"author name is too long.");
   for(const[k,v]of[["link",e.url],["image",e.image],["thumbnail",e.thumb],["author icon",e.authorIcon],["footer icon",e.footerIcon],["author link",e.authorUrl]])if(v&&!isUrl(v))w.push(n+k+" must start with http:// or https://. It’s left out until it does.")});
  if(total>LIM.total)w.push("Embeds total "+total+" characters. Discord’s limit is "+LIM.total+" across a message.");
  const p=toPayload(st);if(!p.content&&!(p.embeds||[]).length)w.push("Add some text or an embed to send.");return w}
 function renderJson(){json.value=JSON.stringify(toPayload(st),null,2);const w=checks();warn.className="note "+(w.length?"badc":"good");warn.textContent=w.length?w.join(" "):"Looks good. Discord’s size limits are all fine."}
 function fieldRow(e,f,j){
  const n=tx(f,"n","Field name",LIM.fname),v=h("textarea",{placeholder:"Value",rows:2,maxlength:LIM.fval,style:{minHeight:"64px"}});bind(f,"v",v);
  const inl=h("input",{type:"checkbox",checked:!!f.i,onchange:()=>{f.i=inl.checked;live()}});
  const mv=(d)=>h("button",{class:"btn sm sq",type:"button","aria-label":d<0?"Move up":"Move down",onclick:()=>{const a=e.fields,k=j+d;if(k<0||k>=a.length)return;[a[j],a[k]]=[a[k],a[j]];drawForm();live()}},d<0?"↑":"↓");
  return h("div",{class:"panel",style:{padding:"12px",marginBottom:"0"}},h("div",{class:"stack"},n,v,h("div",{class:"rowf"},h("label",{class:"chk"},inl," Side by side"),h("span",{style:{flex:"1"}}),mv(-1),mv(1),h("button",{class:"btn sm danger",type:"button",onclick:()=>{e.fields.splice(j,1);drawForm();live()}},"Remove"))))}
 function drawTabs(){const s=T.seg(st.embeds.map((_,i)=>[String(i),"Embed "+(i+1)]),String(cur),v=>{cur=+v;drawForm()});
  tabsHost.replaceChildren(h("div",{class:"rowf"},s.el,h("button",{class:"btn sm",type:"button",disabled:st.embeds.length>=LIM.embeds,onclick:()=>{st.embeds.push(blank());cur=st.embeds.length-1;drawTabs();drawForm();live()}},"+ Add embed"),h("button",{class:"btn sm danger",type:"button",disabled:st.embeds.length<=1&&!st.embeds[0].title&&!st.embeds[0].desc,onclick:()=>{if(st.embeds.length>1){st.embeds.splice(cur,1);cur=Math.max(0,cur-1)}else st.embeds[0]=blank();drawTabs();drawForm();live()}},st.embeds.length>1?"Remove this embed":"Clear embed")))}
 function drawForm(){
  const e=st.embeds[cur];
  const col=h("input",{type:"color",value:/^#[0-9a-f]{6}$/i.test(e.color)?e.color:"#5865f2",oninput:()=>{e.color=col.value;e.useColor=true;live()}});
  const tsSel=T.sel([["","No time"],["now","Time you send it"],["custom","A set time"]],e.ts===""?"":e.ts==="now"?"now":"custom",v=>{e.ts=v===""?"":v==="now"?"now":new Date().toISOString();drawForm();live()});
  const tsIn=e.ts&&e.ts!=="now"?h("input",{type:"datetime-local",value:(()=>{try{const d=new Date(e.ts);const z=new Date(d.getTime()-d.getTimezoneOffset()*60000);return z.toISOString().slice(0,16)}catch{return""}})(),oninput:ev=>{const d=new Date(ev.target.value);if(!isNaN(d)){e.ts=d.toISOString();live()}}}):null;
  form.replaceChildren(
   T.panel("Message",T.field("Text above the embeds",ta(st,"content","Hello! (this is the normal message text)",null,3)),
    h("div",{class:"grid2"},T.field("Sender name (webhook only)",tx(st,"username","Optional",80)),T.field("Sender picture link (webhook only)",tx(st,"avatar","https://"))),
    h("div",{class:"rowf"},T.sel([["","Start from a template…"],...Object.keys(TEMPLATES).map(k=>[k,k])],"",v=>{if(!v)return;const tp=TEMPLATES[v];st=JSON.parse(JSON.stringify(typeof tp==="function"?tp():tp));cur=0;drawTabs();drawForm();live()}),
     h("button",{class:"btn sm",type:"button",onclick:importJson},"Paste JSON…"),h("button",{class:"btn sm danger",type:"button",onclick:()=>{if(!confirm("Clear everything in the builder?"))return;st={content:"",username:"",avatar:"",embeds:[blank()]};cur=0;drawTabs();drawForm();live()}},"Start over"))),
   tabsHost,
   T.panel("Embed "+(cur+1),T.field("Title",tx(e,"title","Title",LIM.title)),T.field("Title link",tx(e,"url","https://")),T.field("Description (supports **bold**, *italic*, [links](https://…))",ta(e,"desc","",LIM.desc,5)),
    h("div",{class:"rowf"},h("label",{class:"f"},h("span",{},"Side color"),h("div",{class:"rowf"},col,h("label",{class:"chk"},h("input",{type:"checkbox",checked:!e.useColor,onchange:ev=>{e.useColor=!ev.target.checked;live()}})," No color")))),
    ),
   T.panel("Author",h("div",{class:"grid3"},T.field("Name",tx(e,"authorName","",LIM.author)),T.field("Icon link",tx(e,"authorIcon","https://")),T.field("Name link",tx(e,"authorUrl","https://")))),
   T.panel("Pictures",h("div",{class:"grid2"},T.field("Small picture, top right (link)",tx(e,"thumb","https://")),T.field("Big picture, bottom (link)",tx(e,"image","https://")))),
   T.panel("Fields ("+e.fields.length+"/"+LIM.fields+")",h("div",{class:"stack"},...e.fields.map((f,j)=>fieldRow(e,f,j)),h("div",{class:"rowf"},h("button",{class:"btn sm",type:"button",disabled:e.fields.length>=LIM.fields,onclick:()=>{e.fields.push({n:"",v:"",i:false});drawForm();live()}},"+ Add field")))),
   T.panel("Footer",h("div",{class:"grid3"},T.field("Text",tx(e,"footerText","",LIM.footer)),T.field("Icon link",tx(e,"footerIcon","https://")),T.field("Time",tsSel)),tsIn?T.field("Set time",tsIn):null))}
 function importJson(){const t=prompt("Paste a message’s JSON (the same format webhooks use):");if(!t)return;try{const o=JSON.parse(t);st=fromPayload(o.embeds||o.content!==undefined||o.username!==undefined?o:{embeds:[o]});if(!st.embeds.length)st.embeds=[blank()];cur=0;drawTabs();drawForm();live();T.toast("Loaded")}catch{T.toast("That isn’t valid JSON")}}
 // webhook
 const hook=h("input",{type:"text",placeholder:"https://discord.com/api/webhooks/…",autocomplete:"off",spellcheck:"false"}),remember=h("input",{type:"checkbox"}),res=h("p",{class:"note"});
 const savedHook=T.store.get(HOOK,"");if(savedHook){hook.value=savedHook;remember.checked=true}
 const HOOKRE=/^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+\/?$/;
 const send=h("button",{class:"btn pri",type:"button",onclick:async()=>{
  const url=hook.value.trim();res.className="note";if(!HOOKRE.test(url)){res.textContent="That doesn’t look like a Discord webhook link. In Discord: channel settings, Integrations, Webhooks, Copy Webhook URL.";res.classList.add("badc");return}
  const w=checks().filter(x=>!/left out/.test(x));if(w.length){res.textContent="Fix this first: "+w[0];res.classList.add("badc");return}
  if(remember.checked)T.store.set(HOOK,url);else T.store.set(HOOK,"");
  send.disabled=true;res.textContent="Sending…";
  try{const r=await fetch(url+"?wait=true",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(toPayload(st))});
   if(r.ok){res.textContent="Sent.";res.classList.add("good")}else{let m="";try{m=(await r.json()).message||""}catch{}res.textContent="Discord said no ("+r.status+")"+(m?": "+m:"")+".";res.classList.add("badc")}}
  catch{res.textContent="Couldn’t reach Discord. Check your internet and the link.";res.classList.add("badc")}
  send.disabled=false}},"Send message");
 root.append(h("div",{class:"grid2 dgrid"},h("div",{class:"stack"},form),h("div",{class:"stack dsticky"},T.panel("Preview",prev),T.panel("Check",warn),
  T.panel("Code",json,h("div",{class:"rowf",style:{marginTop:"8px"}},h("button",{class:"btn sm",type:"button",onclick:()=>T.copy(json.value)},"Copy code"))),
  T.panel("Send to a webhook (optional)",h("p",{class:"note"},"A webhook link lets this page post straight to one channel. Treat the link like a password: anyone with it can post to your channel. Nothing is sent until you press the button."),T.field("Webhook link",hook),h("label",{class:"chk"},remember," Remember it on this device only"),h("div",{class:"rowf"},send),res))));
 drawTabs();drawForm();renderPrev();renderJson();
}});
})();
