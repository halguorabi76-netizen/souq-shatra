// The website on Cloudflare. Everything is a static file except one address:
// POST /photo/cut {path} with the seller's own token → the product alone, on a transparent background.
// Nothing is drawn or invented: the service only hides what is behind the product. No key is needed: the photos allowance belongs to this site's own Cloudflare account.
import {SUPABASE_URL,SUPABASE_ANON_KEY} from '../config.js';
const origins=new Set(['https://halguorabi76-netizen.github.io','https://souq-shatra.halguorabi76.workers.dev','http://localhost','https://localhost','capacitor://localhost']);
export async function cut(request,env,fetcher=fetch){
 const origin=request.headers.get('Origin'),headers={'Cache-Control':'no-store',Vary:'Origin','Access-Control-Allow-Headers':'authorization, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
 if(origin&&!origins.has(origin))return new Response(null,{status:403});
 if(origin)headers['Access-Control-Allow-Origin']=origin;
 const no=status=>new Response(null,{status,headers});
 if(request.method==='OPTIONS')return no(204);
 if(request.method!=='POST')return no(405);
 try{
  const token=request.headers.get('Authorization')||'',{path}=await request.json().catch(()=>({}));
  if(!/^Bearer \S{20,}$/.test(token)||typeof path!=='string'||!/^[0-9a-f-]{36}\/[A-Za-z0-9._-]{1,120}$/.test(path)||path.includes('..'))return no(400);
  // The database says whether this account may use this photo, and whether the month's allowance is left.
  const allowed=await fetcher(SUPABASE_URL+'/rest/v1/rpc/photo_clean_begin',{method:'POST',headers:{apikey:SUPABASE_ANON_KEY,Authorization:token,'Content-Type':'application/json'},body:JSON.stringify({p_path:path})});
  if(!allowed.ok||await allowed.json()!==true)return no(403);
  const photo=await fetcher(SUPABASE_URL+'/storage/v1/object/public/products/'+path);
  if(!photo.ok||!photo.body||Number(photo.headers.get('content-length')||0)>3145728)return no(422);
  const done=await env.IMAGES.input(photo.body).transform({width:1080,height:1080,fit:'scale-down',segment:'foreground'}).output({format:'image/webp'});
  const image=done.response();
  return new Response(image.body,{status:200,headers:{...headers,'Content-Type':'image/webp'}});
 }catch(error){console.log(JSON.stringify({cut:String(error?.message||error).slice(0,80)}));return no(503)}
}
export default {fetch:(request,env)=>new URL(request.url).pathname==='/photo/cut'?cut(request,env):env.ASSETS.fetch(request)};
