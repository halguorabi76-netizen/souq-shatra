// The browser rules written at the top of every page: which places a page may load scripts, pictures and
// data from. Scripts inside the page are allowed by their exact text, so this runs at the end of each build:
// after changing a script inside index.html or admin.html, run `npm run build` and commit the result.
import {createHash} from 'node:crypto';
const DATABASE='nbktyynshqldyerqtjrd.supabase.co',SITE='https://souq-shatra.halguorabi76.workers.dev';
const META=/\n?<meta http-equiv="Content-Security-Policy" content="[^"]*">/g;
export const inlineScripts=html=>[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!/\bsrc=/.test(m[1])).map(m=>m[2]);
// `live` pages talk to the database; the preview and the text pages reach nothing outside the site.
export function pagePolicy(html,live=true){
 const scripts=[...new Set(inlineScripts(html.replace(/\r\n?/g,'\n')).map(s=>`'sha256-${createHash('sha256').update(s,'utf8').digest('base64')}'`))];
 return [
  "default-src 'self'","base-uri 'none'","object-src 'none'","form-action 'self'",
  ['script-src',"'self'",...scripts].join(' '),"script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' data: https://fonts.gstatic.com",
  `img-src 'self' data: blob:${live?` https://${DATABASE}`:''} https://tile.openstreetmap.org`,"media-src 'self' blob: data:",
  `connect-src 'self' blob: data:${live?` https://${DATABASE} wss://${DATABASE} ${SITE}`:''}`,
  "frame-src 'self' https://www.openstreetmap.org","worker-src 'self'","manifest-src 'self'",
 ].join('; ');
}
export const withoutPolicy=html=>html.replace(META,'');
export function withPolicy(html,live=true){
 const plain=withoutPolicy(html),charset=plain.match(/<meta charset="utf-8">/i);
 if(!charset)throw new Error('A page must start with its charset');
 const at=charset.index+charset[0].length;
 // Everything before the rules would run outside them.
 if(/<script\b/.test(plain.slice(0,at).replace(/<head><script>if\(window\.top===window\.self\)[\s\S]*?<\/script>/,'<head>')))throw new Error('Put the charset before the first script');
 return plain.slice(0,at)+`\n<meta http-equiv="Content-Security-Policy" content="${pagePolicy(plain,live)}">`+plain.slice(at);
}
