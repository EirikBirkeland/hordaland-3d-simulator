import * as T from '../../../vendor/three/three.module.js'

// Coryphaenoides rupestris. Stations in thousandths of length, measured
// aft from the rostral scute. See research/field/skolest.md for references.
//                          back, abdomen, half breadth
const stations = [
  [0,-5.5,-5.9,.3],[1,-2,-9,5],[3,-.5,-11,9],[5,3,-16,14],
  [8,8,-22,20],[13,13,-27,26],[20,19,-31,32],[31,26,-33,38],
  [43,36,-35,42],[56,42,-40,46],[69,46,-48,48],[89,48,-59,50],
  [109,53,-68,53],[128,60,-73,55],[153,66,-76,55],[177,70,-77,53],
  [203,71,-76,51],[228,69,-72,48],[257,66,-67,44],[281,62,-60,40],
  [308,57,-51,36],[354,50,-36,30],[397,43,-25,24],[452,36,-16,18],
  [523,29,-9.5,13],[610,22,-5,8.5],[706,16,-2.5,5.6],
  [794,12,-1,3.5],[880,9,.5,2.4],[950,6.7,2.7,1.4],[1000,5,4,.38]
]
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
const line=x=>.067+.34*bell((x-201)/119)
function cubic(a,b,c,d,s,t,u){
  const p=(c-a)*s, q=(d-b)*t
  return mix(b,c,smooth(u))+u*(1-u)*mix(p,-q,u)
}
function curve(path,t){
  const last=path.length-1,i=min(last-1,floor(t*last)),u=t*last-i
  const a=path[max(0,i-1)],b=path[i],c=path[i+1],d=path[min(last,i+2)]
  return b.map((v,k)=>cubic(a[k],v,c[k],d[k],i?.5:1,i+1===last?1:.5,u))
}
function hull(x){
  const end=stations.length-1
  let i=0,j=end
  while(j-i>1){
    const k=(i+j)>>1
    if(stations[k][0]<x)i=k
    else j=k
  }
  const a=stations[max(0,i-1)],b=stations[i],c=stations[j],d=stations[min(end,j+1)]
  const h=c[0]-b[0],s=h/(c[0]-a[0]),t=h/(d[0]-b[0]),u=clamp((x-b[0])/h)
  const top=cubic(a[1],b[1],c[1],d[1],s,t,u),bot=cubic(a[2],b[2],c[2],d[2],s,t,u)
  return {top,bot,mid:(top+bot)/2,r:(top-bot)/2,w:cubic(a[3],b[3],c[3],d[3],s,t,u)}
}

