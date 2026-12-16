/* Inside a Claude artifact: the platform listens (dictation). A fake platform lets the test play the microphone:
   the fairy's own voice coming back, the child's answer, and the microphone falling asleep. */
const {open,ok,until,done}=require('./lib');
const fakeClaude=()=>{
  localStorage.setItem('bubbleAdmin',JSON.stringify({cfg:{off:{},t:{yes:900,choice:900,done:900}},notes:{}})); /* long waits: nothing moves on by itself */
  const h={partial:[],final:[],state:[]},d={state:'idle',starts:0,
    start(){d.starts++;d.set('listening');return Promise.resolve()},stop(){d.set('idle','stopped');return Promise.resolve()},active:()=>d.state!=='idle',
    onPartial(f){h.partial.push(f)},onFinal(f){h.final.push(f)},onState(f){h.state.push(f)},
    set(state,reason){d.state=state;h.state.forEach(f=>f({state,reason}))},
    partial(text){h.partial.forEach(f=>f({text}))},final(text){h.partial.forEach(f=>f({text:''}));h.final.forEach(f=>f({text}))}};
  window.__d=d;
  window.claude={use:n=>new Promise(r=>setTimeout(()=>r(n==='dictation'?d:n==='permissions'?{request:async()=>({})}:null),6000))}}; /* answers after 0.3 s of test time */
(async()=>{const t=await open({init:fakeClaude}),p=t.page;
  const bub=()=>p.textContent('#bubble'),btns=()=>p.locator('#choices .btn').allTextContents(),D=(f,...a)=>p.evaluate(([f,a])=>window.__d[f](...a),[f,a]);
  const listening=()=>until(p,async()=>(await p.textContent('#mic')).includes('מקשיבה'),'listening');
  const log=()=>p.evaluate(()=>(JSON.parse(localStorage.getItem('bubbleLog')||'[]')[0]||{items:[]}).items);
  // Start waits for the platform
  const fresh=await open({speed:2,init:()=>{window.claude={use:()=>new Promise(r=>setTimeout(()=>r(null),3000))}}});
  ok(!(await fresh.page.isEnabled('#startBtn')),'Start is held back while the page is still finding out how it listens');
  await fresh.page.waitForTimeout(1400);
  ok(await fresh.page.isEnabled('#startBtn'),'and is released once that is known');
  ok(await fresh.page.isVisible('#warn')===false,'no warning while the browser can still listen');
  await fresh.close();
  ok(await p.isEnabled('#startBtn')&&(await p.textContent('#status')).includes('מקשיבה לדיבור'),'dictation found: '+await p.textContent('#status'));
  await p.click('#startBtn');
  ok(await p.evaluate(()=>window.__d.starts)===1,'dictation is opened by the Start tap');
  // 1. the fairy's own "קדימה נוני" comes back through the microphone right after she says it
  await until(p,async()=>(await bub()).includes('קדימה נוני'),'the "ready?" line');
  await D('partial','את מוכנה תגידי');            // her voice, while she is still talking
  await listening();
  await D('partial','את מוכנה תגידי קדימה נוני');await D('final','את מוכנה תגידי קדימה נוני');
  await p.waitForTimeout(500);
  ok((await bub()).includes('קדימה נוני')&&(await btns()).length===1,'her own "קדימה נוני" is not taken as the answer');
  await p.waitForTimeout(1300);                    // the echo window has passed
  await D('partial','קדימה');await D('final','קדימה נוני');
  ok(await until(p,async()=>(await bub()).includes('שמעתי אותך'),'go'),'the child\'s "קדימה נוני" a moment later is');
  // 2. an echo and an answer in one phrase: only what follows her words counts
  const three=await until(p,async()=>{const x=await btns();return x.length===3?x:null},'three creatures');
  await listening();const pickName=three[2].replace(/^\P{L}+/u,''),word=pickName.split(' ').pop();
  await D('partial','את מי נציל היום');await D('final','את מי נציל היום '+three[0].replace(/^\P{L}+/u,'')+' '+three[1].replace(/^\P{L}+/u,'')+' '+pickName+' את '+word);
  ok(await until(p,async()=>(await bub()).includes('נציל את '+pickName),'third creature'),'after the echo of the three names, "את '+word+'" picks '+pickName);
  // 3. "wait" in the middle of a washing step, and her own "קדימה נוני" right after
  await until(p,async()=>!(await p.isHidden('#timer'))&&(await p.textContent('#mic')).includes('מקשיבה'),'a washing step');
  await p.waitForTimeout(1200);await D('partial','רגע');await D('final','רגע');
  await until(p,async()=>(await bub()).includes('אני מחכה'),'the waiting line');await listening();
  await D('final','בסדר אני מחכה לך תגידי קדימה נוני כשאת מוכנה');
  await p.waitForTimeout(500);
  ok((await bub()).includes('אני מחכה'),'after "רגע" her own "קדימה נוני, כשאת מוכנה" does not end the wait');
  // 4. the microphone falls asleep: a banner, and one tap wakes it
  await D('set','idle','hidden');
  ok(await until(p,()=>p.isVisible('#wake'),'the wake banner'),'screen off → "the microphone fell asleep" banner');
  await p.click('#stage');
  ok(await p.evaluate(()=>window.__d.starts)===2&&await until(p,()=>p.isHidden('#wake'),'banner gone'),'one tap opens the microphone again');
  await p.waitForTimeout(1300);await D('partial','קדימה נוני');await D('final','קדימה נוני');
  ok(await until(p,async()=>!(await p.textContent('#timer')).includes('⏸')&&!(await bub()).includes('אני מחכה'),'the washing step going on'),'and the game hears again: the washing step goes on');
  const items=await log(),tech=items.filter(x=>x.t).map(x=>x.r);
  ok(tech.some(x=>x.includes('סונן הד'))&&tech.some(x=>x.includes('ההאזנה נסגרה'))&&tech.some(x=>x.includes('האזנה של Claude')),'the log explains it: '+tech.length+' technical notes');
  await p.click('#exitBtn');
  ok(await p.evaluate(()=>window.__d.state)==='idle','leaving the game closes the microphone');
  await done(t)})();
