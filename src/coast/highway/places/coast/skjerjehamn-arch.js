import {wood,zinc,glass} from '../../../village/finishes.js'

const cream=0xebe5d2,red=0xa0382a,iron=0x363a39,beam=0x685446
const panes=[0x253739,0x344747,0x283c45,0x384b4d,0x3b4646].map(glass)
const {PI,cos,sin}=Math

// White painted harbour name. Stroke coordinates run from the baseline up.
function harbourName(g){
 const glyphs={
  S:['453616050413334241301001'],
  K:['0006','460340'],
  J:['0110304146'],
  E:['40000646','0343'],
  R:['00063645443303','2340'],
  H:['0006','0343','4046'],
  A:['002640','1333'],
  M:['0006224640'],
  N:['00064046']
 }
 // Butt the stroke edges together at each turn.
 function stroke(x,z,path){
  const pts=path.match(/../g).map(([u,v])=>[x+(u-2)*.153,6.22+v*.169])
  const normals=pts.slice(1).map(([u,v],i)=>{
   const dx=u-pts[i][0],dy=v-pts[i][1],len=Math.hypot(dx,dy)
   return [-dy/len,dx/len]
  })
  let left,right
  for(const [i,[u,v]] of pts.entries()){
   const [a,b]=normals[i-1]||normals[0],[c,d]=normals[i]||normals.at(-1)
   const scale=.08/(1+a*c+b*d),dx=scale*(a+c),dy=scale*(b+d)
   const l=[u+dx,v+dy,z],r=[u-dx,v-dy,z]
   if(i)g.quad(left,right,r,l,0xf6f4ea)
   left=l;right=r
  }
 }
 for(const [i,letter] of [...'SKJERJEHAMN'].entries())
  glyphs[letter].forEach((line,j)=>stroke((i-5)*1.01,.317+j*.014,line))
}

function windowBay(g,x,y,w,h,cols=2,rows=2,door=false){
 const mid=g.near(180),fine=g.near(80)
 const z=door?.16:.055
 g.box(x,y+h/2,z,w+.2,h+.21,.11,cream)
 g.quad([x-w/2,y,z+.068],[x+w/2,y,z+.068],[x+w/2,y+h,z+.068],[x-w/2,y+h,z+.068],
  panes[Math.round(Math.abs(x*3+y*7))%panes.length],[.53,.53,1.14,1.14])
 for(let i=1;i<cols;i++)mid.box(x+w*(i/cols-.5),y+h/2,z+.089,door?.09:.048,h,.047,cream)
 for(let i=1;i<rows;i++)mid.box(x,y+h*i/rows,z+.109,w,.047,.039,cream)
 mid.box(x,y+h+.119,z+.078,w+.34,.082,.19,0xd3cdbb)
 mid.box(x,y-.076,z+.082,w+.3,.094,.221,0xbeb8aa)
 if(door)for(const sign of [-1,1]){
  const u=x+sign*w/cols
  mid.box(u,y+1.09,z+.111,.12,2.18,.067,0x5d4837)
  fine.rod([u,y+.85,z+.166],[u,y+1.33,z+.166],.032,0xbfa887)
 }
}

function roof(g,w,d){
 const eave=5.78,pitch=.592,ridge=eave+pitch*d/2
 const angle=Math.atan(pitch),span=(d/2+.68)/cos(angle),mid=g.near(180)
 for(const sign of [-1,1]){
  const y=ridge-span*sin(angle)*.5+.06,z=sign*span*cos(angle)*.5
  const metal=g.finish(zinc,[3.84,0,0],[0,-2*sin(angle),sign*2*cos(angle)])(0x878988)
  g.box(0,y,z,w+1.23,.184,span,metal,0,sign*angle)
  mid.box(0,eave-.4,z*2,w+1.23,.156,.134,iron)
  for(const side of [-1,1]){
   mid.box(side*(w/2+.632),y-.042,z,.128,.254,span+.041,cream,0,sign*angle)
   const u=side*(w/2-.5)
   mid.rod([u,-1,sign*(d/2+.139)],[u,4.71,sign*(d/2+.139)],.073,iron)
   mid.rod([u,4.71,sign*(d/2+.139)],[u,5.39,2*z],.073,iron)
  }
  // The projecting fascia returns over the old slab along all four walls.
  for(const end of [false,true]){
   const L=end?d:w
   const face=g.local(0,0,0,(end?PI/2:0)+(sign<0?PI:0)).local(0,0,(end?w:d)/2)
   const planks=face.finish(wood,[3.84,0,0],[0,3.8,0])(red)
   face.box(0,5.41,0,L+.54,.74,.55,planks)
   face.box(0,5.063,.19,L+.59,.156,.22,0x77261e)
   for(const s of [-1,1])face.near(180).box(s*(L/2-.076),2.48,.051,.18,5.02,.072,cream)
   if(end)face.tri([-L/2-.27,eave,.275],[L/2+.27,eave,.275],[0,ridge,.275],planks,[.95,.95,.66])
  }
 }
 g.rod([-w/2-.69,ridge+.125,0],[w/2+.69,ridge+.125,0],.118,0x606564,8)
}