// The lachrymal, cheek, gill cover and pectoral girdle are sculpted into
// the hull. The orbit is depressed so the globe can sit inside the skull.
const ex=63,ey=13,rx=22.2,ry=21.2
const orbit=(x,y)=>hypot((x-ex)/rx,(y-ey)/ry)
function relief(x,y,v){
  let d=0
  if(x<240){
    const r=orbit(x,y)
    d+=3.3*bell((r-1.14)*4.1)-7.2*bell(r*1.22)
    d+=2.2*bell((x-25)/18)*bell((y+8)/10)-2.4*bell((x-29)/11)*bell((y-6)/6)
    d+=3.2*bell((x-66)/34)*bell((y+20+(x-54)*.33)/11)
    d-=1.8*bell((x-97)/27)*bell((y-11)/18)
    d+=4.5*bell((x-123-.19*y)/25)*bell((y+10)/41)
    d-=2.6*bell((x-154+.006*(y-10)**2)/8)*bell((y+6)/41)
    d+=3.4*bell((x-178)/16)*bell((y+14)/21)
    d+=2.1*bell((x-75)/57)*bell((v+.62)*8)
    d+=.85*noise(x*.077+26,y*.085)*ramp(197,110,x)
    d*=ramp(1,13,x)
  }
  const trunk=ramp(144,217,x)*ramp(860,349,x)
  return d+trunk*(1.9*bell((v-.47)*4)+1.3*bell((v+.3)*4)-.85*bell((v-line(x))*14))
}
function outer(x,y,h=hull(x)){
  const v=max(-1,min(1,(y-h.mid)/h.r)),w=sqrt(max(0,1-v*v))
  return w*(h.w*(1+.18*v*v*ramp(260,71,x))+w*relief(x,y,v))
}
const lead=tint(0x797271),taupe=tint(0x968878),pewter=tint(0xa59e92)
const bronze=tint(0x796046),iron=tint(0x474149),clay=tint(0x644c46),grey=tint(0x767981)
const shadow=tint(0x201b23),dark=tint(0x09070c),bone=tint(0xc8baa2),chalk=tint(0xeee5d1)
const web=tint(0x413941),ray=tint(0x867c74),lips=tint(0x947563),midnight=tint(0x090f1c)
function pigment(x,y,v,side){
  const head=ramp(196,143,x),r=orbit(x,y)
  const q=x+209*side,front=ramp(0,14,x)*ramp(1,.89,abs(v))
  const broad=mix(noise(x*.059,y*.061+14),noise(q*.039,y*.046+11),front)
  const speck=mix(noise(x*.45,y*.38),noise(q*.36,y*.37),front)
  const warm=mix(noise(x*.2,y*.13),noise(q*.096,y*.121),front)
  const mottling=(.46*broad+.35*warm+.3*speck)*(.68+.43*head)
  const c=blend(lead,taupe,.48-.26*v+.24*broad).lerp(pewter,.3*bell((v+.11)*2.6))
  c.lerp(grey,clamp(.12-warm*.3)).lerp(clay,.21*head+.08*head*warm)
  c.lerp(iron,clamp((-.8*mottling+.06)*(.59+.71*head)))
  c.lerp(bone,clamp((mottling-.12)*(.62+.32*head)))
  c.lerp(shadow,.78*bell((r-.94)*4.5))
  c.lerp(shadow,.73*bell((x-165)/17)*bell((y+7)/22))
  c.lerp(clay,.59*bell((x-176)/21)*bell((y+13)/15))
  c.lerp(iron,.32*ramp(610,1000,x))
  const flap=bell((x-156+.006*(y-4)**2)/7.8)*bell((y+12)/43)
  c.lerp(shadow,.74*flap)
  c.lerp(bronze,.34*bell((x-25)/9)*bell((y-5)/8))
  c.lerp(shadow,.36*bell((x-129)/23)*bell((y+57)/9))
  c.lerp(shadow,.79*ramp(8,21,x)*ramp(88,39,x)*ramp(-.58,-1,v))
  return c.multiplyScalar(1+.16*mottling+.21*speck-.17*head+.08*sin(4*v+.025*x))
}

