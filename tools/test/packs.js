/* A second adventure: the home screen offers a choice, the game runs with the new story, and the admin screen lists its lines.
   The test adventure has no recordings and leaves lines out on purpose: the game must still reach the end. */
const {open,ok,until,done}=require('./lib');
const addPack=()=>addEventListener('DOMContentLoaded',()=>STORY.add({id:'test',title:'יער הבדיקות',emoji:'🧪',audio:'audio/test/',
  missions:{wet:'🚿 מפל הבדיקות'},end:{text:'בדיקה: {creature} · {treasure} · {gems}'},
  KINGDOMS:[{id:'t1',deco:'forest',name:'יער הבדיקות',sky:['#102030','#204060','#4080a0'],hill:['#205040','#103020'],glow:'#ccffee'}],
  VILLAINS:[{name:'המכשף בודק',did:'שפך',gunk:'דיו'}],
  CREATURES:[{e:'🐸',name:'הצפרדע קוקו',keys:['צפרדע','קוקו']},{e:'🦊',name:'השועלה פופה',f:1,keys:['שועל','פופה']},{e:'🐢',name:'הצב טוטו',keys:['צב','טוטו']}],
  SPELLS:[],POTION:[{e:'🧪',label:'שיקוי ירוק',keys:['ירוק']},{e:'🧪',label:'שיקוי סגול',keys:['סגול']},{e:'🧪',label:'שיקוי כתום',keys:['כתום']}],
  TREASURES:[{e:'🏅',name:'מדליית הבדיקה'}],
  templates:{k:['','היום אנחנו ביער הבדיקות.'],cn:['','{=name}.'],chosen:['','נציל את {=name}. <היא|הוא> מחכה.'],free:['','{=name} <חופשייה|חופשי>!'],pot:['','{=label}.'],tr:['','{=name}!']},
  lines:{hello:['','שלום מהרפתקת הבדיקה.'],ready:['','מוכנים לבדיקה?'],who:['','את מי נציל?'],pot1:['','בוחרים שיקוי.']}}));
(async()=>{const t=await open({speed:40,clock:true,init:addPack}),p=t.page;
  await p.click('#gGirl'); /* the test adventure arrives after the first drawing of the home screen: draw it again */
  ok(await p.isVisible('#packBox')&&await p.locator('#packs .seg').count()===3,'two adventures → a chooser with "surprise" and both names');
  await p.locator('#packs .seg',{hasText:'יער הבדיקות'}).click();
  await p.click('#startBtn');
  ok(await until(p,async()=>(await p.textContent('#bubble')).includes('שלום מהרפתקת הבדיקה'),'the new story'),'the chosen adventure tells its own story');
  const seen=new Set();
  for(let i=0;i<1500&&!(await p.isVisible('#end'));i++){await p.waitForTimeout(100);seen.add(await p.textContent('#mission'));
    const b=p.locator('#choices .btn:visible');if(await b.count()&&Math.random()<.6)await b.first().click().catch(()=>{})}
  ok(await p.isVisible('#end')&&/^בדיקה: (הצפרדע קוקו|השועלה פופה|הצב טוטו) · מדליית הבדיקה · \d+$/.test(await p.textContent('#endText')),'it reaches its own ending: '+await p.textContent('#endText'));
  ok(seen.has('🚿 מפל הבדיקות')&&seen.has('🧼 מסתבנים'),'its own titles where it has them, the shared ones elsewhere');
  await p.click('#againBtn');await p.click('#adminBtn');await p.waitForTimeout(200);
  ok(await p.locator('#admPacks .seg').count()===2,'the admin screen lets you switch between adventures');
  const n1=await p.locator('.ln').count();await p.locator('#admPacks .seg',{hasText:'ממלכת הבועות'}).click();await p.waitForTimeout(200);const n2=await p.locator('.ln').count();
  ok(n2===164&&n1>60&&n1<n2,'lines listed: '+n1+' in the test adventure, '+n2+' in the Bubble Kingdom');
  await done(t)})();
