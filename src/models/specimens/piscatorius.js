import * as T from '../../../vendor/three/three.module.js'

// Lophius piscatorius, see research/field/breiflabb.md. Body coordinates
// are thousandths of specimen length, centred at the swimming pivot.
const {min,max,sin,cos,abs,exp,sqrt,floor,hypot,PI}=Math
const tau=PI*2, mix=(a,b,t)=>a+(b-a)*t, clamp=t=>max(0,min(t,1)), bell=t=>exp(-t*t)
const smooth=t=>t*t*(3-2*t), ramp=(a,b,t)=>smooth(clamp((t-a)/(b-a)))
const random=(i,j)=>{
  let v=Math.imul(i,1971536491)^Math.imul(j,1597334677)
  v=Math.imul(v^(v>>>16),0x7feb352d)
  v=Math.imul(v^(v>>>15),0x846ca68b)
  return (v^(v>>>16))/2147483648
}
function noise(x,y){
  const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j)
  return mix(mix(random(i,j),random(i+1,j),u),mix(random(i,j+1),random(i+1,j+1),u),v)
}
const tint=hex=>new T.Color(hex), blend=(a,b,t)=>a.clone().lerp(b,clamp(t))
function cubic(a,b,c,d,s,t,u){
  const p=(c-a)*s, q=(d-b)*t
  return mix(b,c,smooth(u))+u*(1-u)*mix(p,-q,u)
}
function curve(path,t){
  const last=path.length-1,i=min(last-1,floor(t*last)),u=t*last-i
  const a=path[max(0,i-1)],b=path[i],c=path[i+1],d=path[min(last,i+2)]
  return b.map((v,k)=>cubic(a[k],v,c[k],d[k],i?.5:1,i+1===last?1:.5,u))
}

const umber=tint(0x594231),mud=tint(0x806748),khaki=tint(0x9c885f),olive=tint(0x5a5b41)
const ash=tint(0x7b7665),ochre=tint(0xa18156),shell=tint(0xd7cdb1),cream=tint(0xe7e1ca)
const charcoal=tint(0x2d271f),ink=tint(0x120e0c),clay=tint(0x835044),gum=tint(0xa57460)
const palate=tint(0x522829),throat=tint(0x1a0b10),yellow=tint(0xab9051),white=tint(0xf0f5ef)

// Dark, broken rims around pale islands are most conspicuous on the
// pectorals. Warp the coordinates first so no pattern repeats on a grid.
function skin(x,z,y,fine=true){
  const a=.033*x-.031*y,b=.035*z-.031*y*Math.sign(z)*ramp(0,48,abs(z))
  const drift=noise(.42*a+18,.42*b),grain=noise(7*a,7*b)
  const u=a+.42*noise(a*.7,b*.77)+.081*grain
  const v=b+.43*noise(a*.62+1,b*.72+11)-.063*grain
  const large=noise(u,v),web=noise(2.4*u+9,2.4*v-8)
  const flakes=fine?noise(x*.61+z*.14,z*.57+y*.41):noise(a*11,b*13)
  const m=.46*large+.34*web+.26*grain+.22*flakes+.23*drift
  const c=blend(mud,khaki,.41+.56*noise(a+.7,b+11)+.25*web)
  c.lerp(olive,clamp(.17+.39*drift)).lerp(ash,.18+.14*large)
  c.lerp(umber,clamp(-m*1.4))
  c.lerp(shell,ramp(.14,.54,m)*.8)
  const edge=bell((m+.171)*12)
  c.lerp(charcoal,clamp(.57*edge+.75*ramp(.3,.67,-web-.42*grain)*ramp(-.3,.31,-m)))
  c.lerp(ink,.86*ramp(.47,.91,-grain-.45*flakes))
  c.lerp(cream,.55*ramp(.58,1,flakes+.32*grain))
  return c.multiplyScalar(.89+.14*grain+.21*flakes+.13*web)
}

