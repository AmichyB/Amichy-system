/* The game engine: screens, voice, listening, the shower flow, the admin screen and the painted scene.
   The story itself (texts, creatures, kingdoms) lives in adventures/*.js. */
(()=>{
'use strict';
document.documentElement.lang='he';document.documentElement.dir='rtl';
const $=id=>document.getElementById(id);
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const pick=(a,n)=>[...a].sort(()=>Math.random()-.5).slice(0,n);
const ABORT=Symbol('abort');

/* the adventure being played: its lists, and L = every line the fairy can say, id -> [delivery, text, audio folder, version] */
const STORY=window.STORY;let A=null,L={};
function usePack(id){A=STORY.get(id)||STORY.get(STORY.list()[0].id);L=A.L;return A}
usePack();

/* ---------- state ---------- */
const S={token:0,girl:true,hair:true,teeth:true,name:'',gems:0,book:[],lastK:'',pack:'any',lastPack:'',K:A.KINGDOMS[0],C:null,
  gloom:.15,gloomTo:.15,rainbow:0,rainbowTo:0,foam:.12,bubbleColor:'#ffffff',scrub:null,ready:false,ctts:null,heVoice:null,caps:[],load:''};
const store={load(){try{Object.assign(S,JSON.parse(localStorage.getItem('bubbleKingdom')||'{}'))}catch(e){}},
  save(){try{localStorage.setItem('bubbleKingdom',JSON.stringify({girl:S.girl,hair:S.hair,teeth:S.teeth,name:S.name,gems:S.gems,book:S.book,lastK:S.lastK,pack:S.pack,lastPack:S.lastPack}))}catch(e){}}};
store.load();
/* the two ears (see "voice in"): D = Claude's dictation, sr = the browser's speech recognition; want = a game is running */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const ear={D:null,live:false,busy:false,want:false,sr:!!SR,why:'',lag:[],echo:0};
const canListen=()=>ear.live||ear.sr;
/* ---------- admin config: which sections run and for how long ---------- */
const SECS=[['intro','🏰 פתיחה וסיפור ההרפתקה'],['creature','🦄 בחירת היצור'],['prep1','🧺 בגדים לסל הכביסה'],['prep2','🌡️ מכוונים את המים'],
  ['wet','🚿 נרטבים'],['spell','🪄 מילת הקסם'],['hair','☁️ חפיפת שיער'],['soap','🧼 מסתבנים ומצילים את היצור'],['riddle','💡 חידה'],
  ['bonus','⭐ משימת בונוס'],['rinse','🌈 בחירת שיקוי ושטיפה'],['towel','🧖 מגבת'],['teeth','🦷 צחצוח שיניים']];
const SEC_T={prep1:[['prep1','משך']],prep2:[['prep2','משך']],wet:[['wet','משך']],hair:[['hair','קרצוף עם שמפו'],['hair2','שטיפת השמפו']],
  soap:[['soap','כל אחד משלושת חלקי הגוף']],bonus:[['bonus','משך']],rinse:[['rinse','שטיפת הסבון']],teeth:[['teeth0','הכנת מברשת ומשחה'],['teeth','כל אחד משלושת החלקים']]};
const GEN_T=[['yes','המתנה לתשובת "כן"'],['choice','המתנה לבחירה בין אפשרויות'],['done','המתנה אחרי "סיימנו?"'],['more','תוספת זמן כשמבקשים "עוד"']];
const SEC_LINES={intro:/^(hello|k_.*|v_\d+|ready|go_heard|go)$/,creature:/^(who|cn_\d+|ipick|chosen_\d+)$/,prep1:/^prep1/,prep2:/^prep2/,wet:/^m1[ab]$/,
  spell:/^(spell|sp_\d+|gate.*)$/,hair:/^(h\d|hcol|hmid|col_\d+|colok_\d+)$/,soap:/^(soap.*|p\d|ok\d|clean_.)$/,riddle:/^(riddle|rq_\d+|ra_\d+|right|hard)$/,
  bonus:/^bonus/,rinse:/^(pot.*|free_\d+|gift_.|tr_\d+)$/,towel:/^towel$/,teeth:/^teeth\d$/};
const DEF_T={prep1:60,prep2:75,wet:25,hair:50,hair2:35,soap:30,bonus:22,rinse:45,teeth0:45,teeth:40,yes:15,choice:18,done:15,more:20};
const CFG={off:{},t:{...DEF_T}};let NOTES={};
function applyCfg(c){CFG.off={};if(c&&c.off)for(const s of SECS)if(c.off[s[0]])CFG.off[s[0]]=true;
  CFG.t={...DEF_T};if(c&&c.t)for(const k in DEF_T){const v=Math.round(+c.t[k]);if(v>=3&&v<=900)CFG.t[k]=v}}
function applyNotes(n){NOTES={};if(n)for(const k in n)if(typeof n[k]==='string'&&n[k].trim())NOTES[k]=n[k].slice(0,300)}
const noteKey=id=>L[id][2]+id; /* a note belongs to a recording file, so a note on a shared line shows in every adventure */
try{const a=JSON.parse(localStorage.getItem('bubbleAdmin')||'{}');applyCfg(a.cfg);applyNotes(a.notes)}catch(e){}
const saveLocal=()=>{try{localStorage.setItem('bubbleAdmin',JSON.stringify({cfg:CFG,notes:NOTES}))}catch(e){}};
const tx=s=>s.replace(/\[([^|\]]*)\|([^\]]*)\]/g,(m,f,b)=>S.girl?f:b)
  .replace(/<([^|>]*)\|([^>]*)>/g,(m,f,b)=>S.C&&S.C.f?f:b)
  .replaceAll('{name}',S.name||(S.girl?'גיבורה':'גיבור')).replaceAll('{gunk}',S.V?S.V.gunk:'');

/* ---------- voice out ---------- */
const inArtifact=!!(window.claude&&window.claude.use);
const synth=window.speechSynthesis;
function loadVoices(){if(!synth)return;const v=synth.getVoices();S.voicesKnown=v.length>0;
  S.heVoice=v.find(x=>/^(he|iw)/i.test(x.lang)&&/google|carmit|enhanced|premium/i.test(x.name))||v.find(x=>/^(he|iw)/i.test(x.lang))||null;status()}
if(synth){loadVoices();synth.addEventListener&&synth.addEventListener('voiceschanged',loadVoices)}
if(inArtifact)window.claude.use('tts').then(async t=>{if(!t)return;
  const langs=await (t.languages?t.languages().catch(()=>null):null);
  if(!langs||langs.includes('he')||!S.heVoice)S.ctts=t;status()}).catch(()=>{});
let skipSpeech=()=>{},keepUtter=null;
/* when the fairy talks: her voice also reaches the microphone, and must not be taken for the child's answer */
const voice={on:false,from:0,until:0};
const talk=on=>{const n=performance.now();if(on&&!voice.on)voice.from=n;if(!on)voice.until=n;voice.on=on};
function speak(text){
  return new Promise(res=>{
    let done=false,t;talk(true);const fin=()=>{if(done)return;done=true;clearTimeout(t);talk(false);res()};
    skipSpeech=()=>{try{S.ctts&&S.ctts.stop()}catch(e){}try{synth&&synth.cancel()}catch(e){}fin()};
    const native=()=>{
      if(!synth||(S.voicesKnown&&!S.heVoice)){t=setTimeout(fin,1400+text.length*75);return}
      const u=new SpeechSynthesisUtterance(text);keepUtter=u;u.lang='he-IL';if(S.heVoice)u.voice=S.heVoice;u.rate=.95;u.pitch=1.2;
      u.onend=fin;u.onerror=fin;t=setTimeout(fin,3500+text.length*140);
      try{synth.cancel();synth.speak(u)}catch(e){fin()}};
    if(S.ctts)S.ctts.speak(text,{language:'he',voice:'airy'}).then(fin,e=>{
      if(done)return;if(e&&e.code==='stopped')return fin();S.ctts=null;native()});
    else native();
  });
}

/* ---------- voice in ---------- */
/* Two ears. Inside a Claude artifact the platform listens (dictation): one session stays open for the whole adventure.
   Anywhere else, and whenever dictation is asleep, the browser's own speech recognition listens instead. */
let dSub=null,dOpen=false,dPhrase=false,dText="",dFrom=0,dQuiet=0;
const norm=s=>(s||'').replace(/[֑-ׇ]/g,'').replace(/[^א-תa-z0-9 ]/gi,' ').toLowerCase();
const near=(a,b)=>{if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;
  while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++d>1)return false;
    if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return d+(a.length-i)+(b.length-j)<=1};
const bare=x=>x.length>3?x.replace(/^[והבלשכמ]/,""):x;
const hit=(n,keys)=>{const w=n.split(/\s+/).filter(Boolean);return keys.some(k=>k.includes(" ")?n.includes(k):
  w.some(x=>x===k||(k.length>=3&&x.includes(k))||(k.length>=4&&(near(x,k)||near(bare(x),k)))))};
