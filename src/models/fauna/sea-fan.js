import * as T from '../../../vendor/three/three.module.js'

// Paramuricea placomus. Dimensions in millimetres until the final mesh.
const {sin,cos,PI}=Math
const tau=2*PI
const v=(...xyz)=>new T.Vector3(...xyz)
const color=hex=>new T.Color(hex)
const offset=(p,dir,d)=>p.clone().addScaledVector(dir,d)
const hash=k=>{
  const x=sin(k*13.975+3.75)*46431.361
  return x-Math.floor(x)
}

// Each arm starts at a knot of an older arm. The staggered forks form
// a broad, slightly cupped screen across the current.
const limbs=[
  [-1,0, [0,4,0],[0,19,0],[-4,39,2],[4,61,5],[1,92,3],[-12,126,0],[-7,164,-3],[9,201,6],
    [6,242,12],[-12,275,6],[-10,308,3],[3,337,9],[-1,368,13]],
  [0,2, [-35,66,1],[-68,73,5],[-108,91,3],[-144,98,-2],[-169,119,-7],[-206,132,-4],[-241,153,1]],
  [0,3, [30,77,8],[59,83,3],[89,102,0],[125,108,-5],[157,103,-8],[190,109,1],[224,124,0],[249,127,6]],
  [1,2, [-89,101,7],[-106,136,11],[-137,155,3],[-157,187,2],[-182,205,6],[-191,235,1],[-211,267,-3]],
  [0,4, [-29,119,-4],[-59,149,-2],[-69,185,6],[-94,210,1],[-100,246,-1],[-118,281,7],[-117,320,14],[-129,343,17]],
  [0,6, [-29,198,-12],[-38,230,-7],[-60,258,-6],[-61,297,-10],[-72,326,-6],[-69,359,-4]],
  [2,3, [105,131,3],[126,149,6],[159,169,8],[167,201,-1],[190,229,-6],[211,247,2]],
  [0,5, [17,146,2],[44,172,3],[61,204,-6],[81,227,-2],[91,259,5],[117,294,6],[131,322,4]],
  [0,8, [29,259,11],[46,286,14],[48,315,4],[65,349,-3],[66,371,-4]],
  [6,3, [185,170,18],[206,186,16],[232,188,13],[253,204,10]]
]

// Lateral shoots. Strong ones persist in silhouette at viewing distance.
const shoots=[
  [[3,-37,98],[4,30,121],[6,28,196],[7,17,255],[9,-33,319],[9,18,309],[10,23,350],[11,-21,379]],
  [[1,-89,52],[3,-160,66],[4,-184,101],[5,-158,150],[5,-214,148],[6,-255,106],[6,-224,183]],
  [[1,75,56],[2,72,145],[3,52,120],[4,166,70],[5,173,144],[6,238,88],[7,248,156]],
  [[1,-88,150],[2,-135,115],[3,-129,219],[4,-203,166],[5,-221,222],[6,-166,277]],
  [[1,-25,163],[2,-58,216],[3,-107,185],[4,-75,244],[5,-152,256],[6,-89,317],[7,-151,301]],
  [[1,-35,255],[2,-75,226],[3,-37,286],[4,-95,354],[5,-46,369]],
  [[1,83,179],[2,141,201],[3,114,214],[4,148,249],[5,172,276],[5,235,234]],
  [[1,57,139],[2,43,227],[3,96,189],[4,64,274],[5,132,250],[6,105,345],[6,162,307]],
  [[1,48,248],[2,34,336],[3,81,294],[4,44,370],[4,92,358]],
  [[1,224,150],[2,241,222],[3,264,177]]
]

