/* Every 3D thing in the game, built from soft rounded shapes. No downloaded models. */
import * as T from './three.js';
const PI=Math.PI,mats=new Map(),geos=new Map();
export const M=(c,o={})=>{const k=c+JSON.stringify(o);if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.72,metalness:0,...o}));return mats.get(k)};
export const glow=(c,i=1)=>M(c,{emissive:c,emissiveIntensity:i,roughness:.4});
const gl=c=>M(c,{roughness:.18});
const G=(k,f)=>{if(!geos.has(k))geos.set(k,f());return geos.get(k)};
export const grp=(...c)=>{const g=new T.Group();c.flat().forEach(x=>x&&g.add(x));return g};
export const at=(o,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);return o};
const sc=(o,x,y=x,z=x)=>{o.scale.set(x,y,z);return o};
const mesh=(g,m)=>{const o=new T.Mesh(g,typeof m==='string'?M(m):m);o.castShadow=true;o.receiveShadow=true;return o};
export const ball=(r,m,x=1,y=1,z=1)=>sc(mesh(G('s',()=>new T.SphereGeometry(1,36,26)),m),r*x,r*y,r*z);
const cyl=(a,b,h,m,n=36)=>mesh(G('c'+[a,b,h,n],()=>new T.CylinderGeometry(a,b,h,n)),m);
const cone=(r,h,m,n=32)=>mesh(G('k'+[r,h,n],()=>new T.ConeGeometry(r,h,n)),m);
const tor=(r,t,m,arc=PI*2)=>mesh(G('t'+[r,t,arc],()=>new T.TorusGeometry(r,t,14,44,arc)),m);
const cap=(r,l,m)=>mesh(G('p'+[r,l],()=>new T.CapsuleGeometry(r,l,8,20)),m);
const tube=(pts,r,m)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),24,r,10),m);
const rrect=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
const extr=(shape,d,b=.03,seg=5)=>{const g=new T.ExtrudeGeometry(shape,{depth:Math.max(.001,d-2*b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:seg,curveSegments:18});g.translate(0,0,-Math.max(.001,d-2*b)/2);return g};
// box with soft edges, sitting centered
export const rbox=(w,h,d,r,m)=>mesh(G('b'+[w,h,d,r],()=>{const b=Math.min(r,.05,d*.45,w*.3,h*.3);return extr(rrect(w-2*b,h-2*b,Math.min(r,(w-2*b)*.499,(h-2*b)*.499)),d,b)}),m);
const heartShape=s=>{const h=new T.Shape();h.moveTo(0,-.5*s);h.bezierCurveTo(-.16*s,-.3*s,-.56*s,-.08*s,-.52*s,.2*s);h.bezierCurveTo(-.48*s,.5*s,-.12*s,.52*s,0,.24*s);h.bezierCurveTo(.12*s,.52*s,.48*s,.5*s,.52*s,.2*s);h.bezierCurveTo(.56*s,-.08*s,.16*s,-.3*s,0,-.5*s);return h};
const starShape=(R,r=R*.52,n=5)=>{const s=new T.Shape(),p=[];for(let i=0;i<n*2;i++){const a=PI/2+i*PI/n,q=i%2?r:R;p.push([Math.cos(a)*q,Math.sin(a)*q])}const m=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];for(let i=0;i<p.length;i++){const a=p[i],pr=p[(i+p.length-1)%p.length],nx=p[(i+1)%p.length],k=.22,s0=m(a,pr,k),s1=m(a,nx,k);i?s.lineTo(...s0):s.moveTo(...s0);s.quadraticCurveTo(...a,...s1)}s.closePath();return s};
export const heart=(s,m,d=.12*s+.05)=>mesh(G('h'+[s,d],()=>extr(heartShape(s),d,Math.min(.04,s*.09))),m);
export const star=(R,m,d=.1)=>mesh(G('st'+[R,d],()=>extr(starShape(R),d,Math.min(.04,R*.2))),m);
const sheet=(shape,m)=>{const g=mesh(new T.ShapeGeometry(shape,20),m);return g};
export const cloud=(s,m)=>grp(ball(s*.5,m),at(ball(s*.36,m),-s*.48,-s*.08),at(ball(s*.4,m),s*.46,-s*.05),at(ball(s*.26,m),s*.84,-.17*s),at(ball(s*.24,m),-s*.8,-.18*s));
const flower=(s,c,mid='#ffd86b')=>grp([0,1,2,3,4].map(i=>at(ball(s*.42,c,1,1,.55),Math.cos(i*PI*.4)*s*.46,Math.sin(i*PI*.4)*s*.46)),at(ball(s*.28,mid,1,1,.8),0,0,s*.14));
const bowM=(s,c,mid)=>{const l=()=>{const h=new T.Shape();h.moveTo(0,0);h.bezierCurveTo(.12*s,.3*s,.5*s,.42*s,.58*s,.26*s);h.bezierCurveTo(.66*s,.1*s,.66*s,-.1*s,.58*s,-.26*s);h.bezierCurveTo(.5*s,-.42*s,.12*s,-.3*s,0,0);return extr(h,.18*s,.06*s)};
 const g=G('bow'+s,l);const a=mesh(g,c),b=mesh(g,c);b.rotation.y=PI;return grp(a,b,ball(.14*s,mid||c,1,1.1,1))};
const canvasTex=(w,h,draw,rx=1,ry=1)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t};
const cHeart=(x,cx,cy,s)=>{x.beginPath();x.moveTo(cx,cy+s*.5);x.bezierCurveTo(cx-s*.7,cy,cx-s*.5,cy-s*.6,cx,cy-s*.2);x.bezierCurveTo(cx+s*.5,cy-s*.6,cx+s*.7,cy,cx,cy+s*.5);x.fill()};
const cStar=(x,cx,cy,R)=>{x.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,q=i%2?R*.5:R;x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.fill()};

