import {concrete} from '../../../village/finishes.js'

// The access bridge across Fjordselva continues the western tangent of
// Sognefjordvegen. The road network ends at the bend, so the abutments
// and industrial apron here are scenery only, clear of the playable road.
const cast=color=>({color,layer:concrete})
const slab=cast(0x95958d),grit=cast(0x938878),steel=0x7b8889
const coping=cast(0xb2b1a6),deck=cast(0x717675),beam=0x505956
const west=10,east=43,length=east-west,centre=(east+west)*.5
const sides=[-1,1]

function barrier(g,side){
 const railing=g.local(centre,0,side*2.88)
 const mid=railing.near(180),fine=railing.near(80)
 railing.box(0,.04,0,length,.24,.37,slab)
 railing.box(0,.165,0,length,.06,.34,coping)
 for(const h of [.49,.78,1.14]){
  const r=h===1.14?.05:.031
  railing.rod([-length/2,h,0],[length/2,h,0],r,0x97a3a4,10)
 }
 for(let i=0;i<=18;i++){
  const u=(i/18-.5)*(length-.25)
  railing.box(u,.665,0,.094,.96,.085,steel)
  mid.box(u,.218,0,.19,.048,.205,beam)
  mid.box(u,.696,-side*.06,.102,.16,.1,0x677271)
  if(i%6===0){
   mid.box(u,.953,0,.118,.168,.095,0x303b40)
   mid.box(u,.953,0,.062,.112,.103,0xd9dfcf)
  }
  for(const a of sides){
   fine.rod([u+.064*a,.234,-.063],[u+.064*a,.257,-.063],.012,0xa7aba9)
   fine.rod([u+.064*a,.234,.063],[u+.064*a,.257,.063],.012,0xa7aba9)
  }
 }
 // Shaped crash rail with the open seam facing out over the water.
 const fold=[[.49,.14],[.53,.192],[.58,.192],[.64,.14],[.70,.192],[.75,.192],[.79,.14]]
 for(let i=1;i<fold.length;i++){
  const [h,z]=fold[i-1],[v,d]=fold[i]
  railing.quad([-length/2,h,-side*z],[length/2,h,-side*z],
   [length/2,v,-side*d],[-length/2,v,-side*d],[0x616e71,0x93a0a0,0xb3bdbb][(i-1)%3])
 }
 for(const end of sides){
  const start=length*.5*end
  railing.rod([start,1.14,0],[start+.48*end,.86,.1*side],.05,steel,10)
  railing.rod([start+.48*end,.86,.1*side],[start+1.08*end,.34,.17*side],.05,steel,10)
  railing.box(start+1.08*end,-.25,.17*side,.095,1.28,.088,steel)
 }
}

// Extend the eastern landing into the loading yard. These offsets keep
// the exposed fill back from the water and leave the kiosk plinth proud.
function apron(g,ground){
 const yard=g.finish(concrete,[2.66,0,0],[0,0,2.9])(0x878782)
 const fine=g.near(80)
 let previous
 for(let j=0;j<=56;j++){
  const v=4-j*.625,turn=Math.min(1,Math.max(0,(4-v)/15))
  const left=57.2-16.8*turn*turn,right=63+6*turn
  const row=[]
  for(let i=0;i<=36;i++){
   const t=i/36,u=left+(right-left)*t
   const fade=Math.min(1,i/2,(36-i)/2,j/3,(56-j)/2)
   const y=ground(u,v)-.085+fade*(.166+.011*Math.cos(.67*u+.48*v))
   const point=[u,y,v]
   row.push(point)
   if(i&&previous){
    const tyre=.065*Math.cos(u*.93)*Math.cos(v*.58)
    const tone=(i===2||i===35?.81:.98)+tyre
    g.quad(previous[i-1],previous[i],point,row[i-1],i===1||i===36?grit:yard,
     [tone,tone+.013,tone-.016,tone])
   }
  }
  previous=row
 }
 // Recessed storm-water grates below the loading apron.
 for(const u of [49,60]){
  const v=-16,y=ground(u,v)+.088
  const dx=(ground(u+.4,v)-ground(u-.4,v))/.8
  const dz=(ground(u,v+.4)-ground(u,v-.4))/.8
  fine.box(u,y,v,.74,.042,.54,beam,0,-dz,dx)
  for(let i=-5;i<=5;i++){
   const a=i*.057
   fine.box(u+a,y+.024+dx*a,v,.03,.024,.51,steel,0,-dz,dx)
  }
 }
}

export function addAccessBridge(site){
 const g=site.g.local(site.x,3.13,site.z-18.48,.122)
 const ground=(u,v)=>site.height(g.x+g.c*u+g.s*v,g.z-g.s*u+g.c*v)-g.y
 const mid=g.near(180)
 apron(g,ground)
 g.box(centre,-.265,0,length,.38,6.1,slab)
 g.box(centre,-.04,0,length,.08,5.6,deck)
 for(const z of [-2.35,-.79,.79,2.35]){
  g.box(centre,-.666,z,length,.43,.25,beam)
  g.box(centre,-.86,z,length,.08,.44,0x596360)
 }
 for(const side of sides){
  barrier(g,side)
  g.box(centre,-.406,side*3.048,length,.044,.021,0x666861)
  const x=side===-1?west:east
  g.box(x+side*.37,-1.87,0,1.02,3.25,6.2,slab)
  g.box(x+side*.16,-.98,0,1.26,.31,6.31,coping)
  mid.box(x,.004,0,.107,.012,5.45,0x383c3b)
  for(const s of sides){
   mid.box(x+s*.051,.008,0,.017,.012,5.45,steel)
   g.box(x+side*1.49,-1.55,s*3.17,3.23,2.87,.32,slab,-s*side*.12)
   g.box(x+side*1.49,-.091,s*3.17,3.3,.09,.38,coping,-s*side*.12)
  }
 }
 // Approach crown rolls off at the edge. Fan out towards the yard and
 // conform the last few metres to its unmodified terrain triangles.
 for(const side of sides){
  const x=side===-1?west:east
  const steps=side===-1?13:17
  const row=(i,k)=>{
   const t=i/steps,s=k/6
   if(side===-1){
    // Offsets of the shoulder mitres at vertices 737 and 738, in this
    // frame. Slip the approach beneath the raised shoulder, then crown it.
    const a=Math.min(k+6,9)/9,b=Math.max(0,k-3)/3
    const end=-5.113+3.447*a+.349*b,edge=-3.215+5.122*a+1.708*b
    const y=(-.437+.066*a+.016*b)*t*t-.046*s*s*Math.sin(Math.PI*t)
    return [x+(end-x)*t,y,s*2.94*(1-t)+edge*t]
   }
   const u=x+i,z=s*(2.94+3.8*t**3)
   const y=-.79*t-.077*t*s*s
   return [u,y+(ground(u,z)-.064-y)*Math.max(0,t*3-2),z]
  }
  for(let i=0;i<steps;i++){
   for(let k=-6;k<6;k++){
    const a=row(i,k),b=row(i,k+1),c=row(i+1,k+1),d=row(i+1,k)
    const mat=k===-6||k===5?grit:deck
    if(side===1)g.quad(a,b,c,d,mat)
    else g.quad(d,c,b,a,mat)
   }
   for(const s of sides){
    const rim=j=>{
     const [u,,v]=row(j,6*s)
     const z=v+s*(side===1?2.63:1)*Math.sin(Math.PI*j/steps)
     return [u,ground(u,z)-.26,z]
    }
    g.quad(row(i,6*s),row(i+1,6*s),rim(i+1),rim(i),grit,[1,.96,.48,.53])
   }
  }
 }
}