export function buildGrenadier(detail='high'){
  const master=detail==='master',high=master||detail==='high',low=detail==='low'
  const lod=(a,b,c,d)=>master?d:high?c:low?a:b
  const group=new T.Group()
  group.name='grenadier'
  group.userData.size=.86
  const unit=group.userData.size/1000
  let points=[],colours=[],tri=[]
  function point(x,y,z,c){
    points.push((500-x)*unit,y*unit,z*unit)
    colours.push(clamp(c.r),clamp(c.g),clamp(c.b))
    return points.length/3-1
  }
  function addPart(name,roughness,metalness){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3))
    geometry.setAttribute('glow',new T.Float32BufferAttribute(new Float32Array(points.length/3),1))
    geometry.setIndex(tri)
    geometry.computeVertexNormals()
    const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness})
    const obj=new T.Mesh(geometry,material)
    obj.name='grenadier '+detail+' '+name
    group.add(obj)
    points=[];colours=[];tri=[]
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
  function tube(n,m,fn,paint){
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
      point(x+d*across.x+f*e.x,y+d*across.y+f*e.y,z+d*across.z+f*e.z,paint(t,u))
    },true,true)
    cap(first,m,point(base.x,base.y,base.z,paint(0,0)),false)
    cap(first+n*m,m,point(tip.x,tip.y,tip.z,paint(1,0)),true)
  }

  const rings=[],sections=lod(12,20,48,172)
  for(let i=0;i<stations.length-1;i++){
    const x=stations[i][0],length=stations[i+1][0]-x
    const spacing=lod(90,32,x<180?3:9,x<181?.78:x<520?1.7:3.8)
    const count=Math.ceil(length/spacing)
    for(let k=0;k<count;k++)rings.push(x+length*k/count)
  }
  rings.push(1000)
  let section
  const body=band(rings.length-1,sections,(_,u,i,j)=>{
    const x=rings[i]
    if(!j)section=hull(x)
    const v=sin(tau*u),s=cos(tau*u),side=s<0?-1:1
    const y=section.mid+section.r*v,z=outer(x,y,section)
    const salt=random(i+117,j+23),rough=master?(.12+.14*ramp(176,62,x)):high?.17:.06
    const grain=(salt*.6+noise(x*.31,y*.33)*.59)*rough*ramp(1,13,section.w)
    const c=pigment(x,y,v,side).multiplyScalar(1+salt*(master?.19:.135))
    // The median tubercular scale projects out of the broad snout.
    // Its ridges run fore and aft. The base blends into adjacent skin.
    let scute=0
    if(x<8){
      const seam=bell((x-4.6)*1.04)
      const ridge=.41+.3*sin(tau*u*19+sin(2*tau*u)+.41*x)+.27*noise(tau*u*4,x)
      scute=(.36*ridge+.31*salt)*ramp(0,1.6,x)*ramp(6,2,x)-.21*seam
      c.lerp(bronze,.59*ramp(7,1,x)).lerp(shadow,.26*seam)
      c.lerp(bone,clamp(.11*ridge+.13*salt)*ramp(5,3,x))
    }
    point(x,y+v*(grain+scute),side*z+s*(grain+scute),c)
  },false,true)
  cap(body,sections,point(0,-5.7,0,bronze),true)
  cap(body+(rings.length-1)*sections,sections,point(1000,4.5,0,iron),false)

  // A short recurved spine array on each exposed scale. Use meridian
  // coordinates so scales near the back follow its curvature. The spacing
  // decreases aft and the rows converge onto the lateral line.
  if(high)for(const side of [-1,1]){
    // At swimming distances only the centres and tilted edges are needed.
    const scales=master?194:127
    for(let k=-20;k<=17;k++)for(let i=0;i<scales;i++){
      const seed=k*side+70*side,rnd=random(i,seed),jitter=random(i+353,seed)
      const t=(i+.5+.5*(k&1)+.115*rnd)/scales
      const x=160+837*t*(1.59-.59*t)
      const h=hull(x),angle0=Math.asin(line(x))
      const step=(master?.109:.143)-.017*ramp(250,610,x)
      const angle=angle0+step*(k+.14*jitter)+.014*sin(x*.041+k*.61)+.018*sin(x*.163+k*.27)
      if(abs(angle)>1.48||h.r<3.25||(!master&&(abs(angle)>1.23||h.r<13)))continue
      const a=sin(angle),y=h.mid+h.r*a
      if(x<165-.004*(y-17)**2+5*jitter||x<192&&abs(y+8)<16)continue
      const taper=ramp(3,19,h.r)*ramp(1.49,1.24,abs(angle))
      if(taper<.08)continue
      const size=(1+.12*rnd)*837/194*(1.59-1.18*t)
      const shade=pigment(x,y,a,side).multiplyScalar(1+.089*jitter+.059*rnd)
      const extent=.48+.52*taper,spine=.48*extent*(1+.19*rnd)
      if(!master){
        const w=step*.61,r=.48*taper
        const top=point(x,y+r*a,side*(outer(x,y,h)+r*cos(angle)),shade.clone().multiplyScalar(1.1))
        const border=shade.clone().multiplyScalar(.87)
        for(let j=0;j<6;j++){
          const theta=j*PI/3+.11*random(i+j,seed)
          const X=x+size*(.94*cos(theta)+.16*sin(theta)*a),phi=angle+w*sin(theta)

          const sect=hull(X),Y=sect.mid+sect.r*sin(phi)
          point(X,Y,side*(outer(X,Y,sect)+.11+.14*random(i*6+j,seed)),border)
        }
        cap(top+1,6,top,side>0)
        continue
      }
      const rows=4,columns=4
      const first=band(rows,columns,(u,v,l,m)=>{
        const q=2*v-1,bow=(.44+.56*sin(u*PI))*q
        const sx=x+size*(1.24*(u-.5)-.25*bow*bow+.17*bow*a)
        const phi=angle+step*(bow*.66-.11*u*rnd)
        const b=hull(sx),sy=b.mid+b.r*sin(phi)
        const peak=(1-.85*abs(q))*sin(PI*u*.89)
        const d=extent*(-.12+.29*sin(PI*u)+.39*peak+.097*random(l+i*17,m+seed))
        const light=1+.27*peak-.26*abs(q)-.18*u+.32*random(m+seed,i*5+l)
        const c=blend(shade,bronze,.09+.084*rnd).multiplyScalar(light)
        if(l===3&&m===2)c.lerp(pewter,.23)
        point(sx,sy+d*sin(phi),side*(outer(sx,sy,b)+d*cos(phi)),c)
      },side<0)
      // Three narrow, swept cusps catch grazing light off the wet flank.
      if(taper>.42)for(let m=1;m<=3;m++){
        const root=first+2*5+m,idx=3*root
        const length=size*(.39+.05*random(i+m,seed)),rise=spine*(m===2?1.25:.81)
        const ax=500-points[idx]/unit,ay=points[idx+1]/unit,az=points[idx+2]/unit
        const tip=point(ax+length,ay+rise*a,az+side*rise*cos(angle),shade.clone().multiplyScalar(1.39))
        face(root-1,root,tip,side<0)
        face(root,root+1,tip,side<0)
        face(root-1,tip,root+5,side<0)
        face(root+5,tip,root+1,side<0)
      }
    }
  }


  // Unpaired fins. The second dorsal begins over the first dozen or so
  // anal rays. Its anterior rays stand almost clear of the membrane.
  function fringe(sign){
    const rays=sign>0?159:173,start=sign>0?334:263
    const count=lod(16,41,rays*2,rays*7)
    const anchor=t=>start+(998-start)*t*(1.32-.32*t)
    function sample(t,u,free=false){
      const x=anchor(t),h=hull(x)
      const noiseRay=noise(t*rays,sign+103)
      const length=sign>0?15:26
      const power=length*(1-.62*t)*ramp(1005,902,x)**.42
      const deep=power*(1+.09*sin(14*t)+.126*noiseRay+.063*noise(t*34,sign))*(.42+.58*ramp(0,.052,t))
      const r=u*((free||sign<0)?1:.115+.885*ramp(337,427,x))
      const x1=x+r*min(1000-x,deep*(1.25+.26*t)+5)
      const base=sign>0?h.top:h.bot
      const ribs=cos(tau*rays*t)
      const dip=high?.45*(ribs-1)*u*u*power/length:0
      const y=base+sign*((deep+dip)*r-(high?.92:2.3)*(1-u))
      const z=(.49*sin(14*t+u)+1.75*sin(22*t+1.9*u)+.28*ribs)*u*power/length
      return [x1,y,z]
    }
    band(count,lod(1,3,5,11),(t,u,i,j)=>{
      const ribs=cos(tau*rays*t),tone=random(i,j)
      const c=blend(web,ray,.1+(.25+.11*noise(t*rays+15,sign))*ribs+.14*tone)
      c.lerp(iron,.43*u).lerp(pewter,.16*ramp(.87,1,u)).multiplyScalar(.81+.1*tone+.15*sin(33*t+u))
      point(...sample(t,u),c)
    },sign<0)
    if(high&&sign>0)for(let k=0;k<16;k++){
      tube(lod(1,1,3,8),master?6:3,u=>[...sample(k/rays,u,true),mix(.55,.07,u)],u=>blend(web,ray,.69*u))
    }
  }
  fringe(-1)
  fringe(1)

  // A pleated membrane with oblique rays. Guide points describe its free
  // edge. The filaments continue from that same geometry at the tip.
  function fan(kind,side,rays,outline,base){
    const dorsal=kind===0,pelvic=kind===2
    const phase=kind+side*1.7
    function fin(t,u){
      const [x,y,z]=base(t),[a,b,c]=curve(outline,t)
      const sweep=sin(PI*u),ridge=cos(t*rays*tau)
      const scallop=((ridge-1)*.012+noise(t*rays,side+9)*.032+noise(t*5,side+8)*.027)*u**4
      const w=u+scallop
      const ripple=(dorsal?2.2:2.7)*sweep*sin(6*t+phase)+(.41+.31*sweep)*ridge
      const lift=side*(2.21+4.14*sin(2.6*u+phase))*u
      return [mix(x,a,w)+sweep*(dorsal?-3:-1.5),mix(y,b,w)+sweep*(dorsal?1.5:3.9)+lift,
        mix(z,c,w)*side+ripple+(dorsal?0:side*7*sweep)]
    }
    band(lod(4,rays,rays*4,rays*12),lod(2,5,12,32),(t,u,i,j)=>{
      const phase=t*rays,ridge=cos(phase*tau)
      const streak=noise(phase+21,side+3)
      const c=blend(web,ray,.12+.47*max(0,ridge)**3+.166*streak)
      c.lerp(clay,.32*ramp(.35,0,u)).lerp(shadow,.42*ramp(.66,.92,u))
      c.lerp(pewter,.26*ramp(.94,1,u)).multiplyScalar(1+.121*random(i,j)+.19*streak+.108*cos(135*u+phase))
      point(...fin(t,u),c)
    },dorsal?false:side>0)
    if(master||dorsal||pelvic){
      const shaft=(u,r)=>r*(1-.88*u)
      for(let k=0;k<=(master?rays:0);k++){
        const radius=k===0?(dorsal?1.78:pelvic?1.16:1.07):.53
        tube(lod(2,5,13,30),lod(3,4,6,8),u=>[...fin(k/rays,u*(1+.021*sin(k*6.93+phase)**2)),shaft(u,radius)],(u,v)=>
          blend(web,ray,.38+.23*cos(tau*v)+.21*u+.088*cos(140*u+k)))
      }
    }
    if(pelvic){
      const tip=fin(0,1)
      const filament=[fin(0,.84),tip,[tip[0]+21,tip[1]-7,tip[2]+side*4],
        [tip[0]+48,tip[1]-11,tip[2]-side*3],[tip[0]+67,tip[1]-17,tip[2]-side*11]]
      tube(lod(4,7,16,44),lod(3,4,5,9),t=>[...curve(filament,t),mix(.92,.09,t)],t=>blend(iron,bone,.26+.57*t))
    }
    if(dorsal&&high){
      tube(4,master?11:5,u=>[168.5+4*u,66+8*u,0,1.27*(1-.91*u)],u=>blend(web,ray,u))
    }
    if(dorsal&&master){
      for(let i=2;i<29;i++){
        const t=i/32,[x,y,z]=fin(0,t),r=1.78*(1-.88*t)
        tube(2,5,u=>[x-r*.47-1.41*r*u,y+u*.52*r,z,.52*r*(1-.96*u)],u=>blend(ray,bone,.61*u))
      }
    }
  }
  fan(0,1,10,[[227,145,1],[233,139,1],[243,127,2],[252,111,2],[258,95,1],[259,81,0],[251,71,0]],t=>{
    const x=mix(172,234,t)
    return [x,hull(x).top-3,0]
  })
  for(const side of [-1,1]){
    fan(1,side,17,[[273,1,96],[289,-6,103],[280,-17,101],[260,-31,94],
      [239,-37,86],[214,-35,77],[197,-30,68]],t=>{
      const x=165+13*t+3*sin(t*PI),y=mix(2,-21,t)
      return [x,y,outer(x,y)-2]
    })
    fan(2,side,7,[[239,-109,55],[239,-104,52],[240,-97,49],
      [235,-90,43],[229,-83,35],[217,-77,26]],t=>{
      const x=167+26*t,y=hull(x).bot+6
      return [x,y,outer(x,y)-2]
    })
  }

  // Accessory folds and canals follow the actual cheek surface.
  function fold(side,path,width,depth,shade=iron){
    const n=(path.length-1)*lod(1,2,5,14)
    band(n,lod(2,4,7,14),(t,u,i,j)=>{
      const [x,y]=curve(path,t),[px,py]=curve(path,max(0,t-.002)),[qx,qy]=curve(path,min(1,t+.002))
      const len=hypot(qx-px,qy-py),fade=.04+.96*sin(t*PI)**.54
      const q=2*u-1,off=q*width*fade*(1+.15*noise(t*9,side*3))
      const a=x-off*(qy-py)/len,b=y+off*(qx-px)/len
      const h=hull(a),c=pigment(a,b,(b-h.mid)/h.r,side)
      const ridge=bell((q+.23)*3.1),cut=bell((q-.31)*4.6)
      const salt=random(i,j+side),texture=noise(t*12+side,q*3)
      const fadeOut=ramp(0,.19,t)*ramp(1,.85,t),relief=fade*(.31+.69*fadeOut)
      const d=depth*(ridge+.22*bell((q-.58)*4.8))*relief*(1+.19*texture+.083*salt) +
        (master?.18:.52)-q*q*.69-.38*(1-fadeOut)
      c.lerp(shade,clamp((cut+.14)*relief)).lerp(pewter,.11*ridge*relief)
      point(a,b,side*(outer(a,b,h)+d),c.multiplyScalar(1+.21*salt+.23*texture))
    },side<0)
  }
  for(const side of [-1,1]){
    // Gill slit under a fleshy leading edge, with the bony preopercle
    // turning forward below it. Its flared margin shades the branchial gap.
    const gill=[[103,-59],[122,-62],[143,-53],[154,-37],[157,-14],[155,9],[148,25],[135,31]]
    fold(side,gill,10,4.7,dark)
    if(!low){
      fold(side,[[91,-47],[111,-50],[130,-42],[139,-24],[137,-7],[127,6]],7.1,1.86,shadow)
      fold(side,[[20,-5],[33,-6],[47,-14],[64,-20],[78,-21],[95,-19]],5.9,.84)
      fold(side,[[21,-21],[36,-24],[52,-32],[66,-40],[88,-47],[98,-44]],5.8,2.4,clay)
      fold(side,[[40,30],[58,38],[74,39],[95,34],[114,34],[139,40],[159,34]],4.7,.81)
      fold(side,[[161,1],[165,-9],[171,-19],[187,-23],[195,-21]],5.5,2.8,shadow)
      if(high){
        fold(side,[[94,19],[111,21],[129,17],[137,9],[143,-4]],6.5,1.43)
        fold(side,[[81,-29],[96,-35],[103,-37],[116,-36],[123,-31]],4.3,.72)
        fold(side,[[94,-58],[111,-63],[122,-66],[131,-67],[140,-65]],3.1,1.33)
        for(let k=1;k<5;k++)fold(side,[[105,-56+k],[121,-54+k*2],[137,-44+k*2.1],[146,-33+k*1.9]],1.97,.51)
      }
    }
    if(!low)band(lod(1,57,170,736),lod(1,2,4,8),(t,u,i)=>{
      const x=mix(153,971,t),h=hull(x),s=ramp(1000,447,x)
      const w=2*u-1,y=h.mid+h.r*line(x)+1.28*s*w+.67*s*noise(x*.064,side)
      const c=blend(iron,bone,.19+.55*bell(w*2.9)+.17*cos(2.2*x)+.13*random(i,side))
      if(x<167)c.lerp(pigment(x,y,line(x),side),ramp(167,154,x))
      point(x,y,side*(outer(x,y,h)+s*((high?.47:.92)+.16*cos(tau*w)-.45*w*w)*ramp(152,167,x)),c)
    },side<0)
  }


  // The mouth is a recessed vault, open downward and forward. A separate
  // piece of lower jaw rolls under the chin and tucks into the throat.
  function gape(t,lower=false){
    const x=15+74*t**1.91,h=hull(x),phi=.8*t
    const y=h.mid-h.r*cos(phi),z=outer(x,y,h)
    const gap=(1-t**1.18)
    return lower?[x+8*gap,y-21*gap-2,z*(.92+.08*t)]:[x,y,z]
  }
  const nLip=lod(6,13,32,83)
  for(const side of [-1,1]){
    band(nLip,lod(2,5,10,29),(t,u,i,j)=>{
      const [ax,ay,az]=gape(t),[bx,by,bz]=gape(t,true)
      const arch=sin(PI*u)*(1-t)**.64
      const c=blend(dark,shadow,.27+.25*cos(tau*u)+.09*random(i+side,j))
      point(mix(ax,bx,u)+14*arch,mix(ay,by,u)+2.5*arch,side*(mix(az,bz,u)*(1-.26*arch)),c)
    },side<0)
    band(nLip,lod(3,6,13,31),(t,u,i,j)=>{
      const [x,y,z]=gape(t,true),turn=sin(u*PI)
      const a=mix(x,103+29*t,u*u)+u*6
      const end=hull(109+29*t),target=end.mid-end.r*cos(.84*t)
      const py=mix(y,target,u)-6*sin(PI*sqrt(u))*(1-.63*t)
      const rise=1.43*turn*(1-t)+.67*sin(t*12+.3)*turn
      const pz=mix(z,outer(109+29*t,target),u)+t*(3.8*turn-3.8*u**4)+rise*t
      const c=blend(clay,taupe,.31+.22*cos(u*PI*5.2+1.8*t)+.27*noise(t*11,u*10)+.16*noise(t*26,u*27))
      c.lerp(pigment(a,py,-.79,side),.82*ramp(.4,1,u))
      point(a,py+u**5*3.7+.18*turn*random(i,j),side*pz,c.multiplyScalar(.9+.17*random(i+27*side,j)))
    },side<0)
    // Pliable membrane tapering into the jaw hinge.
    if(high)band(master?18:7,master?16:6,(t,u,i,j)=>{
      const [x,y,z]=gape(.84+.16*t),[a,b,d]=gape(.84+.16*t,true)
      const r=sin(PI*u)
      const X=mix(x,a,u)+4*t, Y=mix(y,b,u)+(1-2*u)*2.9*t
      const raised=.31+.46*noise(u*3,t*6)+r*1.49
      const c=blend(shadow,clay,t*.9+.21*sin(4*u)+.089*random(i,j))
      point(X,Y,side*mix(mix(z,d,u)+raised-1,outer(X,Y)-.57,t*t),c)
    },side<0)
    for(const lower of [false,true]){
      const path=lower?[[3,1,-1],[.5,2.1,-.6],[-1.5,1.3,1.3],[-2,-.7,2.5],[-.5,-2.9,3.7],[1.3,-4,2],[4,-6,-1]]:
        [[1.2,3,-2],[-3,2.7,2.9],[-4,.5,3.2],[-2.5,-1.9,2.4],[-.6,-2.45,1.45],[1,-1.51,.5],[2,.1,-.7]]
      band(nLip,lod(3,6,12,25),(t,u,i,j)=>{
        const [x,y,z]=gape(t,lower),[a,b,d]=curve(path,u)
        const r=(1-.48*t*t+.097*sin(t*28+side*.45*t))*(1-.87*ramp(.87,1,t))
        const c=blend(lips,bone,.42+.28*noise(t*8+side,u*2))
        const inside=lower?ramp(.27,0,u):ramp(.68,1,u)
        c.lerp(shadow,inside).lerp(clay,.29+.42*ramp(.23,.97,t))
        c.multiplyScalar(.88+.095*cos(t*148+u*3)+.14*random(i-8,j+side))
        point(x+r*a,y+r*b,side*(z+t*r*d-1.44*ramp(.92,1,t)),c)
      },side<0)
      if(master)for(let row=0;row<3;row++){
        const count=(lower?24:28)-row*2
        for(let i=0;i<count;i++){
          const t=(i+.42*row+.29+.18*random(i,side))*(lower?.73-.13*row:.73)/count
          const [x,y,z]=gape(t,lower),a=random(i+18*side,row)
          const size=(1.02+.31*a)*(1-.21*row)*(1-.45*t)
          tube(3,5,u=>[x+row*1.1+.61*u*u,y+(lower?1:-1)*(1.51+u*size*1.89),
            side*z*(1-u*.02),size*(.39-.37*u)],u=>blend(clay,chalk,.35+.36*u))
        }
      }
    }
  }
  const barbel=[[33,-55,0,1.9],[32,-60,-.4,1.5],[33,-64,-.6,1.1],[35,-69,0,.8],[38,-73,1.1,.54],[38,-75,1.4,.35]]
  tube(lod(4,8,19,48),lod(4,6,9,14),t=>curve(barbel,t),(u,v)=>blend(clay,bone,.37+.32*u+.18*cos(v*tau)))

  // Recessed nasal rosettes and canals on the face. Individual apertures
  // have a raised folded rim over the dark pit.
  function pit(side,x,y,w,h,k){
    const m=k?lod(6,10,25,48):7,n=k?lod(2,4,7,16):3
    const center=point(x,y,side*(outer(x,y)+.42),k?dark:iron)
    const first=band(n-1,m,(t,u,i,j)=>{
      const q=.44+.75*t,a=tau*u
      const px=x+w*q*(cos(a)+.23*sin(a)),py=y+h*q*(sin(a)+.11*cos(2*a))
      const rim=bell((q-.89)*6),d=rim*(1-.44*cos(a)+.12*sin(3*a))
      const c=blend(k?dark:iron,k?clay:taupe,ramp(.55,.91,q))
      c.lerp(pewter,.26*rim).multiplyScalar(.94+.12*random(i,j))
      point(px,py,side*(outer(px,py)+(k?1.27:.27)*d+.35-.41*t*t),c)
    },side<0,true)
    cap(first,m,center,side>0)
  }
  for(const side of [-1,1]){
    pit(side,29,6,4.7,3.2,true)
    if(high){
      pit(side,21,5.4,1.94,1.56,true)
      band(master?17:6,master?8:3,(t,u,i,j)=>{
        const x=31-5*t+u*1.62,y=7.3-4.9*t+sin(PI*t)*u*1.07
        const c=blend(iron,taupe,.19+.29*u+.23*random(i,j))
        point(x,y,side*(outer(x,y)+.3+1.58*sin(PI*t)+.3*u),c)
      },side<0)
    }
    if(high){
      const pores=[[[14,13],[29,18],[46,29],[60,38],[80,36],[102,30]],
        [[12,-3],[25,-5],[40,-10],[54,-17],[71,-18],[96,-14]],
        [[13,-17],[28,-19],[42,-24],[57,-29],[80,-35],[91,-39]],
        [[103,17],[107,5],[113,-8],[118,-19],[116,-33],[102,-43]]]
      for(const path of pores)for(let i=0;i<14;i+=master?1:2){
        const [x,y]=curve(path,(i+.47)/14),r=.66+.28*random(i,side)
        pit(side,x,y+.82*random(i+51,side),r*1.3,r,false)
      }
      // Coarse scaly skin, including the front of the gill cover.
      for(let i=0;i<(master?3380:480);i++){
        const x=8+75*(1+random(i,side+16)),b=hull(x)
        const v=.91*random(i,side+6),y=b.mid+b.r*v
        if(orbit(x,y)<1.26||hypot(x-27,y-6)<8||x<90&&v<-.66)continue
        const w=(master?.87:1.36)+.62*random(i,side+33),z=outer(x,y,b)
        const c=pigment(x,y,v,side).multiplyScalar(1+.33*random(i,side+25))
        const shade=c.clone().multiplyScalar(.84)
        const start=point(x+.44*w,y,side*(z+.31*w),c)
        for(let j=0;j<5;j++){
          const a=j*tau/5,px=x+1.21*w*cos(a),py=y+w*sin(a)
          point(px,py,side*(outer(px,py)-.09),shade)
        }
        cap(start+1,5,start,side>0)
      }
    }
  }
  addPart('integument',.56,.045)


  // A refractive-looking, near-black dome and a narrow streaked iris.
  // Keep the drawn reflection broad and dim. The sharp highlight is
  // view dependent, generated by the smooth, low-roughness cornea.
  const blue=tint(0x344758),umber=tint(0x553e2b),gold=tint(0xb49461),silver=tint(0xb4b7af)
  const meridians=lod(10,22,56,152)
  const pupilR=.702
  for(const side of [-1,1]){
    const rads=low?[.63,.7,.85,.96,1.15]:[
      ...Array.from({length:lod(1,3,7,18)},(_,i)=>.673*(i+1)/lod(1,3,7,18)),
      .692,.702,.717,.739,.78,.83,.87,.893,.926,.95,.98,1.02,1.067,1.12,1.19,1.27]
    if(master)for(let r=.74;r<1.25;r+=.014)rads.push(r+.0018)
    rads.sort((a,b)=>a-b)
    const center=point(ex,ey,56.2*side,blend(midnight,blue,.136))
    const first=band(rads.length-1,meridians,(_,u,i,j)=>{
      const r=rads[i],a=u*tau,ca=cos(a),sa=sin(a)
      const ridged=.035*sin(5*a+side)+.042*cos(3*a)-.03*ca+.019*noise(u*17,side)
      const q=r+ridged*ramp(.73,1.16,r)
      const A=q*ca,B=q*sa,x=ex+rx*A,y=ey+ry*B
      const h=hull(x),skin=outer(x,y,h)
      const glint=bell((A+.28)/.4)*bell((B-.38+.15*A)/.17)
      const fleck=noise(A*13+side,B*17),cloud=noise(A*3.9,B*3.9+side)
      let z=56.2+4.1*A-5.8*B-8.2*r*r-2.65*r**5
      const socket=bell((r-1.061)*15)*(2.7+sa+.72*sin(5*a)+.24*fleck)+.52*bell((r-1.18)*20)
      const mount=skin+1.5+socket-.34*ramp(1.16,1.28,r)+.22*sin(22*a+r*7)
      z=mix(z,mount-1.58*ramp(1.1,1.26,r),ramp(.72,1.02,r))
      z=max(z,skin+1.32*ramp(1.28,.93,r)-.21)
      const striation=.5*random(j,side)+.29*sin(34*a+r*9)+.24*sin(57*a+r*4.2)
      let c=blend(midnight,blue,.034+.44*glint+.24*bell((B-.25)/.23)+.21*bell((r-.61)*15)+.083*cloud)
      c.lerp(dark,.68*ramp(.59,pupilR,r)).lerp(blue,.46*glint)
      const iris=blend(umber,gold,.34+.22*ca-.24*sa+.23*striation+.29*fleck+.27*cloud)
      iris.lerp(silver,clamp(.29*bell((r-.86+.023*cloud)*19)+.18*sa+.21*fleck))
      iris.multiplyScalar(.69+.26*striation+.24*random(i,j+side))
      c.lerp(iris,ramp(.695,.74,r+.006*striation-.007*fleck+.013*cloud))
      c.lerp(shadow,ramp(.858,.952,r+.018*cloud)).lerp(dark,.58*bell((r-.981)*22))
      const local=pigment(x,y,(y-h.mid)/h.r,side).lerp(bone,.32*bell((r-1.056)*18))
      local.multiplyScalar(.92+.18*random(i,j+side)+.095*sin(a*38+17*r))
      c.lerp(local,ramp(.952,1.073,r+.023*striation-.018*fleck+.024*cloud))
      point(x,y,side*z,c)
    },side<0,true)
    cap(first,meridians,center,side>0)
  }
  addPart('orbits',.16,.072)
  return group
}
