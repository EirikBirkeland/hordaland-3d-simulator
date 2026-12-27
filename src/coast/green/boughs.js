// Build in tree-local space. Every sheet stays attached to its own fork
// when seen from the deck, the hill above it or the reflected camera.
const {sin,cos}=Math
const corner=(p,u,v,a,b)=>p.map((x,j)=>x+a*u[j]+b*v[j])

// The normals follow the volume of the whole branch, independent of which
// side of a leaf we see. Save the corner data until the bark is flat-shaded.
export function spray(g,p,u,v,tile,low,high,axis) {
  const i=g.positions.length/3
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const points=corners.map(([a,b])=>corner(p,u,v,a,b))
  const normals=corners.map(([a,b])=>{
    const [x,y,z]=corner([0,0,0],u,v,a,b)
    const f=.78/Math.hypot(x,y,z)
    return [.46*cos(axis)+f*x,.46+f*y,.46*sin(axis)+f*z]
  })
  g.quad(...points,low,low,high,high)
  g.sprays.push({i,tile,normals})
}

// Place the same primary fans at every range. Give them oblique planes
// and asymmetrical tips so an aerial view still has depth and coverage.
export function canopy(g,p,a,w,h,color,lod,pendent=false) {
  const r=g.rng(Math.imul(p[0]*1024,3191)^Math.imul(p[1]*1024,7529)^Math.imul(p[2]*1024,9011))
  const tile=()=>r()<.5?1:2
  function blade(center,angle,width,height,slope,shade,light,shape) {
    const c=cos(angle),s=sin(angle)
    const u=[width*c,(r()-.5)*.54*height,width*s]
    const v=[-s*width*slope,height,c*width*slope]
    spray(g,center,u,v,shape,g.tint(color,shade),g.tint(color,light),a)
  }
  const angle=a+(r()-.5)*1.1
  blade(p,angle,1.29*w,1.08*h,.26+.28*r(),.66,1.21,tile())
  blade(p,angle+1.29+.56*r(),1.23*w,1.24*h,-.39-.18*r(),.69,1.17,pendent?3:tile())
  if(lod===2)return

  // A sloping upper fan catches skylight above the darker forks.
  blade([p[0],p[1]+h*.25,p[2]],a+.54,1.03*w,.43*h,.89,.82,1.19,tile())
  for(let j=0;j<(lod===1?2:10);j++){
    const t=a+2.4*j+r()*.7,f=.62+.24*r()
    const lift=(r()-.42)*1.06
    const q=[p[0]+w*f*cos(t),p[1]+h*lift,p[2]+w*f*sin(t)]
    const size=.27+.26*r()
    blade(q,t+.65+r(),w*size,h*size*(pendent?1.34:.95),r()-.5,
          .71+.14*lift,1.14+.16*r()+.16*lift,pendent?3:tile())
    if(!lod){
      const base=[p[0]-.011*sin(t),p[1]-.016,p[2]+.011*cos(t)]
      g.tri(p,base,q,0x574634)
    }
  }
}
