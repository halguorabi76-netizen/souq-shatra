/* Fingers on the page, for the market and the administration.
 * 1. The page never grows or shrinks under two fingers. The viewport line and touch-action already ask for that,
 *    but some phone browsers (Samsung's, and Chrome with "force enable zoom") ignore both.
 * 2. In the market, a long press on a picture, a button or a link does not open the phone's own menu (share, download, copy…).
 *    Writing fields, plain text and phone numbers keep it, so a word or a number can still be copied.
 * 3. SouqTouch.hold(): a press kept for HOLD ms on something the page names opens a small window beside the finger. */
(()=>{
'use strict';
const HOLD=900,SLIP=12;
let layer=null;
for(const type of ['touchstart','touchmove'])document.addEventListener(type,e=>{
 // While the small window is open the finger may still be down: the page underneath must not take it as a swipe or a pull.
 if(layer&&type==='touchmove')e.stopImmediatePropagation();
 if((layer&&type==='touchmove'||e.touches.length>1)&&e.cancelable)e.preventDefault();
},{passive:false,capture:true});
// Safari's own pinch events.
for(const type of ['gesturestart','gesturechange'])document.addEventListener(type,e=>e.preventDefault(),{passive:false});
// The administration only needs its size kept: there a long press may still save a picture.
if(document.documentElement.dataset.portal)return;

const COPY='input,textarea,select,[contenteditable]:not([contenteditable="false"]),a[href^="tel:"],a[href^="mailto:"]';
const style=document.createElement('style');style.textContent=`
img,button,a:not([href^="tel:"]):not([href^="mailto:"]){-webkit-touch-callout:none}
img{-webkit-user-select:none;user-select:none}
.hold-layer{position:fixed;inset:0;z-index:9000;background:#101a3933;touch-action:none;animation:hold-in .14s ease-out}
.hold-card{position:absolute;box-sizing:border-box;width:236px;padding:12px;border:2.5px solid transparent;border-radius:22px;background:linear-gradient(#fff,#fff) padding-box,repeating-linear-gradient(115deg,#0878E8 0,#2FA8F0 54px,#0878E8 108px,#3F5FE6 163px,#0878E8 217.5px) 0 0/240px 100% border-box;box-shadow:0 14px 34px #101a3940;color:#1B3555;font-family:Tajawal,sans-serif;direction:rtl;animation:hold-flow 6s linear infinite}
.hold-item{display:flex;align-items:center;gap:10px;margin:0 2px 10px;min-width:0}
.hold-item img{flex:none;width:44px;height:44px;border-radius:12px;object-fit:cover;background:#eaf3fd}
.hold-item b{overflow:hidden;font-size:14px;font-weight:700;line-height:1.5;text-overflow:ellipsis;white-space:nowrap}
.hold-card button{display:flex;align-items:center;gap:10px;width:100%;min-height:50px;margin:0;padding:6px 8px;border:0;border-radius:15px;background:#eaf3fd;color:#0b57b5;font:700 15.5px Tajawal,sans-serif;text-align:right;cursor:pointer}
.hold-card button span{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:12px;background:#0878E8;color:#fff}
@keyframes hold-in{from{opacity:0}}
@keyframes hold-flow{to{background-position:0 0,240px 0}}
@media(prefers-reduced-motion:reduce){.hold-layer,.hold-card{animation:none}}
`;document.head.append(style);

let mouse=false;
document.addEventListener('contextmenu',e=>{
 const t=e.target;if(mouse||!t?.closest||t.closest(COPY))return;
 if(t.closest('img,picture,svg,video,canvas,a,button,[role="button"],[role="link"],.hold-layer'))e.preventDefault();
});
// Some phones pick a picture up and drag it after a long press, which would also cut the press short.
document.addEventListener('dragstart',e=>{if(!mouse&&!e.target.closest?.('[draggable="true"]'))e.preventDefault()});

let find=null,press=null,opener=null,swallow=false;
const drop=()=>{if(press)clearTimeout(press.timer);press=null};
function close(){if(!layer)return;layer.remove();layer=null;if(opener?.isConnected)opener.focus?.({preventScroll:true});opener=null}
function open(item,x,y){
 opener=document.activeElement;swallow=true;
 layer=document.createElement('div');layer.className='hold-layer';
 const card=document.createElement('div');card.className='hold-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',item.label);
 const head=document.createElement('div'),name=document.createElement('b'),button=document.createElement('button'),icon=document.createElement('span');
 head.className='hold-item';name.textContent=item.name||'';if(item.image){const img=document.createElement('img');img.src=item.image;img.alt='';head.append(img)}head.append(name);
 icon.innerHTML=item.icon;button.type='button';button.append(icon,item.label);
 button.addEventListener('click',()=>{close();item.run()});
 card.append(head,button);layer.append(card);document.body.append(layer);
 // Beside the finger, never under it and never outside the screen.
 const w=card.offsetWidth,h=card.offsetHeight,W=document.documentElement.clientWidth||innerWidth,H=innerHeight,above=y-h-26;
 card.style.left=Math.max(12,Math.min(W-w-12,x-w/2))+'px';
 card.style.top=Math.max(12,Math.min(H-h-12,above>=12?above:y+30))+'px';
 button.focus({preventScroll:true});
 try{navigator.vibrate?.(12)}catch{}
}
document.addEventListener('pointerdown',e=>{
 mouse=e.pointerType==='mouse';drop();
 if(layer){if(!e.target.closest?.('.hold-card'))close();swallow=!layer;return}
 swallow=false;
 if(!find||!e.isPrimary||e.button)return;
 const item=find(e.target);if(!item)return;
 const x=e.clientX,y=e.clientY;press={x,y,timer:setTimeout(()=>{press=null;open(item,x,y)},HOLD)};
},{capture:true,passive:true});
document.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>SLIP)drop()},{capture:true,passive:true});
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,drop,{capture:true,passive:true});
// Lifting the finger after the window opened, or the tap that closed it, does nothing else on the page.
document.addEventListener('click',e=>{if(!swallow)return;swallow=false;if(layer?.contains(e.target)&&e.detail===0)return;e.preventDefault();e.stopImmediatePropagation()},true);
document.addEventListener('keydown',e=>{if(layer&&e.key==='Escape'){e.stopImmediatePropagation();close()}},true);
window.addEventListener('popstate',close);
window.SouqTouch={hold(finder){find=finder},close};
})();
