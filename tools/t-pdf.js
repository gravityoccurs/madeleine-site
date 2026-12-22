/* PDF tools: merge, organize pages, images to PDF, PDF to images, shrink. pdf-lib builds files; pdf.js draws pages. */
(function(){
const T=Tools.T;
const {h,icon,bytes,stem,ext,toast}=T;
const isPdf=f=>f.type==="application/pdf"||/\.pdf$/i.test(f.name);
const isImg=f=>T.isHeic(f)||f.type.startsWith("image/")||/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name);
let pdfjsP=null;
async function pdfjs(){
 if(!pdfjsP)pdfjsP=T.mod("vendor/pdf.min.mjs").then(m=>{m.GlobalWorkerOptions.workerSrc=new URL("vendor/pdf.worker.min.mjs",document.baseURI).href;return m});
 return pdfjsP;
}
const kill=d=>{try{if(d){if(d.destroy)d.destroy();else if(d._task)d._task.destroy()}}catch{}};
async function openDoc(f){
 const lib=await pdfjs();const buf=await f.arrayBuffer();
 try{const task=lib.getDocument({data:new Uint8Array(buf.slice(0))});const d=await task.promise;d._task=task;return d}
 catch(e){throw new Error(e&&e.name==="PasswordException"?"This PDF is password protected":"Couldn't read "+f.name)}
}
async function renderPage(doc,n,width,scale){
 const page=await doc.getPage(n);const base=page.getViewport({scale:1});
 const s=scale||width/base.width;const vp=page.getViewport({scale:s});
 const c=document.createElement("canvas");c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);
 const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);
 await page.render({canvasContext:g,viewport:vp}).promise;
 return{canvas:c,w:base.width,h:base.height};
}
async function lib(){await T.load("vendor/pdf-lib.min.js");return PDFLib}
async function loadLib(f){const L=await lib();const buf=await f.arrayBuffer();try{return await L.PDFDocument.load(buf,{ignoreEncryption:true})}catch{throw new Error("Couldn't read "+f.name)}}
const pdfBlob=u8=>new Blob([u8],{type:"application/pdf"});
function parseRange(str,max){ // "1-3, 5, 8-" -> [0,1,2,4,7..]
 const out=[];for(const part of str.split(",")){const m=part.trim().match(/^(\d*)\s*-?\s*(\d*)$/);if(!m||(!m[1]&&!m[2]))continue;
  const dash=part.includes("-");let a=m[1]?+m[1]:1,b=dash?(m[2]?+m[2]:max):a;if(a>b)[a,b]=[b,a];
  for(let i=Math.max(1,a);i<=Math.min(max,b);i++)if(!out.includes(i-1))out.push(i-1)}
 return out;
}
const mv=(arr,i,d)=>{const j=i+d;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]]};

/* Turn any image into bytes pdf-lib can embed. */
async function embedImage(pdf,f){
 const L=PDFLib;let bytesArr,kind;
 if(/jpe?g$/i.test(f.name)||f.type==="image/jpeg"){bytesArr=new Uint8Array(await f.arrayBuffer());kind="jpg"}
 else if(/png$/i.test(f.name)||f.type==="image/png"){bytesArr=new Uint8Array(await f.arrayBuffer());kind="png"}
 else{
  const im=await T.loadImage(f);const s=T.scaleFor(im.naturalWidth,im.naturalHeight);const c=document.createElement("canvas");c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);
  const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
  bytesArr=new Uint8Array(await(await T.canvasBlob(c,"image/jpeg",.92)).arrayBuffer());kind="jpg";
 }
 try{return kind==="jpg"?await pdf.embedJpg(bytesArr):await pdf.embedPng(bytesArr)}
 catch{ // odd JPEGs (CMYK) or PNGs: redraw through canvas
  const im=await T.loadImage(f);const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0);
  return pdf.embedJpg(new Uint8Array(await(await T.canvasBlob(c,"image/jpeg",.92)).arrayBuffer()));
 }
}
const PAGE={a4:[595.28,841.89],letter:[612,792]};
function addImagePage(pdf,img,o){
 const iw=img.width,ih=img.height;
 if(o.size==="fit"){const m=o.margin;const p=pdf.addPage([iw+m*2,ih+m*2]);p.drawImage(img,{x:m,y:m,width:iw,height:ih});return}
 let[pw,ph]=PAGE[o.size];if(iw>ih)[pw,ph]=[ph,pw];
 const m=o.margin,aw=pw-m*2,ah=ph-m*2;const s=Math.min(aw/iw,ah/ih);const w=iw*s,hh=ih*s;
 const p=pdf.addPage([pw,ph]);p.drawImage(img,{x:(pw-w)/2,y:(ph-hh)/2,width:w,height:hh});
}

