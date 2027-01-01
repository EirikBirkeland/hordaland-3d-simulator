// Hand-built domestic shorthair, local metres. +Z points from hips towards nose.
import * as T from '../../vendor/three/three.module.js'
const {sin,cos,PI,abs,max,min,sqrt}=Math,tau=2*PI,vec=(...p)=>new T.Vector3(...p)
const C=s=>new T.Color(s),mix=(a,b,k)=>a+(b-a)*k,clip=x=>min(1,max(0,x)),ease=x=>clip(x)**2*(3-2*clip(x))
export function marmalade(){
 const root=new T.Group()
 root.name='Marmalade · Bjørnsons gate'
 const ginger='#db792f',apricot='#f3a549',rust='#973f1d',cream='#fff1d3',ivory='#fff8e7'
 const mats=new Map()
 function part(parent,geom,tint){
  if(!mats.has(tint))mats.set(tint,new T.MeshStandardMaterial({color:tint||0xffffff,vertexColors:!tint,roughness:.81,side:!tint?T.DoubleSide:T.FrontSide}))
  const m=new T.Mesh(geom,mats.get(tint))
  parent.add(m);m.receiveShadow=true;m.frustumCulled=false;return m
 }
 function joint(parent,x=0,y=0,z=0){const m=new T.Group();parent.add(m);m.position.set(x,y,z);return m}
 const ball=new T.SphereGeometry(1,24,16)
 function oval(parent,x,y,z,a,b,c,tint){
  const m=part(parent,ball,tint);m.position.set(x,y,z);m.scale.set(a,b,c);return m
 }
 function strand(parent,pts,r,color){
  return part(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>vec(...v))),10,r,6,false),color)
 }
 // Spline loft. Cross sections overlap only at the shoulder and hip sockets.
 function loft(parent,knots,coat,M=20,S=3){
  const geom=new T.BufferGeometry(),I=[],length=(knots.length-1)*S
  const A=new Float32Array((length+1)*M*3),B=new Float32Array(A.length)
  geom.setAttribute('position',new T.BufferAttribute(A,3));geom.setAttribute('color',new T.BufferAttribute(B,3))
  for(let i=0;i<length;i++)for(let j=0;j<M;j++){
   const a=i*M+j,b=i*M+(j+1)%M;I.push(a,b,a+M,b,b+M,a+M)
  }
  geom.setIndex(I)
  const mesh=part(parent,geom,null)
  let painted=false
  function fit(P){
   const prev=vec(1,0,0),d=vec(),r=vec(),u=vec()
   const path=[]
   for(let i=0;i<=length;i++){
    const k=min(P.length-2,Math.floor(i/S)),t=i/S-k
    path.push(P[k].map((b,h)=>{
     const a=(P[k-1]||P[k])[h],c=P[k+1][h],e=(P[k+2]||P[k+1])[h]
     return b+.5*t*(c-a+t*(2*a-5*b+4*c-e+t*(3*(b-c)+e-a)))
    }))
   }
   for(let i=0;i<=length;i++){
    const p=path[i],a=path[max(0,i-1)],b=path[min(length,i+1)]
    d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    r.copy(prev).addScaledVector(d,-d.dot(prev)).normalize();prev.copy(r)
    u.crossVectors(d,r)
    for(let j=0;j<M;j++){
     const ang=tau*j/M,c=cos(ang),v=sin(ang),k=(i*M+j)*3
     const x=c*max(.0001,p[3]),y=v*max(.0001,p[4])
     A[k]=p[0]+x*r.x+y*u.x;A[k+1]=p[1]+x*r.y+y*u.y;A[k+2]=p[2]+x*r.z+y*u.z
     if(!painted){
      const col=coat(i/length,c,v,p,ang)
      col.multiplyScalar(.965+.07*(.5+.5*sin(837.1*j+i*73.2))).toArray(B,k)
     }
    }
   }
   geom.attributes.position.needsUpdate=true;geom.computeVertexNormals();painted=true
  }
  fit(knots)
  return {fit,mesh}
 }
 const spine=[
  [0,.213,-.227,0,0],[0,.214,-.212,.053,.054],[0,.218,-.17,.079,.079],[0,.213,-.116,.078,.079],
  [0,.208,-.044,.068,.074],[0,.202,.028,.072,.084],[0,.204,.097,.078,.093],[0,.216,.148,.073,.085],
  [0,.236,.182,.062,.073],[0,.261,.211,.055,.056],[0,.276,.235,.047,.042],[0,.288,.254,.001,.001]]
 const body=loft(root,spine,(t,c,v,p)=>{
  const streak=sin(55*t+v*2.36+.7*sin(27*t)-abs(c)*2.55+.55*c)
  const bar=ease((streak-.31)*2.25)*ease((v+.6+sin(t*73)*.21)*1.9)
  return C(apricot).lerp(C(ginger),ease((v+.76)*.88)).lerp(C(rust),max(bar*.86,ease((v-.73)*3)*.72)).lerp(C(cream),ease((-v-.65+t**7)*4))
 },60,9)
 const head=joint(root,0,.29,.239)
 oval(head,0,0,0,.078,.072,.069,ginger)
 oval(head,0,-.024,.017,.077,.052,.061,apricot)
 oval(head,0,-.04,.046,.051,.037,.042,cream)
 const headSpot=oval(head,0,-.005,.061,.014,.041,.014,cream);headSpot.rotation.x=.03
 for(let j=-2;j<=2;j++){
  const x=j*.017
  strand(head,[[x,.033,.059-abs(x)*.25],[x*.8,.061,.034],[x*.92,.069,-.004],[x*.95,.048,-.047],[x*.86,.008,-.066+abs(x)*.18]],j===0?.0047:.004,rust)
 }
 const ears=[],eyes=[]
 for(const side of [-1,1]){
  const ear=joint(head,side*.047,.038,-.015);ears.push([ear,side])
  loft(ear,[[0,-.015,0,.034,.025],[.003*side,.013,0,.034,.020],[.013*side,.047,-.006,.020,.013],[.019*side,.071,-.006,.008,.006],[.019*side,.076,-.006,.0003,.0003]],
    (t,c,back)=>{const v=-back;return C(ginger).lerp(C('#6f2c17'),ease((t-.58)*2)).lerp(C('#f4a59a'),ease((v-.44)*6)*ease((.93-t)*6)).lerp(C(cream),ease((v-.32)*8)*ease((.58-v)*9)*ease((.9-t)*5))},28,5)
  oval(head,side*.023,-.032,.065,.031,.022,.026,ivory)
  const eye=joint(head,.034*side,.003,.059);eye.rotation.y=.48*side;eye.rotation.z=.16*side
  eyes.push(eye)
  oval(eye,0,0,0,.021,.018,.009,'#432215')
  oval(eye,0,-.001,.001,.018,.015,.01,'#9cb060')
  oval(eye,0,-.0005,.008,.008,.014,.006,'#161a20')
  oval(eye,-.004,.0055,.014,.0036,.0036,.002,'#ffffff')
  oval(eye,.005,.0005,.014,.0016,.0016,.001,'#fffefa')
  oval(head,side*.036,.027,.051,.018,.006,.007,cream).rotation.z=side*.32
  for(let j=0;j<3;j++){
   const y=.015-j*.017
   strand(head,[[side*.066,y-.013,.035],[side*.075,y-.01,.01],[side*.074,y,-.015],[side*.064,y+.015,-.034]],.0037,rust)
   strand(head,[[side*.04,-.03-.007*j,.083],[side*.075,-.024-.01*j,.102],[side*(.131-.008*j),-.024-.017*j,.098]],.00064,ivory)
   oval(head,side*(.031+.003*j),-.028-j*.006,.089-.001*j,.0013,.00125,.0012,'#57392b')
  }
  strand(head,[[0,-.037,.087],[.011*side,-.044,.088],[.021*side,-.043,.087]],.0014,'#65382c')
 }
 oval(head,0,-.023,.091,.013,.008,.006,'#c87569')
 strand(head,[[0,-.024,.094],[0,-.031,.091],[0,-.037,.087]],.0013,'#673430')
 const collar=joint(root)
 const band=part(collar,new T.TorusGeometry(.065,.009,10,44),'#007f7b')
 band.scale.y=1.08
 for(const q of [-1,1])part(collar,new T.TorusGeometry(.072,.0014,6,44),'#69e0c8').position.z=.004*q
 const bell=oval(collar,0,-.087,.006,.013,.014,.012,'#f8bd48')
 bell.material.metalness=.39;bell.material.roughness=.27
 const legs=[]
 for(const rear of [false,true])for(const side of [-1,1]){
  const calc=(phase,lift,z,y,sway)=>{
   const x=side*(rear?.046:.043)
   const first=rear?-.15:.13
   const a=first+.042*phase
   const K=rear?-.079+.064*phase:.092+.066*phase
   const hock=rear?z-.071-.032*phase:z-.026
   return [[x+sway,.267,a,.006,.01],[x+sway,.236,a,.039,.061],[x+sway,.188,a+.006,.037,.054],[x,.142+lift*.44,K,.03,rear?.04:.03],
    [x,.109+lift*.65,mix(K,hock,.49),.022,.024],[x,.075+lift*.93,hock,.0175,.021],
    [x,.041+lift+y,mix(hock,z,.59),.014,.016],[x,.022+lift+y,z-.01,.015,.014],[x,.016+lift+y,z,.01,.011]]
  }
  const leg=loft(root,calc(0,0,rear?-.15:.135,0,0),(t,c,v)=>{
   const st=ease((sin(t*47+c*1.35+side)-.14)*2.2)
   return C(ginger).lerp(C(rust),st*.74).lerp(C(cream),ease((t-(rear?.62:.72)+.02*side+.028*v)*19))
  },24,5)
  const paw=joint(root)
  oval(paw,0,.015,0,.021,.015,.03,cream)
  for(const j of [-1,0,1])oval(paw,j*.011,.010,.015-.004*abs(j),.009,.010,.017,ivory)
  legs.push({paw,leg,side,rear,calc})
 }
 function arc(t,b,sway){
  let x=sway,y=.238+b,z=-.185
  const p=[[x,y,z,.019,.019]]
  for(let i=1;i<=22;i++){
   const k=i/22,a=.46+1.15*ease(k*2)+.18*sin(k*5-1.2*t)-1.14*ease((k-.69)*3.2)+.3*sin(t*.87)
   const roll=.55*sin(2.45*t-3*k)+.25*sin(1.52*t+2.4*k)
   x+=.018*sin(roll)*sin(a);y+=.018*sin(a)*cos(roll);z-=.018*cos(a)
   const r=.021-.007*k+.003*sin(k*PI)
   p.push([x,y,z,r,r])
  }
  p.push([x,y+.007,z-.009,.01,.01],[x,y+.011,z-.016,0,0])
  return p
 }
 const tail=loft(root,arc(0,0,0),(t,c,v)=>C('#eda047').lerp(C('#93411f'),.92*ease((sin(50*t+c*.32)+.28)*2.7)).lerp(C(cream),ease((t-.817)*29)),22,4)

 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const g=canvas.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64)
 for(const [s,a]of [[0,.67],[.45,.44],[.81,.1],[1,0]])gr.addColorStop(s,'rgba(5,2,2,'+a+')')
 g.fillStyle=gr;g.fillRect(0,0,128,128)
 const texture=new T.CanvasTexture(canvas)
 function shadow(x,z,alpha){
  const m=new T.Mesh(new T.PlaneGeometry(x,z),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:alpha,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  root.add(m);m.rotation.x=-PI/2;return m
 }
 const shadowBody=shadow(.37,.77,.94), cast=shadow(.29,.71,.75)
 for(const foot of legs)foot.shadow=shadow(.094,.135,1)
 function pose(time,distance,walk=1,gaze=0,ground=()=>0){
  const phase=distance/.69,s=tau*phase,w=walk,t=time
  const sway=.012*sin(s+.3)*w,b=.0064*cos(s*2+.28)*w+.0019*sin(3.1*t)
  body.fit(spine.map(([x,y,z,a,h],i)=>[x-sway*sin(z*8.7),y+b+.003*sin(z*10+s)*w,z,a,h]))
  tail.fit(arc(t,b,sway))
  head.position.set(-sway,.296+.004*cos(s*2-.65)*w+.005*sin(2.4*t),.234+.006*sin(s*2)*w)
  head.rotation.order='YXZ';head.rotation.y=gaze+.07*sin(.97*t)+.027*sin(2.21*t)
  head.rotation.x=-.035+.056*sin(t*1.62)-.045*cos(s*2+.16)*w
  head.rotation.z=.039*sin(.9*t)+sway*3
  collar.position.set(-sway,.251+b,.187);collar.rotation.x=-.54
  bell.position.x=.016*sin(s+.4)*w
  ears.forEach(([ear,side])=>{ear.rotation.y=.23*side+.47*side*ease((sin(t*2.67+side*1.82)-.91)*13);ear.rotation.z=-side*(.095+.056*cos(t*3.1+side))})
  for(const eye of eyes)eye.scale.y=1-.962*ease((sin(t*1.48+.4)-.992)*125)
  shadowBody.position.y=.019+ground(0,0)
  const angle=root.rotation.y,side=.128*cos(angle)+.101*sin(angle),along=.128*sin(angle)-.101*cos(angle)
  cast.position.set(side,.016+ground(along,side),along)
  for(const m of [cast,shadowBody,...legs.map(a=>a.shadow)])m.rotation.y=-Math.atan((ground(0,.08)-ground(0,-.08))/.16)

  for(const {rear,side,leg,paw,calc,shadow} of legs){
   const u=(phase+(side===1?.5:0)+(rear?.79:0))%1
   const stance=.544,k=clip((u-stance)/(1-stance)),stride=w*(.5*stance-u+ease(k))
   const lift=w*.055*sin(k*PI)**1.55
   const z=(rear?-.145:.136)+.69*stride,x=side*(rear?.046:.043),y=ground(z,x)
   paw.position.set(x,y+lift,z);paw.rotation.x=sin(k*tau)*.45*w
   leg.fit(calc(stride*3.65,lift,z,y,rear?sway:-sway))
   shadow.position.set(x,y+.009,z);shadow.material.opacity=.94-lift*14
  }
 }
 pose(0,0,0)
 return {root,pose}
}