function colony(){
  const branches=[]
  function add(points,tier,radius,far=false){
    branches.push({points,tier,radius,far,trunk:!branches.length,seed:branches.length*557+11,junctions:new Set()})
  }
  for(const [parent,k,...knots] of limbs){
    const points=knots.map(([x,y,z])=>v(x,y,z+.00042*x*x-.00016*y*y+23*sin(.023*x+.008*y)*sin(.01*y)))
    if(parent>=0){
      branches[parent].junctions.add(k)
      points.unshift(branches[parent].points[k])
    }
    add(points,0,parent<0?9:parent===0?6:4.8,true)
  }
  // Changes in direction occur below each fork. Extra ramules reach
  // forward and behind the main plane, especially near the growing edge.
  function lateral(points,k,end,tier,key,far){
    const start=points[k]
    const delta=end.clone().sub(start),length=delta.length()
    const side=v(-delta.y,delta.x,0).normalize()
    const bend=(hash(key)-.5)*.45*length
    const arc=[start]
    for(let i=1;i<3;i++){
      const p=offset(start,delta,i===1 ? .32 : .62).addScaledVector(side,bend+(hash(key+i)-.5)*length*.12)
      p.z+=(hash(key+9+i)-.5)*length*.22
      arc.push(p)
    }
    arc.push(end)
    add(arc,tier,tier===1?3.05:1.96,far)
    return arc
  }
  shoots.forEach((list,b)=>{
    const main=branches[b].points
    list.forEach(([k,x,y],j)=>{
      const key=933*b+73*j
      const end=v(x,y,main[k].z+36*(hash(key+17)-.5))
      const far=j===Math.floor(list.length/2)
      if(far)branches[b].junctions.add(k)
      const arc=lateral(main,k,end,1,key,far)
      const direction=end.clone().sub(main[k]).normalize()
      for(let i=1;i<=2;i++){
        const seed=key+i*27
        const sign=(j+b+i)%2?1:-1
        const ray=direction.clone().applyAxisAngle(v(0,0,1),sign*(.57+hash(seed)*.7))
        ray.z+=.72*(hash(seed+4)-.5)
        ray.y+=.21
        const tip=offset(arc[i],ray.normalize(),15+25*hash(seed+6))
        lateral(arc,i,tip,2,seed,false)
      }
    })
  })
  return branches
}

