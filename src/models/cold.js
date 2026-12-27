import * as T from '../../vendor/three/three.module.js'

export const ids = ['blue-ling', 'glacial-eelpout', 'blackmouth-catshark']

// Sections in thousandths of the animal's length, from rostrum to tail.
// Station, dorsal height, ventral height, half-width. In Galeus the axial
// skeleton extends all the way through the long superior caudal lobe.
const forms = {
  'blue-ling': {
    length: 1.08, eye:[81,11,18,16], palette:'353943 81716e 96acbf e2eae5 3c4759 918a86 b79d64',
    body:[[0,-3,-3,0],[2,0,-9,8],[6,0,-13,13],[10,3,-16,15],[14,6,-18,17],
      [25,11,-24,21],[49,22,-34,30],[76,31,-39,37],[114,37,-41,40],
      [160,41,-44,43],[202,45,-47,44],[280,48,-52,45],[373,48,-51,42],
      [490,45,-44,35],[626,37,-33,25],[755,29,-26,17],[848,20,-18,12],
      [884,17,-16,10],[909,20,-18,8],[929,1,1,0]]
  },
  'glacial-eelpout': {
    length: .51, eye:[83,28,12.2,11.4], palette:'6b697a 858197 8c8999 898996 66647a 9191a6 59434c',
    body:[[0,-1,-1,0],[2,7,-10,16],[8,16,-22,30],[23,25,-34,42],
      [49,38,-46,52],[82,49,-53,59],[122,60,-58,65],[175,68,-63,69],
      [211,72,-67,67],[275,78,-75,64],[357,76,-76,57],[448,66,-73,47],
      [545,56,-60,35],[665,44,-45,24],[795,29,-30,13],[909,15,-14,6],
      [958,7,-6,3],[983,0,0,0]]
  },
  'blackmouth-catshark': {
    length:.69, eye:[72,5,15.5,13.8], palette:'463a37 786865 918481 f2f0da 273346 656572 156860',
    body:[[0,-3,-3,0],[1,0,-7,5],[5,4,-11,10],[19,10,-17,22],[42,18,-24,35],
      [72,25,-30,44],[96,30,-34,49],[127,36,-38,51],[166,41,-41,49],
      [222,46,-48,47],[297,48,-50,45],[386,46,-46,40],[465,40,-36,33],
      [545,34,-29,26],[623,29,-24,18],[692,24,-20,12],[735,23,-18,10],
      [761,21,-24,9],[793,22,-55,8],[809,24,-63,7],[827,27,-46,6.8],
      [883,34,-25,5],[911,37,-13,4],[931,39,9,4],[937,40,8,4],
      [965,42,19,3],[986,41,25,2],[1000,33,33,0]]
  }
}

const {sin,cos,exp,PI,abs,sqrt} = Math
const tau=PI*2, sat=x=>Math.min(1,Math.max(0,x)), ramp=x=>sat(x)**2*(3-2*sat(x))
const lerp=(a,b,t)=>a+(b-a)*t, bell=x=>exp(-x*x), hash=x=>(sin(x*43.079)*31678.283%1)
const rgb=x=>new T.Color('#'+x), blend=(a,b,t)=>a.clone().lerp(b,sat(t))
const tone=(a,k)=>a.clone().multiplyScalar(k)
const V=(x,y,z)=>new T.Vector3(x,y,z)

// Monotone Hermite curves avoid a ripple at the narrow peduncle.
function station(rows,x) {
  let j=0
  while (j+2<rows.length && rows[j+1][0]<x) j++
  const a=rows[j], b=rows[j+1], span=b[0]-a[0], t=sat((x-a[0])/span)
  return a.slice(1).map((v,k)=>{
    const i=k+1, d=(b[i]-v)/span, p=rows[j-1], q=rows[j+2]
    const slope=(u)=>d*u>0 ? 2*d*u/(d+u) : 0
    const l=p?slope((v-p[i])/(a[0]-p[0])):d, r=q?slope((q[i]-b[i])/(q[0]-b[0])):d
    return lerp(v,b[i],ramp(t))+span*t*(1-t)*lerp(l,-r,t)
  })
}

