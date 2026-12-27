import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {rockRange} from '../../fjord/rock-range.js'

const {sin,cos,PI,max}=Math
const tau=2*PI

// Asteronyx loveni clinging to the foreground colony. Coordinates follow
// the host's axis, in millimetres up and out, with azimuth in radians.
function brittleStar(axis,h,add,idx){
 const skin=[.81,.32,.21],pale=[.96,.64,.46]
 const t=.50
 function point([dy,a,r]){
  const p=axis(t+dy*.001/h)
  p.x+=.001*r*sin(a-.46)
  p.z+=.001*r*cos(a-.46)
  return p
 }
 const paths=[
  [[10,0,16],[24,-.16,19],[52,-.71,28],[74,-1.32,35],[92,-2.1,28],[117,-2.9,17],[142,-4.9,12],[149,-6.5,11]],
  [[3,.58,18],[12,1.26,27],[9,2.23,22],[-4,3.1,17],[-16,4.61,13],[-27,5.6,11],[-43,6.75,11]],
  [[-8,.4,17],[-24,1,24],[-46,1.4,48],[-53,1.77,72],[-77,1.87,93],[-95,1.86,84],[-93,1.77,73],[-84,1.76,77]],
  [[-7,-.41,17],[-24,-1.2,23],[-49,-2.1,21],[-67,-4.1,14],[-93,-5.2,16],[-128,-6.73,23],[-150,-8.4,15],[-159,-10.8,11]],
  [[4,-.59,18],[14,-1.1,31],[12,-1.54,58],[36,-1.88,77],[76,-1.79,92],[88,-1.68,81],[83,-1.62,71],[73,-1.66,73]]
 ]
 function strip(start,n){
  for(let i=0;i<n;i++){
   const a=start+i,b=start+(i+1)%n
   idx.push(a-n,b-n,a,a,b-n,b)
  }
 }
 // Soft five-lobed disc with pale paired shields above each arm.
 const center=point([0,0,16]),n=40
 const front=new T.Vector3(-sin(.46),0,cos(.46))
 const right=new T.Vector3(cos(.46),0,sin(.46))
 const back=center.clone().addScaledVector(front,-.005)
 const begin=add(back.x,back.y,back.z,skin,.37)
 for(const [r,z,shade] of [[.40,-5,.45],[.94,-3,.67],[1,1,.84],[.91,4,.97],[.56,5,1],[.28,5.5,.85]]){
  let ring
  for(let j=0;j<n;j++){
   const a=j*tau/n+PI/2,ridge=j%8===1||j%8===7
   const width=.015*r*(1+.068*cos(a*5-PI/2))
   const p=center.clone().addScaledVector(front,.001*(z+(ridge?.62:0))).addScaledVector(right,width*cos(a))
   p.y+=width*sin(a)
   ring=add(p.x,p.y,p.z,ridge&&z>1?pale:skin,shade)
  }
  if(ring>begin+n)strip(ring-n+1,n)
 }
 const p=center.clone().addScaledVector(front,.0058)
 const cap=add(p.x,p.y,p.z,skin,.86)
 for(let j=0;j<n;j++){
  const k=(j+1)%n
  idx.push(begin,begin+1+k,begin+1+j,cap,cap-n+j,cap-n+k)
 }
 // Evenly spaced joints follow the centreline all the way into each curl.
 const segments=70
 for(const path of paths){
  const line=new T.CatmullRomCurve3(path.map(point))
  const frames=line.computeFrenetFrames(segments,false)
  for(let i=0;i<=segments;i++){
   const f=i/segments,o=line.getPointAt(f)
   const radius=(.00038+.0031*(1-f)**.81)*(i%2?.93:1)
   let ring
   for(let k=0;k<8;k++){
    const a=k*tau/8
    const q=o.clone().addScaledVector(frames.normals[i],radius*cos(a))
     .addScaledVector(frames.binormals[i],radius*sin(a))
    ring=add(q.x,q.y,q.z,k===1||k===6?pale:skin,(i%2?.74:.98)*(.8+.2*f))
   }
   if(i)strip(ring-7,8)
   if(i===segments)for(let k=1;k<7;k++)idx.push(ring-7,ring-7+k,ring-6+k)
  }
 }
}

