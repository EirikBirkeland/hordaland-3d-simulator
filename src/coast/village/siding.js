import {concrete} from './finishes.js'

// Signed local height at the wall, with positive z facing out.
export function grade(v,g,x,z=0){
  return v.height(g.x+g.c*x+g.s*z,g.z-g.s*x+g.c*z)-g.y
}

// Cast in bays against the bank. Run a band of moisture up from the
// actual grade and another narrow band of shade under the projecting sill.
export function foundation(v,g,s,half,sill,recess,stone){
  const edge=half-recess,z=-recess,cap=sill-.124
  const count=Math.ceil(2*edge/1.65)
  const base=Math.min(-.85,s.low-s.y-.65)
  const finish=g.finish(concrete,[3.4,0,0],[0,3.4,0])
  const line=x=>{
    const ground=grade(v,g,x,z),wet=Math.min(cap-.035,ground+.41)
    return [Math.max(base,Math.min(wet-.04,ground)),wet]
  }
  let l=-edge,[a,y0]=line(l)
  for(let i=1;i<=count;i++){
    const r=edge*(2*i/count-1),[b,y1]=line(r)
    const k=.88+.027*((i*13+s.id)%7)
    const color=finish(stone)
    g.quad([l,base,z],[r,base,z],[r,b,z],[l,a,z],color,[.24,.24,.47*k,.47*k])
    g.quad([l,a,z],[r,b,z],[r,y1,z],[l,y0,z],color,[.47*k,.47*k,.91*k,.91*k])
    g.quad([l,y0,z],[r,y1,z],[r,cap,z],[l,cap,z],color,[.91*k,.91*k,.84*k,.84*k])
    l=r
    a=b
    y0=y1
  }
  g.quad([-edge,cap,z],[edge,cap,z],[edge,sill,z],[-edge,sill,z],finish(stone),[.71,.71,.31,.31])
  g.quad([-half,sill,.012],[half,sill,.012],[edge,sill,z],[-edge,sill,z],0x46433e)
}

// At long distances retain the same softened edges as the individual
// courses. Split at the ridge so the falloff tracks both slopes.
export function siding(g,half,bottom,eave,rise,color,z=0){
  // The long walls of sheds and workshops weather in broad patches that
  // still read when individual seams are smaller than one pixel.
  const foot=bottom+.39,n=Math.ceil(half/3.3)
  const height=i=>eave+rise*(1-Math.abs(i)/n)
  const exposure=i=>.95+.087*Math.sin(2.13*i+g.x+g.z*.71)
  for(let i=-n;i<n;i++){
    const left=half*i/n,right=half*(i+1)/n
    const l=height(i),r=height(i+1),a=exposure(i),b=exposure(i+1)
    const strip=(y0,y1,y2,y3,lo,hi)=>g.quad(
      [left,y0,z],[right,y1,z],[right,y2,z],[left,y3,z],color,[a*lo,b*lo,b*hi,a*hi])
    strip(bottom,bottom,foot,foot,.55,.97)
    strip(foot,foot,r-.52,l-.52,.97,1)
    strip(l-.52,r-.52,r-.14,l-.14,1,.77)
    strip(l-.14,r-.14,r,l,.77,.36)
  }
}
