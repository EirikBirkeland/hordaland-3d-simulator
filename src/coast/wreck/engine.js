import * as T from '../../../vendor/three/three.module.js'
import {deck,random} from './common.js'

const {sin,cos,PI}=Math
const rust=0x845a3d,scale=0x674837,iron=0x45423b,edge=0xa38259,oxide=0x557361

// An interpretation of what might survive above the engine casing.
// The dark sill closes the skylight at deck level. No below-deck space.
export function engine(w){
 const cx=26.1
 w.box([cx,3.746,0],[3.49,.06,1.92],iron)
 w.box([cx,3.794,0],[3.37,.05,1.79],0x1d2422)
 w.tube([24.35,4.55,0],[27.85,4.55,0],.06,edge,false,10)
 for(const side of [-1,1]){
  const x=cx+side*1.69
  w.box([cx,3.954,.87*side],[3.4,.398,.064],scale)
  w.box([cx,4.143,.87*side],[3.45,.042,.12],rust)
  w.box([x,3.949,0],[.068,.41,1.76],iron)
  const end=new T.BufferGeometry()
  end.setAttribute('position',new T.Float32BufferAttribute([
   x,4.137,-.89, x,4.137,.89, x,4.55,0
  ],3))
  end.computeVertexNormals()
  w.add(end,rust)
  for(const s of [-1,1])
   w.tube([x,4.55,0],[x,4.14,.9*s],.036,scale)
  for(let i=0;i<=4;i++){
   const station=cx+(i-2)*.84
   w.box([station,3.953,.906*side],[.058,.385,.032],rust)
   if(i>0&&i<4)w.tube([station,4.53,0],[station,4.13,.87*side],.032,iron)
   for(const y of [3.83,4.067])
    w.tube([station,y,.92*side],[station,y,.939*side],.017,edge,true,6)
  }
  // An entire light has torn off on the starboard side. Others have
  // jammed at different angles, supported by rigid stays at the ends.
  const pitches=side>0?[.45,-.49,.28,.45]:[.09,.45,null,-.19]
  pitches.forEach((a,i)=>{
   if(a===null)return
   const x=cx+(i-1.5)*.84
   const pt=(dx,d,h=0)=>[x+dx,4.58-d*sin(a)+h*cos(a),side*(.04+d*cos(a)+h*sin(a))]
   const frame=(dx,d,width,length,tint)=>w.box(pt(dx,d),[width,dx?.057:.066,length],tint,false,[side*a,0,0])
   for(const s of [-1,1]){
    frame(.369*s,.46,.059,.901,scale)
    w.tube(pt(.27*s,.003),pt(.15*s,.003),.043,oxide,true,8)
   }
   frame(0,.039,.687,.063,rust)
   frame(0,.879,.687,.063,i===0?edge:rust)
   if(a<.44)w.tube([x-.391,4.146,.865*side],pt(-.39,.715),.014,oxide)
   // Broken panes retained under the iron glazing bars.
   const shard=(...points)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([dx,d])=>pt(dx,d,-.009)),3))
    g.computeVertexNormals()
    w.add(g,0x4c6060)
   }
   if(i===0||i===3){
    shard([-.35,.063],[.32,.063],[-.29,.19])
    shard([-.35,.063],[-.29,.19],[-.35,.556])
    if(side<0)shard([.35,.855],[.35,.22],[-.068,.855])
   }
   for(let j=-2;j<=2;j++){
    if(i===1&&j===1)continue
    const dx=.132*j
    const bow=i===1?.06*j:.016*sin(5*i+j)
    const bend=pt(dx+bow*.32,.39,.056+bow)
    w.tube(pt(dx,.04,.019),bend,.012,iron,true,5)
    w.tube(bend,pt(dx,.876,.019),.012,j===1?oxide:rust,true,5)
   }
  })
  vent(w,24.66,side*1.21)
 }
 // The missing light exposes two pipes on saddles just above the sill.
 for(const z of [-.44,.37]){
  w.tube([24.4,3.93,z],[27.8,3.93,z],.057,0x524033,false,10)
  for(const x of [25.26,26.94]){
   w.box([x,3.861,z],[.092,.109,.125],iron)
   w.tube([x-.029,3.93,z],[x+.029,3.93,z],.072,scale,true,10)
  }
  const x=z<0?26.54:25.91
  for(const s of [-1,1])
   w.tube([x,3.93,z],[x+.032*s,3.93,z],.109,s<0?oxide:scale,false,12)
  for(let j=0;j<6;j++){
   const y=3.93+.087*cos(j*PI/3),v=z+.087*sin(j*PI/3)
   w.tube([x-.045,y,v],[x+.045,y,v],.013,edge,true,6)
  }
 }
 pump(w)
 davits(w)
 tiledFloor(w)
 sternWinch(w)
}

