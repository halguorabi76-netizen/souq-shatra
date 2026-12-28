const P=new URLSearchParams(location.search),counts=(P.get('n')||'6').split(','),box=document.getElementById('box'),out=document.getElementById('out');
const w=ms=>new Promise(r=>setTimeout(r,ms)),log=x=>{out.textContent+=x+'\n'};
window.fr=[];
(async()=>{
 localStorage.clear();sessionStorage.clear();
 for(const n of counts){
  const f=document.createElement('iframe');f.style.cssText='flex:none;width:384px;height:'+(P.get('h')||832)+'px;border:0;background:#fff';
  f.src='preview.html?role=buyer&n='+n+(P.get('extra')||'');box.append(f);fr.push(f);
  f.contentWindow.addEventListener?.('error',e=>log('ERR '+e.message));
  for(let i=0;i<80&&!f.contentDocument?.querySelector('.azure-home .sq-store');i++)await w(200);
  localStorage.clear();
 }
 await w(1500);
 for(const f of fr){const r=f.contentDocument.querySelector('.sq-stores');if(!r){log('no row');continue}r.closest('section').scrollIntoView({block:'center'});}
 await w(900);
 for(let k=0;k<6;k++){log(fr.map(f=>{const r=f.contentDocument.querySelector('.sq-stores');return r?[r.children.length,'room '+(r.scrollWidth-r.clientWidth),'x '+r.scrollLeft.toFixed(1),'sway '+r.hasAttribute('data-sway'),r.firstElementChild.textContent.slice(1,12)].join(' '):'-'}).join(' | '));await w(1500);}
 document.title='ready';
})();
