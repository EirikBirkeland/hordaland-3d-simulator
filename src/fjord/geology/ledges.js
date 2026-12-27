import * as T from '../../../vendor/three/three.module.js'

const {abs,cos,sin,hypot,min,max,PI}=Math
const sat=x=>min(1,max(0,x))
const quartz=new T.Color(0xcabfa9),mica=new T.Color(0x38393b)
const ochre=new T.Color(0x925d43),lichen=new T.Color(0x646133)
const rock=[0x6a675e,0x777160,0x656466,0x82796b,0x615e56,0x645857]
const triangleBudget=85000

// Keep the edge of a broken plate hard. Split a vertex only when two
// incident faces diverge enough to catch the light independently.
function stone(vertices,colors,faces){
 const points=[],rgb=[],normals=[],index=[]
 const fans=vertices.map(()=>[])
 for(const face of faces){
  const n=T.Triangle.getNormal(...face.map(i=>vertices[i]),new T.Vector3())
  for(const i of face){
   const fan=fans[i]
   let group=fan.find(g=>g.n.dot(n)>.83*g.n.length())
   if(!group){
    group={n:new T.Vector3(),id:normals.length}
    fan.push(group)
    normals.push(group.n)
    points.push(...vertices[i].toArray())
    rgb.push(...colors[i].toArray())
   }
   group.n.add(n)
   index.push(group.id)
  }
 }
 const g=new T.BufferGeometry()
 const ns=[]
 for(const n of normals)ns.push(...n.normalize().toArray())
 for(const [attr,values] of [['position',points],['color',rgb],['normal',ns]])
  g.setAttribute(attr,new T.Float32BufferAttribute(values,3))
 g.setIndex(index)
 return g
}

// A cross section from footwall to crest. The accelerated rises form
// recessed joints after the whole section is sheared towards open water.
function section(rand,beds,fine){
 const rows=[[-1,0,0,0,0],[-.9,.12,.15,0,.3]]
 let t=-.81
 const quartzBed=Math.floor(rand()*beds)
 const sizes=Array.from({length:beds},()=>.5+rand())
 const total=sizes.reduce((a,b)=>a+b)
 for(let b=0;b<beds;b++){
  const w=sizes[b]*1.48/total
  const ridge=quartzBed===b?1:.58+.37*rand()
  const depth=b===0?.17:.25+.29*rand()
  const edge=.1+.18*rand()
  const row=(f,h,dark=0,seam=0,shadow=0)=>rows.push([t+w*f,h,dark,seam,shadow])
  const recess=fine&&b>0?.13:0
  row(0,depth-recess,.67,0,.76)
  row(.07,depth+.055-recess,.46,0,.61)
  row(edge+.07,.83*ridge,.2,0,.28)
  row(edge+.12,.94*ridge)
  if(b===quartzBed){
   row(.445,.957,.78)
   row(.482,.984,0,.64)
   row(.535,.99,0,.85)
   row(.575,.975,.22)
  }
  row(.68,ridge)
  row(.84,.91*ridge,.31)
  row(.92,.81*ridge,.64,0,.24)
  t+=w
 }
 rows.push([.83,.44,.23,0,.18],[.95,.11,.47,0,.34],[1,0,0,0,0])
 return rows
}

// On the foreground slabs each fracture has two chipped lips, a pair of
// shaded inner faces and a floor. Keep the bevel narrower than the slab
// on both sides, even when the blocks either side have different widths.
function fracture(cols,a,b,left,right,phase,profile,offsets,depth){
 const [rise,tilt,dip]=profile
 const width=b-a
 const point=(u,split,lip=0)=>{
  const slope=rise+tilt*((u-a)/width-.5)
  cols.push([u,split,phase,slope,dip,lip])
 }
 point(a+.54*left,.71,.54*left)
 point(a+left,.13,left)
 point(a+left+width*(.05+.045*offsets[0]),.016,left)
 point(a+width*(.36+.074*offsets[1]),0)
 point(a+width*(.64+.074*offsets[2]),0)
 point(b-right-width*(.064+.054*offsets[3]),.025,-right)
 point(b-right,.11+.12*offsets[4],-right)
 point(b-.58*right,.63+.2*offsets[5],-.58*right)
 point(b,.83+.17*depth)
}