/* ---------- pets ---------- */
const INK='#3a2430',PINK='#ffb3cb',BL='#ff9dbc';
const SPEC={
 bunny:{c:'#fff6f7',belly:'#ffffff',in:PINK,ear:'long',tail:'puff',nose:'#ff8fb0'},
 kitten:{c:'#ffe3c9',belly:'#fff8f0',in:PINK,ear:'tri',tail:'long',nose:'#ff8fb0',whisk:1,tip:'#f6bd8d',stripes:'#f3b886'},
 puppy:{c:'#f2cfa2',belly:'#fff6e8',in:'#c98d5b',ear:'flop',tail:'wag',nose:INK,muz:'#fff6e8',patch:'#c98d5b'},
 hamster:{c:'#ffd29b',belly:'#fffaf2',in:PINK,ear:'tiny',tail:'nub',nose:'#ff8fb0',muz:'#fffaf2',big_m:1,round:1},
 chick:{c:'#ffe68a',belly:'#fff3bd',tail:'nub',beak:'#ffa552',tuft:'#ffd75e',wing:'#ffdc6b',ear:'none',round:1,feet:'#ffa552'},
 lamb:{c:'#fff0e6',belly:'#ffffff',in:PINK,ear:'side',tail:'puff',nose:'#e88aa4',wool:'#ffffff',dark:'#ffdcd0'},
 fox:{c:'#ff9f63',belly:'#fff6ec',in:'#fff0e4',ear:'tri',big:1,tail:'fox',nose:INK,muz:'#fff6ec',tip:'#fff6ec',eartip:'#6b4038',feet:'#6b4038'},
 bear:{c:'#c99a74',belly:'#f3dcc3',in:'#f3c3b0',ear:'round',tail:'nub',nose:INK,muz:'#f3dcc3'},
 panda:{c:'#ffffff',belly:'#ffffff',in:'#4a3c46',ear:'round',tail:'nub',nose:INK,earc:'#4a3c46',limb:'#4a3c46',eyep:'#4a3c46'},
 penguin:{c:'#7f9ccf',belly:'#ffffff',ear:'none',tail:'nub',beak:'#ffb255',mask:'#ffffff',wing:'#7f9ccf',feet:'#ffb255'},
 seal:{c:'#eef3fb',belly:'#ffffff',ear:'none',tail:'fluke',nose:INK,muz:'#ffffff',whisk:1,flip:1,round:1},
 axolotl:{c:'#ffc4d6',belly:'#ffe6ee',ear:'gill',tail:'fin',in:'#ff7fa8',smile:1},
 unicorn:{c:'#fffafd',belly:'#ffffff',in:PINK,ear:'tri',tail:'mane',nose:'#f59ab8',muz:'#ffe9f1',horn:1,mane:['#ffb3d1','#d5b8ff','#b8e1ff','#fff0a8'],feet:'#ffcfe0'},
 dragon:{c:'#b9e8cf',belly:'#fff5d8',ear:'horns',in:'#ffe3a3',tail:'dragon',nose:'#5fa98a',muz:'#cdf1de',wingd:'#ffc4d6',spikes:'#ff9dbc'},
};
const HR=.62,HX=1.1,HY=.95; // head ellipsoid
const face=(o,x,y,out=0)=>{const nx=x/(HR*HX),ny=y/(HR*HY),nz=Math.sqrt(Math.max(.01,1-nx*nx-ny*ny));o.position.set(x,y,nz*HR+out);const n=new T.Vector3(nx/HX,ny/HY,nz).normalize();o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);return o};
const triEar=(big,k)=>{const s=(big?.34:.27)*k,h=new T.Shape();h.moveTo(-s,0);h.quadraticCurveTo(-s*.72,s*1.2,-s*.14,s*1.72);h.quadraticCurveTo(0,s*1.86,s*.14,s*1.72);h.quadraticCurveTo(s*.72,s*1.2,s,0);h.quadraticCurveTo(0,-s*.3,-s,0);return h};
export function pet(id){
 const S=SPEC[id],root=grp(),body=grp(),head=grp(),A={};root.add(body);body.add(head);
 const col=M(S.c),bel=M(S.belly);
 const bw=S.round?1.08:1;
 const torso=at(ball(.43,col,1.02*bw,1,.94*bw),0,.44,0);body.add(torso);body.add(at(ball(.345,bel,1.02*bw,1,.72),0,.42,.18*bw));
 head.position.set(0,1.13,.03);head.add(ball(HR,col,HX,HY,1));
 // eyes
 const eyes=[];for(const sx of [-1,1]){
  if(S.eyep){const p=face(ball(.17,S.eyep,.92,1.15,.35),sx*.265,-.02,-.02);p.rotateZ(sx*-.5);head.add(p)}
  const e=grp();e.add(ball(.093,gl(INK),.92,1.14,.5));e.add(at(ball(.036,glow('#ffffff',.6)),-.026,.042,.04));e.add(at(ball(.018,glow('#ffffff',.6)),.03,-.032,.043));
  const shut=grp(tor(.075,.016,INK,PI));shut.children[0].rotation.z=PI;shut.children[0].castShadow=false;shut.visible=false;
  const holder=face(grp(e,shut),sx*.27,-.03,S.eyep?.035:S.mask?.022:.006);head.add(holder);eyes.push([e,shut]);
  const bl=face(ball(.088,M(BL,{transparent:true,opacity:.72}),1.25,.72,.12),sx*.415,-.185,-.004);bl.castShadow=false;head.add(bl)}
 // mouth and nose
 const my=-.155;
 if(S.beak){if(S.mask)for(const sx of [-1,1])head.add(at(ball(.34,S.mask,.94,1.0,.6),sx*.2,-.1,.385));head.add(at(ball(.1,S.beak,1.25,.72,1),0,-.13,HR+.03))}
 else{
  if(S.muz)head.add(S.big_m?at(ball(.3,S.muz,1.25,.82,.62),0,-.235,.405):at(ball(.19,S.muz,1.25,.82,.62),0,-.17,.52));
  if(S.cheeks)for(const sx of [-1,1])head.add(at(ball(.27,S.cheeks,1.05,.85,.72),sx*.2,-.23,.38));
  const z=S.muz||S.cheeks?.645:.612;
  if(S.nose)head.add(at(ball(.042,gl(S.nose),1.3,.85,.7),0,my+.045,z+.005));
  const mm=M(INK,{roughness:.5});
  if(S.smile)head.add(at(tube([[-.13,.03,-.012],[-.06,-.015,.005],[0,-.028,.008],[.06,-.015,.005],[.13,.03,-.012]],.011,mm),0,my,.605));
  else for(const sx of [-1,1]){const w=tor(.042,.0105,mm,PI*.92);w.rotation.z=PI+(sx>0?.12:.13);head.add(at(w,sx*.041,my-.005,z-.012,0,0,w.rotation.z))}
  if(S.whisk)for(const sx of [-1,1])for(const j of [0,1])head.add(at(tube([[0,0,0],[sx*.12,.012-j*.03,-.03],[sx*.24,.02-j*.05,-.1]],.006,M('#c9a9a0')),sx*.33,-.13-j*.06,.5))}
 if(S.stripes)for(const x of [-.11,0,.11])head.add(face(ball(.05,S.stripes,.5,x?1.3:1.8,.25),x,.42,-.006));
 if(S.patch)head.add(face(ball(.19,S.patch,.95,1.15,.16),.27,.03,-.022));
 // ears
 const ears=[];
 for(const sx of [-1,1]){let e=null;
  if(S.ear==='long'){e=grp(at(cap(.115,.46,col),0,.3,0),at(sc(cap(.07,.4,M(S.in)),1,1,.5),0,.3,.085));at(e,sx*.23,.48,-.02,-.08,0,-sx*.16)}
  if(S.ear==='tri'){const k=S.horn?.8:1,sh=G('tri'+!!S.big+k,()=>extr(triEar(S.big,k),.13,.045)),si=G('tri2'+!!S.big+k,()=>extr(triEar(S.big,k*.6),.04,.015));e=grp(mesh(sh,col),at(mesh(si,S.in),0,.035,.062));if(S.eartip)e.add(at(ball(.1,S.eartip,1,1.1,.75),0,.5,0));at(e,sx*.36,.36,0,-.05,sx*-.15,-sx*.42)}
  if(S.ear==='flop'){e=grp(at(ball(.2,S.in,.72,1.45,.42),0,-.2,0));at(e,sx*.56,.33,.04,0,0,sx*.28)}
  if(S.ear==='tiny'){e=grp(ball(.135,col,1,1,.55),at(ball(.085,S.in,1,1,.4),0,-.005,.055));at(e,sx*.4,.5,0,0,0,0)}
  if(S.ear==='round'){e=grp(ball(.195,S.earc||col,1,1,.6),at(ball(.12,S.in,1,1,.4),0,-.01,.09));at(e,sx*.46,.46,-.02)}
  if(S.ear==='side'){e=grp(ball(.2,S.dark,1.25,.52,.45),at(ball(.13,S.in,1.2,.4,.3),0,-.02,.055));at(e,sx*.74,.08,-.02,0,0,sx*-.38)}
  if(S.ear==='gill'){e=grp([.55,.05,-.42].map((a,i)=>{const L=[.34,.4,.3][i],q=grp(at(cap(.045,L*.7,M(S.in)),L*.5,0,0,0,0,PI/2));for(let j=1;j<5;j++)for(const u of [-1,1])q.add(at(ball(.04,S.in,.7,1.5,.7),L*j/4.4,u*.052,0));q.rotation.z=a;return q}));if(sx<0)e.scale.x=-1;e.position.set(sx*.58,.1,-.1)}
  if(S.ear==='horns'){e=grp(at(cone(.085,.3,M(S.in)),0,.12,0),at(ball(.05,S.in),0,.26,0));at(e,sx*.3,.5,-.05,-.2,0,-sx*.3)}
  if(e){ears.push(e);head.add(e)}}
 if(S.wool){for(const [x,y,z,r] of [[0,.55,.12,.24],[-.24,.5,.08,.21],[.24,.5,.08,.21],[-.42,.36,-.02,.2],[.42,.36,-.02,.2],[0,.5,-.2,.28],[-.3,.35,-.3,.28],[.3,.35,-.3,.28],[0,.1,-.48,.3],[-.34,-.05,-.36,.27],[.34,-.05,-.36,.27]])head.add(at(ball(r,S.wool),x,y,z));
  for(let i=0;i<11;i++){const a=PI*.72+i*PI*1.56/10-PI*.0;for(const y of [.3,.56])body.add(at(ball(.16,S.wool),Math.sin(a)*.37,y,Math.cos(a)*.34))}}
 if(S.tuft)for(const [x,r] of [[-.07,-.5],[0,0],[.07,.5]])head.add(at(ball(.06,S.tuft,.6,1.9,.6),x*1.5,.64,0,0,0,-r));
 if(S.horn){const h=grp(at(cone(.085,.4,M('#ffe08f',{roughness:.3})),0,.2,0));for(let i=0;i<4;i++)h.add(at(tor(.068-i*.016,.011,M('#ffb7cf')),0,.07+i*.085,0,PI/2+.15,0,0));head.add(at(h,0,.53,.24,.32));
  const c=S.mane;[[.0,.62,-.02,.17,0],[-.17,.55,.1,.14,1],[.15,.57,.08,.14,2],[.0,.5,-.3,.2,1],[.12,.28,-.48,.2,2],[-.08,.05,-.55,.2,0],[.1,-.18,-.52,.19,3],[-.22,.5,-.14,.16,3],[-.06,-.4,-.44,.17,1]].forEach(([x,y,z,r,i])=>head.add(at(ball(r,c[i]),x,y,z)))}
 if(S.spikes)for(let i=0;i<4;i++)head.add(at(cone(.075,.17,M(S.spikes),16),0,.6-i*.15,-.12-i*.15,-.35-i*.38));
 // paws
 const arms=[],feet=[],lm=M(S.limb||S.c);
 for(const sx of [-1,1]){
  let a;if(S.wing)a=at(ball(.2,S.wing,.42,1.15,.75),0,-.13,0);else if(S.flip)a=at(ball(.2,S.c,.42,1.2,.7),0,-.12,.02);else a=at(cap(.1,.13,lm),0,-.1,0);
  const p=at(grp(a),sx*.36,.6,.12,-.35,0,sx*(S.wing||S.flip?.55:.38));body.add(p);arms.push(p);
  if(S.tail!=='fluke'){const f=at(ball(.135,S.feet?M(S.feet):lm,1.02,.66,1.35),sx*.2,.085,.2);body.add(f);feet.push(f)}
  if(!S.feet&&!S.limb&&!S.flip)body.add(at(ball(.05,PINK,1,1,.4),sx*.2,.1,.372))}
 // tail
 const tail=grp();let tz=-.4,ty=.3;
 if(S.tail==='puff')tail.add(ball(.15,S.wool||'#ffffff'));
 if(S.tail==='nub')tail.add(ball(.09,S.limb||col));
 if(S.tail==='long'||S.tail==='wag'){const w=S.tail==='wag';tail.add(tube(w?[[0,0,0],[0,.12,-.12],[0,.3,-.16]]:[[0,0,0],[0,.04,-.2],[0,.24,-.34],[0,.46,-.3],[0,.54,-.2]],w?.07:.062,col),at(ball(w?.075:.075,S.tip||S.belly),0,w?.3:.54,w?-.16:-.19))}
 if(S.tail==='fox')tail.add(at(ball(.19,col,1,1,1.6),0,.1,-.22,.7),at(ball(.13,S.tip,1,1,1.4),0,.32,-.42,.7));
 if(S.tail==='fluke'){tail.add(at(ball(.2,col,1,.7,1.3),0,-.1,-.1),at(ball(.15,col,1.5,.3,.8),-.15,-.16,-.32,0,.5),at(ball(.15,col,1.5,.3,.8),.15,-.16,-.32,0,-.5))}
 if(S.tail==='fin')tail.add(at(ball(.2,col,.32,1.05,1.5),0,.02,-.2),at(ball(.17,S.in,.16,1.35,1.5),0,.06,-.22));
 if(S.tail==='mane')S.mane.forEach((c,i)=>tail.add(at(ball(.12,c,1,1.6,1),(i-1.5)*.055,-.04-i%2*.06,-.12)));
 if(S.tail==='dragon'){tail.add(tube([[0,0,.08],[0,-.12,-.16],[0,-.12,-.38],[0,.06,-.54]],.085,col),at(heart(.26,M(S.spikes)),0,.14,-.56,0,0,0))}
 body.add(at(tail,0,ty,tz));
 const wings=[];if(S.wingd)for(const sx of [-1,1]){const h=new T.Shape();h.moveTo(0,0);h.quadraticCurveTo(.1,.36,.42,.42);h.quadraticCurveTo(.38,.28,.44,.18);h.quadraticCurveTo(.3,.16,.3,.02);h.quadraticCurveTo(.18,.06,0,0);const w=grp(mesh(G('dw',()=>extr(h,.06,.02)),S.wingd));if(sx<0)w.scale.x=-1;body.add(at(w,sx*.16,.58,-.36,0,sx*.35));wings.push(w)}
 // where outfits attach
 A.head=sc(at(grp(),0,HR*HY-.05,0),1.12);head.add(A.head);A.face=at(grp(),0,-.03,.6);head.add(A.face);A.neck=sc(at(grp(),0,.655,.035),1.2,1,1.12);body.add(A.neck);A.back=sc(at(grp(),0,.55,-.37),1.3);body.add(A.back);
 return{id,root,body,head,ears,arms,feet,tail,wings,eyes,A,earBase:ears.map(e=>e.rotation.clone()),armBase:arms.map(e=>e.rotation.clone())}}
