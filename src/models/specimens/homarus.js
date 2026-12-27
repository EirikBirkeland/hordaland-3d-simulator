import * as T from '../../../vendor/three/three.module.js'

// Homarus gammarus. Dimensions in mm. The 320 mm length excludes feelers,
// marginal setae and chelipeds. See research/field/photos/lobster.md.
const {sin,cos,abs,exp,PI,max,min,sqrt,floor,imul}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const up=V(0,1), forward=V(1), sides=[-1,1], tau=PI*2
const mix=(a,b,t)=>a+(b-a)*t
const sat=x=>min(1,max(0,x))
const smooth=x=>x*x*(3-2*x)
const ramp=(a,b,t)=>smooth(sat((t-a)/(b-a)))
const hill=x=>exp(-x*x)
const ink=new T.Color(0x0e1724), tar=new T.Color(0x24171b), navy=new T.Color(0x142942)
const blue=new T.Color(0x28517b), lake=new T.Color(0x4786ac), powder=new T.Color(0x88b6c3)
const porcelain=new T.Color(0xfff9dd), horn=new T.Color(0xd5ac71), sand=new T.Color(0xd1884c)
const ochre=new T.Color(0xa84522), coral=new T.Color(0xe56a32), rust=new T.Color(0x6b2921)
const wine=new T.Color(0x471525), amber=new T.Color(0xec9336), bronze=new T.Color(0x84502b)
const black=new T.Color(0x090c12), white=new T.Color(0xf5ffff)
const tint=(base,other,t)=>base.clone().lerp(other,sat(t))

// Noise in object space keeps the shell pattern continuous at the wrap and
// recognisable through changes in mesh resolution. Marks occur in clusters,
// with a diffuse, pale blue border and small, sharply defined white cores.
function hash(x,y,z){
  let k=imul(x,1597334677)^imul(y,3812015801)^imul(z,2798796415)
  k=imul(k^(k>>>16),0x45d9f3b)
  k=imul(k^(k>>>16),0x45d9f3b)
  return ((k^(k>>>16))>>>0)/4294967296
}
function noise(p,frequency){
  const x=p.x*frequency,y=p.y*frequency,z=p.z*frequency
  const i=floor(x),j=floor(y),k=floor(z),a=smooth(x-i),b=smooth(y-j),c=smooth(z-k)
  const lo=mix(mix(hash(i,j,k),hash(i+1,j,k),a),mix(hash(i,j+1,k),hash(i+1,j+1,k),a),b)
  const hi=mix(mix(hash(i,j,k+1),hash(i+1,j,k+1),a),mix(hash(i,j+1,k+1),hash(i+1,j+1,k+1),a),b)
  return mix(lo,hi,c)
}

// A random centre within each cell of a jittered lattice. Small clusters
// are made of overlapping lobes, rather than thresholded grid values.
function spot(p,warp){
  const x=(.8*p.x-.6*p.y)*.155,y=(.48*p.x+.64*p.y-.6*p.z)*.163,z=(.36*p.x+.48*p.y+.8*p.z)*.174
  const i=floor(x),j=floor(y),k=floor(z)
  const dx=x-i-.234-.532*hash(i,j,k),dy=y-j-.234-.532*hash(k+2,i,j),dz=z-k-.234-.532*hash(j,k-3,i)
  const radius=.062+.148*hash(j+11,i,k)
  const d=dx*dx+dy*dy+dz*dz
  const lobe=(dx-.091)**2+(dy+.073)**2+(dz-.063)**2
  return min(d,lobe*2.47)/(radius*radius)+.56*(warp-.5)
}

// Shape-preserving Hermite profile, for the continuous outline of palm,
// cutting edges and terminal hook. Prevent overshoot at the thin tips.
function section(table,t){
  let i=1
  while(i<table.length-1&&table[i][0]<t)i++
  const a=table[i-1],b=table[i],prev=table[i-2],next=table[i+1]
  const span=b[0]-a[0], f=sat((t-a[0])/span), h=f*(1-f)
  const slope=(p,q,k)=>(q[k]-p[k])/(q[0]-p[0])
  const harmonic=(p,q)=>p*q<=0?0:2*p*q/(p+q)
  return a.slice(1).map((v,n)=>{
    const k=n+1,m=slope(a,b,k)
    const l=prev?harmonic(slope(prev,a,k),m):m,r=next?harmonic(m,slope(b,next,k)):m
    return mix(v,b[k],smooth(f))+span*h*((1-f)*l-f*r)
  })
}

