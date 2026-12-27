import {random} from '../../../sites.js'
import {concrete} from '../finishes.js'

// Short runs of fitted stone at the feet of the steepest road cuts.
// Each row retreats a little into the hillside. The courses step down
// at both ends of the wall and return below the surveyed slope.
const cuts=[
  // Way, first and last stations, signed offset, number of courses
  [115,1,33,-6.38,3],
  [23,58,72,-5.44,3],
  [23,82,97,-5.28,2],
  [23,311,362,-5.25,4],
  [25,245,276,-5.32,2],
  [25,261,317,5.37,4]
]
const stone=[0x797a78,0x978b7e,0x938e86,0x747475,0x9e9b93,0x767578,0x848477,0x908b7e]

function course(v,r,at,from,to,u,row){
  const g=v.g.near(210),n=g.near(90),side=Math.sign(u)
  const rock=g.finish(concrete,[1.65,.04,.69],[.08,1.09,1.31])
  const height=.39,base=height*row-.09
  while(from<to){
    let end=from+.69+r()*1.06
    if(to-end<.49)end=to
    const width=end-from
    const face=u+side*(.12*row+.04*(r()-.5))
    const color=rock(stone[Math.floor(r()*stone.length)])
    const skew=.057*(r()-.5),split=.04+.08*r()
    function point(t,h,depth){
      const {x,y,z}=at(from+width*t,face+side*depth)
      return [x,y+base+height*h+skew*(t-.5),z]
    }
    // Embed an irregular split face between the chipped edges. Dark
    // returns meet behind the bevels so the bank never shows through.
    const a=point(.037+r()*.075,.12+r()*.08,-split)
    const b=point(.97-r()*.055,.09+r()*.13,-.08)
    const c=point(.935-r()*.097,.8+r()*.16,-.04)
    const d=point(.055+r()*.08,.83+r()*.1,-split+.022)
    const low=row?-.02:-1.15
    const A=point(0,low,.06),B=point(1,low,.06),C=point(1,1,.085),D=point(0,1,.085)
    const l=point(.006,.24+r()*.48,-.025),m=point(.99,.29+r()*.46,-.02)
    g.quad(a,b,c,d,color,[.74,.82,1.03,1.13])
    g.quad(A,B,b,a,color,[.25,.27,.57,.48])
    g.quad(c,C,D,d,color,[1.05,.63,.67,1.16])
    g.quad(a,l,D,d,color,[.74,.5,.63,.88])
    g.tri(A,l,a,color,[.27,.44,.54])
    g.quad(b,c,C,m,color,[.57,.91,.53,.46])
    g.tri(B,b,m,color,[.29,.58,.44])
    const left=point(0,.98,.73),right=point(1,.98,.73)
    g.quad(D,C,right,left,color,[1.02,1.16,.64,.55])
    g.quad(A,l,D,left,color,[.37,.53,.59,.48])
    g.quad(B,m,C,right,color,[.38,.48,.61,.42])
    g.quad(A,B,right,left,0x49453e,[.37,.37,.78,.78])
    const heel=t=>{
      const [x,y,z]=point(t,-.3,1.25)
      return [x,Math.min(y,v.height(x,z)-.16),z]
    }
    g.quad(left,right,heel(1),heel(0),0x635e4e)
    if(r()<.29){
      // A mineral seam crosses one facet. Offset it towards the road
      // along the local normal so it cannot flicker into the surface.
      const band=(q,t)=>{
        const {nx,nz}=at(from)
        const p=q.map((x,j)=>x+(c[j]-x)*t)
        p[0]-=side*nx*.005
        p[2]-=side*nz*.005
        return p
      }
      const f=.12+.47*r()
      n.quad(band(a,f),band(b,f+.18),band(b,f+.223),band(a,f+.073),0x9f998b)
    }
    from=end
  }
}

export function banks(v,paths){
  const r=random(47318)
  for(const [id,start,end,u,rows] of cuts){
    const {at}=paths.find(p=>p.id===id)
    for(let row=0;row<rows;row++){
      const from=start+row*(1.55+r()),to=end-row*(1.8+1.4*r())
      course(v,r,at,from,to,u,row)
    }
  }
}
