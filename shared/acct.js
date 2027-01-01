/* Shared sign-in and private sync for the small apps (Ambient, Recipe box).
   Same accounts as the other apps (same server, same usernames and passwords).
   Data lives in this device's IndexedDB first, so the apps work offline, and syncs to your account when signed in. */
(()=>{"use strict";
const API=(window.SONNY_API||"").replace(/\/+$/,"");
const rd=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch{return d}};
const wr=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
// The password never leaves this device; a slow, salted key made from it does. Must match the other apps exactly.
async function stretch(user,pass){const e=new TextEncoder(),k=await crypto.subtle.importKey("raw",e.encode(pass.normalize("NFKC")),"PBKDF2",false,["deriveBits"]);
 return b64(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:e.encode("sonny-angels:"+user.trim().toLowerCase()),iterations:400000},k,256))}

let app="app",session=null,status="";const cols=[],subs=new Set();
const tell=()=>subs.forEach(f=>{try{f()}catch{}});
const norm=v=>String(v||"").trim().toLowerCase();
function setStatus(t){status=t;tell()}
function adopt(){session=rd(app+".session",null);
 if(!session||!session.token){session=null;for(const k of ["sonny.session","anime.session","music.session"]){const s=rd(k,null);if(s&&s.token&&s.user){session={token:s.token,user:s.user,face:s.face};wr(app+".session",session);break}}}}
async function call(path,body,auth=true){let r;
 try{r=await fetch(API+path,{method:"POST",headers:{"content-type":"application/json",...(auth&&session?{authorization:"Bearer "+session.token}:{})},body:JSON.stringify(body||{})})}
 catch{throw Object.assign(new Error("Can’t connect right now. Check your internet and try again."),{offline:true})}
 const j=await r.json().catch(()=>({}));
 if(!r.ok){if(r.status===401&&auth&&session){session=null;wr(app+".session",null);tell()}
  throw Object.assign(new Error(j.error||"Something went wrong. Please try again."),{status:r.status})}
 return j}

