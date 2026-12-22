/* Collage maker: photo grids and layouts, all in the browser. */
(function(){
const T=Tools.T;
const {h,icon,toast}=T;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const isImg=f=>T.isHeic(f)||f.type.startsWith("image/")||/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name);

/* ---------- layouts: rectangles as fractions of the area, [x,y,w,h] ---------- */
const rowsOf=(counts)=>{const out=[],H=1/counts.length;counts.forEach((c,r)=>{for(let i=0;i<c;i++)out.push([i/c,r*H,1/c,H])});return out};
const colsOf=(counts)=>rowsOf(counts).map(([x,y,w,hh])=>[y,x,hh,w]);
const split=(n,k)=>{const a=[],b=Math.floor(n/k),r=n%k;for(let i=0;i<k;i++)a.push(b+(i<r?1:0));return a}; // n photos into k rows, extras to the first rows
function layoutsFor(n){
 const L=[];const add=(name,rects)=>L.push({name,rects});
 if(n===1){add("Single",[[0,0,1,1]]);return L}
 const rmax=Math.ceil(Math.sqrt(n*1.4));
 for(let k=1;k<=Math.min(n,4);k++){if(n/k<1.5&&k>1)continue;const c=split(n,k);if(k===1)add("One row",rowsOf(c));else add(k+" rows",rowsOf(c))}
 for(let k=2;k<=Math.min(n,4);k++){const c=split(n,k);if(n/k>=1.5||k===2)add(k+" columns",colsOf(c))}
 if(n>=3&&n<=7){ // one big photo and the rest beside or below it
  const rest=n-1,big=.6,col=Array.from({length:rest},(_,i)=>[big,i/rest,1-big,1/rest]);add("Big left",[[0,0,big,1],...col]);
  add("Big right",[[1-big,0,big,1],...col.map(([,y,w,hh])=>[0,y,w,hh])]);
  const row=Array.from({length:rest},(_,i)=>[i/rest,big,1/rest,1-big]);add("Big top",[[0,0,1,big],...row]);
 }
 if(n===3){add("Tall and two",[[0,0,.5,1],[.5,0,.5,.5],[.5,.5,.5,.5]]);add("Two over one",[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,1,.5]])}
 if(n===5)add("Two and three",rowsOf([2,3]));
 if(n===6)add("Three and three",rowsOf([3,3]));
 const seen=new Set();return L.filter(l=>{const k=JSON.stringify(l.rects);if(seen.has(k))return false;seen.add(k);return true})}
