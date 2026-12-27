import * as T from '../../vendor/three/three.module.js'

// Blåstål, adult male Labrus mixtus. Landmarks and colour fields based on
// two underwater photographs provided for this study. See research/field.
// All lengths below are percentages of the fish's 31.5 cm total length.
const length=.315, unit=length/100, name='cuckoo-wrasse'
const {PI,sin,cos,abs,sqrt,min,max,exp,floor,round,hypot}=Math
const limit=x=>min(1,max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
const hermite=x=>x*x*(3-2*x)
const fade=(a,b,x)=>hermite(limit((x-a)/(b-a)))
const bell=x=>exp(-x*x)
const table=new Map()
function dye(hex){
  if(!table.has(hex))table.set(hex,new T.Color(hex))
  return table.get(hex)
}
const paint=(a,b,t)=>dye(a).clone().lerp(dye(b),limit(t))
function hash(i,j){
  let n=Math.imul(i,0x4c679d65)^Math.imul(j,0x1fc43cab)
  n=Math.imul(n^(n>>>15),0x6c50b47d)
  return ((n^(n>>>12))>>>0)/4294967296
}
function noise(x,y){
  const i=floor(x),j=floor(y),u=hermite(x-i),v=hermite(y-j)
  return 2*mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)-1
}

// Dorsal, ventral and transverse half-width landmarks. The caudal keel and
// jaw are broadened so the folds around the mouth continue across the tip.
const hull=[
  [-37.2,.4,-.65,.17],[-36,3.16,-3.4,1.14],[-34,5.24,-5.14,1.9],
  [-31,5.58,-5.36,2.21],[-26,5.97,-5.78,2.59],[-20,7.67,-7,3.38],
  [-13,9.57,-8.46,4.26],[-6,11.13,-9.75,5.32],[2,12.19,-10.77,6.21],
  [10,12.48,-11.41,6.72],[16,12.03,-11.72,6.85],[22,11.34,-11.69,6.61],
  [28,9.91,-10.81,6.22],[33,8.11,-9.42,5.79],[37,6.09,-8.04,5.08],
  [40,4.42,-7.06,4.32],[43,2.78,-5.99,3.41],[46,1.22,-4.91,2.69],
  [47.8,.54,-4.23,2.29],[48.7,.07,-3.78,2.06],[49.36,-.28,-3.27,1.78],
  [49.7,-.52,-2.92,1.43],[49.88,-1.02,-2.36,.91],[49.98,-1.48,-1.84,.23]
]
const eyeX=33.05,eyeY=2.56,eyeR=2.18
function section(x){
  let i=0
  while(i<hull.length-2&&x>hull[i+1][0])i++
  const a=hull[max(0,i-1)],b=hull[i],c=hull[i+1],d=hull[min(hull.length-1,i+2)]
  const dt=c[0]-b[0],t=limit((x-b[0])/dt),q=t*(1-t)*dt
  const coord=k=>mix(b[k],c[k],hermite(t))+q*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0]))
  return [coord(1),coord(2),coord(3)]
}

function cover(y){
  const r=limit((y+10.5)/17.8)
  return 17.27+6.8*(1-r)**3+1.44*r*r-.46*bell((r-.6)*10)+.31*sin(12*r)
}
const foldMask=y=>fade(-10.45,-7.94,y)*fade(7.33,4.4,y)
function gape(x){
  const u=limit((50-x)/11.2)
  return -1.67-2.82*u-.24*sin(u*PI)-.31*bell((u-.83)*5.5)
}