export function buildLobster(detail='high'){
  const master=detail==='master',near=master||detail==='high', low=detail==='low'
  const res=(l,m,h,d)=>master?d:near?h:low?l:m
  const positions=[],colors=[],indices=[]
  let state=532087
  const random=()=>((state=imul(1664525,state)+1013904223)>>>0)/4294967296

  function enamel(p,spots=1,bright=0){
    const broad=noise(p,.071), patches=noise(p,.178)
    const grain=near?noise(p,.486):.5
    const vein=.51*broad+.34*patches+.15*grain
    const color=tint(ink,blue,.71*ramp(.29,.796,vein))
    color.lerp(lake,sat(.124*ramp(.55,.8,vein)+.67*bright))
    // Warm dust beneath the blue cuticle. Most of the dorsal shield is
    // unmarked. Opaque white flecks collect in small, scattered groups.
    color.lerp(bronze,.16*ramp(.58,.91,grain))
    if(master&&spots>0){
      const d=spot(p,grain)
      const weight=spots*(.03+.97*ramp(.46,.70,broad))
      color.lerp(powder,.29*weight*ramp(1.94,.72,d))
      color.lerp(white,.93*weight*ramp(1.18,.53,d))
      const granule=noise(p,1.078)
      color.lerp(porcelain,.32*spots*ramp(.827,.958,grain+.14*(granule-.5)))
      color.multiplyScalar(.65+.62*granule)
    }
    return color.multiplyScalar(min(1,.756+.389*grain))
  }
  function vertex(p,c){
    positions.push(.001*p.x,.001*p.y,.001*p.z)
    colors.push(sat(c.r),sat(c.g),sat(c.b))
    return positions.length/3-1
  }

  // On a coarser shell, one bright vertex would bleed over centimetres.
  // Split selected faces about their incentres for a bounded fleck instead.
  function flakes(first,density){
    if(master||low)return
    const last=indices.length
    for(let j=first;j<last;j+=3){
      if(hash(j,105,309)>density)continue
      const ids=indices.slice(j,j+3)
      const pts=ids.map(i=>V().fromArray(positions,3*i).multiplyScalar(1000))
      const [a,b,c]=pts
      const normal=b.clone().sub(a).cross(c.clone().sub(a))
      if(normal.y<-.19*normal.length()||normal.lengthSq()<5)continue
      const w=[b.distanceTo(c),c.distanceTo(a),a.distanceTo(b)]
      const sum=w[0]+w[1]+w[2],mid=V()
      for(let i=0;i<3;i++)mid.addScaledVector(pts[i],w[i]/sum)
      const radius=min(1.95,normal.length()/sum)*(.81+.17*hash(j,81,7))
      const center=vertex(mid,tint(powder,white,.65+.35*hash(j,67,43)))
      const ring=pts.map((p,i)=>{
        const dir=p.clone().sub(mid).normalize()
        const color=new T.Color().fromArray(colors,3*ids[i])
        return vertex(mid.clone().addScaledVector(dir,1.09*radius),color)
      })
      for(let i=0;i<3;i++){
        const k=(i+1)%3
        const q=pts[i].clone().lerp(pts[k],.5).sub(mid).normalize()
        const color=new T.Color().fromArray(colors,3*ids[i])
        const h=vertex(mid.clone().addScaledVector(q,radius),color)
        indices.push(ids[i],ids[k],h, ids[k],ring[k],h, ids[i],h,ring[i], h,ring[k],center)
        if(i===0){
          indices[j]=ring[i]
          indices[j+1]=h
          indices[j+2]=center
        }else indices.push(ring[i],h,center)
      }
    }
  }

  // Each shell, spine and seta is closed. Around a cross section, the
  // second radial axis is tangent cross first axis, including on the left.
  function loft(n,rows,root,tip,ring){
    const base=positions.length/3
    for(let j=0;j<rows;j++){
      const row=ring(j/(rows-1),j)
      for(let i=0;i<n;i++){
        row(tau*i/n,i)
        const a=base+j*n+i,b=base+j*n+(i+1)%n
        if(j)indices.push(a-n,b-n,a,b-n,b,a)
        else indices.push(root,b,a)
        if(j===rows-1)indices.push(tip,a,b)
      }
    }
  }
  function oval(o,rx,ry,rz,color,n=res(4,6,9,16),paint=null){
    const rows=Math.max(2,Math.round(n*.58))
    loft(n,rows,vertex(o.clone().add(V(-rx)),color),vertex(o.clone().add(V(rx)),color),(_,j)=>{
      const a=PI*((j+1)/(rows+1)-.5),x=sin(a),r=cos(a)
      return angle=>{
        const y=r*cos(angle),z=r*sin(angle)
        const p=o.clone().add(V(rx*x,ry*y,rz*z))
        vertex(p,paint?paint(p,x,y,z):color)
      }
    })
  }
  // Transport a local up direction along a curved, tapering path.
  // Each node is [centre, radius, colour, optional height/width].
  function tube(nodes,n=res(3,4,6,12),initial=up,paint=null){
    const [first,,base]=nodes[0],[end,r,tip]=nodes[nodes.length-1]
    const rows=nodes.length-(r===0?1:0)
    let u=initial
    loft(n,rows,vertex(first,base),vertex(end,tip),(_,j)=>{
      const [center,radius,color,flat=1]=nodes[j]
      const t=nodes[Math.min(nodes.length-1,j+1)][0].clone().sub(nodes[Math.max(0,j-1)][0]).normalize()
      if(abs(u.dot(t))>.995)u=abs(t.y)<.8?up:forward
      const v=t.clone().cross(u).normalize()
      u=v.clone().cross(t)
      return a=>{
        const off=u.clone().multiplyScalar(radius*flat*cos(a)).addScaledVector(v,radius*sin(a))
        const p=off.clone().add(center)
        vertex(p,paint?paint(p,color,a,j,off):color)
      }
    })
  }
  function spine(a,b,r,base=blue,tip=porcelain,band=sand){
    const path=[[a,r,base],[a.clone().lerp(b,.38),.72*r,band],[b,0,tip]]
    if(master)path.splice(2,0,[a.clone().lerp(b,.65),r*.5,tip],[a.clone().lerp(b,.91),r*.19,tip])
    tube(path,res(3,3,5,10))
  }
  function seta(a,b,r,c=horn){
    const bend=a.clone().lerp(b,.57)
    bend.y+=r*1.6
    tube([[a,r,c],[bend,.55*r,c],[b,0,porcelain]],3)
  }

  // Branchiostegite with a rolled posterior rim, paired gill chambers,
  // post-cervical and antennal grooves, and a narrowing gastric shield.
  function shellPoint(t,a){
    const c=cos(a),s=sin(a),d=abs(s)
    const shoulder=hill((t-.32)/.28)
    const width=31.6+3.1*shoulder-8*t**4
    const height=33.4+2.9*shoulder-10.3*t**4
    const seam=.505+.169*(1-c)+.030*hill((c-.43)/.24)
    const groove=hill((t-seam)/.015)*ramp(-.45,.15,c)
    const saddle=hill((t-seam+.052)/.014)*ramp(-.17,.56,c)
    const flank=hill((c-.29+.98*(t-.21)**2)/.048)*ramp(.63,.41,t)*ramp(.02,.17,t)
    const cheek=hill((c-.07-.34*(t-.7))/.062)*ramp(.63,.83,t)
    const orbit=hill((c-.62)/.25)*ramp(.86,1,t)
    const rim=hill((t-.023)/.018)+.45*hill((t-.984)/.016)
    const keel=hill((d-.46)/.132)*ramp(.6,.965,t)*ramp(.15,.5,c)
    const fold=groove+.57*saddle+.69*flank+.73*cheek+.5*hill(s/.036)*ramp(.62,.88,c)
    const lip=hill((c+.54)/.047)
    const r=.992-.061*fold+.038*rim+.046*keel-.087*orbit+.024*lip-.033*hill(t/.01)
    const x=-17+128*t+d*d*(3+4*t)+2.3*shoulder-7*orbit
    const y=51+2.7*t+r*height*c*(1-.17*ramp(-.46,-1,c))
    const p=V(x,y,s*r*width*(1-.091*c))
    if(master){
      const h=.39*(noise(p,.82)-.5)+.32*(noise(p,.239)-.5)
      p.y+=c*h
      p.z+=s*h
    }
    return {p,fold,lip,rim,keel,orbit}
  }
  // The conspicuous pale patch sits behind and below each eye. Its edge
  // breaks into yellow flecks across the lower margin of the gill cover.
  function flankPaint(p,c){
    const x=p.x,y=p.y
    if(x<6||y>65||y<29)return c
    const grain=noise(p,.489), smear=noise(p,.159)
    const cheek=((x-107+.25*(y-52))/7.3)**2+((y-51)/5.9)**2
    const splash=ramp(.92,.12,cheek+.53*(smear-.5)+.45*(grain-.5))
    const flecks=ramp(.63,.86,.46*smear+.54*grain)*hill((y-39)/7.8)
    c.lerp(amber,.89*flecks+.75*splash)
    return c.lerp(porcelain,.96*ramp(.17,.77,splash)+.5*flecks)
  }
  function thorax(){
    const first=indices.length
    loft(res(9,16,54,262),res(6,13,38,193),vertex(V(-19,49),ink),vertex(V(118,49),navy),t=>a=>{
      const {p,fold,lip,rim,keel,orbit}=shellPoint(t,a),c=cos(a)
      const belly=ramp(-.47,-.73,c)
      const color=enamel(p,.41+.55*(1-c*c),.14*rim+.13*keel+.17*lip)
      color.lerp(ochre,.76*hill((c+.61)/.052)+.61*hill(t/.012))
      color.lerp(horn,.93*belly).multiplyScalar(1-.47*fold-.53*orbit-.35*belly)
      if(near)flankPaint(p,color)
      vertex(p,color)
    })
    flakes(first,.034)
    if(low)return
    for(const s of sides){
      // Supraorbital and antennal teeth with lower secondary cusps.
      for(const [a,t,dx,h,w] of [[.54,.912,15,5,4],[.54,.795,9,3.9,3.2],[1.26,.947,12,2.8,3.3],[1.32,.881,7,1.9,2.3]]){
        const {p}=shellPoint(t,a*s),normal=V(0,cos(a),s*sin(a))
        spine(p.clone().addScaledVector(normal,-1.7),p.add(V(dx*.75,h*.82,s*3)),.82*w,navy,porcelain,ochre)
      }
      // Granulation is concentrated on the cheeks, not the dorsal shield.
      if(master)for(let j=0;j<160;j++){
        const t=.69+.289*random(),a=s*(.73+1.17*random())
        const {p}=shellPoint(t,a),w=.33+.67*random()
        p.y-=.53*w*cos(a)
        p.z-=.53*w*sin(a)
        oval(p,w,.88*w,.94*w,flankPaint(p,enamel(p,.47,.04)),6)
      }
    }
  }

  // Pleon. Six individually overlapping tergites. The double bend at the
  // sides gives the pleura a distinct overhang above the swimmerets.
  const cuts=[-16,-31,-49,-65,-81,-97,-117]
  const line=x=>51-25*((x+16)/101)**2
  function abdomen(){
    for(let k=0;k<6;k++){
      const x0=cuts[k+1]-1,x1=cuts[k]+3,first=indices.length
      loft(res(6,10,32,164),res(3,5,12,52),vertex(V(x0-.33,line(x0)),ink),vertex(V(x1+.62,line(x1)),ink),t=>{
        const x=mix(x0,x1,t),f=-(x+16)/101
        const r=.943+.048*hill((t-.145)/.068)-.107*ramp(.47,.99,t)-.117*hill(t/.047)
        const w=(31.1-9.1*f*f)*r,h=(32.6-15.8*f)*r
        return a=>{
          const c=cos(a),s=sin(a),u=sin(PI*t)**.82
          const eave=hill((c+.465)/.206)*u
          const flange=hill((c-.122)/.094)*ramp(.87,.17,t)
          const belly=ramp(-.47,-.7,c),lip=hill((t-.129)/.066)
          const p=V(x-5.4*eave-1.7*flange-1.75*s*s,
            line(x)+c*h*(1-.39*belly)-eave*(k===1?11:7.2),
            w*s*(1-.068*c+.035*flange+.119*eave-.32*belly))
          const color=enamel(p,.26+.45*s*s,.159*lip+.114*flange)
          color.lerp(ochre,.78*hill((t-.044)/.036)+.46*eave**3)
          color.lerp(porcelain,.24*eave**5+.67*belly+.14*hill((t-.084)/.041))
          color.multiplyScalar(1-.31*hill((t-.24)/.046)-.57*ramp(.57,.94,t)-.37*belly)
          vertex(p,color)
        }
      })
      flakes(first,.013)
      if(near)for(const s of sides){
        const x=cuts[k]-(k===0?5:3),z=29.5-8*((x+16)/101)**2
        const p=V(x,line(x)+1,s*z)
        oval(p,3.3,3,1.7,blue,res(4,6,8,22),(_,dx,dy)=>{
          const r=sqrt(dx*dx+dy*dy)
          return tint(ink,blue,.63*hill((r-.79)/.13)).lerp(bronze,.42*hill(r/.56))
        })
      }
    }
  }
  function fan(){
    // Telson and two paired uropods. Each outer blade has a transverse
    // diaeresis, with a row of spines marking the edge of its basal article.
    for(let blade=-2;blade<=2;blade++){
      const i=abs(blade),s=Math.sign(blade)
      const root=V(-108,25-2.65*i,6.8*blade),end=V([-160,-157,-145][i],12-3.8*i,[0,22,44][i]*s)
      function bladePoint(t,d,v=0){
        const w=[16.4,13.5,12.3][i]*(.51+.49*sin(PI*t*.767))*sqrt(1-ramp(.725,1,t)**1.71)
        const p=root.clone().lerp(end,t)
        const rib=hill((abs(d)-.48)/.09)+.47*hill(d/.126)
        const ray=max(0,cos(d*30))**4
        p.z+=d*w
        p.x+=d*w*blade*.282
        p.y+=(v*(i===0?.229:.184)+.103*(1-d*d)+.055*rib+.016*ray)*w-1.45*sin(t*PI)
        return {p,rib,ray}
      }
      loft(res(5,9,20,78),res(4,7,13,56),vertex(root,ink),vertex(end,horn),u=>a=>{
        const t=u*.991,d=-sin(a)
        const {p,rib,ray}=bladePoint(t,d,cos(a))
        const seam=i===2?hill((t-.623+.031*d*s)/.018):0
        const edge=max(ramp(.79,.966,t),.69*ramp(.91,1,abs(d)))
        const c=enamel(p,.67,.21*rib+.089*ray)
        c.lerp(ochre,.93*edge).lerp(horn,.69*ramp(.936,1,t))
        c.multiplyScalar((.58+.42*ramp(0,.52,t))*(1-.52*seam))
        vertex(p,c)
      })
      if(!master)continue
      for(let j=0;j<102;j++){
        const a=PI*(j+.33)/102,t=.733+.265*sin(a),d=cos(a)
        const {p}=bladePoint(t,d)
        const tip=p.clone().add(V(-.64-3*random()*sin(a),-.19,2.6*d+.64*blade))
        seta(p,tip,.085+.071*random(),sand)
      }
      if(i===2)for(let j=0;j<14;j++){
        const d=(j/14-.47)*1.91,t=.603-.031*d*s
        const {p}=bladePoint(t,d,sqrt(1-d*d))
        spine(p.clone().add(V(0,-.63)),p.add(V(-1.94,.71,.65*s)),.64,blue,horn)
      }
    }
  }

  // Articulated limbs. Each podomere swells just inside its ends and
  // turns under into the dark socket. The lighter underside curves up
  // the sides into irregular longitudinal bands.
  function segment(a,b,r,R,flat=1,arm=false){
    const dir=b.clone().sub(a).normalize()
    const lateral=dir.clone().cross(abs(dir.y)>.958?forward:up).normalize()
    const normal=lateral.clone().cross(dir)
    const center=t=>a.clone().lerp(b,t).addScaledVector(normal,r*.209*sin(t*PI))
    const n=arm?res(5,7,13,47):res(3,4,7,23)
    const rows=arm?res(4,6,10,47):res(2,4,7,18)
    loft(n,rows,vertex(a,tar),vertex(b,tar),t=>{
      const w=mix(r,R,t)*(.954+.079*sin(t*PI)-.22*(hill(t/.091)+hill((1-t)/.101)))
      const mid=center(t)
      return ang=>{
        const d=cos(ang),l=sin(ang)
        const ridge=max(0,cos(ang*4))**7,groove=hill((d-.37)/.104)
        const shoulder=hill((t-.78+.086*d)/.184)+.89*hill((t-.163+.052*l)/.124)
        const radius=w*(.958+.058*ridge-.054*groove+.113*shoulder)
        const p=mid.clone().addScaledVector(normal,d*flat*radius).addScaledVector(lateral,l*radius)
        const ventral=ramp(-.27,-.85,d+.11*sin(5*t))
        const edge=min(t,1-t)+.043*d+.036*l*d
        const c=enamel(p,arm?.68:.4,.044+.055*ridge)
        c.lerp(horn,.37*ventral+.14*ridge*ventral)
        const bib=hill((edge-.114)/.091)*ramp(.23,-.61,d)
        c.lerp(porcelain,.89*bib+.06*hill((edge-.09)/.044)).lerp(ochre,.73*ramp(.086,.026,edge))
        if(arm)c.lerp(porcelain,ramp(.74,.9,noise(p,.163)+.19*ventral)*ramp(.27,.04,edge))
        c.lerp(sand,.3*hill((d+.21)/.13)*ramp(.64,.9,t))
        c.multiplyScalar(.94-.32*groove-.43*ramp(.051,0,edge))
        vertex(p,c)
      }
    })
    if(!low)oval(b,.778*R,.82*R,.778*R,rust,res(4,4,6,12),
      (_,x,y,z)=>tint(tar,coral,.61+.23*sin(6*x-5*z)+.12*y))
    if(master&&a.distanceTo(b)>16){
      for(const s of sides){
        const hinge=b.clone().addScaledVector(lateral,s*.674*R).addScaledVector(dir,-.13*R)
        const tip=hinge.clone().addScaledVector(lateral,s*.241*R)
        tube([[hinge,.485*R,tar],[hinge.clone().lerp(tip,.49),.434*R,ochre],
          [tip,.296*R,blue],[tip.clone().addScaledVector(lateral,s*.045*R),.218*R,navy]],15,dir)
      }
    }
    if(arm&&near){
      for(let j=0;j<6;j++){
        const t=.238+j*.108,axis=normal.clone().multiplyScalar(.81).addScaledVector(lateral,j%2?.63:-.63)
        const root=center(t).addScaledVector(axis,mix(r,R,t)*.734)
        const tip=root.clone().addScaledVector(axis,r*(.43+.39*random())).addScaledVector(dir,r*.59)
        spine(root,tip,r*(j===5?.3:.223),ink,porcelain,amber)
      }
    }
    if(!arm&&master){
      const n=Math.floor(a.distanceTo(b)*.81)
      for(let j=0;j<n;j++){
        const t=.15+.79*random(),w=mix(r,R,t)
        const d=lateral.clone().multiplyScalar(j%2?1:-1).addScaledVector(normal,random()-.73).normalize()
        const p=center(t).addScaledVector(d,w*.83)
        seta(p,p.clone().addScaledVector(d,.55+random()*1.48).addScaledVector(dir,1.6+2*random()),.085,sand)
      }
    }
  }
  function walk(s,k){
    // Leg lanes agree with the stride shader. Two anterior pairs have
    // delicate opposing fingers, the two aft pairs have a single hook.
    const x=1+18*k,chelate=k>1
    const p=(x,y,z)=>V(x,y,z*s)
    const dx=s*[4,-5.5,3,6][k]
    const a=p(x,30,13),b=p(x+1.8,23,31)
    const knee=p([-22,-2,33,65][k]+dx*.56,[54,58,53,46][k],70+2.1*k+s*2)
    const hock=p([-43,0,40,78][k]+dx,[47,51,44,37][k],94+2*k-s*2)
    const ankle=p([-58,2,52,95][k]+dx,17,110+4*sin(k*2+s))
    const foot=p([-64,3,61,109][k]+dx,0,117+4*sin(k*2+s))
    const scale=1+.036*k
    if(low){
      tube([[a,5.3,navy],[b,5,blue],[knee,5.4,blue],[hock,4,navy],[ankle,2.9,ochre],[foot,0,horn]],3)
      return
    }
    segment(a,b,5.8,4.7,1.03)
    segment(b,knee,5.1*scale,4.15*scale,1.24)
    segment(knee,hock,4.55*scale,3.89*scale)
    segment(hock,ankle,3.76*scale,2.34*scale,1.17)
    for(let i=0;i<=(chelate?1:0);i++){
      const point=foot.clone().add(V(-i*4.7,i*1.12,-s*1.73*i))
      const start=ankle.clone().add(V(-1.6*i,.51*i,-s*.68*i))
      const toe=t=>start.clone().lerp(point,t).add(V((1-2*i)*(chelate?1.38:.43),0,s*1.7).multiplyScalar(sin(t*PI)))
      const w=i?1.86:2.43
      tube([[start,w,navy],[toe(.226),.91*w,blue],[toe(.46),.71*w,ochre],[toe(.791),.37*w,sand],[point,0,rust]],res(3,4,7,15))
      if(master)for(let j=0;j<28;j++){
        const t=.13+.68*random(),d=(j%2?1:-1)
        const u=toe(t).add(V(d*w*(1-t)*.48))
        seta(u,u.clone().add(V(1.9*d,-1.39,s*1.32)),.09,sand)
      }
    }
  }

  function paddle(s,k){
    const x=cuts[k]-8,y=line(x)-(32.2-2.8*k)*.535
    const root=V(x,y+3,s*8),hinge=V(x+1,y-6,s*12.5)
    tube([[root,3.68,horn],[root.clone().lerp(hinge,.63),3.31,ochre],[hinge,2.35,rust]],res(3,4,6,13))
    for(const l of sides){
      const tip=V(x-(k===0?12:18)-l*2,y-15+s*.75,s*(13+5.4*l))
      const blade=t=>hinge.clone().lerp(tip,t).add(V(0,-2.7*sin(PI*t),s*l*1.5*sin(PI*t)))
      tube([[hinge,2.48,ochre,.51],[blade(.32),3.19,blue,.54],[blade(.71),2.84,lake,.49],[tip,0,horn]],res(3,4,7,14))
      if(master)for(let j=0;j<25;j++){
        const a=blade((.37+j)/26)
        seta(a,a.clone().add(V(-4.8,-2,l*s*4.7)),.119,horn)
      }
    }
  }

  function cheliped(s){
    const crusher=s>0
    const wrist=V(154,crusher?35:33,s*75),elbow=V(101,30,s*64)
    const base=V(75,29,s*17),knuckle=V(76,23,s*38)
    const size=crusher?1:.872
    segment(base,knuckle,11*size,9*size)
    segment(knuckle,elbow,10.9*size,12.8*size,1.07,true)
    segment(elbow,wrist,13.7*size,12*size,1.13,true)
    // Local coordinates in the closing plane. Positive offset is towards
    // the body midline. Incline this plane a little around the long axis.
    const yaw=crusher?.112:.213, roll=crusher?.218:.186
    const along=V(cos(yaw),0,-s*sin(yaw))
    const across=V(-sin(yaw)*cos(roll),sin(roll),-s*cos(yaw)*cos(roll))
    const vertical=along.clone().cross(across).multiplyScalar(s)
    const at=(l,d,h=0)=>wrist.clone().addScaledVector(along,l).addScaledVector(across,d)
      .addScaledVector(vertical,h+sin(l*.021)*(crusher?2:-1.8))

    // [distance, outer edge, inner edge, half depth]. The long propodus
    // continues into the outer finger. Its inside edge retreats abruptly
    // beneath the root of the dactyl. The cutter has a straighter bite.
    const propodus=crusher?[
      [-5,-10,9,8],[3,-14,13,13],[9,-18,16,15],[25,-27,25,20],[43,-33,30,22.8],
      [53,-34,32,22.6],[61,-34,30,21],[66,-34,25,19.4],[71,-33,12,16.7],
      [77,-32,1,13.1],[85,-31,-6.7,10.2],[99,-28,-11,8.4],[113,-23,-10,7.3],
      [128,-15,-7.3,5.1],[136,-9.4,-4,3.4],[140,-5.1,-2.2,2.2],[142,-2,-1,.86]
    ]:[
      [-5,-9,8,7],[6,-15,14,12],[24,-21,20,14.6],[41,-24,23.9,15.8],
      [53,-24.1,24,15.6],[62,-23,21,14],[68,-22,13,12],[75,-21,0,9.7],
      [80,-20,-4.8,8.7],[103,-16,-6.3,5.9],[130,-10,-5.7,3.7],[144,-7,-3,2.48],[149,-3,-1,1.38]
    ]
    const dactyl=crusher?[
      [57,11,25,6.7],[64,3.8,31,11],[72,1,34,13.3],[80,2.7,34.4,13],
      [94,7.4,30,11],[107,8.3,24,8.9],[118,6,16.6,6],[127,3.1,10.8,4.7],
      [134,1.3,5.7,3.1],[137,.9,3,1.5]
    ]:[
      [55,9,20,5],[63,3,26,9.1],[73,1.1,27.3,10.5],[83,2.8,24,9],
      [98,3.4,18,7.6],[118,3.1,12.5,5.8],[136,2.7,8,3.7],[145,1.3,4.6,2.2],[148,.61,1.9,.94]
    ]
    function finger(data,moving){
      const start=data[0][0],end=data.at(-1)[0]
      const cap=x=>{
        const [o,i]=section(data,x)
        return at(x,(o+i)/2)
      }
      const first=indices.length
      const segments=res(7,13,34,moving?142:244)
      const n=res(6,10,23,moving?124:177)
      loft(n,segments,vertex(cap(start),ink),vertex(cap(end).addScaledVector(along,.6),porcelain),t=>{
        const l=mix(start,end,t),[o,i,h]=section(data,l)
        const center=(i+o)/2,w=(i-o)/2
        const tip=ramp(.769,.996,l/end)
        return a=>{
          const c=cos(a),d=-s*sin(a)
          const bite=moving?-d:d
          const seam=hill((bite-.627)/.077)*ramp(72,92,l)
          const ridge=hill((bite+.647)/.152)*ramp(10,42,l)
          const socket=moving?hill((l-63)/5):hill((l-63)/7)*hill((d-.61)/.216)
          // Broad, flattened faces with slightly convex longitudinal keels.
          const r=1+.111*d*d*c*c+.037*ridge-.052*seam-.079*socket
          const p=at(l,center+d*w*r,c*h*r)
          const grain=near?noise(p,.484)-.5:0
          if(master)p.addScaledVector(vertical,.42*c*grain).addScaledVector(across,.39*d*grain)
          const exposed=ramp(-.29,-.92,c)
          const inner=ramp(.69,.982,bite)*ramp(71,86,l)
          const margin=ramp(.906,1,-bite)*ramp(12,38,l)
          const root=1-ramp(start,start+13,l)
          // The photo shows brown-violet fingers, a narrow, ochre rim,
          // then ivory at the biting surfaces and worn ends of both hooks.
          const shade=enamel(p,(moving?.08:.67)*(1-ramp(64,107,l)),.036*ridge)
          const warm=ramp(moving?54:43,132,l)
          const worn=ramp(.806,.981,l/end+.071*margin+.024*grain)
          shade.lerp(wine,.49*warm).lerp(bronze,warm*(.163+.21*grain))
          shade.lerp(horn,.71*exposed).lerp(sand,.47*inner)
          shade.lerp(ochre,sat(.61*root+.46*tip+.69*margin))
          shade.lerp(amber,.68*worn+.46*tip*margin)
          shade.lerp(porcelain,.97*worn*worn+.59*inner)
          if(master)shade.lerp(sand,(.34*warm+.15)*ramp(.19,.45,grain))
          shade.multiplyScalar((1-.37*seam-.63*socket-.38*root)*(.99+.21*grain))
          vertex(p,shade)
        }
      })
      flakes(first,moving?.001:.012)
    }
    finger(propodus,false)
    finger(dactyl,true)
    if(low)return
    // Visible orange boss surrounded by a fine, dark rim at the joint.
    // Keep it behind the moving finger's hinge plane.
    if(near){
      const h=crusher?13.3:10.5,d=crusher?16.9:13.2
      const w=crusher?3.6:3.13
      tube([[at(65,d,h-5),w*1.26,ink],[at(65,d,h-.51),w,tar],
        [at(65,d,h+.01),w*.91,ochre],[at(65,d,h+.52),w*.59,bronze],
        [at(65,d,h+.68),w*.33,amber]],master?21:8,along)
    }
    // A narrow band of irregular tubercles forms the outer rim. Its
    // crests are worn and pale, with the largest points near the wrist.
    for(const [profile,sgn,count] of [[propodus,-1,15],[dactyl,1,8]]){
      for(let j=0;j<count;j++){
        if(!near&&j%3)continue
        const l=(sgn===1?65:13)+5.27*j+1.5*sin(1.48*j)
        const d=section(profile,l)[sgn===1?1:0]
        const r=(1-j/count*.64)*(2.54+.79*sin(j*3.78))
        spine(at(l,d-sgn*r*.69),at(l+r*1.35,d+sgn*r*.94,r*.52),r,navy,porcelain,amber)
        if(master)for(let k=0;k<6;k++){
          const start=at(l,d-sgn*.68,random()*2)
          const end=at(l+2.3+2*random(),d+sgn*(1+random()*2),1+random())
          seta(start,end,.101,sand)
        }
      }
    }
    // A row of short pale teeth faces the head from the proximal palm.
    if(near)for(let j=0;j<7;j++){
      const l=7.16+6.62*j+.87*sin(2.3*j+s)
      const [,d,h]=section(propodus,l),r=(2.83-.19*j)*size
      spine(at(l,d-1.45*r,h*.25),at(l+.57*r,d+.64*r,h*.41),
        1.03*r,ink,porcelain,amber)
    }

    const n=crusher?8:19
    for(const direction of sides)for(let j=0;j<n;j++){
      if(!near&&j%2)continue
      const fixed=direction===1, table=fixed?propodus:dactyl
      const l=(crusher?81:80)+(j+(fixed?.15:.6))*(crusher?50:63)/n
      const [o,i]=section(table,l)
      const edge=fixed?i:o
      const h=crusher?[4.3,6.73,4.8,3.81,5.28,3.73,3.44,2.17][j]:j%4===0?3.75:2.2
      const r=crusher?min(3.4,.88+.39*h):1.39
      const point=t=>at(l-(fixed?1:-.7)*t,edge+direction*mix(-1.46,h,t),.52*sin(j*31)*t)
      if(crusher){
        const c=tint(horn,porcelain,.68+.21*sin(j*7.7))
        tube([[point(0),1.25*r,rust],[point(.28),r,ochre],[point(.68),r*.96,horn],
          [point(.89),r*.8,c],[point(1),r*.39,c]],res(3,4,8,19),vertical,
          (p,c,a,i,off)=>{
            const groove=hill((sin(a*2)+.3*sin(j))/.21)
            p.addScaledVector(off,.123*sin(a*3+j)-.083*groove)
            return c.clone().multiplyScalar(.96-.22*groove+.13*sin(5*a+.25*i))
          })
      }else spine(point(0),point(1),r,ochre,porcelain,horn)
      if(master){
        for(let k=0;k<9;k++){
          const d=l+(random()-.5)*4
          const [a,b,width]=section(table,d)
          const from=(fixed?b:a)-direction*(b-a)*.085
          const p=at(d,from,width*.46)
          const q=at(d+2+random()*2.7,from+direction*(2.8+random()*3.3),width*.61)
          seta(p,q,.09+.032*random(),sand)
        }
        if(crusher&&j>0){
          const m=l-3.17,edge=section(table,m)[fixed?1:0]
          spine(at(m,edge-direction,1),at(m-.43,edge+direction*1.8,1),1.21,ochre,horn)
        }
      }
    }
  }

  function rostrum(){
    // Four pairs of lateral teeth and the terminal point. The shallow
    // channel between the top rails continues forward between the eyes.
    const at=t=>V(84+76*t,77-6.4*sin(2.43*t)+3.2*t**7-4.8*hill(t/.15),0)
    const width=t=>14.8*(1-t)**.916
    const n=res(4,7,13,47),rows=res(4,6,16,92)
    loft(n,rows,vertex(at(0),navy),vertex(at(1),horn),u=>{
      const t=u*.975
      return a=>{
        const z=sin(a),y=cos(a)
        const slot=hill(z/.45)*ramp(0,.45,y)
        const p=at(t).add(V(0,width(t)*(.65*y-.157*slot),width(t)*z))
        if(master)p.y+=.28*(noise(p,.58)-.5)
        const color=enamel(p,.78,.11*abs(z)).lerp(ochre,ramp(.89,.977,t))
        color.multiplyScalar(1-.6*slot)
        color.lerp(porcelain,.66*ramp(-.23,-.93,y)*ramp(.8,.58,t))
        color.lerp(horn,.23*hill(z/.11)*ramp(.19,.63,y)*hill((t-.24)/.18))
        vertex(p,color)
      }
    })
    if(!low)for(const s of sides)for(let j=0;j<4;j++){
      const t=.37+j*.132,p=at(t),r=2.97-.38*j
      p.z=s*width(t)*.71
      p.y+=.54
      spine(p,p.clone().add(V(7.3-j*.71,3.22,s*(5.9-.72*j))),r,ink,porcelain,coral)
    }
  }

  function head(s){
    const p=(x,y,z)=>V(x,y,z*s)
    const eye=p(121,66,21)
    if(near){
      // Paired orbital hoods over a recessed, shadowed socket. The face
      // steps in twice between them to carry the narrower antennules.
      oval(p(110,63,17),8.16,9.46,7.41,navy,res(6,8,11,31),
        (q,x,y,z)=>enamel(q,.66,.084).lerp(ink,ramp(-.23,.77,x)))
      oval(p(110,47,7),10.54,11.89,9.87,navy,res(6,8,11,30),
        (q,x,y,z)=>enamel(q,.69,.12).lerp(ochre,.44*ramp(.038,-.926,y)))
    }
    // The pale stalk cups the lower hemisphere of the dark eye, leaving a
    // double outline in profile. The narrow band next to the cornea is blue.
    tube([[p(104,59,12),8.5,navy],[p(112,62,17),6.5,bronze],[p(117,65,19),6.32,porcelain],[eye,5.7,tar]],res(3,5,10,27),
      up,(_,c,a)=>tint(c,ink,ramp(.12,.74,cos(a))))
    if(near){
      oval(p(119.8,64.8,20.2),6.92,6.18,6.97,horn,res(4,6,12,29),(q,x,y,z)=>
        tint(porcelain,horn,.19+.42*noise(q,.46)).lerp(ink,ramp(.07,.49,y)))
      if(master)for(let j=0;j<19;j++){
        const a=p(114+j*.79,69.7+.69*cos(j*1.7),3.98+.51*sin(j*1.6))
        seta(a,a.clone().add(p(3.02+sin(j*4),-6.67+2.13*sin(j*1.3),.96*cos(j))),.11,horn)
      }
    }
    oval(eye,6.54,6.04,6.47,black,res(5,9,17,68),(q,x,y,z)=>{
      const hi=hill((y-.54)/.15)*hill((x-.53)/.14)
      const rim=ramp(.68,.96,-x)
      return tint(black,navy,.26+.17*y+.12*sin(66*x)*sin(66*y))
        .lerp(powder,.15*rim).lerp(white,.65*hi)
    })
    if(master){
      // Ommatidia are a tiny variation in the dark reflected colour.
      const glint=eye.clone().add(p(3.92,4.7,1.98))
      oval(glint,.53,.42,.49,powder,11)
    }

    // Two short articles carry the main antenna through a sharp elbow.
    // The flagellum has narrow dark sutures, a rust-coloured ventral
    // surface and a softer arc than the forked antennule beside it.
    const joint=p(131,48,26),base=p(151,59,30)
    const whip=t=>p(151+239*t-11*t*t+7*s*t,
      59+117*t-(84-19*s)*t*t+7*sin(PI*t),30+104*t-(19-14*s)*t*t+3*sin(4*t))
    if(low){
      tube([[p(103,47,14),7,navy],[joint,6,blue],[base,3.6,ochre],[whip(.32),2.6,coral],[whip(.68),1.6,ochre],[whip(1),0,horn]])
      return
    }
    segment(p(101,48,14),joint,7.51,6.4,1.02)
    segment(joint,base,6.3,3.7,1.08)
    spine(p(116,50,22),p(138,53,33),4.9,blue,porcelain)
    const nodes=[],steps=res(7,12,39,648)
    for(let j=0;j<=steps;j++){
      const t=j/steps,seam=master?[.24,.97,.91,.72][j%4]:j%2?.73:.23
      const r=(2.47*(1-t)**1.31+.218)*(1+.152*seam)
      const c=tint(wine,ochre,.76*seam).lerp(coral,.24*seam*t).lerp(amber,.28*ramp(.87,.97,seam))
      nodes.push([whip(t),r,c])
    }
    tube(nodes,res(3,4,6,13),up,(_,c,a)=>tint(c,wine,.54*ramp(.49,.92,cos(a))))
    const fork=p(155,59,11.4)
    if(near){
      segment(p(110,56,5),p(128,56,9),5.16,4.81)
      segment(p(128,56,9),p(141,58,10),4.19,3.67)
      segment(p(141,58,10),fork,3.21,2.24)
    }else tube([[p(109,56,5),5.69,ochre],[p(127,56,9),4.82,blue],[p(132,56,9),3.69,horn],
      [p(143,58,10),3.43,blue],[fork,2,rust]],4)
    for(const l of sides){
      const segments=res(2,5,12,95),path=[]
      for(let j=0;j<=segments;j++){
        const t=j/segments
        const q=p(155+(77+5*l)*t,59+(9+15*l)*t+sin(PI*t)*4+s*3*t*t,11.4+(16+11*l)*t)
        const c=tint(rust,coral,.51+.17*sin(t*92)).lerp(horn,.42*t**3)
        path.push([q,1.67*(1-t)**1.09+.152,c])
        if(l>0&&master&&j>24){
          const end=q.clone().add(p(-1.08,-2.18,.79))
          seta(q,end,.061,horn)
        }
      }
      tube(path,res(3,3,5,9))
    }
    // Opposed mandibles, overlapping maxillipeds, inner combs of setae.
    oval(p(109,39,5.9),9.2,8,6.7,ochre,res(4,5,9,22),
      (q,x,y,z)=>tint(rust,horn,.286+.164*sin(9*y+5*z)+.144*noise(q,.44)))
    // Pale blotches on the stout outer maxillipeds are quite distinct
    // from the much thinner yellow combs that grow along their inner edge.
    for(let j=0;j<(near?3:1);j++){
      const root=p(91-5*j,36,8+2*j)
      const bend=j?p(115-3*j,30-1.51*j,9+1.7*j):p(120,38,13)
      const end=j?p(129-5*j,40+1.7*j,3+j):p(137,15+s*1.36,4.4)
      const at=t=>bend.clone().lerp(end,t)
        .add(V(3.21,j?-4:-.82,s*(j?1.39:3.7)).multiplyScalar(sin(t*PI)))
      const first=positions.length
      if(master){
        segment(root,bend,5.43,4.36)
        segment(bend,at(.433),4.38,3.23)
        segment(at(.433),at(.764),3.21,2.38)
        segment(at(.764),end,2.28,1.41)
      }else tube([[root,5.6,navy],[root.clone().lerp(bend,.61),5.7,blue],[bend,4.59,ochre],
        [at(.18),4.13,horn],[at(.47),3.6,blue],[at(.69),2.7,ochre],[end,1.41,horn]],res(3,4,8,17))
      if(near){
        const c=new T.Color(),q=V()
        for(let i=first;i<positions.length;i+=3){
          q.fromArray(positions,i).multiplyScalar(1000)
          const f=j?(q.x-bend.x)/(end.x-bend.x):(q.y-bend.y)/(end.y-bend.y)
          const g=noise(q,.36)
          const stripe=ramp(.45,.89,.52+.42*cos(18.1*f+1.13)+.46*(g-.49))
          const cheek=ramp(-.09,.12,f)*ramp(111,119,q.x)*stripe
          c.fromArray(colors,i).lerp(porcelain,.91*cheek).toArray(colors,i)
        }
      }
      if(master||(!j&&near))for(let i=0,n=j?37:master?118:15;i<n;i++){
        const t=i/n,a=at(t),w=.7+random()*.3
        const b=j?a.clone().add(p(3.5+random()*2,3+3*random(),-5.8)):
          a.clone().add(p(2.1+3*random(),-1.96+1.5*cos(21*t)+1.41*random(),-(11.6-6.12*t)*w))
        seta(a,b,master?.13:.21,j?horn:sand)
      }
    }
  }

  thorax()
  rostrum()
  abdomen()
  fan()
  for(const s of sides){
    cheliped(s)
    head(s)
    for(let k=0;k<4;k++)walk(s,k)
    if(near)for(let k=0;k<5;k++)paddle(s,k)
  }
  if(near)for(let k=0;k<5;k++){
    const p=V(2+18*k,22.1,0)
    oval(p,9.11,3.68,14,horn,res(5,6,10,23),(_,x,y,z)=>
      tint(ochre,porcelain,.63*hill(x/.61)+.15*hill((abs(z)-.32)/.11)).multiplyScalar(.61))
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.354,side:T.DoubleSide})
  const group=new T.Group()
  group.name='lobster'
  group.userData.size=.32
  group.userData.clearance=0
  group.add(new T.Mesh(geometry,material))
  return group
}
