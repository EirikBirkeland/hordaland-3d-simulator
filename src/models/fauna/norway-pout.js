import * as T from '../../../vendor/three/three.module.js'

// Trisopterus esmarkii, 19 cm. The first three sections form the projecting
// lower lip. Columns are distance aft, dorsal edge, ventral edge, half breadth.
const stations=[
  [0,0,0,0],[4,4,-8,7],[10,5,-14,12],[14,13,-17,15],
  [34,24,-27,21],[59,39,-38,29],[94,55,-50,38],[136,67,-60,44],
  [184,76,-69,48],[232,82,-77,50],[292,85,-82,51],[362,84,-81,49],
  [434,78,-75,45],[522,68,-66,38],[617,57,-55,31],[711,44,-43,22],
  [782,34,-32,16],[830,24,-24,11],[854,21,-21,9],[873,23,-23,7],
  [885,16,-16,4],[892,0,0,0]
]
const {PI,cos,sin,abs,sqrt,exp,min,max}=Math, tau=2*PI
const lerp=(a,b,t)=>a+(b-a)*t
const clamp=t=>max(0,min(1,t))
const fade=(a,b,t)=>clamp((t-a)/(b-a))
const blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
const light=(rgb,k)=>rgb.map(c=>clamp(k*c))
const bell=x=>exp(-x*x)
const silver=[.56,.68,.71], cream=[.87,.88,.81], shell=[.78,.56,.48]
const ink=[.006,.012,.017], olive=[.116,.142,.094], slate=[.085,.126,.134]

function section(u){
  let i=1
  while(stations[i][0]<u)i++
  const a=stations[i-1], b=stations[i]
  const l=stations[max(0,i-2)], r=stations[min(stations.length-1,i+1)]
  const d=b[0]-a[0], t=(u-a[0])/d
  function at(k){
    const m=(b[k]-l[k])/(b[0]-l[0]), n=(r[k]-a[k])/(r[0]-a[0])
    return lerp(a[k],b[k],t*t*(3-2*t))+d*t*(1-t)*lerp(m,-n,t)
  }
  return [at(1),at(2),at(3)]
}

function width(u,y){
  const [hi,lo,w]=section(u)
  return w*sqrt(max(0,1-((2*y-lo-hi)/(hi-lo))**2))
}
const canal=u=>30*bell((u-295)/221)+2.8*sin(.008*u)
const gill=y=>232-53*((y+3.5)/57.5)**2
function cheek(c,u,y){
  const blue=blend(c,slate,.62*bell((y-29)/22)*bell((u-165)/48))
  return blend(blue,shell,.53*bell((y+27)/24)*bell((u-165)/42))
}

