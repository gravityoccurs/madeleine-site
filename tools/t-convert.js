/* File converter and trimmer. Images use the browser; audio and video use ffmpeg in WebAssembly. */
(function(){
const T=Tools.T;
const {h,icon,bytes,stem,ext,toast}=T;

/* ---------- ffmpeg ---------- */
let ff=null,ffLoading=null,onProg=null,logs=[];
async function getFF(status){
 if(ff)return ff;
 if(ffLoading)return ffLoading;
 ffLoading=(async()=>{
  await T.load("vendor/ffmpeg/util.js");await T.load("vendor/ffmpeg/ffmpeg.js");
  const base=window.FFMPEG_CORE||"https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd";
  status&&status("Getting the converter ready (about 30 MB, only the first time)…");
  const coreURL=await T.blobURL(base+"/ffmpeg-core.js","text/javascript");
  const wasmURL=await T.blobURL(base+"/ffmpeg-core.wasm","application/wasm");
  const f=new FFmpegWASM.FFmpeg();
  f.on("progress",({progress})=>{if(onProg&&isFinite(progress))onProg(Math.min(1,Math.max(0,progress)))});
  f.on("log",({message})=>{logs.push(message);if(logs.length>40)logs.shift()});
  await f.load({coreURL,wasmURL});ff=f;return f})();
 try{return await ffLoading}catch(e){ffLoading=null;throw e}
}
async function runFF(file,inExt,outExt,args,{status,progress}){
 const f=await getFF(status);
 const inName="in."+inExt,outName="out."+outExt;
 logs=[];onProg=progress;
 try{
  await f.writeFile(inName,await FFmpegUtil.fetchFile(file));
  const code=await f.exec(["-i",inName,...args,"-y",outName]);
  if(code!==0)throw new Error("Couldn't convert this file. "+(logs.slice(-2).join(" ").slice(0,160)));
  const data=await f.readFile(outName);
  return data;
 }finally{
  onProg=null;
  try{await f.deleteFile(inName)}catch{}
  try{await f.deleteFile(outName)}catch{}
 }
}
T.toMp3=async(blob,status)=>new Blob([await runFF(blob,"wav","mp3",["-c:a","libmp3lame","-b:a","192k"],{status,progress:null})],{type:"audio/mpeg"});
const OUT={
 mp4:{mime:"video/mp4",label:"MP4 video"},webm:{mime:"video/webm",label:"WebM video"},gif:{mime:"image/gif",label:"Animated GIF"},
 mp3:{mime:"audio/mpeg",label:"MP3"},m4a:{mime:"audio/mp4",label:"M4A (AAC)"},wav:{mime:"audio/wav",label:"WAV"},ogg:{mime:"audio/ogg",label:"OGG"},flac:{mime:"audio/flac",label:"FLAC"},
 jpg:{mime:"image/jpeg",label:"JPG"},png:{mime:"image/png",label:"PNG"},webp:{mime:"image/webp",label:"WebP"},
};
function ffArgs(fmt,o){
 const crf={small:"31",balanced:"26",best:"20"}[o.vq]||"26";
 switch(fmt){
  case"mp4":return["-vf","scale=trunc(iw/2)*2:trunc(ih/2)*2","-c:v","libx264","-preset","veryfast","-crf",crf,"-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-movflags","+faststart"];
  case"webm":return["-c:v","libvpx","-crf",String(+crf-12),"-b:v","2M","-c:a","libvorbis"];
  case"gif":return["-vf","fps=12,scale=min(480\\,iw):-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse","-loop","0"];
  case"mp3":return["-vn","-c:a","libmp3lame","-b:a",o.ab];
  case"m4a":return["-vn","-c:a","aac","-b:a",o.ab];
  case"ogg":return["-vn","-c:a","libvorbis","-b:a",o.ab];
  case"flac":return["-vn","-c:a","flac"];
  case"wav":return["-vn","-c:a","pcm_s16le"];
 }
 return[];
}
function kindOf(f){
 if(T.isHeic(f))return"image";
 if(f.type.startsWith("image/")&&!/svg|gif/.test(f.type)||/\.(png|jpe?g|webp|bmp|avif)$/i.test(f.name))return"image";
 if(/gif/.test(f.type)||/\.gif$/i.test(f.name))return"image";
 if(f.type.startsWith("audio/")||/\.(mp3|m4a|wav|ogg|oga|flac|aac|opus|wma|aiff?)$/i.test(f.name))return"audio";
 if(f.type.startsWith("video/")||/\.(mp4|m4v|mov|webm|mkv|avi|wmv|flv|3gp|mpe?g)$/i.test(f.name))return"video";
 return"other";
}
function fmtsFor(kind){
 if(kind==="image")return["jpg","png",...(T.canWebp?["webp"]:[])];
 if(kind==="audio")return["mp3","m4a","wav","ogg","flac"];
 if(kind==="video")return["mp4","webm","gif","mp3","m4a","wav"];
 return[];
}
function defFmt(kind,f){
 const e=ext(f.name);
 if(kind==="image")return e==="jpg"||e==="jpeg"?"png":"jpg";
 if(kind==="audio")return e==="mp3"?"m4a":"mp3";
 if(kind==="video")return e==="mp4"?"mp3":"mp4";
 return"";
}
async function convertImage(f,fmt,q){
 const im=await T.loadImage(f);
 let w=im.naturalWidth,h=im.naturalHeight;const s=T.scaleFor(w,h);w=Math.round(w*s);h=Math.round(h*s);
 const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");
 if(fmt==="jpg"){g.fillStyle="#fff";g.fillRect(0,0,w,h)}
 g.drawImage(im,0,0,w,h);
 const b=await T.canvasBlob(c,OUT[fmt].mime,q/100);
 if(b.type!==OUT[fmt].mime)throw new Error("This browser can't save "+OUT[fmt].label);
 return b;
}

Tools.add({id:"convert",cat:"convert",name:"File converter",desc:"Convert images, audio, and video between formats. HEIC photos too.",icon:"convert",color:"#4c9bff",kw:"heic jpg png webp mp3 mp4 wav gif mov audio video image format change",
render(root,ctx){
 const items=[];let busy=false;
 const opts={q:90,ab:"192k",vq:"balanced"};
 const status=h("p",{class:"note"});
 const list=h("div",{class:"rows"});
 const q=h("input",{type:"range",min:50,max:100,value:90,oninput:()=>{opts.q=+q.value;qv.textContent=q.value}});
 const qv=h("b",{},"90");
 const ab=T.sel([["128k","128 kbps"],["192k","192 kbps"],["256k","256 kbps"],["320k","320 kbps"]],"192k",v=>opts.ab=v);
 const vq=T.sel([["small","Smaller file"],["balanced","Balanced"],["best","Best quality"]],"balanced",v=>opts.vq=v);
 const fImg=T.field("Image quality ",h("div",{class:"rowf"},q,qv));
 const fAud=T.field("Audio quality",ab),fVid=T.field("Video quality",vq);
 const optsP=T.panel("Options",h("div",{class:"grid3"},fImg,fAud,fVid));
 const go=h("button",{class:"btn pri",type:"button",onclick:()=>run()},icon("convert"),"Convert");
 const zip=h("button",{class:"btn",type:"button",onclick:async()=>{const d=items.filter(i=>i.res);if(!d.length)return;T.save(await T.zip(d.map(i=>({name:i.res.name,blob:i.res.blob}))),"converted.zip")}},icon("download"),"Save all as .zip");
 const clear=h("button",{class:"btn danger",type:"button",onclick:()=>{if(busy)return;for(const i of items)if(i.url)URL.revokeObjectURL(i.url);items.length=0;redraw()}},"Clear");
 const bar=h("div",{class:"rowf"},go,zip,clear);
 const dz=T.drop({accept:"image/*,audio/*,video/*,.heic,.heif,.mkv,.flac,.m4a,.mov",title:"Drop files to convert",sub:"Photos, music, or videos. Tap to choose.",onFiles:add});
 ctx.onPaste=add;
 root.append(dz,optsP,list,bar,status);

 function add(fs){
  for(const f of fs){
   const kind=kindOf(f);const it={f,kind,fmt:defFmt(kind,f),row:T.row(),res:null,fmts:fmtsFor(kind)};items.push(it);
   if(kind==="image"&&!T.isHeic(f)){it.url=URL.createObjectURL(f)}
  }
  redraw();
 }
 function drawRow(it){
  const r=it.row;
  r.thumb(it.url?h("img",{src:it.url,alt:""}):h("span",{},(ext(it.f.name)||it.kind).toUpperCase().slice(0,4)));
  r.name(it.f.name);
  if(it.kind==="other"){r.sub("Can't convert this type of file");r.acts(h("button",{class:"btn sm danger",type:"button",onclick:()=>rm(it)},"Remove"));return}
  r.sub(it.res?[bytes(it.f.size)+" → "+bytes(it.res.blob.size)+" ",h("span",{class:it.res.blob.size<=it.f.size?"chip ok":"chip"},pct(it))]:it.err?h("span",{class:"badc"},it.err):bytes(it.f.size)+" · "+it.kind);
  const sel=T.sel(it.fmts.map(x=>[x,OUT[x].label]),it.fmt,v=>{it.fmt=v;it.res=null;it.err=null;drawRow(it);upd()});
  sel.disabled=busy;
  r.acts(sel,it.res?T.saveBtns(it.res.blob,it.res.name):null,h("button",{class:"btn sm sq",type:"button","aria-label":"Remove "+it.f.name,disabled:busy,onclick:()=>rm(it)},"✕"));
 }
 const pct=it=>{const d=Math.round((1-it.res.blob.size/it.f.size)*100);return d>0?"−"+d+"%":d<0?"+"+(-d)+"%":"same"};
 function rm(it){if(busy)return;if(it.url)URL.revokeObjectURL(it.url);items.splice(items.indexOf(it),1);redraw()}
 function redraw(){list.replaceChildren(...items.map(i=>{drawRow(i);return i.row.el}));upd();dz.classList.toggle("small",items.length>0)}
 function upd(){
  const has=k=>items.some(i=>i.kind===k||(k==="audio"&&i.kind==="video"&&["mp3","m4a","ogg"].includes(i.fmt)));
  fImg.hidden=!has("image");fAud.hidden=!has("audio");fVid.hidden=!items.some(i=>i.kind==="video");
  optsP.hidden=!items.length;list.hidden=!items.length;bar.hidden=!items.length;
  const todo=items.filter(i=>i.kind!=="other"&&!i.res);
  go.disabled=busy||!todo.length;go.lastChild.textContent=todo.length>1?"Convert "+todo.length+" files":"Convert";
  zip.hidden=items.filter(i=>i.res).length<2;
 }
 async function run(){
  if(busy)return;busy=true;status.textContent="";
  for(const it of items.filter(i=>i.kind!=="other"&&!i.res)){
   it.err=null;drawRow(it);it.row.busy(true);
   try{
    let blob;
    if(it.kind==="image")blob=await convertImage(it.f,it.fmt,opts.q);
    else{
     const data=await runFF(it.f,ext(it.f.name)||"bin",it.fmt,ffArgs(it.fmt,opts),{status:m=>status.textContent=m,progress:p=>{it.row.busy(false);it.row.progress(p)}});
     blob=new Blob([data],{type:OUT[it.fmt].mime});status.textContent="";
    }
    it.res={blob,name:stem(it.f.name)+"."+it.fmt};
    it.row.busy(false);it.row.progress(0);
   }catch(e){it.err=e.message||"Something went wrong";it.row.busy(false)}
   drawRow(it);
  }
  busy=false;redraw();
  const done=items.filter(i=>i.res).length;if(done)toast(done+(done===1?" file":" files")+" ready");
 }
 upd();
 ctx.cleanup(()=>items.forEach(i=>i.url&&URL.revokeObjectURL(i.url)));
}});

Tools.add({id:"trim",cat:"convert",name:"Trim audio and video",desc:"Cut a clip down to just the part you want.",icon:"scissors",color:"#f0647a",kw:"cut clip shorten split mp3 mp4 video audio",
render(root,ctx){
 let file=null,url=null,media=null,dur=0;
 const out=h("div",{class:"stack"});
 const dz=T.drop({accept:"audio/*,video/*,.mov,.mkv",multiple:false,title:"Drop a video or audio file",onFiles:fs=>load(fs[0])});
 root.append(dz,out);
 ctx.onPaste=fs=>load(fs[0]);
 const fmtT=s=>{s=Math.max(0,s);const m=Math.floor(s/60);return m+":"+(s%60).toFixed(1).padStart(4,"0")};
 function load(f){
  const k=kindOf(f);if(k!=="audio"&&k!=="video"){toast("Choose an audio or video file");return}
  if(url)URL.revokeObjectURL(url);file=f;url=URL.createObjectURL(f);out.replaceChildren();dz.classList.add("small");
  media=h(k==="video"?"video":"audio",{src:url,controls:true,playsinline:true,style:{width:"100%",borderRadius:"16px",maxHeight:"46vh"}});
  const a=h("input",{type:"number",min:0,step:.1,value:0}),b=h("input",{type:"number",min:0,step:.1,value:0});
  const precise=h("input",{type:"checkbox",checked:k==="video"});
  const info=h("p",{class:"note"},"Set where the clip starts and ends. Use the player to find the spots.");
  const status=h("p",{class:"note"});
  const res=h("div");
  const mk=(inp,label)=>h("div",{class:"rowf"},h("div",{class:"grow"},T.field(label,inp)),h("button",{class:"btn sm",type:"button",onclick:()=>{inp.value=media.currentTime.toFixed(1);chk()}},"Use current time"));
  const chk=()=>{const s=+a.value,e=+b.value;go.disabled=!(e>s)};
  media.addEventListener("loadedmetadata",()=>{dur=media.duration||0;b.value=dur.toFixed(1);info.textContent="Length "+fmtT(dur)+". Set where the clip starts and ends.";chk()});
  const go=h("button",{class:"btn pri",type:"button",onclick:async()=>{
   go.disabled=true;res.replaceChildren();status.textContent="";
   const row=T.row();row.name(stem(file.name)+" (trimmed)").sub("Working…").busy(true);res.append(row.el);
   try{
    const e0=ext(file.name)||"mp4";const s=+a.value,e=+b.value;
    const args=["-ss",String(s),"-to",String(e),...(precise.checked?(k==="video"?["-c:v","libx264","-preset","veryfast","-crf","23","-c:a","aac"]:["-c:a",e0==="mp3"?"libmp3lame":e0==="m4a"?"aac":"pcm_s16le"]):["-c","copy"])];
    const data=await runFF(file,e0,e0,args,{status:m=>status.textContent=m,progress:p=>{row.busy(false);row.progress(p)}});
    const blob=new Blob([data],{type:file.type||"application/octet-stream"});status.textContent="";
    row.busy(false);row.progress(0).sub(fmtT(e-s)+" · "+bytes(blob.size)).acts(T.saveBtns(blob,stem(file.name)+" trimmed."+e0));
   }catch(er){row.busy(false);row.sub(h("span",{class:"badc"},er.message))}
   go.disabled=false;chk();
  }},icon("scissors"),"Trim");
  out.append(T.panel("",media),T.panel("Cut points",h("div",{class:"grid2"},mk(a,"Start (seconds)"),mk(b,"End (seconds)")),info,
   h("label",{class:"chk",style:{marginTop:"10px"}},precise,"Exact cut (slower, but accurate to the frame)")),h("div",{class:"rowf"},go),status,res);
  a.oninput=b.oninput=chk;
 }
 ctx.cleanup(()=>{url&&URL.revokeObjectURL(url)});
}});
})();
