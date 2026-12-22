/* The live 3D view: room, pet animation, capsule machines, thumbnails, and particles. */
import {T,M,glow,grp,at,ball,heart,star,cloud,pet as makePet,dress,shell,ROOMS,THINGS,show,capsule,machine,tub} from './models.js';
const E=window.PetEngine,PI=Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2,out=t=>1-(1-t)**3,back=t=>1+2.7*(t-1)**3+1.7*(t-1)**2;
export const RCOL=['#ffb3cb','#8fc7ff','#c79bff','#ffc93d'];
export function thumbs(){ // small pictures of every item, drawn once and remembered
 let r=null,sc,cam;const cache=new Map(),queue=[];let busy=false;
 const init=()=>{r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(200,200);r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.12;sc=new T.Scene();lights(sc,false);cam=new T.PerspectiveCamera(28,1,.1,50);cam.position.set(.6,.55,4.1);cam.lookAt(0,0,0)};
 const run=()=>{if(!queue.length){busy=false;return}busy=true;const t0=performance.now();while(queue.length&&performance.now()-t0<12){const [id,res]=queue.shift();if(!cache.has(id)){r||init();const o=show(id,E);sc.add(o);r.render(sc,cam);cache.set(id,r.domElement.toDataURL('image/png'));sc.remove(o)}res(cache.get(id))}setTimeout(run,16)};
 return id=>cache.has(id)?Promise.resolve(cache.get(id)):new Promise(res=>{queue.push([id,res]);if(!busy)run()})}
function lights(sc,shadow){const h=new T.HemisphereLight('#ffffff','#ffd9e4',2.7),d=new T.DirectionalLight('#fff3e8',2.0);d.position.set(2.6,5.2,4.6);if(shadow){d.castShadow=true;d.shadow.mapSize.set(1024,1024);const c=d.shadow.camera;c.left=-3.4;c.right=3.4;c.top=4;c.bottom=-2.4;c.near=1;c.far=14;d.shadow.bias=-.0006;d.shadow.normalBias=.03;d.shadow.radius=5}sc.add(h,d);return{h,d}}

