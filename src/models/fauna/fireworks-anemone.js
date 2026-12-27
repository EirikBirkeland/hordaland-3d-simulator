import * as T from '../../../vendor/three/three.module.js'

const {PI, sin, cos, pow, min, max} = Math
const tau = 2*PI
const {smoothstep} = T.MathUtils

// A section in millimetres, from the mud line up the exposed tube,
// over the flared column and down into the pharynx. Last field is LOD.
const wall = [
  [17.5, 0, 0x4f372c, 0],
  [17, 2, 0x93775e, 2],
  [15.9, 6, 0xb99970, 3],
  [16.2, 8.2, 0x946644, 1],
  [16.4, 9.3, 0xd6b485, 0],
  [15.5, 9.9, 0xe4bc91, 2],
  [14.4, 9.1, 0x7d4a36, 3],
  [13.7, 8.6, 0x522f29, 1],
  [13.35, 9.1, 0x874334, 3],
  [13.3, 11, 0xa86250, 1],
  [13.5, 15, 0xd68b72, 3],
  [13.7, 24, 0xe89c78, 0],
  [13.9, 33, 0xf8bb97, 2],
  [14.5, 45, 0xffcfab, 1],
  [15.1, 51, 0xf89c76, 3],
  [16.9, 55.5, 0xc35d47, 2],
  [18.8, 58.2, 0xa44938, 1],
  [19.3, 60.2, 0xf19875, 0],
  [18.7, 61.9, 0xffd3a0, 2],
  [16.8, 62.5, 0xffdfad, 1],
  [14.2, 62.4, 0xf3b074, 3],
  [11.5, 62, 0xe9834d, 2],
  [8, 61.8, 0xb44729, 1],
  [6, 62.4, 0xee8c50, 3],
  [4.5, 63.1, 0xffb974, 3],
  [4, 63.4, 0xffd997, 2],
  [3.6, 63.3, 0xc85435, 1],
  [3.3, 62.7, 0x7a2420, 3],
  [3, 61.4, 0x47191e, 0],
  [2.8, 59, 0x270e16, 2]
]

const pearl = new T.Color(0xfff9e9), apricot = new T.Color(0xffbc8b)
const amber = new T.Color(0xe68047), umber = new T.Color(0x873c27)

