import * as T from '../../vendor/three/three.module.js'

export const ids = ['grey-seal','white-beaked-dolphin','white-sided-dolphin']

// From the nose aft, in thousandths of overall length. A section describes
// the dorsal and ventral contours and half breadth at that station.
const bull = [
  [0,39,38,.4],[1,46,32,8],[3,51,24,15],[6,55,17,20],[10,59,10,24],
  [16,62,2,27],[23,64,-4,29],[34,66,-10,31],[49,68,-16,34],
  [65,71,-21,38],[81,74,-26,44],[97,77,-32,50],[116,79,-38,56],
  [138,78,-44,61],[165,74,-52,65],[200,72,-60,72],[242,79,-72,82],
  [284,88,-85,93],[338,97,-96,102],[396,103,-104,107],[453,105,-107,109],
  [512,102,-105,107],[569,94,-99,101],[625,82,-88,91],[681,63,-72,79],
  [731,44,-55,65],[770,28,-42,54],[802,16,-32,42],[829,8,-27,33],
  [849,3,-22,23],[864,-2,-18,12],[878,-8,-12,2]
]
const beaked = [
  [0,-9,-10,1],[1,-6,-14,8],[3,-3,-17,13],[7,-1,-19,17],
  [14,1,-21,20],[24,3,-24,22],[30,6,-26,24],[34,13,-28,26],
  [40,24,-30,30],[50,35,-33,35],[60,43,-36,40],[75,51,-41,47],
  [98,57,-47,54],[125,61,-54,60],[154,65,-60,65],[203,76,-73,75],
  [259,86,-84,84],[321,92,-93,89],[379,94,-94,90],[430,92,-91,87],
  [485,86,-83,81],[545,80,-75,73],[605,72,-65,63],[664,63,-53,51],
  [720,55,-40,39],[779,46,-31,28],[827,37,-24,20],[867,28,-18,14],
  [896,20,-14,13],[918,13,-10,18],[934,7,-6,16],[944,1,-2,2]
]
const sided = [
  [0,-7,-8,.7],[1,-5,-11,6],[3,-3,-14,10],[8,-1,-17,14],
  [15,1,-19,17],[20,4,-21,19],[23,8,-22,21],[29,16,-24,24],
  [39,26,-28,29],[55,36,-32,35],[74,43,-37,42],[98,49,-43,48],
  [120,54,-48,53],[151,59,-55,58],[199,68,-66,67],[251,76,-75,74],
  [314,82,-81,79],[366,84,-82,79],[430,83,-80,76],[485,79,-75,71],
  [545,73,-66,63],[605,66,-55,53],[669,57,-43,41],[722,49,-34,32],
  [781,41,-26,23],[830,33,-20,16],[872,25,-15,12],[901,16,-11,12],
  [920,10,-8,16],[935,6,-5,12],[943,1,-1,1]
]

const {PI,cos,sin,abs,exp,floor,min,max} = Math
const point = (x,y,z)=>new T.Vector3(x,y,z)
const color = hex=>new T.Color(hex)
const mix = (a,b,t)=>a+(b-a)*t
const clamp = x=>min(1,max(0,x))
const smooth = (a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const soft = x=>exp(-x*x)
function rand(x,y){
  const f=sin(x*78.857+y*44.319)*41652.156
  return f-floor(f)
}
function noise(x,y){
  const i=floor(x),j=floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j)
  return mix(mix(rand(i,j),rand(i+1,j),a),mix(rand(i,j+1),rand(i+1,j+1),a),b)*2-1
}

// Slope-limited interpolation preserves the sharp turn behind the beak
// and the recurved trailing edges of the fins.
function sample(path,u){
  let i=0
  while(i<path.length-2 && path[i+1][0]<u)i++
  const a=path[i],b=path[i+1],h=b[0]-a[0],t=clamp((u-a[0])/h)
  return a.map((x,k)=>{
    const y=b[k],s=(y-x)/h
    const tangent=(p,q)=>{
      if(!p||!q)return s
      const d=(q[k]-p[k])/(q[0]-p[0])
      return s*d>0 ? 2*s*d/(s+d) : 0
    }
    return mix(x,y,t*t*(3-2*t))+h*t*(1-t)*((1-t)*tangent(path[i-1],a)-t*tangent(b,path[i+2]))
  })
}

