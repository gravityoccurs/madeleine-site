/* Voicemail filter: makes any audio sound like a message left on a phone, beeps included. All processing happens on this device. */
(function(){
"use strict";

/* ---------- sound processing (plain math, so the preview and the saved file are identical) ---------- */
function biquad(x,type,freq,q,gainDb,sr){
 const w=2*Math.PI*Math.min(freq,sr*.45)/sr,c=Math.cos(w),al=Math.sin(w)/(2*q),A=Math.pow(10,(gainDb||0)/40);
 let b0,b1,b2,a0,a1,a2;
 if(type==="lp"){b0=(1-c)/2;b1=1-c;b2=b0;a0=1+al;a1=-2*c;a2=1-al}
 else if(type==="hp"){b0=(1+c)/2;b1=-(1+c);b2=b0;a0=1+al;a1=-2*c;a2=1-al}
 else{b0=1+al*A;b1=-2*c;b2=1-al*A;a0=1+al/A;a1=-2*c;a2=1-al/A} // peak
 b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;
 let x1=0,x2=0,y1=0,y2=0;
 for(let i=0;i<x.length;i++){const s=x[i],y=b0*s+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=s;y2=y1;y1=y;x[i]=y}
 return x;
}
function random(seed){return()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function loudness(x){let s=0;for(let i=0;i<x.length;i++)s+=x[i]*x[i];return Math.sqrt(s/(x.length||1))}

/* channels: Float32Arrays. o: muffle, noise, grit, dropouts (0 to 100), beepStart, beepEnd, click (true/false). */
function voicemail(channels,sr,o){
 const n=channels[0].length,secs=t=>Math.round(sr*t);
 const voice=new Float32Array(n);
 for(const ch of channels)for(let i=0;i<n;i++)voice[i]+=ch[i]/channels.length;

 // narrow phone line: highs and lows are cut away
 const m=o.muffle/100,lo=200+m*250,hi=3800-m*1400;
 biquad(voice,"hp",lo,.7,0,sr);biquad(voice,"hp",lo,.7,0,sr);
 // even out the level, then squash it the way a phone's auto gain does
 const lv=loudness(voice);if(lv>1e-5){const g=.18/lv;for(let i=0;i<n;i++)voice[i]*=g}
 const gr=o.grit/100,drive=1.2+gr*5;
 for(let i=0;i<n;i++)voice[i]=Math.tanh(voice[i]*drive)/drive*(1+gr*.9);

 // layout: click, beep, pause, message, pause, beep, click
 const lead=secs(.3),beepLen=secs(.8),gap=secs(.45);
 const at=lead+(o.beepStart?beepLen+gap:0);
 const endAt=at+n+gap,N=endAt+(o.beepEnd?secs(.25*3)+secs(.2):0)+(o.click?secs(.25):0);
 const line=new Float32Array(N),r=random(555);
 line.set(voice,at);

 // bad signal: short gaps in the message
 const d=o.dropouts/100;
 for(let k=Math.round(n/sr*d*.9);k>0;k--){
  const s=at+(r()*n|0),len=secs(.04+r()*.14),edge=secs(.008);
  for(let j=0;j<len&&s+j<at+n;j++){const e=Math.min(1,j/edge,(len-j)/edge);line[s+j]*=1-e*.95}
 }

 // line hiss and a little mains hum
 const z=o.noise/100;
 for(let i=0;i<N;i++)line[i]+=(r()*2-1)*z*z*.05+Math.sin(2*Math.PI*120*i/sr)*z*.006;

 const beep=(start,len,freq,amp)=>{const edge=secs(.006);for(let j=0;j<len&&start+j<N;j++)line[start+j]+=amp*Math.min(1,j/edge,(len-j)/edge)*Math.sin(2*Math.PI*freq*j/sr)};
 if(o.beepStart)beep(lead,beepLen,1000,.32);
 if(o.beepEnd)for(let k=0;k<3;k++)beep(endAt+k*secs(.25),secs(.14),1400,.24);
 if(o.click){const pop=start=>{for(let j=0;j<secs(.03)&&start+j<N;j++)line[start+j]+=.4*Math.exp(-j/(sr*.005))*(r()*2-1)};pop(secs(.08));pop(N-secs(.15))}

 // run everything through the phone codec: 8 kHz, 8-bit mu-law
 for(let k=0;k<3;k++)biquad(line,"lp",hi,.8,0,sr);
 const step=sr/8000,low=new Float32Array(Math.ceil(N/step)+1),L=Math.log(256);
 for(let i=0;i<low.length;i++){
  const v=Math.max(-1,Math.min(1,line[Math.min(N-1,Math.round(i*step))]));
  const q=Math.round(Math.log(1+255*Math.abs(v))/L*127)/127;
  low[i]=Math.sign(v)*(Math.exp(q*L)-1)/255;
 }
 const out=new Float32Array(N);
 for(let i=0;i<N;i++){const p=i/step,k=p|0,f=p-k;out[i]=low[k]+((low[k+1]||0)-low[k])*f}
 biquad(out,"lp",3600,.7,0,sr);biquad(out,"hp",250,.7,0,sr);

 // keep peaks from clipping
 for(let i=0;i<N;i++){const v=out[i]*1.5,a=Math.abs(v);out[i]=a>.7?Math.sign(v)*(.7+.27*Math.tanh((a-.7)/.27)):v}
 return out;
}

function wav(x,sr){
 const b=new ArrayBuffer(44+x.length*2),v=new DataView(b),s=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
 s(0,"RIFF");v.setUint32(4,36+x.length*2,true);s(8,"WAVE");s(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,"data");v.setUint32(40,x.length*2,true);
 const d=new Int16Array(b,44);for(let i=0;i<x.length;i++)d[i]=Math.max(-1,Math.min(1,x[i]))*32767;
 return b;
}

const PRESETS={
 clear:{label:"Clear call",muffle:30,noise:15,grit:25,dropouts:0},
 classic:{label:"Voicemail",muffle:55,noise:35,grit:45,dropouts:0},
 old:{label:"Old machine",muffle:80,noise:65,grit:70,dropouts:5},
 bad:{label:"Bad signal",muffle:65,noise:45,grit:55,dropouts:70},
};
if(typeof module!=="undefined"){module.exports={voicemail,wav,PRESETS};return}

/* ---------- the tool ---------- */
const T=Tools.T;
const {h,icon,stem,toast}=T;
const SR=44100;

Tools.add({id:"voicemail",cat:"audio",name:"Voicemail filter",desc:"Make any audio sound like a voicemail, with the beeps.",icon:"phone",color:"#34c7a8",kw:"audio edit voicemail voice mail phone call answering machine beep message recording effect",
render(root,ctx){
 let name="",src=null,origUrl=null,newUrl=null,result=null,timer=0,job=0,gone=false;
 const opts={...PRESETS.classic,beepStart:true,beepEnd:true,click:true};
 const dz=T.drop({accept:"audio/*,video/*,.mp3,.m4a,.wav,.flac,.ogg,.aac",multiple:false,title:"Drop a recording",sub:"Tap to choose. It stays on your device.",onFiles:fs=>load(fs[0])});
 ctx.onPaste=fs=>load(fs[0]);
 const status=h("p",{class:"note","aria-live":"polite"});
 const player=h("audio",{controls:true,playsinline:true,preload:"auto",style:{width:"100%"}});
 let showing="new";
 const ab=T.seg([["new","Filtered"],["orig","Original"]],"new",v=>swap(v));

 const presets=T.seg(Object.entries(PRESETS).map(([k,p])=>[k,p.label]),"classic",k=>{Object.assign(opts,PRESETS[k]);for(const s of sliders)s.sync();later()});
 const slider=(key,label)=>{
  const val=h("b",{},String(opts[key]));
  const inp=h("input",{type:"range",min:0,max:100,value:opts[key],"aria-label":label,oninput:()=>{opts[key]=+inp.value;val.textContent=inp.value;presets.set("");later()}});
  return{el:T.field(label,h("div",{class:"rowf"},inp,val)),sync(){inp.value=opts[key];val.textContent=opts[key]}};
 };
 const sliders=[slider("muffle","Muffled tone"),slider("noise","Line noise"),slider("grit","Grit"),slider("dropouts","Dropouts")];
 const check=(key,label)=>{const box=h("input",{type:"checkbox",checked:true,onchange:()=>{opts[key]=box.checked;later()}});return h("label",{class:"chk",style:{marginTop:"10px"}},box,label)};

 const saveMp3=h("button",{class:"btn pri",type:"button",onclick:()=>save("mp3")},icon("download"),"Save MP3");
 const saveWav=h("button",{class:"btn",type:"button",onclick:()=>save("wav")},"Save WAV");
 const done=h("div",{class:"rows"});
 const editor=h("div",{class:"stack"},
  T.panel("Listen",h("div",{class:"rowf",style:{marginBottom:"10px"}},ab.el),player),
  T.panel("Style",presets.el),
  T.panel("Fine tune",h("div",{class:"grid2"},sliders.map(s=>s.el)),check("beepStart","Beep before the message"),check("beepEnd","Beeps after the message"),check("click","Pick-up and hang-up clicks")),
  h("div",{class:"rowf"},saveMp3,saveWav),done);
 editor.hidden=true;
 // record straight from the microphone, then treat it like a chosen file
 let rec=null,stream=null,tick=0,asking=false;
 const recBtn=h("button",{class:"btn",type:"button",onclick:()=>rec?stopRec():startRec()},"● Record your voice");
 const mmss=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
 const release=()=>{clearInterval(tick);stream&&stream.getTracks().forEach(t=>t.stop());stream=null};
 async function startRec(){
  if(asking)return;
  if(!navigator.mediaDevices||!window.MediaRecorder){status.className="note badc";status.textContent="This browser can't record. Record in your voice memo app, then choose the file.";return}
  asking=true;player.pause();
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(gone){release();return}
   const parts=[],r=new MediaRecorder(stream);
   r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   r.onstop=()=>{
    release();rec=null;recBtn.textContent="● Record again";recBtn.classList.remove("pri");dz.hidden=false;
    if(gone)return;
    const type=r.mimeType||(parts[0]&&parts[0].type)||"audio/webm";
    if(!parts.length){status.className="note badc";status.textContent="Nothing was recorded. Try again.";return}
    load(new File(parts,"my recording."+(type.includes("mp4")?"m4a":type.includes("ogg")?"ogg":"webm"),{type}));
   };
   r.start();rec=r;
   let t=0;
   const show=()=>{status.textContent="Recording… "+mmss(t)};
   clearTimeout(timer);job++;editor.hidden=true;dz.hidden=true;recBtn.textContent="■ Stop recording";recBtn.classList.add("pri");status.className="note";show();
   tick=setInterval(()=>{t++;show();if(t>=300)stopRec()},1000);
  }catch(e){release();status.className="note badc";status.textContent=e.name==="NotAllowedError"?"The microphone is blocked. Allow it for this site in your settings, then try again.":"Couldn't use the microphone."}
  finally{asking=false}
 }
 function stopRec(){if(rec&&rec.state!=="inactive")rec.stop()}

 root.append(dz,h("div",{class:"rowf"},recBtn),status,editor);

 async function load(f){
  if(!f||rec)return;const mine=++job;clearTimeout(timer);
  status.className="note";status.textContent="Reading the recording…";editor.hidden=true;player.pause();
  try{
   const Ctx=window.OfflineAudioContext||window.webkitOfflineAudioContext;
   const buf=await f.arrayBuffer();
   const audio=await new Promise((ok,no)=>{const p=new Ctx(1,1,SR).decodeAudioData(buf,ok,no);if(p&&p.catch)p.catch(no)});
   if(mine!==job||gone)return;
   if(audio.duration>15*60){status.textContent="That's longer than 15 minutes. Trim it first, then add it here.";return}
   src=[];for(let i=0;i<audio.numberOfChannels;i++)src.push(audio.getChannelData(i));
   name=stem(f.name||"recording");
   if(origUrl)URL.revokeObjectURL(origUrl);origUrl=URL.createObjectURL(f);
   dz.classList.add("small");dz.querySelector("b").textContent="Choose a different recording";
   if(newUrl){URL.revokeObjectURL(newUrl);newUrl=null}
   player.removeAttribute("src");showing="new";ab.set("new");
   make();
  }catch(e){if(mine===job)status.className="note badc",status.textContent="This browser couldn't read that file. Try an MP3, M4A, or WAV."}
 }
 function later(){if(!src)return;clearTimeout(timer);job++;status.textContent="Updating…";saveMp3.disabled=saveWav.disabled=true;timer=setTimeout(make,350)}
 function make(){
  status.className="note";status.textContent="Recording the voicemail…";saveMp3.disabled=saveWav.disabled=true;
  const mine=++job;
  timer=setTimeout(()=>{
   if(mine!==job||gone)return;
   try{
    result=new Blob([wav(voicemail(src,SR,opts),SR)],{type:"audio/wav"});
    const old=newUrl;newUrl=URL.createObjectURL(result);
    if(showing==="new")play(newUrl);
    if(old)URL.revokeObjectURL(old);
    done.replaceChildren();editor.hidden=false;status.textContent="";saveMp3.disabled=saveWav.disabled=false;
   }catch(e){status.className="note badc";status.textContent="Something went wrong: "+e.message}
  },60);
 }
 // change what the player holds without losing the spot
 function play(url){
  const at=player.currentTime||0,was=!player.paused;
  player.src=url;
  player.addEventListener("loadedmetadata",()=>{if(at)player.currentTime=Math.min(at,player.duration||at);if(was)player.play().catch(()=>{})},{once:true});
 }
 function swap(v){if(v===showing)return;showing=v;play(v==="new"?newUrl:origUrl)}
 async function save(fmt){
  if(!result)return;
  const mine=job,row=T.row(),file=name+" (voicemail)."+fmt;
  saveMp3.disabled=saveWav.disabled=true;row.name(file).sub("Working…").busy(true);done.replaceChildren(row.el);
  try{
   let blob=result;
   if(fmt==="mp3")blob=await T.toMp3(result,m=>status.textContent=m);
   if(mine!==job||gone)return;
   status.textContent="";row.busy(false);row.sub(T.bytes(blob.size)+" · ready").acts(T.saveBtns(blob,file));
   T.save(blob,file);
  }catch(e){status.textContent="";row.busy(false);row.sub(h("span",{class:"badc"},e.message||"Couldn't make the file. Try Save WAV."))}
  if(mine===job)saveMp3.disabled=saveWav.disabled=false;
 }
 ctx.cleanup(()=>{gone=true;stopRec();release();clearTimeout(timer);player.pause();origUrl&&URL.revokeObjectURL(origUrl);newUrl&&URL.revokeObjectURL(newUrl);src=result=null});
}});
})();