// Original tapered pigment pools. Each triplet gives x, height and radius.
// Fields merge in the dermis and are broken up by local scale pigmentation.
// No separate stripe meshes, decals or curves are used for the markings.
const fields=[
  // Snout saddle, brow, temple and the lower cheek.
  [[46.1,1.3,.52],[44.5,.6,1.04],[42.2,.13,1.28],[39.6,.38,.96],[37.6,.13,.77],[36.3,.55,.32]],
  [[39.9,4.96,.45],[38.1,4.29,1.34],[35.4,3.97,.83],[34.6,3.56,.41]],
  [[34.3,8.06,1.34],[33.1,6.2,1.02],[31.9,5.58,.77],[31,4.04,.49]],
  [[29.4,9.8,.74],[28.5,8.33,1.05],[26.8,7.04,1.37],[24.5,7,.93],[23.12,6.46,.48]],
  [[21.4,11.56,.81],[20.92,9.14,.71],[19.47,7.09,.77],[20.39,5.13,.55],[19.54,3.7,.72]],
  [[41.5,-4.99,.43],[39.2,-5.55,.78],[37.74,-5.94,1.42],[36.4,-5.77,1.58],[34.4,-4.57,1.31],[31.8,-4.68,.85],[29.83,-5,.5]],
  [[35.68,-.48,.57],[34.64,-1.63,.88],[32.74,-1.52,1.17],[30.27,-.96,1.06],[28.38,-.67,.7]],
  [[32.8,-1.16,1.12],[32.9,-3.14,.83],[34.14,-4.46,1.08]],
  [[30.6,1.91,.68],[28.3,2.42,1.18],[25.4,2.62,1.34],[23.24,2.38,1.09],[21.72,2.89,1.01],[20.33,3.24,.62]],
  [[26.95,2,.79],[26.53,.49,.81],[26.96,-1.65,1.09],[26.58,-3.99,.65],[27.1,-6.02,.61],[27.86,-8.13,.41]],
  [[24.69,2.52,.66],[23.74,1.03,.79],[22.82,-.54,1.27],[21.52,-.88,1.21],[20.19,-.12,.73],[19.62,2.82,1.02]],
  [[24.93,-4.41,1.01],[22.46,-3.82,.91],[20.42,-3.85,.71],[19.11,-2.61,.49]],
  [[27.92,-8.08,.52],[25.36,-7.25,.88],[23.1,-7.18,.7],[21.4,-6.65,.87],[19.34,-5.85,.69],[18.82,-3.45,.67],[17.33,-1.46,.92],[17.5,.73,.71]],
  [[19,3.19,.89],[17.72,2.57,1.38],[16.02,1.97,.99],[14.87,.39,.6]],
  // Broken cobalt across the back. The branches vary in width independently.
  [[21.03,10.46,.84],[19.24,10.96,.83],[15.1,10.2,.45],[13.25,10.78,.52],[10.02,11.1,.3]],
  [[20.32,6.47,.82],[17.81,6.22,.63],[16.35,6.58,1.17],[14.36,6.65,.93],[12.14,7.39,.85],[10.71,7.16,.79],[9.43,7.8,.94],[8.41,9.13,.86],[6.7,9.53,.72],[4.6,9.04,.68],[2.12,9.47,.79],[-.26,8.88,.73],[-3.88,9.17,.43],[-5.44,9.76,.41],[-7.32,10.37,.39]],
  [[19.53,3.38,.68],[17.89,3.3,1.29],[15.12,4.37,.84],[13.35,3.88,1.05],[11.63,4.03,.74],[9.94,4.94,.85],[7.81,5.49,.83],[6.4,5.11,.47],[5.32,6.36,.82],[3.17,6.79,.79],[-.3,6.37,.65],[-2.6,6.59,.57],[-4.09,7.18,.5],[-5.15,8.1,.49],[-8.6,8.39,.56],[-11.48,8.11,.64],[-13.47,7.14,.38],[-16.62,6.87,.61],[-18.85,6.68,.48],[-21.7,6.17,.27]],
  [[16.11,1.93,.86],[14.53,1.31,1.18],[12.78,.97,.97],[11.28,1.71,.61],[9.21,1.84,.84],[7.05,2.78,1.03],[5.7,2.53,.77],[3.24,3.37,.57],[1.22,3.01,.78],[-1.24,3.26,.83],[-2.89,3.87,.69],[-5.81,4.12,.71],[-6.34,5.27,.77],[-8.55,5.86,.57],[-10.16,5.32,.66],[-12.93,5.21,.57],[-15.73,4.6,.62],[-18.8,4.13,.57],[-22.7,3.11,.63],[-24.17,2.51,.48],[-25.76,2.85,.86],[-28.75,2.52,.46],[-32.2,2.19,.72],[-35.42,2.55,.75]],
  [[-12,5.33,.42],[-13.6,5.35,.57],[-15.02,6.16,.56],[-15.02,7.39,.41]],
  [[-18.6,6.61,.53],[-19.92,5.56,.4],[-22.64,5.13,.52],[-26.23,4.91,.47],[-28.09,4.32,.4],[-30.59,4.65,.51],[-33.32,4.07,.35]],
  // The brighter lower flank grades to blue-pink flecking above the anal.
  [[12.26,-2.57,.62],[11.18,-1.37,1.11],[8.62,-1.5,.83],[7.9,-.02,.55],[5.82,-.73,.69],[3.55,.02,1.03],[2.4,-.43,.71],[.28,-.07,.87],[-1.62,1.53,.73],[-3.71,1.15,.72],[-4.91,1.63,.63],[-6.11,1.31,.74],[-9.1,2.97,.81],[-12.04,2.18,.58],[-15.64,2.44,.73],[-18.42,.74,.73],[-21.62,1.11,.74],[-24.74,.34,.56],[-26.01,.05,.72],[-28.79,-.32,.52],[-30.7,.22,.7],[-34.49,-.27,.89]],
  [[7.86,-.82,.58],[8.86,1.16,.73],[8.47,1.82,.5]],
  [[3.37,.14,.73],[3.91,1.61,.44],[4.43,3.04,.38]],
  [[-.22,2.65,.53],[-.16,1.8,.41],[-1.13,.95,.56]],
  [[-9.27,2.62,.57],[-8.3,3.74,.55],[-8.32,5.65,.54]],
  [[13.54,-5.82,.88],[11.48,-5.87,.96],[10.14,-4.42,.92],[7.33,-4.27,1.02],[5.72,-3.71,.91],[3.45,-3.95,.71],[2.25,-2.82,.82],[-.74,-2.79,1.01],[-2.61,-2.63,.63],[-4.63,-1.58,.84],[-6.73,-1.99,.63],[-9.44,-1.48,.67],[-10.56,-.48,.92],[-13.95,-.59,.74],[-15.12,-.08,.64],[-17.09,-.45,.62],[-19.56,-1.05,.87],[-22.51,-1.03,.56],[-25.54,-1.76,.61],[-27.4,-1.32,.75],[-30.84,-1.91,.65],[-34.8,-2.02,.61]],
  [[10.69,-6.83,.49],[8.17,-6.22,.61],[7.21,-4.41,.67],[6.78,-2.59,.67],[5.66,-1.07,.48]],
  [[1.05,-6.99,.71],[1.78,-4.5,.78],[2.53,-4.1,.7],[2.94,-2.62,.73]],
  [[-4.33,-4.96,.71],[-4.71,-3.13,.67],[-4.58,-2.23,.76],[-5.41,-1.31,.67],[-5.73,.61,.51]],
  [[-13.32,-4.5,.63],[-12.37,-2.84,.79],[-10.97,-2.31,.73],[-10.41,-.76,.65],[-10.03,1,.68]],
  [[-18.75,.33,.48],[-17.07,2.49,.57],[-16.14,3.45,.53]],
  [[12.73,-8.47,.55],[9.24,-7.35,.66],[6.87,-6.83,.84],[3.55,-7.35,.83],[.39,-5.93,.84],[-2.46,-5.6,.67],[-5.91,-5.03,.68],[-7.26,-4.12,.54],[-9.32,-4.19,.61],[-12.44,-3.31,.47],[-15.71,-2.65,.62],[-18.78,-3.01,.52],[-20.74,-2.64,.58],[-22.9,-2.94,.47],[-26.2,-3.49,.45],[-31.66,-3.24,.44]]
]

