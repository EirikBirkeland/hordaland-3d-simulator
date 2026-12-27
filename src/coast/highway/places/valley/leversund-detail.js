import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {sin,cos,PI,hypot,min,max}=Math
const stone=color=>({layer:concrete,color})

// Gulafjordvegen has priority. The position of the give-way plate on
// Austgulvegen is estimated just beyond the flare of the junction.
function giveWay({g,x,z,height}){
 const X=x+3.88,Z=z+9.35
 const post=g.near(180).local(X,height(X,Z),Z,.12)
 const mount=post.near(80)
 post.rod([0,-.27,0],[0,.095,0],.13,stone(0x85877f),12)
 post.rod([0,.08,0],[0,2.39,0],.037,0x9ea8ac,10)
 mount.rod([0,.094,0],[0,.12,0],.073,0x606762,12)
 mount.rod([0,2.38,0],[0,2.41,0],.04,0x596066,10)
 const face=post.local(0,2.18,.08)
 // Rounded pressed metal edge. The red border and white retroreflective
 // field share one surface so neither can flicker at an oblique angle.
 const rim=(dist,r,z)=>{
  const out=[]
  for(let i=0;i<3;i++){
   const a=(4*i-3)*PI/6
   for(let j=-2;j<=2;j++){
    const b=a+j*PI/6
    out.push([dist*cos(a)+r*cos(b),dist*sin(a)+r*sin(b),z])
   }
  }
  return out
 }
 const edge=rim(.448,.036,0),rear=rim(.448,.036,-.022)
 const ink=rim(.438,.032,0),field=rim(.299,.014,0)
 for(let i=0;i<edge.length;i++){
  const j=(i+1)%edge.length
  face.quad(edge[i],edge[j],ink[j],ink[i],0xe3e3d6)
  face.quad(ink[i],ink[j],field[j],field[i],0xc92322)
  face.tri(field[i],field[j],[0,0,0],0xf4f4e9)
  face.quad(edge[j],edge[i],rear[i],rear[j],0x818b8b)
  face.tri(rear[j],rear[i],[0,0,-.022],0x99a3a5)
 }
 for(const [y,w] of [[2.31,.65],[2.04,.32]]){
  mount.box(0,y,.046,w,.035,.024,0x667174)
  mount.box(0,y,-.016,.12,.043,.092,0x818c8e)
  for(const side of [-1,1])mount.rod([side*.044,y,-.06],[side*.044,y,-.078],.011,0xc4cbcc)
 }
}

// Short angular fragments gathered at the foot of the split faces.
function scree(g,height,x,z,size,r){
 const n=5+Math.floor(r()*3),base=height(x,z)
 const foot=[],edge=[],top=[x,base+size*(.54+.53*r()),z]
 const grain=stone([0x76766d,0x85857b,0x696961,0x656a66][Math.floor(4*r())])
 for(let i=0;i<n;i++){
  const k=(i+.26*r())*2*PI/n,w=size*(.61+.53*r())
  const X=x+w*sin(k),Z=z+w*cos(k)*.76
  foot.push([X,height(X,Z)-size*.56,Z])
  edge.push([x+.77*(X-x),base+size*(.13+.47*r()),z+.77*(Z-z)])
 }
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  g.quad(foot[i],foot[j],edge[j],edge[i],grain,[.43,.47,.92,.96])
  g.tri(edge[i],edge[j],top,grain)
 }
}

// The west hillside meets the road at a much steeper grade on the
// Austgulvegen side. Keep the crest and both ends tied to the slope,
// sharpening only the strip where the survey rounds off the cutting.
function cutting({g,height},road,side,start,stop,r){
 const {points}=road,dist=[0]
 for(let i=1;dist[i-1]<stop+3;i++){
  const [x,z]=points[i-1],[u,v]=points[i]
  dist.push(dist[i-1]+hypot(u-x,v-z))
 }
 function at(s){
  let i=1
  while(dist[i]<s)i++
  const [x,z]=points[i-1],[u,v]=points[i]
  const k=(s-dist[i-1])/(dist[i]-dist[i-1])
  return [x+(u-x)*k,z+(v-z)*k]
 }
 const rubble=g.near(80),fine=g.near(180)
 let prev
 for(let s=start;;){
  const [x,z]=at(s),[a,b]=at(s-2),[c,d]=at(s+2)
  const len=hypot(c-a,d-b),nx=side*(d-b)/len,nz=side*(a-c)/len
  const sample=u=>height(x+nx*u,z+nz*u)
  const end=min(1,(s-start)/3,(stop-s)/3)
  const fissure=r()<.19,lip=4.82+.37*sin(.45*s)+r()*.32+(fissure?.4:0)
  const width=2.44+.64*sin(.26*s)+.91*r()
  const rise=min(4.9,sample(lip+width+.42)-sample(lip))
  const vein=.44+.15*sin(.28*s)+.034*r()
  const split=.69+.29*cos(.74*s)
  const row=[]
  function point(u,t){
   const h=sample(lip)+rise*t
   const y=sample(u)
   row.push([x+u*nx,y-.45+(h-y+.45)*end,z+u*nz])
  }
  point(lip,-.32)
  point(lip+.08*r(),.11)
  point(lip+.34*r(),vein-.09)
  point(lip+.21+(.32+.21*r())*split,vein)
  point(lip+.23+(.32+.21*r())*split,vein+.029*r()+.006)
  point(lip+.24+.32*r(),vein+.074)
  point(lip+.45+.63*r(),.77+.082*r())
  point(lip+width*.52,.96+.1*r())
  point(lip+width*.77,1.01)
  point(lip+width+.9,.69)
  if(prev){
   const rock=[0x777775,0x767674,0x717371,0x6a706d,0x817a70][Math.floor(5*r())]
   const mineral=r()<.52?0xa49f8c:0x817e72
   const shades=[0x62645e,rock,rock,split>.7?mineral:rock,split>.55?0x515450:rock,rock,rock,0x767563,0x606345]
   for(let j=0;j<shades.length;j++){
    const m=stone(shades[j])
    const f=fissure?.59:.95,h=j===0?.48:1
    if(side>0){
     g.tri(prev[j],row[j],row[j+1],m,[h,h*f,f])
     g.tri(prev[j],row[j+1],prev[j+1],m,[h,f,1])
    }else{
     g.tri(prev[j],row[j+1],row[j],m,[h,f,h*f])
     g.tri(prev[j],prev[j+1],row[j+1],m,[h,1,f])
    }
   }
   if(end>.7&&r()<.65){
    for(let i=0;i<5;i++){
     const u=max(road.w*.5+1.36,lip-.29-.5*r()),v=r()-.5
     const X=x+nx*u-nz*v,Z=z+nz*u+nx*v
     scree(i===0?fine:rubble,height,X,Z,i===0?.18+.18*r():.042+.095*r(),r)
    }
   }
  }
  if(s===stop)break
  prev=row
  const next=s+(fissure?.23+.28*r():.54+1.38*r())
  s=next>stop-.2?stop:next
 }
}

export function build(site){
 giveWay(site)
 const r=random(196457)
 for(const road of site.roads){
  if(road.id===620)cutting(site,road,1,14,55,r)
  if(road.id===621){
   cutting(site,road,-1,11,29,r)
   cutting(site,road,-1,34,57,r)
   cutting(site,road,-1,59,89,r)
  }
 }
}