export function build(id,level='high'){
  const lod=({low:0,medium:1,high:2,master:3})[level]??2
  const positions=[],colors=[],indices=[]
  function vertex(p,c){
    positions.push(.001*p.x,.001*p.y,.001*p.z)
    colors.push(Math.min(c.r,1),Math.min(c.g,1),Math.min(c.b,1))
    return positions.length/3-1
  }
  function ring(n,last,sample){
    const row=Array.from({length:n},(_,j)=>sample(tau*j/n,j))
    if(last)for(let i=0;i<n;i++){
      const j=(i+1)%n
      indices.push(last[i],last[j],row[i],last[j],row[j],row[i])
    }
    return row
  }
  function cap(row,center,bottom=false){
    for(let i=0;i<row.length;i++){
      const a=row[i],b=row[(i+1)%row.length]
      indices.push(bottom?b:a,bottom?a:b,center)
    }
  }

  // Fluted, encrusting holdfast merging into the short bare trunk.
  let foot
  for(const [y,r,tint,min] of [[0,24,0x70311c,0],[2,25,0xa0411c,1],[5,19,0xaa481b,2],
    [8,15,0xb25020,1],[13,11,0xd26a20,0],[19,9,0xc45918,2]]){
    if(min>lod)continue
    foot=ring([5,10,24,64][lod],foot,a=>{
      const crease=.13*sin(5*a+.033*y)+.087*cos(8*a)+.049*sin(15*a)
      const width=r*(1+crease*(1-y/22))
      return vertex(v(width*cos(a),y,-.82*width*sin(a)),color(tint).multiplyScalar(.93+crease))
    })
    if(!y)cap(foot,vertex(v(),color(tint)),true)
  }
  cap(foot,vertex(v(0,23,0),color(0xc35218)))

  // A contracted polyp is a raised, amber calyx. Open polyps have a
  // darker oral pit surrounded by eight tapering, recurved tentacles.
  function polyp(p,axis,side,radius,key){
    const scale=.95+.52*hash(key)
    const facing=offset(side,axis,.16+.28*hash(key+2)).normalize()
    const x=axis.clone().cross(facing).normalize(),y=facing.clone().cross(x)
    const spoke=a=>x.clone().multiplyScalar(cos(a)).addScaledVector(y,sin(a))
    const base=offset(p,side,radius*.63),open=lod===3&&hash(key+14)>.29
    const height=radius*.37+(open?2.14:1.64)*scale
    const center=offset(base,facing,height)
    const gold=color(0xf99227).lerp(color(0xffce6c),hash(key+5))
    const cream=color(0xffcb79).lerp(color(0xfff4ca),hash(key+9))
    if(!open){
      const n=lod===3?5:3
      const rim=ring(n,null,a=>vertex(offset(center,spoke(a),scale*1.34),gold))
      cap(rim,vertex(offset(base,facing,-1),color(0xc14a0b)),true)
      cap(rim,vertex(offset(center,facing,.84*scale),cream))
      return
    }
    const root=ring(8,null,a=>vertex(offset(base,spoke(a),scale*1.6),color(0xd95612)))
    const disc=ring(8,root,(a,i)=>vertex(offset(center,spoke(a),scale),i%2?gold:cream))
    cap(disc,vertex(offset(center,facing,-.37),color(0x983609)))
    for(let j=0;j<8;j++){
      const angle=tau*(j+.5)/8
      const ray=spoke(angle),across=spoke(angle+PI/2)
      const mid=offset(center,ray,scale*2.15).addScaledVector(facing,scale*1.46)
      const tip=offset(center,ray,scale*(2.62+1.35*hash(key+j+41)))
        .addScaledVector(facing,scale*(1.4+1.53*hash(key+j+23)))
        .addScaledVector(across,scale*.46*sin(key+j))
      const l=vertex(offset(mid,across,-.25*scale),cream),r=vertex(offset(mid,across,.25*scale),cream)
      const t=vertex(tip,color(0xffefc5)),a=disc[j],b=disc[(j+1)%8]
      indices.push(a,l,b,b,l,r,l,t,r)
    }
  }

  for(const {points,tier,radius,far,trunk,seed,junctions} of colony()){
    if(!lod&&!far)continue
    const n=[[3,3,3],[4,3,3],[6,5,4],[10,7,5]][lod][tier]
    const sub=[[1,1,1],[1,1,1],[2,1,1],[4,3,2]][lod][tier]
    const curve=new T.CatmullRomCurve3(points)
    const knots=points.length-1
    let prev,previousRadius,row,tangent
    const right=v(0,0,1)
    const simple=(lod===0&&tier>0)||(lod===1&&tier===2)
    const bud=lod===1&&tier===2&&points[0].distanceTo(points[3])<21
    const steps=knots*sub
    const samples=[]
    for(let i=0;i<=steps;i++){
      if(i&&i<steps){
        if(simple)continue
        // Low detail keeps branch junctions pinned to the parent axis.
        if(!lod&&i%3&&!junctions.has(i))continue
      }
      samples.push(i/steps)
    }
    const tipRadius=1.18+.57*hash(seed)
    let length=0,spacing=lod===3?5.6:13
    let next=spacing*(.41+.55*hash(seed+1))
    for(let i=0;i<samples.length;i++){
      const t=samples[i],p=curve.getPoint(t)
      tangent=curve.getTangent(t)
      if(trunk&&!i)tangent.set(0,1,0)
      if(bud&&i){
        prev=p
        break
      }
      right.projectOnPlane(tangent).normalize()
      const front=tangent.clone().cross(right)
      const girth=tipRadius+(radius-tipRadius)*(1-t)**1.15
      // The heel is buried inside an older branch or the holdfast.
      const neck=i===0&&!trunk&&!simple ? .73 : 1
      const r=girth*neck*[1.89,1.42,1.13,1][lod]*(.98+.075*sin(seed+15*t))
      const pigment=.19+.41*t+.16*tier+.11*sin(.04*p.y+.08*p.x+seed)
      const tint=color(0xd83a08).lerp(color(0xffae17),pigment)
      row=ring(n,row,(a,j)=>{
        const grain=hash(seed+i*17+j)
        const ridge=.065*sin(3*a+.07*p.y)+.043*cos(5*a+.04*p.x)
        const swell=ridge+.18*(grain-.5)
        const pt=offset(p,right,r*(1+swell)*cos(a)).addScaledVector(front,r*(1+swell)*sin(a))
        const c=tint.clone().lerp(color(0xffdf89),.52*grain**5)
        return vertex(pt,c.multiplyScalar(.8+.26*grain+.09*cos(a+seed)+ridge))
      })
      if(i&&lod>=2){
        const span=p.distanceTo(prev),axis=p.clone().sub(prev).normalize()
        const u=right.clone().projectOnPlane(axis).normalize(),w=axis.clone().cross(u)
        while(next<length+span){
          const f=(next-length)/span,center=prev.clone().lerp(p,f)
          const key=seed+Math.round(next*10),a=next/spacing*2.4+seed
          const side=u.clone().multiplyScalar(cos(a)).addScaledVector(w,sin(a))
          if(center.y>33)polyp(center,axis,side,previousRadius+(r-previousRadius)*f,key)
          next+=spacing*(.84+.32*hash(key+3))
        }
        length+=span
      }
      prev=p
      previousRadius=r
    }
    cap(row,vertex(offset(prev,tangent,tipRadius*.83),color(0xffd383)))
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const group=new T.Group()
  group.name='Sjøbusk • Paramuricea placomus'
  group.userData.size=.53
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.77}))
  mesh.name=id
  group.add(mesh)
  return group
}