function vent(w,x,z){
 // The pale cowl in the port photograph is interpreted here as a low,
 // twisted neck. Sweep down its bore so the mouth is open from above.
 const n=20,xyz=[],rgb=[],idx=[],c=new T.Color()
 const fx=-.28,fz=Math.sqrt(1-fx*fx)
 function ring(r,y,tint,run=0,angle=0,lip=0){
  const k=xyz.length/3
  for(let i=0;i<n;i++){
   const a=i*2*PI/n
   const dent=sin(3*a+x)+.5*sin(8*a)
   const d=r+(.004+.018*lip)*dent
   const bend=run+d*sin(a)*cos(angle)+lip*.019*sin(4*a)
   const torn=z<0?lip*(.08*sin(5*a+z)+.044*dent):0
   xyz.push(x+fx*bend+fz*d*cos(a),y-d*sin(a)*sin(angle)+torn,z+fz*bend-fx*d*cos(a))
   c.setHex(tint).multiplyScalar(.84+.19*dent)
   rgb.push(c.r,c.g,c.b)
   if(k){
    const u=k+i,v=k+(i+1)%n
    idx.push(u-n,u,v,v,v-n,u-n)
   }
  }
 }
 ring(.19,3.78,iron)
 if(z<0){
  ring(.186,4.01,rust)
  ring(.184,4.18,edge,0,0,1)
  ring(.164,4.18,scale,0,0,1)
 }else{
  const bend=(i,r,tint)=>{
   const a=i*PI/14
   ring(r,4.06+.27*sin(a),tint,.27*(1-cos(a)),a)
  }
  ring(.161,3.95,rust)
  for(let i=0;i<=7;i++)bend(i,.16,0xa0957b)
  ring(.203,4.33,0xa89c84,.41,PI/2,.38)
  ring(.288,4.33,0xb5a88c,.538,PI/2,1)
  ring(.29,4.33,edge,.557,PI/2,1)
  ring(.26,4.33,rust,.562,PI/2,1)
  ring(.245,4.33,0x73372b,.532,PI/2,1)
  ring(.183,4.33,0x4a2620,.41,PI/2,.38)
  for(let i=7;i>=0;i--)bend(i,.143,i>4?0x311f1b:0x161b19)
  w.tube([x,3.901,z],[x,3.957,z],.189,scale,false,16)
 }
 ring(.149,3.81,0x171b19)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 w.add(g,null)
 w.tube([x,3.69,z],[x,3.8,z],.248,iron,false,18)
 w.tube([x,3.79,z],[x,3.835,z],.16,0x171b19,false,16)
 for(let i=0;i<8;i++){
  const a=i*PI/4,X=x+.219*cos(a),Z=z+.219*sin(a)
  w.tube([X,3.793,Z],[X,3.822,Z],.016,rust,true,6)
 }
}

