import test from 'node:test'
import assert from 'node:assert/strict'
import * as kelp from '../src/models/kelp.js'
import * as wrack from '../src/models/wrack.js'

// Nominal size (metres), horizontal cut as a fraction of size, and allowed
// number of separate contours. A curled blade can intersect a cut twice.
const profiles={
 oarweed:        [1.71,.70,5,16],
 'forest-kelp':  [2.79,.70,7,18],
 'sugar-kelp':   [2.06,.40,1,2],
 eelgrass:       [ .84,.30,20,50],
 bladderwrack:   [ .51,.50,6,42],
 dulse:          [ .35,.60,8,48],
 'knotted-wrack':[1.10,.50,6,48],
 'toothed-wrack':[ .56,.75,12,36],
 'winged-kelp':  [1.80,.40,1,2],
 'irish-moss':   [ .18,.65,15,48]
}
const budgets={low:900,medium:5_000,high:20_000,master:350_000}
const blades={oarweed:7,'forest-kelp':9,'sugar-kelp':1,'winged-kelp':1}

// UVs encode a separate strip per blade. Both margins and most of the
// blade's length must survive even when the low mesh shares its basal seam.
function checkBlades(uv,expected,label){
 assert.equal(uv?.itemSize,2,label+' blade coordinates')
 const strips=new Map()
 for(let i=0;i<uv.count;i++){
  const s=uv.getX(i),t=uv.getY(i)
  if(s===0&&t===0)continue
  const tag=Math.round(s/4),u=s-4*tag
  if(tag<1||Math.abs(u)>1||t<0||t>1)assert.fail(`${label} invalid UV at ${i}: ${s}, ${t}`)
  if(!strips.has(tag))strips.set(tag,{left:1,right:-1,base:1,tip:0})
  const strip=strips.get(tag)
  strip.left=Math.min(strip.left,u)
  strip.right=Math.max(strip.right,u)
  strip.base=Math.min(strip.base,t)
  strip.tip=Math.max(strip.tip,t)
 }
 const full=[...strips.values()].filter(s=>s.left<-.9&&s.right>.9&&s.base<.15&&s.tip>.9)
 assert.ok(full.length>=expected,`${label} has ${full.length} complete blade strips, expected at least ${expected}`)
}

// Each triangle crossing the plane joins two cut edges. Count the connected
// contours by shared edge index so touching but distinct leaves stay separate.
function contours(g,height){
 const p=g.attributes.position,f=g.index.array,links=new Map()
 const above=i=>p.getY(i)>height
 const edge=(a,b)=>Math.min(a,b)*p.count+Math.max(a,b)
 function root(i){
  if(!links.has(i))links.set(i,i)
  while(links.get(i)!==i)i=links.get(i)
  return i
 }
 function join(a,b,c){
  links.set(root(edge(a,b)),root(edge(a,c)))
 }
 for(let i=0;i<f.length;i+=3){
  const a=f[i],b=f[i+1],c=f[i+2]
  if(above(a)===above(b)){
   if(above(a)!==above(c))join(c,a,b)
  }else if(above(a)===above(c))join(b,a,c)
  else join(a,b,c)
 }
 let count=0
 for(const [i,parent] of links)if(i===parent)count++
 return count
}

// For the single, continuous sugar kelp blade each real perforation
// reduces the Euler characteristic by one on a sheet or two on a shell.
function checkPerforations(g,level){
 const {position:p,uv}=g.attributes,faces=g.index.array,edges=new Set()
 let vertices=0,triangles=0
 for(let i=0;i<p.count;i++)if(uv.getX(i)>0)vertices++
 for(let i=0;i<faces.length;i+=3){
  if(uv.getX(faces[i])===0)continue
  triangles++
  for(let j=0;j<3;j++){
   const a=faces[i+j],b=faces[i+(j+1)%3]
   if(!edges.delete(b*p.count+a))edges.add(a*p.count+b)
  }
 }
 const euler=vertices-(triangles+edges.size)/2
 const master=level==='master'
 if(master)assert.equal(edges.size,0,'front, underside and cut rims form a closed shell')
 assert.ok(1-euler/(master?2:1)>=3,'missing through-holes at '+level)
}