const mid=a=>a.length?[...a].sort((x,y)=>x-y)[a.length>>1]:0;
/* how long after the fairy stops can her own words still begin to arrive as text? measured while she talks; 0.9 second until known */
const echoWait=()=>ear.lag.length>=3?Math.min(2000,Math.max(600,mid(ear.lag)+250)):900;
/* take the fairy's own words off the front of a phrase: whatever follows her last word is the child's */
function cutEcho(text,said){
  const w=norm(text).split(/\s+/).filter(Boolean);let j=0,last=-1;
  for(let i=0;i<w.length;i++)for(let k=j;k<said.length;k++){const a=w[i],b=said[k];
    if(a===b||(b.length>=3&&(near(a,b)||bare(a)===bare(b)||near(bare(a),bare(b))))){j=k+1;last=i;break}}
  return w.slice(last+1).join(' ')}
if(inArtifact)S.caps.push(window.claude.use("dictation").then(d=>{if(!d)return;ear.D=d;status();
  d.onPartial(e=>{const t=e.text||"",now=performance.now();
    if(t&&!dOpen){dOpen=true;dFrom=now; /* a phrase that begins while she talks, after a quiet moment, shows how late her echo arrives */
      if(voice.on&&dQuiet<voice.from&&now-voice.from<4000){ear.lag.push(now-voice.from);if(ear.lag.length>9)ear.lag.shift()}}
    dPhrase=!!t;dText=t;dSub&&t&&dSub.partial(t,dFrom)});
  d.onFinal(e=>{const now=performance.now(),from=dOpen?dFrom:now;dOpen=dPhrase=false;dText="";dQuiet=now;dSub&&dSub.final(e.text||"",from)});
  d.onState(e=>{const was=ear.live;ear.live=e.state==="listening";
    if(e.state==="idle"){ear.why=e.reason||"";dOpen=dPhrase=false;if(ear.want)logTech("ההאזנה נסגרה: "+(WHY[ear.why]||ear.why||"סיבה לא ידועה"))}
    if(ear.live&&!was&&ear.want)logTech("ההאזנה פועלת");
    if(ear.live!==was){drowsy();status();if(choices.children.length)setMic(true)}})}).catch(()=>{}));
const WHY={hidden:"המסך כבה או שהדף הוסתר",viewer_stopped:"נלחץ כפתור העצירה",time_limit:"עברה שעה",not_granted:"אין אישור למיקרופון",
  dismissed:"חלון האישור נסגר בלי תשובה",unavailable:"ההאזנה לא זמינה כאן",rate_limited:"המיקרופון תפוס",upstream_error:"תקלה במיקרופון או בשירות הזיהוי",stopped:"נעצרה"};
/* ask for every permission before the shower starts, so nothing needs a tap later */
function askSample(){if(inArtifact)window.claude.use("permissions").then(p=>p&&p.request(["sample"])).catch(()=>{})}
/* dictation may only be opened from a tap, so this runs inside click handlers */
function wakeMic(){if(!ear.D||ear.busy)return;ear.busy=true;
  ear.D.start({language:"he"}).then(()=>{ear.busy=false;askSample()},e=>{ear.busy=false;ear.why=(e&&e.code)||"";
    if(ear.want)logTech("ההאזנה לא נפתחה: "+(WHY[ear.why]||ear.why));drowsy();status();askSample()})}
/* dictation fell asleep in the middle of a game: one tap anywhere on the game wakes it */
function fixable(){return!/^(not_granted|unavailable)$/.test(ear.why)}
function drowsy(){const z=!!ear.D&&ear.want&&!ear.live&&!ear.busy&&fixable(),b=$('wake');if(b.hidden===!z)return;b.hidden=!z;if(z)chime([330,262])}
function startRec(onText){
  if(ear.live){ /* her own voice from the speaker is cut off phrases that begin before the echo can have faded */
    const said=norm(bubble.textContent).split(/\s+/).filter(Boolean);let fin="",off=false;
    const mine=(t,from)=>!voice.on&&from>voice.until+echoWait()?[t,false]:[cutEcho(t,said),true];
    dSub={partial:(t,from)=>{if(off)return;const[c,e]=mine(t,from);if(c)onText(fin+" "+c,fin+" "+c,false,e)},
      final:(t,from)=>{if(off)return;const[c,e]=mine(t,from);
        if(e&&c.length<norm(t).trim().length&&ear.echo++<12)logTech('סונן הד של הפיה: "'+t.trim().slice(-44)+'"'+(c?' ← נשאר: "'+c+'"':''));
        if(!c)return;fin+=" "+c;onText(fin,fin,true,e)}};
    if(dPhrase)dSub.partial(dText,dFrom);
    return()=>{off=true;dSub=null}}
  if(!ear.sr)return()=>{};
  let stopped=false,rec=null,fails=0,dog=null,keptAll="",keptShow="",curAll="",curShow="";
  const go=()=>{if(stopped||!ear.sr||ear.live)return;
    try{rec=new SR()}catch(e){ear.sr=false;return}
    let got=false;rec.lang='he-IL';rec.interimResults=true;rec.maxAlternatives=5;
    rec.onresult=e=>{let all='',show='',final=false;got=true;fails=0;
      for(let i=0;i<e.results.length;i++){const r=e.results[i];show+=r[0].transcript;if(r.isFinal)final=true;for(let j=0;j<r.length;j++)all+=' '+r[j].transcript}
      curAll=all;curShow=show;if(!stopped)onText(keptAll+all,keptShow+' '+show,final,false)};
    rec.onerror=e=>{const c=e.error;
      if(c==='not-allowed'||c==='service-not-allowed'){ear.sr=false;stopped=true;logTech("הדפדפן חוסם את המיקרופון");status();if(choices.children.length)setMic(true);return}
      if(c!=='no-speech'&&c!=='aborted'){fails++;logTech("זיהוי הדיבור של הדפדפן: "+c)}};
    /* the recogniser stops by itself every few seconds: keep what it heard and open a new one */
    rec.onend=()=>{clearTimeout(dog);keptAll+=curAll;keptShow+=' '+curShow;curAll=curShow="";if(!stopped)setTimeout(go,fails?Math.min(5000,400*2**fails):250)};
    try{rec.start()}catch(e){fails++;setTimeout(go,900);return}
    clearTimeout(dog);dog=setTimeout(()=>{if(!stopped&&!got)try{rec.abort()}catch(e){}},15000)}; /* one that neither hears nor ends is stuck */
  go();
  return()=>{stopped=true;clearTimeout(dog);try{rec&&rec.abort()}catch(e){}};
}
/* opens the browser's microphone question at the first tap, when the browser is the one listening */
function warmMic(){if(!ear.sr||ear.D)return;try{const r=new SR();r.lang='he-IL';r.onstart=()=>{try{r.abort()}catch(e){}};
  r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){ear.sr=false;status()}};r.start()}catch(e){}}

/* ---------- keep the screen on ---------- */
/* a dark screen ends the listening. The wake lock is the proper way; where the page is not allowed to use it, a tiny playing video does the same in Chrome */
const awake={lock:null,vids:null,how:''};
function stayAwake(){
  const video=()=>{try{
    if(!awake.vids){const c=document.createElement('canvas');c.width=c.height=16;const g=c.getContext('2d');let k=0;
      setInterval(()=>{if(!ear.want)return;g.fillStyle=(k^=1)?'#140c3a':'#150d3b';g.fillRect(0,0,16,16)},400);g.fillRect(0,0,16,16);
      const mk=()=>{const v=document.createElement('video');v.className='awake';v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('title','ממלכת הבועות');$('app').append(v);return v};
      const live=mk();live.muted=true;live.srcObject=c.captureStream(5);
      const loop=mk();loop.loop=true;loop.src=AWAKE_CLIP;
      awake.vids=[live,loop]}
    awake.vids.forEach(v=>{const p=v.play();p&&p.catch&&p.catch(()=>{})});awake.how='וידאו'}catch(e){awake.how='לא הצליח'}};
  if(awake.lock)return;
  if(!navigator.wakeLock)return video();
  navigator.wakeLock.request('screen').then(l=>{awake.lock=l;awake.how='wake lock';l.addEventListener('release',()=>{if(awake.lock===l)awake.lock=null})},video)}
function sleepOk(){try{awake.lock&&awake.lock.release()}catch(e){}awake.lock=null;if(awake.vids)awake.vids.forEach(v=>{try{v.pause()}catch(e){}})}
document.addEventListener('visibilitychange',()=>{if(!ear.want)return;logTech(document.hidden?"המסך כבה או שהדף הוסתר":"המסך חזר");if(!document.hidden)stayAwake()});
addEventListener('offline',()=>{if(ear.want)logTech("אין חיבור לרשת")});
addEventListener('online',()=>{if(ear.want)logTech("החיבור לרשת חזר")});

/* ---------- sound ---------- */
let ac;
function chime(notes=[523,659,784,1047]){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();
  notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.11;o.type='triangle';o.frequency.value=f;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.6);
    o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.65)})}catch(e){}}

