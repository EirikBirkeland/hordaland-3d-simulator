import {build} from 'esbuild'
import fs from 'node:fs'
import {resolve} from 'node:path'
import {tracks,radioTracks} from '../src/playlist.js'

const options={write:false,format:'iife',bundle:true,minify:true}
const {outputFiles:[{text}]}=await build({...options,entryPoints:['src/app.js'],
 // The imported city uses the host's root-relative Three.js URL.
 plugins:[{name:'host-three',setup(b){
  b.onResolve({filter:/^\/vendor\/three\/three\.module\.js$/},()=>({path:resolve('vendor/three/three.module.js')}))
 }}]
})
const city='public/bergen-preview'
const atlas=await build({...options,entryPoints:[city+'/trees/atlas.js']})
let html=fs.readFileSync('index.html','utf8')
for(const path of ['style.css','src/fjord/guide-style.css']){
 html=html.replace('<link rel="stylesheet" href="'+path+'">',()=>'<style>'+fs.readFileSync(path)+'</style>')
}
const license=fs.readFileSync('vendor/three/LICENSE','utf8')
html=html.replace('</head>',()=>'<!-- Three.js\n'+license+'-->\n</head>')
const parts=html.split('<script type="module" src="src/app.js"></script>')
if(parts.length!==2)throw new Error('Cannot locate app entry point in index.html')

// The soundtrack alone can exceed V8's maximum string length. Write one
// asset at a time and keep audio and texture bytes out of the JS parser.
fs.mkdirSync('dist',{recursive:true})
const dest='dist/Hordaland.html',tmp=dest+'.'+process.pid+'.tmp'
const fd=fs.openSync(tmp,'wx')
const write=s=>fs.writeFileSync(fd,s)
function binary(file,mime,id,bytes=fs.readFileSync(file)){
 write('<script type="'+mime+'" id="'+id+'">')
 write(bytes.toString('base64'))
 write('</script>\n')
}
try{
 try{
  write(parts[0])
  for(const name of fs.readdirSync('public/skin').sort()){
   if(name.endsWith('.bin'))binary('public/skin/'+name,'application/octet-stream','skin-'+name.slice(0,-4))
  }
  for(const name of fs.readdirSync(city,{recursive:true}).sort()){
   if(/\.(bin|json|jpg|png)$/.test(name))binary(city+'/'+name,'application/octet-stream','bergen-'+name.replaceAll('\\','/'))
  }
  // The module worker runs separately and needs its own bundled dependencies.
  binary(city+'/trees/atlas.js','application/octet-stream','bergen-trees/atlas.js',Buffer.from(atlas.outputFiles[0].contents))
  // Direct ride links may start playback as soon as the app boots.
  for(const [id] of [...tracks,...radioTracks])binary('public/music/'+id+'.mp3','audio/mpeg','clip-'+id)
  write('<script>globalThis.__pack={}</script>\n')
  for(const dir of ['research','public/data','public/loading'])for(const name of fs.readdirSync(dir).sort()){
   const file=dir+'/'+name
   const ext=name.split('.').pop()
   if(!['json','jpg','png'].includes(ext))continue
   const payload=ext==='json'?fs.readFileSync(file,'utf8'):'data:image/'+(ext==='jpg'?'jpeg':'png')+';base64,'+fs.readFileSync(file).toString('base64')
   const data=JSON.stringify(payload).replace(/</g,'\\u003c')
   write('<script>globalThis.__pack['+JSON.stringify(file)+']=')
   write(ext==='json'?'JSON.parse('+data+')':data)
   write('</script>\n')
  }
  write('<script>'+text.replace(/<\/script/gi,'<\\/script')+'\n</script>')
  write(parts[1])
 }finally{fs.closeSync(fd)}
 fs.renameSync(tmp,dest)
}catch(e){
 fs.rmSync(tmp,{force:true})
 throw e
}
