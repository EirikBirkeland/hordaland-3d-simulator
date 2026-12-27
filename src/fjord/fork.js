// A piece of pressed table steel, seated between thumb and curled index finger.
// Local coordinates are millimetres, with the four tips at the origin.
import * as T from '../../vendor/three/three.module.js'
const {sin,cos,PI,min,max,abs}=Math
const {smoothstep}=T.MathUtils
const V=(...xyz)=>new T.Vector3(...xyz)

function makeGrip(day,light){
 const pos=[],index=[],surface=[]
 function rings(rows,n,metal=0,power=1){
  let previous
  for(const [center,right,normal,w,d] of rows){
   const row=pos.length/3
   for(let i=0;i<n;i++){
    const a=2*PI*i/n
    const squircle=x=>Math.sign(x)*Math.pow(abs(x),power)
    const p=center.clone().addScaledVector(right,squircle(cos(a))*w).addScaledVector(normal,squircle(sin(a))*d)
    pos.push(.001*p.x,.001*p.y,.001*p.z)
    surface.push(metal)
    const j=(i+1)%n
    if(previous!==undefined)index.push(previous+i,row+i,previous+j,previous+j,row+i,row+j)
   }
   previous=row
  }
 }
 function steel(points){
  rings(points.map(([y,x,z,w,d])=>[V(x,y,z),V(1,0,0),V(0,0,1),w,d]),24,1,.56)
 }
 steel([[-213,0,-5,.1,.08],[-212,0,-5,5,1],[-209,0,-5,9,1.8],[-202,0,-4,10,1.95],
  [-180,0,-2,8.85,1.96],[-155,0,0,7,1.94],[-128,0,.8,5.6,1.8],[-103,0,1.8,4.65,1.66],
  [-86,0,1.4,4.25,1.57],[-78,0,.6,4.46,1.49],[-73,0,-.45,5,1.44],[-67,0,-2.3,6.65,1.34],
  [-62,0,-3.9,8.75,1.22],[-57,0,-5.2,11,1.09],[-53,0,-5.85,12.4,1.02],[-50,0,-6,12.82,.96],
  [-47,0,-5.98,12.95,.92],[-46.55,0,-5.94,12.87,.04]])
 for(const k of [-1.5,-.5,.5,1.5]){
  const v=abs(k)>1,x=6.48*k
  steel([[-48,x,-5.96,3.24,.92],[-46.5,x,-5.93,3.21,.91],[-45.6,x,-5.87,2.51,.9],
   [-44,x,-5.76,2.08,.89],[-40,x,-5.52,1.97,.87],[-33,x*.998,-5.11,1.87,.83],[-22,x*.981,-4.1,1.76,.81],
   [-12,x*.958,-2.52,1.54,.70],[-5,x*.927,-1.1,1.16,.59],[v?-1.9:-.9,x*.9,-.25,.7,.43],
   [v?-1:0,x*.895,0,.09,.06]])
 }
 // Sweep rounded sections along each flexed finger, then the thumb and cuff.
 function neoprene(points,k=.04,slices=28,aspect=1){
  const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>V(x,y,z)))
  const rows=[]
  let axis=V(0,0,1)
  for(let i=0;i<=slices;i++){
   const u=i/slices,t=u*(points.length-1),j=min(points.length-2,Math.floor(t))
   const n=path.getTangent(u),r=points[j][3]+(t-j)*(points[j+1][3]-points[j][3])
   if(abs(axis.dot(n))>.998)axis=V(1,0,0)
   const side=n.clone().cross(axis).normalize()
   axis=side.clone().cross(n)
   rows.push([path.getPoint(u),side,axis,r*aspect,r])
  }
  rings(rows,20,k,.85)
 }
 neoprene([[2,-133,-17,2],[18,-144,-18,21],[24,-159,-12,30],[31,-182,-11,36],[38,-196,-8,35],[40,-215,-6,31],[36,-225,-4,17]],.09,36,1.15)
 for(let i=0;i<4;i++){
  const y=-132-20*i,s=1-.045*i
  neoprene([[20,y,-23,5],[6,y,-24,11.7*s],[-10,y-1,-23,11.6*s],[-20,y-1,-17,11*s],[-22,y,-6,10*s],[-19,y+1,6,10.1*s],[-11,y+1,11,9.7*s],[-4,y,11,8.8*s],[1,y-1,10,7*s],[4,y-2,8,.3]],.05+i*.012,44)
 }
 neoprene([[47,-187,-6,6],[43,-164,4,21],[37,-145,10,18],[27,-135,13,15],[12,-133,18,13.2],[0,-138,21,12.5],[-7,-142,21,10],[-12,-145,20,6],[-14,-146,19,.4]],.12,42)
 neoprene([[40,-197,-6,19],[44,-213,-5,35],[48,-232,-3,34],[57,-255,-2,36],[75,-300,6,43],[129,-442,40,53],[182,-570,45,55]],.06,52,1.07)
 neoprene([[42,-211,-5,31],[44,-216,-4,37],[48,-230,-3,37.4],[49,-233,-3,31]],.185,12,1.07)
 neoprene([[43,-215,-4,36],[44,-216,-4,37.65],[45,-217,-4,36]],.33,6,1.07)
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('finish',new T.Float32BufferAttribute(surface,1))
 geometry.setIndex(index)
 geometry.computeVertexNormals()
 // The two broad light sources represent the surface and the diver's lamp.
 // Vary reflection by normal to carry the glints around the tine bevels.
 const material=new T.ShaderMaterial({uniforms:{day,light},side:T.DoubleSide,
  vertexShader:`attribute float finish;
   varying vec3 N,P,objectP; varying float metal;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    N=normalMatrix*normal;P=p.xyz;objectP=position;metal=finish;
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`uniform float day,light;
   varying vec3 N,P,objectP; varying float metal;
   float square(float x){return x*x;}
   void main(){
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
    vec3 v=normalize(-P),r=reflect(-v,n);
    float facing=clamp(dot(v,n),0.,1.);
    float top=dot(n,normalize(vec3(-.45,.74,.52)));
    float grain=fract(sin(dot(floor(2300.*objectP),vec3(45.1,19.2,8.77)))*543.4);
    vec3 col;
    if(metal>.6){
     float stripe=exp(-square((r.x+.48*r.y+.37)*10.))+exp(-square((r.x+.48*r.y-.75)*17.));
     float shade=.105+.45*smoothstep(-.53,.73,r.y)+.23*pow(facing,3.)-.22*exp(-square((r.y+.22)*9.));
     float scuff=sin(objectP.x*14424.+2.1*sin(objectP.y*390.));
     col=mix(vec3(.16,.22,.21),vec3(.67,.93,1.),smoothstep(-.72,.65,r.y))*shade;
     col+=vec3(.76,.95,1.)*(.64*stripe+.22*pow(1.-facing,2.)+.038*scuff+.053*grain);
    }else{
     float rim=pow(1.-facing,3.);
     float panel=.84+.29*grain+.03*sin(objectP.y*6192.);
     col=vec3(.47,.68,.75)*(.022+metal*.26)*panel*(.36+max(top,0.));
     col+=vec3(.18,.39,.46)*(.23*rim+.13*pow(max(0.,top),12.));
    }
    col*=.18+.69*day+.22*light;
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`})
 const mesh=new T.Mesh(geometry,material)
 mesh.name='Diver · fork'
 mesh.visible=false
 return mesh
}

const reach=.91
export function fork(camera,uniforms){
 const grip=makeGrip(uniforms.day,uniforms.beam)
 camera.add(grip)
 let equipped=false,stroke=null,raised=0
 const hit=V(),home=V(),axis=V(),side=V(),forward=V(),aim=V(),start=V(),target=V()
 const basis=new T.Matrix4(),inverse=new T.Matrix4(),face=V(0,0,1)
 function equip(active,t){
  equipped=active
  grip.visible=active
  raised=t
  stroke=null
 }
 function use(t,ray,life,ground){
  if(!equipped||stroke&&t-stroke.t<.84)return
  const eye=camera.position
  // Raycast the visible shell, stopping at nearer rocks. Ignore distant clicks.
  const a=life.pick(ray,hit)
  const dist=a?eye.distanceTo(hit):Infinity
  let limit=min(reach,dist)
  limit=ground.caverns?.limit(ray.ray,limit)??limit
  for(let i=.04;i<limit;i+=.02){
   const q=ray.ray.at(i,aim)
   if(q.y<(ground.swimBed??ground.bed)(q.x,q.z)-.005){limit=i;break}
  }
  const possible=a?.id==='lobster'&&dist<=limit&&dist>.115
  const response=possible?life.sim.challenge(a,eye,t):null
  start.copy(grip.position)
  if(response){
   target.copy(hit).applyMatrix4(inverse.copy(a.mat).invert())
  }else{
   ray.ray.at(max(.105,min(.62,limit-.023)),target)
   camera.worldToLocal(target)
  }
  stroke={t,response,a:response?a:null}
  return response
 }
 function update(t){
  if(!equipped)return
  const u=stroke?t-stroke.t:1
  const parry=stroke?.response==='parry',s=min(1,camera.aspect/1.22)
  const rise=smoothstep(t-raised,0,.47)
  home.set(.153*s+.004*sin(1.98*t),-.047+.004*sin(1.71*t)-.28*(1-rise),-.409-.007*cos(1.25*t))
  const out=smoothstep(u,0,.318),back=smoothstep(u,parry?.425:.36,.84)
  const force=parry?smoothstep(u,.27,.41)*(1-smoothstep(u,.41,.79)):0
  if(stroke&&u<.84){
   const a=stroke.a
   aim.copy(target)
   if(a){
    if(parry){
     // Meet the crusher at the end of its forward sweep.
     aim.lerp(forward.set(.865,.344,.125).multiplyScalar(a.size),smoothstep(u,.055,.295))
    }
    aim.applyMatrix4(a.mat).applyMatrix4(camera.matrixWorldInverse)
    if(aim.length()>reach+.08||aim.z>-.09)aim.copy(home)
    else aim.setLength(max(.09,aim.length()-.009))
   }
   grip.position.lerpVectors(start,aim,out).lerp(home,back)
   grip.position.y+=.028*sin(PI*out)+.027*sin(PI*back)+.042*force
   grip.position.x+=.035*force
  }else{
   stroke=null
   grip.position.copy(home)
  }
  const p=grip.position
  axis.set(p.x-.33*s,p.y+.328,p.z+.218).normalize()
  if(axis.z>.04)axis.z=.04
  axis.normalize()
  side.crossVectors(axis,face).normalize()
  forward.crossVectors(side,axis)
  basis.makeBasis(side,axis,forward)
  grip.quaternion.setFromRotationMatrix(basis)
  grip.rotateY(-.38+.073*sin(1.37*t)+.34*force)
 }
 return {equip,use,update,get equipped(){return equipped}}
}