// These are the davit stations of the afloat reconstruction. Only one
// curved arm remains here. Its counterpart lies on the slope in plates.js.
function davits(w){
 for(const x of [24.72,28.36])for(const s of [-1,1]){
  const z=s*2.842
  const standing=x>27&&s>0
  const post=(a,b,r,c,r2=r)=>w.tube([x,a,z],[x,b,z],r,c,false,12,r2)
  post(3.676,3.764,.159,iron)
  for(let j=0;j<6;j++){
   const u=x+.133*cos(j*PI/3),v=z+.133*sin(j*PI/3)
   w.tube([u,3.76,v],[u,3.788,v],.016,edge,true,6)
  }
  if(x<27&&s>0){
   post(3.759,3.77,.098,0x252621)
   continue
  }
  const h=standing?4.096:x<27?4.006:3.857
  post(3.76,h,.108,scale,.088)
  post(h-.031,h+.031,.108,rust)
  if(!standing){
   post(h+.027,h+.035,.069,0x22241e)
   if(x<27)w.tube([x,h,z],[x-.125,h+.224,z+.079],.065,rust,false,9,.053)
   continue
  }
  // A bent foot puts the head aft and inboard of the original fall.
  const path=new T.CatmullRomCurve3([
   [x,h,z],[28.399,4.38,2.81],[28.58,4.97,2.75],
   [28.678,5.204,2.661],[28.717,5.267,2.46],[28.72,5.25,2.21]
  ].map(p=>new T.Vector3(...p)))
  w.add(new T.TubeGeometry(path,18,.064,10),0x988c75)
  post(h+.023,h+.075,.084,iron)
  w.tube([28.72,5.256,2.31],[28.72,5.25,2.205],.074,scale,false,10)
  // Fork, grooved sheave and pin. The wire has run out of the block.
  const pin=2.154
  for(const sign of [-1,1]){
   w.box([28.72+sign*.049,5.218,pin+.054],[.021,.088,.176],rust,false,[-.46,0,0])
   const a=28.72+sign*.027
   w.tube([a-.008,5.17,pin],[a+.008,5.17,pin],.079,edge,false,12)
  }
  w.tube([28.7,5.17,pin],[28.74,5.17,pin],.052,iron,false,12)
  w.tube([28.641,5.17,pin],[28.799,5.17,pin],.029,oxide,true,8)
 }
}

// Dykking's underwater still shows a bowl, two runs of projecting bolts
// and a checkerboard floor. The location by the aft casing is an estimate.
function tiledFloor(w){
 const rand=random(777),x=28.66,z=1.058,y=3.779
 w.box([x,3.741,z],[1.46,.064,1.112],0x373631)
 // Grout, missing corners and tiles fading into silt around the pedestal.
 const pos=[],rgb=[],idx=[],tint=new T.Color()
 for(let i=0;i<13;i++)for(let j=0;j<10;j++){
  const u=(i-6)*.109,v=(j-4.5)*.109
  if(((i<2||j===9||i===12)&&rand()<.45)||i+j>19)continue
  const corner=pos.length/3
  const h=y+.002*rand()
  const dark=Math.min(1,.31+Math.hypot(u,v)*1.75)
  tint.setHex((i+j)%2?0xb4ac94:0x3f4843).multiplyScalar(dark*(.68+.25*rand()))
  for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
   pos.push(x+u+a*.052,h,z+v+b*.052)
   rgb.push(tint.r,tint.g,tint.b)
  }
  idx.push(corner,corner+1,corner+2,corner+2,corner+3,corner)
 }
 const tiles=new T.BufferGeometry()
 tiles.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 tiles.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 tiles.setIndex(idx)
 tiles.computeVertexNormals()
 w.add(tiles,null)
 // A ragged strip of partition folds against the machinery. Leave
 // both the overhead opening and the view from the stern clear.
 w.box([x,3.974,.53],[1.43,.461,.044],0x51463a)
 const skin=[],faces=[]
 for(let i=0;i<=18;i++){
  const t=i/18,v=.54+t*1.03
  const u=27.973-.043*sin(t*PI)
  const top=4.611-.64*t+.13*rand()-.148*sin(4*PI*t)
  skin.push(27.971,3.75,v,u,top-.048,v,u+.014*rand(),top,v+.018*rand())
  if(i)for(const k of [3*i,3*i+1])faces.push(k-3,k,k+1,k+1,k-2,k-3)
 }
 const side=new T.BufferGeometry()
 side.setAttribute('position',new T.Float32BufferAttribute(skin,3))
 side.setIndex(faces)
 side.computeVertexNormals()
 w.add(side,scale)
 for(const v of [.548,1.568]){
  for(const u of [27.971,29.347]){
   w.box([u,4.213,v],[.051,.966,.074],scale)
   w.box([u,4.213,v],[.086,.963,.025],iron)
  }
  w.box([x,4.7,v],[1.45,.064,.062],iron)
  w.box([x,4.733,v],[1.45,.018,.102],scale)
  for(let i=0;i<9;i++){
   if(rand()<.13)continue
   const u=x+.165*(i-4),h=4.779+.033*rand()
   w.tube([u,4.74,v],[u,4.754,v],.032,iron,true,6)
   w.tube([u,4.738,v],[u+.017*(rand()-.5),h,v],.023,i%3?rust:edge,true,6,.016)
  }
 }
 // A narrow iron stand with a side outlet and a salt-stained glazed rim.
 w.tube([x,3.747,z],[x,y+.035,z],.152,iron,false,16,.134)
 w.tube([x,y+.028,z],[x,y+.188,z],.102,scale,false,12,.071)
 w.tube([x,y+.125,z],[x,y+.162,z],.128,iron,false,12)
 const waste=new T.CatmullRomCurve3([[x,y+.078,z],[x-.148,y+.08,z],
  [x-.241,y+.062,z-.044],[x-.25,y+.069,.537]].map(p=>new T.Vector3(...p)))
 w.add(new T.TubeGeometry(waste,9,.039,8),scale)
 const profile=[[.088,.14],[.109,.165],[.124,.21],[.161,.267],
  [.184,.322],[.192,.355],[.188,.375],[.151,.375],[.146,.349],
  [.14,.313],[.119,.27],[.084,.238],[.049,.232],[.04,.195]]
 const bowl=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24)
 const colors=[]
 for(let i=0;i<bowl.attributes.position.count;i++){
  const j=i%profile.length
  const c=j<3?0x928c78:j<9?0xbfbba1:j<11?0x979680:0x575647
  tint.setHex(c).multiplyScalar(.74+.31*rand())
  colors.push(tint.r,tint.g,tint.b)
 }
 bowl.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 w.add(bowl.scale(.98,1,1.13).rotateZ(-.073).translate(x,y,z),null)
 w.tube([x+.014,y+.165,z],[x+.014,y+.215,z],.061,0x2b302c,false,12)
}

