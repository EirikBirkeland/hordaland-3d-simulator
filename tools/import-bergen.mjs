import {railSurfaces} from './bergen-rail.mjs'
// Run from Hordaland with node tools/import-bergen.mjs [path to bergen-modern/public].
// Snapshot the geometry builders and their data. Exclude the player, UI,
// live editing, renderer and game logic. Use Vestland's Three.js throughout.
import {createRequire} from 'node:module'
import {existsSync,readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
const host=resolve(process.env.VESTLAND||'.')
const {build}=createRequire(join(host,'package.json'))('esbuild')
const source=resolve(process.argv[2]||join(host,'../bergen/bergen-modern/public'))
const dest=resolve(process.argv[3]||join(host,'public/bergen-preview'))
const raw=readFileSync(join(source,'main.js'),'utf8').split('\n')
const block=(start,end)=>raw.slice(start-1,end).join('\n')
const meta=JSON.parse(readFileSync(join(source,'data/meta.json')))
if(meta.origin.E!==-31245||meta.origin.N!==6733298||meta.depth!==8150||
 !block(124,124).includes('const facades =')||!block(640,640).includes('await varyHomes')||
 !block(967,967).includes('const harbourDetail'))throw Error('Review Bergen projection or builder sections before updating the snapshot')
const compressed=[]
for(const dir of ['bergen','data','centrum','danmarksplass']){
 mkdirSync(join(dest,dir),{recursive:true})
 for(const name of readdirSync(join(source,dir))){
  if(!/\.(json|bin)(\.gz)?$/.test(name)&&name!=='ground.png')continue
  if(['buildings.json','paths.bin.gz'].includes(name)&&dir==='data')continue
  const file=dir+'/'+name
  if(name.endsWith('.gz'))compressed.push('/'+file.slice(0,-3))
  // Vestland's server serves .bin verbatim. Decode each packed response in the client.
  // Preserve the fitted Kronstad packets when refreshing the matching base snapshot.
  if(file==='bergen/live.json' && existsSync(join(dest,file))){
   const old=JSON.parse(readFileSync(join(dest,file)))
   const updated=JSON.parse(readFileSync(join(source,file)))
   for(const [id,entry] of Object.entries(old.harbourDetail||{})){
    if(/^hskc[0-9]{3}$/.test(id)&&existsSync(join(dest,'bergen','harbour-'+id+'.bin'))){
     updated.harbourDetail[id]=entry
    }
   }
   writeFileSync(join(dest,file),JSON.stringify(updated))
   continue
  }
  copyFileSync(join(source,file),join(dest,file.replace(/\.gz$/,'.bin')))
 }
}
const banner=`const packed = new Set(${JSON.stringify(compressed)});
async function cityFetch(path){
 const gzip=packed.has(path);
 const r=await globalThis.fetch('/public/bergen-preview'+path+(gzip?'.bin':''));
 if(!r.ok)throw Error('Bergen snapshot '+path+' '+r.status);
 return gzip?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))):r;
}`
const code=[
 block(1,2),block(4,8),block(10,10),block(12,12),block(16,16),block(20,22),block(25,26),
 'export async function buildCity(scene,renderer,blend){',
 'const camera=new THREE.PerspectiveCamera(), csm=null;',
 'function binary(url,Type){return fetch(url).then(r=>r.arrayBuffer()).then(b=>new Type(b))}',
 block(59,81).replace("binary('/data/paths.bin', Float32Array)",'null'),
 'const versions=await fetch("/bergen/live.json").then(r=>r.json());',
 'async function revisions(){return versions}',
 block(124,150),
 block(154,292).replace('/data/ground.png','/public/bergen-preview/data/ground.png')
  .replace('(modelMatrix * vec4(position, 1.0)).xz','position.xz')
  .replace('const terrainTiles = [];',`
   terrainMaterial.onBeforeCompile=shader=>{addGroundDetail(shader);clipPassage(shader)};
   for(let j=0;j<gridRows;j++)for(let i=0;i<gridCount;i++){
    const edge=cell*Math.min(i,j,gridCount-1-i,gridRows-1-j);
    if(edge<70)heights[j*gridCount+i]=blend(-half+cell*i,-half+cell*j,heights[j*gridCount+i],edge);
   }
   const terrainTiles = [];`),
 'const cityTiles=[];',
 block(366,467),block(504,504),block(508,522),block(539,620),
 block(633,634),block(639,640),block(643,644),
 block(953,967).replaceAll('shadowRangeChanged = true;', ''),
 `await Promise.all([christie.refresh(),haukeland.refresh(),portalen.refresh()]);
 aarstad.sync(versions.aarstad);
 kronstadDetail.sync(versions.kronstadDetail);
 harbourDetail.sync(versions.harbourDetail);
 const treeStreamer=enablePark(scene,treeData);
  if (new URLSearchParams(globalThis.location?.search).get('tour') === 'vbig') scene.userData.syncBergen = harbourDetail.sync;
 const layers=[christie,haukeland,portalen,aarstad,facades,kronstad,arstadHomes,krohnsminde,lakeart,harbour,harbourDetail,kronstadDetail];
 return {groundAt,roadAt:district.road,bridgeAt:district.bridge,deckAt:district.deckAt,
   platformAt:district.platformY,passageAt:passage.floor,slabAt:facadeSites.corrections.floorY,update(eye,range,viewCamera){
   camera.far=range; camera.position.copy(eye);
   terrain.update(eye);
   for(const m of cityTiles)m.visible=m.geometry.boundingBox.distanceToPoint(eye)<range;
   square.root.visible=eye.distanceToSquared(square.root.position)<1700**2;
   trees.update(eye,range);streets.update(eye,range);
   district.update(eye,range);
   treeStreamer.update(eye,viewCamera);
   for(const layer of layers)layer.update(eye);
  },dispose(){
   treeStreamer.dispose();
   detail.dispose();
   for(const tile of terrainTiles)for(const g of [tile.near,tile.mid,tile.coarse])if(g&&g!==tile.far.geometry)g.dispose();
  }};
 }`
].join('\n')
// Capture the geometry at construction time, before district meshes are
// batched. The motorway is a separate layer above the old bridge.
function bridgeContacts(source){
 const inject=(match,code)=>{
  if(!source.includes(match))throw Error('Review Bergen bridge builder before updating the snapshot')
  source=source.replace(match,code)
 }
 inject('const groups=[],floor=[];', 'const groups=[],floor=[],motorway=[],rails=[];')
 inject('const p=h=>r(a,o,h),q=h=>r(b,o,h);', '$& rails.push([p(0),q(0)]);')
 inject('if(walkable)floor.push','if(walkable)(walkable==="motorway"?motorway:floor).push')
 inject('0x55595d,false,3.35,-1.675','0x55595d,"motorway",3.35,-1.675')
 inject('ctx.registerBridge(floor);', '$& ctx.root.userData.rideBridge={motorway,rails};')
 return source
}
const result=await build({stdin:{contents:code,resolveDir:source},bundle:true,format:'esm',
 platform:'browser',write:false,treeShaking:true,banner:{js:banner},
 plugins:[{name:'host-three',setup(b){
  b.onLoad({filter:/\/centrum\/bridges\.js$/},({path})=>({contents:bridgeContacts(readFileSync(path,'utf8')),loader:'js'}))
  b.onResolve({filter:/^three$/},()=>({path:'/vendor/three/three.module.js',external:true}))}}]})
// The bundled district and forest are generated upstream. Keep Vestland's
// park module separate and fail before writing a scene if any hook moves.
function parkHooks(scene){
 scene=railSurfaces(scene)
 scene=scene.replace("const limit = typeof range === \"function\" ? range(id) : range;","const limit = file.startsWith(\"harbour-hsfill\") ? Infinity : typeof range === \"function\" ? range(id) : range;")
 const patch=(match,replacement)=>{
  if(scene.indexOf(match)<0 || scene.indexOf(match)!==scene.lastIndexOf(match))
   throw Error('Review Bergen park hook before updating snapshot: '+match)
  scene=scene.replace(match,()=>replacement)
 }
 const after=(match,line)=>patch(match,match+'\n'+line)
 // Bjørnsons gate bysykkel 646 shares its posts and paving with Portalen.
 for (const [from, to] of [
  [
    "  function bicycle(u, v2, yaw, tint, lower2) {\n    begin(u, v2, yaw, 0.01);",
    "  function bicycle(u, v2, yaw, tint, lower2, onGranite = false) {\n    begin(u, v2, yaw, 0.01);\n    if (onGranite) {\n      // Portalen 17 follows the terrain triangles with a 42 mm granite cap.\n      const contact = d => ground(...offset8(u, v2, yaw, d, 0)) + 0.042;\n      const f = contact(0.52), r = contact(-0.52);\n      place2.setPosition(u, (f + r) / 2, v2);\n      place2.multiply(new THREE125.Matrix4().makeRotationZ(Math.atan2(f - r, 1.04)));\n    }"
  ],
  [
    "  function rack(x2, z2, a, count, dock, parked) {",
    "  function rack(x2, z2, a, count, dock, parked, plazaSide = false) {"
  ],
  [
    "        const [bx, bz] = offset8(u, v2, facing, dock ? -0.8 : 0, dock ? 0 : 0.116);\n        bicycle(bx, bz, facing, dock ? 1812383 : pick([9845800, 3362151, 3163189]), dock);",
    "        // Dock 646 shares a single line of posts with Portalen 18. Park on\n        // the same granite strip, axles at 0.477 m and 1.517 m from the posts.\n        const [bx, bz] = offset8(u, v2, facing, plazaSide ? 0.997 : dock ? -0.8 : 0, dock ? 0 : 0.116);\n        bicycle(bx, bz, plazaSide ? facing + Math.PI : facing, dock ? 1812383 : pick([9845800, 3362151, 3163189]), dock, plazaSide);"
  ],
  [
    "    block(...offset8(x2, z2, a, 0, dock ? 0.75 : 0), spacing * count, 1.61, 0.9, a);",
    "    if (plazaSide) {\n      // Include the two northwest bays supplied by Portalen. Keep the roadway clear.\n      block(...offset8(x2, z2, a, -spacing, -0.87), spacing * (count + 2), 2.06, 0.9, a);\n    } else {\n      block(...offset8(x2, z2, a, 0, dock ? 0.75 : 0), spacing * count, 1.61, 0.9, a);\n    }"
  ],
  [
    "  rack(-72.93, 1174.75, -0.838, 9, true, [2, 6]);",
    "  rack(-72.93, 1174.75, -0.838, 9, true, [2, 6], true);"
  ]
]) patch(from, to)
 patch('[nygardspark, 2450, null]', '[parkBuilder(nygardspark), 2450, null]')
 after('  let lastX = Infinity, lastZ = Infinity;',
       '  scene.userData.bergenForest = {tileList,grid:grid2,cell:TRUNK_CELL,key:key3,pick,leaf:LEAFY,spruce:SPRUCE};')
 after('    const [leaves] = style.meshes;',
       "    if (scene.userData.bergenForest) scene.userData.bergenForest[spruce?'sprayS':'sprayL']={leaves,trees:trees2};")
 after('      leaves.setMatrixAt(k, place2(tree));',
       '      if(tree.regionalHidden) leaves.instanceMatrix.array[k*16+13] -= 5000;')
 after('          mesh2.setMatrixAt(k, m.scale(scale.set(width, 1 - 0.42 * detailWeight, width)));',
       '          if(tree.regionalHidden) mesh2.instanceMatrix.array[k*16+13] -= 5000;')
 for(const [from,to] of [["        root.add(mesh2);\n        current.set(id, mesh2);", "        root.add(mesh2);\n        if(file.startsWith('harbour-hsfill')) hide(scene,fillIds[id-831001]);\n        current.set(id, mesh2);"], ["if (area2.loaded && !area2.busy && d >", "if (!id.startsWith(\"hsfill\") && area2.loaded && !area2.busy && d >"], ["        mesh2.userData.shoreline = [", "        mesh2.userData.shellLayer = name;\n        mesh2.userData.shoreline = ["], ["    ...facadeSites.rebuiltHomes,", "    ...[972906189, 972906190, 984887703, 972906146, 972906192, 984887354, 972906142, 972906191, 972906188, 972906186, 984887733, 984887601, 972906193, 972906195, 984886119, 972906144, 984887015, 972906139, 984886838, 972906150, 972906187, 984886890, 972906194, 637086205, 972906143, 984887772, 972906201, 972906137, 984886877, 984887179, 972906196, 972906202, 675890622, 984886185, 972387495, 972906197, 984886796, 984887652, 984886237, 984887507, 984887651, 984887365, 972906140, 403152966, 984887412, 972906151, 984886449, 972906198, 984886326, 972906203, 403153295, 972906200, 403152968, 972387492, 972387500, 984887318, 984886879, 984887708, 984887091, 972387499, 984886197, 984886659, 984886886, 972387490, 972387493, 984887663, 972906204, 984887018, 984887438, 984886984, 984886794, 972906208, 972906152, 984886850, 972387498, 972906209, 984886946, 972387489, 984886714, 972906205, 984887165, 972906206, 984886081, 984886439, 403153293, 984887129, 972387491, 637086206, 972906154, 984886287, 984887669, 972906159, 972906213, 972906153, 972906173, 403152967, 984887582, 984886736, 972387488, 972906160, 972906216, 984886101, 984886777, 972906212, 984887484, 984887294, 672957788, 984887685, 972906211, 984886430, 972906172, 984887654, 972385417, 984887099, 972385418, 972906162, 637086207, 972906214, 984886941, 984887444, 972906174, 984887705, 984887760, 637086200, 972906156, 972906157, 984886115, 984887559, 672957790, 984886963, 984887351, 984887240, 984886463, 672957791, 984886186, 984886108, 637086196, 972906169, 984886398, 672957787, 637086201, 984887101, 637086203, 972906181, 984887389, 637086195, 984887315, 672957797, 637086199, 984887628, 637086204, 655585390, 984886919, 984886900, 672957814, 672957810, 637086198, 672957811, 972906184, 672957801, 984886166, 637086192, 672957813, 672957812, 672957815, 637086191, 637086193, 984887514, 672957800, 984886550, 672957809, 637086190, 672957819, 672957818, 672957821, 672957820, 672957822, 672957807, 672957823, 672957806, 672957805, 672957804, 672957803, 672957802, 984886377, 984887119, 672766835, 984887221, 984886150, 672766836, 672766837, 672957855, 672957856, 672766838, 672957828, 637086184, 672766839, 984887203, 672766840, 672957857, 984887021, 984887757, 672957826, 672766844, 984887422, 672957858, 672957824, 672766843, 984886811, 672766842, 637086185, 672766841, 984886601, 984887180, 984886481, 672766845, 672957859, 984886617, 672766846, 672766847, 637086186, 672957860, 672766848, 984887215, 984887237, 672766849, 984887397, 672766850, 984887323, 637086187, 984887526, 984887344, 984887061, 984886671, 984886688, 984886317],\n    ...facadeSites.rebuiltHomes,"]])patch(from,to)
 for(const [from,to] of [["        root.add(mesh2);\n        if(file.startsWith('harbour-hsfill'))", "        root.add(mesh2);\n        if(file.startsWith('harbour-hssollien'))replaceSollien(scene,sollienIds[id-852001]);\n        if(file.startsWith('harbour-hsfill'))"], ["const limit = file.startsWith(\"harbour-hsfill\") ? Infinity", "const limit = (file.startsWith(\"harbour-hsfill\") || file.startsWith(\"harbour-hssollien\")) ? Infinity"], ["if (!id.startsWith(\"hsfill\") && area2.loaded", "if (!id.startsWith(\"hsfill\") && !id.startsWith(\"hssollien\") && area2.loaded"], ["const surveyedHomes = /* @__PURE__ */ new Set([", "const surveyedHomes = /* @__PURE__ */ new Set([\n    ...sollienIds,"]])patch(from,to)
 for(const [from,to] of [["        root.add(mesh2);\n        if(file.startsWith('harbour-hssollien'))", "        root.add(mesh2);\n        if(file.startsWith('harbour-hskc'))scene.userData.kronstad.install(file.slice(8),mesh2);\n        if(file.startsWith('harbour-hssollien'))"], ["if (!id.startsWith(\"hsfill\") &&", "if (!id.startsWith(\"hskc\") && !id.startsWith(\"hsfill\") &&"], ["      const limit = (file.startsWith(\"harbour-hsfill\")", "      if(file.startsWith('harbour-hskc'))continue;\n      const limit = (file.startsWith(\"harbour-hsfill\")"], ["  harbourDetail.sync(versions.harbourDetail);", "  bindKronstad(scene,versions.harbourDetail,harbourDetail.sync);\n  harbourDetail.sync(versions.harbourDetail);"]])patch(from,to)
 return "import {bindKronstad} from './kronstad-progress.js';\n"+"import {hide as replaceSollien,ids as sollienIds} from './sollien-shell.js';\n"+"import {hide,shellRanges,fillIds} from './hide.js';\n"+"import {parkBuilder,enablePark} from './nygarden.js';\n"+scene
}
writeFileSync(join(dest,'scene.js'),parkHooks(result.outputFiles[0].text.replaceAll(/\bfetch\(/g,'cityFetch(').replace('globalThis.cityFetch(','globalThis.fetch(')))
copyFileSync(join(source,'../node_modules/three/LICENSE'),join(dest,'THREE-LICENSE.md'))
console.log('Bergen snapshot:',compressed.length,'compressed assets',meta.attribution)
