const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:1});
for(const v of ['a','b']){await p.goto('file://'+__dirname+'/flyer.html?v='+v);await p.waitForTimeout(500);
await p.screenshot({path:'flyer-'+v+'.png'});}
await b.close();})();
