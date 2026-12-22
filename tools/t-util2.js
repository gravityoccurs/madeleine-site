/* Everyday tools, part 2: encode/decode, hashes, colors, dates and time zones, timers, random picks, percent and tip. */
(function(){
const T=Tools.T;
const {h,icon,toast}=T;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const rndInt=n=>{const a=new Uint32Array(1),lim=Math.floor(4294967296/n)*n;let x;do{crypto.getRandomValues(a);x=a[0]}while(x>=lim);return x%n};
const tabs=(opts,first,make)=>{ // simple tab host
 const body=h("div",{class:"stack"});let cur=first;
 const s=T.seg(opts,first,v=>{cur=v;draw()});
 function draw(){body.replaceChildren(make(cur))}
 draw();return[s.el,body];
};

/* ---------- Encode / decode ---------- */
const b64e=s=>{const b=new TextEncoder().encode(s);let r="";for(let i=0;i<b.length;i+=8192)r+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(r)};
const b64d=s=>{const r=atob(s.replace(/\s/g,"").replace(/-/g,"+").replace(/_/g,"/"));return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(r,c=>c.charCodeAt(0)))};
Tools.add({id:"encode",cat:"text",name:"Encode and decode",desc:"Base64, web addresses (URL), and HTML text, both directions.",icon:"link",color:"#4c9bff",kw:"base64 url encode decode percent html entities escape",
render(root){
 const o={kind:"b64",dir:"enc"};
 const kind=T.seg([["b64","Base64"],["url","URL"],["html","HTML"]],"b64",v=>{o.kind=v;run()});
 const dir=T.seg([["enc","Encode"],["dec","Decode"]],"enc",v=>{o.dir=v;run()});
 const inp=h("textarea",{placeholder:"Type or paste here",oninput:run}),out=h("textarea",{readonly:true,placeholder:"Result"});
 const err=h("p",{class:"note badc"});
 const html={enc:s=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),dec:s=>{const t=document.createElement("textarea");t.innerHTML=s;return t.value}};
 function run(){
  err.textContent="";
  try{out.value=o.kind==="b64"?(o.dir==="enc"?b64e(inp.value):b64d(inp.value)):o.kind==="url"?(o.dir==="enc"?encodeURIComponent(inp.value):decodeURIComponent(inp.value)):html[o.dir](inp.value)}
  catch{out.value="";err.textContent="That doesn't look like valid "+(o.kind==="b64"?"Base64":"encoded text")+"."}
 }
 root.append(T.panel("",h("div",{class:"rowf"},kind.el,dir.el)),T.panel("Input",inp),T.panel("Result",out,err),
  h("div",{class:"rowf"},h("button",{class:"btn pri",type:"button",onclick:()=>T.copy(out.value)},"Copy result"),h("button",{class:"btn",type:"button",onclick:()=>{inp.value=out.value;o.dir=o.dir==="enc"?"dec":"enc";dirSet();run()}},"Use result as input")));
 const dirSet=()=>dir.set(o.dir);
}});

/* ---------- Hash ---------- */
Tools.add({id:"hash",cat:"text",name:"Hash and checksum",desc:"Get SHA-256 and other fingerprints of text or a file, to check a download.",icon:"hash",color:"#a58bf0",kw:"sha256 sha1 sha512 checksum verify download md5 fingerprint",
render(root,ctx){
 const inp=h("textarea",{placeholder:"Type text, or drop a file below",oninput:()=>run(new TextEncoder().encode(inp.value))});
 const out=h("div",{class:"stack"}),cmp=h("input",{type:"text",placeholder:"Paste the hash you expect to compare",oninput:mark}),res=h("p",{class:"note"});
 let last={};
 const dz=T.drop({title:"Or drop a file",sub:"Stays on your device",small:true,multiple:false,onFiles:async fs=>{inp.value="";inp.placeholder=fs[0].name+" ("+T.bytes(fs[0].size)+")";run(new Uint8Array(await fs[0].arrayBuffer()))}});
 ctx.onPaste=fs=>dz.querySelector("input").dispatchEvent(new Event("change"));
 async function run(data){
  last={};out.replaceChildren();
  for(const a of["SHA-1","SHA-256","SHA-384","SHA-512"]){
   const d=await crypto.subtle.digest(a,data);const hex=[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join("");last[a]=hex;
   out.append(h("div",{class:"panel",style:{marginBottom:0,padding:"12px 14px"}},h("div",{class:"note"},a),h("div",{class:"out copyable",style:{border:0,boxShadow:"none",padding:"4px 0",background:"none"},title:"Tap to copy",onclick:()=>T.copy(hex)},hex)));
  }
  mark();
 }
 function mark(){
  const v=cmp.value.trim().toLowerCase();res.className="note";res.textContent="";if(!v)return;
  const m=Object.entries(last).find(([,x])=>x===v);
  if(m){res.textContent="✓ Match ("+m[0]+")";res.className="note good"}else if(Object.keys(last).length){res.textContent="✗ No match";res.className="note badc"}
 }
 root.append(T.panel("Text",inp),dz,out,T.panel("Check against a known hash",cmp,res));
 run(new Uint8Array());
}});

/* ---------- Color ---------- */
const hex2rgb=x=>{x=x.replace("#","");if(x.length===3)x=[...x].map(c=>c+c).join("");const n=parseInt(x,16);return[n>>16&255,n>>8&255,n&255]};
const rgb2hex=(r,g,b)=>"#"+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,"0")).join("");
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let hh=0,s=0;const l=(mx+mn)/2;
 if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);hh=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hh*=60}return[hh,s*100,l*100]}