/* A tiny reorderable list used by merge and images to PDF. */
function fileList(root,ctx,o){
 const items=[];const list=h("div",{class:"rows"});
 const dz=T.drop({accept:o.accept,title:o.title,sub:o.sub,onFiles:fs=>add(fs)});
 ctx.onPaste=fs=>add(fs);
 const bar=h("div",{class:"rowf"});
 root.append(dz,o.controls||"",list,bar);
 function add(fs){
  fs=fs.filter(o.ok);if(!fs.length){toast(o.bad);return}
  for(const f of fs){const it={f,row:T.row()};items.push(it);o.prep&&o.prep(it,draw)}
  draw();
 }
 function draw(){
  list.replaceChildren(...items.map((it,i)=>{
   const r=it.row;r.name(it.f.name).sub(o.sub1?o.sub1(it):bytes(it.f.size));
   if(it.thumb)r.thumb(it.thumb);else r.thumb(isPdf(it.f)?"PDF":"IMG");
   r.acts(
    h("button",{class:"btn sm sq",type:"button","aria-label":"Move up",disabled:i===0,onclick:()=>{mv(items,i,-1);draw()}},"↑"),
    h("button",{class:"btn sm sq",type:"button","aria-label":"Move down",disabled:i===items.length-1,onclick:()=>{mv(items,i,1);draw()}},"↓"),
    h("button",{class:"btn sm sq",type:"button","aria-label":"Remove "+it.f.name,onclick:()=>{items.splice(i,1);draw()}},"✕"));
   return r.el}));
  dz.classList.toggle("small",items.length>0);
  bar.replaceChildren(...(items.length?o.bar(items,draw):[]));
 }
 draw();
 return{items,draw};
}

/* ---------- Merge ---------- */
Tools.add({id:"pdf-merge",cat:"pdf",name:"Merge PDFs",desc:"Combine PDFs (and photos) into one file, in the order you want.",icon:"layers",color:"#ff5d4d",kw:"combine join pdf together append",
render(root,ctx){
 const res=h("div");
 const fl=fileList(root,ctx,{accept:"application/pdf,.pdf,image/*,.heic",title:"Drop PDFs to merge",sub:"You can add photos too. Use the arrows to set the order.",ok:f=>isPdf(f)||isImg(f),bad:"Choose PDF files or images",
  async prep(it,draw){
   try{
    if(isPdf(it.f)){const doc=await openDoc(it.f);it.pages=doc.numPages;const r=await renderPage(doc,1,90);it.thumb=r.canvas;it.thumb.style.cssText="width:100%;height:100%;object-fit:cover";kill(doc)}
    else{it.pages=1;if(!T.isHeic(it.f)){const u=ctx.url(it.f);it.thumb=h("img",{src:u,alt:""})}}
   }catch(e){it.err=e.message}
   draw();
  },
  sub1:it=>it.err?h("span",{class:"badc"},it.err):bytes(it.f.size)+(it.pages?" · "+it.pages+(it.pages===1?" page":" pages"):""),
  bar:(items)=>{
   const ok=items.filter(i=>!i.err);
   return[h("button",{class:"btn pri",type:"button",disabled:ok.length<1,onclick:async e=>{
     const btn=e.currentTarget;btn.disabled=true;res.replaceChildren();const r=T.row();r.name("merged.pdf").sub("Working…").busy(true);res.append(r.el);
     try{
      const L=await lib();const out=await L.PDFDocument.create();let n=0;
      for(const it of ok){
       if(isPdf(it.f)){const src=await loadLib(it.f);const pg=await out.copyPages(src,src.getPageIndices());pg.forEach(p=>out.addPage(p))}
       else{const img=await embedImage(out,it.f);addImagePage(out,img,{size:"fit",margin:0})}
       r.busy(false);r.progress(++n/ok.length);
      }
      const blob=pdfBlob(await out.save());r.busy(false);r.progress(0).sub(out.getPageCount()+" pages · "+bytes(blob.size)).acts(T.saveBtns(blob,"merged.pdf"));
     }catch(er){r.busy(false).sub(h("span",{class:"badc"},er.message))}
     btn.disabled=false;
    }},icon("layers"),ok.length>1?"Merge "+ok.length+" files":"Merge")]}
 });
 root.append(res);
}});

