import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const read=p=>readFileSync(p,'utf8'),app=read('admin-app.js');
const catalog=[{id:'a',name:'أجهزة',active:true},{id:'a1',name:'هواتف',parent_id:'a',active:true},{id:'b',name:'ملابس',active:true},{id:'b1',name:'ملابس أطفال',parent_id:'b',active:true},{id:'b2',name:'عباءات',parent_id:'b',active:true},{id:'c',name:'أجهزة كهربائية',active:true},{id:'x',name:'ملابس قديمة',active:false},{id:'x1',name:'ملابس مخفية',parent_id:'x',active:true}];
const request={id:'q1',name:'سكوترات',store:'متجر <b>',parent:null,parent_id:null,products:1};
// The box itself, from the page's own code, over a small stand-in for the sheet.
function open(q=request){
 const helpers=app.slice(app.indexOf('let sectionPlace=null;'),app.indexOf("const val=id=>")),actions=app.slice(app.indexOf('  sectionOpen:v=>{'),app.indexOf('  sectionDecide:(id'))+app.slice(app.indexOf('  sectionApprove:v=>{'),app.indexOf('  sectionReject:v=>confirmBox'));
 const nodes={},sent=[],said=[];let input;
 const node=id=>nodes[id]??={innerHTML:'',hidden:false,focus(){},addEventListener:(_,fn)=>{input=fn}};
 const c={window:{},setTimeout,clearTimeout,D:{catalog},checksAdmin:{sections:[q]},esc:s=>String(s??'').replace(/[&<>"]/g,m=>'&#'+m.charCodeAt(0)+';'),head:t=>`<h2>${t}</h2>`,sheet:h=>{nodes.sheet=h},$:s=>node(s.slice(1)),toast:t=>said.push(t)};
 vm.createContext(c);vm.runInContext(read('product-help.js')+';'+helpers+';var A={'+actions+'};this.A=A;this.find=findSections',c);
 c.A.sectionDecide=(id,decision,args)=>sent.push([id,decision,{...args}]);c.A.sectionOpen(q.id);
 return {A:c.A,nodes,sent,said,type:(id,value)=>input({target:{id,value}}),mode:value=>input({target:{name:'secMode',value}}),names:t=>[...c.find(t,catalog)].map(e=>e.name)};
}
test('one box asks where the section goes, and a main section keeps the edited name',()=>{
 const p=open();assert.equal(p.nodes.sheet.match(/admin-panel/g).length,1);assert.equal(p.nodes.sheet.match(/type="radio"/g).length,2);assert.match(p.nodes.sheet,/sectionReject/);assert.doesNotMatch(p.nodes.sheet,/<b> |<select/);
 assert.equal(p.nodes.secInside.hidden,true);assert.match(p.nodes.secMain.innerHTML,/value="سكوترات"/);
 p.type('secName','  دراجات ');p.A.sectionApprove('q1');assert.deepEqual(p.sent,[['q1','approve',{name:'دراجات',parent:''}]]);
 p.type('secName',' ');p.A.sectionApprove('q1');assert.equal(p.sent.length,1);assert.equal(p.said.length,1);
});
test('among the existing sections: search, choose, then say whether a new one goes inside it',()=>{
 const p=open();p.type('secName','سكوتر');p.mode('inside');assert.equal(p.nodes.secMain.hidden,true);assert.match(p.nodes.secInside.innerHTML,/id="secFind"/);assert.doesNotMatch(p.nodes.secInside.innerHTML,/sectionApprove|sectionMerge/);
 p.A.sectionApprove('q1');p.A.sectionMerge('q1');assert.equal(p.sent.length,0,'nothing is sent before a section is chosen');
 p.type('secFind','اجهزه');assert.match(p.nodes.secFound.innerHTML,/data-v="a"/);
 p.A.sectionPick('a');assert.match(p.nodes.secInside.innerHTML,/أضفه قسما داخل «أجهزة»/);assert.match(p.nodes.secInside.innerHTML,/value="سكوتر"/);
 p.A.sectionApprove('q1');p.A.sectionMerge('q1');assert.deepEqual(p.sent,[['q1','approve',{name:'سكوتر',parent:'a'}],['q1','merge',{target:'a'}]]);
 p.A.sectionPick('a1');assert.doesNotMatch(p.nodes.secInside.innerHTML,/sectionApprove/,'a new section never goes inside a subsection');p.A.sectionApprove('q1');assert.equal(p.sent.length,2);
 p.A.sectionPick('a');p.mode('main');p.A.sectionMerge('q1');assert.equal(p.sent.length,2,'going back to «main» drops the move');p.A.sectionApprove('q1');assert.deepEqual(p.sent[2],['q1','approve',{name:'سكوتر',parent:''}]);
});
test('a section typed inside another one opens with that one chosen',()=>{
 const p=open({...request,parent:'ملابس',parent_id:'b',products:3});assert.equal(p.nodes.secMain.hidden,true);assert.match(p.nodes.secInside.innerHTML,/أضفه قسما داخل «ملابس»/);assert.match(p.nodes.secInside.innerHTML,/انقل المنتجات/);
 p.A.sectionUnpick();assert.match(p.nodes.secInside.innerHTML,/id="secFind"/);
 assert.match(open({...request,parent_id:'gone'}).nodes.secMain.innerHTML,/secName/);
});
test('the search forgives spelling, shows what is inside a section, and leaves hidden ones out',()=>{
 const p=open();assert.deepEqual(p.names('ملابس'),['ملابس','ملابس أطفال','عباءات']);assert.deepEqual(p.names('الأجهزه'),['أجهزة','أجهزة كهربائية','هواتف']);assert.deepEqual(p.names('هو'),['هواتف']);assert.equal(p.names('عباءة')[0],'عباءات');assert.deepEqual(p.names('زز'),[]);assert.deepEqual(p.names(' '),[]);
 p.mode('inside');p.type('secFind','زز');assert.match(p.nodes.secFound.innerHTML,/لا يوجد قسم بهذا الاسم/);
});
test('the admin page loads the section search before the panel starts',()=>{
 const page=read('admin.html');assert.ok(page.indexOf('src="product-help.js?v=1"')>0&&page.indexOf('src="product-help.js?v=1"')<page.indexOf('bootAdminHub()'));
});