// Replace the simple after drum from the afloat mesh, keeping its bed
// and shaft within the same clearance. Details of the drive are inferred.
function sternWinch(w){
 const x=33.85,y=deck(x)+.49
 const at=(u,v,z)=>[x+u,y+v,z]
 const spindle=(a,b,r,c,fine=false,n=12)=>w.tube(at(0,0,a),at(0,0,b),r,c,fine,n)
 function turn(section,c,n=20){
  const rim=section.map(([z,r])=>new T.Vector2(r,z))
  w.add(new T.LatheGeometry(rim,n).rotateX(PI/2).translate(x,y,0),c)
 }
 w.box(at(0,-.441,0),[1.05,.142,1.5],iron)
 w.box(at(0,-.366,0),[1.058,.032,1.51],scale)
 w.box(at(0,-.35,0),[.69,.012,.925],0x272923)
 spindle(-.956,.956,.061,iron)
 for(const s of [-1,1]){
  const z=s*.534
  // The bearing caps rest on paired, splayed feet.
  w.box(at(0,-.325,z),[.824,.052,.166],iron)
  for(const dir of [-1,1]){
   w.box(at(.132*dir,-.166,z),[.093,.42,.11],scale,false,[0,0,dir*.642])
   w.tube(at(dir*.35,-.304,z),at(dir*.35,-.269,z),.027,edge,true,6)
   w.tube(at(dir*.109,.039,z),at(dir*.109,.091,z),.018,edge,true,6)
  }
  spindle(z-.08,z+.08,.109,iron)
  w.box(at(0,.043,z),[.27,.051,.14],rust)
  spindle(z-.092,z+.092,.078,oxide,true)
  // Bell ends flare beyond the worn waist of each warping head.
  const head=[[.632,.06],[.632,.162],[.657,.174],[.688,.144],[.738,.115],
              [.819,.108],[.867,.125],[.905,.175],[.934,.18],[.938,.152],
              [.911,.13],[.902,.06]].map(([u,r])=>[u*s,r])
  turn(s<0?head.reverse():head,rust,16)
  spindle(.926*s,.973*s,.075,edge,true,6)
 }
 turn([[-.293,.06],[-.293,.257],[-.26,.27],[-.241,.243],[-.218,.146],
       [.218,.146],[.241,.243],[.26,.27],[.293,.257],[.293,.06]],scale)
 // A few buried turns remain at the low end of the barrel.
 const wire=new T.Curve()
 wire.getPoint=(t,p=new T.Vector3())=>{
  const a=2*PI*6*t,r=.156+.003*sin(3*a)
  return p.set(...at(r*cos(a),r*sin(a),-.204+.155*t))
 }
 w.add(new T.TubeGeometry(wire,108,.013,5),0x73644c,true)

 // Sloping ratchet teeth with two sections broken back to their roots.
 const tooth=new T.Shape()
 for(let i=0;i<22;i++){
  const a=i*PI/11
  const r=i===6||i===7||i===15?.251:.29
  if(i===0)tooth.moveTo(.248,0)
  else tooth.lineTo(.248*cos(a),.248*sin(a))
  tooth.lineTo(r*cos(a+.043),r*sin(a+.043))
 }
 tooth.closePath()
 const opening=new T.Path()
 opening.absarc(0,0,.197,0,2*PI,true)
 tooth.holes.push(opening)
 const gear=new T.ExtrudeGeometry(tooth,{depth:.074,bevelEnabled:false})
 w.add(gear.translate(x,y,-.415),rust)
 spindle(-.445,-.312,.093,scale)
 for(let i=0;i<5;i++){
  const a=i*2*PI/5+.27
  w.box(at(.144*cos(a),.144*sin(a),-.378),[.133,.052,.047],iron,false,[0,0,a])
 }
 // Pawl, pivot post and the brake band on the opposite cheek.
 w.box(at(.411,-.162,-.378),[.077,.385,.107],scale)
 w.tube(at(.413,.035,-.378),at(.259,.024,-.378),.034,edge,false,6)
 w.tube(at(.411,.035,-.452),at(.411,.035,-.304),.029,iron,true,8)
 spindle(.307,.442,.214,iron,false,20)
 spindle(.327,.419,.232,oxide,false,20)
 w.tube(at(.218,.042,.374),at(.394,-.34,.374),.032,scale)
 w.tube(at(.394,-.34,.374),at(.501,.268,.374),.021,iron)
 w.tube(at(.493,.219,.374),at(.521,.38,.374),.036,edge,false,8)
}

