import * as T from '../../vendor/three/three.module.js'

export const ids = ['curled-octopus']

const { PI, cos, sin, abs, max, min } = Math
const tau = 2 * PI
const v = (x,y,z) => new T.Vector3(x,y,z)
const colour = c => c.isColor ? c.clone() : new T.Color(c)
const clamp = t => max(0,min(1,t))
const tint = (a,b,t) => colour(a).lerp(colour(b),clamp(t))
const grain = (x,y,z) => {
  const g = sin(19.1*x + 3.7*y + 7.35*z) * 23411.7564
  return g - Math.floor(g)
}

// Millimetres. Two arms run under the mantle, two reach ahead, the others
// double back on themselves. The turns are not all in the plane of the floor.
const arms = [
  [[25,46,10],[66,31,19],[101,20,28],[136,14,27],[177,11,9],[207,10,8],[224,13,22],[220,20,38],[207,22,41],[201,19,32],[206,17,26],[211,19,29]],
  [[11,46,25],[45,32,54],[78,20,66],[114,15,66],[144,13,79],[156,20,98],[146,38,108],[126,44,104],[116,35,97],[121,24,94],[131,23,95],[135,29,97],[131,33,99],[127,31,99]],
  [[-10,46,25],[-5,29,62],[14,19,99],[43,14,117],[78,13,120],[94,14,135],[86,17,151],[70,18,151],[64,15,141],[69,13,135],[76,14,138],[75,16,143]],
  [[-25,46,11],[-58,23,24],[-83,16,48],[-92,14,76],[-74,14,94],[-47,14,100],[-32,26,97],[-41,42,93],[-57,44,92],[-65,34,94],[-58,26,96],[-50,29,96],[-52,35,95],[-56,35,95]],
  [[-25,46,-11],[-57,24,-21],[-91,18,-28],[-125,14,-38],[-151,11,-53],[-158,11,-76],[-146,11,-95],[-127,13,-93],[-123,16,-80],[-133,19,-73],[-141,18,-80],[-137,16,-85]],
  [[-10,46,-25],[-27,25,-53],[-51,16,-79],[-73,13,-108],[-70,11,-132],[-51,12,-139],[-39,13,-128],[-45,14,-115],[-56,13,-116],[-58,12,-122],[-53,12,-125]],
  [[10,46,-25],[21,28,-60],[26,18,-92],[44,13,-119],[76,12,-127],[95,16,-123],[111,32,-124],[107,46,-129],[94,49,-133],[86,40,-134],[91,33,-132],[98,35,-130],[97,40,-130]],
  [[25,46,-10],[63,30,-21],[98,20,-47],[119,15,-75],[151,13,-89],[182,10,-85],[197,12,-69],[191,21,-55],[177,24,-52],[166,21,-60],[168,17,-69],[177,17,-72],[181,20,-67]]
]

export function build(id,detail='high') {
  const master=detail==='master'
  const group = new T.Group()
  group.name=id
  group.userData.size=.40
  group.scale.setScalar(.001)

  const pos=[], rgb=[], faces=[], regions=[]
  // Region 0 is mantle and siphon, 1 is head and web, 2–9 are the
  // individual arms. Keep the curve parameter through each tight curl.
  let zone=0,reach=0,ink=1
  function region(index,length=0,weight=1){zone=index;reach=length;ink=weight}
  function point(p,c) {
    const i=pos.length/3
    pos.push(p.x,p.y,p.z)
    regions.push(zone,reach,ink)
    colour(c).toArray(rgb,i*3)
    return i
  }
  // Both radial sections and closed ends use the same stitching, with
  // counterclockwise rings viewed from the growing end of each section.
  function join(a,b) {
    if (!a) return
    for(let i=0,n=max(a.length,b.length); i<n; ++i) {
      const j=(i+1)%n
      if(a.length>1) faces.push(a[i],a[j],b[i%b.length])
      if(b.length>1) faces.push(a[j%a.length],b[j],b[i])
    }
  }
  function ring(n,make) {
    return Array.from({length:n},(_,i)=>make(tau*i/n,i))
  }
  sculpt({point,join,ring,region},detail)
  return finish(master)
  function finish(master) {
    // Compress the soft tissue gently against the bottom without cutting
    // away cups or collapsing the triangles along the contact line.
    for(let i=1;i<pos.length;i+=3) {
      if(pos[i]<11) pos[i]=11*Math.exp((pos[i]-11)/7)
    }
    for(let i=0;i<rgb.length;i++) rgb[i]=clamp(rgb[i])
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    geometry.setAttribute('octoRegion',new T.Float32BufferAttribute(regions,3))
    geometry.setIndex(faces)
    geometry.computeVertexNormals()
    geometry.computeBoundingBox()
    geometry.translate(0,-geometry.boundingBox.min.y,0)
    const skinMaterial=new T.MeshStandardMaterial({
      vertexColors:true,roughness:master ? .51 : .62,side:T.DoubleSide
    })
    group.add(new T.Mesh(geometry,skinMaterial))
    return group
  }
}