function hsl2rgb(hh,s,l){s/=100;l/=100;const k=n=>(n+hh/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return[f(0)*255,f(8)*255,f(4)*255]}
const lum=(r,g,b)=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
const ratio=(a,b)=>{const x=lum(...a),y=lum(...b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function parseColor(s){
 s=s.trim().toLowerCase();let m;
 if(m=s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/))return hex2rgb(m[1]);
 if(m=s.match(/^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/))return[+m[1],+m[2],+m[3]].map(v=>Math.min(255,v));
 if(m=s.match(/^hsla?\(\s*([\d.]+)[ ,]+([\d.]+)%?[ ,]+([\d.]+)%?/))return hsl2rgb(+m[1],+m[2],+m[3]);
 return null;
}
Tools.add({id:"color",cat:"everyday",name:"Color picker",desc:"Pick a color, get HEX, RGB, and HSL, check contrast, and see shades.",icon:"drop",color:"#ff4d5e",kw:"hex rgb hsl palette contrast accessibility eyedropper shades css",
render(root,ctx){
 let rgb=[76,155,255];
 const pick=h("input",{type:"color",value:"#4c9bff",oninput:()=>set(hex2rgb(pick.value)),style:{width:"64px",height:"52px"}});
 const txt=h("input",{type:"text",value:"#4c9bff",placeholder:"#4c9bff, rgb(…), or hsl(…)",oninput:()=>{const c=parseColor(txt.value);if(c){rgb=c;draw(true)}},style:{flex:"1 1 200px"}});
 const sw=h("div",{class:"swatch"}),vals=h("div",{class:"stack"}),con=h("div",{class:"rowf"}),shades=h("div",{class:"rowf",style:{gap:"6px"}});
 const eye=window.EyeDropper?h("button",{class:"btn",type:"button",onclick:async()=>{try{const r=await new EyeDropper().open();set(hex2rgb(r.sRGBHex))}catch{}}},icon("drop"),"Pick from screen"):null;
 function set(c){rgb=c.map(Math.round);draw()}
 function draw(keepTxt){
  const hx=rgb2hex(...rgb),[hh,s,l]=rgb2hsl(...rgb);
  pick.value=hx;if(!keepTxt)txt.value=hx;sw.style.background=hx;
  const rows=[["HEX",hx.toUpperCase()],["RGB","rgb("+rgb.join(", ")+")"],["HSL","hsl("+Math.round(hh)+", "+Math.round(s)+"%, "+Math.round(l)+"%)"]];
  vals.replaceChildren(...rows.map(([k,v])=>h("div",{class:"row",style:{cursor:"pointer",padding:"10px 14px"},onclick:()=>T.copy(v)},h("b",{style:{width:"46px"}},k),h("span",{class:"meta",style:{fontFamily:"var(--mono)"}},v),h("span",{class:"mute"},"Copy"))));
  const cw=ratio(rgb,[255,255,255]),cb=ratio(rgb,[0,0,0]);const g=r=>r>=7?"AAA":r>=4.5?"AA":r>=3?"AA large":"Fails";
  con.replaceChildren(...[["On white",cw,"#fff"],["On black",cb,"#000"]].map(([l,r,bg])=>h("div",{class:"stat",style:{flex:"1 1 150px"}},h("b",{style:{color:hx,background:bg,borderRadius:"8px",padding:"2px 8px",width:"fit-content"}},"Aa  "+r.toFixed(2)),h("span",{},l+" · "+g(r)))));
  shades.replaceChildren(...[95,85,75,65,55,45,35,25,15].map(L=>{const c=rgb2hex(...hsl2rgb(hh,s,L));return h("button",{type:"button",title:c,"aria-label":c,style:{flex:"1 1 40px",height:"48px",border:"1px solid var(--line)",borderRadius:"12px",background:c,cursor:"pointer"},onclick:()=>{set(hex2rgb(c))}})}));
 }
 /* pick from an image */
 const imgBox=h("div"),pal=h("div",{class:"rowf",style:{gap:"6px"}});
 const dz=T.drop({accept:"image/*,.heic,.heif",multiple:false,small:true,title:"Pick a color from a photo",sub:"Choose or paste an image, then tap or drag on it.",onFiles:fs=>loadImg(fs[0])});
 ctx.onPaste=fs=>loadImg(fs[0]);
 async function loadImg(f){
  try{
   const im=await T.loadImage(f);const sc=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight));
   const cv=h("canvas",{width:Math.round(im.naturalWidth*sc),height:Math.round(im.naturalHeight*sc),style:{maxWidth:"100%",maxHeight:"55vh",borderRadius:"14px",cursor:"crosshair",touchAction:"none",display:"block"}});
   const g=cv.getContext("2d",{willReadFrequently:true});g.drawImage(im,0,0,cv.width,cv.height);
   const ring=h("div",{style:{position:"absolute",width:"26px",height:"26px",margin:"-13px 0 0 -13px",borderRadius:"50%",border:"3px solid #fff",boxShadow:"0 0 0 1.5px #000,0 4px 12px rgba(0,0,0,.5)",pointerEvents:"none",display:"none"}});
   const wrap=h("div",{style:{position:"relative",display:"inline-block",maxWidth:"100%",lineHeight:0}},cv,ring);
   const at=e=>{const r=cv.getBoundingClientRect();const x=Math.max(0,Math.min(cv.width-1,Math.floor((e.clientX-r.left)/r.width*cv.width))),y=Math.max(0,Math.min(cv.height-1,Math.floor((e.clientY-r.top)/r.height*cv.height)));
    const d=g.getImageData(x,y,1,1).data;ring.style.display="block";ring.style.left=((e.clientX-r.left))+"px";ring.style.top=((e.clientY-r.top))+"px";ring.style.background=rgb2hex(d[0],d[1],d[2]);set([d[0],d[1],d[2]])};
   cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);at(e)});
   cv.addEventListener("pointermove",e=>{if(e.buttons||e.pointerType==="touch")at(e)});
   imgBox.replaceChildren(h("div",{style:{textAlign:"center",marginTop:"12px"}},wrap),h("p",{class:"note",style:{textAlign:"center",marginTop:"8px"}},"Tap or drag on the photo to pick a color."));
   // dominant colors
   const sm=document.createElement("canvas");const k=64/Math.max(cv.width,cv.height);sm.width=Math.max(1,Math.round(cv.width*k));sm.height=Math.max(1,Math.round(cv.height*k));
   const sg=sm.getContext("2d",{willReadFrequently:true});sg.drawImage(cv,0,0,sm.width,sm.height);const px=sg.getImageData(0,0,sm.width,sm.height).data;
   const bins=new Map();for(let i=0;i<px.length;i+=4){if(px[i+3]<200)continue;const key=(px[i]>>4)<<8|(px[i+1]>>4)<<4|(px[i+2]>>4);const b=bins.get(key)||{n:0,r:0,g:0,b:0};b.n++;b.r+=px[i];b.g+=px[i+1];b.b+=px[i+2];bins.set(key,b)}
   const cols=[...bins.values()].sort((a,b)=>b.n-a.n).map(b=>[b.r/b.n,b.g/b.n,b.b/b.n]);const out=[];
   for(const c of cols){if(out.every(o=>Math.hypot(o[0]-c[0],o[1]-c[1],o[2]-c[2])>48))out.push(c);if(out.length===8)break}
   pal.replaceChildren(...out.map(c=>{const hx=rgb2hex(...c);return h("button",{type:"button",title:hx,"aria-label":"Use "+hx,style:{flex:"1 1 56px",height:"52px",border:"1px solid var(--line)",borderRadius:"14px",background:hx,cursor:"pointer"},onclick:()=>set(c)})}));
   palP.hidden=!out.length;dz.classList.add("small");
  }catch(e){toast(e.message)}
 }
 const palP=T.panel("Main colors in the photo (tap to use)",pal);palP.hidden=true;
 root.append(T.panel("",h("div",{class:"rowf"},pick,txt,eye),h("div",{style:{marginTop:"12px"}},sw)),vals,dz,imgBox,palP,T.panel("Contrast",con),T.panel("Shades (tap to use)",shades));
 draw();
}});

