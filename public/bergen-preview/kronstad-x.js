import {bergenURL} from './assets.js'
// Kronstad X, OSM 507893944. Local shop positions 11027127009, 12297633731
// and 14100594101. The shop fittings are illustrative. Two local street
// probes supply the view-dependent glass without a second scene render.
import * as T from '../../vendor/three/three.module.js'
export function shopSign(g,i){
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const text=(t,font,c,x,y,w)=>{
  g.save();g.textAlign='center';g.textBaseline='middle';g.translate(x,y);g.font=font
  g.fillStyle=c;g.scale(w/g.measureText(t).width,1);g.fillText(t,0,0);g.restore()
 }
 g.save()
 if(i===3){
  rect('#161f20',0,0,1024,144)
  g.lineJoin='round'
  g.save();g.translate(62,12)
  const path=new Path2D('M0 0H56V41L111 0H182L107 55L182 119H109L56 72V119H0Z M194 0H251V119H194Z M264 0H321L346 71L374 0H433L459 71L485 0H540L494 119H428L403 55L379 119H311Z M552 0H610V119H552Z')
  g.strokeStyle='#102819';g.lineWidth=15;g.stroke(path)
  g.strokeStyle='#eaffcf';g.lineWidth=7;g.stroke(path)
  g.fillStyle='#83d517';g.fill(path)
  g.restore()
  text('mini','900 65px sans-serif','#bde934',824,42,225)
  text('pris','900 65px sans-serif','#bde934',824,98,218)
 }else if(i===4){
  rect('#f6fbf6',0,0,1024,144)
  text('Apotek','bold 110px sans-serif','#00635e',453,76,642)
  rect('#00a48f',812,11,122,122)
  text('1','bold 106px sans-serif','#f1fff8',870,80,60)
 }else{
  rect('#302a27',0,0,1024,144)
  text('GODT BRØD','bold 85px serif','#fff8df',512,60,773)
  text('Ø K O L O G I S K   B A K E V E R K S T E D','bold 23px sans-serif','#e9cc96',513,116,625)
 }
 g.restore()
}
function interiors(){
 const a=document.createElement('canvas')
 a.width=2048;a.height=2048
 const g=a.getContext('2d')
 let seed=914
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const pick=list=>list[Math.floor(rand()*list.length)]
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const label=(c,x,y,t,font='bold 36px sans-serif')=>{g.fillStyle=c;g.font=font;g.fillText(t,x,y)}
 // Each shop runs across several consecutive panes with a continuous perspective.
 for(let j=0;j<4;j++){
  g.save();g.translate(0,j*512);g.beginPath();g.rect(0,0,2048,512);g.clip()
  const clinic=j===1,baker=j===2,office=j===3
  let grad=g.createLinearGradient(0,0,0,512)
  grad.addColorStop(0,'#18242b');grad.addColorStop(.4,['#42564b','#bdd5cd','#694538','#4e6772'][j]);grad.addColorStop(1,'#20292e')
  rect(grad,0,0,2048,512)
  for(let i=0;i<3;i++)for(let h=-1;h<7;h++){
   const x=(h*362+50)*(1-i*.11)+115*i
   rect('#142228',x-3,17+i*48,217-i*29,12)
   g.shadowColor=baker?'#f9b965':'#f9ffea';g.shadowBlur=14
   rect(baker?'#ffe0a4':'#f3fff7',x,20+i*48,211-i*29,5)
   g.shadowBlur=0
  }
  if(office){
   for(let k=0;k<12;k++){
    const x=k*179
    if(k%3===0)rect('#1d363f',x,0,18,510)
    rect('#31464b',x,335,170,29);rect('#13272d',x+26,256,88,62)
    rect('#596c6b',x+64,318,7,22)
    const v=pick([24,24,70,149,288,362])
    rect('#c0c9be60',x,0,177,v)
    for(let l=0;l<v;l+=9)rect('#a2b7b5',x,l,175,2)
   }
  }else if(baker){
   for(let x=0;x<2048;x+=13)rect('#ac754c',x,150,8,350)
   for(let i=0;i<7;i++){
    const x=30+i*296
    rect('#2e2827',x,167,270,156)
    for(let k=0;k<12;k++){
     const u=x+9+k*21
     g.save();g.translate(u,298);g.rotate(rand()*.24-.12)
     g.fillStyle=pick(['#c77d39','#ffb44f','#f9d287']);g.beginPath();g.ellipse(0,-47,9,34+rand()*22,0,0,Math.PI*2);g.fill()
     for(let y=-76;y<-22;y+=16)rect('#ffe3a6',-6,y,11,3)
     g.restore()
    }
    rect('#bd8758',x,286,270,36);rect('#30221e',x,318,270,7)
    rect('#30221e',x+142,0,4,179);rect('#ba7632',x+116,166,56,21)
    rect('#ffe69b',x+114,186,60,5)
   }
   rect('#3d2c26',0,351,2048,17)
  }else{
   const colours=clinic?['#ede8e1','#96cbbb','#d4e8e6','#e4c8d0','#a2c4cc']:['#f6cb73','#a33f32','#72a54f','#b4b881','#d2713e','#c33d26','#ffeecc']
   for(let k=0;k<6;k++){
    const x=k*349
    rect(clinic?'#297e74':'#325324',x,147,328,56)
    label('#f4fff4',x+22,188,clinic?['Hudpleie','Helse','Velvære'][k%3]:['Frukt og grønt','Bakeri','Meieri'][k%3])
    for(let r=0;r<5;r++){
      const y=250+47*r
      rect('#192721',x,y-43,327,47)
      for(let q=x+1;q<x+304;){
       const width=13+rand()*17,h=23+19*rand()
       rect(pick(colours),q,y-h,width,h)
       rect('#ffffffae',q+1,y-h+5,width-2,4)
       rect('#212b312f',q+width-5,y-h,5,h)
       q+=width+3
      }
      rect(clinic?'#bad2d3':'#869486',x,y,327,6)
    }
   }
  }
  rect('#14242ecc',0,478,2048,38)
  g.restore()
 }
 const tex=new T.CanvasTexture(a);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
 return tex
}
export function curtain(root){
 const atlas=interiors()
 const back=[],uv=[],front=[],face=[],probe=[]
 for(const a of [0,1])probe.push(new T.TextureLoader().load(bergenURL(a?'kronstad-corner.jpg':'kronstad-tram.jpg','image/jpeg'),t=>{
  t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.needsUpdate=true
 }))
 function bay(wall,i,u,y,h,w,k,office){
  const {point,box}=wall
  const row=office?3:i===30?(u<21?0:u<38?1:2):i===31||i===32?2:0
  const d=office?.211:-.235,inner=office?-.46:-1.13
  const section=office?8:11,idx=(k+(office&&y>36?4:0)+(i<30?i*3:0))%section
  const a=u-w/2,b=u+w/2,top=y+h
  const ink=0x192733
  for(const j of [0,1,2,0,2,3]){
   const right=j===1||j===2,x=right?b:a,z=j>1?top:y
   back.push(...point(x,z,inner))
   uv.push(.003+.994*(idx+Number(right))/section,1-(row+(j>1?.009:.991))/4)
   front.push(...point(x,z,d));face.push(i>=30?0:1,office?.66:i<30?.76:.47)
  }
  if(k===0||k%section===0)box(ink,a,y,top,.072,d,d-inner+.03)
  if(k%4===0){
    box(0x1e323b,a+.09,y+.05,top-.06,.11,d-.19,.15)
    box(0xedeee0,u,top-.34,top-.312,.71*w,d-.23,.18)
  }
  if(!office){
   box(0x233439,u,y+.04,y+.137,w,d+.026,.18)
   box(0x15252b,u,top-.14,top,w,d+.026,.12)
  }
 }
 function finish(){
  const geo=(p,q,name)=>{
    const a=new T.BufferGeometry()
    a.setAttribute('position',new T.Float32BufferAttribute(p,3))
    a.setAttribute(name,new T.Float32BufferAttribute(q,2))
    a.computeVertexNormals()
    return a
  }
  const material=new T.MeshBasicMaterial({map:atlas,color:0xced7d9,side:T.DoubleSide})
  const rooms=new T.Mesh(geo(back,uv,'uv'),material)
  rooms.name='Kronstad X · recessed shops and offices';rooms.userData.batched=true
  const glass=new T.ShaderMaterial({
   uniforms:{street:{value:probe[0]},corner:{value:probe[1]}},
   transparent:true,depthWrite:false,side:T.FrontSide,
   vertexShader:`
   attribute vec2 panel;
   varying vec3 eye, n, pos;
   varying vec2 type;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    eye=(cameraPosition-world.xyz)*mat3(modelMatrix);
    n=normal; pos=position;type=panel;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
   fragmentShader:`
   varying vec3 eye, n, pos;
   varying vec2 type;
   uniform sampler2D street,corner;
   void main(){
    vec3 v=normalize(eye),normal=normalize(n);
    vec3 dir=reflect(-v,normal);
    vec3 origin=mix(vec3(181.45,31.05,1478.),vec3(183.5,31.37,1448.2),type.x);
    dir=normalize(dir+(pos-origin)*.021);
    vec2 coord=vec2(atan(dir.z,dir.x)/6.2831853,asin(clamp(dir.y,-1.,1.))/3.14159265)+.5;
    vec3 image=type.x>.5?texture2D(corner,coord).rgb:texture2D(street,coord).rgb;
    float f=pow(1.-max(dot(v,normal),0.),3.);
    vec3 tint=mix(vec3(.66,.83,.87),vec3(.9,.96,1.),f);
    gl_FragColor=vec4(tint*image+vec3(.008,.018,.028),min(.92,type.y+f*.43));
    #include <colorspace_fragment>
   }`
  })
  const panels=new T.Mesh(geo(front,face,'panel'),glass)
  panels.name='Kronstad X · tram and corner reflections';panels.renderOrder=1
  root.add(rooms,panels)
 }
 return {bay,finish}
}
