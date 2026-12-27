import * as T from '../../../vendor/three/three.module.js'

const {sin,cos,PI,hypot}=Math
const tau=PI*2

// Each patch is centred on a tangent plane. Short skirts keep its edges
// buried when the stone underneath falls away a little.
function patch(name,sculpt){
 const xyz=[],rgb=[],indices=[]
 // Bake the pigments into the existing colour stream. Convert each paint
 // to linear light once, including the stains shared by adjacent shells.
 const paints=new Map(),c=new T.Color()
 function paint(hex){
  if(!paints.has(hex))paints.set(hex,new T.Color(hex))
  return paints.get(hex)
 }
 function vertex(x,y,z,color,light=1,stain,mix){
  c.copy(paint(color))
  if(stain!==undefined)c.lerp(paint(stain),mix)
  rgb.push(c.r*light,c.g*light,c.b*light)
  xyz.push(x,y,z)
  return xyz.length/3-1
 }
 function join(a,b){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length
   indices.push(a[i],b[i],a[j],a[j],b[i],b[j])
  }
 }
 function cap(ring,centre){
  for(let i=0;i<ring.length;i++)indices.push(ring[i],centre,ring[(i+1)%ring.length])
 }
 sculpt(vertex,join,cap)
 const g=new T.BufferGeometry()
 g.name=name
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(indices)
 g.computeBoundingBox()
 const {x,z}=g.boundingBox.getCenter(new T.Vector3())
 let radius=0
 for(let i=0;i<xyz.length;i+=3)radius=Math.max(radius,hypot(xyz[i]-x,xyz[i+2]-z))
 const s=.499/radius
 g.translate(-x,0,-z).scale(s,s,s)
 g.computeVertexNormals()
 g.computeBoundingSphere()
 return g
}

