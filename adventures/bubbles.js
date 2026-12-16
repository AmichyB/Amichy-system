/* Adventure: the Bubble Kingdom. Rescue a magical creature from a villain's gunk.
   To make a new adventure, copy this file, change id / title / audio folder, rewrite the texts, and record the lines (see CLAUDE.md). */
STORY.add({
 id:'bubbles',title:'ממלכת הבועות',emoji:'🫧',
 audio:'audio/f/',   /* folder with one <line id>.mp3 per line (girl's voice) */
 v:1,                /* raise by one whenever a recording in the folder is replaced */
 missions:{wet:'🚿 שער המים',hair:'☁️ ענני הקצף',soap:'🧼 מבצע הצלה',rinse:'🌈 שיקוי הקשת'},
 end:{text:'[הצלת|הצלת] את {creature}, [קיבלת|קיבלת] {treasure}, ויש לך כבר {gems} אבני חן.'},
 /* the place of today's adventure: colours of the sky and hills; deco: clouds | forest | ice | stars | sunset */
 KINGDOMS:[
  {id:'clouds',name:'ממלכת העננים הוורודים',sky:['#24165a','#7a3d9a','#f08fb8'],hill:['#6a3f9c','#3b2470'],glow:'#ffd1ec'},
  {id:'forest',name:'יער הפטריות הזוהרות',sky:['#071a2f','#0f4a55','#2fa38a'],hill:['#14615a','#0a3338'],glow:'#9dffd9'},
  {id:'ice',name:'ארמון הקרח הנוצץ',sky:['#0b1440','#27509b','#9fd8ff'],hill:['#6c9bd8','#2b4f95'],glow:'#d9f3ff'},
  {id:'stars',name:'עמק הכוכבים הנופלים',sky:['#0a0828','#2b1a6b','#6a4fc4'],hill:['#34287c','#181147'],glow:'#fff2a8'},
  {id:'sunset',name:'אי הקשתות',sky:['#3a1c6e','#d0527a','#ffb37a'],hill:['#8a3f85','#48245f'],glow:'#ffe3b0'}],
 VILLAINS:[
  {name:'המכשפה בוצית',did:'שפכה',gunk:'בוץ דביק'},
  {name:'הקוסם אבקוש',did:'פיזר',gunk:'אבק אפור'},
  {name:'הטרול נזלוש',did:'התיז',gunk:'ריר ירוק ודביק'},
  {name:'הגמד פיחון',did:'פיזר',gunk:'פיח שחור'}],
 /* who gets rescued; f:1 for a female character; keys are the words that count as choosing it (at least three items) */
 CREATURES:[
  {e:'🦄',name:'חד הקרן נצנץ',keys:['קרן','נצנץ','סוס']},
  {e:'🐉',name:'הדרקון הקטן ניצוץ',keys:['דרקון','ניצוץ']},
  {e:'🦉',name:'הינשופה לילי',f:1,keys:['ינשופ','ינשוף','לילי']},
  {e:'🦊',name:'השועלה זהבית',f:1,keys:['שועל','זהבית']},
  {e:'🐢',name:'הצב החכם שלומי',keys:['צב','שלומי']},
  {e:'🦋',name:'הפרפרית טיפי',f:1,keys:['פרפר','טיפי']},
  {e:'🐰',name:'ארנב הירח פומפון',keys:['ארנב','פומפון','שפן']},
  {e:'🐬',name:'הדולפינה גלית',f:1,keys:['דולפין','גלית']},
  {e:'🐱',name:'החתלתולה מיצי',f:1,keys:['חתול','חתלתול','מיצי']},
  {e:'🦁',name:'גור האריות רעמי',keys:['אריה','אריות','רעמי','גור']}],
 SPELLS:['אברא קדברא בועות','הוקוס פוקוס קצף וקסם','בועה בועה בום','סים סלה בים בועות','פים פם פום קצפת'],
 POTION:[
  {e:'⭐',label:'אבקת כוכבים',keys:['כוכב','אבק']},
  {e:'🌈',label:'טיפת קשת בענן',keys:['קשת','טיפ']},
  {e:'🪶',label:'נוצת עוף החול',keys:['נוצ','עוף']},
  {e:'🧚',label:'צחוק של פיה',keys:['צחוק','פיה']},
  {e:'❄️',label:'פתית שלג קסום',keys:['שלג','פתית']},
  {e:'💧',label:'טל של בוקר',keys:['טל','בוקר']}],
 TREASURES:[
  {e:'👑',name:'כתר נוצץ'},
  {e:'🪄',name:'שרביט קסמים'},
  {e:'🔮',name:'כדור בדולח סגול'},
  {e:'🗝️',name:'מפתח זהב'},
  {e:'🌟',name:'כוכב מנצנץ'},
  {e:'🐚',name:'צדף קסום'},
  {e:'💍',name:'טבעת קסם'},
  {e:'🎀',name:'סרט של פיות'}],
 /* one line is recorded per list item from each template */
 templates:{
  k:['excited','היום אנחנו [טסות|טסים] אל {=name}!'],
  v:['worried','אוי לא! {=name} {=did} {=gunk} על כל הממלכה, והכול נהיה אפור ועצוב.'],
  cn:['warmly','{=name}.'],
  chosen:['excited','נהדר! נציל את {=name}. <היא מחכה|הוא מחכה> לנו!'],
  soap:['excited','עכשיו מצילים את {=name}! <היא מכוסה|הוא מכוסה> לכלוך קסום מכף רגל ועד ראש.'],
  free:['excited','הצלחת! {=name} <חופשייה|חופשי>, וכל הממלכה חוגגת!'],
  sp:['dramatically','{=text}!'],
  pot:['warmly','{=label}.'],
  tr:['excited','{=name}!']},
 lines:{
  hello:['excited','שלום [גיבורה|גיבור]! אני נוני, פיית הבועות.'],
  ready:['warmly','רק [גיבורה אמיצה|גיבור אמיץ] עם מים, סבון וקסם [יכולה|יכול] להציל את הממלכה. [את מוכנה|אתה מוכן]? [תגידי|תגיד]: קדימה נוני!'],
  who:['curious','שלושה יצורים קסומים נלכדו בממלכה. את מי נציל היום?'],
  m1a:['excited','משימה ראשונה: שער המים! כדי לפתוח את שער הממלכה צריך מי קסם.'],
  m1b:['warmly','[תיכנסי|תיכנס] מתחת למים, ו[תירטבי|תירטב] מהראש ועד כפות הרגליים!'],
  spell:['excited','עכשיו מילת הקסם! [תגידי|תגיד] אחריי:'],
  gate_heard:['excited','וואו, איזה קסם חזק! השער נפתח, וקיבלת אבן חן!'],
  gate:['excited','אמרנו ביחד בלב, וזה עבד! השער נפתח, וקיבלת אבן חן!'],
  h1:['excited','המשימה הבאה: ענני הקצף! רק ענני קצף משמפו יכולים לנקות את השמיים של הממלכה.'],
  hcol:['curious','איזה צבע יהיה ענן הקצף שלנו?'],
  h2:['warmly','[שימי|שים] שמפו על הראש, ו[תקרצפי|תקרצף] את השיער עם כל האצבעות. הרבה הרבה קצף!'],
  hmid:['excited','עוד קצף! הממלכה מתחילה לזהור!'],
  h3:['warmly','עכשיו שוטפים את השמפו. [תעצמי|תעצום] עיניים, [תרימי|תרים] את הראש, ו[תשטפי|תשטוף] את כל הקצף.'],
  h4:['excited','הידד! השמיים של הממלכה נקיים וזוהרים. עוד אבן חן בשבילך!'],
  soap2_f:['warmly','ככל ש[תסתבני|תסתבן] טוב יותר, ככה גם היא תתנקה. [קחי|קח] סבון!'],
  soap2_m:['warmly','ככל ש[תסתבני|תסתבן] טוב יותר, ככה גם הוא יתנקה. [קחי|קח] סבון!'],
  clean_f:['excited','היא נקייה ומבריקה! קיבלת אבן חן!'],
  clean_m:['excited','הוא נקי ומבריק! קיבלת אבן חן!'],
  pot1:['excited','משימה אחרונה: שיקוי הקשת! כדי לשבור את הקסם צריך שיקוי מיוחד.'],
  potq:['curious','מה נוסיף לשיקוי?'],
  potok:['warmly','מצוין! עכשיו [תשטפי|תשטוף] את כל הסבון מהגוף, והשיקוי יהיה מוכן.'],
  potmid:['excited','הקשת מתחילה להופיע! עוד קצת מים!'],
  gift_f:['warmly','היא נותנת לך מתנה:'],
  gift_m:['warmly','הוא נותן לך מתנה:']}
});