function columns(rand,blocks,L){
 const profile=Array.isArray(blocks)?blocks:null
 const segments=profile?profile.length:blocks
 const cuts=[-1]
 for(let k=1;k<segments;k++)cuts.push(2*(k+.52*(rand()-.5))/segments-1)
 cuts.push(1)
 const cols=[[-1,0,0]]
 for(let i=0;i<segments;i++){
  const a=cuts[i],b=cuts[i+1],half=(.029+.046*rand())/segments
  const count=profile?7:3+Math.floor(3*rand())
  const phase=rand()*6.28
  if(profile){
   const offsets=Array.from({length:count-1},()=>rand()-.5)
   const split=i===segments-1?0:.46+.54*rand()
   const lip=j=>min(.185*(b-a),(profile[j]?.[3]??4*L*half)/(2*L))
   fracture(cols,a,b,lip(i-1),lip(i),phase,profile[i],offsets,split)
  }else{
   cols.push([a+half,.08,phase])
   for(let j=1;j<count;j++)cols.push([a+(b-a)*(j+.46*(rand()-.5))/count,0,phase])
   cols.push([b-half,.15,phase],[b,i===segments-1?0:.46+.54*rand(),phase])
  }
 }
 return cols
}

export function ledges({site,rand,add,ao,clear}){
 const placed=[],jitter=()=>rand()-.5
 let triangles=0

 function outcrop(x,z,L,W,H,beds,blocks,heading){
  const fine=heading!==undefined,p=new T.Vector3(x,site.floor(x,z),z)
  const n=site.normal(x,z)
  const az=fine?heading*PI/180:Math.atan2(-n.x,n.z)+.71*jitter()
  const a=new T.Vector3(cos(az),0,sin(az)).projectOnPlane(n).normalize()
  const b=n.clone().cross(a)
  const shear=fine?.39:.09+.37*rand()
  const overhang=n.clone().addScaledVector(b,-shear)
  const rows=section(rand,beds,fine),cols=columns(rand,blocks,L)
  const num=cols.length,count=2*(num*rows.length-1)
  if(triangles+count>triangleBudget)return
  const pos=[],rgb=[],faces=[]
  const phase=rand()*2*PI,dip=jitter()*.44,fault=jitter()*.57
  const base=new T.Color(rock[Math.floor(rand()*rock.length)])
  const twist=.09+.11*rand()
  const root=-.22-.14*H
  const end=rows.length-1
  for(let j=0;j<=end;j++){
   const [t,high,dark,seam,shade]=rows[j]
   for(let k=0;k<num;k++){
    const [u,split,f,rise=0,tilt=0,lip=0]=cols[k]
    const joint=split*(fine?sat(.96+.1*sin(5*t+f)):sat(.65+.34*sin(t*3.5+f)+.15*cos(7*t+phase)))
    const lens=sat(.48+.51*cos(5*u+phase)+.21*sin(11*u+f))
    const fold=twist*(.63*sin(u*4+phase)+.23*cos(7*u-phase)+.54*cos(f))
    const v=t+(1-t*t)*(fold+.048*sin(5*u+3*t+phase))
    const slip=(.07*sin(3*u+phase)*v+.023*sin(5*v+u))*(1-u*u)
    // A bend in the bedding deflects both sides of the crack together.
    // The signed lip offsets vary its width without moving its centre.
    const bend=fine?.079*(1-u*u)*cos(4*u+phase)*(v-.67*abs(v-.18)):0
    const opening=fine?.23*lip*sin(5*t+f):0
    const along=L*(u+slip+bend+opening)+fault*W*v
    const across=W*(v+dip*u)
    const shoulder=sat((1-abs(u))*(2.5+1.2*cos(t+phase)))
    const bulge=.9+.19*sin(3*u+2*t+phase)+.15*sin(f+t)+.1*cos(9*u-2*t)
    const flake=(fine?.025:.055)*jitter()+.034*cos(13*u+3*t+f)
    // Throw and rotation differ across a joint. Follow the bedding on
    // each block so the quartz lens breaks and resumes at a new height.
    const crown=fine?.65+.35*bulge+rise+t*tilt:bulge
    const h=H*((high*crown+flake)*(shoulder*.66+.34)*(1-.93*joint)-.03*dark)
    const q=p.clone().addScaledVector(a,along).addScaledVector(b,across)
    const rim=j===0||j===end||k===0||k===num-1
    if(rim){
     // Pull the rim into the slope, including at a contour break.
     q.addScaledVector(overhang,root)
     for(let r=0;r<3;r++){
      const d=q.y-site.floor(q.x,q.z)+.16
      if(d<=0)break
      q.addScaledVector(overhang,-n.y*d)
     }
     if(q.y>site.floor(q.x,q.z)-.06)return
    }else q.addScaledVector(overhang,h)
    if(q.y>-.65||max(abs(q.x),abs(q.z))>50)return
    const stain=sin(5*u+7*t+phase)+.46*sin(11*u-4*t+f)
    const c=base.clone().lerp(mica,dark*(.45+.49*lens))
      .lerp(ochre,.45*sat(stain-.43)).lerp(lichen,.33*sat(-stain-.26)*sat(1+q.y/26))
      .lerp(quartz,seam*(.12+.88*lens)*(fine?1-joint:1))
    const exposure=(1-.68*shade)*(1-.78*joint)*(.49+.51*sat(3*h/H))
    c.multiplyScalar((rim?.26:exposure)*(.98+.17*jitter()+.11*cos(5*t-f)))
    pos.push(q)
    rgb.push(c)
    if(j&&k){
     const d=pos.length-1,c=d-1,b=d-num,a=b-1
     if(pos[a].distanceToSquared(pos[d])<pos[b].distanceToSquared(pos[c]))
      faces.push([a,b,d],[a,d,c])
     else faces.push([a,b,c],[b,d,c])
    }
   }
  }
  const back=pos.length
  pos.push(p.clone().addScaledVector(overhang,2*root))
  rgb.push(base.clone().multiplyScalar(.22))
  for(let i=0;i<num-1;i++){
   const k=end*num+i
   faces.push([back,i+1,i],[back,k,k+1])
  }
  for(let j=0;j<end;j++){
   const i=j*num,k=i+num-1
   faces.push([back,i,i+num],[back,k+num,k])
  }
  // A buried perimeter can still bridge a hollow in the depth grid.
  const sample=new T.Vector3(),mid=new T.Vector3()
  for(let i=faces.length-1;i>=0&&faces[i][0]===back;i--){
   const [,u,v]=faces[i]
   mid.lerpVectors(pos[u],pos[v],.5)
   for(let k=0;k<=6;k++){
    sample.lerpVectors(mid,pos[back],k/6)
    if(sample.y>site.floor(sample.x,sample.z)-.04)return
   }
  }
  add(stone(pos,rgb,faces))
  triangles+=faces.length
  placed.push([x,z,L])
  for(let i=-.65;i<.7;i+=.325)
   ao.shade(x+i*a.x*L,z+i*a.z*L,max(W*.91*n.y,H*.9,L*.41),.48)
 }

 // Each block has a relative rise, change in height along and across the
 // strike, and the width in metres of the joint to the next block.
 outcrop(32,-33,3.7,1.86,2.33,2,[
  [-.17,.3,.14,.15],[.08,-.24,.06,.32],[.04,.28,-.21,.1],[-.2,-.25,.16]
 ],-126)
 outcrop(10.7,2.37,2.65,1.27,1.93,2,[
  [.1,.42,.38,.38],[.02,-.25,.48,.14],[.25,-.45,.18]
 ],61)
 outcrop(-35.5,30,4.1,2.44,1.57,3,[
  [-.1,.2,-.13,.16],[.21,.15,.23,.29],[-.14,-.25,.06,.14],[.08,-.3,.16]
 ],49)
 outcrop(-17,-29,4.3,2.14,1.8,2,[
  [-.15,.42,.12,.18],[.26,.34,-.03,.56],[.12,-.42,.56,.24],[-.06,-.21,-.21]
 ],82)

 // Prefer the fractured western escarpment and the break of slope on the
 // southern shelf. Leave stretches of exposed sand between outcrops.
 for(let i=0;i<4000&&triangles<triangleBudget-1000;i++){
  const x=90*jitter(),z=90*jitter()
  const n=site.normal(x,z)
  if(n.y>.76&&rand()<.8)continue
  const L=1.75+3.5*rand(),W=L*(.33+.32*rand()),H=(.22+.34*rand())*L
  if(!clear(x,z,.32*L))continue
  if(site.spots.some(([,a,b])=>hypot(a-x,b-z)<L*1.35+2))continue
  if(placed.some(([a,b,r])=>hypot(a-x,b-z)<.67*(L+r)))continue
  outcrop(x,z,L,W,H,1+Math.floor(2.6*rand()),2+Math.floor(rand()*2.3))
 }
}
