const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const [w,h,n] of [[390,844,'m'],[1280,900,'d']]){
 const p=await b.newPage({viewport:{width:w,height:h}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('file:///home/user/Denilson/leads/index.html');await p.waitForTimeout(800);
 await p.screenshot({path:`/tmp/claude-0/s/821556454964/scratchpad/h_${n}1.png`});
 await p.click('[data-tab=comp]');await p.waitForTimeout(300);await p.screenshot({path:`/tmp/claude-0/s/821556454964/scratchpad/h_${n}2.png`});
 await p.click('[data-tab=proj]');const pb=await p.$('[data-proof]');if(pb){await pb.click();await p.waitForTimeout(500);await p.screenshot({path:`/tmp/claude-0/s/821556454964/scratchpad/h_${n}3.png`});await p.click('#lbx');}
 await p.click('#len');await p.waitForTimeout(200);await p.screenshot({path:`/tmp/claude-0/s/821556454964/scratchpad/h_${n}4.png`});
 console.log(n,'errors',errs);}
await b.close();})();