const ASPECTS=[["1:1",1],["4:5",.8],["9:16",9/16],["16:9",16/9],["3:2",1.5],["2:3",2/3]];
const SWATCH=["#ffffff","#000000","#ffd6e5","#fff4e0","#d9ecff","#12070c"];
const FONTS=[["Sans","Inter, system-ui, sans-serif"],["Serif","Georgia, 'Times New Roman', serif"],["Handwritten","'Bradley Hand', 'Segoe Script', cursive"]];
const lum=hx=>{const n=parseInt(hx.slice(1),16);return(0.299*(n>>16)+0.587*((n>>8)&255)+0.114*(n&255))/255};
const rr=(c,x,y,w,hh,r)=>{r=Math.min(r,w/2,hh/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+hh,r);c.arcTo(x+w,y+hh,x,y+hh,r);c.arcTo(x,y+hh,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};

Tools.add({id:"collage",cat:"image",name:"Collage maker",desc:"Put photos into a grid or layout, with spacing, rounded corners, a background, and a caption.",icon:"grid",color:"#ff6fa5",kw:"collage layout grid photo frame combine merge instagram story picture",
render(root,ctx){
 const photos=[];let sel=0,layoutIx=0;
 const o={aspect:.8,size:1080,gap:12,pad:16,radius:18,bg:"#ffffff",cap:"",capPos:"bottom",capSize:5,capColor:"#000000",capFont:0,capAuto:true,fmt:"image/jpeg"};
 const cv=h("canvas",{class:"clcv",role:"img","aria-label":"Collage preview"}),wrap=h("div",{class:"clwrap"},cv),hint=h("p",{class:"note"});
 const layouts=h("div",{class:"cllayouts"}),selBox=h("div",{class:"stack"}),result=h("div",{class:"rowf"});
 const dz=T.drop({accept:"image/*,.heic,.heif",title:"Drop photos here",sub:"2 to 12 photos work best. Tap to choose, or paste.",small:true,onFiles:add});
 ctx.onPaste=add;
 async function add(fs){fs=fs.filter(isImg);if(!fs.length){toast("Those aren't images");return}
  for(const f of fs){if(photos.length>=12){toast("12 photos is the most for one collage");break}
   try{const im=await T.loadImage(f);photos.push({im,name:f.name,zoom:1,ox:0,oy:0})}catch(e){toast(e.message)}}
  layoutIx=0;if(photos.length)sel=Math.min(sel,photos.length-1);ui()}
 const dims=()=>{const W=o.size,H=Math.round(W/o.aspect);const s=T.scaleFor(W,H,16000000);return{W:Math.round(W*s),H:Math.round(H*s)}};
 function geometry(W,H){ // rectangles in pixels for the current settings
  const u=W/1080,gap=o.gap*u,pad=o.pad*u,capH=o.cap.trim()?o.capSize/100*W*1.9:0;
  const x0=pad-gap/2,w0=W-2*pad+gap,y0=(o.capPos==="top"?pad+capH:pad)-gap/2,h0=H-2*pad-capH+gap;
  const L=layoutsFor(photos.length)[layoutIx]||layoutsFor(photos.length)[0];
  return{capH,pad,u,cells:L?L.rects.map(([x,y,w,hh])=>({x:x0+x*w0+gap/2,y:y0+y*h0+gap/2,w:w*w0-gap,h:hh*h0-gap})):[]}}
 function draw(c,W,H,preview){
  c.fillStyle=o.bg;c.fillRect(0,0,W,H);const g=geometry(W,H);
  g.cells.forEach((r,i)=>{const p=photos[i];if(!p)return;c.save();rr(c,r.x,r.y,r.w,r.h,o.radius*g.u);c.clip();
   const iw=p.im.naturalWidth,ih=p.im.naturalHeight,s=Math.max(r.w/iw,r.h/ih)*p.zoom,dw=iw*s,dh=ih*s,mx=(dw-r.w)/2,my=(dh-r.h)/2;
   c.drawImage(p.im,r.x+r.w/2-dw/2-p.ox*mx,r.y+r.h/2-dh/2-p.oy*my,dw,dh);c.restore();
   if(preview&&i===sel&&photos.length>1){c.save();c.strokeStyle="#ff6fa5";c.lineWidth=3*(W/1080);rr(c,r.x,r.y,r.w,r.h,o.radius*g.u);c.stroke();c.restore()}});
  if(g.capH){c.fillStyle=o.capAuto?lum(o.bg)>.55?"#111111":"#ffffff":o.capColor;c.font="600 "+Math.round(o.capSize/100*W)+"px "+FONTS[o.capFont][1];c.textAlign="center";c.textBaseline="middle";
   const cy=o.capPos==="top"?g.pad+g.capH/2:H-g.pad-g.capH/2;let t=o.cap.trim();const maxW=W-2*g.pad;while(c.measureText(t).width>maxW&&t.length>1)t=t.slice(0,-2).trimEnd()+"…";c.fillText(t,W/2,cy)}}
 function paint(){const{W,H}=dims();const maxW=Math.min(wrap.clientWidth||600,620),dw=Math.min(maxW,W),dh=dw*H/W,dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(dw*dpr);cv.height=Math.round(dh*dpr);cv.style.width=dw+"px";cv.style.height=dh+"px";
  const c=cv.getContext("2d");draw(c,cv.width,cv.height,true)}
 function ui(){
  wrap.hidden=!photos.length;controlsBox.hidden=!photos.length;layouts.hidden=photos.length<1;
  hint.textContent=photos.length?(photos.length>1?"Tap a photo to select it. Drag on it to move the picture inside its box.":"Add more photos to see layouts."):"";
  layouts.replaceChildren(...layoutsFor(photos.length).map((l,i)=>{const b=h("button",{class:"cllay",type:"button","aria-pressed":String(i===layoutIx),title:l.name,"aria-label":l.name,onclick:()=>{layoutIx=i;ui()}});
   b.append(...l.rects.map(([x,y,w,hh])=>h("i",{style:{left:x*100+"%",top:y*100+"%",width:w*100+"%",height:hh*100+"%"}})));return b}));
  drawSel();paint()}
 function drawSel(){const p=photos[sel];selBox.replaceChildren();if(!p)return;
  const zoom=h("input",{type:"range",min:1,max:3,step:.01,value:p.zoom,"aria-label":"Zoom",oninput:()=>{p.zoom=+zoom.value;paint()}});
  const mv=d=>{const k=sel+d;if(k<0||k>=photos.length)return;[photos[sel],photos[k]]=[photos[k],photos[sel]];sel=k;ui()};
  selBox.append(T.panel("Photo "+(sel+1)+" of "+photos.length,h("p",{class:"note",style:{margin:"0 0 8px"}},p.name),T.field("Zoom",zoom),
   h("div",{class:"rowf",style:{marginTop:"10px"}},h("button",{class:"btn sm",type:"button",disabled:sel===0,onclick:()=>mv(-1)},"← Earlier"),h("button",{class:"btn sm",type:"button",disabled:sel>=photos.length-1,onclick:()=>mv(1)},"Later →"),
    h("button",{class:"btn sm",type:"button",onclick:()=>{p.zoom=1;p.ox=0;p.oy=0;ui()}},"Reset"),h("button",{class:"btn sm danger",type:"button",onclick:()=>{photos.splice(sel,1);sel=clamp(sel,0,photos.length-1);layoutIx=0;ui()}},"Remove"))))}
 // dragging inside a cell moves the picture; a tap selects it
 let drag=null;
 const cellAt=(x,y)=>{const{W,H}=dims();const k=cv.width/W;const g=geometry(cv.width,cv.height);return g.cells.findIndex(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)};
 cv.addEventListener("pointerdown",e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)*cv.width/b.width,y=(e.clientY-b.top)*cv.height/b.height,i=cellAt(x,y);if(i<0||!photos[i])return;
  cv.setPointerCapture(e.pointerId);drag={i,x:e.clientX,y:e.clientY,moved:false};if(i!==sel){sel=i;drawSel()}paint()});
 cv.addEventListener("pointermove",e=>{if(!drag)return;const p=photos[drag.i],b=cv.getBoundingClientRect(),g=geometry(cv.width,cv.height),r=g.cells[drag.i];if(!r)return;
  const k=cv.width/b.width,dx=(e.clientX-drag.x)*k,dy=(e.clientY-drag.y)*k;drag.x=e.clientX;drag.y=e.clientY;if(Math.abs(dx)+Math.abs(dy)>0)drag.moved=true;
  const iw=p.im.naturalWidth,ih=p.im.naturalHeight,s=Math.max(r.w/iw,r.h/ih)*p.zoom,mx=(iw*s-r.w)/2,my=(ih*s-r.h)/2;
  if(mx>0)p.ox=clamp(p.ox-dx/mx,-1,1);if(my>0)p.oy=clamp(p.oy-dy/my,-1,1);paint()});
 const end=()=>{drag=null};cv.addEventListener("pointerup",end);cv.addEventListener("pointercancel",end);
 cv.style.touchAction="none";
 window.addEventListener("resize",paint);ctx.cleanup(()=>window.removeEventListener("resize",paint));

 // look controls
 const mkRange=(label,key,min,max,unit)=>{const v=h("b",{},o[key]+unit),r=h("input",{type:"range",min,max,value:o[key],"aria-label":label,oninput:()=>{o[key]=+r.value;v.textContent=r.value+unit;paint()}});return T.field(label,h("div",{class:"rowf"},r,v))};
 const bg=h("input",{type:"color",value:o.bg,"aria-label":"Background color",oninput:()=>{o.bg=bg.value;paint()}});
 const sw=h("div",{class:"rowf"},bg,...SWATCH.map(c=>h("button",{class:"clsw",type:"button",style:{background:c},"aria-label":"Use "+c,onclick:()=>{o.bg=c;bg.value=c;paint()}})));
 const asp=T.seg(ASPECTS.map(([l,v])=>[String(v),l]),String(o.aspect),v=>{o.aspect=+v;paint()});
 const size=T.seg([["1080","1080 wide"],["1600","1600 wide"],["2400","2400 wide"]],"1080",v=>{o.size=+v;paint()});
 const cap=h("input",{type:"text",maxlength:80,placeholder:"Optional, like “Our weekend”",oninput:()=>{o.cap=cap.value;paint()}});
 const capCol=h("input",{type:"color",value:o.capColor,"aria-label":"Caption color",oninput:()=>{o.capAuto=false;o.capColor=capCol.value;paint()}});
 const capPos=T.seg([["bottom","Bottom"],["top","Top"]],"bottom",v=>{o.capPos=v;paint()});
 const capFont=T.sel(FONTS.map(([l],i)=>[String(i),l]),"0",v=>{o.capFont=+v;paint()});
 const fmt=T.seg([["image/jpeg","JPG"],["image/png","PNG"]],"image/jpeg",v=>{o.fmt=v});
 const make=h("button",{class:"btn pri",type:"button",onclick:async()=>{
  make.disabled=true;result.replaceChildren(h("span",{class:"note"},"Making it…"));
  try{await new Promise(r=>setTimeout(r,20));const{W,H}=dims(),c=document.createElement("canvas");c.width=W;c.height=H;draw(c.getContext("2d"),W,H,false);
   const blob=await T.canvasBlob(c,o.fmt,.92),name="collage."+(o.fmt==="image/png"?"png":"jpg");
   result.replaceChildren(h("span",{class:"note"},W+"×"+H+" · "+T.bytes(blob.size)),T.saveBtns(blob,name))}
  catch(e){result.replaceChildren(h("span",{class:"badc"},e.message||"Couldn't make the image."))}
  make.disabled=false}},"Create image");
 const controlsBox=h("div",{class:"stack"},
  T.panel("Layout",layouts),selBox,
  T.panel("Shape and size",asp.el,h("div",{style:{marginTop:"10px"}},size.el)),
  T.panel("Spacing and look",h("div",{class:"grid3"},mkRange("Space between","gap",0,60,""),mkRange("Edge margin","pad",0,80,""),mkRange("Rounded corners","radius",0,80,"")),T.field("Background",sw)),
  T.panel("Caption",T.field("Text",cap),h("div",{class:"grid3",style:{marginTop:"10px"}},T.field("Position",capPos.el),T.field("Font",capFont),T.field("Color",capCol)),mkRange("Size","capSize",3,12,"%")),
  T.panel("Save",h("div",{class:"rowf"},fmt.el,make),result));
 root.append(dz,hint,h("div",{class:"grid2 clgrid"},h("div",{class:"stack clleft"},wrap),controlsBox));
 ui();
}});
})();