/* ---------- Organize pages ---------- */
Tools.add({id:"pdf-pages",cat:"pdf",name:"Organize PDF pages",desc:"Reorder, rotate, delete, or pull out pages. Split into smaller files.",icon:"grid",color:"#ff8a2b",kw:"split extract rotate delete remove reorder pages pdf separate",
render(root,ctx){
 let file=null,doc=null,pages=[];
 const dz=T.drop({accept:"application/pdf,.pdf",multiple:false,title:"Drop a PDF",sub:"Tap pages to select them, then use the buttons.",onFiles:fs=>load(fs[0])});
 ctx.onPaste=fs=>load(fs[0]);
 const tools=h("div",{class:"panel"}),grid=h("div",{class:"thumbs"}),res=h("div",{class:"stack"}),status=h("p",{class:"note"});
 root.append(dz,tools,status,grid,res);tools.hidden=true;
 ctx.cleanup(()=>{try{doc&&kill(doc)}catch{}});
 async function load(f){
  if(!isPdf(f)){toast("Choose a PDF");return}
  try{
   if(doc)kill(doc);doc=await openDoc(f);file=f;pages=[];res.replaceChildren();
   const n=doc.numPages;dz.classList.add("small");tools.hidden=false;grid.replaceChildren();
   for(let i=0;i<n;i++)pages.push({i,rot:0,sel:false,canvas:null});
   buildTools();draw();
   for(let k=0;k<n;k++){status.textContent="Drawing pages… "+(k+1)+" of "+n;
    const p=pages.find(x=>x.i===k);if(!p||!doc)break;
    const r=await renderPage(doc,k+1,200);p.canvas=r.canvas;const slot=grid.querySelector('[data-i="'+k+'"] .cv');if(slot)slot.replaceChildren(p.canvas);}
   status.textContent="";
  }catch(e){status.textContent="";toast(e.message)}
 }
 const sel=()=>pages.filter(p=>p.sel);
 function draw(){
  grid.replaceChildren(...pages.map((p,idx)=>{
   const cv=h("div",{class:"cv"},p.canvas||"…");if(p.canvas)p.canvas.style.transform="rotate("+p.rot+"deg)";
   const el=h("div",{class:"pg"+(p.sel?" sel":""),"data-i":p.i,tabindex:"0",role:"checkbox","aria-checked":String(p.sel),"aria-label":"Page "+(idx+1),
    onclick:()=>{p.sel=!p.sel;draw();info()},onkeydown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();p.sel=!p.sel;draw();info()}}},
    cv,h("div",{class:"tick"},"✓"),h("div",{class:"n"},"Page "+(idx+1)));
   return el}));
  info();
 }
 let infoEl;
 function info(){if(infoEl)infoEl.textContent=pages.length+" pages · "+sel().length+" selected"}
 function buildTools(){
  infoEl=h("b",{});
  const target=()=>sel().length?sel():pages;
  const rot=d=>()=>{target().forEach(p=>p.rot=((p.rot+d)%360+360)%360);draw()};
  const move=d=>()=>{const s=new Set(sel());if(!s.size)return;const a=pages;if(d<0)for(let i=1;i<a.length;i++){if(s.has(a[i])&&!s.has(a[i-1]))[a[i],a[i-1]]=[a[i-1],a[i]]}else for(let i=a.length-2;i>=0;i--){if(s.has(a[i])&&!s.has(a[i+1]))[a[i],a[i+1]]=[a[i+1],a[i]]}draw()};
  const del=()=>{const s=sel();if(!s.length)return;if(s.length===pages.length){toast("Keep at least one page");return}pages=pages.filter(p=>!p.sel);draw()};
  const every=h("input",{type:"number",min:1,value:1,inputmode:"numeric",style:{width:"90px"}});
  const build=async list=>{const L=await lib();const src=await loadLib(file);const out=await L.PDFDocument.create();
   const cp=await out.copyPages(src,list.map(p=>p.i));cp.forEach((pg,k)=>{const base=pg.getRotation().angle||0;pg.setRotation(L.degrees((base+list[k].rot)%360));out.addPage(pg)});return pdfBlob(await out.save())};
  const result=async(blob,name,extra)=>{const r=T.row();r.name(name).sub(bytes(blob.size)+(extra||"")).acts(T.saveBtns(blob,name));res.prepend(r.el)};
  const guard=fn=>async e=>{const b=e.currentTarget;b.disabled=true;try{await fn()}catch(er){toast(er.message)}b.disabled=false};
  tools.replaceChildren(
   h("div",{class:"rowf"},infoEl),
   h("div",{class:"rowf",style:{marginTop:"10px"}},
    h("button",{class:"btn sm",type:"button",onclick:()=>{pages.forEach(p=>p.sel=true);draw()}},"Select all"),
    h("button",{class:"btn sm",type:"button",onclick:()=>{pages.forEach(p=>p.sel=false);draw()}},"None"),
    h("button",{class:"btn sm",type:"button",onclick:rot(-90)},"⟲ Rotate"),h("button",{class:"btn sm",type:"button",onclick:rot(90)},"⟳ Rotate"),
    h("button",{class:"btn sm",type:"button",onclick:move(-1)},"← Earlier"),h("button",{class:"btn sm",type:"button",onclick:move(1)},"Later →"),
    h("button",{class:"btn sm danger",type:"button",onclick:del},"Delete")),
   h("div",{class:"rowf",style:{marginTop:"14px"}},
    h("button",{class:"btn pri",type:"button",onclick:guard(async()=>result(await build(pages),stem(file.name)+" edited.pdf"," · "+pages.length+" pages"))},icon("download"),"Save PDF"),
    h("button",{class:"btn",type:"button",onclick:guard(async()=>{const s=sel();if(!s.length){toast("Tap some pages first");return}result(await build(s),stem(file.name)+" pages.pdf"," · "+s.length+" pages")})},"Extract selected"),
    h("span",{class:"rowf"},h("span",{class:"note"},"Split every"),every,h("span",{class:"note"},"pages"),
     h("button",{class:"btn",type:"button",onclick:guard(async()=>{const n=Math.max(1,+every.value||1),files=[];
      for(let k=0;k<pages.length;k+=n){files.push({name:stem(file.name)+" part "+(files.length+1)+".pdf",blob:await build(pages.slice(k,k+n))})}
      T.save(await T.zip(files),stem(file.name)+" split.zip");toast(files.length+" files")})},"Split"))));
 }
}});

