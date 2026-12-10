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
export default{async fetch(req,env){const u=new URL(req.url);
 if(u.pathname.startsWith('/api/')){const id=env.DEMO.idFromName('jjr-demo');return env.DEMO.get(id).fetch(req)}
 return new Response(HTML,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow'}})}};
