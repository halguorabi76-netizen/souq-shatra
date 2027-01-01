// Phone notices (Web Push): the person allows them with a tap, and this phone's address is saved for their account.
// The key comes from the project's own `push` function; nothing here uses an outside company or a paid service.
const bytes=text=>Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export function createPush({db,url,user,env=globalThis}){
 const ASKED='souq-push-asked';let key='',active=false;
 const notice=()=>env.Notification,worker=()=>env.navigator?.serviceWorker;
 const supported=()=>!!(url&&notice()&&worker()&&'PushManager' in env);
 async function publicKey(){
  if(key)return key;
  const r=await env.fetch(url+'/functions/v1/push');if(!r.ok)throw new Error('push unavailable');
  const value=(await r.json())?.key;if(!/^[A-Za-z0-9_-]{80,100}$/.test(value||''))throw new Error('push unavailable');
  return key=value;
 }
 // A page that is not controlled by a worker yet must not wait forever.
 const registration=()=>Promise.race([worker().ready,new Promise((_,no)=>setTimeout(()=>no(new Error('no worker')),8000))]);
 async function save(sub){
  const k=sub.toJSON().keys||{},r=await db.rpc('save_push_subscription',{p_endpoint:sub.endpoint,p_p256dh:k.p256dh,p_auth:k.auth});
  if(r.error)throw r.error;active=true;
 }
 async function subscribe(){
  const reg=await registration(),applicationServerKey=bytes(await publicKey());
  let sub=await reg.pushManager.getSubscription();
  // A subscription made with an older key can no longer receive anything.
  const old=sub?.options?.applicationServerKey&&new Uint8Array(sub.options.applicationServerKey);
  if(old&&(old.length!==applicationServerKey.length||old.some((b,i)=>b!==applicationServerKey[i]))){await sub.unsubscribe();sub=null}
  await save(sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey}));
 }
 async function enable(){
  if(!supported()||!user())return 'failed';
  try{
   if(notice().permission==='denied')return 'blocked';
   if(notice().permission!=='granted'&&await notice().requestPermission()!=='granted')return 'blocked';
   await subscribe();try{env.localStorage.removeItem('souq-push-off')}catch{}return 'on';
  }catch{return 'failed'}
 }
 async function drop(){
  active=false;if(!supported())return;
  const reg=await worker().getRegistration?.(),sub=await reg?.pushManager?.getSubscription();if(!sub)return;
  // The saved address goes first: once signed out this phone may no longer touch it.
  await db.from('push_subscriptions').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe();
 }
 async function disable(){try{await drop();try{env.localStorage.setItem('souq-push-off','1')}catch{}return 'off'}catch{return 'failed'}}
 // After signing in on a phone that already allowed notices: link it to this account.
 async function sync(){
  let off='';try{off=env.localStorage.getItem('souq-push-off')||''}catch{}
  if(!supported()||!user()||off||notice().permission!=='granted')return;
  await subscribe();
 }
 async function canAsk(){
  let asked='1';try{asked=env.localStorage.getItem(ASKED)||''}catch{}
  if(asked||!supported()||notice().permission!=='default')return false;
  try{await publicKey();return true}catch{return false}
 }
 const asked=()=>{try{env.localStorage.setItem(ASKED,'1')}catch{}};
 return {supported,on:()=>active&&notice()?.permission==='granted',enable,disable,forget:drop,sync,canAsk,asked};
}