// At the midline, front and back carry matching growth coordinates.
function checkThickness({attributes:{position:p,uv}}){
 const samples=new Map()
 let lo=Infinity,hi=0
 for(let i=0;i<uv.count;i++){
  const t=uv.getY(i)
  if(uv.getX(i)!==4||t<.1||t>.9)continue
  if(!samples.has(t)){samples.set(t,i);continue}
  const j=samples.get(t)
  const d=Math.hypot(p.getX(i)-p.getX(j),p.getY(i)-p.getY(j),p.getZ(i)-p.getZ(j))
  lo=Math.min(lo,d)
  hi=Math.max(hi,d)
 }
 assert.ok(lo>.0003&&hi<.006&&hi>1.3*lo,'thin, uneven sugar kelp lamina')
}

function pigment(id,color,label){
 let r=0,g=0,b=0
 for(let i=0;i<color.count;i++){
  r+=color.getX(i)
  g+=color.getY(i)
  b+=color.getZ(i)
 }
 if(id==='eelgrass')assert.ok(g>r&&r>b,label+' green leaves')
 else if(id==='dulse'||id==='irish-moss')assert.ok(r>b&&b>g,label+' red algae')
 else assert.ok(r>g&&g>b,label+' brown algae')
}

for(const id of Object.keys(profiles)){
 test(id+' retains its shape and pigments across detail levels',()=>{
  const model=kelp.ids.includes(id)?kelp:wrack
  const [size,cut,minContours,maxContours]=profiles[id]
  let previous=0
  for(const [level,budget] of Object.entries(budgets)){
   const label=id+' '+level,group=model.build(id,level)
   assert.equal(group.userData.size,size,label+' nominal size')
   assert.equal(group.children.length,1,label+' single draw')
   const g=group.children[0].geometry
   const {position,normal,color}=g.attributes
   for(const a of [position,normal,color])assert.equal(a?.itemSize,3,label)
   for(const [name,attr] of Object.entries(g.attributes)){
    assert.equal(attr.count,position.count,label+' '+name)
    assert.ok(attr.array.every(Number.isFinite),label+' non-finite '+name)
   }
   assert.ok(g.index.array.every(i=>i>=0&&i<position.count),label+' invalid index')
   const triangles=g.index.count/3
   // Forest kelp has both a two-sided crown and growth along the stipe.
   const limit=id==='forest-kelp'&&level==='master'?450_000:budget
   assert.ok(Number.isInteger(triangles)&&triangles>previous&&triangles<=limit,
    `${label} has ${triangles} triangles, expected >${previous} and <=${limit}`)
   if(level==='master')assert.ok(triangles>=30_000,label+' close detail')
   previous=triangles

   g.computeBoundingBox()
   const {min,max}=g.boundingBox
   assert.ok(Math.abs(min.y)<size*.01,label+' root at substrate')
   assert.ok(max.y>size*.70&&max.y<size*1.25,label+' height')
   for(const axis of ['x','z']){
    assert.ok(min[axis]<=0&&max[axis]>=0,label+' root on '+axis)
    const span=(max[axis]-min[axis])/size
    assert.ok(span>.12&&span<1.75,label+' span on '+axis)
   }
   const count=contours(g,cut*size)
   assert.ok(count>=minContours&&count<=maxContours,`${label} has ${count} contours at ${cut*size}m`)
   pigment(id,color,label)
   if(blades[id])checkBlades(g.attributes.uv,blades[id],label)
   if(id==='sugar-kelp'&&(level==='high'||level==='master')){
    checkPerforations(g,level)
    if(level==='master')checkThickness(g)
   }
  }
 })
}
