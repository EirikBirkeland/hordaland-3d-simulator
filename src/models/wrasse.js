import {buildMale} from '../fjord/blåstål.js'
import * as T from '../../vendor/three/three.module.js'

export const ids = ['ballan-wrasse', 'cuckoo-wrasse', 'goldsinny', 'lumpsucker', 'red-wrasse']

// Cross sections in hundredths of total length. X, dorsal and ventral extent,
// half breadth. The posterior stations model the narrow caudal peduncle.
// The long snout of Rødnebb projects beyond the lower jaw. The goldsinny
// has a shorter, nearly horizontal mouth. The lumpfish's first dorsal is
// part of its skin and its height is added by surface() below.
const profiles = [
  [[-37,0,-1,.4],[-35,5.5,-5.7,1.8],[-31,6.1,-6.5,2.6],[-25,6.8,-7.2,3.3],
   [-17,10.4,-10,5.1],[-7,13.5,-13.1,6.8],[4,15.6,-15,8.2],[15,16,-15.1,8.8],
   [23,15,-14.2,8.4],[30,12.9,-12,7.7],[37,9.3,-9.7,6.6],[42,5.8,-7.2,5.1],
   [46,3,-5.1,3.6],[48.6,1.35,-3.65,2.61],[49.65,.63,-2.83,1.9],[50,-.66,-1.44,.39]],
  [[-37,.4,-.5,.25],[-35,4.7,-4.6,1.7],[-31,5.4,-5.3,2.2],[-25,5.9,-5.9,2.6],
   [-18,8.3,-7.5,3.7],[-10,10,-9.5,5.1],[1,11.85,-11.1,6.2],[12,12,-11.5,6.7],
   [22,11.1,-11.3,6.6],[29,9,-10,6],[36,6.3,-8.3,5.1],[42,3.2,-6.4,3.8],
   [46,1.3,-4.61,2.74],[48.5,.23,-3.74,2.02],[49.64,-.18,-2.88,1.52],[50,-1.34,-1.96,.21]],
  [[-36,.5,0,.3],[-34,5.6,-5.5,1.7],[-29,5.7,-5.6,2.2],[-23,6.7,-6.6,2.9],
   [-12,10,-9.8,4.7],[2,12.3,-12.1,6.2],[15,13.2,-12.5,7],[25,12.4,-11.1,6.9],
   [32,10,-9.5,6.2],[38,7.6,-7.6,5.5],[43,4.4,-5.1,4.2],[47,2.15,-3.22,2.7],
   [49.31,1.38,-2.31,1.84],[50,-.26,-.84,.32]],
  [[-36,1,0,.3],[-33,4.2,-4.2,2.4],[-29,5,-4.5,3.2],[-23,7.5,-7.4,5.6],
   [-15,13.8,-12.9,8.6],[-8,18.1,-17.1,12.8],[2,20.7,-20,16.5],[14,20,-21.5,18.7],
   [24,18.1,-20.3,18.4],[32,14.3,-17.9,16.4],[39,10.6,-14.6,14.2],[44,7.1,-10.4,11.6],
   [47,4.9,-7.3,8.8],[49,3.1,-4.7,6.45],[49.71,2.3,-2.9,4.3],[50,1.36,-.23,.67]]
]
const sizes = [.39, .315, .135, .36]
const { PI, sin, cos, sqrt, floor, abs, min, max } = Math
const mix = (a,b,t) => a + (b-a)*t
const clamp = t => max(0,min(1,t))
const dye = (hex) => new T.Color(hex)
const hash = (x,y) => {const a = sin(x*238.47+y*636.13)*43867; return a-floor(a)}