function pump(w){
 const x=28.63
 w.box([x,3.77,0],[1.18,.139,.71],scale)
 w.box([x,3.895,0],[.541,.14,.45],iron)
 w.tube([x-.49,4.11,0],[x+.49,4.11,0],.185,rust,false,16)
 for(const s of [-1,1]){
  const fx=x+.438*s
  w.tube([fx-.04,4.11,0],[fx+.04,4.11,0],.235,scale,false,16)
  for(let j=0;j<8;j++){
   const y=4.11+.203*cos(j*PI/4),z=.203*sin(j*PI/4)
   w.tube([fx-.057,y,z],[fx+.057,y,z],.02,edge,true,6)
  }
  const path=new T.CatmullRomCurve3([
   new T.Vector3(fx,4.11,0),new T.Vector3(x+s*.61,4.1,0),
   new T.Vector3(x+s*.689,4.02,0),new T.Vector3(x+s*.69,3.706,0)
  ])
  w.add(new T.TubeGeometry(path,7,.084,8),oxide)
 }
 // Canted bonnet, spindle, and a mineral-coated valve handwheel.
 const axis=new T.Vector3(.09,.92,-.38).normalize()
 const along=h=>new T.Vector3(x,4.218,0).addScaledVector(axis,h)
 w.tube(along(0).toArray(),along(.22).toArray(),.142,oxide,false,12,.087)
 w.tube(along(.07).toArray(),along(.115).toArray(),.173,edge,false,16)
 w.tube(along(.21).toArray(),along(.429).toArray(),.03,iron,false,9)
 const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),axis)
 const p=along(.38)
 const rim=new T.TorusGeometry(.247,.022,6,25).applyQuaternion(q).translate(p.x,p.y,p.z)
 w.add(rim,scale)
 for(let j=0;j<5;j++){
  const a=j*2*PI/5
  const end=new T.Vector3(.247*cos(a),.247*sin(a),0).applyQuaternion(q).add(p)
  w.tube(p.toArray(),end.toArray(),.02,rust,false,6,.014)
 }
}