function rail(g,x,y,z,w,count){
 g.box(x,y+.98,z,w+.11,.086,.13,beam)
 for(let i=0;i<=count;i++)g.box(x+w*(i/count-.5),y+.41,z,.105,1.14,.108,0x81705b)
 for(const h of [.28,.64])g.near(80).rod([x-w/2,y+h,z],[x+w/2,y+h,z],.018,iron)
}

function terrace(g,x,z,w,d,top){
 const deck=g.local(x,top,z)
 const boards=deck.finish(wood,[0,0,3.4],[3.4,0,0])(0x9d907c)
 deck.box(0,-.115,0,w,.23,d,boards)
 const n=Math.ceil(w/2.6)
 for(const sign of [-1,1]){
  deck.box(0,-.267,sign*(d/2-.095),w+.026,.244,.21,beam)
  for(let i=0;i<=n;i++){
   const u=(w-.29)*(i/n-.5),v=sign*(d/2-.14)
   deck.box(u,-1.95,v,.241,3.49,.246,0x594d40)
   if(i<n)deck.near(180).rod([u,-1.55,v],[u+(w-.29)/n,-.31,v],.087,beam,4)
  }
 }
 return deck.near(180)
}

// Timber tables and separate benches on the quay.
function picnic(g){
 const fine=g.near(80)
 g.box(0,.724,0,2.08,.081,.84,0x92836c)
 for(const s of [-1,1]){
  g.box(0,.421,s*.71,2.08,.079,.342,0x90816c)
  g.box(s*.701,.308,0,.105,.14,1.67,beam)
  for(const t of [-1,1])g.box(s*.701,.366,t*.396,.091,.861,.11,beam,0,-t*.541)
 }
 for(let i=-2;i<=2;i++)fine.box(0,.77,i*.164,2.06,.016,.15,0xab9a82)
}
function cafe(g){
 g.rod([0,.67,0],[0,.756,0],.56,0xa09582,16)
 g.rod([0,0,0],[0,.67,0],.081,iron)
 g.rod([0,.01,0],[0,.063,0],.31,iron,10)
 for(let i=0;i<4;i++){
  const chair=g.local(0,0,0,i*PI/2+.04*sin(i+g.x)).local(0,0,.816)
  chair.box(0,.423,0,.469,.074,.446,beam)
  chair.box(0,.761,.197,.455,.188,.064,0x83705b)
  for(const s of [-1,1]){
   chair.box(.183*s,.39,.19,.041,.78,.042,iron)
   chair.box(.183*s,.2,-.167,.043,.4,.041,iron)
  }
 }
}
function flowerpot(g){
 g.rod([0,.008,0],[0,.465,0],.29,0x934d35,10)
 g.rod([0,.38,0],[0,.49,0],.333,0xb26645,10)
 g.disc(0,.5,0,.309,.309,0x382b21)
 for(let i=0;i<13;i++){
  const a=i*2.401,r=.31*Math.sqrt(i/13),h=.62+.15*sin(i*3.7)
  g.rod([0,.466,0],[r*cos(a),h,r*sin(a)],.063,0x546133,5)
  g.rod([r*cos(a),h,r*sin(a)],[r*cos(a),h+.07,r*sin(a)],.066,i%3?0xc4463d:0xeee3c1,6)
 }
}