// ---------- device storage (IndexedDB) ----------
function openDB(name){return new Promise(res=>{try{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{r.result.createObjectStore("items",{keyPath:"id"});r.result.createObjectStore("meta")};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch{res(null)}})}
const tx=(db,store,mode,fn)=>new Promise(res=>{if(!db)return res();try{const t=db.transaction(store,mode),out=fn(t.objectStore(store));t.oncomplete=()=>res(out&&"result" in out?out.result:undefined);t.onerror=t.onabort=()=>res()}catch{res()}});
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

function collection(coll,opts={}){
 const c={coll,items:new Map(),tombs:{},meta:{},dirty:new Set(),db:null};
 const PATH=opts.path||"/store/sync";let syncing=false,again=false,syncOff=false,timer=0,saveT=0;
 const fire=()=>{try{opts.onChange&&opts.onChange()}catch(e){console.error(e)}};
 const saveMeta=()=>{clearTimeout(saveT);saveT=setTimeout(()=>tx(c.db,"meta","readwrite",s=>s.put({meta:c.meta,tombs:c.tombs,dirty:[...c.dirty]},"m")),150)};
 const dbPut=r=>tx(c.db,"items","readwrite",s=>s.put(r));
 const dbDel=id=>tx(c.db,"items","readwrite",s=>s.delete(id));
 function owner(){ // a different account never mixes with this one's data
  if(!session)return;const who=norm(session.user);
  if(c.meta.owner&&c.meta.owner!==who){c.items.clear();c.tombs={};c.dirty=new Set();c.meta={};tx(c.db,"items","readwrite",s=>s.clear());fire()}
  if(c.meta.owner!==who){c.meta.owner=who;c.meta.synced=0;c.meta.since=0;c.items.forEach((_,id)=>c.dirty.add(id));saveMeta()}}
 c.ready=(async()=>{c.db=await openDB("oc-"+coll);
  (await tx(c.db,"items","readonly",s=>s.getAll())||[]).forEach(r=>c.items.set(r.id,r));
  const m=await tx(c.db,"meta","readonly",s=>s.get("m"))||{};c.meta=m.meta||{};c.tombs=m.tombs||{};c.dirty=new Set(m.dirty||[])})();
 c.all=()=>[...c.items.values()];
 c.get=id=>c.items.get(id);
 c.put=(rec,quiet)=>{const id=rec.id||newId(),prev=c.items.get(id),r={...rec,id,u:Math.max(Date.now(),(prev?prev.u:0)+1)};
  c.items.set(id,r);delete c.tombs[id];c.dirty.add(id);dbPut(r);saveMeta();if(!quiet){fire();c.schedule()}return r};
 c.patch=(id,f)=>{const p=c.items.get(id);return p?c.put({...p,...f}):null};
 c.putMany=recs=>{recs.forEach(r=>c.put(r,true));fire();c.schedule()};
 c.remove=id=>{const p=c.items.get(id);if(!p)return;c.items.delete(id);c.tombs[id]=Math.max(Date.now(),p.u+1);c.dirty.add(id);dbDel(id);saveMeta();fire();c.schedule()};
 c.schedule=()=>{if(!session||!API||syncOff)return;clearTimeout(timer);timer=setTimeout(c.sync,1500)};
 const mk=it=>({...it.data,id:it.id,u:it.u});
 function apply(items,first){let changed=false;
  for(const it of items){const id=String(it.id),loc=c.items.get(id);
   if(it.del){if(loc&&loc.u<=it.u){c.items.delete(id);c.dirty.delete(id);dbDel(id);changed=true}continue}
   if(loc){if(it.u>loc.u){const r=mk(it);c.items.set(id,r);c.dirty.delete(id);dbPut(r);changed=true}continue}
   if(c.tombs[id]&&c.tombs[id]>=it.u)continue;
   if(first&&opts.dedupe){const k=opts.dedupe(it.data);for(const [oid,x] of c.items)if(c.dirty.has(oid)&&opts.dedupe(x)===k){c.items.delete(oid);c.dirty.delete(oid);dbDel(oid);break}} // same thing added on both sides: keep the saved one
   const r=mk(it);c.items.set(id,r);dbPut(r);changed=true}
  return changed}
 async function exchange(items,first){const bare=({id,u,...d})=>d;
  let r=await call(PATH,{coll,since:c.meta.since||0,items}),changed=apply(r.items,first),now=r.now;
  while(r.more){r=await call(PATH,{coll,since:r.cursor,items:[]});changed=apply(r.items,first)||changed}
  c.meta.since=Math.max(c.meta.since||0,now-60000);return changed}
 c.sync=async()=>{
  if(!API||!session||syncOff)return;await c.ready;if(syncing){again=true;return}
  syncing=true;setStatus("Syncing…");let changed=false;
  try{owner();let pulled=false;
   if(!c.meta.synced){changed=await exchange([],true);c.meta.synced=1;pulled=true}
   while(c.dirty.size){const sent={},items=[];let size=0;
    for(const id of [...c.dirty].slice(0,40)){const x=c.items.get(id);size+=x&&x.img?x.img.length:0;if(size>2.5e6&&items.length)break;
     if(x){const {id:_i,u:_u,...d}=x;sent[id]=x.u;items.push({id,u:x.u,data:d})}else if(c.tombs[id]){sent[id]=c.tombs[id];items.push({id,u:c.tombs[id],del:1})}else c.dirty.delete(id)}
    if(!items.length)continue;
    changed=await exchange(items,false)||changed;pulled=true;
    for(const id of Object.keys(sent)){const x=c.items.get(id);if(x?x.u===sent[id]:c.tombs[id]===sent[id]){c.dirty.delete(id);if(!x)delete c.tombs[id]}}
    saveMeta()}
   if(!pulled)changed=await exchange([],false);
   saveMeta();if(changed)fire();setStatus("Synced")
  }catch(e){
   if(e.status===403&&opts.shared){syncOff=true;setStatus("Link up with your person to share this. Everything is safe on this device.");try{opts.onUnlinked&&opts.onUnlinked()}catch{}}
   else if(e.status===404){syncOff=true;setStatus("Saving to your account isn’t switched on at the server yet. Everything is safe on this device.")}
   else if(e.offline)setStatus("Offline. Will sync when you’re back online");
   else if(e.status!==401){setStatus(e.message);clearTimeout(timer);timer=setTimeout(c.sync,30000)}
   saveMeta()
  }finally{syncing=false;if(again){again=false;c.sync()}}};
 c.reset=()=>{syncOff=false};
 cols.push(c);return c}

// ---------- sign in ----------
const hasFace=()=>!!(window.PublicKeyCredential&&navigator.credentials);
let dlg=null;
const css=`
 .ocdlg{border:1px solid var(--edge,rgba(255,255,255,.24));border-radius:28px;padding:22px;width:min(380px,92vw);color:var(--ink,#fff);background:#181c28;box-shadow:0 30px 70px -20px rgba(0,0,0,.8)}
 .ocdlg::backdrop{background:rgba(0,0,0,.65)}
 .ocdlg #ocf label[hidden]{display:none}
 .ocdlg h2{margin:0 0 4px;font:800 22px/1.2 var(--f,system-ui);letter-spacing:-.03em}.ocdlg p{margin:0 0 14px;color:var(--mute,#aab);font-size:14px}
 .ocdlg #ocf{display:flex;flex-direction:column;gap:12px}.ocdlg #ocf label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600;color:var(--mute,#aab)}
 .ocdlg .err{color:var(--bad,#ff7b7b);font-size:14px;min-height:1.2em}.ocdlg .acts{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
 .ocdlg.wide{width:min(560px,94vw)}.ocdlg .acts{margin-top:12px}.ocdlg h2+.seg,.ocdlg h2+p+.seg{margin:6px 0 12px}
 .ocacct{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14px}.ocacct .who{font-weight:700}.ocacct small{color:var(--mute,#aab)}`;
{const st=document.createElement("style");st.textContent=css;document.head.append(st)}
function buildDialog(){
 dlg=document.createElement("dialog");dlg.className="ocdlg";dlg.setAttribute("aria-label","Sign in");
 dlg.innerHTML='<h2>Sign in</h2><p>One login works for all the apps here. Your data stays on this device either way; signing in keeps your phone and computer in sync.</p><form id="ocf"><label>Username<input type="text" id="ocU" autocomplete="username" autocapitalize="none" spellcheck="false" required></label><label>Password<input type="password" id="ocP" autocomplete="current-password" required></label><label id="ocCodeL" hidden>Invite code<input type="text" id="ocCode" autocapitalize="none" autocomplete="off" spellcheck="false"></label><div class="err" id="ocE" role="alert"></div><div class="acts"><button type="button" class="btn" id="ocX">Cancel</button><button type="button" class="btn" id="ocFace" hidden>Use Face ID</button><button class="btn pri" id="ocGo">Sign in</button></div><button type="button" class="btn sm" id="ocNew">Create an account</button></form>';
 document.body.append(dlg);
 const $=s=>dlg.querySelector(s);
 $("#ocX").onclick=()=>dlg.close();dlg.addEventListener("click",e=>{if(e.target===dlg)dlg.close()});
 const busy=async(btn,fn)=>{const t=btn.textContent;btn.disabled=true;btn.textContent="One moment…";$("#ocE").textContent="";
  try{await fn()}catch(x){$("#ocE").textContent=x.name==="NotAllowedError"?"Face ID was cancelled.":x.message||"Something went wrong."}finally{btn.disabled=false;btn.textContent=t}};
 const done=r=>{session={token:r.token,user:r.user,face:r.face};wr(app+".session",session);if(!rd("sonny.session",null))wr("sonny.session",session);dlg.close();$("#ocP").value="";cols.forEach(c=>{c.reset();c.sync()});tell();api.onSignIn&&api.onSignIn()};
 $("#ocNew").onclick=()=>setMode(!dlg.dataset.up);
 $("#ocf").addEventListener("submit",e=>{e.preventDefault();const user=$("#ocU").value.trim(),up=!!dlg.dataset.up;busy($("#ocGo"),async()=>done(await call(up?"/signup":"/login",{user,key:await stretch(user,$("#ocP").value),...(up?{code:$("#ocCode").value.trim()}:{})},false)))});
 $("#ocFace").onclick=e=>busy(e.currentTarget,async()=>{
  const o=await call("/passkey/start",{for:"login"},false),c=await navigator.credentials.get({publicKey:{challenge:unb64(o.challenge),rpId:location.hostname,userVerification:"required",timeout:90000}});
  done(await call("/passkey/login",{id:c.id,clientData:b64(c.response.clientDataJSON),authData:b64(c.response.authenticatorData),sig:b64(c.response.signature)},false))});
}
function setMode(up){const $=s=>dlg.querySelector(s);dlg.dataset.up=up?"1":"";$("h2").textContent=up?"Create an account":"Sign in";$("#ocGo").textContent=up?"Create account":"Sign in";$("#ocNew").textContent=up?"I already have an account":"Create an account";
 $("#ocCodeL").hidden=!up;$("#ocCode").required=up;const p=$("#ocP");p.autocomplete=up?"new-password":"current-password";up?p.minLength=8:p.removeAttribute("minlength");$("#ocFace").hidden=up||!hasFace();$("#ocE").textContent=""}
function openLogin(){if(!dlg)buildDialog();setMode(false);dlg.querySelector("#ocE").textContent="";dlg.querySelector("#ocFace").hidden=!hasFace();dlg.showModal();dlg.querySelector("#ocU").focus()}

const api={API,collection,call,esc,rd,wr,newId,
 init(name){app=name;adopt()},
 get session(){return session},get status(){return status},
 sync(){cols.forEach(c=>c.sync())},
 on(f){subs.add(f)},
 openLogin,
 mount(el){ // the little "signed in as" strip
  const draw=()=>{if(!API){el.innerHTML="";return}
   el.className="ocacct";
   el.innerHTML=session?'<span class="who">'+esc(session.user)+'</span><small>'+esc(status||"Signed in")+'</small><button class="btn sm" id="ocOut" type="button">Sign out</button>'
    :'<small>Saved on this device only</small><button class="btn sm pri" id="ocIn" type="button">Sign in to sync</button>'};
  subs.add(draw);draw();
  el.addEventListener("click",async e=>{
   if(e.target.id==="ocIn")openLogin();
   if(e.target.id==="ocOut"){const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Really sign out?";setTimeout(()=>{if(b.isConnected){b.dataset.sure="";b.textContent="Sign out"}},4000);return}
    await call("/logout",{}).catch(()=>{});session=null;wr(app+".session",null);status="";tell()}})}};
addEventListener("online",()=>api.sync());
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")api.sync()});
setInterval(()=>{if(document.visibilityState==="visible")api.sync()},60000);
window.Acct=api;
})();