// Station, half width, crown, keel, and height at the lateral fringe.
const hull=[
  [-386,3.1,25,1,13],[-368,13,31,-5,13],[-342,21,34,-10,12],[-305,25,37,-15,10],
  [-244,33,44,-22,8],[-147,48,54,-32,5],[-62,65,62,-42,0],
  [-17,80,65,-47,-3],[23,103,68,-50,-6],[69,131,70,-54,-8],
  [109,154,72,-56,-9],[158,179,74,-57,-11],[196,195,75,-56,-12],
  [236,209,75,-56,-12],[277,216,71,-55,-13],[316,215,66,-53,-13],
  [350,209,61,-52,-14],[390,201,53,-51,-14],[421,192,42,-50,-14],[438,185,31,-50,-14]
]
function section(s){
  const end=hull.length-1
  let i=0,j=end
  while(j-i>1){
    const k=(i+j)>>1
    if(hull[k][0]<s)i=k
    else j=k
  }
  const a=hull[max(0,i-1)],b=hull[i],c=hull[j],d=hull[min(end,j+1)]
  const h=c[0]-b[0],u=clamp((s-b[0])/h),p=h/(c[0]-a[0]),q=h/(d[0]-b[0])
  const f=i=>cubic(a[i],b[i],c[i],d[i],p,q,u)
  return {s,w:f(1),top:f(2),base:f(3),edge:f(4)}
}
const eyeX=282,eyeZ=72
function relief(x,z){
  const b=abs(z),dx=x-eyeX,dz=b-eyeZ
  const eye=hypot(dx/39,dz/33)
  const crease=bell((x-354+.0007*b*b)/9)*bell((b-75)/57)
  let d=29*bell(eye)+8*bell((eye-.68)*3)*ramp(18,-17,dz)
  d+=9*bell((b-72+.12*dx)/22)*bell((dx+34)/56)-3.8*bell((eye-1.25)*5)
  d+=7*bell((b-33)/12)*bell((x-378)/31)-2.6*crease
  d+=8.6*bell((b-139-.14*(x-208))/28)*bell((x-212)/90)
  d+=5.2*bell((b-101)/21)*bell((x-129)/80)
  d-=4*bell((b-60+.49*(x-127))/17)*bell((x-121)/81)
  d+=4.1*bell((b-26)/16)*bell((x-156)/114)
  d+=3.2*noise(x*.024,z*.027)+1.78*noise(x*.072,z*.064)+.67*noise(x*.197,z*.202)
  return d
}
function surface(h,v,top=true){
  const {s,edge,w}=h,bend=ramp(141,438,s),f=max(0,1-v*v)
  const a=abs(v),z=v*w
  // Bow the station lines progressively toward the jaw hinges.
  const x=s-111*max(0,(s-120)/318)**2*v*v
  const side=ramp(-101,95,s)*(1-ramp(407,438,s))
  const hem=side*a**6*(1.16*sin(x*.15)+.92*noise(x*.14,z*.08)+.47*sin(x*.23))
  const power=.49+.19*bend
  let y=edge+hem
  if(top)y+=(h.top-edge)*f**power+f**.31*ramp(-298,25,s)*ramp(438,408,s)*relief(x,z)
  else y+=(h.base-edge)*f**.49+side*f*(.24*cos(67*v+1.5*sin(x*.058))+.27*sin(.147*x+2*cos(v*23)))
  return [x,y,z]
}
const deck=(s,v)=>surface(section(s),v)

