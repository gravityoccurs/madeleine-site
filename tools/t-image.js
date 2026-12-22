/* Image tools: compress, resize, crop and rotate, app icons. All in the browser. */
(function(){
const T=Tools.T;
const {h,icon,bytes,stem,ext,toast}=T;
const ACCEPT="image/*,.heic,.heif";
const isImg=f=>T.isHeic(f)||f.type.startsWith("image/")||/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/* Shared "pile of images" component: drop, rows, live reprocessing. */
function batch(root,ctx,o){
 const items=[];let tick=0,timer=null;
 const list=h("div",{class:"rows"});
 const dz=T.drop({accept:ACCEPT,title:o.title||"Drop images here",sub:"JPG, PNG, WebP, GIF, or HEIC. Tap to choose, or paste.",onFiles:add});
 ctx.onPaste=add;
 const zip=h("button",{class:"btn",type:"button",onclick:async()=>{const d=items.filter(i=>i.res);T.save(await T.zip(d.map(i=>({name:i.res.name,blob:i.res.blob}))),o.zipName||"images.zip")}},icon("download"),"Save all as .zip");
 const clear=h("button",{class:"btn danger",type:"button",onclick:()=>{tick++;items.forEach(i=>i.url&&URL.revokeObjectURL(i.url));items.length=0;draw()}},"Clear");
 const bar=h("div",{class:"rowf"},zip,clear);
 root.append(dz);if(o.controls)root.append(o.controls);root.append(list,bar);
 function add(fs){
  fs=fs.filter(isImg);if(!fs.length){toast("Those aren't images");return}
  for(const f of fs){const it={f,row:T.row(),res:null,err:null};if(!T.isHeic(f))it.url=URL.createObjectURL(f);items.push(it)}
  draw();refresh();
 }
 const api={items,
  async img(it){return it.img||(it.img=await T.loadImage(it.f))},
  refresh};
 function drawRow(it){
  const r=it.row;
  r.thumb(it.url?h("img",{src:it.url,alt:""}):"HEIC").name(it.f.name);
  r.sub(it.err?h("span",{class:"badc"},it.err):it.res?it.res.sub:bytes(it.f.size));
  r.acts(it.res?T.saveBtns(it.res.blob,it.res.name):null,h("button",{class:"btn sm sq","aria-label":"Remove "+it.f.name,type:"button",onclick:()=>{tick++;if(it.url)URL.revokeObjectURL(it.url);items.splice(items.indexOf(it),1);draw();refresh()}},"✕"));
 }
 function draw(){
  list.replaceChildren(...items.map(i=>{drawRow(i);return i.row.el}));
  dz.classList.toggle("small",items.length>0);bar.hidden=!items.length;zip.hidden=items.length<2;
 }
 function refresh(){
  clearTimeout(timer);
  timer=setTimeout(async()=>{
   const my=++tick;
   for(const it of items){
    if(my!==tick)return;
    it.row.busy(true);
    try{const r=await o.run(it,api);if(my!==tick)return;it.res=r;it.err=null}
    catch(e){if(my!==tick)return;it.res=null;it.err=e.message||"Something went wrong"}
    it.row.busy(false);drawRow(it);
   }
   if(o.after&&my===tick)o.after(items);
  },180);
 }
 ctx.cleanup(()=>{clearTimeout(timer);tick++;items.forEach(i=>i.url&&URL.revokeObjectURL(i.url))});
 draw();
 return api;
}
function outFmt(sel,f){ // "same" keeps png/webp, everything else becomes jpg
 if(sel!=="same")return sel;
 const e=ext(f.name);return e==="png"||e==="gif"?"png":e==="webp"&&T.canWebp?"webp":"jpg";
}
const EXT={jpg:"jpg",png:"png",webp:"webp"};
async function draw2(im,w,hh,fmt,q){
 const c=document.createElement("canvas");c.width=w;c.height=hh;const g=c.getContext("2d");
 g.imageSmoothingQuality="high";
 if(fmt==="jpg"){g.fillStyle="#fff";g.fillRect(0,0,w,hh)}
 g.drawImage(im,0,0,w,hh);
 const b=await T.canvasBlob(c,T.mime[fmt],q/100);
 if(b.type!==T.mime[fmt])throw new Error("This browser can't save that format");
 return b;
}
const pctTxt=(a,b)=>{const d=Math.round((1-b/a)*100);return d>0?h("span",{class:"chip ok"},"−"+d+"%"):h("span",{class:"chip"},d<0?"+"+(-d)+"%":"same")};

/* ---------- Compress ---------- */
Tools.add({id:"compress",cat:"image",name:"Compress images",desc:"Make photos much smaller. Location and camera info is stripped.",icon:"compress",color:"#34c78f",kw:"shrink reduce size smaller jpg png webp photo exif metadata optimize",
render(root,ctx){
 const o={q:75,fmt:"same",max:0};
 const q=h("input",{type:"range",min:30,max:100,value:75,oninput:()=>{o.q=+q.value;qv.textContent=q.value;b.refresh()}});
 const qv=h("b",{},"75");
 const fmt=T.sel([["same","Keep format"],["jpg","JPG"],...(T.canWebp?[["webp","WebP"]]:[])],"same",v=>{o.fmt=v;b.refresh()});
 const mx=T.sel([[0,"Original size"],[3840,"Up to 3840 px"],[2560,"Up to 2560 px"],[1920,"Up to 1920 px"],[1280,"Up to 1280 px"],[800,"Up to 800 px"]],0,v=>{o.max=+v;b.refresh()});
 const controls=T.panel("Options",h("div",{class:"grid3"},T.field("Quality ",h("div",{class:"rowf"},q,qv)),T.field("Format",fmt),T.field("Largest side",mx)),h("p",{class:"note",style:{marginTop:"8px"}},"Lower quality means a smaller file. 70 to 80 usually looks the same."));
 const b=batch(root,ctx,{title:"Drop images to compress",controls,zipName:"compressed.zip",
  async run(it,api){
   const im=await api.img(it);let w=im.naturalWidth,hh=im.naturalHeight;
   let s=o.max?Math.min(1,o.max/Math.max(w,hh)):1;s=Math.min(s,T.scaleFor(w,hh));
   w=Math.round(w*s);hh=Math.round(hh*s);
   const f=outFmt(o.fmt,it.f);const blob=await draw2(im,w,hh,f,o.q);
   if(blob.size>=it.f.size&&s===1&&f===outFmt("same",it.f)&&ext(it.f.name)!=="heic"&&!T.isHeic(it.f))
    return{blob:it.f,name:it.f.name,sub:[bytes(it.f.size)+" ",h("span",{class:"chip"},"already small")]};
   return{blob,name:stem(it.f.name)+"."+EXT[f],sub:[bytes(it.f.size)+" → "+bytes(blob.size)+" ",pctTxt(it.f.size,blob.size),h("span",{class:"mute"}," "+w+"×"+hh)]};
  }});
}});

/* ---------- Resize ---------- */
Tools.add({id:"resize",cat:"image",name:"Resize images",desc:"Change the size of photos by percent, width, height, or a box.",icon:"resize",color:"#8a7dff",kw:"scale dimensions pixels width height thumbnail instagram email",
render(root,ctx){
 const o={mode:"width",pct:50,w:1280,h:1280,fmt:"same",q:90,noUp:true};
 const modes=T.seg([["pct","Percent"],["width","Width"],["height","Height"],["box","Fit in box"]],"width",v=>{o.mode=v;show();b.refresh()});
 const pct=h("input",{type:"range",min:5,max:200,value:50,oninput:()=>{o.pct=+pct.value;pv.textContent=pct.value+"%";b.refresh()}}),pv=h("b",{},"50%");
 const wI=h("input",{type:"number",min:1,max:20000,value:1280,inputmode:"numeric",oninput:()=>{o.w=+wI.value||1;b.refresh()}});
 const hI=h("input",{type:"number",min:1,max:20000,value:1280,inputmode:"numeric",oninput:()=>{o.h=+hI.value||1;b.refresh()}});
 const pctF=T.field("Scale",h("div",{class:"rowf"},pct,pv)),wF=T.field("Width (px)",wI),hF=T.field("Height (px)",hI);
 const fmt=T.sel([["same","Keep format"],["jpg","JPG"],["png","PNG"],...(T.canWebp?[["webp","WebP"]]:[])],"same",v=>{o.fmt=v;b.refresh()});
 const noUp=h("input",{type:"checkbox",checked:true,onchange:()=>{o.noUp=noUp.checked;b.refresh()}});
 const presets=h("div",{class:"rowf"},...[["Email 800",800],["Web 1200",1200],["Full HD 1920",1920],["4K 3840",3840]].map(([l,v])=>h("button",{class:"btn sm",type:"button",onclick:()=>{modes.set("width");o.mode="width";o.w=v;wI.value=v;show();b.refresh()}},l)));
 const controls=T.panel("Size",modes.el,h("div",{class:"grid3",style:{marginTop:"12px"}},pctF,wF,hF,T.field("Format",fmt)),presets,
  h("label",{class:"chk",style:{marginTop:"10px"}},noUp,"Never make an image bigger than it is"));
 function show(){pctF.hidden=o.mode!=="pct";wF.hidden=o.mode==="pct"||o.mode==="height";hF.hidden=o.mode==="pct"||o.mode==="width"}
 show();
 const b=batch(root,ctx,{title:"Drop images to resize",controls,zipName:"resized.zip",
  async run(it,api){
   const im=await api.img(it);const W=im.naturalWidth,H=im.naturalHeight;let s;
   if(o.mode==="pct")s=o.pct/100;else if(o.mode==="width")s=o.w/W;else if(o.mode==="height")s=o.h/H;else s=Math.min(o.w/W,o.h/H);
   if(o.noUp)s=Math.min(1,s);s=Math.min(s,T.scaleFor(W,H));
   const w=Math.max(1,Math.round(W*s)),hh=Math.max(1,Math.round(H*s));
   const f=outFmt(o.fmt,it.f);const blob=await draw2(im,w,hh,f,o.q);
   return{blob,name:stem(it.f.name)+"."+EXT[f],sub:[W+"×"+H+" → "+w+"×"+hh+" · "+bytes(blob.size)]};
  }});
}});

/* ---------- Crop and rotate ---------- */
Tools.add({id:"crop",cat:"image",name:"Crop and rotate",desc:"Crop to any shape or a ratio like 1:1, rotate, and flip.",icon:"crop",color:"#f0b13a",kw:"cut trim rotate flip mirror square profile picture 16:9 ratio",
render(root,ctx){
 let work=null,name="image",fmtDefault="png";
 let box={x:.1,y:.1,w:.8,h:.8},ratio=0;
 const stage=h("div",{class:"panel",style:{textAlign:"center"}});
 const ctl=h("div",{class:"stack"});
 const dz=T.drop({accept:ACCEPT,multiple:false,title:"Drop an image to crop",sub:"Tap to choose, or paste.",onFiles:fs=>load(fs[0])});
 ctx.onPaste=fs=>load(fs[0]);
 root.append(dz,stage,ctl);stage.hidden=true;ctl.hidden=true;
 let img,cw,cb,url=null;
 async function load(f){
  if(!isImg(f)){toast("Choose an image");return}
  try{
   const im=await T.loadImage(f);const s=T.scaleFor(im.naturalWidth,im.naturalHeight);
   work=document.createElement("canvas");work.width=Math.round(im.naturalWidth*s);work.height=Math.round(im.naturalHeight*s);work.getContext("2d").drawImage(im,0,0,work.width,work.height);
   name=stem(f.name);fmtDefault=/png|gif/i.test(f.type)||/\.(png|gif)$/i.test(f.name)?"png":"jpg";
   box={x:.1,y:.1,w:.8,h:.8};ratio=0;build();
  }catch(e){toast(e.message)}
 }
 function show(){
  const s=Math.min(1,2000/Math.max(work.width,work.height));img.width=Math.round(work.width*s);img.height=Math.round(work.height*s);
  img.getContext("2d").drawImage(work,0,0,img.width,img.height);layout();info();
 }
 function build(){
  dz.classList.add("small");stage.hidden=false;ctl.hidden=false;
  img=h("canvas",{"aria-label":"Image to crop"});
  cb=h("div",{class:"cropbox",role:"group","aria-label":"Crop area"},...["nw","ne","sw","se"].map(c=>h("i",{class:"hd "+c,"data-m":c})));
  cw=h("div",{class:"cropwrap"},h("div",{class:"cropin"},img,cb));stage.replaceChildren(cw);
  cb.addEventListener("pointerdown",e=>{drag(e,e.target.dataset.m||"move")});
  const seg=T.seg([[0,"Free"],["1","1:1"],["0.8","4:5"],["0.75","3:4"],["1.5","3:2"],["1.7778","16:9"],["0.5625","9:16"]],"0",v=>{ratio=+v;if(ratio)fitRatio();layout();info()});
  const fmt=T.sel([["png","PNG"],["jpg","JPG"],...(T.canWebp?[["webp","WebP"]]:[])],fmtDefault,v=>fmtDefault=v);
  const tr=(fn)=>()=>{fn();box={x:.1,y:.1,w:.8,h:.8};if(ratio)fitRatio();show()};
  const rot=dir=>tr(()=>{const c=document.createElement("canvas");c.width=work.height;c.height=work.width;const g=c.getContext("2d");g.translate(c.width/2,c.height/2);g.rotate(dir*Math.PI/2);g.drawImage(work,-work.width/2,-work.height/2);work=c});
  const flip=hz=>tr(()=>{const c=document.createElement("canvas");c.width=work.width;c.height=work.height;const g=c.getContext("2d");if(hz){g.translate(c.width,0);g.scale(-1,1)}else{g.translate(0,c.height);g.scale(1,-1)}g.drawImage(work,0,0);work=c});
  const sv=h("button",{class:"btn pri",type:"button",onclick:async()=>{
   const W=work.width,H=work.height;const sx=Math.round(box.x*W),sy=Math.round(box.y*H),sw=Math.max(1,Math.round(box.w*W)),sh=Math.max(1,Math.round(box.h*H));
   const c=document.createElement("canvas");c.width=sw;c.height=sh;const g=c.getContext("2d");if(fmtDefault==="jpg"){g.fillStyle="#fff";g.fillRect(0,0,sw,sh)}
   g.drawImage(work,sx,sy,sw,sh,0,0,sw,sh);
   try{const bl=await T.canvasBlob(c,T.mime[fmtDefault],.92);T.save(bl,name+" cropped."+fmtDefault);toast("Saved "+sw+"×"+sh)}catch(e){toast(e.message)}
  }},icon("download"),"Crop and save");
  ctl.replaceChildren(T.panel("Shape",seg.el),
   T.panel("Rotate and flip",h("div",{class:"rowf"},
    h("button",{class:"btn sm",type:"button",onclick:rot(-1)},"⟲ Left"),h("button",{class:"btn sm",type:"button",onclick:rot(1)},"⟳ Right"),
    h("button",{class:"btn sm",type:"button",onclick:flip(true)},"⇋ Flip"),h("button",{class:"btn sm",type:"button",onclick:flip(false)},"⇅ Flip"))),
   h("div",{class:"rowf"},T.field("Save as",fmt),sv,h("span",{class:"note",id:"cinfo"})));
  show();
 }
 function fitRatio(){ // keep center, fit inside image
  const W=work.width,H=work.height;const cx=box.x+box.w/2,cy=box.y+box.h/2;
  let w=box.w*W,hh=w/ratio;if(hh>H*.95){hh=H*.95;w=hh*ratio}if(w>W*.95){w=W*.95;hh=w/ratio}
  box.w=w/W;box.h=hh/H;box.x=clamp(cx-box.w/2,0,1-box.w);box.y=clamp(cy-box.h/2,0,1-box.h);
 }
 function layout(){
  const W=img.clientWidth,H=img.clientHeight;
  Object.assign(cb.style,{left:box.x*W+"px",top:box.y*H+"px",width:box.w*W+"px",height:box.h*H+"px"});
 }
 function info(){const i=document.getElementById("cinfo");if(i&&work)i.textContent=Math.round(box.w*work.width)+" × "+Math.round(box.h*work.height)+" px"}
 function drag(e,mode){
  e.preventDefault();const t=e.currentTarget;t.setPointerCapture(e.pointerId);
  const W=img.clientWidth,H=img.clientHeight,sx=e.clientX,sy=e.clientY,b0={...box};
  const mv=ev=>{
   const dx=(ev.clientX-sx)/W,dy=(ev.clientY-sy)/H;
   if(mode==="move"){box.x=clamp(b0.x+dx,0,1-b0.w);box.y=clamp(b0.y+dy,0,1-b0.h)}
   else{
    const west=mode.includes("w"),north=mode[0]==="n";
    const ax=west?b0.x+b0.w:b0.x,ay=north?b0.y+b0.h:b0.y;
    const maxw=west?ax:1-ax,maxh=north?ay:1-ay;
    let w=clamp(west?ax-(b0.x+dx):(b0.x+b0.w+dx)-ax,.03,maxw),hh=clamp(north?ay-(b0.y+dy):(b0.y+b0.h+dy)-ay,.03,maxh);
    if(ratio){const r=ratio*H/W; // box ratio in fractional units
     if(w/hh>r)w=hh*r;else hh=w/r; if(w>maxw){w=maxw;hh=w/r}if(hh>maxh){hh=maxh;w=hh*r}}
    box.w=w;box.h=hh;box.x=west?ax-w:ax;box.y=north?ay-hh:ay;
   }
   layout();info();
  };
  const up=()=>{t.removeEventListener("pointermove",mv);t.removeEventListener("pointerup",up);t.removeEventListener("pointercancel",up)};
  t.addEventListener("pointermove",mv);t.addEventListener("pointerup",up);t.addEventListener("pointercancel",up);
 }
 const onRes=()=>img&&layout();window.addEventListener("resize",onRes);
 ctx.cleanup(()=>{window.removeEventListener("resize",onRes);if(url)URL.revokeObjectURL(url)});
}});

/* ---------- App icons and favicon ---------- */
function icoFile(pngs){
 const n=pngs.length,head=new Uint8Array(6+16*n),dv=new DataView(head.buffer);dv.setUint16(2,1,true);dv.setUint16(4,n,true);let off=head.length;
 pngs.forEach((p,i)=>{const o=6+16*i;head[o]=p.size>=256?0:p.size;head[o+1]=head[o];dv.setUint16(o+4,1,true);dv.setUint16(o+6,32,true);dv.setUint32(o+8,p.bytes.length,true);dv.setUint32(o+12,off,true);off+=p.bytes.length});
 return new Blob([head,...pngs.map(p=>p.bytes)],{type:"image/x-icon"});
}
Tools.add({id:"icons",cat:"image",name:"App icons and favicon",desc:"Turn one picture into every icon size a website or phone app needs.",icon:"phone",color:"#ff8a2b",kw:"favicon ico apple touch icon pwa manifest 192 512 maskable logo",
render(root,ctx){
 let src=null,nm="icon";const o={pad:0,bg:"#0d1117",useBg:false,mpad:12};
 const out=h("div",{class:"stack"});
 const dz=T.drop({accept:ACCEPT,multiple:false,title:"Drop a square logo or picture",sub:"A big one, at least 512×512, works best.",onFiles:fs=>load(fs[0])});
 ctx.onPaste=fs=>load(fs[0]);
 root.append(dz,out);
 const SIZES=[["favicon-16.png",16],["favicon-32.png",32],["apple-touch-icon.png",180,"bg"],["icon-192.png",192],["icon-512.png",512],["icon-512-maskable.png",512,"mask"]];
 async function load(f){
  if(!isImg(f)){toast("Choose an image");return}
  try{src=await T.loadImage(f);nm=stem(f.name);dz.classList.add("small");render()}catch(e){toast(e.message)}
 }
 function mk(size,kind){
  const c=document.createElement("canvas");c.width=c.height=size;const g=c.getContext("2d");g.imageSmoothingQuality="high";
  const bgOn=kind==="bg"||kind==="mask"||o.useBg;
  if(bgOn){g.fillStyle=o.bg;g.fillRect(0,0,size,size)}
  const pad=(kind==="mask"?o.mpad:o.pad)/100;const inner=size*(1-2*pad);
  const s=Math.max(inner/src.naturalWidth,inner/src.naturalHeight);// cover
  const sw=inner/s,sh=inner/s;const sx=(src.naturalWidth-sw)/2,sy=(src.naturalHeight-sh)/2;
  g.drawImage(src,sx,sy,sw,sh,size*pad,size*pad,inner,inner);
  return c;
 }
 let timer,files=[],ui=null;
 const snippet='<link rel="icon" href="favicon.ico" sizes="any">\n<link rel="icon" type="image/png" href="icon-192.png">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<link rel="manifest" href="manifest.webmanifest">\n\n"icons":[{"src":"icon-192.png","sizes":"192x192","type":"image/png"},\n{"src":"icon-512.png","sizes":"512x512","type":"image/png"},\n{"src":"icon-512-maskable.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]';
 function render(){
  if(!ui){
   const bgIn=h("input",{type:"color",value:o.bg,oninput:()=>{o.bg=bgIn.value;render()}});
   const padIn=h("input",{type:"range",min:0,max:30,value:o.pad,oninput:()=>{o.pad=+padIn.value;render()}});
   const useBg=h("input",{type:"checkbox",checked:o.useBg,onchange:()=>{o.useBg=useBg.checked;render()}});
   const tiles=h("div",{class:"thumbs"});
   ui={tiles};
   out.replaceChildren(
    T.panel("Look",h("div",{class:"grid3"},T.field("Background color",bgIn),T.field("Padding",padIn),h("label",{class:"chk"},useBg,"Use color on every size")),
     h("p",{class:"note",style:{marginTop:"8px"}},"The Apple and maskable icons always get the color so nothing looks cut off.")),
    tiles,
    h("div",{class:"rowf"},h("button",{class:"btn pri",type:"button",onclick:async()=>T.save(await T.zip(files),nm+" icons.zip")},icon("download"),"Save all as .zip")),
    T.panel("Add to your website",h("div",{class:"out copyable",onclick:()=>T.copy(snippet)},snippet),h("p",{class:"note"},"Tap the box to copy.")));
  }
  clearTimeout(timer);timer=setTimeout(async()=>{
   const fl=[],tiles=[];
   for(const[n,sz,k]of SIZES){const c=mk(sz,k);const b=await T.canvasBlob(c,"image/png");fl.push({name:n,blob:b});
    tiles.push(h("div",{class:"pg"},h("div",{class:"cv"},h("img",{src:c.toDataURL("image/png"),style:{width:Math.min(sz,120)+"px",height:Math.min(sz,120)+"px",background:"transparent"},alt:n})),h("div",{class:"n"},n.replace(".png","")+" · "+sz)))}
   const icos=[];for(const s of[16,32,48]){const b=await T.canvasBlob(mk(s),"image/png");icos.push({size:s,bytes:new Uint8Array(await b.arrayBuffer())})}
   fl.push({name:"favicon.ico",blob:icoFile(icos)});
   files=fl;ui.tiles.replaceChildren(...tiles);
  },120);
 }
 ctx.cleanup(()=>clearTimeout(timer));
}});
})();
