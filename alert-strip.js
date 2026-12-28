// The short line that says what just happened (#toast): one behaviour for the market, the seller and driver pages and the admin.
// It leaves by itself, with a sideways swipe on it, or with a tap anywhere. A tap elsewhere still does its own work.
const PROBLEM=/تعذّر|تعذر|فشل|خطأ|اكتب|اختر|يجب|أولاً|غير صالح|لا يمكن/;
const STAY={ok:3000,error:5000},SETTLE=350,ERROR_SETTLE=700,START=6,FAR=44,FLICK=18,SPEED=.35;
let strip=null,options={},timer=0,ending=0,shownAt=0,drag=null,swiped=false,listening=false;

const calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wait=ms=>{clearTimeout(timer);timer=setTimeout(()=>hideAlert(),ms);};
function rest(){strip.classList.remove('is-dragging');strip.style.translate='';strip.style.opacity='';}

// side: -1 or 1 when a swipe sends it left or right; nothing when it simply rises away.
export function hideAlert(side=0){
 if(!strip||strip.hidden||strip.classList.contains('is-leaving'))return;
 const e=strip,done=()=>{e.hidden=true;e.classList.remove('is-leaving','is-held');rest();};
 clearTimeout(timer);clearTimeout(ending);drag=null;
 if(calm()){done();return;}
 e.classList.remove('is-dragging');e.classList.add('is-leaving');
 if(side){e.style.translate=side*Math.max(globalThis.innerWidth||0,360)+'px 0';e.style.opacity='0';}
 ending=setTimeout(done,220);
}

function press(event){if(event.isPrimary===false||event.button>0)return;drag={id:event.pointerId,x:event.clientX,y:event.clientY,at:event.timeStamp,dx:0,on:false};swiped=false;clearTimeout(timer);}
function move(event){
 if(!drag||event.pointerId!==drag.id)return;
 drag.dx=event.clientX-drag.x;
 if(!drag.on){
  if(Math.abs(drag.dx)<=START||Math.abs(drag.dx)<=Math.abs(event.clientY-drag.y))return;
  drag.on=true;strip.classList.add('is-held','is-dragging');
  // The entrance moves the same properties as the finger: it ends here.
  strip.getAnimations?.().forEach(a=>a.cancel());
  try{strip.setPointerCapture(drag.id);}catch{}
 }
 strip.style.translate=drag.dx+'px 0';strip.style.opacity=String(Math.max(.25,1-Math.abs(drag.dx)/240));
}
function release(event){
 if(!drag||event.pointerId!==drag.id)return;
 const {dx,on,at}=drag,far=Math.abs(dx);drag=null;
 if(!on){wait(1800);return;}
 // The press that ended a swipe is not a tap on the line or on its button.
 swiped=true;setTimeout(()=>{swiped=false;},80);
 if(event.type!=='pointercancel'&&(far>=FAR||far>=FLICK&&far/Math.max(1,event.timeStamp-at)>=SPEED))hideAlert(Math.sign(dx));
 else{rest();wait(1800);}
}
function tapped(event){
 if(swiped){swiped=false;event.preventDefault();event.stopPropagation();return;}
 const {action,tap}=options,button=event.target.closest?.('button');
 if(button)event.stopPropagation();
 hideAlert();
 if(button&&action)action.run();else if(!button&&tap)tap(event);
}
// The tap that caused the line came before it, so only later taps count; the first moment is left out for a double tap.
function outside(event){
 if(!strip||strip.hidden||strip.contains(event.target))return;
 if(Date.now()-shownAt<(strip.dataset.kind==='error'?ERROR_SETTLE:SETTLE))return;
 hideAlert();
}

export function showAlert(text,o){
 const e=document.getElementById('toast');if(!e)return;
 options=typeof o==='string'?{kind:o}:o||{};
 if(e!==strip){strip=e;e.addEventListener('pointerdown',press);e.addEventListener('pointermove',move);for(const type of ['pointerup','pointercancel'])e.addEventListener(type,release);e.addEventListener('click',tapped);}
 if(!listening){listening=true;document.addEventListener('pointerdown',outside,{capture:true,passive:true});}
 clearTimeout(ending);drag=null;swiped=false;
 e.textContent=text;
 if(options.action){const b=document.createElement('button');b.type='button';b.textContent=options.action.label;e.append(b);}
 e.classList.toggle('has-action',!!options.action);e.classList.toggle('is-tap',!!options.tap);e.classList.remove('is-leaving','is-held');rest();
 if(options.icon)e.dataset.icon=options.icon;else delete e.dataset.icon;
 e.dataset.kind=options.kind||(PROBLEM.test(String(text))?'error':'ok');
 e.hidden=true;void e.offsetWidth;e.hidden=false;shownAt=Date.now();
 wait(options.ms||STAY[e.dataset.kind]||STAY.ok);
}