// Put overlapping colour pools into small neighbourhoods. The mask is
// evaluated only at build time, with the same field for every detail level.
const bins=new Map()
function fieldIndex(x,y){return x+128*y}
for(const path of fields){
  for(let i=1;i<path.length;i++){
    const [x,y,r]=path[i-1],[x1,y1,r1]=path[i]
    const dx=x1-x,dy=y1-y,dr=r1-r,pad=max(r,r1)+1.65
    const edge={x,y,r,dx,dy,dr,f:1/(dx*dx+dy*dy)}
    for(let j=floor((min(x,x1)-pad)/3);j<=floor((max(x,x1)+pad)/3);j++)
      for(let k=floor((min(y,y1)-pad)/3);k<=floor((max(y,y1)+pad)/3);k++){
        const key=fieldIndex(j,k)
        if(!bins.has(key))bins.set(key,[])
        bins.get(key).push(edge)
      }
  }
}
function pigmentField(x,y){
  let d=2
  const list=bins.get(fieldIndex(floor(x/3),floor(y/3)))
  if(list)for(const e of list){
    const u=x-e.x,v=y-e.y,t=limit((u*e.dx+v*e.dy)*e.f)
    const a=u-t*e.dx,b=v-t*e.dy
    d=min(d,sqrt(a*a+b*b)-e.r-t*e.dr)
  }
  return d
}

