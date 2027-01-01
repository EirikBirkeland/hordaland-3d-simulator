import * as T from '../../../vendor/three/three.module.js'
import {clearance} from './clearance.js'
import {mesh} from './mesh.js'
import {forestCover} from '../terrain/horizon.js'
import {treeType} from '../terrain/treeline.js'
import {source} from '../village/plan.js'

function neighbourhood() {
  const grid = new Map()
  function reserve(x,z,r) {
    const key = Math.floor(x/6) + 65536*Math.floor(z/6)
    if (!grid.has(key)) grid.set(key,[])
    grid.get(key).push({x,z,r})
  }
  function isClear(x,z,r=0) {
    const span = r+3
    for (let i=Math.floor((x-span)/6); i<=Math.floor((x+span)/6); i++) {
      for (let j=Math.floor((z-span)/6); j<=Math.floor((z+span)/6); j++) {
        const list=grid.get(i+65536*j)
        if (list) for (const p of list) {
          if ((x-p.x)**2+(z-p.z)**2 < (r+p.r)**2) return false
        }
      }
    }
    return true
  }
  return {reserve,isClear}
}

// Place the roots on the same triangulated elevation field as the walker.
// Nested scales break up the boundary of the groves and the low heath.
const {sin,cos,abs,max,min,PI} = Math
const up = new T.Vector3(0,1,0)
const smooth = T.MathUtils.smoothstep
const stands = (x,z) => .5+.19*sin(x*.046+z*.058)+.17*cos(z*.074-x*.027)
                         +.12*sin(x*.135+z*.066)+.07*cos(x*.26-z*.21)
// Crown radius and tip height of the unscaled specimens, in metres.
const crowns={birch:[2.18,7.24],oak:[3.21,6.39],pine:[2.22,7.14],rowan:[1.98,5.03],spruce:[1.94,10]}