/* ---------- Images to PDF ---------- */
Tools.add({id:"img2pdf",cat:"pdf",name:"Images to PDF",desc:"Turn photos or scans into one PDF with the page size you choose.",icon:"image",color:"#4cc3ff",kw:"photos jpg png scan convert document pages",
render(root,ctx){
 const o={size:"a4",margin:0};
 const size=T.sel([["a4","A4"],["letter","US Letter"],["fit","Same size as image"]],"a4",v=>o.size=v);
 const mar=T.sel([[0,"None"],[18,"Small"],[36,"Medium"]],0,v=>o.margin=+v);
 const res=h("div");
 const fl=fileList(root,ctx,{accept:"image/*,.heic,.heif",title:"Drop images here",sub:"Order them with the arrows. Tap to choose, or paste.",ok:isImg,bad:"Choose images",
  controls:T.panel("Page",h("div",{class:"grid2"},T.field("Page size",size),T.field("Margin",mar))),
  prep(it,draw){if(!T.isHeic(it.f)){it.thumb=h("img",{src:ctx.url(it.f),alt:""});draw()}},
  bar:items=>[h("button",{class:"btn pri",type:"button",onclick:async e=>{
    const btn=e.currentTarget;btn.disabled=true;res.replaceChildren();const r=T.row();r.name("images.pdf").sub("Working…").busy(true);res.append(r.el);
    try{const L=await lib();const out=await L.PDFDocument.create();let n=0;
     for(const it of items){const img=await embedImage(out,it.f);addImagePage(out,img,o);r.busy(false);r.progress(++n/items.length)}
     const blob=pdfBlob(await out.save());r.busy(false);r.progress(0).sub(items.length+" pages · "+bytes(blob.size)).acts(T.saveBtns(blob,"images.pdf"));
    }catch(er){r.busy(false).sub(h("span",{class:"badc"},er.message))}
    btn.disabled=false;
   }},icon("file"),"Make PDF")]
 });
 root.append(res);
}});