/* ---------- game helpers ---------- */
const bubble=$('bubble'),choices=$('choices'),mic=$('mic'),fairy=$('fairy');
let cancelWait=()=>{};
const alive=tk=>{if(tk!==S.token)throw ABORT};
function sleep(ms){const tk=S.token;return new Promise((res,rej)=>{const t=setTimeout(()=>tk===S.token?res():rej(ABORT),ms);
  cancelWait=()=>{clearTimeout(t);rej(ABORT)}})}
function setMic(on){
  if(!on){mic.textContent='';return}
  mic.innerHTML=canListen()?'<span class="dot"></span>אני מקשיבה… <b id="heard"></b>':tx('👆 [בחרי|בחר] תשובה בלחיצה');
}
/* recorded voice: <audio folder>/<line id>.mp3, with the device voice as fallback */
const SILENT='data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
const AWAKE_CLIP='data:video/webm;base64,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'; /* one silent second of video, from NoSleep.js (MIT licence) */
const player=new Audio();player.preload='auto';const clipCache={},noClip=new Set(),loading={};
const clipUrl=id=>L[id][2]+id+'.mp3'+(inArtifact?'':'?v='+L[id][3]);
const fixedIds=()=>Object.keys(L).filter(id=>!/_\d+$|^k_/.test(id)||/^num_/.test(id)); /* the lines every run of this adventure uses */
/* recordings are downloaded ahead of time, with a second try, so a weak connection in the bathroom does not change the fairy's voice */
function fetchClip(url,tries=2){
  if(clipCache[url])return Promise.resolve(true);if(noClip.has(url))return Promise.resolve(false);
  return loading[url]||(loading[url]=fetch(url).then(r=>{if(r.status===404)noClip.add(url);return r.ok?r.blob():Promise.reject()})
    .then(b=>{clipCache[url]=URL.createObjectURL(b);delete loading[url];return true})
    .catch(()=>{delete loading[url];return tries>1&&!noClip.has(url)?new Promise(r=>setTimeout(r,700)).then(()=>fetchClip(url,tries-1)):false}))}
function preload(ids){return S.girl?Promise.all(ids.filter(id=>L[id]).map(id=>fetchClip(clipUrl(id)))):Promise.resolve([])}
function playClip(id){return new Promise(res=>{
  if(!S.girl||!L[id])return res(false);const url=clipUrl(id);if(noClip.has(url))return res(false);
  let done=false,t;const fin=ok=>{if(done)return;done=true;clearTimeout(t);player.onended=player.onerror=null;talk(false);res(ok)};
  skipSpeech=()=>{try{player.pause()}catch(e){}fin(true)};
  const go=()=>{if(done)return;player.onended=()=>fin(true);player.onerror=()=>fin(false);
    player.src=clipCache[url]||url;talk(true);
    const pr=player.play();if(pr&&pr.catch)pr.catch(()=>fin(false));
    t=setTimeout(()=>fin(true),25000)};
  /* a recording still on its way gets a few seconds to arrive */
  if(clipCache[url])go();else Promise.race([fetchClip(url),new Promise(r=>setTimeout(r,5000))]).then(go)})}
async function say(ids){const tk=S.token;ids=[].concat(ids).filter(id=>L[id]||console.warn('no such line: '+id));
  const texts=ids.map(id=>tx(L[id][1]));bubble.textContent=texts.join(' ');fairy.classList.add('talk');
  for(let i=0;i<ids.length;i++){const ok=await playClip(ids[i]);alive(tk);if(!ok){await speak(texts[i]);alive(tk)}}
  fairy.classList.remove('talk');await sleep(220)}
/* which answer does the heard text point to? the one mentioned last wins; an exact word is "sure", a near-miss or two different answers is not */
function pickOption(n,options,ord){
  const w=n.split(/\s+/).filter(Boolean);let best=null,found=0;
  options.forEach((o,i)=>{if(!o.keys||o.neg)return;let p=-1,ex=false;
    for(const k of o.keys.concat(ord?ORD[i]:[])){
      if(k.includes(" ")){if(n.includes(k)){p=w.length;ex=true}continue}
      for(let j=0;j<w.length;j++){const x=w[j],e=x===k||(k.length>=3&&x.includes(k));
        if((e||(k.length>=4&&(near(x,k)||near(bare(x),k))))&&j>=p){ex=e||(j===p&&ex);p=j}}}
    if(p<0)return;found++;if(!best||p>best.p)best={i,p,sure:ex}});
  if(best&&found>1)best.sure=false;return best}
/* guess:true lets an unsure match come back (sure:false) so the caller can ask "did you say …?" */
function ask({options=[],any=false,no=false,guess=false,nums=false,timeout=9000}){
  const tk=S.token;
  return new Promise((res,rej)=>{
    let done=false,stop=()=>{},tm,stall,last="",asked=null,calls=0,thinking=false,pend=null,shaky=false;
    const question=bubble.textContent,deadline=Date.now()+timeout;
    const fin=(v,via)=>{if(done)return;done=true;clearTimeout(tm);clearTimeout(stall);stop();setMic(false);choices.replaceChildren();
      if(tk===S.token){logAnswer(question,options,last,v,via);res(v)}else rej(ABORT)};
    const arm=ms=>{clearTimeout(tm);tm=setTimeout(()=>pend?fin({i:pend.i,heard:true,sure:false},"מילה דומה"):fin({i:-1,heard:!!last.trim()},"נגמר הזמן"),ms)};
    cancelWait=()=>fin({i:-1});
    options.forEach((o,i)=>{const b=document.createElement('button');b.type='button';b.className='btn';
      if(nums){const k=document.createElement('span');k.className='e';k.textContent=(i+1)+'.';b.append(k)}
      if(o.e){const e=document.createElement('span');e.className='e';e.textContent=o.e;b.append(e)}
      b.append(tx(o.label));b.onclick=()=>fin({i,heard:false},"לחיצה");choices.append(b)});
    setMic(true);
    arm(canListen()?timeout:timeout+5000);
    /* Claude works out an answer the word lists missed */
    const judge=text=>{if(done||thinking||text===asked)return;
      if(!sampler||calls>=3){if(pend)return fin({i:pend.i,heard:true,sure:false},"מילה דומה");if(any&&!shaky)fin({i:-1,heard:true},"דיבור");return}
      thinking=true;calls++;asked=text;clearTimeout(tm);const h=$('heard');if(h)h.textContent=text.trim().slice(-28)+" 🤔";
      understand(question,options,text).then(r=>{thinking=false;if(done)return;
        if(r.a==="no"&&no)return fin({i:-1,no:true,heard:true},"Claude");
        if(Number.isInteger(r.a)&&r.a>=0&&r.a<options.length&&(r.sure||guess))return fin({i:r.a,heard:true,sure:!!r.sure},"Claude");
        if(pend)return fin({i:pend.i,heard:true,sure:false},"מילה דומה");
        if(any&&!shaky)return fin({i:-1,heard:true},"Claude");
        arm(Math.max(6000,deadline-Date.now()));if(last!==asked&&norm(last).trim().length>=2)judge(last)})};
    /* echo: the words may be a leftover of the fairy's own voice, so they count only if they hold a clear answer */
    stop=startRec((all,show,final,echo)=>{const h=$('heard');if(h&&!thinking)h.textContent=show.trim().slice(-36);
      if(done)return;last=show;shaky=!!echo;const n=norm(all);
      /* "not yet / wait / no" wins over a yes-word in the same sentence ("עוד לא סיימתי") */
      if(no&&hit(n,NO_KEYS))return fin({i:-1,no:true,heard:true},"מילה");
      const ng=options.findIndex(o=>o.neg&&hit(n,o.keys));if(ng>=0)return fin({i:ng,heard:true},"מילה");
      const pk=pickOption(n,options,options.length===3);
      if(pk&&(pk.sure||!guess))return fin({i:pk.i,heard:true},"מילה");
      pend=pk||pend;
      if(n.trim().length<2)return;
      clearTimeout(stall);
      if(final)judge(show);else stall=setTimeout(()=>judge(show),1500)});
  });
}
const YES={label:"כן! ✨",keys:["כן","קן","כאן","חן","כם","yes","ken","מוכנה","מוכן","בטח","יאללה","סיימתי","גמרתי","קדימה","נוני","אוקיי","אוקי","בסדר","כמובן","נכון","עשיתי","אמרתי"]};
const NO_KEYS=["לא","רגע","חכי","תחכי","חכה","שנייה","שניה","עוד","עדיין","דקה","לאט","no"];
const MORE={label:"עוד קצת ⏳",keys:NO_KEYS,neg:true};
const NOPE={label:"לא ✋",keys:NO_KEYS,neg:true};
const ORD=[["ראשון","ראשונה","הראשון","הראשונה","אחד","אחת","1"],["שני","שנייה","שניה","השני","השנייה","אמצע","שתיים","שתים","שניים","2"],["שלישי","שלישית","השלישי","אחרון","אחרונה","שלוש","שלושה","3"]];
/* inside a Claude artifact, Claude works out what a fuzzy answer meant */
let sampler=null;
if(inArtifact)S.caps.push(window.claude.use("sample").then(s=>{sampler=s||null}).catch(()=>{}));
function understand(question,options,heard){
  const list=options.map((o,i)=>i+": "+tx(o.hint||o.label)+(o.keys?" (words that count: "+o.keys.slice(0,8).join(", ")+")":"")).join("\n");
  const prompt="A young Hebrew-speaking child (about 3 to 7 years old) is playing a voice game in the shower. The fairy just said: \""+question.slice(-300)+"\"\n"+
    "Possible answers:\n"+list+"\n"+
    "A speech-to-text engine heard the child say: \""+heard.trim().slice(-140)+"\"\n"+
    "The transcript is unreliable. There is water noise; small children drop or swap sounds (for example r/l, sh/s, a missing first syllable); and the engine often replaces a rare word or a name with a common word that sounds similar. Part of it may be the fairy's own voice or noise.\n"+
    "Decide which answer the child most likely meant. Compare by SOUND, not only spelling: an answer whose words sound close to something in the transcript counts. "+
    (options.length===3?"A number or ordinal (אחת, השני, 3, האחרון) means the position in the list: אחת is answer 0, שתיים is answer 1, שלוש is answer 2. ":"")+
    "Reply with JSON only: {\"a\": N, \"sure\": true or false} where N is the answer number as listed, and \"sure\" is false when it is only your best guess. "+
    "Reply {\"a\": \"no\"} if the child means no / wait / not yet / more time. Reply {\"a\": -1} only if nothing in the transcript points to any answer.";
  const none={a:-1};
  const call=sampler.json(prompt,{modelTier:"quick"}).then(v=>v&&typeof v==="object"?v:none,e=>{if(e&&(e.code==="not_granted"||e.code==="rate_limited"))sampler=null;return none});
  return Promise.race([call,new Promise(r=>setTimeout(()=>r(none),4500))])}
