import * as T from '../../../vendor/three/three.module.js'
import {clearance} from './clearance.js'
import {mesh} from './mesh.js'

// Two-lane sections of Fv570, excluding the bridge spans and ferry queue.
const highway = road => !road.bridge && [5,23,25].includes(road.id)
const smooth = T.MathUtils.smoothstep

export function verges(ctx,add) {
  const {terrain,village}=ctx
  if (!village?.roads) return
  const [west,north,east,south]=terrain.bounds
  // Use the ordinary gravel shoulder margin for short plants. Keep the
  // larger setbacks at abutments and all the existing site exclusions.
  const roads=village.roads.map(road=>highway(road)?{...road,kind:'residential'}:road)
  const blocked=clearance({...ctx,village:{...village,roads},spots:[]})
  const farms=(village.sites??[]).filter(s=>s.kind==='farm'||s.kind==='barn')
  const up=new T.Vector3(0,1,0),point=new T.Vector3(),scale=new T.Vector3()
  const face=new T.Quaternion(),turn=new T.Quaternion(),matrix=new T.Matrix4()
  const {sin,cos}=Math
  const {rng}=mesh()

  function plant(x,z,depth,flower,r) {
    if (x<west || x>east || z<north || z>south || blocked(x,z,.10)) return
    const y=terrain.height(x,z)
    if (y<1.6) return
    const n=terrain.normal(x,z)
    // Let outcrops break through on the steep parts of the bank.
    if (r()>smooth(n.y,.78,.92)*smooth(y,1.6,3.2)) return
    // The short clipped edge grades into taller patches on the bank.
    // Sample in world space so the pattern continues round the bends.
    const lush=.5+.23*sin(.72*x+.28*z)+.17*cos(.41*x-.93*z)+.10*sin(2.8*x+2.15*z)
    const cut=smooth(depth+.4*lush,.87,2.34)
    const dry=.38+.29*sin(.16*x+.31*z)-.48*(lush-.42)
    const bloom=flower>=0
    const variant=bloom ? flower : Number(r()<dry)
    const width=bloom ? 1.12+.53*r() : .81+.36*r()+.12*lush
    const height=bloom ? 1.15+.36*cut+.47*r() :
      (.32+.61*cut)*(.61+.58*lush+.46*r())
    const yaw=bloom ? r()*2*Math.PI : .39+.57*sin(.46*x+.39*z)+1.8*(r()-.5)
    n.lerp(up,bloom ? .78 : .31).normalize()
    face.setFromUnitVectors(up,n).multiply(turn.setFromAxisAngle(up,yaw))
    matrix.compose(point.set(x,y-.012,z),face,scale.set(width,height,width))
    add(bloom?'flowers':'grass',variant,matrix)
  }

  for (const road of village.roads) {
    const {points,normals,id,w}=road
    const main=highway(road),track=id===36 || id===41
    if (!main && !track && (road.kind!=='service'||road.bridge||!farms.length)) continue
    const stride=main ? .318 : .43
    const r=rng(73091+id), clump=rng(21713+id), detail=rng(28202+id)
    let next=stride*r()
    for (let i=1;i<points.length;i++) {
      const [x,z]=points[i-1], [u,v]=points[i]
      const length=Math.hypot(u-x,v-z)
      if (!length) continue
      const dx=(u-x)/length,dz=(v-z)/length
      for (;next<length;next+=stride) {
        const X=x+dx*next,Z=z+dz*next
        if (X<west-11 || X>east+11 || Z<north-11 || Z>south+11) continue
        // Follow the shoulder mitres where the lane changes direction.
        const t=next/length
        const nx=normals ? (1-t)*normals[i-1][0]+t*normals[i][0] : dz
        const nz=normals ? (1-t)*normals[i-1][1]+t*normals[i][1] : -dx
        // Plant only the stretches of other lanes passing a farmyard.
        let farm=0
        if (!main && !track) {
          for (const s of farms)
            farm=Math.max(farm,1-smooth((s.x-X)**2+(s.z-Z)**2,28**2,53**2))
          if (!farm) continue
        }
        for (const side of [-1,1]) {
          const bank=.53+.26*sin(X*.37+Z*.16+side)+.21*cos(X*.16-Z*.35-side)
          const cover=main || track ? 1 : farm
          // Jitter within small cells on the mown strip. Gradually open
          // up the spacing into drifts of longer grass at the field edge.
          const rows=main ? 10 : 7
          for (let j=0;j<rows;j++) {
            const q=j+r()
            const depth=.71+stride*q+.054*Math.max(q-4,0)**2
            const fringe=smooth(depth,1.66,main ? 5 : 4.3)
            if (r()>cover*(.76+.35*bank)*(1-fringe*(1-.47*bank))) continue
            const d=side*(w*.5+depth),a=(r()-.5)*stride*1.48
            plant(X+dx*a+nx*d,Z+dz*a+nz*d,depth,-1,detail)
          }
          // Thrift on the exposed banks, with cream yarrow and yellow
          // hawkbit appearing in small, irregular colonies among the grass.
          const exposed=id===5
          if (clump()>stride*(exposed ? .43 : .23)*cover) continue
          const type=clump()<(exposed ? .24 : .04) ? 0 : clump()<.47 ? 1 : 2
          const offset=1.01+1.81*clump(),spread=.49+1.56*clump()
          const count=3+Math.floor(6*clump())
          for (let j=0;j<count;j++) {
            const a=(clump()-clump())*spread,depth=offset+(clump()-clump())*.87
            const d=side*(w*.5+depth)
            plant(X+dx*a+nx*d,Z+dz*a+nz*d,depth,type,detail)
          }
        }
      }
      next-=length
    }
  }
}