export function buildMale(level='high'){
  const master=level==='master'
  const lod=master?3:level==='high'?2:level==='medium'?1:0
  const pick=(a,b,c,d)=>lod===3?d:lod===2?c:lod===1?b:a
  const positions=[],colors=[],indices=[]
  const aa=pick(1.74,.95,.62,.24)
  function vertex(x,y,z,c){
    const n=positions.length/3
    positions.push(unit*x,unit*y,unit*z)
    colors.push(limit(c.r),limit(c.g),limit(c.b))
    return n
  }
  function tri(a,b,c,flip=false){
    if(flip)indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  function quad(a,b,c,d,flip){
    tri(a,b,c,flip)
    tri(c,d,a,flip)
  }
  function grid(n,m,sample,flip){
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const id=sample(i/n,j/m,i,j)
      if(i&&j)quad(id-m-2,id-1,id,id-m-1,flip)
    }
  }
  function disc(s,n,m,sample){
    const start=sample(0,0,0,0)
    for(let i=1;i<=m;i++)for(let j=0;j<n;j++){
      const id=sample(i/m,j*2*PI/n,i,j),next=(j===n-1?id-n+1:id+1)
      if(i===1)tri(start,id,next,s<0)
      else quad(id-n,id,next,next-n,s<0)
    }
  }

  // Side wall of the head. Model the dark breathing slit as an actual
  // recession behind a thin flared gill plate, and sink the socket within
  // a brow. The same surface locates the nostrils, eyes and fin bases.
  function breadth(x,y,v,w){
    const q=sqrt(max(0,1-v*v))
    let z=w*(1+.041*v-.04*v*v)
    if(x>13){
      const g=x-cover(y)
      z+=foldMask(y)*(.42*bell((g-1.1)*.72)+.42*bell((g-.26)*2.73)-.39*bell((g+.4)*2.56))
      z+=.39*bell((x-27.8)*.16)*bell((y+1.17)*.27)
      const socket=hypot(x-eyeX,y-eyeY)/eyeR
      z+=.39*bell((socket-1.1)*2.76)-.24*bell(socket)
      z+=.39*bell((x-32.35)*.42)*bell((y-5.37)*1.48)
      z+=.27*bell((x-35)*.33)*bell((y+5.86)*.67)
      z-=.18*bell((x-27.16-.13*y)*2)*bell((y+3)*.28)
      z+=.22*bell((x-41)*.32)*bell((y+5.17)*1.72)
    }
    return q*z
  }
  function depth(x,y){
    const [a,b,w]=section(x)
    return breadth(x,y,2*limit((y-b)/(a-b))-1,w)
  }

  function body(x,theta,side,top,bottom,w,sampleY){
    const r=(top-bottom)/2,h=bottom+r,nose=fade(29.5,38.11,x)
    // Map a continuous latitude to the mouth. Its cleft curls all the
    // way around the tip, so the front view has a real upper and lower lip.
    const d=nose*max(-.65,min(.65,(gape(x)-h)/r))
    const q=cos(theta),v=sampleY==null?(q+d)/(1+q*d):(sampleY-h)/r
    const y=h+r*v
    let z=breadth(x,y,v,w),px=x
    const other=side>0?0:fade(.99,.77,abs(v))
    const broad=noise(x*.31+other*1.4,y*.35+5)
    const dyeNoise=noise(x*.88+2,y*.96+other*2)
    const dots=noise(2.66*x,3.43*y+other*3.1)
    const mottled=noise(.127*x+9,.37*y+other*3)
    const g=x-cover(y)
    const scaly=fade(1,-.8,g)*fade(-36,-33,x)
    const sparse=fade(5,-4,y)*scaly
    const chin=fade(-.54,-.79,v-.085*broad)*fade(14,22,x)
    // 46 scales along the flank. The arc of each row descends towards
    // the peduncle. Relief, the rim and pigment share the same centres.
    const arc=theta*21.8/PI+.19*sin(x*.149)+.85*fade(-9,-27,x)
    const row=round(arc),dy=arc-row
    const strip=(x+34)*.87+.5*(row&1)+.52*sqrt(1-3.95*dy*dy)
    const col=floor(strip),edge=strip-col
    const cell=2*hash(col+side*113,row)-1
    const scale=fade(36,31,x)*fade(-36,-32,x)*fade(1,.92,abs(v))*(.36+.64*scaly)
    const glint=bell((edge-.18)*7.94)
    if(master){
      const lift=scale*(.042*glint+.038*(1-edge)-.018*edge**8)
      z+=lift*sqrt(max(0,1-v*v))
    }
    const line=arc-(8.09+1.92*fade(-12,-23,x))
    const blueVary=.23*broad+.25*dyeNoise+.16*dots+.08*mottled
    // Pigment boundaries are rougher on the trunk. A whole scale may
    // switch from amber to blue, or carry just a reflective free edge.
    const ripple=(.56*broad+.37*dyeNoise+.13*dots+.49*other*sin(.41*x+1.27*y))
    const granular=scale*(.13+.54*sparse)
    const ux=x+.52*ripple+granular*(1.1*cell-(edge-.5)*.77)
    const uy=y+.66*ripple+granular*(cell-.89*dy)
    const field=pigmentField(ux,uy)
    const border=field-granular*.39*cell-.13*blueVary+.12*scaly+.061*dots
    const scattered=fade(.68,.91,cell+.14*dots)*scale*fade(.36,-.18,v)
    let mask=fade(aa+.08,-aa,border)
    mask=max(mask,.96*chin,scattered*.94)
    const ventral=fade(-.14,-.87,v+.052*dyeNoise+.085*cell)
    const umber=fade(-.27,.52,v-.086*mottled-.044*broad-.067*cell)
    const gold=paint(0xb2650c,0xf5a305,.67+.31*mottled+.27*broad)
    gold.lerp(dye(0x5c2519),umber)
    gold.lerp(dye(0x261921),fade(.52,1,v-.085*mottled)*.67)
    gold.lerp(dye(0xfc937d),ventral)
    gold.lerp(dye(0xffbcbb),fade(-.64,-1,v)*.65)
    // Olive at the mandible, chocolate between the blue pools on the crown.
    const face=fade(15,26,x)
    const warm=paint(0x89511c,0x514125,.43-.32*broad)
    warm.lerp(dye(0x371f20),fade(0,.88,v)*.92)
    warm.lerp(dye(0x916236),fade(37,46,x)*.64)
    gold.lerp(warm,face*(1-.76*chin))
    const cobalt=paint(0x0735bb,0x1da8fc,.56+.66*blueVary-.21*v+.08*mottled)
    cobalt.lerp(dye(0x054ae7),.39*fade(28,43,x))
    cobalt.lerp(dye(0x72b5ff),.72*fade(.22,-.5,v)*(1-.82*face))
    cobalt.lerp(dye(0xc4c9ff),.87*ventral*(1-.95*face))
    cobalt.lerp(dye(0x2084ec),.41*chin)
    const c=gold.lerp(cobalt,mask*(1-.15*ventral*(1-face)))
    c.lerp(dye(0x1468da),.34*chin)
    c.lerp(dye(0xf59172),.71*fade(-33.3,-37.2,x))
    if(master){
      const canal=bell(line*7)*scaly
      const pores=canal*bell((edge-.43)*7)
      c.multiplyScalar(1+.13*scale*cell+.16*scale*glint-.24*scale*edge**8-.23*canal-.42*pores)
      c.lerp(dye(0x96d8ff),.056*glint*scale*mask)
    }
    c.multiplyScalar(1+.14*broad+.12*mottled+.14*dyeNoise+.135*dots)
    if(x>13){
      const gill=foldMask(y),sg=bell((g+.39)*2.69)
      c.multiplyScalar(1-gill*(.78*sg+.14*bell((g+1.42)*1.2)))
      c.lerp(dye(0x84b6da),gill*.17*bell((g-.04)*5.45))
      c.multiplyScalar(1-.27*bell((x-27.16-y*.13)*3.78)*bell((y+3)*.29))
      const seat=hypot((x-15.37+y*.28)/1.89,(y+1.52)/2.83)
      c.lerp(dye(0x100f28),.96*fade(1.35,.84,seat+.066*dyeNoise))
      c.multiplyScalar(1-.48*bell((hypot(x-eyeX,y-eyeY)/eyeR-1.04)*4.6))
    }
    if(x>38){
      const t=fade(38.05,42.52,x)
      const delta=(y-gape(x))/(.37+.63*t),a=abs(delta)
      const front=fade(45.4,49.83,x)
      const pout=bell((a-.87)*1.95)
      const groove=bell(a*4.76)
      const ridges=sin(PI*4.18*z+delta*.96)
      const relief=t*(.49*pout-.5*groove-.17*bell((a-1.62)*4.71)+.047*ridges*pout)
      px+=front*(relief-.38)
      z+=relief*(1-.7*front)*min(1,z*1.3)
      const lip=paint(0x69533b,0xc5a07f,.33+.21*broad+.18*dots+.18*ridges)
      lip.lerp(dye(0xb1b0bf),fade(.18,-.28,delta)*.69)
      lip.lerp(dye(0x6197c3),.81*fade(48,43,x)*fade(-.12,-.74,delta))
      const seam=fade(pick(.74,.54,.35,.29),.084,a)
      c.lerp(lip,t*fade(1.67,.79,a))
      c.lerp(dye(0x150f18),fade(38,39.36,x)*seam)
      c.multiplyScalar(1-.29*bell((a-1.43)*3.62)*t)
    }
    return sampleY==null?vertex(px,y,side*z,c):c
  }

  // Densify the lip and pupil latitudes while keeping the trunk continuous.
  const angular=pick(5,10,26,151)
  const extra=pick([],[],[.476,.488,.512,.524],[])
  const lat=Array.from({length:angular+1},(_,i)=>i/angular).concat(extra).sort((a,b)=>a-b)
  const around=2*(lat.length-1)
  let count=0
  function ring(x){
    const [a,b,w]=section(x)
    for(let j=0;j<around;j++){
      const theta=PI*lat[min(j,around-j)]
      const id=body(x,theta,j<=around/2?1:-1,a,b,w)
      const next=j===around-1?id-j:id+1
      if(count)quad(id-around,next-around,next,id)
    }
    count++
  }
  ring(hull[0][0])
  for(let i=1;i<hull.length;i++){
    const x=hull[i-1][0],span=hull[i][0]-x
    const groups=Math.ceil(span*pick(.1,.39,1.33,5.52))
    for(let j=1;j<=groups;j++)ring(x+span*j/groups)
  }
  const tailEnd=vertex(-37.28,-.1,0,dye(0xa55148))
  const lipEnd=vertex(49.12,-1.665,0,dye(0x140e17))
  for(let j=0;j<around;j++){
    const next=(j+1)%around,end=(count-1)*around
    tri(tailEnd,next,j)
    tri(lipEnd,end+j,end+next)
  }

  // Fin membranes have a thickness gradient. The two skins join along
  // the perimeter. The soft rays fork and flatten as they approach it.
  function fin(kind,intervals,spines,outline,normalSign){
    const dorsal=kind==='dorsal',anal=kind==='anal',caudal=kind==='caudal'
    const pectoral=kind==='pectoral',pelvic=kind==='pelvic'
    const steps=pick(2,4,caudal?11:8,caudal?33:25)
    const divisions=pick(Math.ceil(intervals*.38),intervals,intervals*2,intervals*12)
    const solid=master||(caudal&&lod===2)
    const skins=solid?[1,-1]:[1]
    const first=positions.length/3
    for(const side of skins)grid(divisions,steps,(u,v,i,j)=>{
      const ray=u*intervals,idx=round(ray),dist=abs(ray-idx)
      const strong=idx<spines,seed=hash(idx,intervals)
      const fork=strong?0:.236*fade(.4,.91,v)
      const rib=lod===3?bell((dist-fork)*(strong?5:8.5)):lod===2?1-dist*1.82:.43
      const lit=bell(dist*4.45)
      const free=caudal?.15:strong?.32:.12
      const scallop=free*(.75+.4*seed)*lit
      const edge=min(1,15*u,15*(1-u),9*(1-v))
      const thick=(1-v)*.24+.014+rib*(strong?.1:.065)*(1-.85*v)
      const depthOffset=solid?((caudal?.056:.012)+thick*edge)*side:0
      const [x,y,z]=outline(u,v,depthOffset,scallop)
      const stain=.16*noise(x*.84+4,y*.66)+.11*noise(2.1*x,2.31*y)
      let c
      if(caudal){
        const a=abs(u*2-1)
        // Alternating tongues of coral and navy extend between the rays.
        const tongue=fade(.11,.44,dist)
        const extent=.774-.346*a**3+.049*sin(16*u)+.093*(seed-.5)-.106*tongue
        const q=v-extent-.094*stain
        c=paint(0xcd5639,0xff9671,.27+.32*v+.15*seed+stain)
        const freckle=noise(x*1.31,y*1.63)+.31*noise(3.29*x,3.14*y)
        const rootSpot=fade(.55,.09,v)*fade(-.26,.49,freckle+.36*cos(y*2.67))
        c.lerp(dye(0x498aff),rootSpot*.87)
        c.lerp(dye(0xa8687a),.44*fade(.39,0,v))
        c.lerp(dye(0x1661cf),fade(.69,.96,a)*.27)
        c.lerp(dye(0x182755),fade(-.068,.011,q))
        const blue=paint(0x053caa,0x0866f1,.33+.64*v-.43*a+stain)
        c.lerp(blue,fade(-.006,.076,q))
        c.lerp(dye(0x0345dc),fade(.89,.988,v)*.72)
        c.lerp(dye(0x184ed0),fade(.88,1,a)*.91)
      }else if(dorsal){
        const mask=fade(.04,.55,u+.63*stain)
        c=paint(0xb74723,0xfa8454,.39+.35*v+stain)
        c.lerp(dye(0x3e1825),(1-mask)*.78)
        c.lerp(dye(0x361d23),fade(.38,0,v)*.78)
        const spot=bell((v-.58+.122*sin(7*u)+.063*seed)*10.4)*bell((dist-.12)*4.65)
        const border=v+.18*stain
        c.lerp(dye(0x0860d8),min(1,spot*1.26+fade(.73,.86,border)*(1-mask)))
        c.lerp(dye(0x06204a),fade(.858,.95,border))
        c.lerp(dye(0x176bea),fade(.916,.993,border)*(.98-.43*mask))
      }else if(anal||pelvic){
        const shade=pelvic?.2:.42
        c=paint(0xc35532,0xff9375,shade+.19*v+stain+.12*seed)
        c.lerp(dye(0xd1808c),fade(.47,.06,v)*.53)
        c.lerp(dye(0x11265e),fade(.71,.849,v))
        c.lerp(dye(0x097bff),fade(.829,.956,v))
        c.lerp(dye(0x1856bc),fade(.969,1,v)*.47)
        if(pelvic)c.lerp(dye(0x1e71d1),.78*fade(.32,.08,u))
      }else{
        c=paint(0x381c22,0xb96448,.29+.47*v+.16*seed+stain)
        c.lerp(dye(0x98554e),fade(.49,.92,v)*.44)
        c.lerp(dye(0x262039),fade(.26,.05,v)*.91)
        c.lerp(dye(0x135992),.63*bell((v-.18)*18))
      }
      const strength=pectoral?.46:.22
      c.multiplyScalar((1+stain+(rib-.38)*strength+.07*seed)*(.74+.26*fade(.06,.43,v)))
      c.lerp(dye(pectoral?0xdeac86:0xffb699),rib*(pectoral?.13:.017)*(1-v**4))
      return vertex(x,y,z,c)
    },normalSign*side<0)
    if(solid){
      const n=steps+1,offset=(divisions+1)*n
      const rim=(a,b)=>quad(first+a,first+a+offset,first+b+offset,first+b,normalSign<0)
      for(let i=0;i<divisions;i++){
        rim(i*n,(i+1)*n)
        rim((i+1)*n+steps,i*n+steps)
      }
      for(let i=0;i<steps;i++){
        rim(i+1,i)
        rim(divisions*n+i,divisions*n+i+1)
      }
    }
  }
  // 18 leading dorsal spines, 12 soft rays. A lower, longer dorsal and a
  // swept soft lobe leave just a short portion of the peduncle exposed.
  fin('dorsal',29,18,(u,v,z,rib)=>{
    const x=18.85-46.12*u
    const end=x-2.67-5.85*u+.44*sin(9.3*u)+2.95*u**15
    const root=section(x)[0]-.82
    const tip=12.66+1.59*sin(PI*u)**.72-.43*u+.67*bell((u-.82)*8)-6.89*u**17+rib
    return [mix(x,end,v)+.29*sin(PI*v),mix(root,tip,v),z+.33*v*v*sin(9*u+.74)]
  },-1)
  fin('anal',13,3,(u,v,z,rib)=>{
    const x=-5.3-22.15*u
    const end=x-3.1-2.87*sin(PI*.76*u)-.51*u
    const root=section(x)[1]+.86
    const tip=-11.71-1.53*sin(PI*u)**.74+5.69*u*u-rib
    return [mix(x,end,v)+.18*sin(PI*v),mix(root,tip,v),z+.39*v*v*sin(5*u-1.2)]
  },1)
  fin('caudal',13,0,(u,v,z,rib)=>{
    const a=2*u-1,f=abs(a)
    const end=-49.87+2.46*f**3.25-rib
    const x=mix(-32.35-.81*f,end,v)
    const y=mix(4.74*a,11.44*sin(a*1.047),v**1.26)
    return [x,y,z*1.39+.48*sin(PI*v)+.82*sin(a*2.2+.38)*v*v]
  },1)
  for(const s of [-1,1]){
    fin('pectoral',13,0,(u,v,z,rib)=>{
      const t=2*u-1
      const baseX=14.95+1.54*u,baseY=.29-4.18*u
      const l=.43+.58*sqrt(max(0,1-t*t))-.114*t
      const x=baseX-v*(10.21*l+rib)-.83*sin(PI*v)*u
      const y=baseY+v*(-1.36-2.27*t-.81*sin(PI*u))+.73*sin(PI*v)
      const w=depth(baseX,baseY)-.23+v*(7.77*l-.26*t)+1.14*sin(PI*v)
      return [x,y,s*(w+z)]
    },-s)
    fin('pelvic',5,1,(u,v,z,rib)=>{
      const x=14.7-4.91*u
      const base=section(x)[1]+1.45
      const end=-13.48-1.16*sin(PI*u)+1.49*u-rib
      return [x-v*(9.97-5.93*u+1.95*sin(PI*u)),mix(base,end,v),s*(1.76+v*(3.39-u)+z)]
    },s)
  }

  function eye(s){
    // Radius, rise and tissue, from pupil to orbit. The iris centre is
    // canted forward and up. A broken copper ring surrounds the pupil.
    const levels=[
      [0,1.41,0],[.15,1.39,0],[.25,1.36,0],[.4,1.27,0],[.51,1.177,0],
      [.573,1.148,0],[.584,1.137,1],[.604,1.11,1],[.62,1.09,2],
      [.67,1.036,2],[.76,.934,2],[.792,.89,3],[.84,.82,3],
      [.872,.777,4],[.905,.723,4],[.945,.665,5],[.986,.594,5],
      [1.035,.425,6],[1.089,.39,6],[1.16,.36,7],[1.244,.19,7],[1.345,-.2,7]
    ]
    const samples=pick([0,4,8,13,20],[0,4,6,10,12,15,17,20],
      [0,2,4,5,6,7,8,10,11,13,15,17,19,21],levels.map((_,i)=>i))
    const base=depth(eyeX,eyeY)+.14
    disc(s,pick(7,12,26,112),samples.length-1,(_,a,k,i)=>{
      const [r,h,part]=levels[samples[k]]
      const ca=cos(a),sa=sin(a),u=r*ca,v=r*sa*(part<4?.962:1)
      const x=eyeX+u*eyeR+.32*h
      const y=eyeY+v*eyeR+.12*h
      const grain=hash(i+s*11,13)
      const spark=hash(i+s*2,k+3)
      let z=base+h-.245*u*eyeR-.17*v*eyeR
      let c
      if(part===0){
        c=paint(0x030511,0x173257,.16+.54*v+.12*u)
        const dash=bell((u-.21)/.103)*bell((v-.27)/.087)
        const halo=bell((v-.405+.22*u)/.05)*bell((u-.088)/.246)
        c.lerp(dye(0x9cd8fd),.68*dash+.17*halo)
      }else if(part===1){
        c=paint(0x813509,0xffb437,.47-.49*sa+.23*grain)
      }else if(part===2){
        c=paint(0x341925,0xbe491b,.17+.32*grain-.33*sa+.16*spark)
        c.multiplyScalar(.52+.48*grain+.23*spark)
      }else if(part===3){
        c=paint(0x611631,0x271727,.48+.31*grain)
      }else if(part===4){
        c=paint(0x121230,0x485ec1,.33+.41*sin(2*a-.5)+.16*grain)
      }else if(part===5){
        c=paint(0x271327,0x4a2917,.12+.5*grain)
      }else{
        const w=fade(1.01,1.316,r)
        z=mix(z,depth(x,y)+h,w)+.132*max(0,sa)*bell((r-1.09)*7)
        c=paint(0x431e1e,0x8c3a1e,.43+.28*grain+.16*sa)
        const [top,bottom,width]=section(x)
        c.lerp(body(x,0,s,top,bottom,width,y),fade(1.028,1.254,r))
        if(part===6)c.multiplyScalar(.36)
      }
      return vertex(x,y,z*s,c)
    })
    if(lod){
      // Corneal catchlights sit just above the cap, including at oblique angles.
      for(const [u0,v0,scale] of [[.198,.264,.084],[.317,.184,.031]]){
        disc(s,pick(4,5,8,14),master?3:1,(r,a)=>{
          const u=u0+scale*cos(a)*r,v=v0+scale*sin(a)*r*.71
          const h=1.44-.82*(u*u+v*v)+.02*(1-r*r)
          const x=eyeX+u*eyeR+.32*h,y=eyeY+v*eyeR+.12*h
          const z=base+h-.245*u*eyeR-.17*v*eyeR
          return vertex(x,y,z*s,paint(0xe4faff,0x7cb5d1,r))
        })
      }
    }
  }
  for(const s of [-1,1]){
    eye(s)
    if(lod>0){
      // Raised anterior naris and a smaller, flat posterior opening.
      for(const [nx,ny,size,rise] of [[40.96,-.79,.41,.19],[38.91,.94,.28,.096]]){
        disc(s,pick(4,6,10,22),pick(1,2,4,7),(r,a)=>{
          const x=nx+1.26*size*cos(a)*r-.05*(1-r),y=ny+size*sin(a)*r
          const z=depth(x,y)+pick(.16,.097,.056,.024)+rise*bell((r-.72)*5)-.082*r**6
          const c=paint(0x211626,0x98723d,fade(.34,.83,r))
          c.multiplyScalar(.94+.47*max(0,sin(a))*r)
          return vertex(x,y,s*z,c)
        })
      }
    }
    if(master){
      // Cephalic canal pits, following the curve beneath the orbit and jaw.
      for(const [cx,cy] of [[29.42,3.82],[29.12,2.32],[29.53,1.16],[30.5,.06],
        [31.98,-.54],[33.71,-.83],[35.35,-.36],[36.68,.6],[39.29,-4.96],
        [37.52,-5.68],[35.6,-6.42],[33.49,-7.18],[31.46,-7.96],[29.2,-8.53]]){
        disc(s,9,3,(r,a)=>{
          const x=cx+.125*r*cos(a),y=cy+.105*r*sin(a)
          const c=paint(0x29212a,0x697284,r*r)
          return vertex(x,y,s*(depth(x,y)+.026+.046*bell((r-.68)*4)-.058*r**6),c)
        })
      }
    }
  }

  const meshData=new T.BufferGeometry()
  meshData.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  meshData.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  meshData.setIndex(indices)
  meshData.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:master?.43:.55,side:T.DoubleSide})
  const mesh=new T.Mesh(meshData,material)
  mesh.name=name
  const root=new T.Group()
  root.name=name
  root.userData.size=length
  root.add(mesh)
  return root
}