const DONE_KEYS=["סיימתי","גמרתי","מוכנה","מוכן","זהו","עשיתי","נרטבתי","בפנים","נכנסתי","הצלחתי"];
async function askYes(timeout,long){for(let n=0;;n++){
  const r=await ask({options:[YES],any:true,no:true,timeout:n&&!long?20000:timeout});
  if(r.no&&n<3){await say("wait");continue}return r}}
/* a choice between three: an unsure match is checked with "I heard …, right?" before it counts */
async function choose(options,timeout,nums){
  for(let n=0;;n++){
    const r=await ask({options,timeout,guess:true,nums});
    if(r.i>=0&&r.sure!==false)return r;
    if(r.i>=0&&options[r.i].clip){
      await say(['conf_q',options[r.i].clip,'conf_end']);
      const c=await ask({options:[YES,NOPE],no:true,timeout:10000});
      if(c.i===0||(c.i<0&&!c.no))return r}
    else if(r.i>=0)return r;
    if(n>=1||!canListen())return{i:-1};
    await say("again")}}
/* ---------- hearing log: what was asked, what the microphone heard, what the game understood ---------- */
const LOG={id:null,at:0,test:false,items:[]};let logT=null,canLog=false;
if(inArtifact)window.claude.use("user").then(u=>u&&u.canEdit()).then(v=>{canLog=!!v}).catch(()=>{});
const localLogs=()=>{try{const a=JSON.parse(localStorage.getItem('bubbleLog')||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}};
const logSec=()=>Math.round((Date.now()-LOG.at)/1000);
function logSave(){
  try{const all=localLogs().filter(s=>s.id!==LOG.id);all.unshift({id:LOG.id,at:LOG.at,test:LOG.test,items:LOG.items});localStorage.setItem('bubbleLog',JSON.stringify(all.slice(0,8)))}catch(e){}
  if(!DB||!canLog)return;clearTimeout(logT);
  logT=setTimeout(()=>{const id=LOG.id,data={at:LOG.at,test:LOG.test,items:LOG.items.slice()};dbQ=dbQ.then(()=>DB.doc('log/'+id).set(data)).catch(()=>{})},4000)}
function logPush(q,heard,r,via,ok){
  if(!LOG.id||LOG.items.length>=260)return;
  LOG.items.push({q:(q||'').trim().slice(-90),h:(heard||'').trim().slice(-90),r,v:via||'',ok:ok?1:0,s:logSec()});logSave()}
/* technical events go into the same log: they show why a game went wrong */
function logTech(m){if(!LOG.id||LOG.items.length>=260)return;const l=LOG.items[LOG.items.length-1];
  if(l&&l.t&&l.r===m)l.n=(l.n||1)+1;else LOG.items.push({t:1,r:m,ok:1,s:logSec()});logSave()}
function logAnswer(q,options,heard,v,via){
  if(!via)return;const got=v.no||v.i>=0;
  const r=v.no?'לא / רגע':v.i>=0&&options[v.i]?tx(options[v.i].label)+(v.sure===false?' (ניחוש)':''):(heard&&heard.trim()?'לא הובן':'אין תשובה');
  logPush(q,heard,r,via,got)}
function gem(){S.gems++;$('gems').textContent=S.gems;if(!S.keep)store.save();chime();burst(.5,.42,26);
  const f=document.createElement('div');f.className='fly';f.textContent='💎';$('stage').append(f);setTimeout(()=>f.remove(),1200)}
function mission(t){$('mission').textContent=t}
function setDirty(d){S.dirty=d;$('creature').style.filter=`grayscale(${d}) brightness(${1-.5*d}) drop-shadow(0 0 ${22*(1-d)}px ${S.K.glow})`}
async function scrub(sec,label,{mid,fx,confirm=true,foam=true,early=true}={}){
  const tk=S.token;$('hero').hidden=false;$('ring').hidden=false;$('timer').hidden=false;if(foam)S.foam=1;
  let over=false;
  const run=async(s,sayMid)=>{
    let st=performance.now();const dur=s*1000;let said=!sayMid;S.scrub={st,dur,fx};
    /* keep listening while she washes: "done" ends early, "wait / no" pauses, anything unclear goes to Claude */
    let cmd=null,stopL=()=>{},calls=0,busy=false,seen="";const what=bubble.textContent;
    const listen=()=>{cmd=null;if(!canListen())return;setMic(true);stopL=startRec((all,show,final,echo)=>{
      const hd=$("heard");if(hd)hd.textContent=show.trim().slice(-36);if(cmd)return;const n=norm(all);
      if(hit(n,NO_KEYS)){cmd="wait";logPush(label,show,'רגע','מילה',1)}
      else if(hit(n,DONE_KEYS)){cmd="done";logPush(label,show,'סיימתי','מילה',1)}
      else if(final&&!echo&&n.trim().length>2&&show!==seen){seen=show;
        if(!sampler||busy||calls>=5)return logPush(label,show,'לא הובן','',0);
        busy=true;calls++;
        understand(what,[{label:"סיימתי / מוכנה / אני בפנים",keys:DONE_KEYS}],show).then(r=>{busy=false;
          const c=r.a===0&&r.sure!==false?"done":r.a==="no"?"wait":null;
          logPush(label,show,c==="done"?'סיימתי':c?'רגע':'לא הובן','Claude',c?1:0);if(c&&!cmd)cmd=c})}})};
    const hush=()=>{stopL();stopL=()=>{};setMic(false)};
    try{listen();
    const b=document.createElement('button');b.type='button';b.className='btn ghost';b.textContent='סיימתי ✓';b.hidden=true;b.onclick=()=>{over=true};choices.replaceChildren(b);
    for(;;){const p=(performance.now()-st)/dur;if(p>=1||over)break;
      $('timer').textContent=label+' · '+Math.max(0,Math.ceil(s*(1-p)));b.hidden=p<.4;
      if(cmd==="done"){if(early&&performance.now()-st>=4000){over=true;break}cmd=null}
      if(cmd==="wait"){const gone=performance.now()-st;hush();S.scrub=null;$('timer').textContent=label+" · ⏸";
        await say("wait");await askYes(45000,true);bubble.textContent=what;
        st=performance.now()-gone;S.scrub={st,dur,fx};choices.replaceChildren(b);chime([659,784]);listen();continue}
      if(!said&&p>=.42){said=true;hush();await say(sayMid);listen()}else await sleep(200)}
    }finally{hush()}
    alive(tk);if(fx)fx(1);S.scrub=null;choices.replaceChildren()};
  await run(sec,mid);
  for(let n=0;confirm&&!over&&n<3;n++){
    await say('done_q');
    const r=await ask({options:[YES,MORE],timeout:CFG.t.done*1000});
    if(r.i!==1)break;
    await say('more');await run(CFG.t.more)}
  $('ring').hidden=true;$('timer').hidden=true;S.foam=.12;$('prog').style.strokeDashoffset=295.3;
}

/* ---------- the adventure ---------- */
async function adventure(from){
  const {KINGDOMS,VILLAINS,CREATURES,SPELLS,COLORS,POTION,RIDDLES,TREASURES,BONUS,PARTS}=A,M=A.missions,LB=A.labels;
  const fi=Math.max(0,SECS.findIndex(s=>s[0]===from)),T_=CFG.t;
  const on=id=>SECS.findIndex(s=>s[0]===id)>=fi&&(id==='hair'?S.hair:id==='teeth'?S.teeth:!CFG.off[id]);
  S.keep=fi>0?{gems:S.gems,book:[...S.book],lastK:S.lastK}:null; /* a test run from the admin screen leaves the album untouched */
  const K=S.K=rnd(KINGDOMS.length>1?KINGDOMS.filter(k=>k.id!==S.lastK):KINGDOMS),V=S.V=rnd(VILLAINS);
  S.lastK=K.id;S.lastPack=A.id;S.C=null;S.gloomTo=.75;S.rainbowTo=0;S.bubbleColor='#ffffff';if(!S.keep)store.save();
  const saved=new Set(S.book.map(b=>b.e));
  const fresh=CREATURES.filter(c=>!saved.has(c.e));
  const trio=pick(fresh.length>=3?fresh:CREATURES,3);
  const si=Math.floor(Math.random()*SPELLS.length),spell=SPELLS[si];
  const cols=pick(COLORS,3),pots=pick(POTION,3),riddle=rnd(RIDDLES),T=rnd(TREASURES),bonus=rnd(BONUS);
  preload(fixedIds().concat(['k_'+K.id,'v_'+V.i,'sp_'+si,'tr_'+T.i],riddle?['rq_'+riddle.i,'ra_'+riddle.i]:[],bonus?['bonus_'+bonus.i]:[],
    trio.flatMap(c=>['cn_'+c.i,'chosen_'+c.i,'soap_'+c.i,'free_'+c.i]),cols.flatMap(c=>['col_'+c.i,'colok_'+c.i]),pots.map(p=>'pot_'+p.i)));
  $('hero').hidden=true;$('creature').classList.remove('joy');mission(K.name);
  let r;

  if(on('intro')){
    await say('hello');
    await say('k_'+K.id);
    await say('v_'+V.i);
    await say('ready');
    r=await askYes(T_.yes*1000);
    await say(r.heard?'go_heard':'go');
  }

  let ci=Math.floor(Math.random()*3);
  if(on('creature')){
    await say(['who',...trio.map(c=>'cn_'+c.i)]);
    r=await choose(trio.map(c=>({e:c.e,label:c.name,keys:c.keys,clip:'cn_'+c.i})),T_.choice*1000);
    if(r.i<0)await say('ipick');else ci=r.i;
  }
  const C=S.C=trio[ci],cg=C.f?'f':'m';$('creature').textContent=C.e;$('hero').hidden=false;setDirty(1);
  if(on('creature'))await say('chosen_'+C.i);

  if(on('prep1')){
    mission(M.prep);
    await say('prep1');
    await scrub(T_.prep1,LB.prep1,{foam:false});
    await say('prep1ok');
  }
  if(on('prep2')){
    mission(M.prep);
    await say('prep2');
    await scrub(T_.prep2,LB.prep2,{foam:false});
    await say('prep2ok');
  }

  if(on('wet')){
    mission(M.wet);
    await say('m1a');
    await say('m1b');
    await scrub(T_.wet,LB.wet);
  }
  if(on('spell')&&spell){
    mission(M.wet);
    await say(['spell','sp_'+si]);
    r=await ask({options:[{label:'אמרתי! 🪄',keys:spell.split(' ').filter(w=>w.length>2)}],any:true,timeout:T_.yes*1000});
    S.gloomTo=.6;gem();
    await say(r.heard?'gate_heard':'gate');
  }
  S.gloomTo=.6;

  if(on('hair')){
    mission(M.hair);
    await say('h1');
    await say(['hcol',...cols.flatMap((c,i)=>['num_'+i,'col_'+c.i])]);
    r=await choose(cols.map(c=>({...c,clip:'col_'+c.i})),T_.choice*1000,true);
    const col=cols[r.i<0?0:r.i];S.bubbleColor=col.c;
    await say('colok_'+col.i);
    await say('h2');
    await scrub(T_.hair,LB.hair,{mid:'hmid',fx:p=>{S.gloomTo=.6-.3*p},confirm:true});
    await say('h3');
    await scrub(T_.hair2,LB.hair2,{confirm:true});
    gem();
    await say('h4');
  }

  if(on('soap')){
    mission(M.soap);
    await say('soap_'+C.i);
    await say('soap2_'+cg);
    for(let i=0;i<PARTS.length;i++){
      const from=1-i/3;
      await say('p'+i);
      await scrub(T_.soap,PARTS[i],{fx:q=>setDirty(from-q/3)});
      await say('ok'+i);
      if(i===1&&riddle&&!CFG.off.riddle){
        await say(['riddle','rq_'+riddle.i]);
        r=await ask({options:[{label:'אני [יודעת|יודע]! 💡',hint:'התשובה הנכונה לחידה: '+riddle.a,keys:riddle.keys}],any:true,timeout:T_.choice*1000});
        await say(r.i===0?['right','ra_'+riddle.i]:['ra_'+riddle.i,'hard']);
      }
    }
    setDirty(0);gem();burst(.5,.45,40);
    await say('clean_'+cg);
  }
  setDirty(0);

  if(on('bonus')&&bonus){
    mission('⭐ '+bonus.t);
    await say('bonus_'+bonus.i);
    await scrub(T_.bonus,bonus.t);
    gem();
    await say('bonus_ok');
  }

  if(on('rinse')){
    mission(M.rinse);
    await say('pot1');
    await say(['potq',...pots.flatMap((p,i)=>['num_'+i,'pot_'+p.i])]);
    r=await choose(pots.map(p=>({...p,clip:'pot_'+p.i})),T_.choice*1000,true);
    const pot=pots[r.i<0?0:r.i];
    await say(['pot_'+pot.i,'potok']);
    await scrub(T_.rinse,LB.rinse,{mid:'potmid',fx:p=>{S.gloomTo=.3*(1-p);S.rainbowTo=p},confirm:true});
    gem();
  }
  mission('🌈 '+K.name);
  S.gloomTo=0;S.rainbowTo=1;$('creature').classList.add('joy');burst(.5,.4,60);chime([523,659,784,1047,1319,1568]);
  await say('free_'+C.i);
  await say(['gift_'+cg,'tr_'+T.i]);
  S.book.push({e:C.e,t:T.e});if(S.book.length>60)S.book.shift();if(!S.keep)store.save();
  if(on('towel'))await say('towel');
  if(on('teeth')){
    mission(M.teeth);
    await say('teeth1');
    await scrub(T_.teeth0,LB.teeth0,{foam:false,confirm:false});
    for(let i=0;i<3;i++){await say('teeth'+(i+2));await scrub(T_.teeth,LB.teeth[i],{foam:false,confirm:false,early:false})}
    gem();
    await say('teeth5');
  }
  await say('bye');
  $('endEmoji').textContent=C.e+T.e;$('endTitle').textContent=tx(A.end.title);
  $('endText').textContent=tx(A.end.text).replace('{creature}',C.name).replace('{treasure}',T.name).replace('{gems}',S.gems);
  logTech('ההרפתקה הסתיימה. הד של הפיה במיקרופון: '+(ear.lag.length>=3?'כן, מגיע אחרי כ-'+Math.round(mid(ear.lag))+' אלפיות שנייה':ear.D?'לא נמדד':'לא רלוונטי'));
  show('end');
}

/* ---------- screens ---------- */
function show(id){for(const s of['home','game','end','admin'])$(s).hidden=s!==id;
  if(id!=='game'){ear.want=false;drowsy();sleepOk();if(ear.D&&ear.D.active()&&!micStop)ear.D.stop().catch(()=>{})}
  if(id==='home')renderHome();if(id==='admin'){renderAdmin();loadLogs()}}
function renderHome(){
  $('name').value=S.name||'';$('gGirl').setAttribute('aria-pressed',S.girl);$('gBoy').setAttribute('aria-pressed',!S.girl);
  $('teethBtn').setAttribute('aria-pressed',S.teeth);$('teethBtn').textContent=S.teeth?'🦷 מצחצחים שיניים בסוף':'🦷 היום בלי צחצוח שיניים';$('hairBtn').setAttribute('aria-pressed',S.hair);$('hairBtn').textContent=S.hair?'🧴 היום חופפים שיער':'🚿 היום בלי חפיפת שיער';
  /* with more than one adventure, a row to choose from */
  const packs=STORY.list(),chosen=STORY.get(S.pack)?S.pack:'any';$('packBox').hidden=packs.length<2;
  if(packs.length>1){const row=$('packs');row.replaceChildren();
    [{id:'any',title:'הפתעה',emoji:'🎲'},...packs].forEach(p=>{const b=el('button','seg',p.emoji+' '+p.title);b.type='button';b.setAttribute('aria-pressed',chosen===p.id);
      b.onclick=()=>{S.pack=p.id;store.save();renderHome()};row.append(b)})}
  usePack(chosen==='any'?undefined:chosen);
  $('gemTotal').textContent=S.gems;const b=$('book');b.replaceChildren();
  if(!S.book.length){const p=document.createElement('p');p.textContent='האלבום עוד ריק. היצור הראשון מחכה להצלה!';b.append(p)}
  else S.book.slice(-24).forEach(x=>{const s=document.createElement('span');s.textContent=x.e+x.t;b.append(s)});
  $('shareBtn').hidden=inArtifact;
  /* Start waits until the page knows how it listens: a game started too early would run without a microphone */
  $('startBtn').disabled=!S.ready;$('startBtn').textContent=S.ready?'✨ יוצאים להרפתקה!':'⏳ רגע, מתכוננים…';
  if(S.girl&&(S.load!=='ok'||S.loadFor!==A.id)){const pack=A;S.load='';S.loadFor=A.id;preload(fixedIds()).then(r=>{if(pack!==A)return;S.load=r.every(Boolean)?'ok':'bad';status()})}
  status();
}
function status(){const e=$('status');if(!e)return;
  const out=S.girl?(S.load==='bad'?'⚠️ חלק מההקלטות לא נטענו. כדאי לבדוק את החיבור לרשת':S.load==='ok'?'🔊 ההקלטות של הפיה מוכנות':'⏳ טוען את ההקלטות של הפיה…')
    :(S.ctts||S.heVoice||(synth&&!S.voicesKnown)?'🔊 הפיה מדברת עברית':'🔇 לא נמצא במכשיר קול בעברית, הטקסט יוצג על המסך');
  const inn=ear.D?(fixable()?'🎤 הפיה מקשיבה לדיבור':'🎤 המיקרופון לא מאושר לדף הזה'):ear.sr?'🎤 הפיה מקשיבה דרך הדפדפן':'👆 כאן עונים בלחיצה על כפתורים';
  e.textContent=out+' · '+inn;
  $('warn').hidden=!(S.ready&&!ear.D&&!ear.sr);$('linkBtn').hidden=!window.GAME_LINK}
/* ---------- microphone check, before the shower ---------- */
let micStop=null;
function micTest(){
  const out=$('micOut'),btn=$('micBtn');out.hidden=false;
  if(micStop)return micStop();
  if(!ear.D&&!ear.sr){out.textContent='כאן אין האזנה לדיבור. כדי לדבר עם הפיה פותחים את המשחק בדפדפן Chrome.';return}
  let stop=()=>{},heard='',t,poll;ear.why='';wakeMic();
  btn.textContent='⏹ לסיים את הבדיקה';out.textContent='פותח את המיקרופון… אם מופיעה שאלה, מאשרים.';
  micStop=()=>{clearTimeout(t);clearInterval(poll);stop();micStop=null;btn.textContent='🎤 בדיקת מיקרופון';
    if(ear.D&&ear.D.active()&&!ear.want)ear.D.stop().catch(()=>{});
    out.textContent=heard?'✓ המיקרופון עובד. שמעתי: '+heard:!canListen()?'✗ המיקרופון לא נפתח'+(ear.why?' ('+(WHY[ear.why]||ear.why)+')':'')+'. בודקים שהדף פתוח ב-Chrome ושהמיקרופון מאושר.'
      :'✗ לא שמעתי כלום. מנסים שוב, קרוב יותר לטלפון.'};
  const listen=()=>{out.textContent='🎤 אני מקשיבה. אומרים משהו, למשל: קדימה נוני';
    stop=startRec((all,show)=>{heard=show.trim().slice(-40);if(heard)out.textContent='🎤 '+heard});t=setTimeout(()=>micStop&&micStop(),12000)};
  if(!ear.D||ear.live)return listen();
  const t0=Date.now();poll=setInterval(()=>{const gone=Date.now()-t0;
    if(ear.live){clearInterval(poll);listen()}
    else if((!ear.busy&&gone>500)||gone>45000){clearInterval(poll);if(ear.sr)listen();else micStop()}},200)}
$('micBtn').onclick=micTest;
$('linkBtn').onclick=()=>{(navigator.clipboard?navigator.clipboard.writeText(window.GAME_LINK):Promise.reject()).then(()=>{$('linkBtn').textContent='✓ הקישור הועתק. מדביקים אותו ב-Chrome'},()=>{$('linkBtn').textContent=window.GAME_LINK})};
/* the microphone fell asleep in the middle of a game: a tap anywhere on the game wakes it */
$('game').addEventListener('click',()=>{if(!$('wake').hidden)wakeMic()},true);
function quit(){if(S.keep){Object.assign(S,S.keep);S.keep=null;store.save()}S.token++;skipSpeech();cancelWait();S.scrub=null;S.foam=.12;S.gloomTo=.15;S.rainbowTo=0;choices.replaceChildren();setMic(false)}
$('gGirl').onclick=()=>{S.girl=true;store.save();renderHome()};
$('gBoy').onclick=()=>{S.girl=false;store.save();renderHome()};
$('teethBtn').onclick=()=>{S.teeth=!S.teeth;store.save();renderHome()};
$('hairBtn').onclick=()=>{S.hair=!S.hair;store.save();renderHome()};
$('name').oninput=e=>{S.name=e.target.value.trim();store.save()};
$('exitBtn').onclick=()=>{quit();show(S.back||'home')};
$('againBtn').onclick=()=>{quit();show(S.back||'home')};
$('bubble').onclick=()=>skipSpeech();
function begin(from){
  const list=STORY.list();
  usePack(from?A.id:STORY.get(S.pack)?S.pack:rnd(list.length>1?list.filter(p=>p.id!==S.lastPack):list).id);
  LOG.id='s'+Date.now().toString(36);LOG.at=Date.now();LOG.test=!!from;LOG.items=[];
  S.back=from?'admin':'home';
  ear.want=true;ear.echo=0;ear.why='';if(micStop)micStop();wakeMic();quit();chime([659,784,1047]);warmMic();stayAwake();
  try{player.src=SILENT;const u=player.play();u&&u.catch&&u.catch(()=>{})}catch(e){}
  try{if(synth&&!S.ctts){synth.cancel();synth.speak(new SpeechSynthesisUtterance(' '))}}catch(e){}
  const ua=navigator.userAgent,dev=(/Android|iPhone|iPad/.exec(ua)||['מחשב'])[0]+' '+((/(Chrome|Firefox|Version)\/(\d+)/.exec(ua)||[]).slice(1).join(' ')||'')+(/; wv\)/.test(ua)?' (בתוך אפליקציה)':'');
  logTech('התחלה · '+A.title+' · '+(inArtifact?'בתוך Claude':'אפליקציה עצמאית')+' · '+(ear.D?'האזנה של Claude':ear.sr?'האזנה של הדפדפן':'בלי האזנה')+(sampler?' · Claude מפרש תשובות':'')+(navigator.onLine===false?' · בלי רשת':'')+' · '+dev);
  setTimeout(()=>{if(ear.want)logTech('שמירה על מסך דולק: '+(awake.how||'לא ידוע'))},2500);
  $('gems').textContent=S.gems;show('game');drowsy();
  adventure(from).catch(e=>{if(e!==ABORT){console.error(e);logTech('תקלה: '+(e&&e.message||e));show(S.back||'home')}});
}
$('startBtn').onclick=()=>begin();