export function build(id, level='high') {
  const lod = ['low','medium','high','master'].indexOf(level)
  const xyz = [], rgb = [], index = []
  const colour = new T.Color()
  function point(x,y,z,c) {
    xyz.push(x*.001, y*.001, z*.001)
    rgb.push(min(c.r,1), min(c.g,1), min(c.b,1))
    return xyz.length/3-1
  }
  // A point at each end closes each sweep. Rings run counterclockwise
  // when viewed from the tip. At distance two edges describe a ribbon.
  function join(a,b,n,first,last) {
    for(let j=0; j<(n===2?1:n); j++) {
      const k=(j+1)%n
      if(first) index.push(a,b+k,b+j)
      else if(last) index.push(a+j,a+k,b)
      else index.push(a+j,a+k,b+j, a+k,b+k,b+j)
    }
  }
  const n = [8,18,48,192][lod]
  let prev = point(0,0,0,colour.set(0x4f372c))
  for(const [r,y,tint,detail] of wall) {
    if(detail>lod) continue
    const row=xyz.length/3, base=new T.Color(tint)
    const tube=y<10, mouth=1-smoothstep(r,3,7)
    for(let j=0;j<n;j++) {
      const a=tau*j/n
      const folds=sin(36*a+.04*y+sin(5*a)+.15*r)
      const scallop=sin(3*a)+.46*cos(7*a+.1*y)
      const sand=sin(79*a+7*y)*cos(23*a-8*y)
      const rr=r*(1+.022*scallop+.009*folds+(tube ? .009*sand : 0))
      const h=y+min(y/8,1)*(tube ? .7*scallop+.12*sin(21*a) : .51*scallop+.1*folds)*(1-.94*mouth)
      colour.copy(base).multiplyScalar(.91+.06*scallop+(tube ? .29*sand : .105*folds+.033*cos(a*12)))
      point(rr*cos(a),h,-rr*sin(a)*(1-.78*mouth),colour)
    }
    join(prev,row,n,y===0,false)
    prev=row
  }
  join(prev,point(0,57,0,colour.set(0x1b0b12)),n,false,true)

  const axis=new T.Vector3(), across=new T.Vector3(), second=new T.Vector3()
  const offset=new T.Vector3()
  function crown(inner,count,steps,sides) {
    const path=Array.from({length:steps+1},()=>new T.Vector3())
    for(let j=0;j<count;j++) {
      // Four staggered rows of long fishing tentacles. The lowest fan
      // hangs down while the highest reaches up into the water column.
      const rank=inner?j%3:[0,2,1,3][j%4]
      const q=2.399963*j+(inner?1.6:0)
      const a=tau*(j+.12*sin(q))/count
      const ca=cos(a), sa=sin(a)
      const ripple=sin(q*21+5*sin(19*a))
      const reach=inner?18+3*cos(2*q)+1.4*rank:117+9*sin(q*3)+4*cos(a*5)+6*ripple
      const spread=inner?1.33-.21*rank:.19+.315*rank+.09*sin(3*a)+.07*cos(q)+.09*ripple
      const bend=inner?-.74+.32*sin(q):.63+.2*sin(q*2)+.16*cos(4*a)
      const root=inner?6.5+1.65*rank:17.7-.82*rank
      const height=inner?60.9:57.7+1.03*rank
      const width=(inner ? .65 : 1.14)*(1+.1*cos(q))*[2.6,1.68,1.32,1][lod]
      const wave=sin(q*5)
      // A few coiling ends switch to a smaller arc, with the tangent
      // continuous at the join. Keep the tightest curls on the close LODs.
      const coils=!inner && sin(q+4*ripple)>.958
      const endBend=bend+(coils ? (rank>1?1:-1)*[5,7,11,13][lod] : 0)
      // Project a curved centreline radially, then add the common drift
      // and smaller independent ripples in the distal ends.
      for(let k=0;k<=steps;k++) {
        const t=k/steps, t2=t*t, tip=t2*t
        const u=coils?min(.76,t):t, pitch=spread-u*bend, endPitch=pitch-(t-u)*endBend
        const r=root+reach*((sin(spread)-sin(pitch))/bend+(sin(pitch)-sin(endPitch))/endBend)
        const y=height+reach*((cos(pitch)-cos(spread))/bend+(cos(endPitch)-cos(pitch))/endBend)
        const sway=inner?1.7*t2*wave:t2*(4.5*wave+4*sin(q+t*6)+2*sin(t*12+q*3))
        const drift=t2*(inner?1.5:8.7)
        path[k].set(ca*r+sa*sway+drift,
                    y+tip*(inner ? .8 : 5)*sin(2*q-8*t),
                    -sa*r+ca*sway-.48*drift)
      }
      let previous=sides===2 ? -1 : point(path[0].x,path[0].y,path[0].z,umber)
      across.set(-sa,0,-ca)
      const phase=.16*sin(2*q)
      for(let k=0;k<steps;k++) {
        const t=k/steps, p=path[k]
        const radius=width*pow(1-t,.66)*(1+.046*cos(9*t+q))
        axis.subVectors(path[k+1],path[max(0,k-1)]).normalize()
        second.crossVectors(axis,across).normalize()
        across.crossVectors(second,axis)
        const band=lod<2?0:pow(.5+.5*cos(tau*(5.6*t+phase)),lod===3?6:3)
        const row=xyz.length/3
        for(let s=0;s<sides;s++) {
          const theta=tau*s/sides, stripe=sin(theta)
          offset.copy(across).multiplyScalar(cos(theta)).addScaledVector(second,stripe)
          if(inner) colour.copy(amber).lerp(apricot,.38+.25*wave).lerp(pearl,.59*t)
          else colour.copy(apricot).lerp(pearl,.45+.47*smoothstep(t,0,.36)+.058*wave)
          colour.lerp(umber,band*(inner ? .17 : .72+.23*wave)*(1-.35*t))
            .multiplyScalar((.69+.265*smoothstep(t,0,.2))*(.96+.068*stripe+.043*cos(q)))
          point(p.x+radius*offset.x,p.y+radius*offset.y,p.z+radius*offset.z,colour)
        }
        if(k || sides>2) join(previous,row,sides,!k,false)
        previous=row
      }
      const end=path[steps]
      join(previous,point(end.x,end.y,end.z,pearl),sides,false,true)
    }
  }
  crown(false,[36,56,108,168][lod],[4,6,13,34][lod],[2,3,3,6][lod])
  crown(true,[12,18,42,84][lod],[2,3,6,15][lod],[2,3,3,5][lod])

  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(index)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.39}))
  mesh.name='Tube, fluted disc and two crowns'
  const group=new T.Group()
  group.name='Fireworks anemone'
  group.userData.size=.285
  group.add(mesh)
  return group
}
