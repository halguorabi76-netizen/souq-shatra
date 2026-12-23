/* A clean photo from a seller's ordinary one: the product is lifted off its background and put on a soft light one, with a light shadow.
 * The product's own pixels are never redrawn or recoloured. When the cut is not clean, or no answer comes, the original photo stays and nothing stops the seller. */
(()=>{
 'use strict';
 const SIZE=900,CUT='https://souq-shatra.halguorabi76.workers.dev/photo/cut';
 // alpha: width*height values, 0 to 255. Measured on real shop photos: a hand, a cropped product or a smudged cut all fail here.
 function judge(alpha,w,h){
  const on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&alpha[y*w+x]>127;let area=0,soft=0,rim=0,x0=w,y0=h,x1=-1,y1=-1;const edge=[0,0,0,0];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=alpha[y*w+x];if(v>30&&v<225)soft++;if(v<=127)continue;area++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(!(on(x-1,y)&&on(x+1,y)&&on(x,y-1)&&on(x,y+1)))rim++;if(!y)edge[0]++;if(y===h-1)edge[1]++;if(!x)edge[2]++;if(x===w-1)edge[3]++}
  const share=area/(w*h),box={x:x0/w,y:y0/h,w:(x1-x0+1)/w,h:(y1-y0+1)/h};
  if(share<.012||share>.9)return {ok:false,why:'empty',box};
  if(Math.max(edge[0]/w,edge[1]/w,edge[2]/h,edge[3]/h)>.02)return {ok:false,why:'cropped',box};
  if(soft/Math.max(rim,1)>2)return {ok:false,why:'rough',box};
  return {ok:true,why:'',box};
 }
 function backdrop(c,n){const g=c.createRadialGradient(n*.5,n*.42,0,n*.5,n*.42,n*.75);g.addColorStop(0,'#FFFFFF');g.addColorStop(1,'#DDE9FA');c.fillStyle=g;c.fillRect(0,0,n,n)}
 async function picture(blob){if(globalThis.createImageBitmap)return createImageBitmap(blob);const url=URL.createObjectURL(blob);try{const i=new Image();await new Promise((ok,no)=>{i.onload=ok;i.onerror=no;i.src=url});return i}finally{URL.revokeObjectURL(url)}}
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 async function compose(blob){
  const cut=await picture(blob),k=Math.min(1,256/Math.max(cut.width,cut.height)),w=Math.max(1,Math.round(cut.width*k)),h=Math.max(1,Math.round(cut.height*k)),small=canvas(w,h).getContext('2d',{willReadFrequently:true});
  small.drawImage(cut,0,0,w,h);const data=small.getImageData(0,0,w,h).data,alpha=new Uint8Array(w*h);for(let i=0;i<alpha.length;i++)alpha[i]=data[i*4+3];
  const seen=judge(alpha,w,h);if(!seen.ok)return seen;
  const b=seen.box,sx=b.x*cut.width,sy=b.y*cut.height,sw=b.w*cut.width,sh=b.h*cut.height,scale=.8*SIZE/Math.max(sw,sh),dw=sw*scale,dh=sh*scale,dx=(SIZE-dw)/2,dy=(SIZE-dh)*.46,out=canvas(SIZE,SIZE),c=out.getContext('2d');
  backdrop(c,SIZE);c.imageSmoothingQuality='high';c.save();c.shadowColor='rgba(30,50,90,.30)';c.shadowBlur=SIZE*.05;c.shadowOffsetY=SIZE*.018;c.drawImage(cut,sx,sy,sw,sh,dx,dy,dw,dh);c.restore();
  return {ok:true,image:out.toDataURL('image/jpeg',.85)};
 }
 async function clean({path,token,fetcher=fetch,wait=25000,make=compose}){
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),wait);
  try{const r=await fetcher(CUT,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({path}),signal:stop.signal});
   if(!r.ok)return {ok:false,why:'off'};return await make(await r.blob())}
  catch{return {ok:false,why:'off'}}finally{clearTimeout(timer)}
 }
 const tips={cropped:'بقيت صورتك كما هي، لأن المنتج مقصوص من طرفها أو تمسكه يد. إن أردت خلفية نظيفة فضعه كاملا على طاولة أو أرض وصوّره.',rough:'بقيت صورتك كما هي، لأن المنتج لم ينفصل بوضوح عن الخلفية. جرّب مكانا أكثر ضوءا.',empty:'بقيت صورتك كما هي، لأن المنتج غير واضح فيها.'};
 const choice=(before,after,esc)=>`<p><b>أيهما تنشر؟</b> المنتج نفسه لم يتغير، تغيّرت الخلفية فقط.</p><div class="pc-pair" role="radiogroup" aria-label="اختر الصورة">${[['clean',after,'خلفية نظيفة',true],['original',before,'صورتك الأصلية',false]].map(([k,src,t,on])=>`<button type="button" role="radio" data-photo-pick="${k}" aria-checked="${on}"><img src="${esc(src)}" width="400" height="400" alt="" decoding="async"><span>${t}</span></button>`).join('')}</div>`;
 window.SouqPhotoClean={judge,clean,choice,tip:why=>tips[why]||''};
})();