export class Actor{ // one animated pet
 constructor(id,wear){this.p=makePet(id);dress(this.p,wear);this.root=this.p.root;this.t=Math.random()*9;this.blink=2;this.mood='happy';this.look=new T.Vector2();this.lk=new T.Vector2();this.act=null;this.shut=0;this.flaps=[];this.root.traverse(o=>{if(o.name==='flap')this.flaps.push(o)})}
 do(name,dur=1.2,o={}){return new Promise(res=>{if(this.act)this.act.res();this.act={name,dur,t:0,o,res}})}
 update(dt,calm){const p=this.p,b=p.body,h=p.head;this.t+=dt;const t=this.t,sick=this.mood==='sick',sad=this.mood==='sad',sp=sick?.6:sad?.75:1,am=calm?.35:1;
  let y=0,rx=0,ry=0,rz=0,sq=Math.sin(t*2.2*sp)*.014*am,hx=sick?.2:sad?.13:0,hz=Math.sin(t*1.1*sp)*.035*am,hy=0,la=0,ra=0,lr=0,shut=sick?.0:0,x=0;
  this.lk.lerp(this.look,Math.min(1,dt*5));hy+=this.lk.x*.42;hx+=-this.lk.y*.25;if(sick){hz+=.13;hy=0}
  const a=this.act;if(a){a.t+=dt;const k=Math.min(1,a.t/a.dur),s=Math.sin(k*PI),q=a.t;
   if(a.name==='jump'){const n=a.o.n||2,j=(k*n)%1;y+=Math.sin(j*PI)*.42;sq+=j<.12||j>.88?-.1:.05;la=ra=-1.7*Math.sin(j*PI);shut=1}
   if(a.name==='eat'){hx+=.2+Math.abs(Math.sin(q*9))*.16;sq+=Math.sin(q*18)*.012;la=ra=-.7}
   if(a.name==='drink'){hx+=.42*Math.min(1,s*2)+Math.sin(q*12)*.03;la=ra=-.5}
   if(a.name==='cuddle'){hz+=Math.sin(q*3)*.12;shut=1;sq+=Math.sin(q*7)*.018;rz+=Math.sin(q*3)*.04}
   if(a.name==='wash'){rz+=Math.sin(q*10)*.05;hz+=Math.sin(q*8)*.13;la=-1.6+Math.sin(q*11)*.5;ra=-1.6-Math.sin(q*11)*.5;shut=q%1.6<1?1:0}
   if(a.name==='spin'){ry+=ease(k)*PI*2;y+=s*.3;la=ra=-1.2*s}
   if(a.name==='wave'){ra=-2.5*Math.min(1,s*3);lr=Math.sin(q*13)*.35*Math.min(1,s*3);hz+=.12*s}
   if(a.name==='shake'){hz+=Math.sin(q*24)*.1*(1-k)}
   if(a.name==='stretch'){sq+=s*.1;la=ra=-2.6*s;shut=s>.3?1:0;hx-=.18*s}
   if(a.name==='pose'){const d=a.o.d;const e=Math.sin(Math.min(1,k*1.6)*PI);if(d===0){rz+=.22*e;la=-2.4*e;x-=.12*e}if(d===1){y+=.3*e;la=ra=-2.6*e;shut=1}if(d===2){sq-=.16*e;ra=la=-1.1*e;hx+=.18*e}if(d===3){rz-=.22*e;ra=-2.4*e;x+=.12*e}}
   if(k>=1){this.act=null;a.res()}}
  if(this.groove){const g=this.groove();y+=Math.abs(Math.sin(g*PI))*.07;rz+=Math.sin(g*PI)*.06;hz-=Math.sin(g*PI)*.08}
  if(this.run)rz-=clamp(this.run,-1,1)*.22;
  b.position.y=y;b.position.x=x;b.rotation.set(rx,ry,rz);b.scale.set(1-sq*.6,1+sq,1-sq*.6);h.rotation.set(hx,hy,hz);
  p.ears.forEach((e,i)=>{const B=p.earBase[i],w=Math.sin(t*1.7+i*.9)*.045*am+(sad||sick?(i?-.22:.22):0)-y*.35*(i?-1:1);e.rotation.set(B.x+(p.hat&&p.id==='bunny'?-.5:0),B.y,B.z+w)});
  p.arms.forEach((e,i)=>{const B=p.armBase[i];e.rotation.set(B.x+(i?ra:la)+Math.sin(t*2.2+i)*.05*am,B.y,B.z+(i?lr:-lr))});
  p.tail.rotation.y=Math.sin(t*(p.id==='puppy'?(sad||sick?1:9):2.4))*(p.id==='puppy'?.45:.22)*am;
  p.wings.forEach((w,i)=>w.rotation.y=(i?1:-1)*(.35+Math.sin(t*5)*.22*am));this.flaps.forEach(w=>w.rotation.y=Math.sin(t*3.2)*.22*am);
  this.blink-=dt;if(this.blink<-.13)this.blink=1.6+Math.random()*3.4;const c=shut||this.blink<0||(sick&&t%5<3.2);for(const [o,s] of p.eyes){o.visible=!c;s.visible=!!c;s.rotation.z=shut?PI:0}
 }}

