const { chromium } = require('playwright'); const fs=require('fs');
const jobs=[['full.svg',1024,'icon.png',false],['bgonly.svg',1024,'android-icon-background.png',false],['fg.svg',1024,'android-icon-foreground.png',true],['mono.svg',1024,'android-icon-monochrome.png',true],['fg.svg',1024,'splash-icon.png',true],['full.svg',512,'icon-512.png',false],['full.svg',48,'favicon.png',false]];
(async()=>{const b=await chromium.launch();for(const [src,sz,out,tr] of jobs){const p=await b.newPage({viewport:{width:sz,height:sz}});
await p.setContent(`<html><body style="margin:0;background:transparent">`+fs.readFileSync(src,'utf8').replace('<svg ',`<svg width="${sz}" height="${sz}" style="display:block" `)+`</body></html>`);
await p.screenshot({path:'out/'+out,omitBackground:tr,clip:{x:0,y:0,width:sz,height:sz}});await p.close();}await b.close();})();
