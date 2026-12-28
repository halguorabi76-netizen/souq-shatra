import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('presentation feedback does not delay actions or animate background renders',()=>{
 const listeners={},observers=[],effects=[];let now=0,reduced=false;
 const view={animate(frames,options){effects.push(options);return {cancel(){},finished:Promise.resolve()};}},sheet={...view},shade={hidden:true};
 const context={document:{hidden:false,head:{append(){}},createElement:()=>({}),getElementById:id=>({view,sheet,shade})[id],addEventListener:(name,fn)=>listeners[name]=fn},window:{addEventListener(){}},matchMedia:()=>({get matches(){return reduced}}),performance:{now:()=>now},MutationObserver:class{constructor(fn){this.fn=fn;}observe(el){observers.push([el,this.fn]);}}};
 vm.runInNewContext(readFileSync('interaction-motion.js','utf8'),context);
 const render=observers.find(([el])=>el===view)[1];render();assert.equal(effects.length,0);
 listeners.click();render();assert.equal(effects.length,1);assert.equal(effects[0].duration,170);
 now=1000;render();assert.equal(effects.length,1);listeners.click();reduced=true;render();assert.equal(effects.length,1);
 assert.match(readFileSync('interaction-motion.js','utf8'),/tap-highlight-color:transparent/);
});
test('an icon shrinks under the finger and springs back, whole or inside its button, and stays still with reduced motion',()=>{
 const listeners={},played=[];let reduced=false;
 const icon=(width=40)=>({offsetWidth:width,animate(frames,options){played.push([this,frames.map(f=>f.scale),options]);return {cancel(){},finished:Promise.resolve()};}});
 const button=(box,parts,own=[])=>({...icon(box),classList:{add(){},remove(){}},closest(s){return s.startsWith('button,a')||own.some(c=>s.includes(c))?this:this.card||null;},matches:s=>own.some(c=>s.includes(c)),getBoundingClientRect:()=>({width:box,height:box}),querySelector:s=>parts[Object.keys(parts).find(k=>s.includes(k))]||null});
 const context={document:{hidden:false,head:{append(){}},createElement:()=>({}),getElementById:()=>null,addEventListener:(name,fn)=>listeners[name]=fn},window:{addEventListener(){}},getComputedStyle:()=>({scale:'0.86'}),matchMedia:()=>({get matches(){return reduced}}),performance:{now:()=>0},MutationObserver:class{observe(){}}};
 vm.runInNewContext(readFileSync('interaction-motion.js','utf8'),context);
 const tabIcon=icon(),tab=button(76,{'.navicon':tabIcon});listeners.pointerdown({target:tab});listeners.pointerup();
 assert.equal(played.length,2);assert.equal(played[0][0],tabIcon);assert.equal(played[0][1].at(-1),.86);assert.ok(Math.max(...played[1][1])>1);assert.equal(played[1][1].at(-1),1);assert.ok(played[1][2].duration<=500);
 played.length=0;const heart=button(44,{'svg,img':{}});listeners.pointerdown({target:heart});listeners.pointercancel();assert.equal(played.length,2);assert.equal(played[0][0],heart);
 played.length=0;listeners.pointerdown({target:button(200,{})});listeners.pointerup();assert.equal(played.length,0,'a wide button with no icon stays as it is');
 const store=button(124,{'.navicon':icon()},['.sq-store']);listeners.pointerdown({target:store});listeners.pointerup();assert.equal(played[0][0],store,'a store moves as one card');assert.ok(Math.max(...played[1][1])<1.05);
 played.length=0;listeners.pointerdown({target:button(124,{},['.figma-product-card'])});listeners.pointerup();assert.equal(played.length,2,'a tap on a card beside its buttons moves it too');
 played.length=0;heart.card=store;listeners.pointerdown({target:heart});listeners.pointerup();assert.equal(played[0][0],heart,'the heart on a card moves alone');played.length=0;
 reduced=true;listeners.pointerdown({target:heart});listeners.pointerup();assert.equal(played.length,0);
});