export function growth(rand){
 const jitter=()=>rand()-.5
 const around=(n,fn)=>Array.from({length:n},(_,i)=>fn(tau*i/n,i))

 // Six plates rise from a scalloped foot. Split the larger plates along
 // their ridges and squeeze the recessed opening into a narrow lozenge.
 function barnacles(name,shells,wall,rim){
  return patch(name,(v,join,cap)=>{
   for(const [x,z,r,h] of shells){
    const n=r>.114?12:6,rot=tau*rand(),u=cos(rot),w=sin(rot)
    const lean=.17*jitter(),shade=.88+.21*jitter()
    const ribs=around(n,(a,i)=>{
     const seam=n===12&&i%2===1
     return {a:a+.14*jitter(),width:(seam?.87:1)+.12*jitter(),seam,
      top:(seam?.83:1)+.16*jitter()+.06*cos(2*a),light:shade*(seam?.47:1)+.17*jitter(),
      film:.5+.5*sin(2*a+rot+.8*sin(3*a))}
    })
    function ring(width,y,color,light,squash,stain,amount){
     return ribs.map(p=>{
      const d=width*p.width,dx=cos(p.a)*d+lean*y,dz=sin(p.a)*d*squash
      const wear=p.seam?.6+.4*p.film:p.film
      return v(x+r*(u*dx-w*dz),y===0?-.017:h*y*p.top,z+r*(w*dx+u*dz),
       color,p.light*light,stain,amount*wear)
     })
    }
    // Dark biofilm stays in the seams. The raised edges wear to chalk.
    const foot=ring(1,0,wall,.29,1,0x666033,.88)
    const shoulder=ring(.76,.63,wall,.96,1,0x867057,.59)
    const lip=ring(.56,1,rim,1,.82,0xc6b4ac,.33)
    const throat=ring(.43,.88,0x392735,.72,.43,0x9d754b,.61)
    join(foot,shoulder)
    join(shoulder,lip)
    join(lip,throat)
    cap(throat,v(x+r*u*lean*.66,h*.66,z+r*w*lean*.66,0x130e13))
   }
  })
 }

 // Two spreading calcareous tubes. Sweep perpendicular to each curve
 // so the terminal lip turns up with the last stretch of the tube.
 function spirals(v,join,cap){
  function tube(x,z,r,start,turns,steps,n){
   const drift=.24*jitter()
   function spine(t){
    const a=start+turns*tau*t,d=.165+.715*t
    return new T.Vector3(x+r*cos(a)*d,r*(.035+.073*t+.16*Math.max(0,(t-.85)/.15)**2),
     z+r*(sin(a)*d*.9+drift*cos(a)))
   }
   let prev
   for(let i=0;i<=steps;i++){
    const t=i/steps,p=spine(t)
    const tangent=spine(t+.001).sub(spine(t-.001)).normalize()
    const side=new T.Vector3(tangent.z,0,-tangent.x).normalize()
    const down=side.clone().cross(tangent)
    // Older turns carry more staining. Short checks in the tube interrupt
    // the ivory surface and leave a pale, flared last ring.
    const check=.5+.5*sin(2.73*i+start)
    const width=r*(.056+.119*t)*(1+.12*jitter()+.055*check)
    function ring(mult,shift,color,shade){
     return around(n,a=>{
      const q=p.clone().addScaledVector(side,width*mult*cos(a))
       .addScaledVector(down,width*mult*sin(a)).addScaledVector(tangent,width*shift)
      const film=i===steps?0:.36*(1-t)+.21*(1+sin(a))+.19*check
      return v(q.x,q.y,q.z,color,shade*(.72-.27*sin(a)),0x897243,film)
     })
    }
    const section=ring(i===steps?1.14:1,0,i===steps?0xfff9dc:0xfbf0da,1-.24*check+.16*jitter())
    if(prev)join(prev,section)
    else cap(section.slice().reverse(),v(p.x,p.y,p.z,0x9d8268))
    prev=section
    if(i===steps){
     const hole=ring(.62,-.16,0x856452,.69)
     join(section,hole)
     p.addScaledVector(tangent,-width*.72)
     cap(hole,v(p.x,p.y,p.z,0x1b100b))
    }
   }
  }
  tube(-.11,.04,.32,.58,1.68,18,6)
  tube(.275,-.116,.176,2.7,1.25,12,5)
 }

 // Low overlapping scales. Only the free margins bleach to chalk, while
 // the older tissue at the centre is dark and flecked with young growth.
 function crust(name,lobes,edge,skin,heart){
  return patch(name,(v,join,cap)=>{
   for(const [x,z,r,h,rot] of lobes){
    const n=r>.21?15:r>.15?12:9,phase=tau*rand(),shade=.80+.4*jitter()
    const skirt=[],lip=[],band=[],plate=[]
    for(let i=0;i<n;i++){
     const a=tau*i/n
     const d=1+.11*sin(4*a+phase)+.13*cos(3*a-phase)+.14*jitter()
     const u=d*cos(a),w=d*sin(a)*.71
     const dx=r*(u*cos(rot)-w*sin(rot)),dz=r*(u*sin(rot)+w*cos(rot))
     const lift=.81+.29*sin(3*a+phase)+.34*jitter(),light=shade+.32*jitter()
     const bloom=.5+.5*cos(18*dx+13*dz+phase+sin(3*a))
     const fleck=.5+.5*sin(4*a-phase+2*bloom)
     // Keep the thin lips above the inset into the stone, even for the
     // smallest lobe. The wider skirt below each lip stays buried.
     const ridge=.022+h*(.68+.15*lift),outer=.87-.15*bloom,inner=.39+.19*fleck
     skirt.push(v(x+dx,-.017,z+dz,heart,.23))
     lip.push(v(x+.93*dx,ridge-.32*h,z+.93*dz,skin,light,edge,.24+.74*bloom))
     band.push(v(x+outer*dx,ridge,z+outer*dz,skin,light*1.06,edge,.51*fleck*fleck*fleck))
     plate.push(v(x+inner*dx,ridge+h*(.12-.08*fleck),z+inner*dz,
      heart,light,skin,.08+.89*fleck*fleck))
    }
    join(skirt,lip)
    join(lip,band)
    join(band,plate)
    cap(plate,v(x,.022+h*.88,z,heart,shade,edge,.04+.04*cos(phase)))
   }
  })
 }

 function sponge(v,join,cap){
  const mounds=[[-.1,.04,.23,.17],[.14,.16,.171,.12],[.215,-.06,.189,.192],
   [-.269,-.106,.133,.109],[.064,-.216,.129,.088]]
  for(const [x,z,r,h] of mounds){
   const n=r>.15?10:7,phase=tau*rand(),dx=.31*jitter(),dz=.31*jitter()
   const mouth=.244+.067*sin(phase)
   const ribs=around(n,a=>({u:cos(a),w:sin(a),d:1+.15*sin(a*3+phase)+.09*jitter(),
    y:1+.13*cos(a+phase)+.13*jitter(),light:.86+.33*jitter(),
    spot:.5+.5*sin(3*a+phase+1.8*cos(a-phase))}))
   function ring(width,y,color,light,stain,amount){
    return ribs.map(p=>v(x+r*(p.d*width*p.u+dx*y),y===0?-.017:h*y*p.y,
     z+r*(p.d*width*p.w+dz*y),color,light*p.light,stain,amount*p.spot))
   }
   // A swollen base, mottled crown and narrow neck around the outlet.
   const base=ring(1,0,0x92441b,.51,0x69542a,.72)
   const body=ring(.89,.49,0xe88726,.92,0x974020,.81)
   const dome=ring(.49,.76,0xe37a13,1,0xffcb53,.72)
   const rim=ring(mouth,1,0xffd976,1,0xf19c31,.62)
   const hole=ring(mouth*.63,.84,0x7b3815,.59,0x451616,.8)
   join(base,body)
   join(body,dome)
   join(dome,rim)
   join(rim,hole)
   cap(hole,v(x+r*dx*.78,h*.59,z+r*dz*.78,0x31150a))
  }
 }

 return [
  barnacles('Chalk barnacles',[[-.12,-.04,.175,.146],[.175,.051,.147,.157],[-.16,.2,.106,.091],
   [.04,.26,.085,.068],[.065,-.198,.102,.087],[-.343,-.131,.091,.09],[.32,-.127,.084,.054]],0xd1bfa3,0xf7efd8),
  barnacles('Mauve barnacles',[[-.218,.018,.16,.159],[.012,.153,.13,.132],[.103,-.118,.167,.211],
   [-.113,-.186,.083,.094],[.253,.063,.096,.122],[.314,-.082,.082,.087]],0xb19691,0xf1dfcc),
  patch('Ivory spirals',spirals),
  crust('Rose crust',[[-.14,-.045,.26,.058,-.3],[.12,.028,.213,.074,.14],
   [.248,-.093,.148,.049,-.51],[-.033,.148,.145,.046,.19]],0xffd6bf,0xc96477,0x843e67),
  crust('Russet crust',[[-.08,.08,.232,.057,.96],[.206,.063,.18,.047,.63],
   [-.256,-.067,.147,.034,.36],[.036,-.138,.173,.052,-.31],[.254,-.12,.096,.038,.33]],0xffb587,0xc05336,0x852e37),
  patch('Ochre sponge',sponge)
 ]
}
