const {chromium}=require('playwright-core'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling']});
try{
let p=await b.newPage({viewport:{width:1024,height:512}});
p.on('pageerror',e=>console.log(e.stack));p.on('console',m=>console.log(m.text().slice(0,1300)));
console.log(await p.evaluate(()=>{let g=document.createElement('canvas').getContext('webgl2');return g?.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));
if(process.argv[2]=='gpu')return;
await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',r=>r.fulfill({path:'node_modules/three/build/'+r.request().url().split('/').pop(),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
await p.goto(require('url').pathToFileURL(process.cwd()+'/macau-night.html').href+'?render=1&w='+(process.env.W||2048));
await p.waitForFunction(()=>window.ready,null,{timeout:20000});
let frame=async t=>Buffer.from(await p.evaluate(t=>{let canvas=document.querySelector('canvas')
let fade=Math.max(0,Math.min(1,(t-15)*2,(23.7-t)*2))
let samples=fade>0?6:1
if(samples===1)renderJourney(t)
else{
 let a=window.acc||(window.acc=document.createElement('canvas'))
 if(a.width!==canvas.width){a.width=canvas.width;a.height=canvas.height}
 let g=a.getContext('2d',{alpha:false})
 for(let i=0;i<samples;i++){
  renderJourney(t+fade*((i+.5)/samples-.5)/43)
  g.globalAlpha=1/(i+1);g.drawImage(canvas,0,0)
 }
 canvas=a
}
return canvas.toDataURL().split(',')[1]},t),'base64');
let start=Date.now(),a=await frame(0),d=await frame(3.75);
if(!a.equals(await frame(0))||!d.equals(await frame(3.75)))throw Error('nonrepeatable');
console.log('start + random seek OK',Date.now()-start);
if(process.argv[2]!='film'){
fs.mkdirSync('audit/ride',{recursive:true});
for(let t of (process.env.TIMES||Array.from({length:33},(_,i)=>i).join(',')).split(','))fs.writeFileSync('audit/ride/t'+t+'.png',await frame(+t));return}
let f=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','png','-i','-','-vf','scale=1024:512:flags=lanczos:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-profile:v','high','-crf','15','-movflags','+faststart','macau-crossing.mp4'],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<960;i++){if(!f.stdin.write(await frame(i/30)))await once(f.stdin,'drain');if(i%30==0)console.log(i,(Date.now()-start)/1000)}
f.stdin.end();console.log('ffmpeg',await once(f,'exit'));
}finally{await b.close()}
})()
