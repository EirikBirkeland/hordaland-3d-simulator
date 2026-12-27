import {concrete} from '../finishes.js'
import {random} from '../../../sites.js'

// Galvanised standards marking the start of the ferry approach, matching
// the existing parking lights. The local +Z axis faces the carriageway.
function standard(v,at,s){
  const {x,z,nx,nz}=at(s,-4.77)
  const m=v.g.near(210).local(x,v.height(x,z),z,Math.atan2(nx,nz))
  const n=m.near(90),metal=0x929c9e
  m.rod([0,-.26,0],[0,.16,0],.168,{layer:concrete,color:0x85847d},10)
  m.rod([0,.16,0],[0,1.47,0],.088,0x747c7d,8)
  m.rod([0,1.47,0],[0,6.09,0],.065,metal,8)
  m.rod([0,6.06,0],[0,6.33,.42],.046,metal)
  m.rod([0,6.33,.42],[0,6.47,1.23],.04,metal)
  m.box(0,6.49,1.47,.34,.119,.76,0x60686d)
  n.box(0,6.42,1.56,.296,.028,.52,0xd5dbd7)
  n.box(0,.826,.08,.087,.302,.024,0x495152)
  n.box(0,.826,.095,.079,.279,.012,metal)
  for(const side of [-1,1]){
    n.rod([0,.82+side*.112,.102],[0,.82+side*.112,.111],.009,0x50585a)
    n.rod([side*.128,.126,0],[side*.128,.205,0],.021,0x676e6e)
  }
}

// A little fan of crushed stone in front of the racks and a pair of
// partly overgrown wheel paths up to the mapped BKK cabinet (site 121).
export function gravel(v,at,s,side,length,r){
  const g=v.g.near(90),base=at(s).w
  const drive=length>3
  const chips=g.finish(concrete,[.94,0,.66],[.41,0,-.88])
  const colors=drive?[0x736956,0x928b7e,0x847e67,0x999386,0x716b55]:
    [0x756f5e,0x979184,0x938b7c,0x8d8777,0x736e56]
  let previous
  const count=Math.ceil(length/.31)
  for(let i=0;i<=count;i++){
    const d=.14+(length-.14)*i/count
    const span=(drive?1.72:1.31)+.58*Math.max(0,1-d/1.64)**2
    const row=[-span-.14*r(),-.69*span,-.27*span,.27*span,.69*span,span+.14*r()].map((u,k)=>{
      const {x,z}=at(s+u,(d+base)*side)
      const edge=!k||k===5||!i||i===count
      return [x,v.height(x,z)+(edge?-.012:.032+.009*r()),z]
    })
    if(previous)for(let j=0;j<5;j++){
      const shadow=j===0||j===4 ? .69 : 1
      g.quad(previous[j],previous[j+1],row[j+1],row[j],chips(colors[j]),
        [shadow,shadow*.96,shadow*1.06,shadow])
    }
    previous=row
  }
}

// Galvanised grates in short cast collars beside the low points of the
// verge. Fit one plane to the local slope so all the bars stay straight.
function drain(v,at,s,side){
  const g=v.g.near(90),u=side*(at(s).w+.74)
  function floor(a,b){
    const {x,z}=at(s+a,u+b)
    return v.height(x,z)
  }
  const base=floor(0,0),ds=floor(.5,0)-floor(-.5,0),du=floor(0,.5)-floor(0,-.5)
  function p(a,b,h){
    const {x,z}=at(s+a,u+b)
    return [x,base+ds*a+du*b+h,z]
  }
  function top(a,b,w,d,h,paint){
    g.quad(p(a-w,b-d,h),p(a+w,b-d,h),p(a+w,b+d,h),p(a-w,b+d,h),paint)
  }
  const cast={layer:concrete,color:0x98968a}
  const rim=[[-.39,-.31],[.39,-.31],[.39,.31],[-.39,.31]]
  for(let i=0;i<4;i++){
    const a=rim[i],b=rim[(i+1)%4]
    g.quad(p(...a,.036),p(...b,.036),p(...b,-.08),p(...a,-.08),cast)
  }
  top(0,0,.39,.31,.036,cast)
  top(0,0,.31,.229,.045,0x555851)
  top(0,0,.286,.202,.055,0x282b28)
  for(let i=-4;i<=4;i++)top(i*.06,0,.014,.205,.065,0x696b60)
  top(0,0,.292,.017,.073,0x76776e)
}

