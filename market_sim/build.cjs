// Outputs one portable HTML, including artwork, notices, app and the data archive.
const fs=require('node:fs')
const path=require('node:path')
const esbuild=require('esbuild')
const root=__dirname
const read=file=>fs.readFileSync(path.join(root,file))
const bundle=(entry,extra={})=>esbuild.buildSync({
  absWorkingDir:root,entryPoints:['src/'+entry],bundle:true,minify:true,charset:'utf8',
  legalComments:'inline',write:false,target:['chrome109','firefox116','safari16.4'],...extra
}).outputFiles[0].text
const base=read('src/page.html.in').toString()
const css=bundle('style.css',{loader:{'.webp':'dataurl'}})
const js=bundle('app.mjs',{format:'iife'})
if(/<\/script/i.test(js)||/<\/style/i.test(css))throw Error('Unsafe inline bundle delimiters')
const content={CODE:js,CSS:css,TAPE:read('data/tape.json.gz').toString('base64'),
  NOTICES:read('data/NOTICES.txt').toString().replaceAll('\r\n','\n').replaceAll('&','&amp;').replaceAll('<','&lt;')}
const out=base.replace(/<!--@([A-Z]+)-->/g,(_,k)=>{
  if(!Object.hasOwn(content,k))throw Error('Unknown include '+k)
  return content[k]
})
fs.writeFileSync(path.join(root,'index.html'),out)
console.log('market_sim/index.html · '+(Buffer.byteLength(out)/1048576).toFixed(2)+' MiB · standalone')