export function build(id,detail='high'){
  if(!ids.includes(id))throw new RangeError(id)
  const seal=id===ids[0],pale=id===ids[1],master=detail==='master',low=detail==='low'
  const lod=(a,b,c,d)=>low?a:detail==='medium'?b:master?d:c
  const size=seal?2.51:pale?2.73:2.46, profile=seal?bull:pale?beaked:sided
  const positions=[],colors=[],faces=[]
  function vertex(p,c){
    positions.push(p.x,p.y,p.z)
    colors.push(c.r,c.g,c.b)
    return positions.length/3-1
  }
  function connect(a,b,flip=false){
    if(!a)return
    if(flip)[a,b]=[b,a]
    for(let j=0;j<a.length;j++){
      const k=(j+1)%a.length
      faces.push(a[j],b[j],b[k],a[j],b[k],a[k])
    }
  }
  function close(row,reverse){
    for(let i=2;i<row.length;i++){
      if(reverse)faces.push(row[0],row[i],row[i-1])
      else faces.push(row[0],row[i-1],row[i])
    }
  }
  // A chord across each pair of corresponding upper and lower points
  // follows the interdigital notches instead of spanning the whole fan.
  function closeWeb(row){
    const n=row.length
    for(let k=0;k<n/2;k++){
      if(k>0)faces.push(row[k],row[n-k],row[n-k-1])
      if(k<n/2-1)faces.push(row[k],row[n-k-1],row[k+1])
    }
  }
  const ink=color(0x10161b), jet=color(0x090e11), slate=color(0x30393e)
  const back=color(pale ? 0x242933:0x1d202a), grey=color(pale?0x7a8188:0x89888e)
  const silver=color(0xbfc8ca), cream=color(0xe6e3da), ochre=color(0xcdb491)
  const fur=color(0x626361),mottle=color(0x363c40),milk=color(0xbabbb0)
  const muzzle=color(0xb9b7a8),ebony=color(0x232528)
  const eyeX=seal?92:pale?121:131,eyeY=seal?56:pale?-2:-1
  const earX=128,earY=49
  const wrist=seal?312:pale?242:227
  const lip=u=>seal?12.3-10.4*smooth(3,56,u)-1.2*smooth(50,74,u):
    (pale?-9.7:-8)-(pale?3.2:1.6)*smooth(3,50,u)+5.1*smooth(51,eyeX-12,u)
  // In the Atlantic species the ochre field first appears on the
  // upper edge of the white flash. It fans out behind it on the stock.
  const whiteCenter=u=>14.8-.041*(u-450)-1.8*soft((u-500)/38)
  const goldCenter=u=>21-.033*(u-520)+8.9*soft((u-771)/65)
  const whiteWidth=u=>9.1*smooth(367,495,u)*(1-.62*smooth(560,616,u))
  const goldWidth=u=>(3+9.3*smooth(484,622,u))*(1-smooth(752,817,u)**2)
  const faceEdge=u=>lip(u)+2*smooth(15,eyeX,u)
  const capeEdge=u=>9+17*soft((u-254)/161)-16*soft((u-28)/74)
  const bellyEdge=u=>mix(faceEdge(u),-20-33*soft((u-470)/131)+9*soft((u-313)/57)
    +11*soft((u-651)/48),smooth(134,231,u))

  // The angle runs from the back to the abdomen. The same continuous
  // skin function positions the eyelids, muzzle follicles and mouth.
  function skin(row,angle){
    const [u,top,base,w]=row
    const a=abs(angle),s=sin(angle),c=cos(angle)
    let y=mix(base,top,(1+c)/2),z=w*s
    const socket=soft((u-eyeX)/(seal?16:10))*soft((y-eyeY)/(seal?12:7))
    const joint=soft((u-wrist)/(seal?55:38))*soft((y+(seal?21:38))/(seal?33:17))
    let relief=joint*(seal?5:3)-socket*(seal?3.9:1.5)
    if(seal){
      const folds=soft((u-185)/85)*sin(.31*u+4*c+sin(.088*u))
      relief+=.69*folds+4.9*soft((u-25)/19)*soft((y-24)/14)
      relief+=2.7*soft((u-eyeX)/27)*soft((y-eyeY-10)/5.8)
      relief-=2.4*soft((u-57)/22)*soft((y-32)/8)
      relief+=2.6*soft((u-109)/21)*soft((y-35)/12)
      relief-=1.3*soft((u-earX)/7)*soft((y-earY)/5)
      relief+=1.25*soft((u-32)/23)*soft((y-lip(u)+4.4)/3)
      relief+=1.1*soft((u-eyeX)/17)*soft((y-eyeY+11)/3)
      y+=.59*folds*c
      if(master)relief+=.19*noise(.26*u,32*s+17*c)+.13*noise(.063*u,12*s+8*c)
    }else{
      const stock=soft((u-792)/99)
      y+=stock*(3.8*soft(a/.235)-2.2*soft((PI-a)/.29))
      relief-=stock*(2*soft((a-.63)/.35)+1.5*soft((a-2.48)/.34))
      const rostrum=u-(pale?37:27)
      relief+=1.85*soft((u-42)/32)*soft((y+3)/5.6)
      relief-=1.28*soft((rostrum-8)/16)*soft((y-5-.07*rostrum)/3.2)
      relief+=1.2*soft((u-74)/43)*soft((y-lip(u)+5.7)/3.2)
      relief+=1.25*soft((u-eyeX)/20)*soft((y-eyeY-6.1)/3.4)
      relief-=1.34*soft((u-wrist+26)/35)*soft((y+32-.28*(wrist-u))/5)
      y+=soft((u-501)/98)*soft(a/.36)*2.5
      y+=1.62*soft((u-158)/18)*soft(a/.29)
    }
    if(master)relief-=1.14*soft((y-lip(u))/1.38)*smooth(seal?75:eyeX-5,seal?54:eyeX-22,u)
    z+=s*relief*smooth(0,12,u)
    return point(500-u,y,z)
  }
  function flank(u,y,side,lift=0){
    const row=sample(profile,u)
    const a=Math.acos(clamp((y-row[2])/(row[1]-row[2]))*2-1)
    const p=skin(row,a*side)
    p.z+=lift*side
    return p
  }

  // Blend surface normals across the narrow fillet where a flipper or
  // fin emerges from the trunk. Color is sampled from this section too.
  const fillets=[]
  function insertion(p,c,span,dorsal=false){
    if(low)return vertex(p,c)
    const u=500-p.x,section=sample(profile,u),[_,top,bottom,width]=section
    const side=p.z<0?-1:1
    const angle=dorsal?Math.asin(clamp(abs(p.z)/width)):
      Math.acos(2*clamp((p.y-bottom)/(top-bottom))-1)
    const q=skin(section,angle*side)
    const depth=dorsal?p.y-q.y:side*(p.z-q.z)
    const strength=smooth(span,-.2,depth)
    if(strength<.002)return vertex(p,c)
    const a=skin(sample(profile,u+.5),side*angle).sub(skin(sample(profile,u-.5),side*angle))
    const b=skin(section,side*angle+.006).sub(skin(section,side*angle-.006))
    const dir=a.cross(b).normalize()
    c.lerp(hide(u,q.y,angle,side),strength*.93)
    const index=vertex(p,c)
    fillets.push([index,dir,strength])
    return index
  }

  function coat(u,y,a,side){
    const t=a/PI,h=side*sin(a),v=cos(a)
    // Distorted mottling follows the shorter hair on the head and
    // larger, irregular, silvery patches of the bull's shoulders.
    const x=u/20+1.45*h,y0=v*5.6+1.67*h
    const cloud=noise(.42*x,y0*.55), fleck=noise(.29*u+h,32*v+8*h)
    const flankMix=smooth(.36,.87,abs(h))
    const large=noise(x+.38*noise(.11*u,13*v),y0+.43*noise(4*h,x))
    const small=noise(x*1.9,11*v+h)
    const crown=noise(x+.37*noise(11*h,2*x),5*h+v*3+.32*noise(3*h,x))
    const patches=mix(crown+.51*noise(x*1.91,h*10),large+.51*small,flankMix)
      +.24*fleck+.28*cloud
    // Dense, broken throat spots resolve into much sparser blotches
    // over the back. Carry the coarse pattern down into the high LOD.
    const bib=soft((u-160)/140)*smooth(.26,.61,t)
    const throat=noise(.072*u+.47*small,12*v+2*h+.48*fleck)
    const broken=mix(patches,throat+.32*small+.3*fleck,bib)
    const light=smooth(.29-.56*bib,.57-.6*bib,broken)*smooth(10,119,u)
      *(.34+.66*smooth(.12,.57,t))
    const grain=noise(.145*u+2.5*v,88*v+41*h)
    const pepper=rand(u,side*a)-.5
    const chin=soft((u-59)/47)*soft((y-18)/18)
    const mask=soft((u-eyeX)/19)*soft((y-eyeY)/13)
    const c=mottle.clone().lerp(fur,.12+.72*smooth(.14,.62,t))
      .lerp(milk,.23*smooth(.42,.87,t))
      .lerp(milk,(master?.93:.7)*light)
      .lerp(ebony,.78*smooth(-.21,-.65,broken))
      .lerp(muzzle,.81*chin*(.94+.31*throat))
      .lerp(ebony,.76*mask)
    c.lerp(milk,.25*soft((u-78)/25)*soft((y-48)/13)*smooth(-.2,.71,small+.45*fleck))
    // Short darker fur frames the leathery nose. Use radial coordinates
    // here so the pigment and pores run across the snout without a seam.
    if(u<26){
      const z=sample(profile,u)[3]*h
      const r=((y-38)/16)**2+(z/(18.5+.23*(y-38)))**2
      const d=smooth(1.74,.63,r)*smooth(21,7,u)
      const pore=noise(y*1.2,z*1.2)
      c.lerp(ebony,.88*smooth(2.33,.94,r)*smooth(26,8,u))
      c.lerp(mottle,d).multiplyScalar(1+.26*d*pore)
    }
    const lipShade=soft((y-lip(u))/2.12)*smooth(67,38,u)
    const muzzleGrain=noise(u*.56,1.1*y)
    return c.multiplyScalar(.99+.11*cloud+.18*fleck+.19*grain+.29*pepper
      -.38*lipShade+.12*muzzleGrain*chin)
  }

  function hide(u,y,a,side){
    if(seal)return coat(u,y,a,side)
    const t=a/PI,s=side*sin(a),v=cos(a), fine=noise(u/11,17*v+3*s)
    const drift=noise(u/33,5*v+s), ripple=drift*1.02+.38*fine
    const q=y+ripple
    const face=faceEdge(u)
    const edge=master?2.4:detail==='high'?3.4:4.7
    const c=back.clone()
    if(pale){
      // The light shoulder stream drops into a narrow point beneath
      // the fin, leaving a dark wedge between it and the rear saddle.
      const center=26+8*soft((u-265)/96)-43*smooth(277,550,u)
      const span=4+12.7*soft((u-298)/128)
      const stripe=soft((q-center)/span)*smooth(83,202,u)*smooth(568,437,u)
      const sidewash=smooth(center+24,center-9,q)*smooth(22,115,u)*smooth(834,681,u)
      const bib=-24-30*soft((u-357)/247)+7*soft((u-583)/78)
      c.lerp(grey,.49*sidewash).lerp(silver,.83*stripe)
      const rear=soft((q+3-.31*(u-575))/11)*soft((u-640)/87)
      const saddle=smooth(554,643,u+53*t+drift*4)*smooth(823,682,u+103*t)
        *smooth(.53,.24,t+.008*drift)
      c.lerp(silver,clamp(.93*saddle+.77*rear))
      const keel=soft((q+24+.071*(u-462))/10)*soft((u-452)/143)
      c.lerp(back,.8*keel).lerp(cream,smooth(bib+5,bib-4,q)*smooth(820,716,u))
      const cheek=smooth(face+2,face-4,q)*smooth(219,66,u)
      const rostrum=smooth(49,22,u+.47*q+2.3*fine)*smooth(13,2,q)
      c.lerp(cream,clamp(rostrum+.62*cheek))
      c.lerp(slate,.42*soft((u-17)/16)*soft((q-lip(u)-1.3)/2.1))
    }else{
      const band=whiteCenter(u),blaze=whiteWidth(u)
      const goldY=goldCenter(u),width=goldWidth(u)
      const cape=capeEdge(u),belly=bellyEdge(u)
      const white=smooth(370,451,u)*smooth(632,607,u)*smooth(blaze+edge,blaze-1,abs(q-band))
      const gold=smooth(455,535,u)*smooth(818,795,u)
        *smooth(width+edge,width-.9,abs(q-goldY))
      const upper=mix(cape,band+blaze,smooth(357,474,u))
      const lower=mix(upper,goldY-width,smooth(518,639,u))
      const shadow=soft((q-lower+6)/5)*smooth(507,607,u)*smooth(829,784,u)
      c.lerp(grey,smooth(lower+edge,lower-edge,q)*smooth(33,98,u))
        .lerp(cream,smooth(belly+edge,belly-edge,q)*smooth(756,671,u))
        .lerp(back,.48*shadow).lerp(ochre,.93*gold).lerp(cream,white)
    }
    const line=soft((y-eyeY+.24*(u-eyeX)+.001*(u-eyeX)**2)/5.1)
    const eye=soft((u-eyeX)/24)*soft((y-eyeY)/7.6)
    const pad=soft((u-wrist)/39)*soft((y+39)/15)
    const bridle=soft((y-face-.8)/3)*smooth(pale?40:9,82,u)*smooth(eyeX+2,eyeX-12,u)
    c.lerp(ink,clamp(.72*eye+.8*bridle+.72*line*smooth(eyeX-7,eyeX+3,u)*smooth(259,207,u)+.78*pad))
    if(master){
      const x=u-(side>0?353:563),w=y-16+x*.41-.002*x*x
      c.lerp(silver,.28*soft(x/26)*(soft(w/.97)+soft((w-3.3)/.92)+soft((w+3.4)/1.09)))
    }
    c.lerp(back,smooth(785,889,u)*.93)
    return c.multiplyScalar(1+.049*drift+.039*fine+.04*(rand(u,side*a)-.5))
  }

  let ring
  const n=lod(8,16,seal?72:52,184)
  // At intermediate mesh density reserve pairs of vertices on either
  // side of each pigment boundary. Where stripes meet, minimum angular
  // separation keeps the sections consistently ordered.
  function flankAngles(row){
    const [u,top,bottom]=row,half=n/2
    const whiteTop=whiteCenter(u)+whiteWidth(u)
    const whiteBase=whiteCenter(u)-whiteWidth(u)
    const goldTop=goldCenter(u)+goldWidth(u)
    const goldBase=goldCenter(u)-goldWidth(u)
    const topY=mix(mix(capeEdge(u),whiteTop,smooth(357,419,u)),goldTop,smooth(451,488,u))
    const lowY=mix(mix(topY-15,whiteBase,smooth(320,409,u)),goldBase,smooth(587,644,u))
    const midY=mix((topY+lowY)/2,whiteTop,smooth(460,519,u)*smooth(647,593,u))
    const stops=[[0,0]]
    for(const [index,h] of [[8,topY],[10,midY],[12,lowY],[17,bellyEdge(u)]]){
      for(let k=0;k<2;k++){
        const j=index+k,y=h+(index===8?4.45:3.1)*(1-2*k)
        const angle=Math.acos(2*clamp((y-bottom)/(top-bottom))-1)
        stops.push([j,min(PI-(half-j)*.035,max(stops[stops.length-1][1]+.033,angle))])
      }
    }
    stops.push([half,PI])
    const a=[],weight=smooth(31,95,u)*smooth(829,778,u)
    for(let m=1;m<stops.length;m++){
      const [l,start]=stops[m-1],[r,end]=stops[m]
      for(let k=l;k<=r;k++)a[k]=mix(k*PI/half,mix(start,end,(k-l)/(r-l)),weight)
    }
    return a
  }
  function bodyRow(row){
    const next=[],u=row[0]
    const angles=!seal&&!pale&&detail==='high'?flankAngles(row):null
    for(let i=0;i<n;i++){
      const side=i>n/2?-1:1
      let a=2*PI*min(i,n-i)/n
      let station=row
      if(seal&&detail==='high'&&u>29&&u<820){
        // Broken pelage edges should not repeat on a rectangular grid.
        const d=.19*(u<164?3:6)
        station=sample(profile,u+d*(2*rand(i,u)-1))
        if(i&&i!==n/2)a+=.018*(2*rand(u,i)-1)
      }
      if(angles)a=angles[min(i,n-i)]
      else if(!seal&&!master){
        // Keep the crown and belly fixed while a few rows of vertices
        // follow both edges of the white field and amber stripe.
        if(pale)a+=.18*sin(2*a)
        else if(u>329&&u<861){
          const t=smooth(546,625,u)
          const center=mix(whiteCenter(u),goldCenter(u),t)
          const w=max(2.1,mix(whiteWidth(u),goldWidth(u),t))
          const angle=y=>Math.acos(2*clamp((y-row[2])/(row[1]-row[2]))-1)
          const k=min(i,n-i),central=floor(n/4),delta=k-central
          const pad=lod(1,1,2,2),extra=low?18:5
          const upper=angle(center+w+extra),lower=angle(center-w-extra)
          let target
          if(delta<=-pad)target=upper*k/(central-pad)
          else if(delta>=pad)target=mix(lower,PI,(delta-pad)/(n/2-central-pad))
          else target=angle(center-w*.83*delta)
          a=mix(a,target,smooth(329,434,u)*smooth(861,775,u))
        }
      }
      const p=skin(station,side*a)
      next.push(vertex(p,hide(station[0],p.y,a,side)))
    }
    if(!ring)close(next,false)
    connect(ring,next)
    ring=next
  }
  bodyRow(profile[0])
  for(let i=1;i<profile.length;i++){
    const row=profile[i],u=row[0],start=profile[i-1][0]
    if(low && ((i%2===1 && i<profile.length-1)||(pale&&i===4)))continue
    const step=lod(90,90,u<160?5:seal?8:15,u<132?.93:seal?2.12:2.72)
    const count=Math.ceil((u-start)/step)
    for(let j=1;j<=count;j++)bodyRow(j===count?row:sample(profile,mix(start,u,j/count)))
  }
  close(ring,true)

  // Wet guard hairs lie against the cheek and the nape. Small tapered
  // strips follow the skin tangentially, from a buried root to a tip.
  if(master&&seal){
    for(let j=0;j<12200;j++){
      const u=11+335*rand(j,16)**1.64
      const angle=(j%2?-1:1)*(.06+2.99*rand(j,21))
      const root=skin(sample(profile,u),angle)
      if((u<50&&root.y>5&&root.y<41)||(abs(u-eyeX)<16&&abs(root.y-eyeY)<12))continue
      const tipU=u+1.37+2.6*rand(j,11)
      const tipAngle=angle+.031*sin(angle)+.017*(rand(j,10)-.5)
      const side=angle>0?1:-1
      const tangent=point(0,-sin(angle),cos(angle))
      const direction=skin(sample(profile,tipU),angle).sub(root).cross(tangent).normalize()
      const tip=skin(sample(profile,tipU),tipAngle).addScaledVector(direction,.14)
      const mid=skin(sample(profile,(u+tipU)/2),(angle+tipAngle)/2).addScaledVector(direction,.11)
      tangent.multiplyScalar(.12+.1*rand(j,8))
      root.addScaledVector(direction,-.045)
      const c=coat(u,root.y,abs(angle),side).multiplyScalar(.76+.53*rand(j,19))
      const i=vertex(root,c)
      vertex(mid.clone().sub(tangent),c)
      vertex(tip,c)
      vertex(mid.clone().add(tangent),c)
      faces.push(i,i+1,i+2,i,i+2,i+3)
      for(let k=0;k<4;k++)fillets.push([i+k,direction,.97])
    }
  }

  // Tubes with a transported local frame keep the tapered whiskers,
  // curved nails and lip groove round even through tight bends.
  function strand(path,radius,tint,sides){
    let prior,axis
    for(let i=0;i<path.length;i++){
      const d=path[min(path.length-1,i+1)].clone().sub(path[max(0,i-1)]).normalize()
      if(!axis)axis=abs(d.y)<.9?point(0,1,0):point(1,0,0)
      const other=axis.clone().cross(d).normalize()
      axis=d.clone().cross(other).normalize()
      const t=i/(path.length-1),r=radius(t),row=[]
      for(let k=0;k<sides;k++){
        const a=k*2*PI/sides
        const p=path[i].clone().addScaledVector(axis,r*cos(a)).addScaledVector(other,r*sin(a))
        row.push(vertex(p,tint(t,k/sides)))
      }
      if(!prior)close(row,false)
      connect(prior,row)
      prior=row
    }
    close(prior,true)
  }

  // Each hydrofoil has a rounded leading edge, camber and a sharper,
  // flexible trailing edge. Sections run from the base towards the tip.
  let shared
  function foil(path,side,kind){
    const tail=kind==='tail',dorsal=kind==='dorsal'
    const count=lod(4,6,10,46),stops=lod(3,6,14,dorsal?59:47)
    let prior
    for(let i=0;i<=stops;i++){
      const r=i/stops,t=1-(1-r)**1.32
      const [_,front,aft,y,z,fat]=sample(path,t)
      const p=sample(path,max(0,t-.004)),q=sample(path,min(1,t+.004))
      const dy=tail&&i===0?0:q[3]-p[3],dz=side*(q[4]-p[4])
      const length=Math.hypot(dy,dz)
      const row=[]
      for(let k=0;k<count;k++){
        if(tail&&i===0&&shared){
          row.push(shared[(count-k)%count])
          continue
        }
        const a=k*2*PI/count,h=(1-cos(a))/2
        const edge=soft((h-.997)/.028),drift=noise(t*8,h*10)
        let u=mix(front,aft,h)
        let thick=fat*sin(a)*(1+.36*cos(a))
        if(master){
          const nick=dorsal?soft((t-.63)/.014)+.48*soft((t-.70)/.022):.52*soft((t-.39)/.021)
          u-=edge*(nick*2.55+.49*drift)*sin(t*PI)
          thick+=.086*drift*sin(t*PI)
        }
        const camber=tail?2.2*sin(PI*h)*sin(PI*t)-3.6*side*t*t:
          dorsal?0:-3.9*sin(PI*t)*sin(PI*h)
        const height=y-thick*dz/length+camber
        const position=point(500-u,height,side*z+thick*dy/length)
        const lower=!dorsal?smooth(.05,-.72,(height-y)/fat):0
        const c=back.clone().lerp(grey,.018+.045*h+.1*lower)
        if(master)c.lerp(grey,.06*edge+.03*soft((h-.05)/.05)).multiplyScalar(1+.061*drift)
        if(tail&&t<.33&&u<938){
          const index=vertex(position,c.lerp(back,.72*smooth(.3,.04,t)))
          const section=sample(profile,u)
          const excess=abs(position.z)-section[3]
          const blend=smooth(17,-5,excess)*smooth(937,919,u)*smooth(883,900,u)
          const dir=point(-.25,height>=1?.94:-.94,side*.27).normalize()
          if(blend>0)fillets.push([index,dir,blend*.78])
          row.push(index)
        }else row.push(tail||t>.52?vertex(position,c):insertion(position,c,dorsal?15:12,dorsal))
      }
      if(!prior){
        if(tail)shared=row
        else close(row,false)
      }
      connect(prior,row)
      prior=row
    }
    close(prior,true)
  }
  if(!seal){
    // The exposed trailing edge returns sharply under the blunt tip on
    // the white-beaked animal. The white-sided fin stands more upright.
    foil(pale?[
      [0,367,625,59,0,22],[.12,390,598,75,0,18],[.20,403,568,88,0,15.4],
      [.35,434,540,105,0,12.2],[.50,459,531,125,0,9],[.65,482,537,144,0,6.8],
      [.78,504,550,156,0,4.9],[.91,520,565,162,0,2.9],
      [.97,535,559,165,0,1.8],[1,547,549,166,0,.3]
    ]:[
      [0,323,565,55,0,19],[.12,350,540,72,0,15.4],[.20,366,519,83,0,13.7],
      [.35,387,494,106,0,10.9],[.50,403,487,128,0,8.6],[.65,422,490,148,0,6.1],
      [.78,444,499,161,0,4.4],[.91,460,503,166,0,2.7],
      [.97,471,495,170,0,1.45],[1,482,484,171,0,.3]
    ],1,'dorsal')
    for(const side of [-1,1]){
      foil([
        [0,888,943,1,0,9],[.055,889,953,1,7,10.5],[.15,891,959,1.2,18,11],
        [.31,898,959,2,38,10],[.53,914,962,4,66,8.8],[.71,933,971,4.6,88,7.2],
        [.86,956,986,3,107,5],[.96,980,997,.1,118,2.7],[1,998,1000,-2.6,121,.45]
      ].map(([t,x,z,y,w,h])=>[t,x,z,y,w*(pale?1.06:1),h]),side,'tail')
      const shift=wrist-242,reach=side<0?1:0
      foil([
        [0,194,305,-34,45,16],[.16,207,278,-41,66,13.6],[.27,215,271,-49,77,12],
        [.4,225,278,-59,89,10.9],[.57,244,299,-73,103,9.1],
        [.72,266,322,-84,113,7.2],[.84,290,338,-91,119,5.4],
        [.94,319,349,-96,124,3.2],[1,348,351,-100,126,.66]
      ].map(([t,x,z,y,w,h])=>[
        t,x+shift-45*reach*t-8*sin(PI*t),z+shift-45*reach*t,
        y-(pale?9:15)*t-26*t*reach,w+(pale?20:8)*t-9*t*reach,h
      ]),side,'pec')
    }
  }

  function foot(side,hind){
    // Sections in the plane of the five spreading digits. The longer
    // first and fifth digits form the two lobes of the seal's hind foot.
    const path=hind?[
      [0,789,-9,19,15,18],[.17,824,-10,22,18,16],[.31,850,-12,27,22,13],
      [.56,907,-13,40,31,9],[.78,952,-14,49,39,7.3],[.91,977,-13,53,40,5],
      [.97,987,-12,54,39,3.4],[1,991,-12,54,37,.65]
    ]:[
      [0,285,-20,57,27,21],[.19,323,-33,95,28,17],[.34,342,-46,110,24,14.5],
      [.58,375,-62,129,30,10],[.8,411,-72,143,34,7.3],[.94,432,-75,151,32,4.8],
      [1,441,-76,154,28,.58]
    ]
    const width=hind?point(.14,.13,side).normalize():point(.52,-.22,side).normalize()
    const axis=hind?point(-1,-.02,.14*side).normalize():point(-1,-.33,.5*side).normalize()
    const normal=width.clone().cross(axis).normalize()
    function footPoint(row,q,r){
      const [t,u,y,z,w,h]=row
      const f=(q+.84)/.42
      const ribs=.5+.5*cos(2*PI*f)
      const notch=hind?(32*(1-q*q)-10*ribs):(15*(1-q)+10*q*q-6*ribs)
      const p=point(500-u,y,side*z).addScaledVector(width,q*w)
      p.addScaledVector(axis,-notch*smooth(.4,1,t))
      p.addScaledVector(normal,r*(h+1.8*(ribs-.5)*sin(PI*t)))
      return p
    }
    const n=lod(4,10,18,72),m=lod(3,6,10,52)
    let prior
    for(let i=0;i<=m;i++){
      const t=i/m,row=sample(path,t),loop=[]
      for(let j=0;j<n;j++){
        const angle=2*PI*j/n,q=cos(angle),r=sin(angle)
        const p=footPoint(row,q,r)
        const spotted=noise(.12*p.z,.08*p.x)
        const ridge=.5+.5*cos(2*PI*(q+.84)/.42)
        const c=mottle.clone().lerp(milk,.026+.053*ridge+.056*spotted+.12*(1-t))
        c.multiplyScalar(.92+.12*rand(i,j)+.17*ridge*smooth(.21,.74,t))
        loop.push(t<.4?insertion(p,c,hind?15:19):vertex(p,c))
      }
      if(!prior)close(loop,false)
      connect(prior,loop)
      prior=loop
    }
    closeWeb(prior)
    if(!master&&detail!=='high')return
    for(let i=0;i<5;i++){
      const q=.42*i-.84
      const root=footPoint(sample(path,.954),q,0)
      const curve=[],steps=master?13:2
      for(let k=0;k<=steps;k++){
        const t=k/steps
        curve.push(root.clone().addScaledVector(axis,(hind?18:19)*t)
          .addScaledVector(width,2*q*t).addScaledVector(normal,side*(t*t*8-6*t)))
      }
      strand(curve,t=>2.04*(1-t**1.5)+.18,t=>ebony.clone().lerp(milk,.08+.23*t),master?10:3)
    }
  }
  if(seal)for(const side of [-1,1]){foot(side,false);foot(side,true)}

  // Concentric surface patches for the cornea, meatus, nostril and
  // blowhole. Their outside margin rolls back into the skin.
  function disk(steps,sectors,sign,shade,blend=false){
    const center=vertex(...shade(0,0,0,0))
    let prior
    for(let i=1;i<=steps;i++){
      const row=[],t=i/steps
      for(let j=0;j<sectors;j++){
        const a=j*2*PI/sectors
        const [p,c]=shade(t*cos(a),t*sin(a),t,a)
        row.push(blend&&t>.78?insertion(p,c,2.7):vertex(p,c))
      }
      if(prior)connect(prior,row,sign===-1)
      else for(let j=0;j<sectors;j++){
        const k=(j+1)%sectors
        faces.push(center,row[sign<0?k:j],row[sign<0?j:k])
      }
      prior=row
    }
  }
  const amber=color(seal?0x302c22:0x47382a),gloss=color(0x718995)
  const pupil=color(0x060b0e),catchlight=color(0xe1f2ef)
  function eye(side){
    const width=seal?14.1:9.3,height=seal?11.45:6.6
    disk(lod(1,3,10,38),lod(5,8,24,70),side,(x,y,r,a)=>{
      const u=eyeX-x*width
      const v=eyeY+y*height*(1-(seal?.23:.45)*x*x-.13*x)+.56*x-.63*x*x
      const lens=1-smooth(.655,.708,r)
      const roll=soft((r-.795)/.119)
      const lift=lod(1.4,1.4,.56,.06)+(seal?6.85:3.4)*max(0,1-r*r*1.55)
         +(seal?1.64:1.18)*roll*(1+.37*y-.13*x)-smooth(.86,1,r)*1.12
      const pos=flank(u,v,side,lift)
      if(low)return [pos,jet]
      let c=pupil.clone()
      const ray=.45+.16*sin(34*a+cos(a*13))+.2*rand(floor(95*a),2)
      c.lerp(amber,ray*soft((r-.56)/.075))
      c.lerp(gloss,.12*soft((y-.31+.47*x*x)/.14)*soft(x/.5))
      c.lerp(catchlight,.65*soft((x-.19)/.053)*soft((y-.34)/.042))
      c.lerp(gloss,.65*soft((x-.08)/.033)*soft((y-.38)/.034))
      const rim=jet.clone().lerp(seal?fur:slate,.34*roll+.12*max(0,-y))
      if(seal)rim.lerp(milk,.17*smooth(.69,.86,r)*(.69+.31*noise(x*9,y*8)))
      c.lerp(rim,1-lens)
      c.lerp(silver,.33*soft((r-.655)/.023)*smooth(0,-.48,y))
      return [pos,c]
    },true)
  }

  // Locate the forward face of the seal's sloping nasal bridge.
  function noseSurface(y,z){
    let a=0,b=65
    for(let i=0;i<13;i++){
      const u=(a+b)/2,row=sample(profile,u)
      if(row[1]<y||row[2]>y||flank(u,y,1).z<abs(z))a=u
      else b=u
    }
    return point(500-b,y,z)
  }
  if(seal){
    for(const side of [-1,1]){
      disk(lod(1,2,5,21),lod(4,8,12,42),side,(x,y,r)=>{
        const v=37.2+11.6*x
        const z=side*(8.4+.91*x+1.7*x*x+4.5*y*(1-.42*x*x))
        const p=noseSurface(v,z)
        p.x+=lod(2,1.33,.78,.26)+1.5*soft((r-.74)/.17)-smooth(.88,1,r)*1.85
        const c=jet.clone().lerp(mottle,smooth(.41,.67,r))
          .multiplyScalar(1+.44*soft((r-.78)/.12)+.1*noise(18*x,11*y))
        return [p,c]
      })
      if(master||detail==='high'){
        disk(master?13:4,master?31:10,side,(x,y,r)=>{
          const p=flank(earX+2.5*y,earY+3.3*x-y,side,(master?.1:.57)+1.24*soft((r-.71)/.21)-smooth(.87,1,r))
          return [p,jet.clone().lerp(milk,.76*smooth(.31,.79,r))]
        })
      }
    }
  }else if(!low){
    disk(lod(0,2,5,24),lod(0,8,16,60),-1,(x,y,r)=>{
      const z=13.4*y
      const u=156-4.3*x+3.9*y*y,row=sample(profile,u)
      const p=skin(row,Math.asin(z/row[3]))
      p.y+=lod(0,1.15,.63,.1)+.57*soft((r-.78)/.2)-1.9*smooth(.87,1,r)
      const c=jet.clone().lerp(slate,smooth(.44,.66,r)).lerp(back,smooth(.73,.97,r))
      return [p,c]
    })
  }
  if(!low){
    const path=[],steps=lod(0,8,22,116),start=seal?8.6:0,end=seal?73:eyeX-10
    for(let k=-steps;k<=steps;k++){
      const t=abs(k)/steps,u=mix(start,end,t*t)
      const y=lip(u)
      const p=flank(u,y,k<0?-1:1,lod(0,.63,.39,.46))
      if(!k)p.z=0
      path.push(p)
    }
    strand(path,t=>(seal?1.25:.81)*smooth(0,.082,min(t,1-t))+.12,()=>seal?ebony:ink,lod(0,3,4,8))
    if(seal){
      const line=[]
      for(let i=0;i<=10;i++){
        const p=noseSurface(12.2+i*1.58,0)
        p.x+=.2
        line.push(p)
      }
      strand(line,t=>.56+.24*sin(t*PI),()=>ebony,master?7:3)
    }
  }
  for(const side of [-1,1]){
    eye(side)
    if(!seal||low||detail==='medium')continue
    const count=master?37:16,steps=master?21:6
    for(let i=0;i<count;i++){
      const row=i%(master?5:4),col=floor(i/(master?5:4))*(master?1:2)
      const u=10.2+col*4.2+row*1.39+rand(i,side)*1.7
      const y=16.4+row*3.86-.069*(u-14)+rand(side,i)*1.6
      const p=flank(u,y,side,-.55)
      const length=(.71+rand(i,side+7)*.47)*(40+col*3.1)
      const bend=col*6.3+5+rand(i,side+5)*9
      const path=[]
      for(let j=0;j<=steps;j++){
        const t=j/steps
        const wiggle=.1*sin(51*t+i)*t
        path.push(p.clone().add(point((3-col*3)*t-bend*(.48*t+.52*t*t),
          (row-3)*3.52*t+wiggle-18*t*t-4*t,side*(length*.57*t+6*sin(PI*t)))))
      }
      const tint=rand(i,side+4)>.42?color(0xddd7c4):color(0x806f5b)
      strand(path,t=>.054+(master?.33:.53)*(1-t)**.8,t=>tint.clone().lerp(ebony,smooth(.55,.1,t)),master?6:3)
      if(master){
        disk(4,9,side,(x,v,r)=>{
          const a=flank(u-x*1.24,y+v*1.01,side,.42*(1-r*r)-.05)
          return [a,ebony.clone().lerp(milk,.72*r)]
        })
      }
    }
    for(let i=0;i<5;i+=master?1:2){
      const p=flank(79+i*3.5,68+1.1*sin(i),side,-.3)
      const path=Array.from({length:master?10:5},(_,k)=>{
        const t=k/(master?9:4)
        return p.clone().add(point(-(1.3*i+9+rand(i,side)*11)*t*t,(16+i)*t-3.2*t*t,side*(8+3*rand(i+2,side))*t))
      })
      strand(path,t=>.29-.24*t,()=>milk,master?5:3)
    }
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(faces)
  geometry.computeBoundingBox()
  const bounds=geometry.boundingBox,scale=size/(bounds.max.x-bounds.min.x)
  geometry.translate(-(bounds.max.x+bounds.min.x)/2,0,0)
  geometry.scale(scale,scale,scale)
  geometry.computeVertexNormals()
  const normals=geometry.attributes.normal,tmp=point(0,0,0)
  for(const [index,target,weight] of fillets){
    tmp.fromBufferAttribute(normals,index).lerp(target,weight).normalize()
    normals.setXYZ(index,tmp.x,tmp.y,tmp.z)
  }
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:seal?.59:.43})
  const animal=new T.Group()
  animal.name=id
  animal.userData.size=size
  animal.add(new T.Mesh(geometry,material))
  return animal
}
