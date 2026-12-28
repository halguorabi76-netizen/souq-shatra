import re,sys
s=open('admin.html',encoding='utf8').read()
s=re.sub(r'\n?<meta http-equiv="Content-Security-Policy" content="[^"]*">','',s)
s=s.replace('<meta charset="utf-8">','<meta charset="utf-8"><script src="try-cats.js"></script><script src="try-mock.js"></script>',1)
open('try-admin.html','w',encoding='utf8').write(s)
s=open('index.html',encoding='utf8').read()
s=re.sub(r'\n?<meta http-equiv="Content-Security-Policy" content="[^"]*">','',s)
s=s.replace('<meta charset="utf-8">','<meta charset="utf-8"><script src="try-cats.js"></script><script src="try-mock.js"></script>',1)
open('try-index.html','w',encoding='utf8').write(s)