export function buildAnglerfish(detail='high'){
  const master=detail==='master',high=master||detail==='high',low=detail==='low'
  const lod=(a,b,c,d)=>master?d:high?c:low?a:b
  const group=new T.Group(),size=.93
  group.name='anglerfish'
  group.userData.size=size
  group.userData.clearance=.06*size
  const unit=group.userData.size/1000
  const points=[],colours=[],tri=[],uv=[]
  // UV.x stores the viewer's strike weight for this untextured mesh.
  // Classify by anatomy so upper and lower teeth remain on their own
  // arches even when the rows overlap. Fade into the jaw commissures.
  const gain=z=>ramp(185,132,abs(z))
  function point(x,y,z,c,influence){
    points.push(x*unit,y*unit,z*unit)
    uv.push(influence??(y>0?gain(z):0),0)
    colours.push(clamp(c.r),clamp(c.g),clamp(c.b))
    return points.length/3-1
  }
  function face(a,b,c,flip){
    if(flip)tri.push(a,c,b)
    else tri.push(a,b,c)
  }
  function band(n,m,sample,flip=false,wrap=false){
    const stride=wrap?m:m+1,first=points.length/3
    for(let i=0;i<=n;i++){
      for(let j=0;j<stride;j++){
        sample(i/n,j/m,i,j)
        if(i&&j<m){
          const a=first+(i-1)*stride+j,b=first+(i-1)*stride+(j+1)%stride
          face(a,b,a+stride,flip)
          face(a+stride,b,b+stride,flip)
        }
      }
    }
    return first
  }
  function cap(ring,m,center,flip){
    for(let i=0;i<m;i++)face(center,ring+i,ring+(i+1)%m,flip)
  }
  function tube(n,m,fn,paint,weight){
    let across,base,tip
    const first=band(n,m,(t,u,i,j)=>{
      if(!j){
        const [x,y,z,r]=fn(t),a=fn(max(0,t-.001)),b=fn(min(1,t+.001))
        const tangent=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
        if(!across)across=abs(tangent.z)<.86?new T.Vector3(0,0,1):new T.Vector3(1,0,0)
        across.addScaledVector(tangent,-across.dot(tangent)).normalize()
        const e=new T.Vector3().crossVectors(tangent,across)
        tip={x,y,z,r,e}
        if(!i)base=tip
      }
      const {x,y,z,r,e}=tip,d=r*cos(tau*u),f=r*sin(tau*u)
      point(x+d*across.x+f*e.x,y+d*across.y+f*e.y,z+d*across.z+f*e.z,paint(t,u),weight?.(t))
    },false,true)
    cap(first,m,point(base.x,base.y,base.z,paint(0,0),weight?.(0)),true)
    cap(first+n*m,m,point(tip.x,tip.y,tip.z,paint(1,0),weight?.(1)),false)
  }


  function bulb(center,radii,paint,n=8,m=9,influence){
    const [x,y,z]=center,[a,b,c]=radii
    const crown=point(x,y+b,z,paint(0,0),influence)
    const start=band(n-2,m,(_,u,i,j)=>{
      const t=(i+1)/n,r=sin(PI*t)
      point(x+a*r*cos(tau*u),y+b*cos(PI*t),z+c*r*sin(tau*u),paint(t,u,i,j),influence)
    },false,true)
    cap(start,m,crown,true)
    cap(start+(n-2)*m,m,point(x,y-b,z,paint(1,0),influence),false)
  }

  const steps=lod(16,36,86,286),topCount=lod(21,42,108,432),bottomCount=lod(21,21,36,108)
  const breadth=t=>.58*(2*t-1)+.42*sin((t-.5)*PI)
  const boundaries=[]
  const along=t=>section(-386+824*t*(1.52-.52*t))
  for(const upper of [true,false]){
    let h
    const count=upper?topCount:bottomCount
    const start=band(count,steps,(t,u,i,j)=>{
      if(!j)h=along(t)
      const v=breadth(u)
      let [x,y,z]=surface(h,v,upper)
      // Match the coarser ventral edge exactly along the lateral outline.
      if(upper&&(j===0||j===steps)&&i<count){
        const k=floor(i*bottomCount/count),f=i*bottomCount/count-k
        const a=surface(along(k/bottomCount),v),b=surface(along((k+1)/bottomCount),v)
        x=mix(a[0],b[0],f)
        y=mix(a[1],b[1],f)
        z=mix(a[2],b[2],f)
      }
      const salt=random(i,j+8),a=abs(v),edge=ramp(.72,.998,a)
      let c=skin(x,z,y,master)
      if(upper){
        c.lerp(umber,.16*edge)
        c.multiplyScalar(1+salt*(master?.25:.17))
      }else{
        const belly=blend(cream,ash,.26+.18*noise(x*.041,z*.031)+.07*salt)
        c.lerp(belly,1-ramp(.61,1,a)).multiplyScalar(.82+.024*sin(x*.18+.014*z))
      }
      const grain=upper?(master?.33:.26)*salt*ramp(1,.898,a)*ramp(1,.987,t):0
      point(x,y+grain,z,c,upper?gain(z):0)
    },!upper)
    boundaries.push({start,end:start+count*(steps+1)})
  }
  // Close the peduncle at the centre of the tail fin.
  const base=point(-386,13,0,umber)
  for(let j=0;j<steps;j++){
    const a=boundaries[0].start+j,b=boundaries[1].start+j
    face(base,a+1,a)
    face(base,b,b+1)
  }

  // Section through the mouth starting above the maxilla and returning
  // under the mandible. Keep a deep open chamber between the two rows
  // of teeth, including a dark throat and lighter folded oral floor.
  const contour=[[438,31],[442,27],[443,22],[441,18],[437,16],[431,18],[423,22],
    [410,24],[383,25],[343,23],[308,17],[279,8],[266,-3],[278,-14],[306,-22],
    [347,-27],[390,-29],[419,-25],[443,-21],[456,-17],[466,-13],[472,-10],
    [480,-8],[488,-10],[497,-18],[500,-27],[496,-36],[488,-43],[472,-47],[451,-49],[438,-50]]
  const last=contour.length-1
  function mouth(v,l){
    const f=max(0,1-v*v),bend=sin(PI*l/last)
    const [s,b]=curve(contour,l/last)
    const depth=1-(1-f)*.87
    // Fold the lateral walls inward behind the commissures.
    const z=v*(185-69*bend**4*f**.42)
    const wrinkles=sin(69*v+2.6*sin(v*22)+l*.13)+.41*noise(v*34,l*.72)
    const y=mix(-14,b,f**.72)+f*(2.38*sin(12*v+1.6)*bell((l-4)/4)+
      .72*wrinkles*bell((l-23)/3)+1.5*sin(l*1.31+v*4)*bend)*ramp(0,1,l)*ramp(last,last-1,l)
    const x=327+(s-327)*f+.37*bend*wrinkles*depth*f*ramp(25,23,l)
    return [x,y,z]
  }
  const tone=[khaki,ochre,mud,umber,clay,gum,gum,clay,palate,palate,throat,throat,throat,throat,
    throat,palate,palate,clay,clay,gum,clay,gum,shell,khaki,ochre,mud,khaki,ash,ash,shell,shell]
  const rows=lod(12,18,36,102)
  let prev=Array.from({length:steps+1},(_,j)=>boundaries[0].end+j)
  for(let i=1;i<rows;i++){
    const l=i*last/rows,k=floor(l),row=[prev[0]]
    for(let j=1;j<steps;j++){
      const v=breadth(j/steps),[x,y,z]=mouth(v,l),salt=random(i+21,j+4)
      const palateFold=(sin(v*83+1.35*sin(v*57)+l*.23)+.41*sin(v*129-l*.3))*sin(PI*l/last)
      const c=blend(tone[k],tone[k+1],l-k)
      const mask=max(ramp(5.5,1.9,l),ramp(21,24,l))
      if(mask)c.lerp(skin(x,z,y),mask*.83*ramp(30,27,l))
      c.multiplyScalar(.78+.23*salt+.12*palateFold+.13*noise(v*22,l*1.73))
      const tongue=bell(v*3.3)*bell((l-17.7)*.62)
      c.lerp(gum,.48*tongue)
      const groove=(1-v*v)*(1-mask)*palateFold
      row.push(point(x+.47*groove,y+groove*(l<11?1:-1)+tongue*8.6,z,c,gain(185*v)*ramp(17,8,l)))
    }
    row.push(prev[steps])
    for(let j=0;j<steps;j++){
      if(j)face(prev[j],prev[j+1],row[j])
      if(j<steps-1)face(row[j],prev[j+1],row[j+1])
    }
    prev=row
  }
  for(let j=0;j<steps;j++){
    const b=boundaries[1].end+j
    if(j)face(prev[j],prev[j+1],b)
    if(j<steps-1)face(b,prev[j+1],b+1)
  }

  // Fleshy lips are continuous with the outer surfaces. The gum has
  // staggered rows of conical, recurved teeth with broader root collars.
  for(const upper of [false,true]){
    const sign=upper?-1:1
    if(!low)tube(lod(1,31,73,257),lod(1,5,8,17),t=>{
      const v=1.97*(t-.5),[x,y,z]=mouth(v,upper?2.92:22)
      return [x,y,z,(upper?3.4:4.81)*(.91+.16*noise(v*33,sign))*sqrt(1-v*v)]
    },(t,u)=>{
      const [x,y,z]=mouth(1.97*(t-.5),upper?2.92:22)
      return skin(x,z,y).lerp(upper?gum:shell,.21+.19*sin(PI*u)).multiplyScalar(.89+.18*sin(265*t+u))
    },t=>upper?gain(185*1.97*(t-.5)):0)
    const files=master?3:high?2:1
    for(let row=0;row<files;row++){
      const count=lod(8,15,row?17:29,[41,29,17][row])
      for(let i=0;i<count;i++){
        const hash=17*row+sign*79,seed=random(i,hash)
        const v=((i+.5+.21*seed)/count-.5)*(1.86-.21*row)
        const [x,y,z]=mouth(v,upper?4.35+row*.79:20.31-row*.56)
        const jaw=upper?gain(185*v):0
        const tall=.86+.33*seed+.21*random(i,hash+8)
        const height=(upper?16.5:14.9)*tall*(1-.67*v*v)*(1-.19*row)*(1+.13*sin(i*3.07))
        const width=(upper?2.61:2.25)*(1-.35*v*v)*(1-.15*row)*(1+.17*seed)
        const bend=.44+.23*random(i,hash+7)
        tube(lod(2,3,5,10),lod(3,4,5,9),u=>[
          x+height*(.02*u-bend*u**2.4),
          y+sign*(height*(1.06*u-.11*u**3)-1.4),
          z+height*(.13*seed*u-.27*v*u*u),
          width*(.025+(1-u)**.83)*(1+.068*sin(PI*u*3))
        ],(u,r)=>blend(gum,cream,ramp(.0,.56,u)).multiplyScalar(.65+.15*cos(tau*r)+.13*u+.11*seed),()=>jaw)
        if(master)bulb([x,y,z],[width*1.47,2.3,width*1.46],(u,r)=>blend(clay,gum,.63+.27*sin(tau*r)),5,8,jaw)
      }
    }
    if(high){
      // Broad pleats in the exposed branchial tissue. Their roots and
      // lateral edges follow the palate as it opens.
      for(let k=0;k<4;k++){
        band(master?52:12,master?13:4,(t,u,i,j)=>{
          const l=8.61+8.57*t,q=2*u-1,flex=sin(PI*t)**.72
          const v=sign*(.346+k*.139+.064*q+.093*flex-.042*t+.014*sin(t*12+k))
          const [x,y,z]=mouth(v,l)
          const ridge=bell((q-.09)*1.93),pitch=.84*sin(i*2.83+q)
          const d=(4.48+pitch)*ridge*flex-.75
          const c=blend(tone[floor(l)],tone[floor(l)+1],l-floor(l)).multiplyScalar(.78)
          c.lerp(clay,clamp((.61+.09*random(i+sign,j))*ridge*flex))
          c.lerp(palate,.25*bell((q+.67)*5)).multiplyScalar(.92+.11*t+.13*pitch)
          point(x+d,y+d*cos(PI*t),z-sign*d*.43,c,gain(185*v)*ramp(17,8,l))
        },sign<0)
      }
    }
  }


  function roof(x,z){
    let s=x,h
    for(let i=0;i<6;i++){
      h=section(s)
      s=x+111*max(0,(s-120)/318)**2*(z/h.w)**2
    }
    h=section(s)
    return surface(h,max(-.999,min(.999,z/h.w)))[1]
  }
  const iris=tint(0x537b76),black=tint(0x070d12),sea=tint(0x184144),blue=tint(0x183248)
  for(const side of [-1,1]){
    // Rotate the orbital plane toward the side and slightly forward. The
    // cornea projects out of a pigmented turret with a recessed limbus.
    const n=lod(9,17,46,137),pupil=.489
    const rads=low?[.43,.54,.92,1.43]:[.24,.465,.482,.508,.545,.64,.73,.88,.96,1.044,1.18,1.36,1.62]
    if(high)for(let i=1;i<=lod(0,0,8,50);i++)rads.push(1.63*i/(lod(0,0,8,50)+1))
    rads.sort((a,b)=>a-b)
    const centre=point(eyeX+7.6,105.1,side*(eyeZ+18.2),sea)
    const start=band(rads.length-1,n,(_,u,i,j)=>{
      const a=tau*u,r=rads[i],salt=random(j,side*101+i)
      const crease=noise(cos(a)*4+8,sin(a)*4+side)
      const q=r*(1+.099*crease*ramp(.68,1.28,r))
      const A=q*cos(a),B=q*sin(a)
      const d=15.2*ramp(1.23,0,r)+1.25*bell((r-1.12)*12)
      const x=eyeX+18.4*A-4.9*B+.5*d
      const b=eyeZ+7.75-10.8*A-8.3*B+.69*d
      const z=side*b,base=roof(x,z)
      let y=96.9+16.1*B+.54*d
      const fold=5.1*bell((r-1.17)*7.8)*(1+.23*crease)+1.4*bell((r-1.43)*19)
      const rim=base+.28+fold+.4*salt-.91*ramp(1.41,1.61,r)
      y=mix(y,rim,ramp(.91,1.61,r))
      y=max(y,base+1.3*ramp(1.57,.79,r)-.27)
      const ray=.57*random(j,side)+.45*sin(14*a+3.2*r+.96*crease)+.36*sin(33*a+1.41*r+.89*crease)
      const glint=bell((A-.15)*4.4)*bell((B-.16)*13)
      let c=blend(black,sea,.39+.48*bell((B+.1)*6)).lerp(blue,.24+.22*B)
      c.lerp(iris,.67*glint+.17*bell((B+.29)*22))
      c.lerp(white,.68*bell((A-.16)*19)*bell((B-.215)*21))
      const copper=blend(khaki,shell,.36+.27*sin(a*9+.25)+.21*ray)
      copper.lerp(ash,clamp(.24+.28*B)).lerp(black,clamp(.33+.72*ray+.32*salt))
      copper.lerp(cream,.7*bell((r-.529)*52)).lerp(iris,.21*bell((r-.61)*9))
      copper.multiplyScalar(.85+.31*salt-.18*ray)
      copper.lerp(charcoal,.33*bell((r-.688+.063*crease)*18))
      copper.lerp(shell,.39*ramp(.65,1,salt+.46*ray))
      c.lerp(copper,ramp(pupil-.014,pupil+.025,r+.008*ray+.012*crease))
      c.lerp(blue,.86*bell((r-.88+.043*crease)*8)).lerp(black,.85*bell((r-.951+.018*crease)*23))
      const hide=skin(x,z,base)
      hide.lerp(ochre,.28*bell((r-1.19)*6)).multiplyScalar(.93+.19*salt+.14*crease)
      c.lerp(hide,ramp(.91,1.15,r+.05*ray+.05*crease))
      point(x,y,z,c)
    },side>0,true)
    cap(start,n,centre,side<0)

    // Raised supraorbital ridge with unequal low spurs. The crests
    // continue behind the head and over the pectoral girdle.
    function horn(x,z,length,dx,dz,radius){
      const y=roof(x,z),n=lod(5,7,11,27)
      // Place the base of each spur on the local slope of the skull.
      const start=band(lod(3,5,9,17),n,(t,u,i,j)=>{
        const r=radius*(.048+1.29*(1-t)**1.84)
        const X=x+dx*t*(.48+.52*t)+r*cos(tau*u)
        const Z=z+dz*t*t+r*sin(tau*u)
        const Y=mix(roof(X,Z)-(high?1.41:4),y+.12*random(i,j),ramp(0,.94,t))+length*.71*t
        const c=skin(X,Z,Y).lerp(ochre,.23*t).lerp(shell,.63*ramp(.58,1,t))
        point(X,Y,Z,c.multiplyScalar(.9+.112*cos(5*tau*u+2*t)+.16*noise(t*14,u*7)))
      },true,true)
      cap(start+lod(3,5,9,17)*n,n,point(x+dx,y+length*.728,z+dz,shell),true)
    }
    const horns=[[266,52,17,-9,4,10],[242,88,13,-9,2,13],[186,133,27,-12,9,18],
      [178,153,17,-7,6,11],[146,147,16,-12,9,9],[303,41,10,-3,2,8]]
    for(let k=0;k<lod(3,4,6,6);k++){
      const [x,z,h,dx,dz,r]=horns[k]
      horn(x,z*side,h,dx,dz*side,r)
    }
    const nx=391,nz=side*36,ny=roof(nx,nz)
    tube(lod(3,5,9,18),lod(5,7,13,33),t=>[nx+4*t,ny-5+11*t,nz+side*t*2,5.3-1.1*sin(t*PI)+3.2*(1-t)**3],
      (t,u)=>skin(nx+5*cos(u*tau),nz+4*sin(u*tau),ny).lerp(ochre,.52*t))
    bulb([nx+4,ny+6,nz+side*2],[4.8,1.43,4.1],(t,u)=>blend(ink,mud,ramp(.17,.42,t)),lod(3,4,5,8),lod(4,6,9,19))
    if(high){
      horn(400,side*22,11,3,-2*side,6.3)
      horn(351,side*122,10,2,2*side,5.5)
      const groove=[]
      for(let i=0;i<8;i++){
        const a=i*PI/7
        const x=eyeX+35*cos(a),z=side*(eyeZ-28*sin(a))
        groove.push([x,roof(x,z)-3.26,z,.61+4.01*sin(a)])
      }
      tube(lod(2,4,13,52),lod(3,4,7,13),t=>curve(groove,t),(t,u)=>{
        const [x,y,z]=curve(groove,t)
        return skin(x,z,y).lerp(ochre,.26*abs(sin(tau*u)))
      })
    }
  }

  // Fin webs. Interleaved ribs and valleys close to each ray are more
  // pronounced near the edge, where the tissue thins and scallops.
  function fin(kind,side,rays,path){
    const hand=kind==='pectoral',prop=kind==='pelvic',tail=kind==='caudal'
    const n=lod(6,rays,rays*3,rays*(hand?10:8)),m=lod(2,5,hand?13:8,hand?74:42)
    function membrane(u,t){
      const phase=u*rays,rib=cos(phase*tau),notch=.5*(1-rib)
      const off=high?(.033*notch+.024*noise(phase-4,side+22)):0
      const p=path(u,t-(tail?max(0,off-.03)*min(1,abs(2*u-1)*6):off)*t**5)
      const v=rib*(.43+.58*t)
      if(hand||prop)p[1]+=v
      else p[2]+=v
      return p
    }
    const light=tint(0xc0b58e)
    band(n,m,(u,t,i,j)=>{
      const [x,y,z]=membrane(u,t),phase=u*rays,ray=cos(phase*tau)
      let c=skin(x,hand||prop?z:y,y,master)
      const salt=random(i+side*21,j+7)
      if(hand){
        // Broken dark reticulation on the distal hand, with a narrower
        // light seam at each intersection of the rays and free edge.
        const stripe=sin(42*t+2.1*sin(u*5)+noise(x*.077,z*.081)+.4*salt)
        const net=bell(stripe*3.16)+.85*bell((ray-.85)*3.4)
        const fade=ramp(.32,.84,t)
        c.lerp(ash,.27*fade).lerp(charcoal,clamp(.72*net*fade))
        c.lerp(shell,.29*bell((t-.49+.064*sin(11*u))*14))
        c.multiplyScalar(.96+.11*ray+.17*salt)
      }else if(prop)c.lerp(shell,.57)
      else{
        c.lerp(olive,.2).lerp(umber,.17)
        c.multiplyScalar(.79+.23*ray+.24*salt+.13*cos(11*t+4*u))
      }
      c.lerp(light,.32*ramp(.94,1,t))
      point(x,y,z,c)
    },side<0)
    if(master)for(let k=0;k<=rays;k++){
      const u=k/rays
      tube(hand?25:18,6,t=>[...membrane(u,t),mix(hand?1.76:1.36,.22,t)],(t,r)=>{
        const [x,y,z]=membrane(u,t)
        return skin(x,hand?z:y,y).lerp(olive,.29+.16*cos(tau*r))
      })
    }
  }

  for(const side of [-1,1]){
    const elbow=[[71,-7,78,24],[49,-8,107,28],[24,-8,135,22],[3,-6,156,14],[-17,-6,178,3]]
    tube(lod(4,8,15,44),lod(6,9,15,39),t=>{
      const [x,y,z,w]=curve(elbow,t)
      return [x,y,side*z,w]
    },(t,u)=>{
      const [x,y,z,w]=curve(elbow,t)
      return skin(x+w*cos(u*tau),side*z,y+w*sin(u*tau)).multiplyScalar(1+.13*sin(u*39+t*3.1)+.09*cos(t*116))
    })
    const hand=[[-75,-32,137],[-131,-28,173],[-142,-15,225],[-125,-10,259],[-86,-10,284],
      [-39,-14,293],[7,-18,291],[47,-24,275],[79,-29,242],[90,-39,202],[66,-44,167]]
    fin('pectoral',side,21,(u,t)=>{
      const [X,Y,Z]=curve(hand,u),arch=sin(PI*t)
      const x=mix(14+64*u,X,t)-15*arch
      const z=mix(72+36*u,Z,t)+9*arch
      const y=mix(-6-7*u,Y,t)+10*arch+5.3*t*sin(8*u+side*1.9+4.3*t)
      return [x,y,side*z]
    })
    fin('pelvic',side,5,(u,t)=>{
      const x=mix(209-6*u,99+41*u,t)
      const y=mix(-34,-57,t)-1.2*sin(PI*u)
      return [x,y,side*mix(61+9*u,81+56*u,t)]
    })
    // Slit at the inner pectoral base, partly hidden under the wing.
    if(!low)band(lod(2,8,22,58),lod(2,4,6,16),(t,u)=>{
      const s=mix(14,116,t),w=2*u-1,h=section(s)
      const v=.86+.052*sin(t*PI)+.082*w
      const [x,y,z]=surface(h,v*side)
      const c=skin(x,z,y).lerp(ink,.96*bell(w*3.8)*sin(PI*t))
      point(x,y+.89+4.1*bell((w+.38)*4.4)*sin(PI*t)-1.37*w*w,z,c)
    },side<0)
  }
  fin('caudal',1,16,(u,t)=>{
    const v=2*u-1
    const x=mix(-352+5*v*v,-499.98+31*v*v,min(1,t))
    const y=13+mix(15,62,t)*v+1.4*sin(7*u)*t
    return [x,y,4.3*t*sin(3.4*t+5*u)-2*t]
  })
  for(const sign of [-1,1]){
    fin('median',sign,sign>0?11:9,(u,t)=>{
      const x=mix(-323,sign>0?-66:-144,u)
      const h=section(x),fall=sin(PI*(.031+.938*u))**.54
      const rise=sign>0?47+19*u:21.7
      return [x-(28+21*u)*t,(sign>0?h.top:h.base)+sign*(rise*fall*t-3.6*(1-t)),
        t*(3.72*sin(7*u+2*t)+3.4*sign)]
    })
  }


  // Each lobe is a tapered stalk bearing pairs of flattened teardrop
  // leaflets. Age, spacing, twist and branching vary within the fringe.
  function frond(origin,dir,width,seed,dye,branches){
    const [x,y,z]=origin,[a,b,c]=dir
    const len=hypot(a,b,c),horizontal=hypot(a,c)||1
    const ux=-c/horizontal,uz=a/horizontal
    const sway=.24*random(seed,331)
    function stem(t){
      const wave=sway*len*(sin(PI*t)+.6*sin(5*t)*t)
      return [x+t*a+ux*wave,max(-58.21,y+t*b+1.2*sin(PI*t+seed)*t),z+t*c+uz*wave]
    }
    if(branches&&master)tube(10,6,t=>[...stem(t),width*(.29-.23*t)],(t,u)=>blend(dye,shell,.14+.14*sin(u*tau)))
    function leaflet(base,reach,spread,scale,j){
      const tilt=random(j+seed,27)
      band(lod(2,3,4,8),lod(1,1,2,4),(t,u)=>{
        const q=2*u-1,w=width*scale*(.055+.87*sin(PI*t**1.51)**.58)
        const [X,Y,Z]=stem(base+t*reach)
        const offset=spread*t+q*w
        const fold=scale*width*(.32*q*q+.28*sin(PI*t)+.41*tilt*q)
        const lower=max(-59.1,Y+fold+tilt*spread*.21*t)
        const colour=blend(dye,cream,.19*t+.08*abs(q))
        colour.multiplyScalar(.91+.21*sin(t*7+seed)+.13*q+.1*tilt)
        point(min(499.98,X+ux*offset),lower,Z+uz*offset,colour)
      })
    }
    leaflet(branches&&master?.62:0,branches&&master?.38:1,0,1,0)
    for(let j=0;j<branches;j++){
      const t=.16+.55*(j+.14*random(seed+j,23))/branches
      const spread=(j%2?-1:1)*len*(.19+.093*random(j,seed))
      leaflet(t,.24+.063*random(seed,j),spread,.54+.17*random(j+37,seed),j+1)
    }
  }
  const chinCount=lod(13,24,38,51)
  for(let i=0;i<chinCount;i++){
    const v=breadth((i+.56+.24*random(i,77))/chinCount)
    const [x,y,z]=mouth(v,26.44+.75*random(i,516))
    const l=15+7*random(i,44),w=3.31+1.56*random(i,71)
    const c=blend(khaki,shell,clamp(.33+.36*random(i,68)))
    frond([x-1.8,y+3,z],[min(496.8-x,l*(1-.65*abs(v))),-19.6+4*random(i,73),l*(v+.28*random(i,889))],w,
      i+177,c,lod(0,0,2,5+(i%3)))
  }
  for(const side of [-1,1]){
    const count=lod(15,29,56,107)
    for(let i=0;i<count;i++){
      const seed=i*3+side*58,t=(i+.47+.24*random(seed,22))/count
      const s=mix(-337,438,t*(1.48-.48*t)),h=section(s)
      const [x,y,z]=surface(h,.9997*side)
      const q=ramp(-248,115,s),len=(6.9+11*q)*(1+.36*random(seed,3))
      const colour=skin(x,z,y).lerp(shell,.31+.24*random(seed,31))
      frond([x,y,z-side*(high?1.4:3)],[len*(-.45+.52*random(seed,34)+.59*t),
        len*(-.31+.25*random(seed,66)),side*len],len*.21,seed,colour,lod(0,0,i%3?0:2,i%4?4:7))
    }
  }

  // The flexible first dorsal spine is aligned to the two lure.js
  // pivots. Keep all five shorter dorsal spines outside its motion mask.
  const illicium=[[337,59,5,8.9],[337,78,5,6.1],[338,89,4,3.2],[343,119,-1,2.63],
    [354,158,-6,2.27],[370,190,-8,1.87],[386,213,-8,1.67],[407,231,-6,1.58],
    [431,236,-1,1.44],[449,230,5,1.38],[461,217,12,1.26]]
  const shaft=(t,u)=>blend(olive,khaki,.5+.41*sin(41*t)+.17*sin(3*tau*u))
    .lerp(charcoal,.46*bell(sin(57*t+u)*3)).lerp(shell,.29*bell(cos(t*53+u)*5))
  tube(lod(9,17,36,95),lod(4,6,9,16),t=>curve(illicium,t),shaft)
  bulb([337,66,5],[12.8,11,12.8],(t,u)=>skin(336+11*cos(tau*u),5+11*sin(tau*u),72+t*12).lerp(mud,.52).lerp(shell,.16*sin(PI*t)**2),
    lod(3,4,8,14),lod(5,9,13,23))
  const bait=[461,216,12]
  bulb(bait,[5.3,6.1,4.8],(t,u)=>blend(khaki,cream,.41+.35*t+.21*cos(3*tau*u)),lod(4,7,11,23),lod(5,9,15,29))
  for(let k=0;k<lod(2,4,7,11);k++){
    const a=tau*k/lod(2,4,7,11)
    frond(bait,[4+9*cos(a),-17+7*random(k,85),11*sin(a)],3.7+1.9*random(k,48),
      231+k,blend(shell,cream,.5+.49*random(k,9)),lod(0,0,1,4))
  }
  if(high)for(let i=0;i<17;i++){
    const [x,y,z]=curve(illicium,.25+.68*i/17)
    frond([x,y,z],[4*random(i,3)-2,3.8,i%2?-4:4],.91,i+90,khaki,master?2:0)
  }
  const spines=[[271,108,-15],[198,84,-49],[105,74,-51],[68,58,-81],[19,39,-62]]
  for(let j=0;j<lod(2,4,5,5);j++){
    const [x,h,dx]=spines[j],y=deck(x,0)[1]
    const rod=t=>[x+dx*t*(.31+.69*t),y+h*t-5,4.57*t*sin(j+4*t),
      .57+1.67*(1-t)+8.82*(1-t)**9]
    tube(lod(3,7,15,36),lod(4,5,9,14),rod,shaft)
    if(!low&&j>1)band(lod(2,5,8,22),lod(1,2,4,9),(t,u)=>{
      const [a,b,c]=rod(t*.43)
      const X=a-31*u*(1-.97*t)**1.6,Y=mix(b,deck(X,0)[1]-3,u)+u*t*2
      point(X,Y,c+.54*cos(u*8),skin(X,c,Y))
    })
    if(high)for(let k=0;k<6;k++){
      const [a,b,c]=rod(.32+.63*k/6)
      frond([a,b,c],[-3.4+random(k,j),4.3,2.4*random(k+32,j)],1.29,k*29+j,khaki,master?2:0)
    }
  }
  // Granules, irregular pores, pale knobs and occasional dark punctures
  // sit on the same surface as the mottling, away from the eye faces.
  if(high)for(let k=0;k<lod(0,0,620,6431);k++){
    const s=53+373*random(k,852),v=.989*random(k,193)
    const h=section(s),[x,y,z]=surface(h,v)
    if(hypot((x-eyeX)/31,(abs(z)-eyeZ)/29)<1)continue
    const r=(.88+.81*random(k,332))*(master?1:1.41)
    const d=(.56+.55*random(k,38))*r
    const base=skin(x,z,y)
    const c=blend(base,k%7===0?ink:k%3?khaki:shell,.46+.34*random(k,56))
    const center=point(x,y+.21+d,z,c)
    for(let j=0;j<6;j++){
      const a=tau*j/6,B=section(s+1.34*r*cos(a))
      const [X,Y,Z]=surface(B,min(.999,max(-.999,v+r*sin(a)/h.w)))
      point(X,Y-.18,Z,base)
    }
    cap(center+1,6,center,true)
  }

  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(tri)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.57,metalness:.026})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='anglerfish '+detail
  group.add(mesh)
  return group
}
