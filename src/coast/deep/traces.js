import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {shells} from '../../fjord/geology/shells.js'
import {rockRange,fadeStart2} from '../../fjord/rock-range.js'

const {sin,cos,PI,min,max}=Math
const tau=PI*2

// Surface relief only. Each vertex follows the actual triangle beneath it,
// including both sides of a fold in the mud. The dark throat stops at the bed.
export function traces(ctx,field){
 const {center,height,bounds:[west,north,east,south]}=field
 const rand=random(8931257),jitter=()=>rand()-rand()
 const pos=[],rgb=[],idx=[],marks=[]
 function mud(x,z,h,light){
  pos.push(x,height(x,z)+h,z)
  rgb.push(.205*light,.183*light,.142*light)
 }

 // Unequal banks of pale spoil around a slanting, often lobed opening.
 // Small satellite holes have just a thin, crumbling lip.
 function burrow(x,z,r,large){
  const n=large?12:8,a=tau*rand(),c=cos(a),s=sin(a)
  const oval=.57+.38*rand(),lift=r*(.25+.39*rand()),o=pos.length/3
  const profile=large?
   [[.65,.06,.09],[1,.83,.54],[1.21,1,1.28],[1.82,.58,1.16],[2.55,0,.96]]:
   [[.68,.07,.14],[1.12,.82,1.11],[1.91,0,.94]]
  const rows=profile.length
  mud(x,z,.001,.044)
  for(let i=0;i<n;i++){
   const t=tau*(i+.14*jitter())/n,u=cos(t),v=sin(t)
   const lobe=1+.11*cos(4*t)+.095*jitter(),bank=(1+u)*.5
   for(const [radius,h,light] of profile){
    const d=r*radius*lobe*(1+.045*jitter())
    const reach=d*u+r*max(0,radius-1)*.44,span=d*v*oval
    const y=h?.001+h*lift*(.38+.68*bank+.14*jitter()):-.002
    mud(x+c*reach-s*span,z+c*span+s*reach,y,light*(.9+.16*bank+.07*jitter()))
   }
   const p=o+1+i*rows,q=o+1+((i+1)%n)*rows
   idx.push(o,q,p)
   for(let j=p,k=q;j<p+rows-1;j++,k++)idx.push(j+1,j,k,j+1,k,k+1)
  }
 }

 // Shallow wandering furrows. A flat, darker run lies between two tiny
 // displaced ridges, intermittently petering out where new silt has settled.
 function trail(x,z,a,length,w,steps,ray=false){
  const c=cos(a),s=sin(a),bend=jitter()*(ray?.13:.48),phase=rand()*tau
  const ripple=ray?.019:.047,origin=sin(phase)
  const frequency=!ray&&length<.22?1.52*tau:tau
  for(let i=0;i<=steps;i++){
   const t=i/steps,u=ray?t:t-.5,angle=u*frequency+phase
   const offset=length*(bend*u*u+ripple*(sin(angle)-origin))
   const slope=2*bend*u+ripple*frequency*cos(angle)
   const width=w*(1+.18*jitter())/Math.hypot(1,slope)
   const fade=min(1,t*5,(1-t)*5)*(.82+.18*sin(2*angle)+.13*jitter())
   const p=pos.length/3
   for(let j=-2;j<=2;j++){
    const edge=Math.abs(j)===2,side=width*j*(.56+.066*jitter())
    const h=edge?-.0015:fade*(.0011+(j?w*(.16+.065*jitter()):0))-.0003
    const light=edge?1:j?1+.16*fade:.98-(ray?.27:.39)*fade
    const along=length*u-side*slope,across=offset+side
    mud(x+c*along-s*across,z+s*along+c*across,h,light+.038*jitter())
   }
   if(i)for(let j=p;j<p+4;j++)idx.push(j-5,j-4,j,j,j-4,j+1)
  }
 }

 // A feeding fan only disturbs part of the film of detritus. Let the
 // shallow grooves converge at the opening and overlap a little at the base.
 function feeding(x,z,r,a){
  burrow(x,z,.009,false)
  const n=5+Math.floor(rand()*5),arc=1.65+3.8*rand()
  for(let i=0;i<n;i++){
   const t=a+arc*(i+.28*jitter())/n
   trail(x+.012*cos(t),z+.012*sin(t),t,r*(.48+.34*rand()),.003+.004*rand(),6,true)
  }
 }

 // Short segmented deposits of processed mud. Slightly sink the foot of
 // each crumb, leaving an irregular, scalloped top and a dark contact edge.
 function cast(x,z,a){
  const n=4+Math.floor(rand()*6),r=.003+.004*rand(),turn=.49*jitter()
  for(let i=0;i<n;i++){
   const p=pos.length/3,size=r*(.91+.16*jitter())
   mud(x,z,size*1.09,1.1)
   for(let j=0;j<6;j++){
    const t=tau*j/6+a,dx=size*cos(t),dz=size*sin(t)
    mud(x+.81*dx,z+.81*dz,size*(.75+.12*jitter()),.89+.1*jitter())
    mud(x+1.18*dx,z+1.18*dz,-.001,.41)
    const b=p+1+j*2,c=p+1+((j+1)%6)*2
    idx.push(p,c,b,b+1,b,c,b+1,c,c+1)
   }
   a+=turn+.46*jitter()
   x+=r*1.77*cos(a)
   z+=r*1.77*sin(a)
  }
 }

 // The feeding crab's fixed target is inside its own reserved clearing.
 function shard(x,z){
  const g=shells(random(33237))[5],start=pos.length/3
  g.scale(.023,.023,.023).rotateY(-.71)
  const {position,color}=g.attributes
  for(let i=0;i<position.count;i++){
   const px=x+position.getX(i),pz=z+position.getZ(i)
   pos.push(px,height(px,pz)+position.getY(i)-.0008,pz)
   rgb.push(.83*color.getX(i),.8*color.getY(i),.78*color.getZ(i))
  }
  for(const i of g.index.array)idx.push(i+start)
 }

 function place(x,z,r,shape,...args){
  if(x-r<west||z-r<north||x+r>east||z+r>south)return
  // The feeding patch reserves two metres for the crabs, including the
  // shard and low mud marks. Other sites respect rock and sea pen spacing.
  if(!field.clear(x,z,r)&&Math.hypot(x-center.x,z-center.z)+r>1.4)return
  if(field.normal(x,z).y<.978||marks.some(m=>(x-m.x)**2+(z-m.z)**2<(r+m.r)**2))return
  const begin=pos.length,start=idx.length
  shape(x,z,...args)
  const end=pos.length
  let lift=0
  for(let i=begin;i<end;i+=3)lift=max(lift,pos[i+1]-height(pos[i],pos[i+2]))
  marks.push({x,y:height(x,z),z,r,begin,end,start,stop:idx.length,lift:lift+.002,sink:0,active:false})
 }

 place(center.x+.04,center.z+.14,.02,shard)
 // Bias towards the dive approach, with occasional outlying clusters.
 // A complete patch adds at most 472 triangles.
 for(let i=0;i<235&&idx.length<24450*3;i++){
  const a=tau*rand(),d=2+37*rand()**2.45
  const x=center.x+d*cos(a),z=center.z+d*sin(a),t=tau*rand()
  switch(i%6){
   case 0:{
    const length=.24+.59*rand()
    place(x,z,.68*length,trail,t,length,.008+.015*rand(),20)
    break
   }
   case 1:case 2:{
    const r=.016+.027*rand()
    place(x,z,4*r,burrow,r,true)
    break
   }
   case 3:{
    const n=3+Math.floor(rand()*5)
    for(let j=0;j<n;j++){
     const r=.004+.01*rand()
     place(x+.39*jitter(),z+.3*jitter(),2.5*r,burrow,r,false)
    }
    break
   }
   case 4:place(x,z,.13,cast,t);break
   case 5:{
    const reach=.1+.17*rand()
    place(x,z,reach,feeding,reach,t)
    break
   }
  }
 }
 // Small pockets on either side of the crab's outstretched legs, with
 // older trails crossing the near edge of the clearing.
 const {x,z}=center
 for(const [dx,dz,r] of [[-.36,.22,.014],[.435,-.04,.011],[.30,.32,.008],[-.64,-.14,.018],[-.58,.03,.009]]){
  place(x+dx,z+dz,4*r,burrow,r,true)
 }
 for(const [dx,dz,a,length,w] of [[.15,.39,.24,.185,.005],[-.28,.33,2.2,.105,.0036],
  [.42,.15,1.15,.15,.004],[-.46,.036,-.64,.087,.003],[-.105,-.405,-.4,.195,.006]]){
  place(x+dx,z+dz,.62*length,trail,a,length,w,20)
 }
 // Around the base of the first tall sea pen, away from its peduncle.
 const px=x+24,pz=z-12
 for(const [dx,dz,r] of [[-.65,.098,.021],[.62,.03,.016],[.28,-.73,.023],[-.71,.21,.01],[.8,-.43,.012]]){
  place(px+dx,pz+dz,4*r,burrow,r,true)
 }
 place(px-.43,pz-.52,.115,trail,1.05,.18,.006,20)
 place(px+.53,pz-.35,.123,trail,-.16,.194,.007,20)
 place(px-.03,pz-.82,.16,feeding,.16,1.87)
 place(px+.87,pz-.19,.11,feeding,.11,.32)
 return batch(ctx,pos,rgb,idx,marks)
}

