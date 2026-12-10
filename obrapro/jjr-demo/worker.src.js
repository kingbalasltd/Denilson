/*FUNDIR*/
const HTML=/*HTML*/;
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
export class Demo{
 constructor(ctx){this.ctx=ctx}
 async fetch(req){const u=new URL(req.url),st=this.ctx.storage;
  if(u.pathname==='/api/estado'){
   if(req.method==='GET'){const e=await st.get('estado');const rev=+u.searchParams.get('rev')||0;if(!e||e.rev<=rev)return new Response(null,{status:204,headers:{'cache-control':'no-store'}});return J(e)}
   if(req.method==='POST'){const b=await req.json();if(!b||!b.epoch||!Array.isArray(b.diarios))return J({erro:'invalido'},400);const e=await st.get('estado');const m=fundir(e,b);m.rev=Math.max(Date.now(),((e&&e.rev)||0)+1);await st.put('estado',m);return J(m)}}
  const f=u.pathname.match(/^\/api\/foto\/([\w-]{4,60})$/);
  if(f){if(req.method==='PUT'){const t=await req.text();if(t.length>3e6||!t.startsWith('data:image/'))return J({erro:'foto'},400);await st.put('f:'+f[1],t);return J({ok:1})}
   const t=await st.get('f:'+f[1]);if(!t)return new Response('',{status:404});const i=t.indexOf(',');const bin=Uint8Array.from(atob(t.slice(i+1)),c=>c.charCodeAt(0));return new Response(bin,{headers:{'content-type':t.slice(5,t.indexOf(';')),'cache-control':'public,max-age=86400'}})}
  return J({erro:'404'},404)}
}
const VPAGE=`<!DOCTYPE html><html lang="pt"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>JJR Gestão de Obras · vídeo</title><style>body{margin:0;background:#06101c;color:#fff;font-family:system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh}video{width:100%;max-width:1280px;max-height:86vh;background:#000}a{color:#FFDD00;margin:16px;font-weight:700;text-decoration:none}</style></head><body><video src="/video.mp4" controls playsinline preload="metadata"></video><a href="/#/painel">Abrir a demonstração →</a></body></html>`;
async function video(req,env){const buf=await env.MEDIA.get('video.mp4','arrayBuffer');if(!buf)return new Response('sem vídeo',{status:404});const n=buf.byteLength;const r=req.headers.get('range');const h={'content-type':'video/mp4','accept-ranges':'bytes','cache-control':'public,max-age=3600'};
 if(r){const m=r.match(/bytes=(\d*)-(\d*)/);let a=m[1]?+m[1]:n-+m[2],b=m[1]&&m[2]?+m[2]:n-1;if(!m[1]){b=n-1}b=Math.min(b,n-1);return new Response(buf.slice(a,b+1),{status:206,headers:{...h,'content-range':`bytes ${a}-${b}/${n}`,'content-length':String(b-a+1)}})}
 return new Response(buf,{headers:{...h,'content-length':String(n)}})}
export default{async fetch(req,env){const u=new URL(req.url);
 if(u.pathname==='/video')return new Response(VPAGE,{headers:{'content-type':'text/html;charset=utf-8','x-robots-tag':'noindex'}});
 if(u.pathname==='/video.mp4')return video(req,env);
 if(u.pathname.startsWith('/api/')){const id=env.DEMO.idFromName('jjr-demo');return env.DEMO.get(id).fetch(req)}
 return new Response(HTML,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow'}})}};
