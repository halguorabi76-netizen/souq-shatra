const w=ms=>new Promise(r=>setTimeout(r,ms)),P=new URLSearchParams(location.search);
// t=products,used~scroll,sellers>data-a|data-v : tab, optional scroll, then a tap
(async()=>{for(const spec of P.get('t').split(',')){const [head,...taps]=spec.split('>'),[tab,scroll]=head.split('~');const f=document.createElement('iframe');document.body.append(f);f.src=(P.get('base')||'./')+'try-admin.html?reset&more&check';
 const q=s=>f.contentDocument?.querySelector(s);for(let i=0;i<100&&!q('#adminBar');i++)await w(150);await w(500);
 const b=f.contentDocument.createElement('button');b.dataset.a='adminTab';b.dataset.v=tab;q('.app').append(b);b.click();b.remove();await w(700);
 for(const t of taps){q(t)?.click();await w(900)}
 if(scroll)f.contentWindow.scrollTo(0,+scroll);}
document.title='READY'})();
