/* Phone notifications: turning them on and off for this device. */
const A=window.Acct,un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),installed=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
export const kinds=()=>({care:true,partner:true,...A.rd('pet-push-kinds',{})});
export const info={reminders:null};
export function status(){ // on, off, blocked, install (iPhone needs the Home Screen app), none
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return ios&&!installed?'install':'none';
 if(Notification.permission==='denied')return'blocked';return Notification.permission==='granted'&&A.rd('pet-push',false)?'on':'off'}
async function save(sub,hello){const j=sub.toJSON().keys||{};let tz;try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone}catch{}return A.call('/push/on',{endpoint:sub.endpoint,p256dh:j.p256dh||b64(sub.getKey('p256dh')),auth:j.auth||b64(sub.getKey('auth')),tz,hello,...kinds()})}
async function subscribe(){const reg=await navigator.serviceWorker.ready,k=await A.call('/push/key',{});info.reminders=k.reminders;let s=await reg.pushManager.getSubscription();
 if(s&&s.options&&s.options.applicationServerKey&&b64(s.options.applicationServerKey)!==k.key){await s.unsubscribe();s=null}
 return s||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:un(k.key)})}
export async function turnOn(){ // must start from a tap, and ask before anything else
 const p=await Notification.requestPermission();if(p!=='granted')throw new Error(p==='denied'?'Notifications are blocked for this app. Turn them on in your device’s settings.':'Notifications weren’t turned on.');
 const r=await save(await subscribe(),true);A.wr('pet-push',true);return r}
export async function turnOff(){A.wr('pet-push',false);const reg=await navigator.serviceWorker.getRegistration(),s=reg&&await reg.pushManager.getSubscription();if(s){await A.call('/push/off',{endpoint:s.endpoint}).catch(()=>{});await s.unsubscribe().catch(()=>{})}}
export async function keep(){if(status()==='on')await save(await subscribe(),false);else info.reminders=(await A.call('/push/key',{})).reminders} // refresh on each visit, since devices change addresses now and then
export async function setKind(k,v){A.wr('pet-push-kinds',{...kinds(),[k]:v});if(status()==='on')await save(await subscribe(),false)}
