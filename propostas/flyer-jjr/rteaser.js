const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for(const s of ['4x5','9x16'])for(const v of ['a','b']){
const p=await b.newPage({viewport:{width:1080,height:s==='4x5'?1350:1920}});
await p.goto('file://'+__dirname+'/teaser.html?v='+v+'&s='+s);await p.waitForTimeout(400);
await p.screenshot({path:`teaser-${v}-${s}.png`});await p.close();}
await b.close();})();