/* ---------- admin screen ---------- */
/* inside a Claude artifact the settings and notes live in the artifact's shared data, so they reach every device; elsewhere they stay on this device */
let DB=null,dbQ=Promise.resolve(),syncMsg=inArtifact?'מתחבר לשמירה המשותפת…':'ההגדרות נשמרות במכשיר הזה בלבד';
const syncNote=m=>{syncMsg=m;const e=$('admSync');if(e)e.textContent=m};
const dbFail=e=>{syncNote(e&&e.code==='invalid_argument'?'אין הרשאה לשמור במשותף. השינויים נשמרים במכשיר הזה בלבד':'השמירה המשותפת לא זמינה כרגע. השינויים נשמרים במכשיר הזה')};
function push(path,data){saveLocal();if(!DB)return;dbQ=dbQ.then(()=>DB.doc(path).set(data)).then(()=>syncNote('✓ נשמר, ומתעדכן בכל המכשירים'),dbFail)}
const saveCfg=()=>push('admin/config',{off:CFG.off,t:CFG.t});
const saveNotes=()=>push('admin/notes',{notes:NOTES});
const adminIdle=()=>!$('admin').hidden&&!(document.activeElement&&document.activeElement.tagName==='INPUT');
if(inArtifact)window.claude.use('db').then(db=>{
  if(!db)return syncNote('ההגדרות נשמרות במכשיר הזה בלבד');DB=db;
  const slow=setTimeout(()=>syncNote('עוד לא הצלחתי להגיע לשמירה המשותפת. מוצגות ההגדרות מהמכשיר הזה'),10000);
  const sub=(path,apply)=>db.doc(path).onSnapshot(s=>{
    if(!s.metadata.fromCache){clearTimeout(slow);syncNote('✓ מחובר: ההגדרות משותפות לכל המכשירים')}
    if(s.metadata.hasPendingWrites||!s.exists)return;
    apply(s.data());saveLocal();if(adminIdle())renderAdmin()},e=>{clearTimeout(slow);dbFail(e)});
  sub('admin/config',applyCfg);sub('admin/notes',d=>applyNotes(d&&d.notes));
}).catch(()=>syncNote('ההגדרות נשמרות במכשיר הזה בלבד'));
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
async function playLine(id){skipSpeech();const ok=await playClip(id);if(!ok)speak(tx(L[id][1]))}
function numField(key,label){const f=el('label','fld');f.append(el('span','',label));const i=el('input');i.type='number';i.min=3;i.max=900;i.inputMode='numeric';i.value=CFG.t[key];
  i.onchange=()=>{const v=Math.round(+i.value);if(!(v>=3&&v<=900)){i.value=CFG.t[key];return}CFG.t[key]=v;saveCfg()};f.append(i);return f}