export function Stage(canvas,opt={}){
 const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.1;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
 const cam=new T.PerspectiveCamera(32,1,.1,80),S={r,cam,calm:false,mode:'room',tick:null,paused:false};
 /* room */
 const room=new T.Scene(),rl=lights(room,true),box=shell(),slots={};room.add(box.g);
 const POS={rug:[0,.012,.3],bed:[-1.5,0,-.95],corner:[1.55,0,-1.15],art:[.95,2.2,-1.77],lamp:[-1.95,0,.45],toy:[1.45,0,.75]};
 for(const k in POS){slots[k]=at(grp(),...POS[k]);room.add(slots[k])}slots.bed.rotation.y=.35;slots.corner.rotation.y=-.3;slots.lamp.rotation.y=.4;
 const bulb=new T.PointLight('#ffd9a0',0,5,1.6);bulb.position.set(-1.7,1.1,.7);room.add(bulb);
 const petSpot=at(grp(),0,.02,.35);room.add(petSpot);let actor=null,cur={},rm={};
 S.setRoom=R=>{if(R.wall!==rm.wall)box.setWall(R.wall||'wpink');if(R.floor!==rm.floor)box.setFloor(R.floor||'fwood');for(const k in POS)if(R[k]!==rm[k]){slots[k].clear();const f=R[k]&&ROOMS[k][R[k]];if(f){if(k==='lamp')slots[k].add(ROOMS.lamp.table());slots[k].add(f());pop(slots[k])}}rm={...R};
  const n=box.setHour(new Date().getHours())==='night';bulb.intensity=R.lamp?(n?9:3):0;rl.h.intensity=n?2.25:2.7;rl.d.intensity=n?1.5:2};
 S.setPet=(id,wear,mood)=>{const w=JSON.stringify(wear||{});if(cur.id!==id||cur.w!==w){petSpot.clear();const old=actor;actor=new Actor(id,wear);petSpot.add(actor.root);if(old&&cur.id===id){actor.t=old.t}else pop(petSpot);cur={id,w}}actor.mood=mood};
 Object.defineProperty(S,'actor',{get:()=>actor});
 const tweens=new Set();const tween=(dur,f)=>new Promise(res=>{tweens.add({t:0,dur,f,res})});S.tween=tween;
 function pop(o){tween(.5,k=>o.scale.setScalar(Math.max(.01,back(k))))}
 /* particles */
 const parts=[];S.burst=(kind,n,pos,o={})=>{const sc=o.scene||scene();for(let i=0;i<(S.calm?Math.ceil(n/3):n);i++){const c=o.colors?o.colors[i%o.colors.length]:null;let m;
   if(kind==='heart')m=heart(.17+Math.random()*.1,M(c||['#ff6f9f','#ffa3c0'][i%2]),.05);else if(kind==='star')m=star(.08+Math.random()*.06,glow(c||'#ffd84f',.5),.04);else if(kind==='bubble')m=ball(.05+Math.random()*.09,M('#ffffff',{transparent:true,opacity:.55,roughness:.02}));else m=ball(.03+Math.random()*.03,c||'#e8b87e');
   m.castShadow=false;m.position.set(pos[0]+(Math.random()-.5)*(o.w??.7),pos[1]+(Math.random()-.5)*(o.h??.4),pos[2]+(Math.random()-.5)*.3);sc.add(m);const a=Math.random()*PI*2,v=o.v??.5;parts.push({m,sc,vx:Math.cos(a)*v,vy:(o.up??.9)*(.6+Math.random()*.7),vz:Math.sin(a)*v*.5+.15,g:o.g??0,l:0,L:.9+Math.random()*.7,s:1,rx:kind==='star'||kind==='crumb'?3:0})}};
 /* gacha */
 const gs=new T.Scene();lights(gs,true);const machines={};const MC={pet:['#ff8fb0','#fff0b8'],fit:['#c9a8ff','#ffd0e0'],room:['#8fc7ff','#ffe08f']};
 const gFloor=at(new T.Mesh(new T.CircleGeometry(3.2,64),M('#ffe3ec')),0,0,0,-PI/2);gFloor.receiveShadow=true;gs.add(gFloor);for(const [x,y,z,s] of [[-1.9,3.4,-1.6,.9],[1.9,2.5,-1.8,1.1],[-2.1,1.2,-1.5,.7]]){const c=at(cloud(s,M('#ffffff')),x,y,z);c.traverse(o=>o.castShadow=false);gs.add(c)}
 let mac=null,macId='';const reveal=grp();gs.add(reveal);
 S.showMachine=id=>{if(!machines[id]){machines[id]=machine(...MC[id]);gs.add(machines[id].g)}for(const k in machines)machines[k].g.visible=k===id;mac=machines[id];if(macId!==id)pop(mac.g);macId=id;reveal.clear()};
 let skip=null;S.skip=()=>{skip&&skip()};
 S.pull=async(got,onOpen)=>{ // the full capsule sequence, showing the best thing you got
  const best=got.reduce((a,b)=>b.r>a.r||(b.r===a.r&&b.fresh&&!a.fresh)?b:a),col=RCOL[best.r];let fast=false;skip=()=>{fast=true;for(const w of tweens)w.t=w.dur};const wait=(d,f=()=>{})=>fast||S.calm?(f(1),Promise.resolve()):tween(d,f);
  reveal.clear();await wait(.85,k=>{mac.knob.rotation.z=-ease(k)*PI*2;mac.caps.forEach((c,i)=>{c.position.y=c.userData.y+Math.abs(Math.sin(k*18+i))*.07*(1-k*.4);c.rotation.x+=.05})});
  mac.knob.rotation.z=0;const C=capsule(col),g=C.g;g.scale.setScalar(.55);reveal.add(g);opt.sound&&opt.sound('drop');
  await wait(.6,k=>{const b=k<.6?k/.6:1;g.position.set(.38,.5-(b*b)*.27+(k>.6?Math.sin((k-.6)/.4*PI)*.16:0),.75+out(k)*.7);g.rotation.x=k*5});
  await wait(.65,k=>{const e=ease(k);g.position.set(.38*(1-e),.24+e*1.45,1.45+e*1.55);g.scale.setScalar(.55+e*.55);g.rotation.set(0,e*PI*2,0)});
  const n=2+best.r;for(let i=0;i<n;i++){opt.sound&&opt.sound('shake',i);await wait(.3,k=>{g.rotation.z=Math.sin(k*PI*2)*(.18+i*.06);g.scale.setScalar(1.1+Math.sin(k*PI)*.05*(i+1))})}
  g.rotation.set(0,0,0);opt.sound&&opt.sound(best.r>=2?'big':'open');onOpen&&onOpen(best);
  S.burst('star',14+best.r*14,[0,1.75,3],{scene:gs,colors:[col,'#ffffff','#ffe07a'],v:1.5,up:1.4,g:-1.6});
  const it=show(best.id,E);it.scale.setScalar(.01);it.position.set(0,1.75,3);reveal.add(it);
  await wait(.55,k=>{const e=out(k);C.top.position.y=e*1.6;C.top.rotation.x=-e*2;C.bot.position.y=-e*1.7;g.scale.setScalar(1.1*(1-k*.6));it.scale.setScalar(Math.max(.01,back(k)*.62))});
  reveal.remove(g);it.scale.setScalar(.62);skip=null;reveal.userData.spin=it;return best};
 /* mini-game stage */
 const ms=new T.Scene();lights(ms,true);const mFloor=at(new T.Mesh(new T.CircleGeometry(4,64),M('#ffe0ea')),0,0,0,-PI/2);mFloor.receiveShadow=true;ms.add(mFloor);S.gameScene=ms;const gl=grp();ms.add(gl);S.gameGroup=gl;
 for(const [x,y,z,s] of [[-2.2,3.6,-2.4,1],[2.3,4.3,-2.6,1.2],[2.4,1.9,-2.4,.8],[-2.5,1.7,-2.6,.8]]){const c=at(cloud(s,M('#ffffff')),x,y,z);c.traverse(o=>o.castShadow=false);ms.add(c)}
 S.gameActor=(id,wear)=>{gl.clear();const a=new Actor(id,wear);gl.add(a.root);S.ga=a;return a};S.things=THINGS;S.tub=tub;S.endGame=()=>{gl.clear();S.ga=null;S.tick=null};
 const scene=()=>S.mode==='gacha'?gs:S.mode==='game'?ms:room;
 /* camera: gentle orbit in the room */
 let yaw=0,pitch=.2,ty=0,tp=.2,inset={top:0,bottom:0,right:0};S.inset=o=>{inset={...inset,...o};size()};
 let W=1,H=1;function size(){W=canvas.clientWidth||innerWidth;H=canvas.clientHeight||innerHeight;r.setPixelRatio(Math.min(opt.ratio||2,devicePixelRatio||1));r.setSize(W,H,false);cam.aspect=W/H;const ox=(inset.right-(inset.left||0))/2,oy=(inset.bottom-inset.top)/2;cam.setViewOffset(W,H,ox,oy,W,H);cam.updateProjectionMatrix()}
 addEventListener('resize',size);
 function aim(dt){const vh=Math.max(200,H-inset.top-inset.bottom)/H,vw=Math.max(200,W-inset.right)/W,tan=Math.tan(16*PI/180);
  const fit=(w,h)=>Math.max(h/(2*tan*vh),w/(2*tan*cam.aspect*vw));let d,tx=0,y,z;yaw+=(ty-yaw)*Math.min(1,dt*7);pitch+=(tp-pitch)*Math.min(1,dt*7);
  if(S.mode==='gacha'){d=fit(2.5,3.7);cam.position.set(0,2.2,d+.3);cam.lookAt(0,1.62,0);return}
  if(S.mode==='game'){const g=S.view||[3.4,3.6,1.7];d=fit(g[0],g[1]);cam.position.set(0,g[2]+.5,d);cam.lookAt(0,g[2],0);return}
  const wide=cam.aspect*vw/vh>1.05;d=fit(wide?4.9:2.75,wide?3.5:2.7);y=wide?1.42:1.12;z=wide?-.2:.2;cam.position.set(Math.sin(yaw)*Math.cos(pitch)*d,y+Math.sin(pitch)*d*.62,z+Math.cos(yaw)*Math.cos(pitch)*d);cam.lookAt(tx,y,z)}
 /* touch: stroke the pet to cuddle it, drag anywhere else to look around */
 const ray=new T.Raycaster(),v=new T.Vector2();const hit=(e,o)=>{const b=canvas.getBoundingClientRect();v.set((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height*2-1));ray.setFromCamera(v,cam);return ray.intersectObject(o,true)[0]};S.hit=hit;
 let drag=null;canvas.addEventListener('pointerdown',e=>{if(S.mode==='gacha'){S.skip();return}if(S.mode!=='room'){S.onTap&&S.onTap(e);return}canvas.setPointerCapture(e.pointerId);const on=actor&&hit(e,actor.root);drag={x:e.clientX,y:e.clientY,on:!!on,d:0};if(on&&!actor.act)actor.do('shake',.35)});
 canvas.addEventListener('pointermove',e=>{const b=canvas.getBoundingClientRect(),nx=(e.clientX-b.left)/b.width*2-1,ny=-((e.clientY-b.top)/b.height*2-1);if(S.mode==='game'){S.onMove&&S.onMove(nx,ny);return}if(actor)actor.look.set(clamp(nx*1.3,-1,1),clamp(ny*.8,-.6,.8));
  if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;if(drag.on){drag.d+=Math.hypot(dx,dy);if(drag.d>170){drag.d=0;const p=hit(e,actor.root);if(p){S.burst('heart',2,[p.point.x,p.point.y+.15,p.point.z+.2],{v:.2});S.onStroke&&S.onStroke()}}}else{ty=clamp(ty-dx*.006,-.62,.62);tp=clamp(tp+dy*.004,.03,.55)}});
 const up=()=>{if(drag&&drag.on&&drag.d<20&&drag.d>=0&&S.onPoke)S.onPoke();drag=null;if(actor)actor.look.set(0,0)};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 /* care scenes */
 const prop=(o,p,s=1)=>{o.position.set(...p);room.add(o);tween(.35,k=>o.scale.setScalar(Math.max(.01,back(k)*s)));return{end:()=>tween(.25,k=>o.scale.setScalar(Math.max(.01,s*(1-k)))).then(()=>room.remove(o)),o}};
 S.care=async(k,food,fav)=>{if(S.mode!=='room'||!actor)return;const a=actor,front=[0,.03,1.28];
  if(k==='feed'){const f=prop(THINGS[food||'kibble'](),[0,.03,1.2],.62);opt.sound&&opt.sound('eat');const big=a.do('eat',1.7);tween(1.7,q=>{if(q<1&&Math.random()<.12)S.burst('crumb',1,[0,.75,1.1],{g:-2,w:.3})});await big;f.end();if(fav)S.burst('heart',9,[0,1.7,.7])}
  if(k==='water'){const f=prop(THINGS.water(),front,.7);opt.sound&&opt.sound('water');await a.do('drink',1.5);f.end()}
  if(k==='bath'){const t=prop(tub(),[0,0,.35],.95);opt.sound&&opt.sound('bubble');tween(2.4,()=>{if(Math.random()<.22)S.burst('bubble',1,[0,1,.8],{w:1.5,up:.7})});await a.do('wash',2.4);t.end();S.burst('star',6,[0,1.5,.8])}
  if(k==='cuddle'){opt.sound&&opt.sound('love');S.burst('heart',7,[0,1.7,.8]);await a.do('cuddle',1.6)}
  if(k==='play'){const b=prop(THINGS.ball(),[.8,0,1],.8);opt.sound&&opt.sound('jump');tween(1.6,q=>{b.o.position.set(.8*Math.cos(q*PI*2),Math.abs(Math.sin(q*PI*4))*.8,1);b.o.rotation.z=-q*12});await a.do('jump',1.6,{n:4});b.end()}
  if(k==='heal'){const f=prop(THINGS[food](),front,.65);await a.do('drink',1.4);f.end();S.burst('star',10,[0,1.5,.8])}
  if(actor===a&&k!=='heal'&&a.mood==='happy')a.do(['spin','jump','wave'][Math.random()*3|0],1)};
 let idle=6,last=0;
 function frame(now){requestAnimationFrame(frame);if(S.paused||document.hidden){last=now;return}const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  for(const w of [...tweens]){w.t+=dt;const k=Math.min(1,w.t/w.dur);w.f(k);if(k>=1){tweens.delete(w);w.res()}}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l+=dt;p.vy+=p.g*dt;p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;p.m.rotation.z+=p.rx*dt;const k=p.l/p.L;p.m.scale.multiplyScalar(k>.7?1-dt*7:1);if(k>=1){p.sc.remove(p.m);parts.splice(i,1)}}
  if(S.mode==='room'&&actor){actor.update(dt,S.calm);idle-=dt;if(idle<0){idle=5+Math.random()*7;if(!actor.act&&!S.calm)actor.mood==='happy'?actor.do(['wave','jump','stretch','spin'][Math.random()*4|0],1.2):actor.do(actor.mood==='sick'?'shake':'stretch',1.4)}}
  if(S.mode==='gacha'){if(mac)mac.g.rotation.y=Math.sin(now/2600)*.05;const s=reveal.userData.spin;if(s&&s.parent)s.rotation.y=Math.sin(now/900)*.45}
  if(S.mode==='game'){S.ga&&S.ga.update(dt,S.calm);S.tick&&S.tick(dt)}
  aim(dt);r.render(scene(),cam)}
 S.setMode=m=>{S.mode=m;aim(1)};S.floorAt=(nx)=>{v.set(nx,0);ray.setFromCamera(v,cam);const k=-ray.ray.origin.z/ray.ray.direction.z;return ray.ray.origin.x+ray.ray.direction.x*k};
 size();requestAnimationFrame(frame);return S}