export function dress(p,wear){for(const s of ['head','face','neck','back']){const a=p.A[s];a.clear();if(wear&&wear[s]&&FIT[wear[s]])a.add(FIT[wear[s]]())}
 // tall ears tuck back a little under hats
 const hat=wear&&wear.head&&!['bow','lavbow','clip','halo'].includes(wear.head);p.hat=hat}

/* ---------- outfits ---------- */
const hatRing=(c,r=.3,t=.075)=>at(sc(tor(r,t,c),1,1,1),0,.03,0,PI/2);
const lens=(m)=>({transparent:true,opacity:.42,roughness:.1});
const scarfM=(c,c2)=>grp(at(sc(tor(.31,.095,c),1.05,1,.95),0,.02,0,PI/2),at(rbox(.17,.36,.08,.05,c),.17,-.2,.36,-.15,.1,.12),at(rbox(.17,.07,.085,.03,c2),.195,-.33,.385,-.15,.1,.12));
export const FIT={
 bow:()=>at(bowM(.42,'#ff7fab','#ff5c93'),.27,-.05,.2,-.1,.2,-.35),lavbow:()=>at(bowM(.42,'#c7a6ff','#a97fff'),.27,-.05,.2,-.1,.2,-.35),
 clip:()=>at(star(.14,gl('#ffd84f'),.07),.33,-.12,.36,-.2,.5,-.2),
 santa:()=>grp(hatRing('#ffffff',.33,.09),at(cone(.33,.55,M('#f2536b')),0,.28,0,0,0,-.12),at(tube([[.05,.5,0],[.18,.6,0],[.34,.48,.02]],.075,M('#f2536b')),0,-.02,0),at(ball(.1,'#ffffff'),.36,.4,.02)),
 party:()=>grp(at(cone(.24,.55,M('#ffb3d1')),0,.24,0),...[0,1,2,3,4,5].map(i=>at(ball(.035,['#ffe07a','#a8e0ff','#ffffff'][i%3]),Math.sin(i*2.1)*(.2-i*.026),.05+i*.072,Math.cos(i*2.1)*(.2-i*.026))),at(ball(.075,'#ffe07a'),0,.53,0)),
 beret:()=>at(grp(ball(.37,'#ff8fa9',1.1,.42,1.05),at(cyl(.02,.025,.1,M('#ff8fa9')),0,.17,0)),.1,.04,-.02,0,0,-.2),
 flower:()=>grp(at(tor(.36,.03,M('#8fca9a')),0,-.02,.02,PI/2+.12),...Array.from({length:9},(_,i)=>{const a=i*PI*2/9,f=flower(.13,['#ffb3cb','#ffffff','#ffd9a8'][i%3]);return at(f,Math.sin(a)*.38,.0+Math.cos(a)*-.045,Math.cos(a)*.38,-.2*Math.cos(a),a)})),
 berry:()=>grp(at(ball(.4,'#ff5f7e',1.02,.72,1),0,.03,0),...Array.from({length:14},(_,i)=>{const a=i*2.4,y=.05+(i/14)*.2,r=Math.sqrt(Math.max(0,1-(y-.03)**2/.083))*.405;return at(ball(.018,'#ffe9a8',.8,1.4,.8),Math.sin(a)*r,y,Math.cos(a)*r)}),...[0,1,2,3,4].map(i=>at(ball(.13,'#7ccf8b',.45,.25,1.2),Math.sin(i*PI*.4)*.12,.31,Math.cos(i*PI*.4)*.12,.35,i*PI*.4)),at(cap(.025,.09,M('#5fb573')),0,.38,0)),
 chef:()=>grp(at(cyl(.28,.27,.22,M('#ffffff')),0,.1,0),at(ball(.24,'#ffffff'),0,.33,0),...[0,1,2,3,4].map(i=>at(ball(.18,'#ffffff'),Math.sin(i*PI*.4)*.22,.3,Math.cos(i*PI*.4)*.22))),
 witch:()=>grp(at(cyl(.56,.56,.045,M('#7d5ba6')),0,.02,0,.06),at(cone(.32,.58,M('#7d5ba6')),0,.3,0,0,0,-.08),at(tor(.295,.04,M('#ffb3d1')),0,.075,0,PI/2),at(star(.09,gl('#ffd84f'),.05),0,.12,.32,-.4),at(ball(.05,'#7d5ba6'),.05,.6,0)),
 frog:()=>grp(at(ball(.43,'#9fdc8b',1.04,.62,1),0,.0,0),...[-1,1].map(x=>grp(at(ball(.12,'#9fdc8b'),x*.2,.26,.12),at(ball(.075,'#ffffff',1,1,.6),x*.2,.28,.2),at(ball(.04,gl(INK),1,1,.6),x*.2,.28,.24))),...[-1,1].map(x=>at(ball(.04,BL,1.2,.8,.4),x*.24,.12,.37))),
 halo:()=>at(tor(.27,.035,glow('#ffe58a',.7)),0,.3,-.02,PI/2+.18),
 crown:()=>grp(at(cyl(.27,.25,.17,M('#ffcf5c',{metalness:.45,roughness:.28})),0,.08,0),...Array.from({length:6},(_,i)=>{const a=i*PI/3;return grp(at(cone(.075,.18,M('#ffcf5c',{metalness:.45,roughness:.28}),14),Math.sin(a)*.24,.24,Math.cos(a)*.24),at(ball(.035,gl(i%2?'#ff7fab':'#a8d8ff')),Math.sin(a)*.24,.34,Math.cos(a)*.24))}),at(heart(.12,gl('#ff5c93'),.05),0,.09,.265)),
 round:()=>grp(...[-1,1].map(x=>grp(at(tor(.145,.018,M('#8a5a6b')),x*.265,0,0,0,x*.33),at(cyl(.14,.14,.008,M('#ffffff',{transparent:true,opacity:.22,roughness:.05})),x*.265,0,0,PI/2,0,-x*.33))),at(cap(.014,.18,M('#8a5a6b')),0,.02,.045,0,0,PI/2)),
 hearts:()=>grp(...[-1,1].map(x=>at(heart(.33,M('#ff6f9f',{transparent:true,opacity:.62,roughness:.12}),.05),x*.265,0,.02,0,x*.33)),at(cap(.018,.1,M('#ff4f88')),0,.03,.06,0,0,PI/2)),
 stars:()=>grp(...[-1,1].map(x=>at(star(.2,M('#ffc93d',{transparent:true,opacity:.72,roughness:.1}),.05),x*.265,-.01,.02,0,x*.33)),at(cap(.018,.1,M('#e8a800')),0,.03,.06,0,0,PI/2)),
 ribbon:()=>grp(at(tor(.31,.035,M('#ff9dbc')),0,.02,0,PI/2),at(bowM(.25,'#ff7fab','#ff5c93'),0,-.02,.37,-.2)),
 bell:()=>grp(at(tor(.31,.035,M('#f2536b')),0,.02,0,PI/2),at(ball(.085,M('#ffcf5c',{metalness:.5,roughness:.25})),0,-.05,.385),at(rbox(.09,.018,.02,.008,INK),0,-.075,.465)),
 scarf:()=>scarfM('#ffa9c4','#ffffff'),redscarf:()=>scarfM('#e8566a','#ffffff'),
 bowtie:()=>at(bowM(.32,'#8fb8ff','#6f9df2'),0,-.01,.38,-.15),
 pearls:()=>grp(...Array.from({length:18},(_,i)=>{const a=i*PI/9;return at(ball(.045,gl('#fff3ee')),Math.sin(a)*.34,.01-Math.max(0,Math.cos(a))*.07,Math.cos(a)*.34)}),at(ball(.06,gl('#ffc7da')),0,-.1,.4)),
 locket:()=>grp(at(tor(.32,.016,M('#ffcf5c',{metalness:.5,roughness:.25})),0,-.01,0,PI/2+.12),at(heart(.17,M('#ffcf5c',{metalness:.45,roughness:.22}),.07),0,-.13,.41,-.15),at(heart(.08,gl('#ff5c93'),.03),0,-.125,.455,-.15)),
 pack:()=>grp(at(rbox(.42,.42,.22,.1,'#ffb3cb'),0,-.03,-.1),at(rbox(.28,.18,.08,.06,'#ff8fb0'),0,-.11,-.22),at(heart(.1,M('#ffffff'),.04),0,-.1,-.27),...[-1,1].map(x=>at(tor(.17,.026,M('#ff8fb0'),PI),x*.19,.02,.14,0,PI/2,0))),
 cape:()=>{const h=new T.Shape();h.moveTo(-.22,.2);h.quadraticCurveTo(-.36,-.2,-.42,-.5);h.quadraticCurveTo(0,-.62,.42,-.5);h.quadraticCurveTo(.36,-.2,.22,.2);h.closePath();return grp(at(mesh(extr(h,.05,.02),'#ff6f8f'),0,0,-.09,.24),at(star(.13,gl('#ffd84f'),.04),0,-.16,-.17,.24,PI))},
 wings:()=>grp(...[-1,1].map(x=>{const g=grp([0,1,2,3].map(i=>at(ball(.2-i*.028,'#ffffff',1.5,.42,.3),.2+i*.035,.2-i*.125,-.02*i,0,0,.62-i*.3)));g.name='flap';if(x<0)g.scale.x=-1;return at(g,x*.05,.02,-.06,0,x*.35)})),
 fairy:()=>grp(...[-1,1].map(x=>{const m=M('#d9c3ff',{transparent:true,opacity:.62,roughness:.1,emissive:'#ffb3e0',emissiveIntensity:.28}),g=grp(at(ball(.34,m,1,.62,.06),.32,.24,0,0,0,.62),at(ball(.24,m,1,.62,.06),.24,-.12,0,0,0,-.5),at(ball(.035,glow('#ffffff',.8)),.42,.36,.03),at(ball(.028,glow('#ffffff',.8)),.34,-.18,.03));g.name='flap';if(x<0)g.scale.x=-1;return at(g,x*.03,0,-.06,0,x*.3)})),
};