// Sample the same anatomy at all distances. The field versions have simpler
// suckers and eyelids and omit the interior of the mouth.
function sculpt({point,join,ring,region},detail) {
  const master=detail==='master', high=detail==='high', low=detail==='low'
  const lod=(a,b,c,d)=>master?a:high?b:low?d:c
  const mix=(a,b,t)=>a+(b-a)*t
  const bell=t=>Math.exp(-t*t)
  const smooth=t=>t*t*(3-2*t)
  const rise=(a,b,t)=>smooth(clamp((t-a)/(b-a)))
  const hash=(x,y,z)=>{
    let n=Math.imul(x,165667919)^Math.imul(y,2246822519)^Math.imul(z,3266489917)
    n=Math.imul(n^(n>>>15),1597334677)
    return ((n^(n>>>16))>>>0)/4294967296
  }
  function cloud(x,y,z){
    const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z)
    const a=smooth(x-i), b=smooth(y-j), c=smooth(z-k)
    const layer=h=>mix(
      mix(hash(i,j,h),hash(i+1,j,h),a),
      mix(hash(i,j+1,h),hash(i+1,j+1,h),a),b)
    return mix(layer(k),layer(k+1),c)
  }
  // Broken warm veins between pale granular patches on the back, with
  // diffuse russet lower flanks. The arms keep more of their orange ground.
  function pigment(p,oral=0){
    const {x,y,z}=p
    const blush=cloud(.041*x,.047*y,.043*z)
    const grainy=cloud(.24*x,.25*y,.24*z)
    const dust=master ? cloud(.57*x,.57*y,.57*z) : grainy
    const broad=cloud(x*.097+grainy*.52,y*.077+blush*.74,z*.106+grainy*.63)
    const dorsal=rise(26,104,y)
    const arm=rise(56,18,y)
    const tone=.45*blush+.33*broad+.22*grainy+.105*(dust-.5)
    const c=tint(0x501c16,0xc25029,rise(.34,.69,tone+.065*arm))
    c.lerp(colour(0xda7855),arm*(.14+.28*grainy))
    // Sharper threshold on larger patches leaves thin branching dark seams.
    const patch=rise(.51,.69,tone+.077*dorsal-.061*arm)
    c.lerp(colour(0xedd8b8),patch*(.43+.33*dorsal))
    c.lerp(colour(0xfff1dc),rise(.682,.9,dust)*(.12+.41*grainy))
    c.lerp(colour(0x521713),rise(.32,.10,dust)*(.29+.32*broad))
    if(oral) c.lerp(tint(0xd8b5a3,0xfff6ec,blush),oral*(.92+.08*dust))
    return c.multiplyScalar(.76+.24*rise(0,35,y))
  }
  // Pale, low, blunt papillae rise from darker bases. Sink the fluted
  // skirts into the skin to keep the edges from floating off the body.
  const nodule=(p,axis,r,c)=>{
    const right=v().crossVectors(axis,abs(axis.y)>.86?v(1,0,0):v(0,1,0)).normalize()
    const across=v().crossVectors(axis,right)
    const seed=grain(p.z,p.x,p.y)
    const tip=tint(c,seed>.14?0xffe5bb:0x6f2c16,.16+.33*seed)
    let prev
    for(const [d,w,color] of [[-.4,1.3,c],[.08,.84,tint(c,tip,.29)],[.31,.52,tip],[.42,0,tip]]){
      const row=ring(w?8:1,(a,i)=>{
        const h=d*(.84+.35*seed)
        const size=w*r*(1+.13*cos(3*a+seed)+.09*cos(5*a))
        return point(p.clone().addScaledVector(axis,r*h)
          .addScaledVector(right,size*cos(a)+r*h*.16)
          .addScaledVector(across,size*.88*sin(a)), color)
      })
      join(prev,row)
      prev=row
    }
  }

  // Transverse cuts through the mantle and collar. Two closely spaced
  // folds on the ventral side form the edge of the mantle aperture.
  // x, elevation of centre, half-depth, half-width
  const sections=[
    [-169,60,0,0],[-168,60,10,10],[-164,60,22,24],[-155,60,34,38],
    [-140,61,45,50],[-118,63,51,60],[-92,66,54,64],[-68,71,51,60],
    [-51,77,45,52],[-38,82,41,47],[-31,84,39,44],[-27,86,37,40],
    [-24,88,35,38],[-20,90,32,37],[-15,90,29,33],[-10,90,24,28],
    [-5,88,16,18],[2,86,0,0]
  ]
  const outline=new T.CatmullRomCurve3(sections.map(([x,y,r])=>v(x,y,r)))
  const width=new T.CatmullRomCurve3(sections.map(([x,y,,r])=>v(x,y,r)))
  let prev
  const slices=lod(164,32,13,8)
  for(let i=0; i<=slices; ++i){
    const t=outline.getUtoTmapping(i/slices)
    const {x,y,z:ry}=outline.getPoint(t), rz=width.getPoint(t).z
    const dx=outline.getPoint(min(1,t+.001)).sub(outline.getPoint(max(0,t-.001)))
    const dz=width.getPoint(min(1,t+.001)).z-width.getPoint(max(0,t-.001)).z
    const row=ring(i===0||i===slices?1:lod(272,42,15,9),a=>{
      const ny=cos(a), nz=sin(a)
      const q=ny+.21+.043*sin(.085*x+1.8*nz)
      const mantle=rise(-169,-154,x)*rise(-20,-38,x)
      const keel=mantle*bell(q/lod(.041,.097,.15,.2))
      const ventral=rise(.01,-.19,q)*mantle
      const collar=bell((x+28+5*ny)/3.1)*rise(1,.28,ny)
      const fold=bell((x+23+5*ny)/3.45)*rise(1,.28,ny)
      const ax=rise(-64,-34,x)*rise(4,-13,x)
      const n=v(-rz*ny*(dx.y+dx.z*ny)-ry*nz*nz*dz,dx.x*rz*ny,dx.x*ry*nz).normalize()
      const p=v(x,y+ny*ry,nz*rz-7*rise(0,-110,x))
      const ripple=cloud(p.x*.23,p.y*.23,p.z*.23)
      const bump=cloud(p.x*.55,p.y*.55,p.z*.55)
      const creases=sin(a*19+.05*x+1.4*sin(.17*x+3*a))
      const grainField=rise(.48,.82,ripple+.17*(bump-.5))*(1-ventral)
      const h=keel*1.74+collar*1.44-fold*2.22+ax*creases*.68
        +(ripple-.5)*1.03+(bump-.5)*.86+.46*sin(x*.19+3*a)+grainField*.96
      p.addScaledVector(n,h*rise(1,19,ry))
      const c=pigment(p,ventral*.36).multiplyScalar(1-.53*fold-.12*ax+.096*creases*ax)
      c.lerp(colour(0xffebc8),.34*grainField)
      c.lerp(colour(0xffebcd),.73*keel)
      if(master && ry>19 && grain(p.y,p.x,p.z)>.979 && ny>-.15 && ax<.78)
        nodule(p,n,.62+1.44*ripple,c)
      return point(p,c)
    })
    join(prev,row)
    prev=row
  }

  // A thin curled siphon emerges from the opening beside the collar.
  const tube=new T.CatmullRomCurve3([v(-33,69,20),v(-32,63,35),v(-29,57,49),v(-24,54,59)])
  prev=null
  const nozzleSteps=lod(29,6,3,1), nozzleSides=lod(36,11,7,5)
  for(let i=0;i<=nozzleSteps;i++){
    const t=i/nozzleSteps, p=tube.getPoint(t), axis=tube.getTangent(t)
    const u=v().crossVectors(v(0,1,0),axis).normalize(),w=v().crossVectors(axis,u)
    const r=5.8+7.2*(1-t)**1.65+.49*sin(36*t)*(1-t)+.48*bell((t-.94)/.08)
    const row=ring(nozzleSides,a=>{
      const q=p.clone().addScaledVector(u,r*cos(a)).addScaledVector(w,r*.78*sin(a))
      return point(q,pigment(q,.21+.39*t).multiplyScalar(.66+.34*t))
    })
    join(prev,row)
    prev=row
  }
  region(0,0,0)
  const nozzle=tube.getPoint(1), bore=tube.getTangent(1)
  const across=v().crossVectors(v(0,1,0),bore).normalize()
  const along=v().crossVectors(bore,across)
  for(const [z,r,c] of !master?[[.39,4.8,0xffe6c3],[-6.1,0,0x421919]]:[[.5,5.7,0xe8b595],[.68,5.1,0xffddbd],[.25,4.66,0xdba988],
    [-.96,4.7,0x99523c],[-4,4.8,0x532924],[-8,0,0x210f14]]){
    const row=ring(r?nozzleSides:1,a=>point(nozzle.clone().addScaledVector(bore,z)
      .addScaledVector(across,r*cos(a)).addScaledVector(along,r*.78*sin(a)),c))
    join(prev,row)
    prev=row
  }

  // A sucker is a rounded foot, narrow collar, sealing lip and a recessed
  // bowl. The radial channels in the bowl do not continue onto the stalk.
  function sucker(p,oral,side,axis,r,seed){
    const large=r>1.95
    const n=master ? (large?32:r>1?20:12) : high ? 7:4
    const rows=!master ? [
      [-.38,.82,0xce9283],[.49,.98,0xfff6ef],[.12,0,0x955341]
    ] : large ? [
      [-.57,.91,0xa96a53],[-.08,.915,0xca8c70],[.11,.81,0xc59177],
      [.20,.735,0xb97f64],[.26,.76,0xf4bc9a],[.32,.86,0xe1a580],
      [.41,.967,0xf1c098],[.53,1,0xffd8ae],[.62,.957,0xffe6c7],
      [.62,.855,0xffebd0],[.57,.755,0xe9b994],[.56,.59,0xfcd5aa],
      [.49,.39,0xe7ae8b],[.44,.288,0xc58d6c],[.21,.20,0x985d44],[.14,0,0x713a2d]
    ] : [
      [-.57,.86,0xb3785d],[.13,.74,0xcb9476],[.45,1,0xf9caa3],
      [.61,.88,0xffecd1],[.54,.49,0xf8ceab],[.38,.25,0xc37a59],[.14,0,0x764535]
    ]
    let prev
    for(const [depth,w,c] of rows){
      const ringCenter=p.clone().addScaledVector(oral,r*depth)
      const row=ring(w?n:1,(a,i)=>{
        const groove=master && large && depth>=.44 && w<.80 && i%2===0 ? 1:0
        const wave=sin(a*3+seed*tau)
        const radius=r*w*(1+.023*wave+.017*cos(5*a+seed))
        const q=ringCenter.clone().addScaledVector(side,radius*cos(a))
          .addScaledVector(axis,radius*sin(a)*(.95+.04*seed))
          .addScaledVector(oral,r*w*(.041*wave-.027*groove+.11*cos(a+seed*tau)))
        const shade=colour(c).lerp(colour(0xfff8f1),master ? .4*rise(.2,.58,depth):0)
        return point(q,shade.multiplyScalar((.86+.14*seed)*(1-.16*groove+.028*wave)))
      })
      join(prev,row)
      prev=row
    }
  }

  const paths=arms.map(points=>new T.CatmullRomCurve3(points.map(p=>v(...p))))
  const radiusAt=t=>(19.1*(1-t)**1.2+.83+3.58*(.38+t)*sin(t*PI))*rise(1,.983,t)**.35
  paths.forEach((path,index)=>{
    const roll=[-1.43,-1.81,1.16,1.49,-.6,-1.41,1.25,1.54][index]
    const steps=lod(173,43,16,9), n=lod(42,10,6,4), down=v(0,-1,0)
    let previous,lastTangent,lastCenter,lastFace,lastRadius,length=0,nextCup=20,cupIndex=0
    const rot=new T.Quaternion()
    for(let i=0;i<=steps;i++){
      const t=i/steps, center=path.getPointAt(t), axis=path.getTangentAt(t)
      if(lastTangent){
        down.applyQuaternion(rot.setFromUnitVectors(lastTangent,axis))
        length+=lastCenter.distanceTo(center)
      } else down.addScaledVector(axis,-axis.dot(down)).normalize()
      const twist=roll*rise(.15,.54,t)+.26*sin(t*12+index*1.41)+.46*roll*rise(.65,.93,t)
      const oral=down.clone().applyAxisAngle(axis,twist)
      const side=v().crossVectors(axis,oral)
      const radius=radiusAt(t)
      const row=ring(i===steps?1:n,a=>{
        const bare=rise(.39,.75,cos(a))
        region(index+2,t,1-.9*bare)
        const ridge=bell((cos(a)-.69)/.129)
        const wave=sin(4*a+.084*length+index)
        const fold=sin(1.28*length+2.7*wave+index)
        const size=radius*(1+.038*wave+.023*fold+.082*ridge)
        const dir=oral.clone().multiplyScalar(cos(a)).addScaledVector(side,sin(a))
        const p=center.clone().addScaledVector(dir,size)
        if(i!==steps){
          const rug=.49*(cloud(p.x*.37,p.y*.37,p.z*.37)-.5)
          p.addScaledVector(dir,rug*(1-bare)*clamp(size/5)-.051*size*bare)
        }
        const c=pigment(p,bare*.91).multiplyScalar(1+.07*wave+.052*fold-.135*ridge)
        if(master && cos(a)<.15 && radius>4.5 && grain(p.z,p.y,p.x)>.991){
          nodule(p,dir,.52+.066*radius,c)
        }
        return point(p,c)
      })
      join(previous,row)
      previous=row
      // Step along actual arc length. Smaller, more closely packed cups
      // follow the curl all the way to the terminal millimetres of each arm.
      if(!low && lastCenter && length>=nextCup && t<lod(.985,.943,.85,0)){
        const ds=lastCenter.distanceTo(center)
        while(length>=nextCup){
          const f=clamp(1-(length-nextCup)/ds)
          // Index the pattern by cup, so small floating-point differences do not accumulate between engines.
          const seed=hash(index,cupIndex++,73)
          const rr=radiusAt((i-1+f)/steps)
          const foot=lastCenter.clone().lerp(center,f).addScaledVector(oral,rr*.925)
          const size=rr*(.462+.021*seed)*(.68+.32*rise(14,45,nextCup))
          // Inside a tight curl, the sealing lips travel a shorter path
          // than the centreline. Keep a small gap between adjacent lips.
          const face=foot.clone().addScaledVector(oral,size*.52)
          if(lastFace && face.distanceTo(lastFace)<1.017*(lastRadius+size)){
            nextCup+=.12*size
            continue
          }
          region(index+2,t,0)
          sucker(foot,oral,side,axis,size,seed)
          lastFace=face
          lastRadius=size
          nextCup+=size*(lod(2.02,2.1,3.34,0)+.075*seed)
        }
      }
      lastCenter=center
      lastTangent=axis
    }
  })

  // Loft a continuous double-surfaced web from the arm paths. The ends
  // of each scallop are buried in a pair of neighbouring arms. The edge
  // becomes paper thin where it catches the light between them.
  prev=null
  // Sweep from the crown through the head and out onto each arm.
  const webSteps=lod(122,18,5,4), perArm=lod(40,8,4,2)
  function webRing(t,underside,rim){
    region(1,t,underside?0:1-.78*rise(.92,1,t))
    const row=ring(!underside && !t ? 1:8*perArm,(a,i)=>{
      const j=Math.floor(i/perArm), f=i/perArm-j
      const tuck=sin(PI*f)**2
      const u=t*(.334-.108*tuck)
      const p=paths[j].getPointAt(u).lerp(paths[(j+1)%8].getPointAt(u),f)
      const fold=sin(a*24+1.1*sin(t*5+j*.18))*tuck
      const ridge=cos(a*8)
      const half=(18.3*(1-t)**1.08+.81)*(1-.22*tuck)
      const base=p.y-6*tuck-1.8*fold*t+ridge*1.5
      if(underside){
        p.y=mix(42,base,t)-half*rim-4.6*rise(.34,0,t)
      }else{
        const angle=a+PI/8
        const blend=rise(.58,1,t)
        const ruffle=(1.67*ridge+.66*sin(43*a+t*6))*(1-t)*t*rise(.17,.46,t)
        const rx=66+8*(1-t), rz=66+29*(1-t)**2
        p.x=mix(31*t**1.6-3+rx*t*cos(angle),p.x,blend)
        p.z=mix(rz*t*sin(angle),p.z,blend)
        const slope=mix(19,base+.81*rim*(1-.22*tuck),rise(.26,.8,t))
        p.y=mix(127,slope,t**1.86)+ruffle
        const n=v(cos(angle),.34/(t+.001),sin(angle)).normalize()
        const strength=rise(0,.19,t)*rise(1,.64,t)
        const ripple=cloud(p.x*.26,p.y*.19,p.z*.26)
        const grainField=rise(.47,.81,ripple)
        const bumps=cloud(.55*p.x,.55*p.y,.55*p.z)
        p.addScaledVector(n,strength*(.93*(bumps-.5)+grainField*1.03))
        const c=pigment(p,.08*t).multiplyScalar(.98-.13*fold*blend-.065*tuck*blend)
        c.lerp(colour(0xffebc8),.34*grainField*strength)
        if(t>.94) c.lerp(colour(0xfbe4d4),rise(.94,1,t)*.56)
        if(master && grain(p.y,p.x,p.z)<.035*t && strength>.5)
          nodule(p,n,.63+1.14*ripple,c)
        return point(p,c)
      }
      const c=pigment(p,.94).multiplyScalar(.97-.12*fold-.074*tuck)
      if(t>.94) c.lerp(colour(0xfbe4d4),rise(.94,1,t)*.56)
      return point(p,c)
    })
    join(prev,row)
    prev=row
  }
  for(let i=0;i<=webSteps;i++) webRing(i/webSteps,false,1)
  if(master) webRing(1,false,0)
  const oralSteps=lod(25,5,2,1)
  for(let i=oralSteps;i>=0;i--) webRing(i/oralSteps,true,1)
  if(!master) join(prev,[point(v(0,19,0),0xd3a885)])
  else {
    // Radial muscles around the central oral opening.
    for(const [r,y,c] of [[24,17,0xe1a079],[21,16.4,0xf8c9a8],[18,16,0xe8b394],
      [16,16.5,0xc68568],[14.3,15.6,0xe2a580],[13.5,14,0xf8c195],[12.2,13.6,0xfdd4a9],
      [10.5,14,0xf2b68c],[9.3,14.8,0xcc8663],[8,15.6,0x9b5942],
      [6.8,17.3,0x6d382a],[4,20,0x441f21],[0,22,0x25110e]]){
      const row=ring(r?8*perArm:1,a=>{
        const fold=cos(24*a+1.3*sin(7*a)+.21*r)+.48*cos(16*a)+.51*sin(8*a)
        const rr=r*(1+.042*fold+.02*sin(3*a))
        return point(v(cos(a)*rr,y+(r ? .48*fold : 0),sin(a)*rr),colour(c).lerp(colour(0xffefea),.7*rise(4,19,r)).multiplyScalar(.89+.06*fold))
      })
      join(prev,row)
      prev=row
    }

    // The dark opposing tips of the beak remain mostly inside the lips.
    for(const s of [-1,1]){
      prev=null
      for(let j=0;j<=16;j++){
        const t=j/16, w=1-t**2
        const row=ring(j===16?1:40,a=>{
          const x=s*(3.25-1.73*t-1.8*t**3)+w*2.06*cos(a)
          const y=21-(s>0?7.05:6.2)*t+.42*t*w*cos(2*a)
          const z=w*4.02*sin(a)
          const horn=tint(0x200f12,0x63341f,t*.74+.2*sin(4*a))
          return point(v(x,y,z),horn.lerp(colour(0xcca36b),.31*rise(.74,1,t)))
        })
        join(prev,row)
        prev=row
      }
    }
  }
  for(const s of [-1,1]){
    region(1)
    const normal=v(.24,.16,.96*s).normalize()
    const right=v(.96*s,0,-.24).normalize()
    const up=v().crossVectors(normal,right)
    const eye=v(9,105,31.5*s)
    const project=(x,y,d)=>eye.clone().addScaledVector(normal,d*.72)
      .addScaledVector(right,x*.74).addScaledVector(up,y*.73)

    // The swollen brow gradually shrinks into two fine eyelid folds.
    // Contract the skin into the orbit above the narrower lower eyelid.
    const hood=[
      [-24,32,28,-3],[-18,29.2,27.2,-2],[-12,26.8,25,-1],
      [-6,23.5,23,0],[0,21.4,21,1],[4,19.5,19.1,1.6],[6,18,17,1.7],
      [7.4,16.9,15.6,1.6],[7.6,15.6,14,1.4],[7.3,15.1,13.5,1.2],
      [8.3,15.1,13,1.1],[10.1,14.3,12.25,.82],[10.7,13.4,11,.55],
      [10.45,12.9,10.3,.32],[11.15,12.5,9.8,.15],[11.65,12.2,9.45,0],
      [11.25,11.4,8.91,0],[10.2,10.75,8.26,0]
    ]
    prev=null
    const lids=master ? Array.from({length:hood.length*3-2},(_,i)=>i)
      : high ? [0,5,14,20,24,29,33,37,42,45,51] : low ? [0,20,51]:[0,14,23,33,42,51]
    for(const i of lids){
      const k=Math.floor(i/3),f=(i%3)/3
      const [d,w,h,shift]=hood[k].map((x,l)=>mix(x,hood[min(k+1,hood.length-1)][l],f))
      const row=ring(lod(132,24,10,6),a=>{
        const brow=rise(.1,.9,sin(a)), flutter=sin(12*a+i*.08+sin(5*a))
        const ripple=sin(25*a+.24*i+flutter)
        const wavy=(flutter*.37+ripple*.22)*rise(51,26,i)
        const flare=rise(20,0,i)
        const p=project((w+wavy-5*flare)*cos(a),(h+wavy-5*flare)*sin(a)+shift,
          d+wavy*.7+rise(51,24,i)*brow*2.6-flare*(6+brow*5))
        const c=pigment(p)
        c.multiplyScalar((1-.34*bell((i-26)/2)-.31*bell((i-39)/1.35))*(1-.82*rise(41,51,i)))
        c.lerp(colour(0xe3c098),.55*bell((i-43)/1.8))
        c.lerp(colour(0xf9ecd1),.53*rise(.0,-.93,sin(a))*rise(25,45,i))
        if(master && i>8 && i<28 && grain(p.x,p.z,p.y)>.989) nodule(p,normal,.79,c)
        return point(p,c)
      })
      join(prev,row)
      prev=row
    }
    // One flexible horn per eye, with a bent base continuous in colour
    // with the lid and a pale rounded tip.
    prev=null
    const cirrusSteps=lod(30,5,3,1)
    for(let i=0;i<=cirrusSteps;i++){
      const t=i/cirrusSteps
      const h=13.2+(s===1?17:22)*t
      const radius=9.5*(1-t)**1.52+1.16*sin(t*PI)
      const row=ring(i===cirrusSteps?1:lod(38,11,6,4),a=>{
        const r=radius*(1+.11*sin(5*a+2*t)+.06*sin(9*a-2*t))
        const p=project(-s*(1.8+3.3*t*t)+r*cos(a),h,1.2+5.8*t-r*.92*sin(a))
        const c=pigment(p).lerp(colour(0xf1c194),rise(.55,.98,t)*.76)
        return point(p,c)
      })
      join(prev,row)
      prev=row
    }

    // A convex cornea over an iris with fine radial striations. The
    // contracting fibres lead to the undulating edge of the pupil.
    prev=null
    region(1,0,0)
    const cornea=master?Array.from({length:47},(_,i)=>i)
      : high?[0,7,13,19,26,31,32,33,35,39,46]:low?[0,23,32,35,46]:[0,11,25,32,35,46]
    for(const j of cornea){
      const t=j/46, f=clamp(t/.75)
      const row=ring(j===46?1:lod(184,28,12,7),(a,i)=>{
        const u=cos(a),w=sin(a)
        const aperture=(1.58+.69*u*u+.068*cos(8*a)) * (s===1?1:.91)
        const x=mix(12.35,8.58,f)*u*min(1,(1-t)*4)
        const y=mix(9.61,aperture,f)*w*min(1,(1-t)*4)+f*(1.38-.0126*x*x)
        const d=15.95-4.95*((x/12.35)**2+(y/9.61)**2)
        const p=project(x,y,d)
        const spoke=.27*sin(51*a+1.52*f+sin(9*a))+.29*sin(28*a-3.1*f+sin(15*a))+.44*hash(i,7,s)
        const copper=.43+.13*sin(7*a+f*14)+.27*spoke+.08*u
        const pearl=rise(1.8,-2.6,y+.23*sin(7*a))
        const c=tint(0x913d18,0xffbb4a,copper)
        c.lerp(tint(0x89acb2,0xfffbe9,.58+.42*spoke),pearl)
        c.lerp(colour(0xe8fbeb),.46*bell((y+.024*x*x+.75)/1.62))
        c.lerp(colour(0x41271b),.96*rise(.21,.074,t))
        c.lerp(colour(0xffda7e),.25*bell((f-.74)/.071)*(1-pearl))
        c.lerp(colour(0x452e17),.57*bell((t-.716)/.027)*(1-pearl))
        c.lerp(tint(0x03090e,0x23333b,rise(-1.9,2.5,y)*.45),rise(.716,.747,t))
        c.multiplyScalar(.67+.32*rise(8,1,y))
        // Soft reflected waterline and two compact glints, painted into
        // the cornea rather than hovering planes over the eye.
        const shine=bell((x*s+3.4)/1.84)*bell((y-2.64-s*.09*x)/.47)
        const sparkle=bell((x*s+6.8)/.53)*bell((y-1.75)/.45)
        c.lerp(colour(0xb3dedf),.15*bell((y-4+.021*x*x)/1.56))
        c.lerp(colour(0xf8ffef),clamp(1.17*shine+.92*sparkle))
        return point(p,c)
      })
      join(prev,row)
      prev=row
    }
  }
}
