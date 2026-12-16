/* The adventure registry, plus everything the fairy says in every adventure.
   An adventure file (see bubbles.js) calls STORY.add({...}). Whatever it leaves out is taken from here.

   Text markers:  [f|m]  the player's gender        <f|m>  the gender of the list item (f:1)
                  {name} the player's name          {=name} {=label} ... a field of the list item (templates only)
   A line is  id:[delivery tag for the recording, text].  Its recording is  <audio folder>/<id>.mp3. */
(function(root){
const defs={},built={},order=[];
const fill=(s,o)=>s.replace(/\{=(\w+)\}/g,(m,k)=>o[k]==null?m:o[k]).replace(/<([^|>]*)\|([^>]*)>/g,(m,f,b)=>o.f?f:b);
/* list name -> [template key, line id] for every line that is generated once per list item */
const GEN={KINGDOMS:[['k',o=>'k_'+o.id]],VILLAINS:[['v',o=>'v_'+o.i]],
  CREATURES:[['cn',o=>'cn_'+o.i],['chosen',o=>'chosen_'+o.i],['soap',o=>'soap_'+o.i],['free',o=>'free_'+o.i]],
  SPELLS:[['sp',o=>'sp_'+o.i]],COLORS:[['col',o=>'col_'+o.i],['colok',o=>'colok_'+o.i]],POTION:[['pot',o=>'pot_'+o.i]],
  RIDDLES:[['rq',o=>'rq_'+o.i],['ra',o=>'ra_'+o.i]],TREASURES:[['tr',o=>'tr_'+o.i]],BONUS:[['bonus',o=>'bonus_'+o.i]]};
function build(p){
  const c=defs.common,L={},T={...c.templates,...p.templates},out={id:p.id,title:p.title,emoji:p.emoji||'✨',v:p.v||1,PARTS:p.PARTS||c.PARTS,
    missions:{...c.missions,...p.missions},labels:{...c.labels,...p.labels},end:{...c.end,...p.end},L};
  for(const id in c.lines)L[id]=[c.lines[id][0],c.lines[id][1],c.audio];
  if(p!==c)for(const id in p.lines)L[id]=[p.lines[id][0],p.lines[id][1],p.audio];
  for(const key in GEN){const owner=p[key]?p:c;out[key]=owner[key]||[];
    out[key].forEach((it,i)=>{const o=typeof it==='string'?{text:it,i}:Object.assign(it,{i});
      for(const[t,id]of GEN[key])if(T[t])L[id(o)]=[T[t][0],fill(T[t][1],o),owner.audio]})}
  return out}
root.STORY={
  add(def){defs[def.id]=def;if(def.id!=='common')order.push(def.id)},
  get(id){if(!defs[id]||id==='common')return null;return built[id]||(built[id]=build(defs[id]))},
  list(){return order.map(id=>({id,title:defs[id].title,emoji:defs[id].emoji||'✨'}))}};

root.STORY.add({
 id:'common',audio:'audio/f/',
 /* the title over the screen in each part, and the label on the timer */
 missions:{prep:'🧺 מתכוננים',wet:'🚿 נרטבים',hair:'🧴 חופפים שיער',soap:'🧼 מסתבנים',rinse:'🚿 שוטפים',teeth:'🦷 פניני החיוך'},
 labels:{prep1:'בגדים לסל הכביסה',prep2:'מכוונים את המים',wet:'נרטבים',hair:'מקרצפים שיער',hair2:'שוטפים שיער',rinse:'שוטפים את הסבון',
  teeth0:'מכינים מברשת ומשחה',teeth:['שיניים למעלה','שיניים למטה','מבפנים ולשון']},
 end:{title:'כל הכבוד, {name}!',text:'סיימת את ההרפתקה, ויש לך כבר {gems} אבני חן.'},
 PARTS:['ידיים וכתפיים','בטן וגב','רגליים'],
 COLORS:[
  {label:'ורוד',c:'#ff8fc7',keys:['ורוד']},
  {label:'סגול',c:'#b48cff',keys:['סגול']},
  {label:'תכלת',c:'#7fd8ff',keys:['תכלת','כחול']},
  {label:'זהב',c:'#ffd76a',keys:['זהב','צהוב']},
  {label:'ירוק',c:'#8ff0b0',keys:['ירוק']}],
 RIDDLES:[
  {q:'כמה רגליים יש לחתול?',a:'ארבע',keys:['ארבע','4']},
  {q:'איזה צבע יש לשמיים ביום יפה?',a:'כחול',keys:['כחול','תכלת']},
  {q:'מה הפרה נותנת לנו לשתות?',a:'חלב',keys:['חלב']},
  {q:'כמה עיניים יש לך?',a:'שתיים',keys:['שתיים','שתי','שניים','2']},
  {q:'איזו חיה אומרת הב הב?',a:'כלב',keys:['כלב']},
  {q:'מה זורח בשמיים בבוקר?',a:'השמש',keys:['שמש']},
  {q:'כמה אצבעות יש ביד אחת?',a:'חמש',keys:['חמש','5']},
  {q:'איזו חיה אומרת מיאו?',a:'חתול',keys:['חתול']},
  {q:'מה יורד מהעננים בחורף?',a:'גשם',keys:['גשם','שלג']},
  {q:'איזה פרי צהוב וארוך הקופים אוהבים?',a:'בננה',keys:['בננ']},
  {q:'איזו חיה גדולה יש לה חדק ארוך?',a:'פיל',keys:['פיל']},
  {q:'מה מאיר בשמיים בלילה, עגול ולבן?',a:'הירח',keys:['ירח']}],
 BONUS:[
  {t:'גמדי האוזניים',s:20,line:'משימת בונוס! מאחורי האוזניים מסתתרים שני גמדי אבק קטנים. [שטפי|שטוף] טוב טוב מאחורי האוזניים!'},
  {t:'אבני החן',s:24,line:'משימת בונוס! בין האצבעות של הרגליים מסתתרות אבני חן. [קרצפי|קרצף] בין האצבעות כדי למצוא אותן!'},
  {t:'נצנוץ הפנים',s:20,line:'משימת בונוס! [שטפי|שטוף] בעדינות את הפנים במים, ו[תקבלי|תקבל] נצנוץ של פיות!'},
  {t:'מגן הברכיים',s:24,line:'משימת בונוס! הברכיים והמרפקים הם המגינים של הגיבורים. [קרצפי|קרצף] אותם עד שיבריקו!'},
  {t:'שרשרת הקסם',s:20,line:'משימת בונוס! [סבני|סבן] את הצוואר ואת בתי השחי, ושרשרת קסם תופיע!'}],
 templates:{
  col:['warmly','{=label}.'],
  colok:['excited','ענן קצף בצבע {=label}! איזו בחירה יפה.'],
  rq:['playfully','{=q}'],
  ra:['warmly','התשובה היא {=a}.'],
  bonus:['excited','{=line}']},
 lines:{
  go_heard:['excited','שמעתי אותך! יוצאים לדרך!'],
  go:['excited','יופי! יוצאים לדרך!'],
  ipick:['playfully','אני אבחר בשבילנו!'],
  prep1:['warmly','לפני שנכנסים לממלכה, [כל גיבורה מורידה|כל גיבור מוריד] את הבגדים [ושמה|ושם] אותם בסל הכביסה. [תגידי|תגיד] סיימתי כשהבגדים בסל!'],
  prep1ok:['happily','מעולה! סל הכביסה אומר תודה.'],
  prep2:['warmly','עכשיו נכין את מי הקסם. [פתחי|פתח] את המים, [ובדקי|ובדוק] עם היד שהם נעימים, לא חמים מדי ולא קרים מדי. אפשר לבקש עזרה מאבא או מאמא. [תגידי|תגיד] [מוכנה|מוכן] כשהמים בדיוק כמו [שאת אוהבת|שאתה אוהב]!'],
  prep2ok:['excited','מושלם! המים בדיוק נכונים.'],
  p0:['warmly','קודם הידיים והכתפיים! [סבני|סבן] אותן טוב טוב.'],
  p1:['warmly','עכשיו הבטן והגב! סיבובים גדולים של סבון.'],
  p2:['warmly','ועכשיו הרגליים, עד כפות הרגליים!'],
  ok0:['excited','יופי! הידיים כבר נקיות!'],
  ok1:['excited','מדהים! כמעט כל הלכלוך ירד!'],
  ok2:['excited','וואו! איזה קרצוף של [אלופה|אלוף]!'],
  riddle:['playfully','ועכשיו, חידה!'],
  right:['excited','נכון מאוד!'],
  hard:['warmly','זאת הייתה חידה קשה!'],
  bonus_ok:['excited','כל הכבוד! אבן חן של בונוס!'],
  done_q:['curious','סיימנו? [תגידי|תגיד] סיימתי, או עוד קצת, אם צריך עוד זמן.'],
  more:['warmly','בטח! יש לנו זמן. ממשיכים עוד קצת.'],
  wait:['warmly','בסדר, אני מחכה לך. [תגידי|תגיד] קדימה נוני, [כשאת מוכנה|כשאתה מוכן]!'],
  again:['playfully','לא שמעתי טוב. [תגידי|תגיד] לי שוב, בקול רם!'],
  conf_q:['curious','שמעתי:'],
  conf_end:['curious','נכון?'],
  num_0:['warmly','אחת:'],
  num_1:['warmly','שתיים:'],
  num_2:['warmly','שלוש:'],
  towel:['warmly','עכשיו [סגרי|סגור] את המים ו[התעטפי|התעטף] במגבת. זאת גלימת הקסם שלך!'],
  teeth1:['excited','ונשארה עוד משימה אחת: להבריק את פניני החיוך! [שימי|שים] קצת משחה על המברשת, [ותגידי|ותגיד] [מוכנה|מוכן]!'],
  teeth2:['playfully','מתחילים! [צחצחי|צחצח] את השיניים למעלה, בעיגולים קטנים.'],
  teeth3:['playfully','עכשיו השיניים למטה. גמדי הסוכר בורחים!'],
  teeth4:['warmly','ועכשיו מבפנים, וגם את הלשון. עוד קצת!'],
  teeth5:['excited','מעולה! [שטפי|שטוף] את הפה, [וחייכי|וחייך] חיוך גדול. איזה חיוך נוצץ!'],
  bye:['warmly','להתראות בהרפתקה הבאה, [גיבורה|גיבור]!']}
});
})(typeof window!=='undefined'?window:globalThis);