/* ---------- room ---------- */
const wallTex=(id)=>canvasTex(512,512,(x,w,h)=>{
 const f=(c)=>{x.fillStyle=c;x.fillRect(0,0,w,h)};
 if(id==='wcream')f('#fff3e0');else if(id==='wlav')f('#eadfff');else if(id==='wsky'){f('#d9eeff');x.fillStyle='rgba(255,255,255,.85)';for(const [a,b] of [[120,130],[380,330]])for(const [dx,dy,r] of [[0,0,42],[-42,14,28],[42,12,32]]){x.beginPath();x.arc(a+dx,b+dy,r,0,7);x.fill()}}
 else if(id==='wheart'){f('#ffe3ec');for(let r=0;r<4;r++)for(let c=0;c<4;c++){x.fillStyle=(r+c)%2?'#ffb8cf':'#ffffff';cHeart(x,64+c*128+(r%2)*0,64+r*128,36)}}
 else if(id==='wstripe'){f('#fff7fa');x.fillStyle='#ffd3e1';for(let i=0;i<8;i+=2)x.fillRect(i*64,0,64,h)}
 else if(id==='wnight'){const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#4b4a8f');g.addColorStop(1,'#8f7cc4');x.fillStyle=g;x.fillRect(0,0,w,h);for(let i=0;i<46;i++){x.fillStyle=i%5?'rgba(255,255,255,.75)':'#ffe58a';cStar(x,(i*197)%w,(i*113)%h,i%5?4:11)}}
 else if(id==='wsakura'){f('#ffeaf1');x.strokeStyle='#b98a80';x.lineWidth=9;x.lineCap='round';x.beginPath();x.moveTo(0,120);x.quadraticCurveTo(200,60,430,190);x.moveTo(190,92);x.quadraticCurveTo(250,200,240,290);x.stroke();for(let i=0;i<34;i++){const t=i/34,px=i<22?t*640:230+((i*53)%60)-30,py=i<22?95+Math.sin(t*3)*30+((i*37)%70)-20:110+(i-22)*17;for(let k=0;k<5;k++){x.fillStyle=i%3?'#ffb0c8':'#ffffff';x.beginPath();x.arc(px+Math.cos(k*1.257)*11,py+Math.sin(k*1.257)*11,9,0,7);x.fill()}x.fillStyle='#ff7fa8';x.beginPath();x.arc(px,py,5,0,7);x.fill()}for(let i=0;i<12;i++){x.fillStyle='#ffc4d6';x.beginPath();x.ellipse((i*139)%w,300+(i*71)%200,8,5,i,0,7);x.fill()}}
 else{f('#ffdce7');x.fillStyle='rgba(255,255,255,.75)';for(let r=0;r<8;r++)for(let c=0;c<8;c++){x.beginPath();x.arc(32+c*64+(r%2)*32,32+r*64,5,0,7);x.fill()}}
},id==='wstripe'||id==='wheart'?2:id==='wpink'?1.6:1,id==='wstripe'||id==='wheart'?1.4:id==='wpink'?1.15:1);
const floorTex=id=>canvasTex(512,512,(x,w,h)=>{
 if(id==='fcheck'){for(let r=0;r<4;r++)for(let c=0;c<4;c++){x.fillStyle=(r+c)%2?'#ffc6d8':'#fffafc';x.fillRect(c*128,r*128,128,128)}return}
 if(id==='fcloud'){x.fillStyle='#e6f3ff';x.fillRect(0,0,w,h);x.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<16;i++)for(const [dx,dy,r] of [[0,0,38],[-34,10,26],[34,10,28]]){x.beginPath();x.arc((i*151)%w+dx,(i*97)%h+dy,r,0,7);x.fill()}return}
 const W=id==='fwhite'?['#fffaf8','#f8ecec','#f1e0e2']:['#f7d3ab','#f2c899','#e5b583'];x.fillStyle=W[0];x.fillRect(0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=W[i%2];x.fillRect(0,i*64,w,64);x.fillStyle=W[2];x.fillRect(0,i*64,w,3);x.fillRect((i*173)%w,i*64,3,64)}
},1.5,1.5);
const flat=(shape,c,y=.02,d=.05)=>at(mesh(extr(shape,d,.018),c),0,y,0,-PI/2);
const trunk=(a,b,h)=>cyl(a,b,h,M('#b88a74'));
export const ROOMS={
 rug:{rround:()=>grp(at(cyl(1.05,1.05,.04,M('#ffb3cb'),56),0,.02,0),at(cyl(.88,.88,.045,M('#fff0f5'),56),0,.024,0),at(cyl(.56,.56,.05,M('#ffd0de'),56),0,.026,0)),rstar:()=>flat(starShape(1.35,.8),'#ffe08f'),rheart:()=>at(grp(flat(heartShape(2.1),'#ff9dbc')),0,0,.1),
  rberry:()=>{const s=new T.Shape();s.moveTo(0,-1.1);s.bezierCurveTo(-.75,-.75,-1.2,.1,-1,.55);s.bezierCurveTo(-.7,1,.7,1,1,.55);s.bezierCurveTo(1.2,.1,.75,-.75,0,-1.1);const g=grp(flat(s,'#ff7f98'));for(let i=0;i<13;i++){const r=.24+(i%3)*.27,a=i*2.4;g.add(at(ball(.045,'#fff0b8',.8,.3,1.3),Math.sin(a)*r*1.05,.05,Math.cos(a)*r*.8+.02))}for(let i=0;i<5;i++)g.add(at(ball(.24,'#83cf92',.42,.12,1.15),Math.sin((i-2)*.75)*.3,.055,-.82+Math.abs(i-2)*.06,0,-(i-2)*.75));return g}},
 bed:{bcush:()=>grp(at(ball(.62,'#ffb9cf',1,.3,.86),0,.17,0),at(ball(.47,'#fff1f5',1,.22,.86),0,.27,.02)),bbasket:()=>grp(at(cyl(.62,.52,.28,M('#d8a877')),0,.15,0),...[.08,.17,.26].map(y=>at(tor(.57+y*.22,.035,M('#e6bd90')),0,y,0,PI/2)),at(ball(.52,'#fff3ee',1,.28,1),0,.27,0)),
  bdonut:()=>grp(at(tor(.45,.23,M('#f3c691')),0,.2,0,PI/2),at(tor(.45,.215,M('#ff9dbc',{roughness:.35})),0,.25,0,PI/2),at(cyl(.32,.32,.14,M('#fff3f6')),0,.12,0),...Array.from({length:16},(_,i)=>{const a=i*PI/8+.1*(i%3),r=.45+((i*7)%5-2)*.045;return at(cap(.018,.05,M(['#ffffff','#ffe07a','#a8e0ff','#c9b0ff'][i%4])),Math.sin(a)*r,.462-Math.abs(r-.45)*.35,Math.cos(a)*r,PI/2,0,i)})),
  bcloud:()=>grp(...[[0,0,.42],[-.45,.05,.34],[.45,.05,.34],[-.25,-.3,.34],[.25,-.3,.34],[0,.3,.34],[-.62,-.1,.22],[.62,-.1,.22]].map(([x,z,r])=>at(ball(r,'#ffffff',1,.62,1),x,.2,z)),at(ball(.4,'#e3eeff',1.1,.2,.8),0,.43,.02)),
  bcanopy:()=>grp(at(rbox(1.25,.26,1.0,.12,'#ffffff'),0,.16,0),at(rbox(1.12,.16,.9,.08,'#ffc2d6'),0,.34,0),at(rbox(.6,.13,.28,.06,'#ffffff'),0,.45,-.26),at(heart(.62,M('#ffd9e6'),.1),0,.68,-.5),at(cyl(.022,.022,1.75,M('#ffcf5c')),0,.95,-.52),...[-1,1].map(x=>{const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(x*.2,-.7,x*.72,-1.45);s.lineTo(x*.4,-1.45);s.quadraticCurveTo(x*.1,-.7,0,0);return at(mesh(extr(s,.04,.012),M('#ffd5e3',{transparent:true,opacity:.88})),0,1.85,-.4)}),at(ball(.1,'#ffcf5c'),0,1.88,-.44))},
 corner:{cplant:()=>grp(at(cyl(.24,.18,.3,M('#ffb3cb')),0,.15,0),at(cyl(.21,.21,.03,M('#8a6656')),0,.3,0),...Array.from({length:9},(_,i)=>{const a=i*2.4,t=.25+(i%3)*.22;return at(ball(.26,i%2?'#8fd19e':'#74c088',.36,1.25,.12),Math.sin(a)*t*.55,.62+(i%3)*.09,Math.cos(a)*t*.55,Math.cos(a)*t,a*0,-Math.sin(a)*t)})),
  cxmas:()=>grp(at(cyl(.09,.1,.25,M('#b88a74')),0,.12,0),...[[.62,.6,.5],[.5,.55,.85],[.36,.5,1.2]].map(([r,h,y])=>at(cone(r,h,M('#7cc594')),0,y,0)),...Array.from({length:16},(_,i)=>{const y=.32+i*.068,a=i*2.4,r=Math.max(.08,.62-(y-.25)*.42);return at(ball(.052,i%3?gl(['#ff7fab','#ffe07a','#a8d8ff'][i%3]):glow('#fff2b8',.8)),Math.sin(a)*r,y,Math.cos(a)*r)}),at(star(.15,glow('#ffd84f',.55),.07),0,1.55,0),at(rbox(.26,.22,.22,.03,'#ffb3cb'),.42,.11,.38,0,.3),at(bowM(.16,'#ffffff'),.42,.25,.38),at(rbox(.2,.17,.2,.03,'#c9b0ff'),-.35,.09,.46,0,-.4)),
  cbooks:()=>grp(at(rbox(.95,1.45,.32,.06,'#ffffff'),0,.73,-.06),...[.24,.68,1.12].map((y,r)=>grp(at(rbox(.82,.36,.12,.03,'#ffe1ea'),0,y,.07),...Array.from({length:6},(_,i)=>at(rbox(.09,.24+((i*3+r)%4)*.025,.18,.015,['#ff9dbc','#c9b0ff','#a8d8ff','#ffe08f','#a9e0b8'][(i+r*2)%5]),-.31+i*.115,y-.04,.11))))),
  cgum:()=>grp(at(cyl(.22,.3,.32,M('#ff7fa5')),0,.16,0),at(cyl(.12,.12,.4,M('#ff7fa5')),0,.45,0),at(cyl(.26,.2,.24,M('#ff7fa5')),0,.75,0),at(cyl(.08,.08,.03,gl('#ffffff')),0,.74,.23,PI/2),...Array.from({length:26},(_,i)=>{const a=i*2.4,y=-.22+(i/26)*.3,r=Math.sqrt(Math.max(0,.085-y*y))*(.45+(i%3)*.27);return at(ball(.065,['#ff9dbc','#a8d8ff','#ffe08f','#c9b0ff','#a9e0b8'][i%5]),Math.sin(a)*r,1.15+y,Math.cos(a)*r)}),at(ball(.34,M('#ffffff',{transparent:true,opacity:.26,roughness:.02})),0,1.14,0),at(ball(.13,'#ff7fa5',1,.55,1),0,1.48,0)),
  cteddy:()=>{const p=pet('bear').root;p.scale.setScalar(.92);p.add(at(bowM(.4,'#ff7fab','#ff5c93'),0,.68,.42,-.2));return p},
  ctree:()=>grp(at(cyl(.36,.3,.24,M('#ffffff')),0,.12,0),at(trunk(.07,.11,.95),0,.6,0,0,0,.06),at(trunk(.04,.06,.4),.16,1,0,0,0,-.7),...Array.from({length:13},(_,i)=>{const a=i*2.4,r=.12+(i%4)*.12;return at(ball(.25,i%3?'#ffbcd2':'#ffd9e6'),Math.sin(a)*r,1.2+((i*5)%7)*.065,Math.cos(a)*r)}),...Array.from({length:7},(_,i)=>at(ball(.03,'#ffbcd2',1.2,.3,.8),Math.sin(i*2)*.45,.02,Math.cos(i*2)*.4))),
  ccastle:()=>grp(at(rbox(.8,.62,.55,.05,'#fff0f5'),0,.31,0),...[[-.42,.2,.95],[.42,.2,.95],[0,-.1,1.25]].map(([x,z,h])=>grp(at(cyl(.17,.18,h,M('#ffffff')),x,h/2,z),at(cone(.25,.4,M('#ff9dbc')),x,h+.18,z),at(ball(.035,gl('#ffcf5c')),x,h+.39,z),at(rbox(.09,.14,.03,.04,'#c9b0ff'),x,h-.22,z+.17))),at(rbox(.22,.34,.05,.1,'#d79a86'),0,.17,.29),at(heart(.13,gl('#ff5c93'),.04),0,.48,.3))},
 art:{aheart:()=>grp(rbox(.62,.62,.07,.09,'#ffffff'),at(rbox(.48,.48,.03,.05,'#ffe3ec'),0,0,.035),at(heart(.3,M('#ff7fab'),.06),0,0,.06)),
  abunt:()=>grp(tube([[-.85,.2,0],[-.4,.02,.02],[0,-.03,.03],[.4,.02,.02],[.85,.2,0]],.012,M('#ffffff')),...Array.from({length:7},(_,i)=>{const x=-.72+i*.24,y=.2*(x/.85)**2-.03;const s=new T.Shape();s.moveTo(-.09,0);s.lineTo(.09,0);s.lineTo(0,-.2);s.closePath();return at(mesh(G('fl',()=>extr(s,.03,.01)),['#ff9dbc','#fff0b8','#a8d8ff','#c9b0ff'][i%4]),x,y,.03)})),
  alights:()=>grp(tube([[-.9,.15,0],[-.45,-.08,.03],[0,.1,.03],[.45,-.08,.03],[.9,.15,0]],.01,M('#b88a9a')),...Array.from({length:9},(_,i)=>{const x=-.8+i*.2;return at(ball(.052,glow(['#ffd27a','#ff9dbc','#ffe9b0'][i%3],1),1,1.25,1),x,-.04+Math.cos(x*7)*.07-.06,.05)})),
  aneon:()=>grp(at(rbox(.8,.72,.04,.1,M('#fff6f9')),0,0,0),(()=>{const p=heartShape(.62).getPoints(30).map(v=>[v.x,v.y,0]);return at(tube(p,.022,glow('#ff5c9a',1.5)),0,.01,.06)})())},
 lamp:{table:()=>grp(at(cyl(.27,.27,.05,M('#ffffff')),0,.42,0),at(cyl(.035,.05,.4,M('#ffffff')),0,.21,0),at(cyl(.17,.19,.04,M('#ffffff')),0,.02,0)),
  lstar:()=>at(star(.24,glow('#ffe07a',.75),.12),0,.66,0),lmush:()=>grp(at(cyl(.08,.11,.24,M('#fff6ec')),0,.56,0),at(ball(.24,glow('#ff8fa9',.4),1,.68,1),0,.7,0),...[[.0,.86,.02],[.13,.8,.1],[-.14,.8,.08],[.03,.76,.2],[-.05,.78,-.17]].map(([x,y,z])=>at(ball(.035,glow('#ffffff',.6),1,.6,1),x,y,z))),
  lmoon:()=>grp(at(cyl(.1,.12,.04,M('#e9c9a5')),0,.46,0),at(ball(.24,glow('#fff1c9',.7)),0,.7,0),...[[.09,.8,.19],[-.1,.68,.215],[.04,.58,.2]].map(([x,y,z],i)=>at(ball(.04-i*.006,M('#ffe0a0'),1,1,.4),x,y,z)))},
 toy:{tball:()=>grp(at(ball(.24,'#ffffff'),0,.24,0),at(tor(.238,.035,M('#ff9dbc')),0,.24,0,.4,.5),at(tor(.238,.035,M('#a8d8ff')),0,.24,0,1.6,.2)),
  tblocks:()=>grp(at(rbox(.26,.26,.26,.04,'#ff9dbc'),-.15,.13,0,0,.2),at(rbox(.26,.26,.26,.04,'#a8d8ff'),.17,.13,.05,0,-.3),at(rbox(.26,.26,.26,.04,'#ffe08f'),0,.39,.02,0,.5),at(heart(.12,M('#ffffff'),.03),-.12,.13,.14,0,.2),at(star(.07,M('#ffffff'),.03),.13,.13,.185,0,-.3)),
  tplush:()=>{const p=pet('bunny');p.root.scale.setScalar(.42);dress(p,{neck:'bowtie'});return p.root},
  ttrain:()=>{const w=(x,z,r=.075)=>at(cyl(r,r,.05,M('#8a5a6b')),x,r,z,PI/2);return at(grp(at(rbox(.42,.2,.24,.05,'#ff8fb0'),0,.2,0),at(cyl(.1,.1,.24,M('#ffb3cb')),.1,.33,0,0,0,PI/2),at(rbox(.17,.28,.25,.04,'#a8d8ff'),-.14,.37,0),at(cyl(.045,.03,.13,M('#ffe08f')),.16,.47,0),w(-.13,.13),w(.13,.13),w(-.13,-.13),w(.13,-.13),at(rbox(.3,.17,.24,.04,'#c9b0ff'),-.45,.19,0),w(-.53,.13),w(-.37,.13),at(ball(.075,'#ffffff'),-.5,.31,0),at(ball(.075,'#ff9dbc'),-.4,.31,.03)),.1,0,0,0,-.45)},
  thorse:()=>at(grp(...[-1,1].map(z=>at(tor(.42,.03,M('#e6bd90'),PI*.8),0,.45,z*.14,0,0,PI*1.1)),at(ball(.2,'#fff3ee',1.45,.85,.8),0,.4,0),...[[-.18,.12],[.18,.12],[-.18,-.12],[.18,-.12]].map(([x,z])=>at(cap(.045,.22,M('#fff3ee')),x,.2,z)),at(cap(.095,.18,M('#fff3ee')),.27,.58,0,0,0,-.45),at(ball(.12,'#fff3ee',1.45,.9,.85),.4,.74,0,0,0,-.35),...[0,1,2,3].map(i=>at(ball(.065,['#ffb3d1','#d5b8ff'][i%2]),.2+i*.04-.03,.55+i*.09,0)),at(rbox(.2,.06,.3,.03,'#ff9dbc'),0,.57,0),at(ball(.022,gl(INK)),.44,.77,.095),at(ball(.022,gl(INK)),.44,.77,-.095)),0,0,0,0,-.5)},
};
export function shell(){ // walls, floor, window; wall and floor get their pattern from setWall/setFloor
 const W=4.7,D=3.7,H=3.3,wall=new T.MeshStandardMaterial({color:'#ffffff',roughness:.95}),floor=new T.MeshStandardMaterial({color:'#ffffff',roughness:.7}),white=M('#ffffff');
 const g=grp();const fl=at(mesh(new T.PlaneGeometry(W,D),floor),0,0,0,-PI/2);fl.castShadow=false;
 const back=at(mesh(new T.PlaneGeometry(W,H),wall),0,H/2,-D/2);back.castShadow=false;
 const sides=[-1,1].map(x=>{const m=at(mesh(new T.PlaneGeometry(D,H),wall),x*W/2,H/2,0,0,-x*PI/2);m.castShadow=false;return m});
 g.add(fl,back,...sides,at(rbox(W+.24,.2,D+.12,.08,white),0,-.11,.02));
 for(const x of [-1,1])g.add(at(rbox(.12,H+.1,D+.1,.05,white),x*(W/2+.065),H/2-.02,0));
 g.add(at(rbox(W+.26,H+.1,.12,.05,white),0,H/2-.02,-D/2-.07));
 g.add(at(rbox(W,.16,.05,.03,white),0,.08,-D/2+.03));for(const x of [-1,1])g.add(at(rbox(D,.16,.05,.03,white),x*(W/2-.03),.08,0,0,PI/2));
 g.traverse(o=>{o.castShadow=false});
 // window with the real time of day
 const sky=new T.MeshBasicMaterial({color:'#bfe6ff'}),win=grp(at(new T.Mesh(new T.PlaneGeometry(1.12,1.22),sky),0,0,.01),at(rbox(1.3,.09,.09,.03,white),0,.65,.03),at(rbox(1.42,.1,.2,.03,white),0,-.66,.07),...[-1,1].map(x=>at(rbox(.09,1.35,.09,.03,white),x*.6,0,.03)),at(rbox(.05,1.24,.05,.02,white),0,0,.03),at(rbox(1.12,.05,.05,.02,white),0,.05,.03));
 for(const x of [-1,1]){const s=new T.Shape();s.moveTo(x*.12,.74);s.quadraticCurveTo(x*.42,.2,x*.86,-.5);s.lineTo(x*.94,-.5);s.lineTo(x*.9,.74);s.closePath();win.add(at(mesh(extr(s,.05,.015),'#fff0f5'),0,0,.12));win.add(at(bowM(.16,'#ff9dbc'),x*.76,-.1,.17))}
 const orb=at(ball(.13,glow('#fff1b8',.9)),.26,.3,.02),puffs=at(cloud(.22,M('#ffffff',{emissive:'#ffffff',emissiveIntensity:.35})),-.25,.28,.02);puffs.scale.z=.1;orb.scale.z=.01;orb.castShadow=puffs.castShadow=false;win.add(orb,puffs);
 g.add(at(win,-.95,1.98,-D/2+.03));
 return{g,W,D,H,setWall(id){wall.map&&wall.map.dispose();wall.map=wallTex(id);wall.needsUpdate=true},setFloor(id){floor.map&&floor.map.dispose();floor.map=floorTex(id);floor.needsUpdate=true},
  setHour(h){const night=h<6||h>=20,dusk=(h>=17&&h<20)||(h>=6&&h<8);sky.color.set(night?'#4a4a8c':dusk?'#ffc7b0':'#bfe6ff');orb.material=glow(night?'#f4f0ff':dusk?'#ffb27a':'#fff1a8',.9);return night?'night':dusk?'dusk':'day'}}}