/* ---------- PDF to images ---------- */
Tools.add({id:"pdf2img",cat:"pdf",name:"PDF to images",desc:"Save PDF pages as PNG or JPG pictures.",icon:"file",color:"#34d4f0",kw:"pdf png jpg export pages pictures screenshot",
render(root,ctx){
 let file=null,doc=null;const o={scale:2,fmt:"png"};
 const dz=T.drop({accept:"application/pdf,.pdf",multiple:false,title:"Drop a PDF",onFiles:fs=>load(fs[0])});
 ctx.onPaste=fs=>load(fs[0]);
 const panel=h("div");const out=h("div",{class:"thumbs"});const bar=h("div",{class:"rowf"});const status=h("p",{class:"note"});
 root.append(dz,panel,status,out,bar);panel.hidden=true;
 ctx.cleanup(()=>{try{doc&&kill(doc)}catch{}});
 async function load(f){
  if(!isPdf(f)){toast("Choose a PDF");return}
  try{
   if(doc)kill(doc);doc=await openDoc(f);file=f;dz.classList.add("small");out.replaceChildren();bar.replaceChildren();
   const range=h("input",{type:"text",placeholder:"All pages, or like 1-3, 5",value:""});
   const q=T.sel([[1,"Standard"],[2,"High"],[3,"Very high"]],2,v=>o.scale=+v);
   const fmt=T.sel([["png","PNG"],["jpg","JPG"]],"png",v=>o.fmt=v);
   const go=h("button",{class:"btn pri",type:"button",onclick:async()=>{
     go.disabled=true;out.replaceChildren();bar.replaceChildren();const files=[];
     const idx=range.value.trim()?parseRange(range.value,doc.numPages):[...Array(doc.numPages).keys()];
     if(!idx.length){toast("That page range is empty");go.disabled=false;return}
     try{
      for(let k=0;k<idx.length;k++){
       status.textContent="Page "+(k+1)+" of "+idx.length+"…";
       const r=await renderPage(doc,idx[k]+1,0,o.scale*1.333);
       const type=o.fmt==="jpg"?"image/jpeg":"image/png";const blob=await T.canvasBlob(r.canvas,type,.92);
       const name=stem(file.name)+" page "+(idx[k]+1)+"."+o.fmt;files.push({name,blob});
       const th=h("div",{class:"pg"},h("div",{class:"cv"},h("img",{src:ctx.url(blob),alt:name,style:{maxHeight:"150px"}})),h("div",{class:"n"},"Page "+(idx[k]+1)+" · "+bytes(blob.size)),h("div",{style:{textAlign:"center",marginTop:"6px"}},T.saveBtns(blob,name)));
       out.append(th);
      }
      status.textContent="";
      if(files.length>1)bar.append(h("button",{class:"btn pri",type:"button",onclick:async()=>T.save(await T.zip(files),stem(file.name)+" pages.zip")},icon("download"),"Save all as .zip"));
     }catch(e){status.textContent="";toast(e.message)}
     go.disabled=false;
   }},"Make pictures");
   panel.replaceChildren(T.panel(f.name+" · "+doc.numPages+(doc.numPages===1?" page":" pages"),h("div",{class:"grid3"},T.field("Pages",range),T.field("Quality",q),T.field("Format",fmt)),h("div",{class:"rowf",style:{marginTop:"12px"}},go)));
   panel.hidden=false;
  }catch(e){toast(e.message)}
 }
}});

