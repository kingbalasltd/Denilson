// servidor local que imita o Worker (DO em memória)
import http from 'node:http';import fs from 'node:fs';
const src=fs.readFileSync('dist/worker.mjs','utf8');
fs.writeFileSync('/tmp/claude-0/s/821556454964/scratchpad/jjrdemo/w-test.mjs',src);
const mod=await import('./w-test.mjs');
const mem=new Map();const ctx={storage:{get:async k=>mem.has(k)?structuredClone(mem.get(k)):undefined,put:async(k,v)=>mem.set(k,structuredClone(v))}};
const obj=new mod.Demo(ctx);const env={DEMO:{idFromName:()=>1,get:()=>obj}};
http.createServer(async(req,res)=>{const body=['GET','HEAD'].includes(req.method)?undefined:await new Promise(r=>{let d=[];req.on('data',c=>d.push(c));req.on('end',()=>r(Buffer.concat(d)))});
 const r=await mod.default.fetch(new Request('http://x'+req.url,{method:req.method,body,headers:req.headers}),env);
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))}).listen(8810,()=>console.log('ok 8810'));