export function build(id, detail = 'high') {
  if(id==='cuckoo-wrasse')return buildMale(detail)
  const red = id === 'red-wrasse'
  const kind = red ? 1 : ids.indexOf(id)
  if (kind < 0) throw new Error('Unknown fish ' + id)
  const ballan = kind===0, gold = kind===2, lump = kind===3
  const master=detail==='master'
  const lod=master?3:detail==='high'?2:detail==='medium'?1:0
  const pick=(lo,mid,hi,full)=>[lo,mid,hi,full][lod]
  const positions = [], colors = [], indices = []
  const vertex = (x,y,z,c) => {
    const i = positions.length / 3
    positions.push(x,y,z)
    colors.push(c.r,c.g,c.b)
    return i
  }
  const tri = (a,b,c,invert=false) => invert ? indices.push(c,b,a) : indices.push(a,b,c)
  const quad = (a,b,c,d,invert=false) => {
    tri(a,b,c,invert)
    tri(c,d,a,invert)
  }
  function section(x) {
    const p = profiles[kind]
    let i = 0
    while (i < p.length-2 && x > p[i+1][0]) ++i
    const [a,b,c,d] = [p[max(0,i-1)],p[i],p[i+1],p[min(i+2,p.length-1)]]
    const span = c[0]-b[0], t = clamp((x-b[0])/span)
    return [1,2,3].map(k => mix(b[k],c[k],t*t*(3-2*t)) +
      t*(1-t)*span*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-b[k])/(d[0]-b[0])))
  }
  const tau=2*PI
  const {exp,round,hypot}=Math
  const sq=x=>x*x
  const fade=x=>{const u=clamp(x);return u*u*(3-2*u)}
  const smooth=(a,b,x)=>fade((x-a)/(b-a))
  const gauss=x=>exp(-x*x)
  const colorTable=new Map()
  function tint(hex) {
    if(!colorTable.has(hex)) colorTable.set(hex,dye(hex))
    return colorTable.get(hex)
  }
  const paint=(a,b,t)=>tint(a).clone().lerp(tint(b),clamp(t))
  function noise(x,y,seed=0) {
    const i=floor(x),j=floor(y)+seed*237.64
    const u=fade(x-i),v=fade(y-floor(y))
    return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
  }
  const ex=[34.8,34,35.45,35.9][kind],ey=[3.29,2.35,2.6,3.9][kind]
  const er=[2.13,2.48,2.94,2.63][kind]
  const lipY=[-1.07,-1.62,-.55,.61][kind]
  const corner=[42.7,38.75,41.31,40.9][kind]
  const gillHeight=lump?1.38:ballan?1:gold?.9:.83
  function gillX(y) {
    const t=clamp((7.35-y/gillHeight)/18.7)
    return lump?24.1-2.6*sin(t*PI)+5.2*t:
      (red?17.5:gold?20.9:19.3)-1.37*sin(PI*t)+8.6*t*t*t+.31*sin(12*t)
  }
  const gillMask=y=>smooth(-11.35,-6.5,y/gillHeight)*smooth(7.35,4.75,y/gillHeight)
  const lateral=x=>.42-.31*smooth(-7,-22,x)+.09*sin(.107*x)
  const saddle=[
    [-29.15,3.08,.98,.25],[-25.65,1.04,.92,.19],[-21.65,3.31,1.01,.32],
    [-17.47,1.38,.94,.21],[-13.25,3.38,1.02,.32]
  ]
  function redSpot(c,x,v,grain) {
    if(x< -34||x> -8||v<.5) return
    for(const [i,[cx,w,h,r]] of saddle.entries()) {
      const d=sq((x-cx+.28*grain)/w)+sq((v-h)/(r*pick(1.48,1.26,1.06,1)))
      const smoothEdge=smooth(1.43,.48,d+.17*grain)
      if(smoothEdge) c.lerp(tint(i%2?0xffe7b2:0x191420),smoothEdge)
    }
  }
  // Three uneven chains of bony plates. Both the skin relief and the
  // ink-coloured centres use the same positions on the curved flank.
  const plates=[[-30,33,.56,15,.96],[-28,18,-.09,12,1.42],[-14,20,-.72,10,.99]]
  function lumpSkin(x,y,v,q,n,m,grain,across) {
    const c=paint(0x244755,0x93b3a1,.48-.36*v+.26*m+.19*n)
    c.lerp(tint(0xc0d5bd),.66*gauss((v+.12)*2.25))
    c.lerp(tint(0xcce2da),smooth(-.26,-.9,v)*.89)
    c.lerp(tint(0x304953),.49*smooth(.62,1,v))
    c.lerp(tint(0xbddad4),.52*gauss((y-4-.13*(x-36))*1.38)*smooth(24,36,x))
    const face=smooth(33,47,x)
    let rise=.09*grain+.15*n
    // Scattered chromatophores on the smooth skin, finer towards the face.
    const patch=(u,t,small,opacity=1)=>{
      const j=round(t),f=u+(j%2)*.47,i=round(f)
      const a=f-i+.43*(hash(i,j)-.5),b=t-j+.5*(hash(j,i+17)-.5)
      const w=hash(i+78,j),r=.104+.166*w
      const strength=smooth(r+.105,r*.34,sqrt(a*a+b*b)+.041*grain)
      const mask=(small?.35+.34*face:.94-.8*face)*opacity
      c.lerp(tint(small?0x314440:0x132523),mask*strength)
      rise+=.08*strength*opacity
    }
    if(master) {
      // Switch to the frontal plane at the chin, and the dorsal plane
      // across the crown. Anchor the pigment to the skin in all views.
      const front=smooth(36.1,44.9,x)*smooth(14,4,abs(across))
      const top=(1-front)*smooth(.67,.948,abs(v))
      const side=1-front-top
      if(side>0) {
        const u=x+.11*across+.21*sin(.72*y)
        patch(.46*u,.48*y+.117*sin(.48*x),false,side)
        patch(1.11*u,1.22*y,true,side)
      }
      if(top>0) {
        patch(.46*x,.46*across,false,top)
        patch(1.1*x,1.1*across,true,top)
      }
      if(front>0) {
        patch(.51*across,.56*y,false,front)
        patch(1.06*across,1.17*y,true,front)
      }
    } else if(lod===2) patch(.34*q,.41*y,false)
    for(const [a,b,height,count,radius] of plates) {
      const pitch=(b-a)/(count-1),i=round((x-a)/pitch)
      if(i<0||i>=count) continue
      const seed=hash(i,height),w=.85+.26*seed
      const size=w*radius*(.61+.39*smooth(-28,-9,x))
      const d=x-(a+pitch*i+.6*(seed-.5))
      const delta=v-height-.047*sin(.67*i)-.023*(seed-.5)
      const dy=delta*(12+7*smooth(-25,1,x))
      const r=hypot(d*.79,dy)/size
      const ridge=gauss(dy/(size*1.62))*smooth(a-3,a,x)*smooth(b+3,b,x)
      rise+=.48*ridge+size*1.07*max(0,1-r*.72)**1.55
      c.lerp(tint(0xbad4c9),.36*ridge)
      c.lerp(tint(0x152623),pick(.42,.56,.84,.92)*smooth(1.41,.52,r+.073*grain))
    }
    return [c,rise]
  }
  // Offset rows of overlapping cycloid scales. The curved trailing edge is
  // displaced on the continuous body, so it cannot detach or flicker in motion.
  function scales(c,x,v,s,n,m,fine) {
    const a=Math.acos(max(-1,min(1,v)))
    const row=a*(ballan?6.46:gold?5.49:6.34)+.28*sin(.175*x)+.055*n
    const j=round(row),y=row-j
    const col=(x+.31*sin(6*v))*(ballan?.61:gold?.52:.74)+.5*(j%2)+.033*n
    const i=floor(col),seed=hash(i+37*s,j)
    const u=col-i,phase=u-.91*y*y+.25
    const curve=phase-floor(phase)
    const seam=1-smooth(.02,.19,curve)
    const glint=gauss((curve-.24)*7)
    const envelope=smooth(.99,.75,abs(v))*smooth(-36,-32,x)
    if(ballan){
      const w=.54+.37*seed+.16*m
      const d=hypot((u-.44+.36*y*y+.11*fine)*2.4,(y+.16*(seed-.5))*1.92)
      const light=paint(0x568e99,0xe9ebea,.52-.39*v+.36*m+.23*n)
      const pearl=master?smooth(w+.21,w*.29,d):lod===2?.081+.54*smooth(w+.23,w*.12,d):.13+.56*seed**3
      c.lerp(light,clamp(pearl*envelope*(.93-.27*v+.24*fine)))
    }else if(gold){
      const bars=gauss((x-9)*.056)*gauss((v+.24)*2.5)
      c.lerp(tint(0xb13e1e),bars*(.24+.76*gauss(y*3.15))*(.63+.37*seed))
      c.lerp(tint(0xffe3b0),bars*.65*gauss((abs(y)-.46)*10))
    }
    if(!master) return 0
    const contrast=red?.49:1
    c.multiplyScalar(1+envelope*contrast*(.18*(seed-.5)+.16*glint-.29*seam))
    c.lerp(tint(red?0xffddc0:0xe5ece9),.084*glint*envelope*contrast)
    return envelope*contrast*(.071*(1-curve)+.036*glint-.054*seam)
  }
  // Irregular, partly joined pale cells on the Ballan's gill cover.
  // Offset their centres and fade portions of the fine intervening network.
  function cheekCells(x,y,n,m) {
    const u=.54*x+.17*sin(1.32*y)+.21*n+.29*m
    const t=.52*y+.14*cos(x)+.21*m+.08*n
    const i=round(u),j=round(t)
    let first=8,second=9
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++) {
      const p=u-a+.68*(hash(a,b)-.5)
      const q=t-b+.68*(hash(b+48,a)-.5)
      const d=p*p+q*q
      if(d<first) {second=first;first=d}
      else second=min(second,d)
    }
    return smooth(-.023,.48,sqrt(second)-sqrt(first)+.21*m+.12*n)
  }
  // Colour, section relief and lip folds all share this coordinate system.
  // Return [x,y,half breadth,linear RGB] in hundredths of total length.
  function surface(x,y,v,w,s) {
    // Let the colour field travel around the snout and over the back.
    // A pure side projection would smear tiny markings into long bands.
    const across=s*w*sqrt(max(0,1-v*v))
    const slope=smooth(31,47,x)
    const q=x+across*.23
    const surfaceY=y-.42*abs(across)*v
    const n=2*noise(.52*q,.52*surfaceY,3)-1
    const m=2*noise(.175*q+.045*y,.192*y,7)-1
    const rough=2*noise(q*2.31,surfaceY*2.44,1)-1
    const grain=slope?mix(rough,2*noise(2.22*across,2.33*y,1)-1,slope*.81):rough
    const g=x-gillX(y),cover=gillMask(y)
    const cheek=smooth(16,25,x)
    let c,rise=0,px=x
    if(lump) {
      // A fleshy, backward leaning, irregular ridge under the skin. The
      // pointed knobs on its apex merge seamlessly into the back.
      const hump=smooth(-8,-1.6,x)*smooth(34.6,7.6,x)
      const crest=smooth(.86,.999,v)*hump
      const tooth=gauss(sin((x+.27*m+.09*across*across)*.691)*3.1)*gauss(across*.54)
      y+=crest*(4.68+.54*m+.89*tooth)
      px-=crest*1.98
      const skin=lumpSkin(x,y,v,q,n,m,grain,across)
      c=skin[0]
      rise=skin[1]
      c.lerp(tint(0x2d4849),.28*crest)
      c.lerp(tint(0xc5cf9f),.27*crest*tooth)
    } else {
      if(red) {
        c=paint(0xf79d7d,0xa64843,.36+.37*v+.11*n+.14*m)
        c.lerp(tint(0xf79685),.36*gauss(v*2))
        c.lerp(tint(0x5f4751),.44*cheek*smooth(-.31,.78,v+.14*m))
        // Small broken blue-gray flashes under the orbit, on the brow and
        // parallel to the top of the snout.
        const low=gauss((y+.95-.14*(x-34)+.28*n+.3*m)*2.26)*gauss((x-35.6)*.23)
        const high=gauss((y-6.1+.34*(x-30)+n*.31)*2.1)*gauss((x-35)*.139)
        c.lerp(tint(0x5a80a3),clamp((low+high)*(.74+.61*n+.18*grain)))
      }else if(ballan){
        c=paint(0xa14b2e,0x43382e,.44+.26*v+.22*n+.38*m)
        if(x>16) {
          // A reticulum of narrow rust-coloured branches on the cheek.
          const maze=lod>1?cheekCells(x+.127*across,surfaceY,n,m):.35
          const jaw=smooth(.36,-.72,v)
          const pool=paint(0x5a908e,0xe0e5de,.29+.49*jaw+.24*m)
          c.lerp(pool,clamp((master?maze:lod===2?.15+.49*maze:.32)*(.66+.33*jaw-.35*v+.21*n+.12*grain)*cheek*smooth(48,42,x)))
        }
      }else{
        c=paint(0xd99e62,0x635037,.35+.57*v+.18*n+.28*m)
        c.lerp(tint(0xebba81),clamp(.47*gauss(v*3.4)+.13*n))
        // White throat sweeps forward just below the eye.
        const edge=1.04-.082*(x-36)+.21*n
        c.lerp(tint(0xe3e4ce),smooth(edge+.47,edge-1.28,y)*smooth(17,33,x))
        c.lerp(tint(0xecc48a),.56*gauss((y-2.69+.155*(x-37))*1.16)*smooth(31,39,x))
        c.lerp(tint(0xa45335),.77*gauss((x-30.4-.12*y)*1.73)*gauss((y+.53)*.24))
      }
      const chin=red?0xffd2aa:ballan?0xe6e5cd:0xd7e4e9
      c.lerp(tint(chin),smooth(gold?-.13:-.43,-.94,v+.08*n)*.81)
      if(g<-.68) rise+=scales(c,x,v,s,n,m,grain)
      if(red) redSpot(c,x,v,n+m*.52)
      if(ballan) {
        const stripe=gauss((y-(.183+.119*sin(.075*x))*14+.59*n+.34*m)*1.18)
        c.lerp(tint(0xffefd1),(.42+.19*n+.12*grain)*stripe*smooth(-27,-2,x)*smooth(41,32,x))
      }
      if(gold) {
        const d=hypot((x+31.36+.22*n+.1*grain)/1.94,(y-3.52+.23*m+.18*grain)/2.13)
        c.lerp(tint(0x1c1b25),smooth(lod===3?1.17:1.67,.7,d))
      }
      const line=gauss((v-lateral(x))*46)*smooth(-32,-26,x)*smooth(19,16,x)
      c.multiplyScalar(1-.33*line)
      rise+=.044*line
      const base=red?14.98:gold?17.9:16.3
      const joint=hypot((x-base+.19*y)/1.41,(y+1.83)/2.16)
      c.lerp(tint(red?0x281629:gold?0xb44925:0x361f23),.87*smooth(1.54,.41,joint+.14*n))
    }
    c.multiplyScalar(.98+.09*n+.13*m+.15*grain)
    c.multiplyScalar(1-.64*gauss((g+.47)*2.8)*cover-.13*gauss((g+1.41)*.72)*cover)
    rise+=(.57*gauss((g-1.3)*.47)+.31*gauss((g-.07)*2.24)-.32*gauss((g+.56)*2.08))*cover
    const orbit=gauss((hypot(x-ex,y-ey)/er-1.15)*2.92)
    rise+=(lump?.75:.47)*orbit+.39*gauss((x-33)*.15)*gauss((y+2)*.19)
    c.multiplyScalar(1-.28*orbit)
    let z=max(.033,w*(lump?1-.135*v:1)+rise)*sqrt(max(0,1-v*v))
    // The mouth is indented into the continuous head. Roll the two margins
    // outward separately along a sloping seam, tapering into the corner.
    if(x>corner) {
      const t=smooth(corner,48,x),front=smooth(45.5,49.86,x)
      const drag=(1-clamp((x-corner)/(50-corner)))
      const seam=lipY-drag*(lump?4.63:red?2.7:gold?.83:1.9)-.32*sin(PI*drag)
      const h=(y-seam)/((.43+.57*t)*(lump?1.58:gold?.81:red?.9:1.06))
      const a=abs(h),fold=gauss((a-.9)*1.79)
      const wrinkle=cos(14*z+.64*h)
      const swell=t*(.51*fold-(lump?.28:.53)*gauss(a*4.32)-.18*gauss((a-1.69)*4.22)+.055*wrinkle*fold)
      px+=front*(swell-.39)
      z+=swell*(1-.7*front)*min(1,z*1.3)
      const lip=paint(lump?0x4b696a:red?0xab615c:ballan?0x876153:0xab7152,
                      lump?0x9fb7b5:gold?0xf4e0b7:0xefbcaf,.42+.1*wrinkle+.2*n+.11*grain)
      if(h<0)lip.lerp(tint(lump?0xccd2bb:0xe6dce0),.45)
      c.lerp(lip,t*smooth(1.65,.83,a))
      c.lerp(tint(lump?0x18212a:0x2e181c),smooth(corner,corner+.9,x)*smooth(pick(.86,.63,.41,.26),.059,a))
    }
    return [px,y,z,c]
  }
  function sample(x,y,s) {
    const [top,bot,w]=section(x)
    return surface(x,y,clamp((y-bot)/(top-bot))*2-1,w,s)
  }
  const stations=profiles[kind],around=pick(8,16,lump?66:ballan?58:46,lump?260:224)
  let loops=0
  function ring(x) {
    const [top,bot,w]=section(x)
    for(let j=0;j<around;j++) {
      const v=cos(tau*j/around),s=j>around/2?-1:1,y=mix(bot,top,.5+.5*v)
      const [px,py,z,c]=surface(x,y,v,w,s)
      const idx=vertex(px,py,z*s,c),next=j===around-1?idx+1-around:idx+1
      if(loops) quad(idx-around,next-around,next,idx)
    }
    loops++
  }
  ring(stations[0][0])
  for(let i=1;i<stations.length;i++) {
    const a=stations[i-1][0],b=stations[i][0]
    // Keep the small diagnostic saddles on a station in the distance meshes.
    const extra=red&&lod<2&&a>=-31&&b<=-10?2:gold&&a===-34?2:1
    const count=max(extra,Math.ceil((b-a)*pick(.083,.23,ballan?1.45:1.02,b>36?6.9:4.76)))
    for(let k=1;k<=count;k++)ring(mix(a,b,k/count))
  }
  const end=(loops-1)*around
  const tail=vertex(stations[0][0]-.08,0,0,dye(lump?0x436366:0x85462f))
  const tip=vertex(lump?49.34:49.1,lipY,0,dye(lump?0x18212a:0x2e181c))
  for(let j=0;j<around;j++) {
    const next=(j+1)%around
    tri(tail,next,j)
    tri(tip,end+j,end+next)
  }

  // Parametric cloth and closed, swept surfaces. A closed row reuses its first
  // vertex and keeps smooth normals across the seam.
  function grid(rows,cols,fn,invert=false,closed=false) {
    const step=closed?cols:cols+1
    for(let i=0;i<=rows;i++) for(let j=0;j<step;j++) {
      const [x,y,z,c]=fn(i/rows,j/cols,i,j)
      const p=vertex(x,y,z,c)
      if(i && (j<step-1||closed)) {
        const q=j===step-1?p-step+1:p+1
        quad(p-step,p,q,q-step,invert)
      }
    }
  }
  function cap(n,levels,fn,invert=false) {
    const [cx,cy,cz,cc]=fn(0,0,0,0)
    const center=vertex(cx,cy,cz,cc)
    for(let k=1;k<=levels;k++) for(let j=0;j<n;j++) {
      const [x,y,z,c]=fn(k/levels,tau*j/n,k,j)
      const idx=vertex(x,y,z,c),next=j===n-1?idx-n+1:idx+1
      if(k===1) tri(center,idx,next,invert)
      else quad(idx-n,idx,next,next-n,invert)
    }
  }
  // Lower detail levels use a double-sided membrane. The inspection mesh
  // has separate faces, a closed rim, tapered ribs and forked soft rays.
  function fin(name,count,spines,outline,orientation=1) {
    const caudal=name==='caudal',dorsal=name==='dorsal',paired=name==='pectoral'
    const steps=pick(2,3,caudal?9:7,caudal?30:21)
    const divs=pick(Math.ceil(count*.39),count,2*count,10*count)
    const first=positions.length/3
    for(const side of master?[1,-1]:[1])grid(divs,steps,(u,v,i,j)=>{
      const ray=u*count,k=round(ray),d=abs(ray-k),seed=hash(k,count)
      const spine=k<spines
      const branch=spine?0:.21*smooth(.34,.9,v)
      const rib=master?gauss((d-branch)*(spine?5.1:8.4)):lod===2?1-1.83*d:.44
      const scallop=gauss(d*5.1)*(spine?(gold&&dorsal?.89:.46):.17)*(.73+.41*seed)
      const rim=min(1,18*u,18*(1-u),9*(1-v))
      const thickness=master?side*(.015+rim*((1-v)*.26+.014+rib*(spine?.108:.071)*(1-.78*v))):0
      const [x,y,z]=outline(u,v,thickness,scallop)
      const fleck=hash(i,j)
      let c
      if(lump) {
        c=paint(0x233e48,0x7f9ba0,.24*v+.16*seed+.11*fleck+.21*rib)
        c.lerp(tint(0x394965),.63*smooth(.77,1,v))
        if(paired)c=paint(0xb8cabe,0xa87534,.21+.55*rib+.15*seed)
      }else if(paired) {
        c=paint(red?0xbc5841:gold?0x87644a:0x482b29,
                red?0xf6a679:gold?0xc7b78f:0x7a6868,.28+.56*v+.15*seed)
        c.lerp(tint(gold?0xb3461c:0x271a22),.86*gauss((v-.101)*13))
        c.lerp(tint(0xf7dfcb),.25*gauss((v-.18)*22))
      }else if(red) {
        c=paint(dorsal?0x552f39:caudal?0x894643:0x94734c,
                dorsal?0x915956:caudal?0xb66c60:0xc9ad7e,.21+.32*v+.18*seed+.17*fleck)
        c.lerp(tint(0x37588a),.85*smooth(.88,.97,v))
        c.lerp(tint(0x83bce7),.68*smooth(.962,1,v))
        if(dorsal) redSpot(c,x,1+v*.67-.082,.56*fleck)
      }else if(ballan) {
        c=paint(0x63332a,0x9f563f,.14+.44*seed+.16*fleck)
        const t=v*(caudal?5.28:dorsal?2.63:2.41)+.12*sin(17*u)+.39*(k%2)+.16*seed
        const pearl=smooth(.55,.17,d)*smooth(.52,.16,abs(t-round(t)))
        const amount=master?pearl:lod===2?.61*pearl+.15:.3
        c.lerp(tint(dorsal?0x82aec0:caudal?0x82c6dc:0xc1e4ff),amount*(.41+.37*seed+.16*fleck))
      }else{
        c=paint(0x6d4b3c,0xb8a789,.18+.18*seed+.28*v+.16*fleck)
        c.lerp(tint(0x403b38),smooth(.72,1,v)*.55)
        if(dorsal) {
          c.lerp(tint(0x0e1119),smooth(.185,.066,u)*smooth(.11,.34,v))
          c.lerp(tint(0x87c39b),.42*gauss((u-.085)*41)*gauss((v-.44)*6))
        }
      }
      const bone=gold&&dorsal&&u<.146?0x483927:red?0xf69874:ballan?0xd98b6e:gold?0xe4b87a:lump&&paired?0xe4b65d:0x95b1b3
      c.lerp(tint(bone),rib*(spine?.13:.047))
      c.multiplyScalar((.69+.18*fleck+.14*seed+.24*rib)*(.73+.27*smooth(0,.36,v)))
      return [x,y,z,c]
    },side*orientation<0)
    if(master) {
      const stride=steps+1,off=(divs+1)*stride
      const edge=(a,b)=>quad(first+a,first+a+off,first+b+off,first+b,orientation<0)
      for(let i=0;i<divs;i++) {
        edge(i*stride,(i+1)*stride)
        edge((i+1)*stride+steps,i*stride+steps)
      }
      for(let j=0;j<steps;j++) {
        edge(j+1,j)
        edge(divs*stride+j,divs*stride+j+1)
      }
    }
  }
  for(const up of [true,false]) {
    const sign=up?1:-1
    const start=lump?-8:up?(gold?19.2:ballan?22:18.4):(red?-6.3:-3.8)
    const end=lump?-25.4:red?-26.1:gold?-24.1:-24.2
    const count=up?(lump?10:ballan?29:gold?24:29):(lump||gold?10:13)
    fin(up?'dorsal':'anal',count,lump?0:up?(ballan?19:red?18:17):3,(u,v,h,ray)=>{
      const x=mix(start,end,u)
      const base=section(x)[up?0:1]
      const sweep=lump?3.6+2.45*u:3.35+4.9*u-2.05*u**11
      const root=base-sign*.84
      const arch=sin(PI*u)**.68
      const lobe=gauss((u-.824)*8)
      let tip
      if(lump)tip=abs(base)+6.49*arch+1.18*(1-u)+1.24*u
      else if(up)tip=(ballan?16.72:gold?15.75:12.71)+(gold?1.74:1.77)*arch-
        (ballan?7.34:gold?6.18:1.69)*u*u+1.46*lobe-(ballan?2.78:gold?3.84:4.74)*u**15
      else tip=(ballan?14.86:gold?12.97:11.56)+1.79*arch-(ballan?8.2:6.31)*u*u
      return [x-sweep*v+.23*sin(PI*v),mix(root,sign*(tip+ray),v),h+.24*sin(u*9+.52)*v*v]
    },-sign)
  }
  const fan=lump?9.6:ballan?11.18:red?10.2:9.6
  fin('caudal',lump?10:13,0,(u,v,h,ray)=>{
    const t=2*u-1,a=abs(t)
    const x1=-49.86+(ballan?1.76:lump?4.31:2.24)*a**3.44-ray
    const y=mix(t*(lump?3.98:ballan?5.41:4.78),sin(1.16*t)*1.09*fan,v**1.28)
    return [mix(-32.21,x1,v),y,h*1.38+.43*sin(PI*v)*cos(t*1.4)+.53*sin(t*2.84+.29)*v**2]
  })
  for(const s of [-1,1]) {
    fin('pectoral',lump?18:13,0,(u,v,h,ray)=>{
      const t=2*u-1
      const l=.38+.62*sqrt(max(0,1-t*t))
      const x0=lump?25.9-5.38*u:(red?16.24:gold?19.3:17.7)-2.07*u
      const y0=mix(lump?-15:-4.24,lump?-4.18:.42,u)
      const x=x0-v*((lump?13.84:red?11.7:11.37)*l+1.48*t+ray)+.49*sin(v*PI)*t
      const y=y0+v*((lump?2.8:2.34)*sin(t*1.27)-(lump?2.28:red?.83:1.84))+.52*sin(PI*v)
      const z=sample(x0,y0,s)[2]-.31+(lump?7.21:6.96)*v*(.58+.42*l-.12*t)+sin(PI*v)*.89
      return [x,y,s*(z+h)]
    },s)
    if(!lump)fin('pelvic',5,1,(u,v,h,ray)=>{
      const x=(red?10.46:12.4)+4.99*u
      const reach=5.34+2.88*u+2.43*sin(PI*u)+ray
      return [x-v*reach,section(x)[1]+1.24-v*(1.91+2.89*u+2.06*sin(PI*u)),
              s*(1.8+v*(3.06+u)+h)]
    },-s)
  }

  // A flattened, ribbed cup. Its raised lip and recessed lower face are
  // continuous with the ventral skin at their outer edges.
  if(lump) {
    const disc=[[0,-22,.1],[.38,-22.15,.23],[.57,-22.32,.25],[.66,-22.84,.48],
      [.72,-23.25,.72],[.81,-23.37,.9],[.87,-23.11,.7],[.94,-22.56,.5],[1,-21.28,.58],[1.05,-18.48,.45]]
    cap(pick(7,11,20,96),disc.length-1,(r,a,k)=>{
      const [radius,y0,f]=disc[k]
      const r0=radius*(1+.022*sin(12*a)+.012*sin(24*a))
      const y=y0-.224*gauss(sin(a*6)*3)*radius
      return [15.6+cos(a)*9.55*r0,y,sin(a)*8.55*r0,paint(0x394239,0xd2c189,f+.115*sin(12*a))]
    })
  }

  function eye(s) {
    const iris=lump?0xaf7952:ballan?0xcd6336:red?0xeb6749:0xfaa345
    const limbus=lump?0x263534:ballan?0x44281c:red?0x64212e:0xa43421
    const orbit=lump?0x405358:ballan?0x73513b:red?0xa05a51:0xb7653e
    const levels=[[0,.61,0],[.15,.602,0],[.33,.58,0],[.46,.545,0],[.53,.526,0],
      [.543,.521,1],[.564,.501,2],[.59,.489,2],[.65,.468,2],[.704,.436,2],
      [.766,.395,3],[.79,.38,3],[.817,.361,4],[.85,.317,4],[.88,.273,5],
      [.912,.287,6],[.966,.307,6],[1.04,.278,7],[1.134,.172,7],[1.229,.044,8],[1.32,-.135,8]]
    const samples=pick([0,4,8,16],[0,4,6,9,12,16,19],[0,2,4,5,7,9,10,12,14,16,18,20],
                       levels.map((_,i)=>i))
    const depth=sample(ex,ey,s)[2]
    const slopeX=(sample(ex+1,ey,s)[2]-sample(ex-1,ey,s)[2])*.5
    const slopeY=(sample(ex,ey+1,s)[2]-sample(ex,ey-1,s)[2])*.5
    const plane=(x,y)=>depth+(x-ex)*slopeX+(y-ey)*slopeY
    cap(pick(6,11,26,112),samples.length-1,(r,a,k,j)=>{
      const [radius,bulge,layer]=levels[samples[k]]
      const u=cos(a),v=sin(a),t=radius
      const x=ex+er*(u*t+.056*(1-t))
      const y=ey+er*(v*t*(layer<3?.924:1)+.029*(1-t))
      const n=hash(j,1+s),fine=hash(j,7*k)
      const raised=layer>=6?.059*max(0,v)**2*(1.1-.45*abs(t-1)):0
      const skin=sample(x,y,s)
      const z=mix(plane(x,y),skin[2],smooth(.66,1.12,t))+er*(bulge+raised)
      let c
      if(layer===0) {
        c=paint(0x03060b,0x133447,.29+.27*v+.17*sin(3*a)*t)
        c.multiplyScalar(.46+.47*t)
      } else if(layer===1)c=paint(0x553015,0xffcd6a,.17+.65*n)
      else if(layer===2) {
        const spokes=.6*n+.28*fine+.12*cos(38*a+12*t)
        c=paint(limbus,iris,.28+.66*spokes)
        c.multiplyScalar((1.04-.38*v)*(.61+.71*spokes))
        if(samples[k]===6)c.lerp(tint(0xffc86e),.54)
        if(n>.82&&samples[k]===8)c.lerp(tint(0x342516),.73)
      } else if(layer===3)c=paint(limbus,0x211c15,.49+.39*n)
      else if(layer===4)c=paint(0x100f11,0x375577,.19+.31*max(0,-v))
      else if(layer===5)c=paint(0x11191a,limbus,.17+.54*fine)
      else if(layer===6)c=paint(limbus,orbit,.44+.35*n)
      else {
        c=skin[3]
        if(layer===7)c.lerp(tint(orbit),.54)
        c.multiplyScalar(.9+.16*n+.13*v)
      }
      const glint=gauss((u*t-.204)/.143)*gauss((v*t-.31)/.101)
      const reflected=gauss((v*t-.42-.08*u)/.056)*gauss((u*t+.07)/.46)
      c.lerp(tint(0xc2edf7),.41*glint+.12*reflected)
      return [x,y,s*z,c]
    },s<0)
    if(lod)for(const [dx,dy,r] of [[.204,.31,.062],[.373,.218,.029]]) {
      cap(pick(4,5,8,14),master?3:1,(d,a)=>{
        const x=ex+er*(dx+.038+d*r*cos(a)),y=ey+er*(dy+.021+.83*d*r*sin(a))
        const z=plane(x,y)+er*(.58-.056*d*d)
        return [x,y,s*z,paint(0xd4eef4,0x839bad,d)]
      },s<0)
    }
  }

  for(const s of [-1,1]) {
    if(lod) {
      // Slender gill slit with a raised edge and a softer secondary fold.
      const edge=[[-1.09,-.08,.59],[-.77,.12,.43],[-.54,.29,.13],[-.32,.28,.38],
          [-.14,.19,1.13],[.05,.14,1.04],[.29,.01,.82],[.72,-.08,.96]]
      const samples=master?edge:lod===2?[edge[0],edge[2],edge[4],edge[5],edge[7]]:[edge[2],edge[4]]
      grid(pick(4,8,22,66),samples.length-1,(u,v,i,j)=>{
        const y=mix(-11.35,7.34,u)*gillHeight
        const [dx,raise,light]=samples[j],t=sin(PI*u)**.72
        const x=gillX(y)+dx*(.085+.62*t)
        const [,,z,c]=sample(x,y,s)
        c.multiplyScalar(light)
        if(light>1)c.lerp(tint(lump?0xb3bda6:0xffdbab),.21)
        return [x,y,s*(z+raise*t*.82-.09*(1-t)+pick(0,.21,.067,0)),c]
      },s>0)
      if(!lump&&lod>=2)grid(master?44:13,master?5:2,(u,v)=>{
        const y=mix(-8.46,3.19,u)*gillHeight,x=(gold?27.7:26.25)+3.67*(1-u)**3+v*.68
        const [,,z,c]=sample(x,y,s)
        return [x,y,s*(z+.086*sin(PI*u)-.088*abs(v-.5)),c.multiplyScalar(.57+.51*v)]
      },s>0)
    }
    if(master&&!lump)for(let i=0;i<32;i++) {
      const x=16-i*1.48
      const [top,bot]=section(x)
      const y=mix(bot,top,.5+.5*lateral(x))
      cap(8,3,(r,a)=>{
        const px=x+r*.103*cos(a),py=y+r*.066*sin(a)
        const [,,z,c]=sample(px,py,s)
        c.lerp(tint(0x38241c),1-r)
        return [px,py,s*(z+.057-.059*r**3),c]
      },s<0)
    }
    if(lod>=2)for(let j=0;j<2;j++) {
      const x0=(lump?41.27:39.81)+2.26*j
      const y0=(lump?5.56:ballan?2.93:gold?2.34:1.08)-.97*j
      const size=(lump?.51:.31)*(1+.2*j)
      cap(master?22:9,master?6:3,(r,a)=>{
        const x=x0+cos(a)*r*size*1.27,y=y0+sin(a)*r*size
        const [,,z,c]=sample(x,y,s)
        c.lerp(tint(0x241b1b),smooth(.82,.32,r))
        c.multiplyScalar(1+.41*sin(a)*r)
        return [x,y,s*(z+.025+size*(j?.48:.29)*gauss((r-.71)*5)-.07*r**7),c]
      },s<0)
    }
    if(master)for(let j=0;j<15;j++) {
      const a=(.76+1.17*min(j,9)/9)*PI
      const x0=j<10?ex+er*1.47*cos(a):37.6-1.91*(j-10)
      const y0=j<10?ey+er*1.43*sin(a):-5.8-.79*(j-10)
      cap(9,3,(r,a)=>{
        const x=x0+.14*cos(a)*r,y=y0+.121*sin(a)*r
        const [,,z,c]=sample(x,y,s)
        c.lerp(tint(lump?0x153031:0x3b201b),.81*(1-r*r))
        return [x,y,s*(z+.033+.035*gauss((r-.67)*4)-.061*r**6),c]
      },s<0)
    }
    eye(s)
  }

  return assemble(id,red ? .245 : sizes[kind],positions,colors,indices,master)
}

function assemble(id,length,positions,colors,indices,master=false) {
  // Gently compress the brightest scale flashes into the albedo range.
  for(let i=0;i<colors.length;i++) {
    const c=colors[i]
    if(c>.89) colors[i]=1-.11*Math.exp((.89-c)/.11)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  const scale=length/100
  geometry.scale(scale,scale,scale)
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:master ? .43 : .59,side:T.DoubleSide}))
  mesh.name=id
  const root=new T.Group()
  root.name=id
  root.userData.size=length
  root.add(mesh)
  return root
}
