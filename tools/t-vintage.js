/* 1940s record filter: makes a song sound like an old 78. All processing happens on this device. */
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

/* channels: Float32Arrays. o: muffle, crackle, grain, warble, grit (0 to 100), needle (true/false). */
function vintage(channels,sr,o){
 const n=channels[0].length,lead=o.needle?Math.round(sr*1.8):0,tail=o.needle?Math.round(sr*2.2):0,N=n+lead+tail;
 const mono=new Float32Array(n);
 for(const ch of channels)for(let i=0;i<n;i++)mono[i]+=ch[i]/channels.length;
 // even out the level so quiet and loud songs get the same amount of effect
 const lv=loudness(mono);if(lv>1e-5){const g=.16/lv;for(let i=0;i<n;i++)mono[i]*=g}

 // warble: a slightly off-center disc (once per turn at 78 rpm) plus a faster flutter
 const music=new Float32Array(N),wa=o.warble/100,turn=78/60;
 const d1=wa*.0045*sr/(2*Math.PI*turn),d2=wa*.0014*sr/(2*Math.PI*6.3),base=d1+d2+2;
 for(let i=0;i<n;i++){
  const t=i/sr,p=i-(wa?base+d1*Math.sin(2*Math.PI*turn*t)+d2*Math.sin(2*Math.PI*6.3*t):0);
  if(p<0)continue;
  const k=p|0,f=p-k;
  music[lead+i]=mono[k]+((k+1<n?mono[k+1]:0)-mono[k])*f;
 }

 // grit: soft, lopsided overdrive like an old cutting head
 const gr=o.grit/100;
 if(gr){const drive=1+gr*5,bias=.18*gr,off=Math.tanh(bias);
  for(let i=0;i<N;i++)music[i]=(Math.tanh(music[i]*drive+bias)-off)/drive*(1+gr*.8)}

 // muffle: narrow the range and add the honk of a gramophone horn
 const m=o.muffle/100,lo=70+m*260,hi=9000*Math.pow(2600/9000,m);
 biquad(music,"hp",lo,.7,0,sr);biquad(music,"hp",lo,.7,0,sr);
 biquad(music,"lp",hi,.54,0,sr);biquad(music,"lp",hi,1.3,0,sr);
 biquad(music,"pk",1700,1.1,m*8,sr);

 // surface noise: hiss and grain
 const r=random(1942),g=o.grain/100,hiss=new Float32Array(N);
 let slow=0;
 for(let i=0;i<N;i++){
  if(!(i&511))slow=.75+r()*.5;
  const rev=(i/sr*turn)%1;
  hiss[i]=(r()*2-1)*slow*(1+.35*Math.sin(2*Math.PI*rev));
 }
 biquad(hiss,"hp",500,.7,0,sr);biquad(hiss,"lp",5200,.7,0,sr);

 // crackle and pops
 const c=o.crackle/100,clicks=new Float32Array(N);
 const click=(at,amp,len)=>{for(let j=0;j<len&&at+j<N;j++)clicks[at+j]+=amp*Math.exp(-5*j/len)*(j<2?1:r()*2-1)};
 if(c){
  const secs=N/sr;
  for(let k=Math.round(secs*c*38);k>0;k--){const v=r();click(r()*N|0,(r()<.5?-1:1)*(.012+v*v*v*.16),2+(r()*sr*.0008|0))}
  for(let k=Math.round(secs*c*1.1);k>0;k--)click(r()*N|0,(r()<.5?-1:1)*(.18+r()*.3),sr*(.001+r()*.004)|0);
  // one scratch that comes around on every turn of the disc
  if(c>.3)for(let at=sr*.31|0;at<N;at+=Math.round(sr/turn))click(at,.07+c*.1,sr*.003|0);
 }
 biquad(clicks,"hp",250,.7,0,sr);biquad(clicks,"lp",6500,.7,0,sr);

 const out=new Float32Array(N),hum=.006*g,fade=Math.round(sr*.02);
 for(let i=0;i<N;i++)out[i]=music[i]+hiss[i]*g*g*.075+clicks[i]+hum*(Math.sin(2*Math.PI*55*i/sr)+.5*Math.sin(2*Math.PI*31*i/sr));
 if(o.needle){const at=sr*.12|0;for(let j=0;j<sr*.09&&at+j<N;j++)out[at+j]+=.5*Math.exp(-j/(sr*.018))*(Math.sin(2*Math.PI*85*j/sr)+(r()-.5)*.6)}
 for(let i=0;i<fade&&i<N;i++){const k=i/fade;out[i]*=k;out[N-1-i]*=k}

 // keep peaks from clipping
 for(let i=0;i<N;i++){const v=out[i]*1.35,a=Math.abs(v);if(a>.7)out[i]=Math.sign(v)*(.7+.27*Math.tanh((a-.7)/.27));else out[i]=v}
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
 soft:{label:"Gentle",muffle:40,crackle:25,grain:25,warble:15,grit:15},
 classic:{label:"1940s",muffle:70,crackle:50,grain:45,warble:30,grit:35},
 worn:{label:"Worn out",muffle:80,crackle:85,grain:70,warble:60,grit:50},
 radio:{label:"Old radio",muffle:90,crackle:10,grain:35,warble:0,grit:60},
};