/* ---------- Dates and time zones ---------- */
Tools.add({id:"dates",cat:"everyday",name:"Dates and time zones",desc:"Convert time zones, count days between dates, and work out timestamps.",icon:"clock",color:"#34c78f",kw:"date time zone timezone unix timestamp days between add subtract countdown age meeting",
render(root){
 const pad=n=>String(n).padStart(2,"0");
 const local=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())+"T"+pad(d.getHours())+":"+pad(d.getMinutes());
 const day=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
 const [segEl,body]=tabs([["tz","Time zones"],["diff","Days between"],["add","Add or subtract"],["unix","Timestamp"]],"tz",k=>{
  if(k==="tz"){
   const zones=(Intl.supportedValuesOf?Intl.supportedValuesOf("timeZone"):["UTC","America/Chicago","America/New_York","America/Los_Angeles","Europe/London","Asia/Tokyo"]);
   const mine=Intl.DateTimeFormat().resolvedOptions().timeZone;
   const when=h("input",{type:"datetime-local",value:local(new Date()),oninput:draw});
   const from=T.sel(zones.map(z=>[z,z.replace(/_/g," ")]),mine,draw);
   const picks=["America/Chicago","America/New_York","America/Los_Angeles","Europe/London","Europe/Paris","Asia/Tokyo","Australia/Sydney","UTC"].filter(z=>zones.includes(z)||z==="UTC");
   const out=h("div",{class:"stack"});const extra=T.sel([["","Add another zone…"],...zones.map(z=>[z,z.replace(/_/g," ")])],"",v=>{if(v&&!picks.includes(v))picks.push(v);extra.value="";draw()});
   // interpret "when" as wall-clock time in the "from" zone
   function toUTC(str,zone){const [d,t]=str.split("T");const[y,m,dd]=d.split("-").map(Number),[H,M]=t.split(":").map(Number);let guess=Date.UTC(y,m-1,dd,H,M);
    for(let i=0;i<2;i++){const p=parts(new Date(guess),zone);guess+=Date.UTC(y,m-1,dd,H,M)-Date.UTC(p.y,p.m-1,p.d,p.H,p.M)}return new Date(guess)}
   const parts=(dt,zone)=>{const f=new Intl.DateTimeFormat("en-US",{timeZone:zone,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(dt);const g=t=>+f.find(p=>p.type===t).value;return{y:g("year"),m:g("month"),d:g("day"),H:g("hour"),M:g("minute")}};
   function draw(){
    if(!when.value){return}
    const utc=toUTC(when.value,from.value);
    out.replaceChildren(...picks.map(z=>h("div",{class:"row",style:{padding:"12px 14px"}},h("div",{class:"meta"},h("div",{class:"name"},z.replace(/_/g," ").replace("/"," · ")),h("div",{class:"sub"},new Intl.DateTimeFormat("en-US",{timeZone:z,timeZoneName:"short"}).formatToParts(utc).find(p=>p.type==="timeZoneName").value)),
     h("b",{style:{fontSize:"18px"}},new Intl.DateTimeFormat("en-US",{timeZone:z,weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(utc)))));
   }
   const el=h("div",{class:"stack"},T.panel("",h("div",{class:"grid2"},T.field("Date and time",when),T.field("In this time zone",from))),out,extra);draw();return el;
  }
  if(k==="diff"){
   const a=h("input",{type:"date",value:day(new Date())}),b=h("input",{type:"date",value:day(new Date(Date.now()+30*864e5))});const out=h("div",{class:"stack"});
   const calc=()=>{
    if(!a.value||!b.value){out.replaceChildren();return}
    const A=new Date(a.value+"T00:00"),B=new Date(b.value+"T00:00");const days=Math.round((B-A)/864e5);const abs=Math.abs(days);
    let y=0,m=0,s=days<0?B:A,e=days<0?A:B;let cur=new Date(s);while(new Date(cur.getFullYear()+1,cur.getMonth(),cur.getDate())<=e){cur=new Date(cur.getFullYear()+1,cur.getMonth(),cur.getDate());y++}
    while(new Date(cur.getFullYear(),cur.getMonth()+1,cur.getDate())<=e){cur=new Date(cur.getFullYear(),cur.getMonth()+1,cur.getDate());m++}
    const d=Math.round((e-cur)/864e5);
    out.replaceChildren(h("div",{class:"panel"},h("div",{class:"big"},abs.toLocaleString()+(abs===1?" day":" days")),h("p",{class:"note",style:{marginTop:"8px"}},days<0?"The second date is earlier.":""),
     h("p",{},[y&&y+(y===1?" year":" years"),m&&m+(m===1?" month":" months"),d&&d+(d===1?" day":" days")].filter(Boolean).join(", ")||"Same day"),
     h("p",{class:"note"},Math.floor(abs/7)+" weeks and "+abs%7+" days · "+(abs*24).toLocaleString()+" hours")));
   };a.oninput=b.oninput=calc;calc();
   return h("div",{class:"stack"},T.panel("",h("div",{class:"grid2"},T.field("From",a),T.field("To",b))),out);
  }
  if(k==="add"){
   const a=h("input",{type:"date",value:day(new Date())}),n=h("input",{type:"number",value:"30",inputmode:"numeric"}),u=T.sel([["d","days"],["w","weeks"],["m","months"],["y","years"]],"d",()=>calc());const out=h("div",{class:"big",style:{fontSize:"clamp(26px,6vw,40px)"}});
   const calc=()=>{if(!a.value||n.value==="")return;const d=new Date(a.value+"T00:00"),v=+n.value;if(u.value==="d")d.setDate(d.getDate()+v);else if(u.value==="w")d.setDate(d.getDate()+v*7);else if(u.value==="m")d.setMonth(d.getMonth()+v);else d.setFullYear(d.getFullYear()+v);
    out.textContent=d.toLocaleDateString("en-US",{weekday:"long",year:"numeric",month:"long",day:"numeric"})};
   a.oninput=n.oninput=calc;calc();
   return h("div",{class:"stack"},T.panel("",h("div",{class:"grid3"},T.field("Start",a),T.field("Add (use a minus to go back)",n),T.field("Unit",u))),T.panel("",out));
  }
  const ts=h("input",{type:"text",inputmode:"numeric",value:String(Math.floor(Date.now()/1000))}),dt=h("input",{type:"datetime-local",value:local(new Date())}),out=h("div",{class:"stack"});
  const show=d=>{out.replaceChildren(...[["Your time",d.toLocaleString("en-US",{dateStyle:"full",timeStyle:"long"})],["UTC",d.toUTCString()],["ISO",d.toISOString()],["Seconds",String(Math.floor(d/1000))],["Milliseconds",String(+d)]].map(([l,v])=>h("div",{class:"row",style:{cursor:"pointer",padding:"10px 14px"},onclick:()=>T.copy(v)},h("b",{style:{width:"96px",flex:"none"}},l),h("span",{class:"meta",style:{fontFamily:"var(--mono)",fontSize:"14px"}},v))))};
  ts.oninput=()=>{let v=+ts.value;if(isNaN(v)||ts.value==="")return;if(Math.abs(v)<1e11)v*=1000;const d=new Date(v);if(isNaN(d))return;dt.value=local(d);show(d)};
  dt.oninput=()=>{const d=new Date(dt.value);if(isNaN(d))return;ts.value=String(Math.floor(d/1000));show(d)};
  show(new Date());
  return h("div",{class:"stack"},T.panel("",h("div",{class:"grid2"},T.field("Unix timestamp",ts),T.field("Date and time",dt)),h("button",{class:"btn sm",type:"button",style:{marginTop:"10px"},onclick:()=>{const d=new Date();ts.value=String(Math.floor(d/1000));dt.value=local(d);show(d)}},"Now")),out);
 });
 root.append(segEl,body);
}});

/* ---------- Timers ---------- */
let audioCtx=null;
function beep(times=3){try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();for(let i=0;i<times;i++){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=880;o.connect(g);g.connect(audioCtx.destination);const t=audioCtx.currentTime+i*.45;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.start(t);o.stop(t+.32)}}catch{}}
const clock=ms=>{ms=Math.max(0,ms);const s=Math.floor(ms/1000),hh=Math.floor(s/3600),m=Math.floor(s%3600/60);return(hh?hh+":":"")+String(m).padStart(hh?2:1,"0")+":"+String(s%60).padStart(2,"0")};
Tools.add({id:"timer",cat:"everyday",name:"Timer and stopwatch",desc:"Countdown with a chime, a stopwatch with laps, and a focus timer.",icon:"timer",color:"#ff8a2b",kw:"countdown pomodoro focus stopwatch alarm laps cooking",
render(root,ctx){
 let iv=null,lock=null;ctx.cleanup(()=>{clearInterval(iv);document.title="Timer · Tools";try{lock&&lock.release()}catch{}});
 const wake=async()=>{try{lock=await navigator.wakeLock.request("screen")}catch{}};
 const [segEl,body]=tabs([["cd","Countdown"],["sw","Stopwatch"]],"cd",k=>{
  clearInterval(iv);iv=null;
  const big=h("div",{class:"big",style:{textAlign:"center",padding:"16px 0"}},"0:00");
  if(k==="cd"){
   let end=0,left=0,total=0,running=false;
   const hI=h("input",{type:"number",min:0,max:99,value:0,inputmode:"numeric"}),mI=h("input",{type:"number",min:0,max:999,value:5,inputmode:"numeric"}),sI=h("input",{type:"number",min:0,max:59,value:0,inputmode:"numeric"});
   const meter=h("div",{class:"meter"},h("i"));const startB=h("button",{class:"btn pri",type:"button"},"Start");
   const setLeft=ms=>{left=ms;big.textContent=clock(Math.ceil(ms/1000)*1000);if(total)meter.firstChild.style.setProperty("--w",(100-ms/total*100)+"%");meter.firstChild.style.setProperty("--mc","var(--a)")};
   const read=()=>((+hI.value||0)*3600+(+mI.value||0)*60+(+sI.value||0))*1000;
   const stop=()=>{clearInterval(iv);iv=null;running=false;startB.textContent=left>0&&left<total?"Resume":"Start";try{lock&&lock.release()}catch{}document.title="Timer · Tools"};
   const tick=()=>{const l=end-Date.now();if(l<=0){setLeft(0);meter.firstChild.style.setProperty("--w","100%");stop();startB.textContent="Start";big.textContent="Done!";beep();if(navigator.vibrate)navigator.vibrate([300,150,300]);toast("Time's up");left=0;total=0;return}setLeft(l);document.title=clock(l)+" · Timer"};
   startB.onclick=()=>{if(running){stop();return}if(!left||left>=total&&!total){total=read();left=total}if(left<=0){toast("Set a time first");return}end=Date.now()+left;running=true;startB.textContent="Pause";iv=setInterval(tick,200);tick();wake();try{audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();audioCtx.resume()}catch{}};
   const preset=(l,sec)=>h("button",{class:"btn sm",type:"button",onclick:()=>{stop();hI.value=Math.floor(sec/3600);mI.value=Math.floor(sec%3600/60);sI.value=sec%60;total=sec*1000;left=total;setLeft(left);startB.textContent="Start"}},l);
   [hI,mI,sI].forEach(i=>i.oninput=()=>{stop();total=0;left=0;setLeft(read());startB.textContent="Start"});
   setLeft(read());
   return h("div",{class:"stack"},T.panel("",big,meter),T.panel("Set the time",h("div",{class:"grid3"},T.field("Hours",hI),T.field("Minutes",mI),T.field("Seconds",sI)),h("div",{class:"rowf",style:{marginTop:"12px"}},preset("1 min",60),preset("5 min",300),preset("10 min",600),preset("25 min focus",1500),preset("45 min",2700))),
    h("div",{class:"rowf"},startB,h("button",{class:"btn",type:"button",onclick:()=>{stop();total=0;left=0;setLeft(read());startB.textContent="Start"}},"Reset")));
  }
  let t0=0,acc=0,running=false;const laps=[];const lapsEl=h("div",{class:"stack"});const startB=h("button",{class:"btn pri",type:"button"},"Start");
  const fmt=ms=>{const c=Math.floor(ms/10)%100;return clock(ms)+"."+String(c).padStart(2,"0")};
  const now=()=>acc+(running?performance.now()-t0:0);
  const upd=()=>{big.textContent=fmt(now())};
  startB.onclick=()=>{if(running){acc+=performance.now()-t0;running=false;clearInterval(iv);iv=null;startB.textContent="Resume";try{lock&&lock.release()}catch{}}else{t0=performance.now();running=true;startB.textContent="Pause";iv=setInterval(upd,33);wake()}upd()};
  const lap=()=>{if(!running)return;const t=now();laps.unshift({t,d:t-(laps[0]?laps[0].t:0)});lapsEl.replaceChildren(...laps.map((l,i)=>h("div",{class:"row",style:{padding:"8px 14px"}},h("b",{style:{width:"60px"}},"Lap "+(laps.length-i)),h("span",{class:"meta",style:{fontFamily:"var(--mono)"}},"+"+fmt(l.d)),h("span",{style:{fontFamily:"var(--mono)"}},fmt(l.t)))))};
  big.textContent=fmt(0);
  return h("div",{class:"stack"},T.panel("",big),h("div",{class:"rowf"},startB,h("button",{class:"btn",type:"button",onclick:lap},"Lap"),h("button",{class:"btn",type:"button",onclick:()=>{clearInterval(iv);iv=null;running=false;acc=0;laps.length=0;lapsEl.replaceChildren();startB.textContent="Start";upd()}},"Reset")),lapsEl);
 });
 root.append(segEl,body);
}});

/* ---------- Random picks ---------- */
Tools.add({id:"random",cat:"everyday",name:"Dice, coins, and picks",desc:"Roll dice, flip a coin, pick a number, or choose from a list.",icon:"dice",color:"#d94bd0",kw:"random dice coin flip picker choose decide shuffle teams lottery number wheel",
render(root){
 const [segEl,body]=tabs([["dice","Dice"],["coin","Coin"],["num","Number"],["list","Pick from list"]],"dice",k=>{
  const out=h("div",{class:"big",style:{textAlign:"center",padding:"18px 0",minHeight:"96px"}},"·");
  const spin=(el)=>{el.animate([{transform:"scale(.6) rotate(-20deg)",opacity:.2},{transform:"scale(1.1) rotate(8deg)",opacity:1},{transform:"none"}],{duration:420,easing:"cubic-bezier(.2,1.2,.4,1)"})};
  if(k==="dice"){
   const n=h("input",{type:"number",min:1,max:20,value:2,inputmode:"numeric"}),sd=T.sel([4,6,8,10,12,20,100].map(x=>[x,"d"+x]),6);
   const sub=h("p",{class:"note",style:{textAlign:"center"}});
   const go=()=>{const c=clamp(+n.value||1,1,20),s=+sd.value;const r=Array.from({length:c},()=>rndInt(s)+1);out.textContent=r.reduce((a,b)=>a+b,0);sub.textContent=c>1?r.join(" + "):"";spin(out)};
   return h("div",{class:"stack"},T.panel("",out,sub),T.panel("",h("div",{class:"grid2"},T.field("How many",n),T.field("Sides",sd))),h("button",{class:"btn pri",type:"button",onclick:go},icon("dice"),"Roll"));
  }
  if(k==="coin"){
   let heads=0,tails=0;const tally=h("p",{class:"note",style:{textAlign:"center"}});
   const go=()=>{const hd=rndInt(2)===0;hd?heads++:tails++;out.textContent=hd?"Heads":"Tails";tally.textContent="Heads "+heads+" · Tails "+tails;spin(out)};
   return h("div",{class:"stack"},T.panel("",out,tally),h("button",{class:"btn pri",type:"button",onclick:go},"Flip"));
  }
  if(k==="num"){
   const a=h("input",{type:"number",value:1,inputmode:"numeric"}),b=h("input",{type:"number",value:100,inputmode:"numeric"});
   const go=()=>{let lo=Math.floor(+a.value),hi=Math.floor(+b.value);if(lo>hi)[lo,hi]=[hi,lo];out.textContent=lo+rndInt(hi-lo+1);spin(out)};
   return h("div",{class:"stack"},T.panel("",out),T.panel("",h("div",{class:"grid2"},T.field("From",a),T.field("To",b))),h("button",{class:"btn pri",type:"button",onclick:go},"Pick"));
  }
  const ta=h("textarea",{placeholder:"One choice per line",style:{fontFamily:"inherit"}}),grp=h("input",{type:"number",min:2,max:20,value:2,inputmode:"numeric"});
  const items=()=>ta.value.split("\n").map(s=>s.trim()).filter(Boolean);
  const res=h("div",{class:"stack"});
  const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rndInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  return h("div",{class:"stack"},T.panel("",ta),h("div",{class:"rowf"},
   h("button",{class:"btn pri",type:"button",onclick:()=>{const l=items();if(!l.length)return toast("Add some choices first");out.style.fontSize="clamp(28px,7vw,48px)";out.textContent=l[rndInt(l.length)];spin(out);res.replaceChildren()}},"Pick one"),
   h("button",{class:"btn",type:"button",onclick:()=>{const l=shuf(items());out.textContent="";res.replaceChildren(T.panel("Shuffled",h("ol",{style:{margin:0,paddingLeft:"22px"}},l.map(x=>h("li",{},x)))))}},"Shuffle"),
   h("span",{class:"rowf"},h("span",{class:"note"},"Make"),h("div",{style:{width:"76px"}},grp),h("span",{class:"note"},"teams"),h("button",{class:"btn",type:"button",onclick:()=>{const l=shuf(items()),g=clamp(+grp.value||2,2,20);out.textContent="";const tm=Array.from({length:g},()=>[]);l.forEach((x,i)=>tm[i%g].push(x));res.replaceChildren(...tm.map((t,i)=>T.panel("Team "+(i+1),h("div",{},t.join(", ")||"—"))))}},"Go"))),
   T.panel("",out),res);
 });
 root.append(segEl,body);
}});

/* ---------- Percent and tip ---------- */
Tools.add({id:"calc",cat:"everyday",name:"Percent and tip calculator",desc:"Percentages, percent change, discounts, and splitting a bill.",icon:"percent",color:"#ffd04d",kw:"percentage tip split bill discount sale tax change increase decrease",
render(root){
 const money=n=>isFinite(n)?n.toLocaleString("en-US",{style:"currency",currency:"USD"}):"—";
 const num=i=>{const v=parseFloat(String(i.value).replace(/,/g,""));return v};
 const inp=(v)=>h("input",{type:"text",inputmode:"decimal",value:v,oninput:()=>run()});
 const [segEl,body]=tabs([["tip","Tip and split"],["of","X% of Y"],["is","X is what %"],["chg","% change"],["off","Discount"]],"tip",k=>{
  const out=h("div",{class:"stack"});
  const big=(l,v)=>h("div",{class:"panel"},h("div",{class:"note"},l),h("div",{class:"big",style:{fontSize:"clamp(30px,7vw,48px)"}},v));
  let run;
  if(k==="tip"){
   const bill=inp("60"),tax=inp("0"),ppl=inp("2");let pct=18;
   const pc=T.seg([[15,"15%"],[18,"18%"],[20,"20%"],[25,"25%"]],18,v=>{pct=+v;custom.value="";run()});
   const custom=h("input",{type:"text",inputmode:"decimal",placeholder:"Custom %",oninput:()=>{if(custom.value){pct=num(custom);pc.set(null);run()}}});
   run=()=>{const b=num(bill),t=pct/100*b,tt=b+t+(num(tax)||0),n=Math.max(1,Math.round(num(ppl)||1));out.replaceChildren(big("Tip",money(t)),big("Total",money(tt)),big("Each person pays",money(tt/n)))};
   run();return h("div",{class:"stack"},T.panel("",h("div",{class:"grid3"},T.field("Bill",bill),T.field("Tax (optional)",tax),T.field("People",ppl)),h("div",{class:"rowf",style:{marginTop:"12px"}},pc.el,h("div",{style:{width:"110px"}},custom))),out);
  }
  const a=inp(k==="chg"?"80":"15"),b=inp(k==="chg"?"100":"200");
  const labels={of:["Percent","Of this number"],is:["This number","Out of"],chg:["From","To"],off:["Original price","Percent off"]}[k];
  run=()=>{const x=num(a),y=num(b);let r;
   if(k==="of")r=big(x+"% of "+y,fmt(x/100*y));
   else if(k==="is")r=big(x+" is this percent of "+y,fmt(x/y*100)+"%");
   else if(k==="chg")r=big("Change",(y>=x?"+":"−")+fmt(Math.abs((y-x)/x*100))+"%");
   else r=h("div",{class:"stack"},big("You pay",money(x*(1-y/100))),big("You save",money(x*y/100)));
   out.replaceChildren(r)};
  const fmt=n=>isFinite(n)?(+n.toFixed(4)).toLocaleString("en-US"):"—";
  run();return h("div",{class:"stack"},T.panel("",h("div",{class:"grid2"},T.field(labels[0],a),T.field(labels[1],b))),out);
 });
 root.append(segEl,body);
}});
})();