export function habitat(ctx,add) {
  const f=ctx.terrain, h=f.outcropHeight??f.height
  const [west,north,east,south]=f.bounds
  const densityScale=(east-west)*(south-north)/(780*940)
  const r=mesh().rng(11507)
  const trees=neighbourhood(), reef=neighbourhood()
  const point=new T.Vector3(), size=new T.Vector3(), mat=new T.Matrix4()
  const face=new T.Quaternion(), turn=new T.Quaternion()
  function place(name,x,y,z,n,s,yaw=2*PI*r(),stretch=1,variant=r()<.5?0:1) {
    if (max(abs(x),abs(z))<53) return
    face.setFromUnitVectors(up,n).multiply(turn.setFromAxisAngle(up,yaw))
    mat.compose(point.set(x,y,z),face,size.set(s,s*stretch,s*(.9+.2*r())))
    add(name,variant,mat)
  }
  const lx=82,lz=-197
  const frame=h(lx,lz)
  if (frame>3 && f.normal(lx,lz).y>.8)
    ctx.spots.push({id:'pine-point',name:'Pine headland',x:lx,z:lz,y:frame+1.65,heading:44,tilt:-7})
  const blocked=clearance(ctx),low=clearance({...ctx,spots:[]})
  // The larger crofts have open pasture around the barns, especially
  // along Nesjane. Keep these edges uneven and retain small fruit trees.
  const pasture=clearance({village:{sites:(ctx.village?.sites??[]).filter(site=>
    ['barn','house','farm'].includes(site.kind)).map(site=>{
      const span=site.kind==='house'?22:53
      return {...site,w:site.w+span,d:site.d+.72*span}
    })}})
  function landform(name,x,z,s,yaw) {
    const y=h(x,z)
    if (y<2.4 || blocked(x,z,2.7*s) || !trees.isClear(x,z,1.6*s)) return
    const n=f.normal(x,z)
    if (n.y<.74) return
    place(name,x,y-.24*s,z,n,s,yaw,.72+.25*r())
    trees.reserve(x,z,min(3,1.63*s))
    if (s>.68) ctx.blocks.push({x,z,yaw,w:s*3.65,d:s*1.7,bottom:y-1.45*s,top:y+.73*s})
  }

  function trunk(x,z,name,s,yaw,stretch,scrub=false) {
    const y=h(x,z)
    // The one-metre clearance permits low growth under power lines.
    if (y<2.7 || max(abs(x),abs(z))<53 || blocked(x,z,scrub?1:2.4*s+.7) || !trees.isClear(x,z,1.13*s)) return
    const n=f.normal(x,z)
    if (n.y<.75) return
    if(!scrub&&n.y>.89&&pasture(x,z,2.5*stands(x,z)+1)){
      if(name!=='rowan'||s>.92)return
    }
    stretch??=.83+.34*r()
    // Keep the same spacing and random sequence outside a flooded hollow.
    trees.reserve(x,z,(scrub?1.74:1.28)*s)
    const variant=r()<.5?0:1
    if(f.flooded?.(x,z))return true
    place(name,x,y-.04*s,z,up,s,yaw,stretch,variant)
    const [radius,height]=crowns[name]
    f.stone?.userData?.treeShade?.(name,x,y,z,radius*s,height*s*stretch)
    f.treeShade?.(name,x,y,z,radius*s,height*s*stretch)
    if (!scrub && x>=west && x<=east && z>=north && z<=south) {
      const w=s*(name==='oak'?.46:name==='pine'?.39:name==='spruce'?.34:.23)
      ctx.blocks.push({x,z,yaw,w,d:w,bottom:y-.42,top:y+2.75*s})
    }
    return true
  }

  // A second age class rises above the scattered trees, forming groups
  // with a shared height and species mix. Follow the lee of the exposed
  // ledges and open the canopy over the thin soil of the windward slopes.
  function matureStands() {
    if (!f.grid) return
    const {xmin,zmin,cols,rows,step}=f.grid
    const width=(cols-1)*step,depth=(rows-1)*step
    const seed=mesh().rng(57907)
    // Keep the lower orchard trees in the settlement. Leave sight lines
    // across the farmyards and some room for light around the houses.
    const gardens=clearance({village:{sites:(ctx.village?.sites??[]).map(site=>{
      const extra=['farm','barn'].includes(site.kind)?28:site.kind==='house'?16:7
      return {...site,w:site.w+extra,d:site.d+extra*.76}
    })}})
    for (let i=0;i<width*depth*.14;i++) {
      const x=xmin+width*seed(),z=zmin+depth*seed(),y=h(x,z)
      if (y<2.7) continue
      const ny=f.normal(x,z).y
      if (ny<.75) continue
      const cover=forestCover(x,y,z,ny)
      const lee=smooth(h(x-13,z+5)-y,-6,3)
      const grove=smooth(stands(x,z)+.21*(lee-.5),.24,.65)
      // The scattered trees thin out past the walkable limits. Carry
      // these stands all the way to the surveyed grid perimeter using
      // the density field and species mix on the adjoining mountainside.
      const edge=smooth(max(west-x,north-z,x-east,z-south),46,117)
      const density=(.023+.81*grove)*(1-edge)+.78*edge
      if (seed()>density*cover || gardens(x,z,2.3)) continue
      const name=treeType(x,y,z,ny,seed())
      const shelter=cover*(.44+.56*lee)
      const s=(.72+.56*seed())*(.91+.25*shelter+.10*grove*(1-edge))
      const stretch=.93+.22*seed()+.19*shelter*(1-edge)
      const yaw=name==='pine'?.38+1.61*(seed()-.5):2*PI*seed()
      trunk(x,z,name,s,yaw,stretch)
    }
  }

  // The mapped power cuts carry low scrub. Keep tall crowns out of the
  // full corridor, with coppice higher at its ragged margins. The lowest
  // wire is at least 6.5 m above grade. Even the birch here stays under 4 m.
  function coppice() {
    if (!f.grid) return
    const {xmin,zmin,step,cols,rows}=f.grid
    const seed=mesh().rng(22000)
    for (const line of source) {
      if (line?.tags?.power!=='minor_line') continue
      for(let i=1;i<line.points.length;i++){
        const [x,z]=line.points[i-1],[u,v]=line.points[i]
        const length=Math.hypot(u-x,v-z)
        if(!length)continue
        const dx=(u-x)/length,dz=(v-z)/length
        for(let j=0;j<length*3.8;j++){
          const along=length*seed(),across=18*seed()-9
          const X=x+dx*along-dz*across,Z=z+dz*along+dx*across
          if(X<xmin||Z<zmin||X>xmin+(cols-1)*step||Z>zmin+(rows-1)*step)continue
          if(h(X,Z)<3)continue
          const fringe=smooth(abs(across)+1.8*sin(.23*X+.17*Z),1,7)
          const grove=smooth(stands(X,Z)+.17*cos(.68*X-.23*Z),.14,.68)
          if(seed()>(.23+.77*fringe)*(.19+.81*grove))continue
          const s=(.22+.26*seed())*(.67+.33*fringe)
          const name=seed()<.34*fringe?'birch':'rowan',stretch=.82+.21*seed()
          trunk(X,Z,name,s,2*PI*seed(),stretch,true)
        }
      }
    }
  }

  // A pair of low, wind-shaped pines open onto the bridge. Short plants
  // sit close enough to see the heather tips at standing eye level.
  if (frame>3) {
    trunk(lx-2.2,lz-8.5,'pine',1.1,.11)
    trunk(lx+8.3,lz+1.44,'pine',.94,.4)
    trunk(lx-5.8,lz-5.9,'birch',.84,.2)
    landform('outcrop',lx-3,lz-5.5,.67,.3)
  }

  for (let i=0;i<6100*densityScale;i++) {
    const x=west+(east-west)*r(), z=north+(south-north)*r()
    const y=h(x,z)
    if (y<2.4 || r()<stands(x,z)*.79) continue
    const yaw=.36+.4*sin(.026*z+.01*x)+.42*(r()-.5)+(r()<.5?PI:0)
    landform('outcrop',x,z,.54+.72*r(),yaw)
  }

  // Continue tree silhouettes past the walkable edge onto the outer
  // shoulders of the same terrain grid. Avoid a ruler-straight treeline.
  const margin=f.grid?112:0
  const oaks=[]
  for (let i=0;i<92500*densityScale;i++) {
    const x=west-margin+(east-west+2*margin)*r(), z=north-margin+(south-north+2*margin)*r()
    const y=h(x,z)
    if (y<2.7) continue
    const grove=stands(x,z)
    const exposed=smooth(y,2.7,8)*(1-.39*smooth(y,35,55))
    const edge=max(west-x,north-z,x-east,z-south)
    if (r()>(.05+.79*smooth(grove,.22,.72))*(.28+.72*exposed)*(1-smooth(edge,69,112))) continue
    // Wind blows towards +X, -Z. A rise upwind shelters the hollows,
    // while the exposed crests and steep faces favour scattered pines.
    const lee=smooth(h(x-13,z+5)-y,-5,2)
    const shelter=lee*smooth(f.normal(x,z).y,.76,.94)*smooth(y,2.7,5)
    const forest=.49+.29*sin(.054*x+.021*z)+.22*sin(.031*z-.027*x)
    const choice=r()
    const s=(.57+.62*r())*(.74+.28*exposed+.16*grove)
    const pine=.07+.42*(1-shelter)
    const spruce=y>7?.5*smooth(forest,.6,.92):0
    // Allow a wider crown only where it clears buildings and the verge.
    const oak=choice<.13*shelter && grove>.38 && !blocked(x,z,4.4*s+.7)
    const name=oak?'oak':choice>1-pine?'pine':choice>1-pine-spruce?'spruce':
      choice<.31?'rowan':'birch'
    const yaw=name==='pine'?.32+1.38*(r()-.5):name==='oak'?.39+.9*(r()-.5):2*PI*r()
    if (trunk(x,z,name,s,yaw) && oak && grove>.66 && edge<0) oaks.push([x,z])
  }

  // Short rowan and slender birch saplings gather below the older oaks
  // and in pockets of soil on either side of the Fv570 cuttings.
  function youngTrees() {
    // In the Fv570 views the canopy steps down through shrubs and ferns
    // at the verge. Leave the exposed rock faces and sight lines open.
    const scrub=mesh().rng(46570)
    function undergrowth(x,z,dx,dz,side) {
      for(let i=0;i<21;i++){
        const along=(scrub()-.5)*16, across=side*(3.3+6*scrub())
        const X=x+along*dx+across*dz,Z=z+along*dz-across*dx
        const y=h(X,Z)
        if(y<1.6||Z<north||Z>south) continue
        const fern=scrub()<.48,s=fern?.88+scrub():.73+1.19*scrub()
        if(blocked(X,Z,(fern?.42:1.14)*s)) continue
        const n=f.normal(X,Z)
        if(n.y<.74) continue
        place(fern?'fern':'juniper',X,y-.08*s,Z,n.lerp(up,.61).normalize(),s,2*PI*scrub(),.8+.35*scrub())
      }
    }
    function pocket(x,z,dx,dz,count,seed) {
      for (let j=0;j<count;j++) {
        const a=seed()*2*PI,t=cos(a)*(2+6*seed()),b=sin(a)*(1+3*seed())
        const X=x+dx*t+dz*b,Z=z+dz*t-dx*b
        const slender=seed()<.62
        const s=slender?.48+.29*seed():.38+.31*seed()
        trunk(X,Z,slender?'birch':'rowan',s,2*PI*seed(),slender?1.28+.44*seed():.79+.31*seed())
      }
    }
    const woodland=mesh().rng(49058)
    for (const [x,z] of oaks) {
      if (woodland()>.24) continue
      const angle=woodland()*PI
      pocket(x,z,cos(angle),sin(angle),5,woodland)
    }
    // Space the groups by distance along the bend, independent of
    // how finely each road segment has been subdivided.
    for (const road of ctx.village?.roads??[]) {
      if (![5,23,25].includes(road.id)) continue
      const seed=mesh().rng(28231+road.id)
      let step=4+seed()*8
      for (let i=1;i<road.points.length;i++) {
        const [x,z]=road.points[i-1],[u,v]=road.points[i]
        const length=Math.hypot(u-x,v-z)
        if (!length) continue
        const dx=(u-x)/length,dz=(v-z)/length
        for (;step<length;step+=5+seed()*12) {
          const side=seed()<.65?-1:1
          const edge=side*road.w*.5
          undergrowth(x+dx*step+dz*edge,z+dz*step-dx*edge,dx,dz,side)
          const d=side*(road.w*.5+8+seed()*10)
          const X=x+dx*step+dz*d,Z=z+dz*step-dx*d
          if (Z<north || h(X,Z)<2.7 || f.normal(X,Z).y<.82) continue
          trunk(X,Z,'birch',.77+.32*seed(),2*PI*seed(),1.14+.23*seed())
          pocket(X,Z,dx,dz,6+Math.floor(seed()*10),seed)
        }
        step-=length
      }
    }
  }

  // Small cover grows in colonies. The low grasses and thrift can occupy
  // thin pockets among the rocks that are too exposed for trees.
  function patch(x,z,strong=false) {
    const y=h(x,z)
    if (y<.77 || low(x,z,.34)) return
    const grove=stands(x,z), type=r()
    const name=y<2.7 ? (type<.29?'flowers':'grass') :
      type<.11?'juniper':type<.18 && grove>.47?'fern':type<.43?'heather':type<.51?'flowers':'grass'
    const span=name==='juniper'?1.11:name==='heather'||name==='fern'?.46:.21
    const count=strong?14:name==='juniper'?2:3+Math.floor(r()*4)
    const reach=(.96+span*1.05)*(strong?1.48:1)
    for (let j=0;j<count;j++) {
      const a=2*PI*r(),d=r()*reach
      const X=x+cos(a)*d,Z=z+sin(a)*d,Y=h(X,Z)
      const s=.52+.78*r()
      if (Y<(name==='flowers'?.72:name==='grass'?1.04:2.19) || (name==='juniper'?blocked:low)(X,Z,s*span)) continue
      const n=f.normal(X,Z)
      if (n.y<(name==='heather'||name==='juniper'?.84:.72) || name==='juniper' && !trees.isClear(X,Z,.35)) continue
      const yaw=name==='grass'?.35+1.58*(r()-.5):2*PI*r()
      const variant=name==='flowers'?(Y<4?0:1):r()<.5?0:1
      if (name!=='heather') n.lerp(up,.49).normalize()
      place(name,X,Y-(name==='heather'?.063:.021)*s,Z,n,s,yaw,.83+.25*r(),variant)
    }
  }
  for (let i=0;i<60000*densityScale;i++) patch(west+(east-west)*r(),north+(south-north)*r())
  for (let i=0;i<40;i++) patch(lx+14*(r()-.5),lz+14*(r()-.5),true)

  // Sample only cells near the intertidal band. Separate the bladderwrack
  // from the longer subtidal fronds and keep the original dive untouched.
  for (let z=north;z<south;z+=3) for (let x=west;x<east;x+=3) {
    const y=h(x+1.5,z+1.5)
    if (y>2.8 || y< -9 || max(abs(x),abs(z))<54) continue
    const density=.48+.27*sin(.43*x+.39*z)+.25*cos(.66*z-.19*x)
    const count=1+Math.floor(12*density)
    for (let i=0;i<count;i++) {
      const X=x+3*r(), Z=z+3*r(), Y=h(X,Z)
      if (Y>.53 || Y< -6.5 || blocked(X,Z,.5) ||
          f.isClear && !f.isClear(X,Z,.23)) continue
      const n=f.normal(X,Z)
      if (n.y<.34) continue
      const choice=r(),s=.6+.56*r()
      // The broad sand flat has isolated stones and sparse wrack in
      // patches. Leave the usual intertidal cover along rocky banks.
      if(X< -380&&X> -571&&Z< -244&&Z> -448&&Y>-.54&&Y<.08&&n.y>.973){
        const pocket=sin(.32*X-.14*Z)+cos(.4*Z+.2*X)
        if(pocket<1.59||choice>.30)continue
      }
      if (Y< -2.4) {
        if (choice>.32 || !reef.isClear(X,Z,.27)) continue
        n.lerp(up,.77).normalize()
        place('kelp',X,Y-.048,Z,n,s)
        reef.reserve(X,Z,s*.48)
      } else if (Y> -1.91 && reef.isClear(X,Z,.16)) {
        if (choice<.18) {
          place('boulder',X,Y-.075*s,Z,n,s)
          reef.reserve(X,Z,s*.56)
        } else if (Y<.38 && choice<.75) {
          const floating=Y<-.18
          if (floating) n.lerp(up,.47).normalize()
          place('wrack',X,Y-.008,Z,n,s,2*PI*r(),1,floating?1:0)
          reef.reserve(X,Z,s*.26)
        }
      }
    }
  }
  // Blasted stone protects the toes of the bridge embankments. Seat each
  // piece in the local grade, letting the banks break through in patches.
  const armour=mesh().rng(25709)
  for (const road of ctx.village?.roads??[]) {
    if(![5,23,25].includes(road.id)||!road.normals)continue
    for(const start of (road.id===5?[true,false]:[road.id===25])){
      const pts=road.points
      let distance=0
      for(let j=1;j<pts.length&&distance<30;j++){
        const a=start?j-1:pts.length-j,b=start?j:pts.length-1-j
        const [x,z]=pts[a],[u,v]=pts[b],length=Math.hypot(u-x,v-z)
        const [nx,nz]=road.normals[a]
        for(let k=0;k<length*175;k++){
          const t=armour(),s=distance+length*t
          if(s<.65||s>30)continue
          const d=(armour()<.5?1:-1)*(4.6+armour()*8.4)
          const X=x+(u-x)*t+nx*d,Z=z+(v-z)*t+nz*d,Y=h(X,Z)
          const toe=3.6-2.85*smooth(s,3,24)+.45*sin(.85*s+.7*d)+.31*sin(X*2.4+Z*1.3)
          if(Y<-.72||Y>toe||Y>road.ys[a]-.5||h(X+nx*d*.75,Z+nz*d*.75)>1.4)continue
          const n=f.normal(X,Z)
          if(n.y>.95||n.y<.28)continue
          const density=1-smooth(s+1.6*sin(.9*s+Y),19,29)
          if(armour()>density)continue
          const size=(.64+.66*armour())*(1-.36*smooth(Y-toe,-1.4,0))
          if(!reef.isClear(X,Z,size*.17))continue
          place('boulder',X,Y-.22*size,Z,n,size,2*PI*armour(),.72+.24*armour(),armour()<.5?0:1)
          reef.reserve(X,Z,size*.16)
        }
        distance+=length
      }
    }
  }
  // Finish the woodland after the low cover so its layout cannot move
  // the established wildflower patches or intertidal colonies.
  youngTrees()
  matureStands()
  coppice()
  return reef.isClear
}