const swatch=(kind,id)=>grp(at(new T.Mesh(new T.BoxGeometry(1.3,1.3,.12),[0,1,2,3,4,5].map(i=>i===4?new T.MeshStandardMaterial({map:kind==='wall'?wallTex(id):floorTex(id),roughness:.9}):M('#ffffff'))),0,0,0,-.05,.35));

/* ---------- food and small things ---------- */
export const THINGS={
 kibble:()=>grp(at(cyl(.4,.32,.2,M('#ff9dbc')),0,.1,0),at(cyl(.34,.34,.03,M('#ffd9e6')),0,.195,0),...Array.from({length:15},(_,i)=>{const r=.06*(i%5),a=i*2.4;return at(ball(.07,i%2?'#d79a66':'#c5834f',1,.8,1),Math.sin(a)*r,.24+(4-i%5)*.022,Math.cos(a)*r)}),at(heart(.15,M('#ffffff'),.04),0,.1,.375,-.35)),
 water:()=>grp(at(cyl(.4,.32,.2,M('#a8d8ff')),0,.1,0),at(cyl(.35,.35,.02,M('#dff2ff',{roughness:.05})),0,.19,0),at(ball(.07,gl('#ffffff'),1.2,.1,.6),-.12,.203,.1)),
 cookie:()=>at(grp(at(cyl(.34,.36,.12,M('#e8b87e')),0,0,0),...[[0,0],[.18,.1],[-.17,.12],[.1,-.18],[-.13,-.14],[-.02,.22]].map(([x,z])=>at(ball(.05,'#8a5a44',1,.6,1),x,.065,z))),0,.34,0,PI/2-.25),
 strawberry:()=>grp(at(mesh(G('sb',()=>new T.LatheGeometry([[0,-.42],[.1,-.38],[.24,-.18],[.33,.04],[.33,.18],[.24,.29],[0,.33]].map(p=>new T.Vector2(...p)),30)),M('#ff5f7e',{roughness:.35})),0,.42,0),...Array.from({length:20},(_,i)=>{const y=-.28+(i/20)*.5,a=i*2.4,r=y<.05?.33*Math.pow((y+.43)/.48,.62):.335;return at(ball(.02,'#ffe9a8',.8,1.4,.8),Math.sin(a)*r,.42+y,Math.cos(a)*r)}),...[0,1,2,3,4].map(i=>at(ball(.13,'#7ccf8b',.45,.22,1.25),Math.sin(i*PI*.4)*.13,.74,Math.cos(i*PI*.4)*.13,.3,i*PI*.4)),at(cap(.022,.09,M('#5fb573')),0,.8,0)),
 onigiri:()=>{const s=new T.Shape();s.moveTo(-.3,-.3);s.quadraticCurveTo(-.5,-.3,-.4,-.1);s.lineTo(-.14,.33);s.quadraticCurveTo(0,.5,.14,.33);s.lineTo(.4,-.1);s.quadraticCurveTo(.5,-.3,.3,-.3);s.closePath();return at(grp(mesh(G('oni',()=>extr(s,.34,.08)),'#ffffff'),at(rbox(.36,.3,.4,.04,'#3f4a44'),0,-.23,0),...[-1,1].map(x=>grp(at(ball(.03,gl(INK),1,1.2,.5),x*.12,.06,.175),at(ball(.035,BL,1.3,.7,.3),x*.2,0,.172)))),0,.4,0)},
 pudding:()=>grp(at(cyl(.42,.44,.04,M('#ffffff')),0,.02,0),at(cyl(.24,.34,.34,M('#ffe3a0',{roughness:.3})),0,.21,0),at(cyl(.245,.265,.07,M('#c07a45',{roughness:.2})),0,.37,0),at(ball(.1,'#ffffff',1.1,.75,1.1),0,.43,0),at(ball(.065,gl('#ff5f7e')),0,.53,0),at(tube([[0,.56,0],[.03,.65,0],[.1,.7,0]],.01,M('#7ccf8b')),0,0,0)),
 sushi:()=>grp(at(rbox(1,.06,.5,.03,'#e6bd90'),0,.05,0),at(cap(.13,.18,M('#ffffff')),-.24,.2,0,PI/2),at(sc(cap(.125,.22,M('#ff9b7a',{roughness:.35})),1.1,1,.55),-.24,.31,0,PI/2),...[-.06,.02,.1].map(z=>at(rbox(.22,.008,.018,.003,'#ffd2c0'),-.24,.383,z,0,.35)),at(cyl(.17,.17,.2,M('#3f4a44')),.24,.18,0),at(cyl(.15,.15,.21,M('#ffffff')),.24,.18,0),at(cyl(.06,.06,.22,M('#ff8f7a')),.24,.18,0),at(cyl(.035,.035,.225,M('#8fd19e')),.3,.18,.05)),
 cake:()=>{const wedge=(r,h,m,y)=>at(mesh(G('w'+[r,h],()=>{const s=new T.Shape();s.moveTo(0,0);s.lineTo(r,0);s.absarc(0,0,r,0,PI/3.2);s.lineTo(0,0);return extr(s,h,.015)}),m),0,y,0,-PI/2);return at(grp(wedge(.8,.16,'#ffe9b8',.1),wedge(.81,.09,'#ffffff',.2),wedge(.8,.16,'#ffe9b8',.3),wedge(.82,.1,'#fff6fa',.41),at(ball(.1,gl('#ff5f7e'),1,1.1,1),.42,.55,-.23),at(ball(.07,'#ffffff'),.64,.49,-.2),at(ball(.07,'#ffffff'),.56,.49,-.4),at(ball(.045,gl('#ff5f7e')),.78,.21,-.2)),-.4,0,.3)},
 med:()=>grp(at(rbox(.4,.5,.24,.09,M('#ff9dbc',{roughness:.25})),0,.27,0),at(rbox(.32,.26,.03,.04,'#ffffff'),0,.26,.12),at(rbox(.16,.05,.03,.01,'#ff5c7f'),0,.26,.14),at(rbox(.05,.16,.03,.01,'#ff5c7f'),0,.26,.141),at(cyl(.11,.11,.13,M('#ffffff')),0,.58,0)),
 charm:()=>grp(at(rbox(.42,.54,.14,.09,'#ff8fb0'),0,.3,0),at(rbox(.42,.05,.15,.02,'#ffffff'),0,.47,0),at(star(.13,gl('#ffd84f'),.05),0,.25,.08),at(tor(.09,.018,M('#ffffff')),0,.65,0),at(bowM(.2,'#ffffff'),0,.53,.08)),
 soup:()=>grp(at(cyl(.42,.26,.3,M('#ffffff')),0,.17,0),at(cyl(.38,.38,.02,M('#ffcf8a',{roughness:.2})),0,.315,0),...[[.1,.1],[-.14,.02],[.05,-.17]].map(([x,z],i)=>at(ball(.05,['#ff9b5f','#7ccf8b','#ffffff'][i],1,.5,1),x,.33,z))),
 soap:()=>grp(at(rbox(.5,.24,.32,.1,M('#ffc4d8',{roughness:.25})),0,.13,0),at(heart(.16,M('#ffffff'),.03),0,.13,.17),...[[-.2,.32,.1,.09],[.05,.38,0,.12],[.24,.3,.08,.07]].map(([x,y,z,r])=>at(ball(r,M('#ffffff',{transparent:true,opacity:.5,roughness:.02})),x,y,z))),
 heart:()=>at(heart(.8,M('#ff6f9f',{roughness:.3}),.26),0,.42,0),ball:()=>ROOMS.toy.tball(),star:()=>at(star(.42,gl('#ffd84f'),.2),0,.4,0),
 bomb:()=>grp(at(ball(.3,'#8a7f9c'),0,.32,0),at(ball(.05,gl('#ffffff')),-.1,.42,.24),at(cyl(.07,.07,.08,M('#6d6480')),.12,.6,0,0,0,-.4),...[-1,1].map(x=>at(ball(.035,gl(INK)),x*.09,.32,.285)),at(tube([[-.05,0,0],[0,.02,.005],[.05,0,0]],.008,M(INK)),0,.24,.295)),
};
export function capsule(color,inside){const top=grp(),bot=grp();const half=G('hs',()=>new T.SphereGeometry(1,36,18,0,PI*2,0,PI/2));const a=mesh(half,M('#ffffff',{transparent:true,opacity:.42,roughness:.05,side:T.DoubleSide})),b=mesh(half,M(color,{roughness:.22,side:T.DoubleSide}));sc(a,.4);sc(b,.4);b.rotation.x=PI;top.add(a);bot.add(b,at(tor(.4,.028,M('#ffffff')),0,0,0,PI/2));return{g:grp(top,bot),top,bot}}
export function machine(c1,c2){ // capsule machine; knob turns, capsules jiggle
 const g=grp(),knob=grp(at(cyl(.2,.2,.08,M('#ffffff')),0,0,0,PI/2),at(rbox(.34,.09,.08,.04,c1),0,0,.06)),caps=[];
 g.add(at(rbox(1.7,1.15,1.2,.16,c1),0,.62,0),at(rbox(1.78,.14,1.28,.06,'#ffffff'),0,.1,0),at(rbox(1.78,.14,1.28,.06,'#ffffff'),0,1.22,0),at(knob,-.36,.76,.66),at(rbox(.52,.44,.1,.12,'#ffffff'),.38,.5,.6),at(rbox(.38,.3,.1,.09,'#8f5470'),.38,.48,.625),at(heart(.2,M('#ffffff'),.05),.38,.94,.62),
  at(rbox(1.62,.16,1.14,.07,c1),0,2.86,0),at(ball(.36,c1,1.5,.6,1),0,2.95,0),at(star(.24,glow('#ffe07a',.5),.12),0,3.26,0));
 for(const x of [-1,1])for(const z of [-1,1])g.add(at(cyl(.05,.05,1.6,M('#ffffff')),x*.74,2.05,z*.5));
 const cols=[c2,'#ffe08f','#a8d8ff','#c9b0ff','#a9e0b8',c1];
 for(let i=0;i<22;i++){const k=capsule(cols[i%6]);k.g.scale.setScalar(.56);const row=Math.floor(i/8);at(k.g,-.5+(i%4)*.33+(row%2)*.05,1.5+row*.36,-.25+Math.floor((i%8)/4)*.42+(i%2)*.06,i*1.3,i,i*.7);k.g.userData.y=k.g.position.y;k.g.traverse(o=>{o.castShadow=false});caps.push(k.g);g.add(k.g)}
 const gm=M('#ffffff',{transparent:true,opacity:.13,roughness:.02,depthWrite:false});const gb=at(mesh(new T.BoxGeometry(1.52,1.56,1.04),gm),0,2.06,0);gb.castShadow=false;g.add(gb);
 return{g,knob,caps}}