// Keep a single draw. Repack just the indices when membership changes.
// At the detail limit lower the last millimetres into the bed to avoid pops.
function batch(ctx,pos,rgb,idx,marks){
 const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pos,3)
 g.setAttribute('position',p.setUsage(T.DynamicDrawUsage))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 g.computeBoundingSphere()
 const full=g.index.array.slice()
 const surface=new Float32Array(p.count)
 for(let i=0;i<p.count;i++)surface[i]=p.getY(i)
 for(const m of marks)m.indices=full.subarray(m.start,m.stop)
 g.index.setUsage(T.DynamicDrawUsage)
 const mesh=new T.Mesh(g,ctx.water.material(0))
 mesh.name='Deep fjord · tracks and burrows'
 mesh.visible=false
 ctx.subsea.add(mesh)
 const last=new T.Vector3()
 let previous
 return {update({camera,detailMeters=rockRange.initial,air}){
  const eye=camera.position
  if(air||g.boundingSphere.distanceToPoint(eye)>detailMeters){
   mesh.visible=false
   previous=null
   return
  }
  if(previous===detailMeters&&last.equals(eye))return
  previous=detailMeters
  last.copy(eye)
  let changed=false,moved=false,visible=false
  for(const m of marks){
   const d2=(eye.x-m.x)**2+(eye.y-m.y)**2+(eye.z-m.z)**2
   const reach=detailMeters>rockRange.max?detailMeters:min(detailMeters,6+50*m.r),active=d2<reach*reach
   if(active!==m.active)changed=true
   m.active=active
   if(!active)continue
   visible=true
   const sink=m.lift*T.MathUtils.smoothstep(d2/(reach*reach),fadeStart2,1)
   if(sink===m.sink)continue
   m.sink=sink
   for(let i=m.begin/3;i<m.end/3;i++)p.setY(i,surface[i]-sink)
   moved=true
  }
  mesh.visible=visible
  if(moved)p.needsUpdate=true
  if(changed){
   let n=0
   for(const m of marks)if(m.active){
    g.index.array.set(m.indices,n)
    n+=m.indices.length
   }
   g.setDrawRange(0,n)
   if(n){
    g.index.clearUpdateRanges()
    g.index.addUpdateRange(0,n)
    g.index.needsUpdate=true
   }
  }
 }}
}