function outsideStairs(g){
 // The path on this side climbs past the former loading bay.
 const rise=.166,step=.303,n=18,h=3.06,start=3.451,end=start+step*n
 const mid=g.near(180)
 for(let i=0;i<n;i++)mid.box(start+step*(i+.5),h-rise*(n-1-i)-.066,1.03,step-.006,.132,1.52,0x958370)
 mid.box(end+1.17,h-.122,1.03,2.34,.244,1.57,beam)
 for(const z of [.332,1.73]){
  for(const x of [end+.051,end+2.26])mid.box(x,1.63,z,.152,2.69,.145,beam)
  mid.box(start+.34,.1,z,.146,.698,.141,beam)
  mid.rod([start-.06,h-rise*n-.082,z],[end,h-.085,z],.123,beam,4)
  mid.rod([start,h-rise*n+1.01,z],[end,h+1.01,z],.062,beam)
  for(let i=0;i<n;i+=3)mid.box(start+(i+.5)*step,h-rise*(n-1-i)+.431,z,.081,1.04,.083,beam)
 }
 rail(mid,end+1.17,h,1.744,2.34,2)
 rail(mid.local(end+2.29,0,1.03,PI/2),0,h,0,1.43,2)
 windowBay(g,end+1.19,h+.01,1.16,1.716,2,2)
}

export function build(site){
 const b=site.buildings.find(b=>b.id===920045375)
 if(!b)return
 // Keep the mapped warehouse's existing plinth and red walls. The two
 // converted loading bays face the guest harbour and the western terrace.
 const g=site.g.local(b.x,b.y,b.z,b.yaw)
 const west=g.local(0,0,b.d/2),south=g.local(b.w/2,0,0,PI/2)
 const east=g.local(0,0,-b.d/2,PI),north=g.local(-b.w/2,0,0,-PI/2)
 roof(g,b.w,b.d)
 harbourName(south)
 for(const face of [south,west]){
  windowBay(face,0,.119,4.87,3.857,6,4,true)
  face.near(180).box(0,4.221,.323,5.33,.179,.733,0x63372c)
  for(const s of [-1,1]){
   face.near(180).rod([2.49*s,3.51,.124],[2.49*s,4.15,.642],.075,beam,4)
   face.near(180).box(2.54*s,2.08,.119,.142,4.08,.155,0x803026)
  }
 }
 for(const face of [south,north]){
  for(const x of [-7.39,-4.39,4.39,7.39]){
   windowBay(face,x,.799,1.747,1.829,3,3)
   windowBay(face,x,3.542,1.23,1.16)
  }
  const loft=face.local(0,0,.275)
  for(const s of [-1,1])windowBay(loft,s*.804,7.98,1.115,1.245)
 }
 for(const x of [-1.34,1.34])windowBay(north,x,.675,1.79,1.97,3,3)
 for(const x of [-12.97,-9.91,-6.86,-3.8,-.72,2.34,5.4,8.46,11.53]){
  windowBay(east,x,.64,2.347,2.18,3,3)
  windowBay(east,x,3.424,1.36,1.237)
 }
 for(const x of [-12.49,-9.51,-6.53,-3.55,3.54,6.54,12.79]){
  if(x<6.5||x>12)windowBay(west,x,1.013,1.39,1.435)
  windowBay(west,x,3.519,1.196,1.206)
 }
 outsideStairs(west)
 const quay=terrace(south,1.42,2.8,18,5.6,.095)
 for(const x of [-6.42,-3.37,3.4,6.36])picnic(quay.local(x,0,.361,.087*sin(x)))
 rail(quay,1.15,0,2.69,15.4,8)
 rail(quay.local(8.883,0,0,PI/2),0,0,0,5.37,3)
 for(const x of [-4.67,6.9])flowerpot(quay.local(x,0,-1.8))
 // Two levels carry the western terrace up the rock shelf.
 terrace(west,-1.69,1.326,7.973,2.646,.249)
 const tables=west.local(-10.76,0,0)
 for(const tier of [0,1]){
  const deck=terrace(tables,0,2.93+tier*6.19,10.14,5.86,.25+tier*.36)
  for(const x of [-3.34,-.14,3.175])for(const z of [-1.397,1.392])
   cafe(deck.local(x,0,z,.22*sin(x+z+tier)))
  rail(deck.local(-4.952,0,0,-PI/2),0,0,0,5.66,3)
  for(const x of [-4.4,4.43])flowerpot(deck.local(x,0,2.32))
 }
 tables.box(0,.309,6.026,10.14,.242,.332,0x897764)
 rail(tables.near(180),-2.124,.61,11.904,5.66,3)
}
