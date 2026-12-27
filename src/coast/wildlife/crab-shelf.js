import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {gneiss} from '../../fjord/gneiss.js'
import {encrust} from '../../fjord/crust/den-rock.js'

const {sin,cos,abs,max}=Math
const ramp=T.MathUtils.smoothstep
const quartz=new T.Color(0xcfc4a8),mica=new T.Color(0x39383a),oxide=new T.Color(0x864b3d)

// Local u points down the lobster's retreat lane towards open water.
// One bed of gneiss curls back under itself. Its ends disappear in the
// sediment and the narrow undercut opens only over the animal's path.
export function crabShelf(ctx,d){
  const {fx,fz}=d,{height,normal}=ctx.terrain
  const rand=random(37264),jitter=()=>rand()-.5
  const xyz=[],rgb=[],index=[],obstacles=[]
  const world=(u,v)=>[d.x+fx*u-fz*v,d.z+fz*u+fx*v]
  function point(u,v,h,color){
    const [x,z]=world(u,v)
    xyz.push(x,height(x,z)+h,z)
    rgb.push(color.r,color.g,color.b)
    return xyz.length/3-1
  }
  function solid(u,v,w,r,top,angle=0,bottom){
    const [x,z]=world(u,v)
    ctx.blocks.push({x,z,w:w*2,d:r*2,bottom:bottom??height(x,z)-.13,top,yaw:d.yaw-angle})
    obstacles.push({u,v,w,r,c:cos(angle),s:sin(angle)})
  }

  const base=new T.Color(0x786c60)
  const crest=[-Infinity,-Infinity,-Infinity]
  let prev
  for(let i=0;i<=58;i++){
    const v=-.58+(i+.36*jitter())*.027
    const edge=1-ramp(abs(v-.16),.47,.73)
    const mouth=1-ramp(abs(v-.008),.166,.298)
    const crack=max(0,cos(17*v+1.1*sin(7*v)))**18
    const lip=.127+.24*v+.045*sin(13*v)+.011*jitter()-.043*crack
    const back=-.236-.052*sin(6*v+.56)
    const gap=-.084+mouth*(.212+.061*v+.008*sin(33*v)+.008*jitter())
    const high=max(gap+.115,.286+.083*sin(5*v-.94)+.032*cos(v*17)-.047*crack+.019*jitter())
    const seam=gap+.46*(high-gap)+.007*sin(19*v)
    const segment=v<-.18?0:v>.24?2:1
    const row=[]
    function layer(u,h,light,vein=0){
      const a=u*(.61+.39*edge),b=h-(1-edge)*.5
      const stain=.5+.5*sin(17*v+12*h+cos(19*u))
      const color=base.clone().lerp(oxide,.42*stain).lerp(vein>0?quartz:mica,abs(vein))
      color.multiplyScalar(light*(1+.19*jitter())*(1-.56*crack))
      row.push(point(a,v,b,color))
      crest[segment]=max(crest[segment],xyz[xyz.length-2])
    }
    // Back of the joint, lower lip and a thin quartz
    // lens. A second fracture offsets the upper layers behind the lip.
    layer(back-.06,-.19,.16)
    layer(back+.023,-.14,.14)
    layer(back,.69*gap-.035,.085)
    layer(back-.03,gap,.075)
    layer(lip-.135,gap+.015,.13)
    layer(lip-.031,gap,.24,-.47)
    layer(lip,gap+.021,.52,-.4)
    layer(lip-.004,seam-.012,.9)
    layer(lip+.006,seam,.98,.26+.48*cos(v*8)**2)
    layer(lip+.004,seam+.007,.95,.14+.44*cos(v*8)**2)
    layer(lip-.024,seam+.012,.64,-.68)
    layer(lip-.016+.018*sin(21*v),.64*seam+.36*high,.83)
    layer(lip-.034+.024*cos(16*v),high-.031,.91)
    layer(lip-.087+.021*sin(14*v),high,1.05)
    layer(lip-.18,high+.009*sin(8*v),1.01)
    layer(lip-.214,high-.044,.62,-.63)
    layer(lip-.23,high-.029,.9)
    layer(back-.07,high+.01,.91)
    layer(back-.17,high-.06,.82)
    layer(back-.31,high*.54,.73,-.3)
    layer(back-.43,-.085,.31)
    if(prev)for(let j=0;j<row.length;j++){
      const k=(j+1)%row.length
      index.push(prev[j],prev[k],row[j],prev[k],row[k],row[j])
    }
    prev=row
  }
  // Leave the centre open underneath for the animal, just as at the
  // smaller dens. Only the heavier flanking slabs need additional boxes.
  solid(-.24,-.35,.32,.17,crest[0])
  solid(-.19,.018,.37,.29,crest[1],0,height(d.x,d.z)+.106)
  solid(-.125,.54,.43,.30,crest[2])

  // Broken slabs share the strike of the parent bed. Smaller splinters
  // lie in uneven fans at the toe, leaving a clear path to the opening.
  const shapes=new Map()
  function stone(u,v,w,r,h,angle){
    const kind=w>.105?Math.floor(6*rand()):6+Math.floor(2*rand())
    if(!shapes.has(kind)){
      const g=gneiss(kind,kind<6?1:0)
      g.computeBoundingBox()
      shapes.set(kind,g)
    }
    const g=shapes.get(kind),{position:p,color:c}=g.attributes
    const middle=g.boundingBox.getCenter(new T.Vector3()),size=g.boundingBox.getSize(new T.Vector3())
    const a=cos(angle),b=sin(angle),dip=.55*jitter(),start=xyz.length/3
    const tint=new T.Color(),light=.82+.42*rand()
    let top=-Infinity
    for(let i=0;i<p.count;i++){
      const l=2*(p.getX(i)-middle.x)/size.x,t=2*(p.getZ(i)-middle.z)/size.z
      const y=h*((p.getY(i)-middle.y)/size.y+.22+dip*l)
      tint.fromBufferAttribute(c,i).multiplyScalar(light*(.23+.87*ramp(y/h,-.02,.32)))
      point(u+w*l*a-r*t*b,v+w*l*b+r*t*a,y,tint)
      top=max(top,xyz[xyz.length-2])
    }
    for(const k of g.index.array)index.push(start+k)
    if(h>.13)solid(u,v,w,r,top,angle)
  }
  for(const slab of [
    [-.42,.73,.57,.34,.57,-.42],[-.12,1.07,.52,.33,.38,-.63],
    [.19,.71,.34,.23,.37,-.66],[.4,.52,.21,.13,.19,-.32],
    [-.63,.22,.43,.27,.42,-.21],[-.23,-.48,.39,.18,.27,.16],
    [.11,-.39,.22,.14,.17,-.31],[-.51,-.71,.34,.22,.15,-.58],
    [-1.05,1.34,.87,.57,.56,-.55],[-1.79,1.65,.63,.43,.4,-.24],
    [-2.8,-.86,.73,.37,.46,-.21],[-3.2,-1.57,.67,.33,.35,-.52],
    [-3.97,-2.15,.92,.52,.23,.14]
  ])stone(...slab)
  for(const [u,v,long,wide,count] of [
    [.35,.51,.58,.34,55],[.31,-.55,.63,.28,77],[.73,.6,.48,.5,53],
    [-.72,-.81,.78,.42,53],[-1.4,1.22,1.22,.74,40],[-2.15,-1.49,1.28,.63,68]
  ])for(let j=0;j<count;j++){
    const a=u+long*(rand()-rand()),b=v+wide*(rand()-rand())
    const w=.006+.092*rand()**3
    if(abs(b)<.16+w||a>.98&&abs(b-.36)<.26)continue
    stone(a,b,w,w*(.29+.54*rand()),w*(.32+.74*rand()),-.46+1.88*jitter())
  }

  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(index)
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()
  const growth=encrust({floor:height,normal},ctx.subsea,ctx.water,d,g)

  // The original reef's baked contact map stops at the edge of the
  // dive square. Fit a soft shadow to the sand underneath this lip.
  const shade=new T.PlaneGeometry(1.84,2.66,38,56)
  const p=shade.attributes.position,colors=[]
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)-.14,v=.26-p.getY(i)
    const [x,z]=world(u,v)
    p.setXYZ(i,x,height(x,z)+.0005,z)
    let density=0
    for(const o of obstacles){
      const a=u-o.u,b=v-o.v
      const q=((a*o.c+b*o.s)/(o.w+.102))**2+((b*o.c-a*o.s)/(o.r+.115))**2
      density=max(density,1-ramp(q,.06,1.25))
    }
    const fade=1-ramp(max(abs((u+.14)/.92),abs((v-.26)/1.33)),.76,1)
    colors.push(0,0,0,density*fade*.87)
  }
  shade.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  shade.computeBoundingSphere()
  const shadow=new T.Mesh(shade,new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-1
  }))
  shadow.name='Crab shelf · shade below the overhang'
  ctx.subsea.add(shadow)
  function draw(camera,t){
    const distance=camera.position.distanceTo(shade.boundingSphere.center)
    shadow.visible=camera.userData?.fullRange||distance<11
    shadow.material.opacity=camera.userData?.fullRange?1:1-ramp(distance,4,11)
    growth(camera,t)
  }
  function blocked(x,z,r){
    const u=(x-d.x)*fx+(z-d.z)*fz,v=(z-d.z)*fx-(x-d.x)*fz
    for(const o of obstacles){
      const a=u-o.u,b=v-o.v
      if(abs(a*o.c+b*o.s)<o.w+r&&abs(b*o.c-a*o.s)<o.r+r)return true
    }
    return false
  }
  return {geometry:g,draw,blocked}
}