function lineRow(id){const nk=noteKey(id),r=el('div','ln'+(NOTES[nk]?' flag':''));
  const b=el('button','play','▶');b.type='button';b.setAttribute('aria-label','להשמיע');b.onclick=()=>playLine(id);
  const t=el('div','tx',tx(L[id][1]));t.append(el('small','',id));
  const n=el('input');n.type='text';n.maxLength=300;n.placeholder='הערה: מה לא נשמע טוב?';n.value=NOTES[nk]||'';n.setAttribute('aria-label','הערה על המשפט');
  n.onchange=()=>{const v=n.value.trim();if(v)NOTES[nk]=v;else delete NOTES[nk];r.classList.toggle('flag',!!v);saveNotes();renderNotes()};
  r.append(b,t,n);return r}
const noteText=k=>{for(const id in L)if(noteKey(id)===k)return tx(L[id][1]);return k};
function renderNotes(){const ids=Object.keys(NOTES),o=$('admNotes');$('admNoteN').textContent=ids.length;o.replaceChildren();
  if(!ids.length){const p=el('p','hint','עוד אין הערות. הערה שנכתבת מתחת למשפט תופיע כאן.');o.append(p)}
  ids.forEach(k=>o.append(el('li','',noteText(k)+' ← '+NOTES[k])));$('admCopy').hidden=!ids.length}
