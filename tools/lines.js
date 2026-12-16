#!/usr/bin/env node
/* Lists what the fairy says in an adventure, and checks the adventure is complete.
   usage: node tools/lines.js <adventure id> [--missing] [--json]
     --missing  only the lines that have no recording yet
     --json     [{id, tag, text, file}] for the recording step (text in the girl's form, as it is recorded) */
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const dir=path.join(root,'adventures');
require(path.join(dir,'common.js'));global.STORY=globalThis.STORY;
for(const f of fs.readdirSync(dir).sort())if(f.endsWith('.js')&&f!=='common.js')require(path.join(dir,f));
const [id,...flags]=process.argv.slice(2),A=id&&STORY.get(id);
if(!A){console.error('usage: node tools/lines.js <adventure id> [--missing] [--json]\nadventures: '+STORY.list().map(p=>p.id).join(', '));process.exit(1)}
/* the story lines the game asks for by name; an adventure without one of them simply skips that sentence */
const NEED=['hello','ready','who','m1a','m1b','spell','gate_heard','gate','h1','hcol','h2','hmid','h3','h4','soap2_f','soap2_m','clean_f','clean_m','pot1','potq','potok','potmid','gift_f','gift_m'];
const girl=s=>s.replace(/\[([^|\]]*)\|[^\]]*\]/g,'$1').replace(/\{name\}/g,'גיבורה');
const rows=Object.keys(A.L).map(k=>{const [tag,text,folder]=A.L[k],file=folder+k+'.mp3';return{id:k,tag,text:girl(text),file,has:fs.existsSync(path.join(root,file))}});
const show=flags.includes('--missing')?rows.filter(r=>!r.has):rows;
if(flags.includes('--json'))console.log(JSON.stringify(show.map(({id,tag,text,file})=>({id,tag,text,file})),null,1));
else{show.forEach(r=>console.log((r.has?'  ':'✗ ')+r.id.padEnd(12)+('['+r.tag+']').padEnd(15)+r.text));
  console.log('\n'+A.title+': '+rows.length+' lines, '+rows.filter(r=>!r.has).length+' without a recording')}
const problems=[];
NEED.filter(k=>!A.L[k]).forEach(k=>problems.push('story line "'+k+'" is missing'));
if(A.KINGDOMS.length<1)problems.push('KINGDOMS needs at least one place');
if(A.VILLAINS.length<1)problems.push('VILLAINS needs at least one villain');
if(A.CREATURES.length<3)problems.push('CREATURES needs at least three');
if(A.COLORS.length<3)problems.push('COLORS needs at least three');
if(A.POTION.length<3)problems.push('POTION needs at least three');
if(A.TREASURES.length<1)problems.push('TREASURES needs at least one');
A.CREATURES.forEach(c=>{if(!c.keys||!c.keys.length)problems.push('creature "'+c.name+'" has no keys (the words that choose it)')});
A.KINGDOMS.forEach(k=>{if(!k.id||!k.sky||k.sky.length!==3||!k.hill||k.hill.length!==2||!k.glow)problems.push('kingdom "'+k.name+'" needs id, sky (3 colours), hill (2 colours) and glow')});
if(problems.length){console.error('\nProblems:\n - '+problems.join('\n - '));process.exit(2)}