export function build(id,detail='high') {
  const {body,length,eye,palette}=forms[id]
  const shark=id===ids[2], pout=id===ids[1], ling=id===ids[0]
  const master=detail==='master', low=detail==='low', fine=master||detail==='high'
  const n=(l,m,h,f)=>low?l:master?f:fine?h:m
  const [back,shoulder,flank,under,web,ray,iris]=palette.split(' ').map(rgb)
  const dark=rgb('1d1617'), black=rgb('07080b'), cream=rgb('eee6d4'), slate=rgb('242831')
  const [ex,ey,rx,ry]=eye
  const pts=[], col=[], faces=[]
  function point(p,c) {
    const s=length/1000
    pts.push((500-p.x)*s,p.y*s,p.z*s)
    col.push(sat(c.r),sat(c.g),sat(c.b))
    return pts.length/3-1
  }
  function bridge(a,b,wrap=false,pattern=false) {
    for(let j=0;j<a.length-Number(!wrap);j++){
      const k=(j+1)%a.length
      // In a coarse patterned skin, the shorter colour transition makes
      // the better diagonal, particularly through a curved light margin.
      if(pattern && a[j]!==a[k] && b[j]!==b[k] &&
        abs(col[a[j]*3]-col[b[k]*3])<abs(col[a[k]*3]-col[b[j]*3])){
        faces.push(a[j],b[j],b[k],a[j],b[k],a[k])
        continue
      }
      if(a[j]!==a[k]) faces.push(a[j],b[j],a[k])
      if(b[j]!==b[k]) faces.push(a[k],b[j],b[k])
    }
  }
  function sheet(nu,nv,fn){
    let prev
    for(let i=0;i<=nu;i++){
      const row=[]
      for(let j=0;j<=nv;j++) row.push(fn(i/nu,j/nv))
      if(prev)bridge(prev,row)
      prev=row
    }
  }
  function tube(path,radius,color,steps,sides) {
    let prev, axis=V(0,0,1)
    for(let i=0;i<=steps;i++){
      const t=i/steps, p=path(t), dir=path(sat(t+.001)).sub(path(sat(t-.001))).normalize()
      if(abs(axis.dot(dir))>.96) axis=V(0,1,0)
      const axisY=dir.clone().cross(axis).normalize()
      axis=axisY.clone().cross(dir)
      const ring=[], r=radius(t)
      for(let k=0;k<sides;k++){
        const a=k*tau/sides
        ring.push(point(p.clone().addScaledVector(axis,r*cos(a)).addScaledVector(axisY,r*sin(a)),color(t,a)))
      }
      if(prev) bridge(prev,ring,true)
      prev=ring
    }
  }

  const section=u=>station(body,u)
  const gill=t=>(pout?208:192)-(pout?20:34)*(t-.14)**2-(pout?26:37)*ramp((-t-.18)*1.32)
  const corner=pout?111:89
  const mouthY=x=>{
    const u=sat((x-(pout?11:16))/(corner-(pout?11:16)))
    return (pout?-10:-2)-(pout?19:27)*u+(pout?-2.8:3.2)*sin(PI*u)
  }
  // Cheek and orbital relief, mandibular grooves, opercular edge.
  function width(u,t,shape){
    const h=shape[2], y=lerp(shape[1],shape[0],(1+t)*.5)
    let w=h*sat(1-t*t)**(.50-(pout?.11:.07)*ramp((252-u)/110))
    if(u<249) {
      const rim=Math.hypot((u-ex)/rx,(y-ey)/ry)
      w+=bell((rim-1.09)/.35)*2.2-1.7*bell(rim/.91)
      if(!shark) {
        w+=bell((u-132)/47)*bell((t+.15)/.52)*(pout?5:3.4)
        w+=bell((u-gill(t)+9)/10)*2.9-bell((u-gill(t))/5)*1.7
        const d=y-mouthY(u)
        w+=ramp((corner+9-u)/19)*(bell((d+6)/5)*2.1-bell(d/3)*1.15)
        // Branchiostegal folds converge under the chin, disappearing in
        // the throat rather than projecting fine wire loops from the cheek.
        for(let i=1;i<=3;i++) {
          const f=t+.3+.12*i
          const x=gill(t)+i*5+3*sin(f*7)
          w+=1.4*bell((u-x)/3.8)*bell(f/.28)
        }
      }else{
        w+=2.1*bell((u-63)/41)*bell((t-.56)/.22)
        w-=1.4*bell((u-95)/14)*bell((t-.23)/.16)
        w+=1.7*bell((u-160)/27)*bell((t+.31)/.35)
      }
      w=lerp(h*sat(1-t*t)**.46,w,ramp(u/21)*ramp((1-abs(t))*6))
    }
    if(shark&&u>735)w*=1-.73*ramp((u-735)/43)*ramp((.38-t)*1.6)
    return w
  }
  function skin(u,y,s,offset=0){
    const a=section(u), t=2*(y-a[1])/(a[0]-a[1])-1
    return V(u,y,s*(width(u,t,a)+offset))
  }
  function onFlank(u,t,s,offset=0){
    const a=section(u)
    return V(u,lerp(a[1],a[0],(t+1)*.5),s*(width(u,t,a)+offset))
  }
  // Svensen's Galeus has a tight net of small blotches behind the eye.
  // The dorsal series opens out towards the tail, while the laterals
  // fade almost away midway down the fish and reappear on the lower lobe.
  const patches=[]
  if(shark){
    const centers=[124,146,174,208,248,289,336,388,434,475,520,566,621,668,705,743,781,816,851,891,935,970]
    for(let i=0;i<centers.length;i++){
      const u=centers[i], w=(centers[i+1]??1006)-u, neck=ramp((u-125)/155)
      patches.push([u,.72+.084*hash(i*.76),w*.44+.58,.24+.13*neck+.05*hash(i-2)])
      if(i!==0)patches.push([u-.38*w,.055+.092*hash(i*5),.34*w,.24+.06*hash(i)])
    }
    patches.push([794,-.55,15,.28],[831,-.52,19,.32],[874,-.61,18,.31],[908,-.50,13,.28])
  }
  const stain=rgb('382825'), opal=rgb('afcddd'), silver=rgb('dfdfcc')
  const copper=rgb('99604f'), brass=rgb('c1a978'), violet=rgb('a68692'), teal=rgb('1b5d63')
  const gum=rgb('d6aea5'), bone=rgb('e0d5c8')
  function net(x,y) {
    let f=5,g=5
    const i=Math.floor(x), j=Math.floor(y)
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const k=a*173+37*b,dx=x-a-.5-.38*hash(k),dy=y-b-.5-.38*hash(k+.7)
      const q=dx*dx+dy*dy
      if(q<f){g=f;f=q}else if(q<g)g=q
    }
    return .6*(sqrt(g)-sqrt(f))+.4*(.71-sqrt(f))
  }
  function lateral(u){return pout?-.64+.35*bell((u-199)/99):.09+.35*bell((u-263)/166)}
  function pigment(u,y,t,z,mark){
    const salt=hash(4*u+3.4*y+z*32), cloudy=sin(.056*u+sin(y*.148)+z*.041)*sin(.061*y+sin(z*.085))
    let c=blend(blend(flank,shoulder,ramp(2*t+.3)),back,ramp((t-.49)*2.15))
    c=blend(c,under,ramp((-t-.09+.025*cloudy)*1.61))
    if(shark){
      let d=Infinity
      const tail=ramp((u-733)/82), middle=ramp((u-277)/123)*(1-tail)
      const edge=ramp((u-93)/38)*ramp((399-u)/92)
      c=blend(c,under,.58*ramp((-t+.21-.05*cloudy)*1.6))
      if(u<138){
        const nose=ramp((138-u)/85)
        c=blend(c,stain,.48*nose*ramp((t+.16)*1.6))
        c=blend(c,cream,nose*(.32*sat(salt+.18*cloudy)**6+.24*bell((t+.12)/.43)))
      }
      c=blend(c,web,.79*tail*ramp((.15-t)*1.8))
      for(const [x,h,w,b] of patches){
        if(abs(x-u)>40)continue
        const a=(u-x+2.3*sin(.12*y+z*.14)+2*cloudy)/w, f=(t-h+.043*sin(.22*u+z*.1)+.05*a)/b
        d=Math.min(d,(a*a+.76*f*f+.24*f**4)+(h<.4?.79*middle:0))
      }
      d+=.106*cloudy+.056*salt
      if(mark!==undefined){
        const k=mark*(1-.78*middle*ramp((.4-t)*4))
        c=k<0?blend(c,silver,-k):blend(c,stain,k)
      }else{
        const fade=1-.73*middle*ramp((.52-t)*3.5)
        const lowerWeb=tail*ramp((.15-t)*2)
        c=blend(c,silver,fade*(fine?.62:.38)*(1-.56*lowerWeb)*bell((d-1.13)/(master?.31:.52)))
        c=blend(c,lowerWeb>.5?slate:stain,fade*.94*ramp((1.16-d)*(fine?3:1.6)))
      }
      if(edge>0 && t>-.36 && fine){
        const lace=edge*ramp((t+.36)*3.7)*ramp((.60-t+.056*cloudy)*5.2)
        const gap=net(.071*u+.158*sin(y*.23)+.12*cloudy,4*t+.22*sin(u*.18)+.14*sin(z*.25))
        const cells=blend(stain,silver,.70*ramp((.35-gap)*4.9))
        c=blend(c,cells,lace*.96)
      }
      c=blend(c,cream,ramp((u-968)/27)+.72*tail*ramp((-t-.77)*4.7))
      c=blend(c,flank,.83*ramp((7-u)/7))
    } else if(pout) {
      // Low-contrast violet-grey skin under ROV light. The cheeks and
      // flanks have a diffuse flush and the underside of the jaw is dark.
      c=blend(c,violet,(.42+.29*cloudy)*bell((u-275)/324)*bell((t-.1)/.64))
      c=blend(c,slate,.46*ramp((-t-.26)*1.8)*ramp((248-u)/89))
      c=blend(c,back,.07+.07*cloudy+.21*bell((t-lateral(u))/.095))
      c=blend(c,opal,.12*bell((t+.25)/.46)*ramp((u-223)/130))
    } else {
      const head=ramp((227-u)/83), cheek=bell((t+.20+.047*cloudy)/.43)
      const fleck=sin(u*.47+y*.58)*sin(z*.44+y*.31)
      c=blend(c,opal,.65*bell((t+.20)/.32))
      c=blend(c,copper,head*bell((t-.28)/.51)*(.70+.19*cloudy+.18*fleck))
      c=blend(c,brass,head*cheek*(.72+.18*cloudy+.24*fleck))
      c=blend(c,cream,head*cheek*sat(salt+.09*cloudy)**4*.6)
      c=blend(c,slate,head*(.58*ramp((t-.53)*2.5)+.48*sat(-salt+.18*fleck)**6))
      c=blend(c,brass,(1-head)*bell((t-lateral(u)+.11)/.21)*(.31+.2*cloudy))
      c=blend(c,slate,.34*bell((t-lateral(u)-.05)/.052))
    }
    if(!shark){
      const reach=pout?.46:.61
      c=blend(c,dark,.62*bell((u-gill(t))/3.1)*ramp((reach-t)*7)*ramp((.92+t)*6))
    }
    const scales=sin(1.46*u+.5*sin(y*.24))*cos(1.96*y+z*.52)
    return tone(c,1+(pout?.04:.094)*cloudy+(pout?.055:.134)*salt+(ling?.124*scales*ramp((u-160)/90):0))
  }
  const end=body.at(-1)[0]
  // Concentrate the high-resolution shark's limited samples around the
  // reticulated shoulder and trace the larger saddles towards the tail.
  const traced=shark&&fine&&!master
  const saddles=patches.filter(p=>p[1]>.4)
  const patternRows=[1,.956,.81,.655,.51,.403,.311,.222,.133,.044,-.044,-.133,-.222,-.311,-.427,-.56,-.735,-.91,-1]
  const cuts=n(0,10,51,shark?864:558)
  const stations=low? (shark?[0,34,92,169,212,261,309,363,409,468,511,556,611,659,693,735,797,886,925,931,965,1000]:
    [0,11,48,96,184,305,454,652,775,884,end]):
    shark&&!fine?[0,9,39,73,96,...saddles.slice(0,-1).flatMap(([x],i)=>[x,(x+saddles[i+1][0])*.5]),
      saddles.at(-1)[0],735,799,923,930,934,986,1000].sort((a,b)=>a-b):
    [...new Set([...body.map(a=>a[0]),...(traced?
      [54,61,69,78,84,90,...Array.from({length:104},(_,i)=>94+2.75*i),
      ...saddles.filter(([x])=>x>380).flatMap(([x,y,r])=>[-1.07,-.55,0,.58,1.06].map(k=>x+k*r))]:
      Array.from({length:cuts},(_,i)=>end*(i+1)/(cuts+1)))])].sort((a,b)=>a-b)
  let prev
  const sides=n(8,shark?14:16,traced?36:32,shark?152:136)
  const skinNormals=[]
  const samples=[]
  const setback=u=>(ling?2:pout?3.3:0)*ramp(1-u/14)
  for(const u of stations) {
    const a=section(u), ring=[]
    if(u===0||u===end) {
      ring.push(...Array(sides).fill(point(V(u+setback(u),a[0],0),pigment(u,a[0],0,0))))
    }else for(let j=0;j<sides;j++){
      const angle=PI*.5-j*tau/sides
      let t=traced?patternRows[Math.min(j,sides-j)]:sin(angle)
      if(traced&&u>95&&u<985&&abs(t)<.93){
        // Stagger alternate columns so the curved markings do not alias
        // into square corners in the near swimming model.
        t+=.018*(samples.length%2?1:-1)+.008*sin(2.6*j+.53*u)
      }
      let mark
      if(shark&&!fine&&u>100&&t>.35){
        const nearest=Math.min(...saddles.map(([x])=>abs(x-u)))
        mark=low?(.28+.71*cos((u-169)*.063)):(nearest<10?.97:-.43)
      }
      const y=lerp(a[1],a[0],.5+.5*t)
      let z=Math.sign(cos(angle))*width(u,t,a)
      if(master)z*=1+(pout?.0015:.0028)*hash(u*5+y*.54+z)
      ring.push(point(V(u+setback(u),y,z),pigment(u,y,t,z,mark)))
      if(fine&&!master&&u>6&&u<end-7){
        // Uneven rows should preserve the same smooth shading as the hull.
        const s=cos(angle)>0?1:-1
        const du=onFlank(u+1,t,s).sub(onFlank(u-1,t,s))
        const dy=onFlank(u,sat((t+1.01)*.5)*2-1,s).sub(onFlank(u,sat((t+.99)*.5)*2-1,s))
        const normal=du.cross(dy).multiplyScalar(s).normalize()
        if(abs(t)===1){normal.z=0;normal.normalize()}
        normal.x*=-1
        skinNormals.push([ring.at(-1),normal])
      }
    }
    if(prev)bridge(prev,ring,true,traced)
    if(traced)samples.push(ring)
    prev=ring
  }
  if(traced){
    const raw=col.slice()
    for(let i=1;i<samples.length-1;i++)for(let j=1;j<sides;j++){
      const ring=samples[i], v=ring[j]
      const ns=[ring[j-1],ring[(j+1)%sides],samples[i-1][j],samples[i+1][j]]
      for(let k=0;k<3;k++){
        const off=3*v+k
        col[off]=.73*raw[off]+.0675*ns.reduce((sum,q)=>sum+raw[3*q+k],0)
      }
    }
  }

  // Web folds are shaped in the direction of individual soft rays. Dark
  // subterminal bands are placed under the white margin of Molva's fins.
  function membrane(rays,columns,fn,median=false,caudal=false,pelvic=false){
    sheet(columns,n(1,2,3,15),(u,v)=>{
      const phase=tau*(u*rays+.065*sin(u*47)*sin(v*PI))
      const rib=(.5+.5*cos(phase))**2
      const crease=(.5+.5*cos(2*phase))**2*ramp((v-.61)*4)
      const p=fn(u,v-(master?.014:0)*(1-rib)*v**5)
      let c=blend(web,ray,.23+.47*v)
      if(median&&ling){
        const endBand=caudal?1:ramp((u-.67)*3)
        c=blend(c,slate,.94*ramp((v-.41)*2.8)*(.34+.66*endBand))
        c=blend(c,cream,.84*ramp((v-.924)*12))
      }
      if(pout){
        c=blend(c,flank,.85*ramp((.64-v)*1.8))
        c=blend(c,slate,(median?.48:.28)*ramp((v-.72)*3.6))
      }
      if(!median&&ling)c=blend(c,pelvic?cream:web,.76)
      if(master) {
        p.z+=((rib-.4)*(.26+.22*v)+.12*crease)*(pout?.47:.9)*ramp(v*3)
        c=tone(c,.9+(.19*rib+.14*crease)*ramp(v*2)+.071*hash(u*8191+v*51))
      }
      return point(p,c)
    })
  }
  function crest(a,b,sign,rays,height,rake,cols) {
    const k=sign>0?0:1
    membrane(rays,cols,(u,v)=>{
      const x=lerp(a,b,u)
      const sweep=rake*(.91+.09*sin(PI*u)-.16*u)
      const taper=(.42+.58*ramp(u*(rays>50?24:4.2))**.4)*(1-.79*ramp(1-(1-u)*(rays>50?18:2.8)))
      const h=height*taper*(rays<50?1.16-.47*u:.85+.12*cos(7*u))*(1+.05*sin(u*17+.3)+.04*cos(10*u))
      const x1=x+sweep*v**1.33
      const y=section(x1)[k]+sign*(v*h-3*(1-v))
      return V(x1,y,v*v*(1.7*sin(x*.026)+.57*cos(x*.047)))
    },true)
  }
  if(ling){
    crest(207,288,1,13,32,32,n(4,7,13,65))
    crest(317,851,1,78,26,37,n(9,21,46,390))
    crest(427,853,-1,73,24,31,n(8,19,38,365))
    membrane(30,n(7,13,21,150),(u,v)=>{
      const t=2*u-1
      return V(lerp(883,1000-25*t**6-11*t*t,v),
        1+t*lerp(15.5,43+8*(1-t*t),v),3.8*v*v*(1-.7*t*t))
    },true,true)
    // Barbel, distinctively shorter than an eye diameter.
    tube(t=>V(13+13*t*t,-17-24*t,1.2*sin(t*PI)),t=>2.5-2.21*t,
      t=>blend(ray,cream,t),n(2,4,7,27),n(3,4,5,12))
  }
  if(pout){
    // The fins curve around a single rounded extremity. Upper and lower
    // webs meet on a shared horizontal boundary behind the axial skeleton.
    for(const s of [-1,1]){
      const a=s>0?225:448, rays=s>0?98:81
      membrane(rays,n(13,24,48,rays*5),(u,v)=>{
        const x=lerp(a,983,u), tip=ramp((x-870)/113)
        const base=section(x)[s>0?0:1], y=base*(1-.08*(1-v))
        const h=(s>0?19:18)*(.11+.89*ramp(8*u)**.42)*(1+.06*sin(x*.04))
        const curl=1-((1-u)**.55)
        const r=lerp(13+10*ramp(6*u),17,tip)
        return V(x+v*r,s*(abs(y)+v*h*sqrt(sat((983-x)/44))),
          v*(1.4*sin(x*.026)*(1-tip)+curl*2.2))
      },true)
    }
  }

  // An airfoil-like cross-section gives Galeus a thicker leading edge and
  // tapered flexible tips. The leading and trailing seams share indices.
  function foil(curve,axis,span,chord,color){
    let previous
    for(let i=0;i<=span;i++){
      const t=i/span
      const ring=[]
      for(let j=0;j<chord;j++){
        const a=tau*j/chord, u=.5-.5*cos(a)
        const [v,r]=curve(t,u)
        v[axis]+=r*sin(a)*(1.24-.86*u)
        ring.push(point(v,color(t,u,sin(a))))
      }
      if(previous)bridge(previous,ring,true)
      previous=ring
    }
  }
  if(shark){
    for(const [x,y,b,h] of [[434,35,74,49],[644,20,78,47],[519,-21,170,-37]]) {
      const anal=h<0
      foil((v,u)=>{
        const lead=x+(anal?112:66)*v**1.25
        const trail=x+b+(anal?26:28)*(1-v)**4-(anal?7:2)*v
        const tip=1-sqrt(sat(1-v**6))
        return [V(lerp(lead,trail-tip*(trail-lead-.25),u),y+h*v+u*(1-v)*(anal?4:-5),.9*v*v),
          (anal?4:6)*(1-v)**.61+.05]
      },'z',n(3,5,8,27),n(4,6,8,26),(v,u)=>{
        let c=blend(web,ray,.09+.30*u+.16*cos(51*u+.7*v))
        c=blend(c,flank,.35*ramp((.62-v)*2.4))
        return blend(c,cream,ramp((v-.79)*5+.56*u)*.91)
      })
    }
    if(master){
      // Crest of enlarged dermal denticles on the upper caudal margin.
      for(let i=0;i<97;i++){
        const x=741+2.54*i
        const y=section(x)[0], h=(.7+.85*bell((x-827)/88))*(1+.3*hash(i))
        for(const s of [-1,1]){
          const z=s*.54
          const a=point(V(x,y-.8,0),back), b=point(V(x+2.3,y-.77,z*1.9),web)
          const c=point(V(x+2.9,y+h,z),ray), d=point(V(x+1.2,y+.25,z),shoulder)
          faces.push(a,b,d,d,b,c)
        }
      }
    }
  }

  for(const s of [-1,1]){
    if(shark){
      for(const pelvic of [false,true]){
        foil((v,u)=>{
          const lead=pelvic?369+56*v**1.3:156+86*v**1.35
          const trail=pelvic?483-12*v:293-9*sin(v*PI)-12*v
          const x=lerp(lead,lerp(trail,lead+1,1-sqrt(sat((1-v)*5))),u)
          const z=pelvic?10+62*v:23+114*v
          const y=pelvic?-31-20*v+5*u:-19-32*v-5*u+5*sin(v*PI)
          return [V(x,y,z*s),(pelvic?5:8)*(1-v)**.6+.10]
        },'y',n(3,5,9,31),n(4,6,8,36),(v,u,k)=>{
          let c=blend(web,ray,.06+.28*u+.08*cos(53*u-.7*v))
          c=blend(c,under,ramp(.1-2*k)*.34)
          return blend(c,cream,.74*ramp(8*(v-.87)+6*sat(u-.83)))
        })
      }
    }else{
      // A lens-shaped root thickens around the shoulder and flattens
      // progressively into the fan. The two sides meet at both edges.
      const base=pout?217:201, breadth=pout?121:86
      const fan=(u,v)=>{
        const y=pout?-8-43*u:2-24*u
        const root=skin(base-12*u,y,s,-6)
        const lobe=sin(PI*u)**.56
        const edge=pout
          ? V(base+10+91*cos(u*1.52)+5*sin(PI*u),-40-76*sin(u*1.34)-6*u,s*(breadth+9*sin(PI*u)-8*u))
          : V(base+68+lobe*35-27*u,4-48*u+6*cos(PI*u)*lobe,s*(breadth+13*lobe-5*u))
        const p=root.lerp(edge,v)
        p.z+=s*(pout?15:10)*sin(v*PI)
        p.y+=(pout?5:4)*sin(v*PI)
        return p
      }
      if(fine){
        const spokes=pout?21:18, cols=master?spokes*6:spokes*2, rows=master?27:7
        let last
        for(let j=0;j<=rows;j++){
          const row=[], f=j/rows
          for(let i=0;i<2*cols;i++){
            const u=Math.min(i,2*cols-i)/cols, face=i<cols?1:-1
            const phase=tau*(u*spokes+.073*sin(u*25)*sin(PI*f))
            const rib=(.5+.5*cos(phase))**3
            const p=fan(u,f-(1-rib)*.014*f**6)
            const thick=((pout?9.8:6.8)*bell((f-.13)/.29)+.56*(1-f)+rib*.39)*ramp((1-f)*9)
            const relief=face*thick*sin(PI*u)**.54
            p.z+=s*relief
            p.x-=relief*.73
            p.y+=relief*.19
            const striae=ramp((f-.19)*3)*(.24*rib+.055*cos(2*phase)+.073*hash(u*47+f))
            let c=blend(pout?flank:opal,pout?ray:web,ramp((f+.04)*2.2))
            c=blend(c,slate,(pout?.39:.28)*ramp((f-.79)*4.6))
            c=blend(c,pout?violet:brass,.29*bell((f-.12)/.17)*sin(PI*u))
            row.push(point(p,tone(c,.95+striae)))
          }
          if(last)bridge(last,row,true)
          last=row
        }
      }else membrane(pout?21:18,n(4,9),fan)
      if(ling) {
        membrane(6,n(2,4,7,36),(u,v)=>{
          const x=150+u*17+(98-45*u**.55)*v
          return V(x,-36-(40-19*u)*v-6*sin(PI*v),s*(14+u*9+v*14))
        },false,false,true)
      }else{
        membrane(3,n(2,3,5,15),(u,v)=>V(161+u*10+v*17,-55-v*(17-9*u),s*(17+v*5+u*7)))
      }
    }

    // Concentric eye sections progress from the corneal pole through the
    // pupil, iridial fibres, limbus, recessed socket and raised orbital fold.
    const eyeRings=master?[0,.14,.24,.32,.4,.49,.53,.55,.58,.60,.64,.68,.73,.8,.86,.9,.94,.97,1,1.04,1.09,1.15,1.23,1.33]:
      fine?[0,.48,.59,.75,.91,1,1.14,1.29]:low?[0,.84]:[0,.5,.76,.96,1.22]
    let last
    const around=n(7,10,24,90)
    const pole=skin(ex,ey,s)
    for (const r of eyeRings){
      const row=[]
      if(!r)row.push(...Array(around).fill(point(V(ex,ey,pole.z+s*rx*.52),black)))
      else for(let j=0;j<around;j++){
        const a=j*tau/around, f=cos(a), g=sin(a), h=hash(j*.72+s*1.14)
        const x=ex+rx*r*f*(1-(shark?.5:0)*ramp((.91-r)*2.8))
        const y=Math.min(section(x)[0]-.7,ey+ry*r*(g*(1-(shark?.22:0)*f*f*ramp((r-.54)*2.3))+.073*f))
        const p=skin(x,y,s)
        const globe=s*pole.z+rx*(.52-.46*r*r)-ry*g*r*(pout?.77:.49)+rx*f*r*.13
        const brow=bell((r-1.12-.025*g)/.124)*(.86+.42*g+.16*f)
        const lip=rx*(.119*brow+.046-.16*ramp((r-1.15)*6))
        p.z=s*lerp(Math.max(globe,s*p.z+.7),s*p.z+lip,ramp((r-.82)/.25))
        const fibres=.28*h+.19*hash(j*5+r*4)+.1*sin(17*a+r*7)
        let c=tone(iris,(.85+fibres)*(1.04-.74*g))
        if(shark)c=blend(c,brass,(.86+.29*h)*bell((f+.76)/.36)*bell((g-.45)/.49))
        if(ling)c=blend(c,slate,.48*bell((r-.77)/.12)+.54*ramp(g*.8))
        if(r<=(pout?.68:ling?.60:.55)){
          c=blend(black,shark?teal:slate,.31+.19*g+.32*bell((g*r-.04)/.14))
        }else{
          c=blend(c,ling?brass:cream,(pout?.039:shark?.034:.5)*bell((r-(ling?.64:.59))/.035))
          if(r>.84)c=blend(c,dark,ramp((r-.84)*8))
        }
        if(r>1)c=blend(dark,shark?opal:shoulder,ramp((r-1)*10))
        if(r>=1.09&&g<0)c=blend(c,flank,-g*.48)
        if(r>=1.09){
          const q=section(x), t=2*(y-q[1])/(q[0]-q[1])-1
          c=blend(c,pigment(x,y,t,p.z),ramp((r-1.09)*5)+.14+.11*h)
        }
        if(low)c=tone(black,1.12)
        if(master){
          const highlight=bell((f*r+.16)/.14)*bell((g*r-.28)/.073)
          const reflect=bell((f*r-.4)/.24)*bell((g*r-.41)/.044)
          c=blend(c,cream,(pout?.16:.38)*highlight+.14*reflect)
        }
        row.push(point(p,c))
      }
      if(last)bridge(last,row,true)
      last=row
    }
    if(low) continue

    // A shallow opening and raised rim, laid onto the local skin.
    function pore(fn,wall,large=false,shade=dark){
      const steps=large?28:9, rings=large?[0,.34,.58,.68,.8,1,1.32]:[0,.57,1,1.26]
      let prev
      for(const r of rings){
        const row=[]
        if(!r)row.push(...Array(steps).fill(point(fn(0,0,.32),shade)))
        else for(let j=0;j<steps;j++){
          const a=tau*j/steps
          const p=fn(r*cos(a),r*sin(a),.32+(large?1.17:.36)*(1+.42*sin(a))*bell((r-.87)/.22)-.7*ramp((r-1)*3.7))
          row.push(point(p,blend(shade,wall,ramp((r-.47)*2.58))))
        }
        if(prev)bridge(prev,row,true)
        prev=row
      }
    }

    if(shark){
      // Five separate branchial openings, shorter towards the pectoral.
      for(let i=0;i<5;i++){
        const slit=t=>127+i*8.2+(2+i*.24)*sin(PI*t)+5.4*t
        const height=t=>lerp(.025-i*.031,-.61+i*.014,t)
        sheet(n(1,3,6,18),n(1,1,2,8),(t,v)=>{
          const taper=.19+.81*sin(PI*t)**.67
          const u=slit(t)+(v-.47)*taper*(master?5.7:2.2)
          const relief=(master?.26:1.03)+taper*.95*bell((v-.29)/.21)-.94*(abs(v-.5)*2)**4
          const c=master?blend(dark,blend(flank,under,.55),ramp((abs(v-.63)-.05)*5.1)):slate
          return point(onFlank(u,height(t),s,relief),c)
        })
      }
      if(master){
        pore((a,b,h)=>skin(96+a*2.6,7+b*3.6-.8*a,s,h),shoulder,true)
        const belly=(u,t,h)=>{
          const p=onFlank(u,-sqrt(1-t*t),s,h*t)
          p.y-=h*sqrt(1-t*t)
          return p
        }
        pore((a,b,h)=>belly(44+6*a+2*b,.62+b*.161,h),under,true)
        // A short fleshy nasal flap partly overhangs the incurrent opening.
        sheet(14,7,(u,v)=>{
          const x=39+10*u+1.5*v
          const w=sin(u*PI)**.53
          const p=belly(x,.72-.15*w*v,.23+2.1*w*v)
          return point(p,blend(under,brass,.12+.19*w*v))
        })
        // Paired ampullary pore fields spread over the rostrum.
        for(let i=0;i<43;i++){
          const x=9+i*1.63+4*hash(i+1), v=.11+.76*abs(hash(3.031*i+.4))
          pore((a,b,h)=>belly(x+.49*a,v+.013*b,h*.62),under,false,ray)
        }
        for(let i=0;i<47;i++){
          const u=9+i*.92,v=.21+.58*hash(i-.13)
          pore((a,b,h)=>onFlank(u+.41*a,v+.024*b,s,h*.5),shoulder,false,brass)
        }
      }
      // Broad arched black gape under the snout. The labial furrows
      // continue posteriorly from the corners of the mouth.
      sheet(n(1,6,11,40),n(1,1,3,16),(t,v)=>{
        const a=t*1.36, breadth=.23+.77*cos(a)
        const u=61+36*(1-cos(a))+13*breadth*(v-.5)
        const q=-cos(a*.69)
        const p=onFlank(u,q,s)
        const h=.52+1.68*bell((abs(v-.5)-.32)/.105)-.56*(abs(v-.5)*2)**3
        p.y-=h*cos(a*.69)
        p.z+=s*h*sin(a*.69)
        return point(p,master?blend(black,under,ramp((abs(v-.5)-.14)*6)):black)
      })
      if(fine){
        tube(t=>onFlank(89.2+15*t,-.59-.12*t,s,.06),t=>.88-.76*t,
          t=>blend(stain,under,t),master?16:4,master?8:3)
      }
    } else {
      // Acute upturned gape in the ling, thick slightly underslung lips
      // and a broad head in the eelpout.
      sheet(n(1,11,32,84),n(1,1,6,26),(t,v)=>{
        const q=(v-.5)*(fine?1:.31)
        const u=sat((t-.27)/.73), arc=sat(t/.27)*PI*.5
        const x=lerp(pout?11:16,corner,u)
        const taper=.15+.85*ramp((1-u)*5)
        const m=(pout?15:13)*(1+.31*bell((u-.77)/.14))*taper
        const y=mouthY(x)
        const rim=q<0?.22:.18
        const ridge=bell((abs(q)-rim)/.135)
        const relief=(.56+(pout?1.95:2.21)*ridge)*taper-1.45*ramp((abs(q)-.3)*5)
        const p=skin(x,y+q*m,s,relief)
        if(t<.27){
          const tip=pout?3-4*q:2.65+2*q+6*ramp((q+.09)*3.1)
          p.x=lerp(x,tip-relief,cos(arc))
          p.z*=sin(arc)**.76
          p.y+=cos(arc)*(pout?3:1.1)
        }
        const tissue=pout?blend(ray,violet,.4):blend(q<0?brass:copper,bone,.18+.49*ridge)
        let lip=blend(tissue,pout?shoulder:gum,.51*bell((u-.74)/.25))
        lip=tone(lip,.87+.17*ridge+.13*hash(t*516+v))
        const c=fine?blend(dark,lip,ramp((abs(q)-(pout?.025:.045))*10)):dark
        return point(p,c)
      })
      if(fine&&ling){
        // Short exposed maxilla turns down into a broader pearly hinge.
        sheet(master?43:9,master?11:3,(u,v)=>{
          const x=36+u*52+v*4*sin(PI*u)
          const w=sin(PI*u)**.46+.09
          const y=mouthY(x)+1.2+(1.7+10*u**1.7)*v*w
          const lift=(1.48+2.7*sin(PI*v))*w+.5-1.28*ramp((v-.79)*5)
          const c=blend(gum,silver,ramp((v-.06)*1.7)+.12*hash(x+v))
          return point(skin(x,y,s,lift),tone(c,.67+.34*sin(PI*v)))
        })
      }
      sheet(n(1,9,19,79),n(1,1,3,15),(u,v)=>{
        const t=lerp(pout?.41:.56,-.88,u)
        const w=.07+.93*sin(PI*u)**.32
        const x=gill(t)+(v-.66)*(master?10:3.5)*w
        const p=onFlank(x,t,s,fine?(master?.29:1.48)+w*1.58*bell((v-.35)/.2)-.8*(abs(v-.5)*2)**5:1.2)
        const tissue=blend(pigment(x,p.y,t,p.z),pout?flank:brass,.33)
        const c=fine?blend(pout?web:slate,tissue,ramp((abs(v-.65)-.033)*5.1)):web
        return point(p,c)
      })
      if(master){
        // Branchiostegal rays bend forward under the trailing operculum.
        for(let i=0;i<3;i++)sheet(43,6,(u,v)=>{
          const t=lerp(-.15-.1*i,-.94+.025*i,u)
          const x=gill(t)+5.9*i+5+(v-.5)*5.8
          const p=onFlank(x,t,s,1.37*sin(PI*u)*sin(PI*v)-.45)
          const c=pigment(x,p.y,t,p.z)
          return point(p,tone(c,.57+.57*sin(v*PI)))
        })
        const nx=pout?39:47, ny=pout?15:13
        pore((a,b,h)=>skin(nx+a*2.6,ny+b*2.1,s,h),shoulder,true,web)
        pore((a,b,h)=>skin(nx+6+a*1.5,ny+b*1.3+1,s,h),shoulder,false,web)
        for(let i=0;i<8;i++){
          const u=19+9.5*i+2*hash(i+1), y=mouthY(u)-8.6-1.4*hash(i*.26)
          pore((a,b,h)=>skin(u+a*.71,y+b*.64,s,h),pout?flank:bone,false,pout?web:shoulder)
        }
      }
    }
    if(fine){
      const lineEnd=shark?750:pout?910:884
      const count=master?131:19
      sheet(count,master?4:1,(u,v)=>{
        const x=lerp(shark?312:pout?257:199,lineEnd,u), a=section(x), q=shark?.12:lateral(x)
        const y=lerp(a[1],a[0],q*.5+.5)+(v-.5)*(pout?1.13:1.62)
        const c=blend(pigment(x,y,q,s*width(x,q,a)),ling?cream:web,(shark?.087:.21)*sin(PI*u)**.4)
        return point(skin(x,y,s,master?.17+.104*sin(PI*v):.6),c)
      })
      if(master&&!shark){
        for(let i=0;i<115;i++){
          const u=244+(lineEnd-244)*(i+.19*hash(i))/115
          const p=onFlank(u,lateral(u),s)
          pore((a,b,h)=>skin(u+.57*a,p.y+.32*b,s,h*.55+.16),pout?ray:brass,false,pout?web:shoulder)
        }
      }
    }
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  mesh.setAttribute('color',new T.Float32BufferAttribute(col,3))
  mesh.setIndex(faces)
  mesh.computeVertexNormals()
  for(const [i,v] of skinNormals)mesh.attributes.normal.setXYZ(i,v.x,v.y,v.z)
  const group=new T.Group()
  group.name=id
  group.userData.size=length
  group.add(new T.Mesh(mesh,new T.MeshStandardMaterial({
    vertexColors:true,roughness:shark?.53:.39,metalness:.035,side:T.DoubleSide
  })))
  return group
}
