/* shared by the tests: a small file server, and a browser page with fast clocks */
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..','..');
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',mp3:'audio/mpeg',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'};
function serve(){return new Promise(res=>{const s=http.createServer((q,r)=>{
  let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith(path.sep))f+='index.html';
  if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':TYPES[f.split('.').pop()]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  s.listen(0,'127.0.0.1',()=>res({url:'http://127.0.0.1:'+s.address().port+'/',close:()=>s.close()}))})}
/* speed: every timer runs this many times faster, so a ten-minute adventure takes seconds.
   clock: the washing timers (which read the clock) run faster too; leave it off where the test itself times things in real milliseconds */
async function open({speed=20,clock=false,init,viewport={width:400,height:800},scale=1}={}){
  const srv=await serve(),browser=await chromium.launch(),ctx=await browser.newContext({viewport,deviceScaleFactor:scale,serviceWorkers:'block'}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>m.type()==='error'&&!/Failed to load resource/.test(m.text())&&errors.push(m.text()));
  await page.addInitScript(([speed,clock])=>{const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,ms/speed,...a);delete window.speechSynthesis;
    if(clock){const pn=performance.now.bind(performance);performance.now=()=>pn()*speed}},[speed,clock]);
  if(init)await page.addInitScript(init);
  await page.goto(srv.url+'index.html');await page.waitForTimeout(500);
  return{page,errors,url:srv.url,close:async()=>{await browser.close();srv.close()}}}
let failed=0;
const ok=(c,m)=>{if(!c)failed++;console.log((c?'PASS ':'FAIL ')+m)};
const until=async(page,f,what,ms=20000)=>{const t0=Date.now();for(;;){const v=await f();if(v)return v;
  if(Date.now()-t0>ms){console.log('  (timed out waiting for '+what+' | fairy: '+await page.textContent('#bubble')+')');return null}await page.waitForTimeout(60)}};
const done=async(t)=>{ok(!t.errors.length,'no page errors'+(t.errors.length?': '+t.errors.join(' | '):''));await t.close();process.exit(failed?1:0)};
module.exports={open,ok,until,done,root};
