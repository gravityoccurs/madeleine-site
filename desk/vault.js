"use strict";
// The lock for Money (and later Wellness). Everything inside is scrambled on this device before it is saved.
// Her passphrase is never sent or stored. It unlocks a random key; only the scrambled copy of that key is on the server.
const Vault=(()=>{
 const te=new TextEncoder(),td=new TextDecoder(),b6=b=>{const u=new Uint8Array(b);let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")},un=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0)),rnd=n=>crypto.getRandomValues(new Uint8Array(n));
 const box=Acct.collection("deskx",{onChange:()=>{reread().then(()=>{still=true;render()})}});
 let key=null,info=null,state="wait",data=new Map(),seen=new Map(),run=0,idle=0; // state: wait, old (server), new, ready
 const who=()=>norm(Acct.session&&Acct.session.user),cacheK="desk-vault";
 const ours=()=>Acct.session&&(!box.meta.owner||box.meta.owner===who());
 const kek=async(pass,salt,iter)=>crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:un(salt),iterations:iter},await crypto.subtle.importKey("raw",te.encode(pass.normalize("NFKC")),"PBKDF2",false,["deriveKey"]),{name:"AES-GCM",length:256},false,["wrapKey","unwrapKey"]);
 const wrap=async(k,pass,kid)=>{const salt=b6(rnd(16)),iv=b6(rnd(12)),iter=600000;return{kid,salt,iv,iter,w:b6(await crypto.subtle.wrapKey("raw",k,await kek(pass,salt,iter),{name:"AES-GCM",iv:un(iv)}))}};
 const unwrap=async(pass,out)=>{const k=await kek(pass,info.salt,info.iter);try{return await crypto.subtle.unwrapKey("raw",un(info.w),k,{name:"AES-GCM",iv:un(info.iv)},"AES-GCM",out,["encrypt","decrypt"])}catch{throw new Error("That passphrase isn’t right.")}};
 // "stay unlocked on this device": the browser keeps a key object that can be used but never read out
 const db=fn=>new Promise(res=>{try{const r=indexedDB.open("desk-key",1);r.onupgradeneeded=()=>r.result.createObjectStore("k");r.onerror=()=>res();r.onsuccess=()=>{const t=r.result.transaction("k","readwrite"),q=fn(t.objectStore("k"));t.oncomplete=()=>{r.result.close();res(q&&q.result)};t.onerror=t.onabort=()=>{r.result.close();res()}}}catch{res()}});
 const forget=()=>db(s=>s.delete("key"));
 async function reread(){if(!key)return;const my=++run,all=ours()?box.all():[],next=new Map(),ns=new Map();
  for(const r of all){if(seen.get(r.id)===r.u){if(data.has(r.id))next.set(r.id,data.get(r.id));ns.set(r.id,r.u);continue}
   try{const p=JSON.parse(td.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:un(r.iv),additionalData:te.encode(r.id)},key,un(r.c))));next.set(r.id,{...p,id:r.id})}catch{}ns.set(r.id,r.u)}
  if(my!==run||!key)return;data=next;seen=ns}
 async function open_(k){key=k;data=new Map();seen=new Map();await box.ready;await reread();touch()}
 const lock=()=>{key=null;run++;data=new Map();seen=new Map();clearTimeout(idle)};
 const touch=()=>{clearTimeout(idle);if(key&&!api.stay)idle=setTimeout(()=>{lock();if(sheet.open)sheet.close();still=true;render()},600000)};
 for(const e of["pointerdown","keydown"])addEventListener(e,()=>key&&touch(),{passive:true});
 let hid=0;document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")hid=Date.now();else if(key&&!api.stay&&hid&&Date.now()-hid>300000){lock();if(sheet.open)sheet.close();still=true;render()}});
 const api={stay:false,box,get state(){return state},get open(){return!!key},lock,
  async load(){if(!Acct.session)return;const c=Acct.rd(cacheK,null);if(c&&c.who===who()){info=c.info;state="ready"}
   try{const r=await Acct.call("/desk/vault",{});if(info&&(!r.vault||r.vault.kid!==info.kid)){lock();await forget()}info=r.vault;state=info?"ready":"new";Acct.wr(cacheK,info?{who:who(),info}:null)}catch(e){if(e.status===404)state="old";else if(!info)state="off"}
   if(info&&!key){const s=await db(x=>x.get("key"));if(s&&s.kid===info.kid&&s.who===who()){api.stay=true;await open_(s.key)}}
   still=true;render()},
  async create(pass,stay){const k=await crypto.subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt","decrypt"]),v=await wrap(k,pass,b6(rnd(12)));
   const r=await Acct.call("/desk/vault",{set:v});info=r.vault;state="ready";Acct.wr(cacheK,{who:who(),info});await api.unlock(pass,stay)},
  async unlock(pass,stay){const k=await unwrap(pass,false);api.stay=!!stay;if(stay)await db(s=>s.put({key:k,kid:info.kid,who:who()},"key"));else await forget();await open_(k)},
  async change(old,pass){const k=await unwrap(old,true),v=await wrap(k,pass,info.kid),r=await Acct.call("/desk/vault",{set:v});info=r.vault;Acct.wr(cacheK,{who:who(),info})},
  async reset(){await Acct.call("/desk/vault",{reset:info.kid});lock();await forget();info=null;state="new";Acct.wr(cacheK,null);await box.sync()},
  async lockNow(){lock();api.stay=false;await forget()},
  out(){lock();api.stay=false;info=null;state="wait";Acct.wr(cacheK,null);forget()},
  all:m=>[...data.values()].filter(x=>x.m===m),get:id=>data.get(id),
  async put(o){const{id:i,...p}=o,id=i||Acct.newId(),iv=rnd(12),c=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:te.encode(id)},key,te.encode(JSON.stringify(p)));box.put({id,c:b6(c),iv:b6(iv)});await reread();return id},
  remove(id){data.delete(id);box.remove(id)}};
 return api})();