export function build(id,level='high'){
  const lod=['low','medium','high','master'].indexOf(level)
  const detail=(...list)=>list[lod]
  const size=.19, unit=size/1000
  const xyz=[], rgb=[], index=[]
  function point(u,y,z,c){
    xyz.push((500-u)*unit,y*unit,z*unit)
    rgb.push(...c)
    return xyz.length/3-1
  }
  function tri(a,b,c,flip){
    if(flip)index.push(a,c,b)
    else index.push(a,b,c)
  }
  function join(a,b,flip,loop=false){
    for(let i=0;i<b.length-(loop?0:1);i++){
      const j=(i+1)%b.length
      if(a.length===1)tri(a[0],b[i],b[j],flip)
      else{
        tri(a[i],b[i],b[j],flip)
        tri(a[i],b[j],a[j],flip)
      }
    }
  }
  function grid(n,m,flip,emit){
    let prev
    for(let i=0;i<=n;i++){
      const row=Array.from({length:m+1},(_,j)=>emit(i/n,j/m))
      if(prev)join(prev,row,flip)
      prev=row
    }
  }

  // Staggered scales break up the narrow bronze reflection between
  // the olive back and silver flanks of the closed trunk.
  const rings=detail(8,16,32,88)
  const rows=lod ? stations.slice(1).flatMap(([b],i)=>{
    const a=stations[i][0], n=Math.ceil((b-a)/detail(1,32,12,3.9))
    return Array.from({length:n},(_,j)=>lerp(a,b,(j+1)/n))
  }).slice(0,-1):[8,30,59,94,153,226,300,412,535,685,782,844,873]
  let prev=[point(0,0,0,shell)]
  for(const u of rows){
    const [hi,lo,w]=section(u), ring=[]
    const scale=fade(222,270,u)*fade(870,790,u)
    for(let j=0;j<rings;j++){
      const a=tau*j/rings, h=cos(a), y=lerp(lo,hi,.5+.5*h)
      const tier=Math.acos(h)*17/PI
      const arc=2*(tier-Math.round(tier))
      const q=tau*(u/11.4+.5*Math.round(tier)+.27*arc*arc)
      const rim=scale*(1-arc*arc)*(.5+.5*cos(q))**3
      const rise=lod===3?.39*rim*fade(1,.76,abs(h)):0
      const glint=sin(.029*u+6*h)+.48*sin(.081*u-13*h)
      const dorsal=h+.025*glint
      let c=blend(silver,cream,fade(-.02,-.78,h))
      c=blend(c,shell,.28*bell((h+.17)/.28)*(.74+.26*sin(.04*u)))
      c=blend(c,[.37,.46,.41],fade(.11,.51,dorsal))
      c=blend(c,[.28,.27,.154],fade(.46,.63,dorsal))
      c=blend(c,olive,fade(.6,.82,dorsal))
      c=blend(c,[.058,.079,.068],fade(.79,1,dorsal))
      if(u<242){
        c=cheek(c,u,y)
        c=blend(c,ink,.55*bell((u-gill(y))/4)*bell(y/52))
      }
      c=blend(c,[.214,.247,.217],fade(842,893,u))
      const grain=sin(37*u+41*j)*cos(7*j-.81*u)
      const shine=.98+.045*glint+(lod>1?.16*rim+.042*grain-.068*sin(q)*scale:0)
      ring.push(point(u,y+h*rise,(w+rise)*sin(a),light(c,shine)))
    }
    join(prev,ring,false,true)
    prev=ring
  }
  join([point(892,0,0,slate)],prev,true,true)

  // Cornea, lid and radial iris share the convex surface. The black spot
  // just above each pectoral root is a separate, much flatter rosette.
  for(const side of [-1,1]){
    function disk(u,y,rx,ry,count,radii,paint){
      let ring
      for(const r of radii){
        const row=[]
        for(let j=0;j<(r?count:1);j++){
          const a=tau*j/count, U=u-rx*r*cos(a), Y=y+ry*r*sin(a)
          const [z,c]=paint(r,a,U,Y)
          row.push(point(U,Y,side*z,c))
        }
        if(ring)join(ring,row,side<0,true)
        ring=row
      }
    }
    const eyeRadii=detail([0,.57,.8,1.05],[0,.54,.61,.69,.83,.96,1.1],
      [0,.28,.51,.59,.64,.71,.85,.95,1.01,1.09],
      [0,.09,.18,.26,.34,.42,.5,.54,.58,.6,.62,.64,.7,.76,.82,.87,.92,.96,1,1.04,1.09])
    disk(94,11,36,35,detail(7,14,24,64),eyeRadii,(r,a,u,y)=>{
      const z=width(u,y)+2.3+14*(1-r*r)
      const filament=sin(31*a+3*r)*sin(12*a+r)
      let c=blend([.003,.005,.01],[.024,.056,.084],fade(.48,-1,sin(a))*.6)
      if(r>=.61)c=light(blend([.73,.57,.29],silver,fade(-.65,.54,cos(a))),
        .85-.31*sin(a)+.22*filament)
      if(r>.87)c=blend(c,ink,fade(.87,.96,r))
      if(r>1)c=blend(silver,olive,fade(-.8,.9,sin(a)))
      return [z,c]
    })
    if(lod>0){
      disk(84,21,4,3,detail(0,6,10,23),[0,.65,1],(r,a,u,y)=>{
        const d=((u-94)/36)**2+((y-11)/35)**2
        return [width(u,y)+16.9-14*d+.5*(1-r*r),blend([1,1,.95],silver,r*r)]
      })
      disk(49,19,4.2,2.6,detail(0,6,9,17),[0,.71,1],(r,a,u,y)=>
        [width(u,y)+1.3,blend(ink,shell,fade(.69,1,r))])
    }
    disk(252,15,12,9,detail(5,8,13,25),lod?[0,.58,.83,1.1]:[0,1],(r,a,u,y)=>
      [width(u,y)+1.2,blend(ink,slate,fade(.75,1.1,r+.1*sin(4*a)))])

    // Curved gill edge, pearl cheek, jaw crease and thin lateral canal.
    if(lod){
      grid(detail(0,10,21,53),detail(0,3,5,13),side<0,(t,f)=>{
        const y=lerp(-61,54,t), shape=.04+.96*sin(PI*t)
        const u=gill(y)+shape*lerp(-54,3.4,f)
        const z=width(u,y)-.52+shape*(2.8*sin(f*PI)**2+3.4*bell((f-.85)/.17))
        let c=cheek(blend(silver,cream,fade(0,-54,y)),u,y)
        c=blend(c,olive,.67*fade(12,52,y))
        c=blend(c,cream,.48*bell((f-.59)/.17)*bell((y+14)/23))
        c=blend(c,silver,fade(.5,.85,f))
        return point(u,y,side*z,blend(c,ink,fade(.88,1,f)))
      })
      grid(detail(0,12,23,48),detail(0,2,4,8),side>0,(s,f)=>{
        // Turn the seam round the nose onto the other side of the jaw.
        const t=s*(.09+.91*s), wrap=fade(0,.024,t)
        const u=8+103*t+(f-.5)*5*(1-wrap)
        const [hi,lo,w]=section(u)
        const y=4-36*t-4*sin(PI*t)+(f-.5)*(1.8+8*sin(PI*t))
        const a=wrap*Math.acos(min(1,(2*y-hi-lo)/(hi-lo)))
        const fold=fade(0,.2,abs(2*f-1))*fade(1,.62,abs(2*f-1))
        const lift=.46+fold*(.28+sin(PI*t))-.61*fade(.83,1,abs(2*f-1))
        const Y=(hi+lo)*.5+((hi-lo)*.5+lift*fade(.09,.024,t))*cos(a)
        const z=(w+lift)*sin(a)
        return point(u,Y,side*z,blend(ink,f>.5?shell:cream,fade(.1,.45,abs(f-.5))))
      })
      grid(detail(0,19,40,115),detail(0,2,2,4),side>0,(t,f)=>{
        const u=202+655*t, y=canal(u)+(f-.5)*5.3*(1-.49*t)
        const c=blend(slate,f<.5?cream:silver,abs(f*2-1)*.92)
        return point(u,y,side*(width(u,y)+.84),light(c,.94+.06*cos(t*52*PI)))
      })
    }
  }

  // The soft rays corrugate the membrane and leave shallow notches in its
  // edge. Median ray counts follow MFRI's Spærlingur identification guide.
  function fin(rays,low,reverse,base,tip,sample){
    const n=detail(low,Math.round(.44*rays),2*rays,5*rays)
    grid(n,detail(1,2,5,12),reverse,(t,f)=>{
      const ray=.5+.5*cos(tau*rays*t)
      const s=lod<2?f:f*(1-.027*(1-ray)*f)
      const crease=lod<2?0:(ray-.5)*1.6*sin(PI*f)
      const edge=fade(.84,1,f), blade=fade(.15,0,t)
      let c=blend(base,tip,.7*f+.3*sin(PI*t))
      c=light(c,(lod<2?1:.83+.31*ray)*(1-.29*edge-.15*blade))
      return point(...sample(t,s,crease),c)
    })
  }
  function median(sign,start,end,high,rays,low){
    fin(rays,low,sign>0,sign>0?olive:slate,sign>0?[.38,.42,.35]:[.61,.62,.56],
      (t,f,r)=>{
        const u=lerp(start+8,end,t)+f*lerp(2,30,t)
        const [top,base]=section(u)
        const h=high*(.11+.23*(1-t)+1.89*sqrt(t)*(1-t))
        return [u,(sign>0?top:base)+sign*(f*(h+5)-5),r+1.8*sin(t*PI)*f]
      })
  }
  median(1,267,383,79,15,3)
  median(1,429,607,50,24,4)
  median(1,644,808,43,24,4)
  median(-1,410,602,37,28,4)
  median(-1,646,812,35,26,4)
  fin(22,6,false,slate,[.42,.445,.384],(t,f,r)=>{
    const h=2*t-1, v=abs(h)
    const root=858-21*v*v
    const edge=959+41*v**1.57
    return [lerp(root,edge,f),h*lerp(20,h>0?94:91,f)+h*3*sin(PI*f),r+1.8*h*f*f]
  })
  for(const side of [-1,1]){
    fin(15,3,side<0,[.19,.234,.207],[.56,.54,.43],(t,f,r)=>{
      const u=258-12*t+f*(69+78*t+11*sin(PI*t))
      const y=-22+28*t+f*(-15+23*t)+4*sin(PI*f)
      const z=lerp(45,75+6*t,f)+13*sin(PI*f)+r
      return [u,y,side*z]
    })
    fin(6,2,side<0,[.46,.51,.49],[.77,.78,.69],(t,f,r)=>{
      const u=195-9*t+f*(57+53*t)
      const y=-65+11*t-f*(40+8*t)+6*t*f*f
      const z=11+8*t+f*(16+19*t)+r
      return [u,y,side*z]
    })
  }

  // A single pale chin barbel curls back a little at the free tip.
  const n=detail(3,6,8,14), steps=detail(1,4,7,18)
  let ring
  for(let i=0;i<=steps;i++){
    const t=i/steps, radius=3.1*(1-.86*t), row=[]
    for(let j=0;j<n;j++){
      const a=tau*j/n
      row.push(point(28+13*t*t-radius*cos(a),-21-31*t,radius*sin(a),blend(shell,cream,t)))
    }
    if(ring)join(ring,row,true,true)
    ring=row
  }
  join([point(42,-53,0,cream)],ring,false,true)

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true, side:T.DoubleSide, roughness:.45
  }))
  const root=new T.Group()
  root.name='Øyepål · Trisopterus esmarkii'
  root.userData.size=size
  mesh.name=id
  root.add(mesh)
  return root
}
