#!/usr/bin/env node
/* Builds the one-file page that is published as the Claude artifact.
   usage: node tools/build-artifact.js <out.html> [link to the artifact]
   The page skeleton (doctype, html, head, body) is dropped because the artifact adds its own, and every local script is put inline.
   The audio files are published next to the page as they are (see CLAUDE.md). */
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const [out,link]=process.argv.slice(2);
if(!out){console.error('usage: node tools/build-artifact.js <out.html> [artifact link]');process.exit(1)}
let h=fs.readFileSync(path.join(root,'index.html'),'utf8');
h=h.replace(/<!doctype[^>]*>\s*/i,'').replace(/<\/?(html|head|body)[^>]*>\s*/gi,'').replace(/<meta charset[^>]*>\s*/,'')
  .replace(/<meta name="viewport"[^>]*>\s*/,'').replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*/g,'');
let n=0;
h=h.replace(/<script src="([^"]+)"><\/script>/g,(m,src)=>{n++;return'<script>\n'+fs.readFileSync(path.join(root,src),'utf8').replace(/<\/script/g,'<\\/script')+'\n</script>'});
/* the link lets the page offer "copy the link" when it was opened somewhere that cannot listen */
if(link)h=h.replace('<div id="app">','<script>window.GAME_LINK='+JSON.stringify(link)+'</script>\n<div id="app">');
fs.writeFileSync(out,h);
console.log('wrote '+out+' ('+Math.round(h.length/1024)+' KB, '+n+' scripts inlined)');