const openSecs=new Set();
function renderAdmin(){
  $('admSync').textContent=syncMsg;const box=$('admSecs');box.replaceChildren();const used=new Set();
  const packs=STORY.list(),pr=$('admPacks');pr.hidden=packs.length<2;pr.replaceChildren();
  if(packs.length>1)packs.forEach(p=>{const b=el('button','seg',p.emoji+' '+p.title);b.type='button';b.setAttribute('aria-pressed',A.id===p.id);b.onclick=()=>{skipSpeech();usePack(p.id);renderAdmin()};pr.append(b)});
  const section=(id,name,ids)=>{
    const isOn=id==='hair'?S.hair:id==='teeth'?S.teeth:!CFG.off[id],fixed=id==='intro'||id==='creature'||id==='misc';
    const d=el('details','sec'+(isOn?'':' off'));d.open=openSecs.has(id);d.ontoggle=()=>d.open?openSecs.add(id):openSecs.delete(id);
    const s=el('summary');s.append(el('span','nm',name),el('span','cnt',ids.length+' משפטים'));
    if(!fixed){const t=el('button','tog',isOn?'פועל':'כבוי');t.type='button';t.setAttribute('aria-pressed',isOn);
      t.onclick=e=>{e.preventDefault();e.stopPropagation();
        if(id==='hair'){S.hair=!S.hair;store.save()}else if(id==='teeth'){S.teeth=!S.teeth;store.save()}
        else{if(CFG.off[id])delete CFG.off[id];else CFG.off[id]=true;saveCfg()}renderAdmin()};s.append(t)}
    const body=el('div','secbody');
    (SEC_T[id]||[]).forEach(([k,lab])=>body.append(numField(k,lab+' (שניות)')));
    if(id!=='misc'&&id!=='riddle'){const g=el('button','mini go','▶ לשחק מהשלב הזה');g.type='button';g.onclick=()=>begin(id);const w=el('div','row');w.append(g);body.append(w)}
    if(id==='riddle')body.append(el('p','hint','החידה נשאלת באמצע שלב ההסתבנות.'));
    if(id==='hair'||id==='teeth')body.append(el('p','hint','זה אותו מתג שבמסך הראשי, והוא נשמר במכשיר הזה.'));
    ids.forEach(i=>body.append(lineRow(i)));d.append(s,body);box.append(d)};
  SECS.forEach(([id,name])=>{const ids=Object.keys(L).filter(k=>SEC_LINES[id].test(k));ids.forEach(k=>used.add(k));section(id,name,ids)});
  section('misc','💬 משפטים כלליים',Object.keys(L).filter(k=>!used.has(k)));
  const g=$('admGen');g.replaceChildren();GEN_T.forEach(([k,lab])=>g.append(numField(k,lab)));
  renderNotes()}
let logSessions=[];
function renderLog(){const box=$('admLog');box.replaceChildren();$('admLogClear').hidden=!logSessions.length;
  if(!logSessions.length)return box.append(el('p','hint','היומן ריק. אחרי משחק אחד יופיעו כאן התשובות.'));
  logSessions.slice(0,12).forEach((s,k)=>{const d=el('details','sec');d.open=k===0&&openSecs.has('log');if(k===0)d.ontoggle=()=>d.open?openSecs.add('log'):openSecs.delete('log');
    const ans=s.items.filter(x=>!x.t),miss=ans.filter(x=>!x.ok).length,t=new Date(s.at),at=x=>x.s==null?'':Math.floor(x.s/60)+':'+String(x.s%60).padStart(2,'0')+' · ';
    const sm=el('summary');sm.append(el('span','nm',t.toLocaleDateString('he-IL',{day:'numeric',month:'numeric'})+' · '+t.toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'})+(s.test?' · בדיקה':'')),
      el('span','cnt',ans.length+' תשובות · '+miss+' לא הובנו'));
    const body=el('div','secbody');body.style.gap='4px';
    s.items.forEach(x=>{if(x.t)return body.append(el('div','lg tech','⚙️ '+at(x)+x.r+(x.n>1?' ×'+x.n:'')));
      const r=el('div','lg'+(x.ok?'':' miss'));r.append(el('div','q',at(x)+x.q),el('div','h','🎤 '+(x.h||'(שקט)')),el('div','','➜ '+x.r+(x.v?' · '+x.v:'')));body.append(r)});
    d.append(sm,body);box.append(d)})}
function loadLogs(){const loc=localLogs();logSessions=loc;renderLog();
  if(!DB||!canLog)return;
  DB.collection('log').orderBy('at','desc').limit(40).get().then(s=>{const m=new Map(loc.map(x=>[x.id,x]));
    s.docs.forEach(d=>{const v=d.data();if(!v||!Array.isArray(v.items))return;const o=m.get(d.id);if(!o||o.items.length<=v.items.length)m.set(d.id,{id:d.id,at:v.at||0,test:!!v.test,items:v.items})});
    logSessions=[...m.values()].sort((x,y)=>y.at-x.at);renderLog();
    s.docs.slice(25).forEach(d=>DB.doc('log/'+d.id).delete().catch(()=>{}))}).catch(()=>{})}
$('adminBtn').onclick=()=>show('admin');
$('admBack').onclick=()=>{skipSpeech();show('home')};
$('admCopy').onclick=()=>{const t=Object.keys(NOTES).map(k=>k+'.mp3 | '+noteText(k)+' | '+NOTES[k]).join('\n');
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{$('admCopy').textContent='✓ הועתק'},()=>{$('admCopy').textContent='ההעתקה לא הצליחה'})};
let armed=null;
function twoStep(btn,label,act){btn.onclick=()=>{if(armed!==btn){armed=btn;btn.textContent='בטוח? לחיצה נוספת לאישור';setTimeout(()=>{if(armed===btn){armed=null;btn.textContent=label}},4000);return}
  armed=null;btn.textContent=label;act()}}
twoStep($('admReset'),'להחזיר את ההגדרות לברירת המחדל',()=>{applyCfg(null);saveCfg();renderAdmin()});
twoStep($('admLogClear'),'למחוק את היומן',()=>{const ids=logSessions.map(s=>s.id);try{localStorage.removeItem('bubbleLog')}catch(e){}
  if(DB&&canLog)ids.forEach(id=>DB.doc('log/'+id).delete().catch(()=>{}));LOG.items=[];logSessions=[];renderLog()});
twoStep($('admAlbum'),'לאפס אלבום ואבני חן',()=>{S.gems=0;S.book=[];store.save();$('admAlbum').textContent='✓ האלבום אופס'});
$('shareBtn').onclick=async()=>{
  const data={title:'ממלכת הבועות',text:'משחק מקלחת קסום בעברית, עם פיה שמדברת ומקשיבה 🧚‍♀️🫧',url:location.href};
  try{if(navigator.share){await navigator.share(data);return}}catch(e){if(e&&e.name==='AbortError')return}
  let msg='הקישור הועתק! אפשר להדביק בוואטסאפ';
  try{await navigator.clipboard.writeText(location.href)}catch(e){msg=location.href}
  const t=document.createElement('div');t.className='toast';t.textContent=msg;$('app').append(t);setTimeout(()=>t.remove(),3200);
};