const flecks=[0xc4bbab,0x898682,0xa19e94,0x82786a,0x666462]
function shoulder(v,path,r){
  const {at,length,id}=path,g=v.g.near(90)
  // Leave room at each side road. The ferry loop and the bridge
  // abutments already have their own fully modelled shoulders.
  const openings={115:[],23:[183,393],5:[87],25:[110,217,303]}[id]
  for(const side of [-1,1])for(let s=2;s<length-2;s+=.41+r()*1.09){
    if(openings.some(d=>Math.abs(s-d)<5))continue
    if(r()>.54+.24*Math.sin(.47*s+side))continue
    const w=at(s).w
    for(let j=0;j<3;j++){
      const {x,z}=at(s+.44*r(),side*(w+.31+.38*r()))
      const h=v.height(x,z)
      const radius=.019+.064*r()**2
      const tint=flecks[Math.floor(flecks.length*r())]
      const b=g.local(x,h,z,Math.PI*2*r())
      const peak=[radius*.1,radius*.67,0]
      const a=[-radius,-.022,-radius*.46],c=[radius,-.012,-radius*.66]
      const d=[radius*.36,-.018,radius]
      for(const [u,f] of [[a,c],[c,d],[d,a]])b.tri(u,peak,f,tint,[.48,1.34,.56])
    }
  }
}

// The rural planting pass stops where the continuous edge lines begin.
// Carry the clipped grass down the final two-lane slope to the queue.
function grasses(v,path,r){
  const g=v.g.near(90)
  for(const side of [-1,1])for(let s=.35;s<path.length-.3;s+=.33){
    const {w}=path.at(s)
    const cover=.56+.18*Math.sin(.63*s+side)+.15*Math.cos(.29*s)
    for(let j=0;j<6;j++){
      if(r()>cover)continue
      const d=.7+(j+r())*.34
      if(side<0&&d<1.7&&[3,6,34.5,37].some(k=>Math.abs(s-k)<.62))continue
      if(side>0&&Math.abs(s-25)<2.5)continue
      const {x,z}=path.at(s+.24*r(),side*(w+d))
      const f=g.local(x,v.height(x,z),z,r()*Math.PI*2)
      const h=(.04+.084*d)*(.68+.74*r())
      const tint=r()<.23?0x9c9955:0x788f43
      for(let i=0;i<7;i++){
        const a=2.4*i,dx=Math.cos(a),dz=Math.sin(a),width=.015+.018*r()
        const lean=.11+.16*r()
        f.tri([dx*.055+dz*width,-.029,dz*.055-dx*width],
          [dx*.055-dz*width,-.029,dz*.055+dx*width],
          [lean*dx,h*(.52+.65*r()),lean*dz],tint,[.33,.54,1.66])
      }
      if(j>2&&r()<.14){
        const tip=[.07,1.39*h,.038]
        f.tri([-.012,-.035,0],[.012,-.035,0],tip,0x7e873e)
        f.disc(...tip,.027,.023,0xe0b84b)
      }
    }
  }
}

export function maintenance(v,paths){
  const [landing,island,,inland]=paths
  const r=random(13570)
  for(const s of [6,34.5])standard(v,landing.at,s)
  gravel(v,island.at,221,-1,8.95,r)
  for(const path of paths)shoulder(v,path,r)
  grasses(v,landing,r)
  for(const [path,s,side] of [[landing,3,-1],[landing,37,-1],[island,174,-1],
    [island,362,-1],[inland,59,1],[inland,67,-1],[inland,257,1]])drain(v,path.at,s,side)
}
