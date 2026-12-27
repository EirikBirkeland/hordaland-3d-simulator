import {wood} from './finishes.js'
import {foundation,siding} from './siding.js'

// Cladding and foundation details are interpretations of the mapped volumes.
// Each wall frame faces +Z, with zero at the finished floor and nominal wall.
const sill=-.08, recess=.09
function shade(rgb,k){
  return (Math.round((rgb>>16)*k)<<16) |
    (Math.round(((rgb>>8)&255)*k)<<8) | Math.round((rgb&255)*k)
}

function panel(g,l,r,b,t,z,color){
  g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],color)
}

// A narrow soffit shadow follows both slopes. A plain wall set back behind
// the boards remains at a distance, so only the fine surface is culled.
function shell(g,site,half,rise,eave,paint){
  const {wall,h,trim}=site, z=-.066, top=eave+rise
  siding(g,half,sill,eave,rise,paint(wall),z)
  for(const side of [-1,1]){
    const x=half*side
    g.quad([0,top,z],[x,eave,z],[x,eave,0],[0,top,0],shade(wall,.79))
    g.quad([0,top,0],[x,eave,0],[x,h,0],[0,h+rise,0],shade(wall,.68))
    // L-shaped corner boards cover the ends of both courses.
    const a=x-side*(site.modern?.076:.118),b=x+side*.032
    const end=h-.03
    panel(g,a,b,sill-.012,end,.032,trim)
    g.quad([a,sill-.012,z],[a,sill-.012,.032],[a,end,.032],[a,end,z],shade(trim,.77))
  }
}

function clapboards(g,site,half,rise,eave,paint){
  const pitch=site.kind==='farm'?.136:.156
  const rows=Math.round((eave-sill)/pitch), n=Math.round(rise/pitch)
  let bottom=sill, width=half
  for(let i=0;i<rows+n;i++){
    const u=i<rows?0:(i+1-rows)/n
    const top=i<rows?sill+(eave-sill)*(i+1)/rows:eave+rise*u
    const end=half*(1-u)
    const color=shade(site.wall,.979+.007*((site.id+3*i)%7))
    // A pitched lap face and its narrow, shaded underside share an edge.
    const a=[-width,bottom+.008,.012],b=[width,bottom+.008,.012]
    g.quad([-width,bottom,0],[width,bottom,0],b,a,shade(color,.73))
    const value=y=>Math.min(1,.61+(y-sill),.5+1.08*(eave+rise-y))
    const lo=value(bottom),hi=.93*value(top)
    if(end>0)g.quad(a,b,[end,top,0],[-end,top,0],paint(color),[lo,lo,hi,hi])
    else g.tri(a,b,[0,top,0],paint(color),[lo,lo,hi])
    bottom=top
    width=end
  }
}

function vertical(g,site,half,rise,eave,paint){
  // Pair the boards about the centre so the ridge never slices a panel.
  const n=Math.ceil(half/.168)
  const top=x=>eave+rise*(1-Math.abs(x)/half)
  for(let i=-n;i<n;i++){
    const a=half*i/n,b=half*(i+1)/n,c=b-.013
    const color=shade(site.wall,.956+.011*((site.id+5*(i+n))%9))
    g.quad([a,sill,0],[c,sill,.012],[c,top(c)-.46,.012],[a,top(a)-.46,0],paint(color),[.78,.78,1,1])
    g.quad([a,top(a)-.46,0],[c,top(c)-.46,.012],[c,top(c),.012],[a,top(a),0],paint(color),[1,1,.46,.46])
    g.quad([c,sill,.012],[b,sill,0],[b,top(b),0],[c,top(c),.012],shade(color,.72))
  }
}

export function house(v){
  for(const site of v.sites){
    const {kind,w,d,x,y,z,yaw,modern}=site
    if(kind!=='house'&&kind!=='farm'&&kind!=='cabin')continue
    v.g.local(x,y,z,yaw).footing(v.ctx.terrain,w,d)
    for(let i=0;i<4;i++){
      const gable=i%2,angle=yaw+i*Math.PI/2
      const half=(gable?d:w)/2,offset=(gable?w:d)/2
      const s=Math.sin(angle),c=Math.cos(angle)
      const px=x+s*offset,pz=z+c*offset
      const g=v.g.local(px,y,pz,angle)
      const rise=gable?site.rise:0
      const eave=site.h-(gable?.115:.19)
      const pitch=kind==='farm'?.136:.156
      const step=(eave-sill)/Math.round((eave-sill)/pitch)
      const paint=modern?g.finish(wood,[24*half/Math.ceil(half/.168),0,0],[0,4,0]):
        g.finish(wood,[0,24*step,0,-sill/(24*step)],[4,0,0])
      foundation(v,g,site,half,sill,recess,modern?0x928f88:0xa09d94)
      shell(g,site,half,rise,eave,paint)
      const cladding=modern?vertical:clapboards
      // The narrow lap joints alias into bands at distance. Keep the backing wall.
      cladding(g.near(32),site,half,rise,eave,paint)
    }
  }
}