/* ---------- painted scene ---------- */
const cv=$('sky'),cx=cv.getContext('2d');let W=0,H=0;
const stars=Array.from({length:90},()=>({x:Math.random(),y:Math.random()*.6,r:Math.random()*1.5+.4,p:Math.random()*6.28}));
const bubs=[],sparks=[];
function resize(){const d=Math.min(window.devicePixelRatio||1,2);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize);
function burst(fx,fy,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=1.5+Math.random()*4.5;
  sparks.push({x:fx*W,y:fy*H,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1.5,l:1,c:rnd(['#ffd76a','#ff8fc7','#7fe3ff','#ffffff'])})}}
function hill(base,amp,f,ph,col){cx.beginPath();cx.moveTo(0,H);for(let x=0;x<=W+12;x+=12)cx.lineTo(x,base-Math.sin(x/W*f+ph)*amp-Math.sin(x/W*f*2.3+ph*2)*amp*.35);cx.lineTo(W,H);cx.fillStyle=col;cx.fill()}
function tower(x,by,w,h,lit,roof){cx.fillStyle='#231349';cx.fillRect(x-w/2,by-h,w,h);
  cx.beginPath();cx.moveTo(x-w*.7,by-h);cx.lineTo(x,by-h-w*1.5);cx.lineTo(x+w*.7,by-h);cx.fillStyle=roof;cx.fill();
  cx.fillStyle=`rgba(255,221,130,${lit})`;for(let y=by-h+w*.5;y<by-w*.6;y+=w*1.15){cx.beginPath();cx.roundRect(x-w*.17,y,w*.34,w*.5,w*.17);cx.fill()}}
function star4(x,y,r){cx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.35:r;cx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}cx.fill()}
function draw(now){
  requestAnimationFrame(draw);if(!W)resize();if(!W)return;
  const t=now/1000,K=S.K,deco=K.deco||K.id;
  S.gloom+=(S.gloomTo-S.gloom)*.03;S.rainbow+=(S.rainbowTo-S.rainbow)*.03;
  const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,K.sky[0]);g.addColorStop(.55,K.sky[1]);g.addColorStop(1,K.sky[2]);
  cx.fillStyle=g;cx.fillRect(0,0,W,H);
  cx.fillStyle='#fff';for(const s of stars){cx.globalAlpha=.35+.65*Math.abs(Math.sin(t*1.3+s.p));cx.beginPath();cx.arc(s.x*W,s.y*H,s.r,0,6.28);cx.fill()}
  cx.globalAlpha=1;
  const mx=W*.2,my=H*.13,mr=Math.min(W,H)*.075,mg=cx.createRadialGradient(mx,my,mr*.4,mx,my,mr*3.2);
  mg.addColorStop(0,K.glow);mg.addColorStop(.3,K.glow+'55');mg.addColorStop(1,K.glow+'00');cx.fillStyle=mg;cx.fillRect(mx-mr*4,my-mr*4,mr*8,mr*8);
  cx.fillStyle='#fffdf2';cx.beginPath();cx.arc(mx,my,mr,0,6.28);cx.fill();
  const hy=H*.6;
  if(S.rainbow>.01){const R=Math.max(W*.62,H*.4);['#ff6b8a','#ffa64d','#ffe066','#7ddc8a','#6ec8ff','#b48cff'].forEach((c,i)=>{
    cx.beginPath();cx.arc(W/2,hy+R*.25,R-i*R*.045,Math.PI,Math.PI+Math.PI*S.rainbow);cx.strokeStyle=c;cx.globalAlpha=.75;cx.lineWidth=R*.045;cx.stroke()});cx.globalAlpha=1}
  hill(hy,H*.05,5,1+K.sky[0].length,K.hill[0]);
  const u=Math.min(W,H*.62)/420,bx=W*.58,lit=.95-S.gloom*.8,roof=K.sky[2];
  tower(bx-70*u,hy+10*u,34*u,120*u,lit,roof);tower(bx+70*u,hy+10*u,34*u,130*u,lit,roof);
  cx.fillStyle='#2a1756';cx.fillRect(bx-70*u,hy-55*u,140*u,70*u);
  tower(bx,hy+10*u,48*u,190*u,lit,roof);tower(bx-36*u,hy+10*u,24*u,95*u,lit,roof);tower(bx+36*u,hy+10*u,24*u,95*u,lit,roof);
  cx.fillStyle=`rgba(255,221,130,${lit})`;cx.beginPath();cx.roundRect(bx-13*u,hy-22*u,26*u,34*u,[13*u,13*u,0,0]);cx.fill();
  hill(H*.7,H*.045,4,2.4,K.hill[1]);
  if(deco==='forest')for(let i=0;i<6;i++){const x=W*(.06+i*.18),y=H*.72+Math.sin(i*2)*H*.02,r=(16+i%3*7)*u*1.4;
    cx.fillStyle='#e9f7ee';cx.fillRect(x-r*.16,y-r*.2,r*.32,r*1.1);cx.fillStyle=i%2?'#ff7fb0':'#7ff0d0';cx.shadowColor=cx.fillStyle;cx.shadowBlur=18*(1-S.gloom);
    cx.beginPath();cx.ellipse(x,y-r*.2,r,r*.62,0,Math.PI,0);cx.fill();cx.shadowBlur=0}
  if(deco==='ice')for(let i=0;i<7;i++){const x=W*(.04+i*.16),y=H*.74,h=(40+i%3*26)*u*1.3;cx.fillStyle=i%2?'#cfeeff':'#9fd0ff';cx.globalAlpha=.85;
    cx.beginPath();cx.moveTo(x-h*.22,y);cx.lineTo(x,y-h);cx.lineTo(x+h*.22,y);cx.fill();cx.globalAlpha=1}
  if(deco==='clouds'||deco==='sunset')for(let i=0;i<4;i++){const x=((i*.31+t*.008*(i+1))%1.3-.15)*W,y=H*(.2+i*.09),r=(26+i*6)*u*1.3;cx.fillStyle=K.glow;cx.globalAlpha=.5;
    for(const[dx,dy,q]of[[0,0,1],[r*.9,r*.15,.75],[-r*.9,r*.2,.7],[r*.3,-r*.5,.7]]){cx.beginPath();cx.arc(x+dx,y+dy,r*q,0,6.28);cx.fill()}cx.globalAlpha=1}
  if(deco==='stars'){const p=(t*.25)%1;cx.strokeStyle='#fff7c2';cx.lineWidth=2;cx.globalAlpha=1-p;cx.beginPath();cx.moveTo(W*(1-p*.6),H*p*.4);cx.lineTo(W*(1-p*.6)+50,H*p*.4-26);cx.stroke();cx.globalAlpha=1}
  hill(H*.86,H*.03,3,.6,'#120a30');
  cx.fillStyle=`rgba(70,72,84,${S.gloom*.72})`;cx.fillRect(0,0,W,H);
  if(Math.random()<S.foam*.5&&bubs.length<90)bubs.push({x:Math.random()*W,y:H+20,r:5+Math.random()*(S.foam>.5?20:11),v:.5+Math.random()*1.4,p:Math.random()*6.28});
  for(let i=bubs.length-1;i>=0;i--){const b=bubs[i];b.y-=b.v;b.x+=Math.sin(t*1.6+b.p)*.5;if(b.y<-30){bubs.splice(i,1);continue}
    cx.beginPath();cx.arc(b.x,b.y,b.r,0,6.28);cx.fillStyle=S.bubbleColor+'30';cx.fill();cx.strokeStyle=S.bubbleColor+'bb';cx.lineWidth=1.5;cx.stroke();
    cx.beginPath();cx.arc(b.x-b.r*.35,b.y-b.r*.35,b.r*.2,0,6.28);cx.fillStyle='#ffffffcc';cx.fill()}
  for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.x+=s.vx;s.y+=s.vy;s.vy+=.08;s.l-=.014;if(s.l<=0){sparks.splice(i,1);continue}
    cx.globalAlpha=s.l;cx.fillStyle=s.c;star4(s.x,s.y,7*s.l+2)}
  cx.globalAlpha=1;
  if(S.scrub){const p=Math.min(1,(now-S.scrub.st)/S.scrub.dur);$('prog').style.strokeDashoffset=295.3*(1-p);if(S.scrub.fx)S.scrub.fx(p)}
}
S.K=rnd(A.KINGDOMS);show('home');requestAnimationFrame(draw);
Promise.race([Promise.allSettled(S.caps),new Promise(r=>setTimeout(r,5000))]).then(()=>{S.ready=true;if($('home').hidden)status();else renderHome()});
/* outside Claude the game installs as an app, and its files are kept on the device */
if(!inArtifact&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
let installEv=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;$('installBtn').hidden=false});
$('installBtn').onclick=()=>{if(!installEv)return;installEv.prompt();installEv=null;$('installBtn').hidden=true};
})();