// Tall sea pen (Funiculina quadrangularis). Unlike Pennatula the polyps
// spring directly from the axial stem, with no paired, leaf-like branches.
export function pens(ctx,field){
 const rand=random(42751),jitter=()=>rand()-rand(),scatter=random(14670)
 const pos=[],rgb=[],idx=[],parts=[]
 const {center,height}=field
 const cx=center.x+24,cz=center.z-12,cy=height(cx,cz)
 function add(x,y,z,color,light=1){
  // Local floats preserve sub-millimetre detail in the normals 2 km east.
  pos.push(x-cx,y-cy,z-cz)
  rgb.push(color[0]*light,color[1]*light,color[2]*light)
  return pos.length/3-1
 }
 const ivory=[.87,.76,.66],blush=[.81,.53,.43],mud=[.18,.16,.125]
 function colony(x,z,h,focal=false){
  const r=focal?.45:.21+.14*h
  if(!field.clear(x,z,r)||field.normal(x,z).y<.975||height(x,z)>-100)return
  const y=height(x,z)
  field.reserve(x,z,r)
  const start=idx.length
  const bearing=focal?.41:.44+1.25*jitter(),rise=.02+.12*rand(),bend=.045+.088*rand()
  const radius=.0045+.003*h
  const tint=.82+.18*rand(),turn=tau*rand()
  function axis(t){
   const d=h*(t*rise+bend*max(0,(t-.56)/.44)**2)
   return new T.Vector3(x+d*cos(bearing),y+h*t,z+d*sin(bearing))
  }
  // Smooth buried foot, twisting square shaft, rounded tip.
  const rings=focal?24:14
  for(let i=-1;i<=rings;i++){
   const t=i<0?-.04:i/rings,p=axis(t)
   const w=radius*(i===rings?.39:1.12-.27*t)
   const light=tint*(.2+.8*T.MathUtils.smoothstep(t,-.02,.13))
   for(let j=0;j<8;j++){
    const a=turn+(j>>1)*PI/2+(j%2?.98:.59)+t*.65
    const k=add(p.x+w*cos(a),p.y,p.z+w*sin(a),i<3?ivory:blush,light*(.94+.065*cos(7*a+2*i)))
    const l=j===7?k-7:k+1
    if(i>=0)idx.push(k-8,k,l,l,l-8,k-8)
   }
  }
  const top=pos.length/3-8
  for(let i=1;i<7;i++)idx.push(top,top+i+1,top+i)

  // Short oblique rows of flared calyces. Leave the peduncle bare.
  const crowns=[],rows=focal?76:Math.round(12+h*16),sides=focal?5:3
  for(let i=0;i<rows;i++){
   const angle=turn+i*2.42+.34*jitter(),n=2+Math.floor(3*rand())
   for(let j=0;j<n;j++){
    const t=.165+.822*(i+(j+.3*jitter())/n)/rows
    const root=axis(t),a=angle+j*.67+.23*jitter()
    const dir=new T.Vector3(cos(a),.35+.65*rand(),sin(a)).normalize()
    const side=new T.Vector3(-sin(a),0,cos(a))
    const up=new T.Vector3().crossVectors(side,dir)
    const tucked=focal&&Math.abs(t-.49)<.024&&sin(a-.46)>.32
    const length=radius*(1.85+1.34*rand())*(1-.34*T.MathUtils.smoothstep(t,.92,1))*(tucked?.46:1)
    const lip=root.clone().addScaledVector(dir,length)
    const w=.22*length,light=tint*(.77+.28*rand())
    const base=add(root.x,root.y,root.z,blush,.53*light)
    const phase=rand()*tau
    for(let k=0;k<sides;k++){
     const b=phase+k*tau/sides
     const q=lip.clone().addScaledVector(side,w*cos(b)).addScaledVector(up,w*sin(b))
     add(q.x,q.y,q.z,ivory,light)
    }
    const q=lip.clone().addScaledVector(dir,-w*.28)
    const cup=add(q.x,q.y,q.z,blush,light*.73)
    for(let k=0;k<sides;k++){
     const m=base+1+k,l=base+1+(k+1)%sides
     idx.push(base,m,l,l,m,cup)
    }
    if(focal||rand()<.45)crowns.push({lip,w,side,up,dir,phase,light})
   }
  }
  const detail=idx.length
  if(focal)brittleStar(axis,h,add,idx)
  for(const {lip,w,side,up,dir,phase,light} of crowns){
   for(let i=0;i<8;i++){
    const a=phase+i*tau/8
    function tip(da,reach,lift,tint){
     const q=lip.clone().addScaledVector(dir,lift*w)
      .addScaledVector(side,w*reach*cos(a+da)).addScaledVector(up,w*reach*sin(a+da))
     return add(q.x,q.y,q.z,ivory,tint*light)
    }
    tip(-.38,.46,-.24,.84)
    tip(.38,.46,-.24,.84)
    const extension=1+.9*rand()
    if(focal){
     tip(-.19,1.23,.43*extension,1.08)
     const k=tip(.19,1.23,.43*extension,1.08)
     idx.push(k-2,k-3,k-1,k-2,k-1,k)
    }
    const k=tip(.11*sin(a),1.83,extension,1.18)
    idx.push(k-1,k-2,k)
   }
  }
  // Dark, low collar of settled mud where the foot enters the bed.
  for(let i=0;i<10;i++){
   const a=tau*i/10,b=radius*(4+.85*jitter())
   for(const [w,lift,light] of [[.44*radius,.001,.24],[b*.55,.0028,1.14],[b,-.001,.96]]){
    const u=x+w*cos(a),v=z+w*sin(a)
    add(u,height(u,v)+lift,v,mud,light)
   }
   const k=pos.length/3-3,l=i===9?k-27:k+3
   for(let j=0;j<2;j++)idx.push(k+j,l+j,k+j+1,k+j+1,l+j,l+j+1)
  }
  parts.push({x,y,z,start,detail,end:idx.length,limit:start})
 }

 colony(cx,cz,1.54,true)
 for(const [dx,dz,h] of [[1.82,-.87,.82],[-.75,-1.67,1.15],[.88,-3.7,1.39],[3.6,-2.9,1.08]])colony(cx+dx,cz+dz,h)
 for(const [dx,dz,count] of [[4,-6,4],[-6,-3,3],[-5,10,3],[13,8,3],[-30,6,3],[31,-25,2]]){
  for(let i=0;i<count;i++)colony(cx+dx+4*(scatter()-scatter()),cz+dz+3*(scatter()-scatter()),.56+.86*scatter())
 }
 if(!parts.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 g.index.setUsage(T.DynamicDrawUsage)
 g.setDrawRange(0,0)
 const mesh=new T.Mesh(g,ctx.water.material(0))
 mesh.name='Stor piperenser · Funiculina quadrangularis'
 mesh.position.set(cx,cy,cz)
 mesh.visible=false
 ctx.subsea.add(mesh)

 // Only change the index buffer when a root enters or leaves either range.
 return {update({camera,detailMeters=rockRange.initial}){
  const eye=camera.position
  let changed=false
  for(const p of parts){
   const d=(eye.x-p.x)**2+(eye.y-p.y)**2+(eye.z-p.z)**2
   const limit=camera.userData?.fullRange?p.end:d>=40**2?p.start:d<detailMeters**2?p.end:p.detail
   if(limit!==p.limit){p.limit=limit;changed=true}
  }
  if(!changed)return
  let n=0
  for(const p of parts)for(let i=p.start;i<p.limit;i++)g.index.array[n++]=idx[i]
  mesh.visible=n>0
  g.setDrawRange(0,n)
  g.index.clearUpdateRanges()
  g.index.addUpdateRange(0,n)
  g.index.needsUpdate=true
 }}
}
