/* The admin screen: sections, timers, notes, switching a section off, and a test run from the middle that leaves the album alone. */
const {open,ok,done}=require('./lib');
(async()=>{const t=await open({speed:25,clock:true}),p=t.page;
  await p.click('#adminBtn');await p.waitForTimeout(300);
  ok(await p.locator('#admSecs details').count()===14&&await p.locator('.ln').count()===164,'14 sections and 164 lines are listed');
  ok(!(await p.evaluate(()=>document.querySelector('#admin').scrollWidth>document.querySelector('#admin').clientWidth)),'no sideways scrolling on a phone');
  const soap=p.locator('#admSecs details').nth(7);await soap.locator('summary .nm').click();await p.waitForTimeout(200);
  await soap.locator('.fld input').fill('12');await soap.locator('.fld input').blur();
  await soap.locator('.ln input').first().fill('בדיקה');await soap.locator('.ln input').first().blur();
  await p.locator('#admSecs details').nth(9).locator('.tog').click();
  const st=await p.evaluate(()=>JSON.parse(localStorage.getItem('bubbleAdmin')));
  ok(st.cfg.t.soap===12&&st.cfg.off.bonus===true&&Object.values(st.notes)[0]==='בדיקה'&&/^audio\/f\/\w+$/.test(Object.keys(st.notes)[0]),'timer, switch and note are saved (note kept per recording file)');
  ok(await p.textContent('#admNoteN')==='1','the note shows in "my notes"');
  await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bubbleKingdom')||'{}');s.gems=7;localStorage.setItem('bubbleKingdom',JSON.stringify(s))});
  await p.reload();await p.waitForTimeout(500);await p.click('#adminBtn');
  ok(await p.locator('#admSecs details').nth(9).locator('.tog').textContent()==='כבוי','still off after reloading');
  const s2=p.locator('#admSecs details').nth(7);await s2.locator('summary .nm').click();await s2.locator('.mini.go').click();
  const seen=new Set();
  for(let i=0;i<1200&&!(await p.isVisible('#end'));i++){await p.waitForTimeout(120);seen.add(await p.textContent('#mission'));
    const b=p.locator('#choices .btn:visible');if(await b.count()&&Math.random()<.5)await b.first().click().catch(()=>{})}
  ok(await p.isVisible('#end')&&seen.has('🧼 מבצע הצלה')&&!seen.has('☁️ ענני הקצף')&&![...seen].some(x=>x.startsWith('⭐')),'a run from "soap" skips what came before and the switched-off bonus: '+[...seen].join(' / '));
  await p.click('#againBtn');await p.waitForTimeout(300);
  ok(await p.isVisible('#admin')&&await p.evaluate(()=>JSON.parse(localStorage.getItem('bubbleKingdom')).gems)===7,'back on the admin screen, gems untouched');
  await done(t)})();