export function tub(){return grp(at(mesh(G('tub',()=>new T.LatheGeometry([[0,.02],[.7,.02],[.95,.2],[1.02,.62],[1.08,.66],[1.12,.6],[1.03,.14],[.72,-.04],[0,-.04]].map(p=>new T.Vector2(...p)),48)),M('#ffffff',{roughness:.25,side:T.DoubleSide})),0,.08,0),at(cyl(.98,.98,.03,M('#c8ebff',{transparent:true,opacity:.85,roughness:.08})),0,.56,0),...[0,1,2,3].map(i=>at(ball(.12,gl('#ffcf5c')),Math.sin(i*PI/2+.8)*.68,.05,Math.cos(i*PI/2+.8)*.68)),...Array.from({length:22},(_,i)=>{const a=i*PI/11;return at(ball(.13+(i%3)*.035,M('#ffffff',{roughness:.5})),Math.sin(a)*.84,.6,Math.cos(a)*.84)}))}
// one item, ready for a thumbnail or a reveal, roughly centered at the origin and about 1.4 units big
export function show(id,E){let g;
 if(E.PETS[id]){g=pet(id).root;g.scale.setScalar(.92);g.position.y=-.82;return grp(g)}
 if(THINGS[id])g=THINGS[id]();else{const I=E.ITEMS[id];if(!I)return grp();if(I.k==='fit')g=FIT[id]();else if(I.slot==='wall'||I.slot==='floor')return swatch(I.slot,id);else g=ROOMS[I.slot][id]();if(I.slot==='lamp')g.position.y-=0;if(I.slot==='rug'){g=grp(g);g.rotation.x=.95}if(I.k==='fit'&&I.slot==='back')g.rotation.y=PI*(id==='wings'||id==='fairy'?0:1)}
 const w=grp(g);w.updateMatrixWorld(true);const lo=[9,9,9],hi=[-9,-9,-9],v=new T.Vector3();w.traverse(o=>{if(!o.isMesh)return;o.geometry.boundingBox||o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;for(let i=0;i<8;i++){v.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(o.matrixWorld);['x','y','z'].forEach((k,j)=>{lo[j]=Math.min(lo[j],v[k]);hi[j]=Math.max(hi[j],v[k])})}});
 const s=1.5/Math.max(hi[0]-lo[0],hi[1]-lo[1],(hi[2]-lo[2])*.7);g.position.sub(new T.Vector3((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2));w.scale.setScalar(s);return grp(w)}
export {T};
