/* Spoken answers through the browser's speech recognition (a fake one that "hears" whatever the test says). */
const {open,ok,until,done}=require('./lib');
const fakeSR=()=>{window.__next=null;
  window.SpeechRecognition=class{start(){const me=this;me._i=setInterval(()=>{if(window.__next==null||!me.onresult)return;const t=window.__next;window.__next=null;
    me.onresult({results:[Object.assign([{transcript:t}],{isFinal:true})]})},60)}abort(){clearInterval(this._i)}}};
(async()=>{const t=await open({init:fakeSR}),p=t.page;
  const bub=()=>p.textContent('#bubble'),btns=()=>p.locator('#choices .btn').allTextContents(),say=x=>p.evaluate(x=>{window.__next=x},x);
  // a yes question: "not yet" wins over "ready", then the long yes phrase
  await p.click('#startBtn');
  await until(p,async()=>(await bub()).includes('קדימה נוני')&&(await btns()).length===1,'the "ready?" question');
  await say('עוד לא מוכנה');
  ok(await until(p,async()=>(await bub()).includes('אני מחכה'),'the waiting line'),'"עוד לא מוכנה" → the fairy waits');
  await until(p,async()=>(await btns()).length===1&&(await p.textContent('#mic')).includes('מקשיבה'),'listening again');
  await say('קדימה נוני');
  ok(await until(p,async()=>(await bub()).includes('שמעתי אותך'),'go'),'"קדימה נוני" → the adventure starts');
  // the creature choice: no numbers on the buttons, a number still works
  const three=await until(p,async()=>{const x=await btns();return x.length===3?x:null},'three creatures');
  ok(three&&!three.some(x=>/^\d/.test(x)),'creature buttons carry no numbers');
  await say('שתיים');const name2=three[1].replace(/^\P{L}+/u,'');
  ok(await until(p,async()=>(await bub()).includes('נציל את '+name2),'second creature'),'"שתיים" → the second creature ('+name2+')');
  await p.click('#exitBtn');await p.waitForTimeout(200);
  // a near-miss is checked with "I heard …, right?"; "no" asks again, "yes" accepts
  const fuzz=w=>w.slice(0,-1)+(w.endsWith('ק')?'ב':'ק');
  for(const answer of ['לא','כן']){
    if(await p.isVisible('#adminBtn'))await p.click('#adminBtn');await p.waitForTimeout(200);
    const hair=p.locator('#admSecs details').nth(6);if((await hair.getAttribute('open'))===null)await hair.locator('summary .nm').click();
    await hair.locator('.mini.go').click();
    const cols=await until(p,async()=>{const x=await btns();return x.length===3?x:null},'three colours');
    if(answer==='לא')ok(cols.every((x,i)=>x.startsWith((i+1)+'.')),'colour buttons are numbered');
    const labels=cols.map(x=>x.replace(/^\d\./,'')),k=labels.findIndex(l=>l.length>=4);
    await say(fuzz(labels[k]));
    ok(await until(p,async()=>{const x=await bub();return x.includes('שמעתי')&&x.includes(labels[k])&&x.includes('נכון')},'the check question'),'near-miss "'+fuzz(labels[k])+'" → "שמעתי: '+labels[k]+'. נכון?"');
    await until(p,async()=>(await btns()).length===2,'yes / no');
    await say(answer==='לא'?'לא נכון':'כן');
    if(answer==='לא'){
      ok(await until(p,async()=>(await bub()).includes('לא שמעתי טוב'),'asking again'),'"לא נכון" → asks again');
      await until(p,async()=>(await btns()).length===3,'three colours again');
      const other=labels[(k+1)%3];await say('אני רוצה '+other);
      ok(await until(p,async()=>(await bub()).includes('ענן קצף בצבע '+other),'the colour'),'an exact word → '+other);
    }else ok(await until(p,async()=>(await bub()).includes('ענן קצף בצבע '+labels[k]),'the colour'),'"כן" → accepts '+labels[k]);
    await p.click('#exitBtn');await p.waitForTimeout(200);
  }
  await p.waitForTimeout(200);
  ok(await p.locator('#admLog details').count()>=3&&await p.locator('#admLog .lg').count()>=8,'the hearing log shows the sessions in the admin screen');
  // the microphone check on the home screen
  await p.click('#admBack');await p.click('#micBtn');
  await until(p,async()=>(await p.textContent('#micOut')).includes('אני מקשיבה'),'mic check listening');
  await say('בדיקה אחת שתיים');
  await until(p,async()=>(await p.textContent('#micOut')).includes('בדיקה אחת שתיים'),'heard text');await p.click('#micBtn');
  ok((await p.textContent('#micOut')).includes('✓ המיקרופון עובד'),'the microphone check reports what it heard');
  await done(t)})();
