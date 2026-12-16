/* A whole adventure from Start to the end screen, pressing some of the buttons, with every recording fetched. */
const {open,ok,until,done}=require('./lib');
(async()=>{const t=await open({speed:25,clock:true}),p=t.page,audio={ok:0,bad:[]};
  p.on('response',r=>{if(r.url().includes('/audio/'))r.ok()?audio.ok++:audio.bad.push(r.status()+' '+r.url().split('/').pop())});
  ok(await p.isEnabled('#startBtn'),'Start is ready');
  ok(await until(p,async()=>(await p.textContent('#status')).includes('ההקלטות של הפיה מוכנות'),'recordings'),'the home screen loaded the recordings ahead: '+await p.textContent('#status'));
  await p.fill('#name','נועה');await p.click('#startBtn');
  for(let i=0;i<1500&&!(await p.isVisible('#end'));i++){await p.waitForTimeout(120);
    const b=p.locator('#choices .btn:visible');if(await b.count()&&Math.random()<.5)await b.first().click().catch(()=>{})}
  ok(await p.isVisible('#end'),'reached the end screen: '+await p.textContent('#endText'));
  ok(!audio.bad.length&&audio.ok>15,'this run\'s own recordings loaded too: '+audio.ok+(audio.bad.length?', failed: '+audio.bad.join(', '):''));
  const log=await p.evaluate(()=>JSON.parse(localStorage.getItem('bubbleLog')||'[]')[0]);
  ok(log&&log.items.some(x=>x.t&&x.r.startsWith('התחלה'))&&log.items.some(x=>x.t&&x.r.startsWith('ההרפתקה הסתיימה')),'the log has the start and end notes');
  await p.click('#againBtn');await p.waitForTimeout(200);
  ok(await p.isVisible('#home')&&(await p.textContent('#gemTotal'))!=='0','back home with gems: '+await p.textContent('#gemTotal'));
  await done(t)})();