/* ---------- Shrink PDF ---------- */
Tools.add({id:"pdf-shrink",cat:"pdf",name:"Shrink a PDF",desc:"Make a big scanned PDF smaller so it will email or upload.",icon:"compress",color:"#a3e635",kw:"compress reduce size smaller pdf email upload scan",
render(root,ctx){
 let file=null,doc=null;const o={lvl:"med"};
 const LV={low:{s:1.0,q:.5,l:"Smallest file"},med:{s:1.5,q:.7,l:"Balanced"},high:{s:2.0,q:.85,l:"Best quality"}};
 const dz=T.drop({accept:"application/pdf,.pdf",multiple:false,title:"Drop a PDF to shrink",onFiles:fs=>load(fs[0])});
 ctx.onPaste=fs=>load(fs[0]);
 const panel=h("div"),res=h("div");
 root.append(dz,panel,res);panel.hidden=true;
 ctx.cleanup(()=>{try{doc&&kill(doc)}catch{}});
 async function load(f){
  if(!isPdf(f)){toast("Choose a PDF");return}
  try{
   if(doc)kill(doc);doc=await openDoc(f);file=f;dz.classList.add("small");res.replaceChildren();
   const lv=T.sel(Object.entries(LV).map(([k,v])=>[k,v.l]),"med",v=>o.lvl=v);
   const go=h("button",{class:"btn pri",type:"button",onclick:async()=>{
    go.disabled=true;res.replaceChildren();const r=T.row();r.name(stem(file.name)+" small.pdf").sub("Working…").busy(true);res.append(r.el);
    try{
     const L=await lib();const out=await L.PDFDocument.create();const cfg=LV[o.lvl];const n=doc.numPages;
     for(let k=1;k<=n;k++){
      const r1=await renderPage(doc,k,0,cfg.s);
      const jb=await T.canvasBlob(r1.canvas,"image/jpeg",cfg.q);const img=await out.embedJpg(new Uint8Array(await jb.arrayBuffer()));
      const p=out.addPage([r1.w,r1.h]);p.drawImage(img,{x:0,y:0,width:r1.w,height:r1.h});
      r.busy(false);r.progress(k/n);
     }
     const blob=pdfBlob(await out.save());r.busy(false);r.progress(0);
     const d=Math.round((1-blob.size/file.size)*100);
     if(blob.size>=file.size){r.sub([bytes(file.size)+" → "+bytes(blob.size)+" ",h("span",{class:"chip"},"already small"),h("div",{class:"note"},"This one is already compact. Try “Smallest file”, or keep the original.")]).acts(T.saveBtns(blob,stem(file.name)+" small.pdf"))}
     else r.sub([bytes(file.size)+" → "+bytes(blob.size)+" ",h("span",{class:"chip ok"},"−"+d+"%")]).acts(T.saveBtns(blob,stem(file.name)+" small.pdf"));
    }catch(er){r.busy(false);r.sub(h("span",{class:"badc"},er.message))}
    go.disabled=false;
   }},icon("compress"),"Shrink");
   panel.replaceChildren(T.panel(f.name+" · "+bytes(f.size)+" · "+doc.numPages+(doc.numPages===1?" page":" pages"),T.field("Quality",lv),h("p",{class:"note",style:{margin:"10px 0"}},h("b",{},"Heads up: "),"each page becomes a picture, so you won't be able to select or search the text afterward. Keep your original."),go));
   panel.hidden=false;
  }catch(e){toast(e.message)}
 }
}});
})();