// what a locked folder shows until she opens it
function vaultGate(app,f){const s=Vault.state,F=$("#vf");if(F&&F.dataset.s===s)return; // don't wipe a half-typed passphrase
 const stay='<label class="sw"><span>Stay unlocked on this device</span><input type="checkbox" role="switch" id="vs"></label>',pw=(id,l,ac)=>fl(l,'<input id="'+id+'" type="password" autocomplete="'+ac+'" autocapitalize="none" spellcheck="false">');
 app.innerHTML=head(f)+'<div class="lockbox">'+(s==="old"?"<h2>Almost ready</h2><p class=\"mute\">This folder isn’t switched on at the server yet.</p>":s==="off"?'<h2>You’re offline</h2><p class="mute">Connect once to open this folder on this device.</p>':s==="wait"?'<p class="mute load">Opening</p>'
  :s==="new"?'<h2>Choose your passphrase</h2><p class="mute">It locks your money and wellness folders so only you can read them. Use a few random words you’ll remember, not your sign-in password.</p><form id="vf" data-s="new">'+pw("v1","Passphrase","new-password")+pw("v2","Type it again","new-password")+stay+'<label class="ack"><input type="checkbox" id="va"> <span>I’ve saved it somewhere safe. Nobody can reset it, and without it my info is gone.</span></label><p class="err" id="verr" role="alert"></p><button class="btn pri">Lock it in</button></form>'
  :'<h2>Locked</h2><p class="mute">Enter your passphrase to open it.</p><form id="vf" data-s="ready">'+pw("v1","Passphrase","current-password")+stay+'<p class="err" id="verr" role="alert"></p><button class="btn pri">Unlock</button></form><button class="btn txt sm" id="vforgot">I forgot it</button>')+"</div>";
 const form=$("#vf");if(!form)return;
 form.onsubmit=async e=>{e.preventDefault();const p=$("#v1").value,E=t=>{$("#verr").textContent=t},b=form.querySelector(".pri"),t=b.textContent,st=$("#vs").checked;E("");
  if(s==="new"){if(p.length<10)return E("Make it at least 10 characters. A few words works well.");if(p!==$("#v2").value)return E("Those don’t match.");if(!$("#va").checked)return E("Save it somewhere safe first, then tick the box.")}else if(!p)return;
  b.disabled=true;b.textContent="One moment";try{s==="new"?await Vault.create(p,st):await Vault.unlock(p,st);form.dataset.s="done";const r=b.getBoundingClientRect();sparkle(r.left+r.width/2,r.top,18);still=false;render()}catch(x){b.disabled=false;b.textContent=t;E(x.message||"Something went wrong.");if(x.status===409)Vault.load()}};
 const fg=$("#vforgot");if(fg)fg.onclick=()=>{open('<h2>Start over?</h2><p>Nobody can recover a forgotten passphrase. Starting over permanently erases everything in your money and wellness folders, on every device. The rest of your desk is not touched.</p><form id="vr" style="margin-top:20px">'+fl("Type ERASE to confirm",'<input id="vx" autocomplete="off" autocapitalize="characters">')+'<p class="err" id="vre" role="alert"></p><div class="foot"><span class="gap"></span><button type="button" class="btn" data-x>Keep it</button><button class="btn txt bad">Erase and start over</button></div></form>',"Start over");
  $("#vr").onsubmit=async e=>{e.preventDefault();if($("#vx").value.trim()!=="ERASE"){$("#vre").textContent="Type ERASE in capital letters.";return}try{await Vault.reset();sheet.close();render()}catch(x){$("#vre").textContent=x.message}}}}
function passSheet(){const i=(id,l,a)=>fl(l,'<input id="'+id+'" type="password" autocomplete="'+a+'">');open('<h2>Change passphrase</h2><form id="cf">'+i("c0","Current passphrase","current-password")+i("c1","New passphrase","new-password")+i("c2","New one again","new-password")+'<p class="err" id="cerr" role="alert"></p><div class="foot"><span class="gap"></span><button type="button" class="btn txt" data-x>Cancel</button><button class="btn pri">Change it</button></div></form>',"Change passphrase");
 $("#cf").onsubmit=async e=>{e.preventDefault();const E=t=>{$("#cerr")&&($("#cerr").textContent=t)};if($("#c1").value.length<10)return E("Make it at least 10 characters.");if($("#c1").value!==$("#c2").value)return E("Those don’t match.");try{await Vault.change($("#c0").value,$("#c1").value);sheet.close();toast("Passphrase changed")}catch(x){E(x.message)}}}
