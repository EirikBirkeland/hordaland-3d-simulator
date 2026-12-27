// From the project root, with esbuild installed, run node tools/vessels.mjs
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {assemble,vessels} from '../src/sub/assemble.js'
import {modelGLB} from './export.mjs'
export async function output(build){
 mkdirSync('dist/Hordaland-vessels',{recursive:true})
 for(const spec of vessels){
  const model=assemble(spec)
  const glb=modelGLB(model,model.name,'exterior')
  const path=spec.id==='masfjord'?'dist/DS-Masfjord.glb':'dist/Hordaland-vessels/'+spec.name+'.glb'
  writeFileSync(path,glb)
  console.log(path,glb.length,'bytes')
 }
 const {outputFiles:[{text}]}=await build({entryPoints:['src/sub/studio.js'],write:false,format:'iife',bundle:true,minify:true})
 const html=readFileSync('vessels.html','utf8').replace('<script type="module" src="src/sub/studio.js"></script>',()=>'<script>'+text.replace(/<\/script/gi,'<\\/script')+'</script>')
 const license=readFileSync('vendor/three/LICENSE','utf8')
 writeFileSync('dist/Hordaland-vessels.html',html.replace('</head>',()=>'<!-- Three.js\n'+license+'-->\n</head>'))
}
if(process.argv[1]?.endsWith('/vessels.mjs'))await output((await import('esbuild')).build)