if(typeof module!=="undefined"){module.exports={vintage,wav,PRESETS};return}

/* ---------- the tool ---------- */
const T=Tools.T;
const {h,icon,stem,toast}=T;
const SR=44100;

Tools.add({id:"vintage",cat:"audio",name:"1940s record filter",desc:"Make a song sound like it's playing from an old record, with crackle, pops, and grain.",icon:"music",color:"#e0a458",kw:"audio edit vintage old retro vinyl gramophone 78 radio crackle pop grain muffled lofi effect song music",
render(root,ctx){
 let name="",src=null,origUrl=null,newUrl=null,result=null,timer=0,job=0,gone=false;
 const opts={...PRESETS.classic,needle:true};
 const dz=T.drop({accept:"audio/*,video/*,.mp3,.m4a,.wav,.flac,.ogg,.aac",multiple:false,title:"Drop a song",sub:"Tap to choose. It stays on your device.",onFiles:fs=>load(fs[0])});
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
 const sliders=[slider("muffle","Muffled tone"),slider("crackle","Crackle and pops"),slider("grain","Hiss and grain"),slider("warble","Warble"),slider("grit","Grit")];
 const needle=h("input",{type:"checkbox",checked:true,onchange:()=>{opts.needle=needle.checked;later()}});

 const saveMp3=h("button",{class:"btn pri",type:"button",onclick:()=>save("mp3")},icon("download"),"Save MP3");
 const saveWav=h("button",{class:"btn",type:"button",onclick:()=>save("wav")},"Save WAV");
 const done=h("div",{class:"rows"});
 const editor=h("div",{class:"stack"},
  T.panel("Listen",h("div",{class:"rowf",style:{marginBottom:"10px"}},ab.el),player),
  T.panel("Style",presets.el),
  T.panel("Fine tune",h("div",{class:"grid2"},sliders.map(s=>s.el)),h("label",{class:"chk",style:{marginTop:"10px"}},needle,"Needle drop at the start and run-out at the end")),
  h("div",{class:"rowf"},saveMp3,saveWav),done);
 editor.hidden=true;
 root.append(dz,status,editor);

 async function load(f){
  if(!f)return;const mine=++job;clearTimeout(timer);
  status.className="note";status.textContent="Reading the song…";editor.hidden=true;player.pause();
  try{
   const Ctx=window.OfflineAudioContext||window.webkitOfflineAudioContext;
   const buf=await f.arrayBuffer();
   const audio=await new Promise((ok,no)=>{const p=new Ctx(1,1,SR).decodeAudioData(buf,ok,no);if(p&&p.catch)p.catch(no)});
   if(mine!==job||gone)return;
   if(audio.duration>15*60){status.textContent="That's longer than 15 minutes. Trim it first, then add it here.";return}
   src=[];for(let i=0;i<audio.numberOfChannels;i++)src.push(audio.getChannelData(i));
   name=stem(f.name||"song");
   if(origUrl)URL.revokeObjectURL(origUrl);origUrl=URL.createObjectURL(f);
   dz.classList.add("small");dz.querySelector("b").textContent="Choose a different song";
   if(newUrl){URL.revokeObjectURL(newUrl);newUrl=null}
   player.removeAttribute("src");showing="new";ab.set("new");
   make();
  }catch(e){if(mine===job)status.className="note badc",status.textContent="This browser couldn't read that file. Try an MP3, M4A, or WAV."}
 }
 function later(){if(!src)return;clearTimeout(timer);job++;status.textContent="Updating…";saveMp3.disabled=saveWav.disabled=true;timer=setTimeout(make,350)}
 function make(){
  status.className="note";status.textContent="Adding the old record sound…";saveMp3.disabled=saveWav.disabled=true;
  const mine=++job;
  timer=setTimeout(()=>{
   if(mine!==job||gone)return;
   try{
    result=new Blob([wav(vintage(src,SR,opts),SR)],{type:"audio/wav"});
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
  const mine=job,row=T.row(),file=name+" (1940s)."+fmt;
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
 ctx.cleanup(()=>{gone=true;clearTimeout(timer);player.pause();origUrl&&URL.revokeObjectURL(origUrl);newUrl&&URL.revokeObjectURL(newUrl);src=result=null});
}});
})();
