import {glass,concrete,wood} from '../../../village/finishes.js'

const white=0xe6e5da,slate=0x535960,iron=0x424a4b
const stone=color=>({layer:concrete,color}),sides=[-1,1]

// Stone along the road and the west edge. Timber rails top a low
// plinth on the uphill boundaries. Sample the grade on each course.
function fence(g,ground,start,end,rails,random){
 const [x,z]=start,dx=end[0]-x,dz=end[1]-z,len=Math.hypot(dx,dz)
 const b=g.local(x,0,z,-Math.atan2(dz,dx)),m=b.near(300)
 const level=d=>ground(x+d*dx/len,z+d*dz/len)
 const n=Math.ceil(len/2.05),step=len/n
 for(let i=0;i<n;i++){
  const u=step*i,y=level(u),h=level(u+step),pitch=Math.atan2(h-y,step)
  const length=Math.hypot(step,h-y)
  b.box(u+step/2,(y+h)/2+(rails?-.115:.19),0,length+.02,rails?.58:1.14,rails?.4:.63,stone(rails?0x85857b:0x575652),0,0,pitch)
  if(rails){
   m.box(u,y+.44,0,.137,1.2,.137,white)
   for(const y0 of [.42,.91])m.box(u+step/2,(y+h)/2+y0,0,length+.021,.119,.091,white,0,0,pitch)
  }
 }
 if(rails)return
 const colors=[0x807b70,0x716e68,0x898785,0x666563,0x777772,0x8b877f]
 for(let row=0;row<3;row++){
  let i=0,y=row===0?-.06:row===1?.346:.733
  while(i<len-.02){
   let width=Math.min(len-i,.56+random()*.91)
   if(len-i-width<.35)width=len-i
   const x=i+width*.5,h=row===2?.15+.08*random():.36+.066*random()
   const pitch=Math.atan2(level(i+width)-level(i),width)
   m.box(x,level(x)+y+h*.5,0,width-.019,h,.71+random()*.13,
    stone(colors[Math.floor(random()*colors.length)]),(random()-.5)*.083,0,pitch+.084*(random()-.5))
   i+=width
  }
 }
}

// Extrude an upright profile with a weathered foot. The bases hide
// the bottom face. A few angled shoulders break up the rows in profile.
function slab(b,profile,t,color){
 const face=profile.map(([x,y])=>[x,y,t]),back=profile.map(([x,y])=>[x,y,-t])
 for(let i=1;i<face.length;i++){
  b.quad(face[i-1],back[i-1],back[i],face[i],color,[.84,.84,1,1])
  if(i>=2){
   b.tri(face[0],face[i-1],face[i],color)
   b.tri(back[0],back[i],back[i-1],color)
  }
 }
}

// A small planted bed of leaves and crocuses. Only the close view
// needs the individual clusters. Avoid adding a draw call per plant.
function flowers(b,w,color){
 b.box(0,.026,.41,w,.14,.425,0x544338)
 for(const s of sides){
  const x=w*s*.216
  b.quad([x-.17,.094,.314],[x-.08,.19,.53],[x+.16,.11,.55],[x+.14,.12,.312],0x536e41)
  b.quad([x-.11,.099,.49],[x+.075,.095,.49],[x+.135,.23,.35],[x-.07,.211,.35],0x648048)
  b.quad([x-.046,.176,.376],[x-.01,.254,.451],[x+.071,.231,.42],[x+.056,.176,.36],color)
 }
}

function graves(g,ground,random){
 const colors=[0x5c5f5e,0x595450,0x969691,0x3c4344,0x7c6d67,0x5d6565,0xa8aba6]
 const blooms=[0xded5b1,0x9f78aa,0xbf6274,0xe9e2cb]
 const p=g.near(300)
 for(let i=0;i<14;i++)for(let j=0;j<19;j++){
  // Leave two walking aisles and the bank above the ferry cut open.
  if(j===8||i===4||random()<.19)continue
  const x=-32.9+3.45*i+.23*(random()-.5),z=-47.95+2.04*j+.32*(random()-.5)
  if(z< -38&&x>2+(z+50.9)*6.9/11.8-1.5)continue
  const y=ground(x,z)
  if(Math.abs(ground(x,z+.55)-ground(x,z-.55))>.24||
     Math.abs(ground(x+.55,z)-ground(x-.55,z))>.24)continue
  const b=p.local(x,y,z,Math.PI/2+.13*(random()-.5))
  const f=b.near(90),color=stone(colors[Math.floor(random()*colors.length)])
  const w=.245+.235*random(),h=.54+.43*random(),shape=random()
  b.box(0,-.021,0,2*w+.13,.266,.36,stone(0x747370))
  if(shape<.07){
   b.box(0,.54,0,.132,.89,.125,color)
   b.box(0,.744,0,.55,.127,.121,color)
  }else{
   const cut=shape<.6?.29*w:.083*w
   slab(b,[[w,.103],[w,h-cut],[w-cut,h],[-w+cut,h],[-w,h-cut],[-w,.103]],.084,color)
   // Leave all faces anonymous, with the occasional small inlaid cross.
   if(random()<.27){
    const y=h*.73
    f.quad([-.011,y-.083,.089],[.011,y-.083,.089],[.011,y+.064,.089],[-.011,y+.064,.089],0xbca87d)
    f.quad([-.052,y+.006,.09],[.052,y+.006,.09],[.052,y+.026,.09],[-.052,y+.026,.09],0xbca87d)
   }
  }
  if(random()<.46)flowers(f,1.8*w,blooms[Math.floor(random()*blooms.length)])
 }
}

// In the church frame, OSM 608336480 runs from the end of the public
// approach towards the stairs, alongside the ramp. Match its gravel.
const gateX=-34.0972,gateZ=-4.82769
function paths(g,ground){
 const gravel=stone(0xb2aa97),edge=stone(0x88816d),grass=stone(0x817d55)
 // Each row is a cross-section perpendicular to a local axis. Interpolate
 // the edges separately to follow the turf. Fade each verge down to grade.
 function strip(alongX,rows,material=gravel){
  let prev
  for(const [at,lo,hi] of rows){
   const mid=(lo+hi)/2,w=(hi-lo)/2,entry=at===gateX
   // Seven vertices across the gate coincide with the end of the
   // approach in lanes.js, including both wheel tracks and the crown.
   const offsets=entry?[-1.43,-1.21,-.74,0,.74,1.21,1.43]:
    [-w-.14,-w,0,w,w+.14]
   const lifts=entry?[-.025,.056,.05,.071,.05,.056,-.025]:[.009,.047,.054,.047,.009]
   const points=offsets.map((offset,i)=>{
    const v=mid+offset
    const x=alongX?at:v,z=alongX?v:at
    return [x,ground(x,z)+lifts[i],z]
   })
   if(prev?.length===7){
    g.tri(prev[1],prev[2],points[1],material)
    g.tri(prev[4],prev[5],points[3],material)
    g.quad(prev[2],prev[3],points[2],points[1],material)
    g.quad(prev[3],prev[4],points[3],points[2],material)
    g.quad(prev[0],prev[1],points[1],points[0],edge)
    g.quad(prev[5],prev[6],points[4],points[3],edge)
    prev=points
    continue
   }
   if(prev)for(let k=0;k<4;k++){
    const vertices=[prev[k],prev[k+1],points[k+1],points[k]]
    if(!alongX)vertices.reverse()
    const verge=k===0||k===3
    g.quad(...vertices,verge&&material===gravel?edge:material)
   }
   prev=points
  }
 }
 strip(true,[[gateX,gateZ-1.21,gateZ+1.21],[-31.5,-6.09,-3.67],
  [-29.21,-6.09,-3.72],[-25,-6.1,-3.9],[-20,-6.13,-3.98],
  [-17.6,-6.16,-4.05],[-16.5,-6.61,-4.21],[-15,-8.12,-5.37],
  [-14.42,-8.48,-6.24],[-12.14,-8.5,-6.46],[-11.06,-8.38,-6.83],
  [6.65,-8.38,-6.83],[8.14,-8.6,-6.8],[10.12,-8.6,-6.8]])
 // Side spur to the mortuary and accessible ramp.
 strip(false,[[-3.68,-31.49,-29.21],[-2.42,-31.49,-29.21],
  [1.3,-31.45,-29.24],[2.6,-31.26,-28.62],[3.45,-30.81,-27.27]])
 strip(true,[[-30.81,3.45,3.48],[-30.32,3.45,3.98],[-29.21,3.45,4.68],
  [-27.27,3.45,5.25],[-24.57,3.34,5.48],[-21.4,3.18,5.62],[-18.45,3.22,5.71]])
 // Worn grass between the two main blocks of graves.
 strip(false,[[-46.3,-19.19,-19.04],[-44.1,-19.61,-18.61],[-41.8,-19.7,-18.52],
  [-37,-19.6,-18.59],[-32.23,-19.74,-18.46],[-31,-19.74,-18.46],
  [-26,-19.65,-18.65],[-22,-19.6,-18.51],[-16,-19.7,-18.55],
  [-8,-19.81,-18.41],[-6.14,-20.02,-18.17]],grass)
 strip(true,[[-32.7,-31.75,-31.51],[-31.45,-32.08,-31.14],[-26,-32.1,-31.09],
  [-19.74,-32.23,-31]],grass)
 strip(true,[[-18.46,-32.23,-31],[-13.25,-32.19,-31.12],[-6,-32.16,-31.07],
  [.8,-32.2,-31.04],[8.62,-32.08,-31.17],[10.76,-31.71,-31.52]],grass)
}

function gate(g,ground){
 for(const s of sides){
  const x=gateX+.15*s,z=gateZ+1.68*s,y=ground(x,z)
  const post=g.local(x,y,z)
  post.box(0,.565,0,.65,1.61,.65,stone(0x878580))
  post.box(0,1.384,0,.75,.161,.75,stone(0x636362))
  post.box(0,.132,0,.771,.336,.771,stone(0x747471))
  const leaf=post.local(0,0,-s*.37,.127*s)
  for(const h of [.25,1])leaf.box(.65,h,0,1.32,.053,.064,iron)
  for(let i=0;i<10;i++){
   const h=1.03+.094*Math.cos(i*Math.PI/9)
   leaf.box(.14*i,.155+h/2,0,.031,h,.031,iron)
  }
  const f=leaf.near(90)
  for(const h of [.25,1])f.rod([0,h-.082,0],[0,h+.082,0],.048,iron)
  f.box(.63,.631,0,1.45,.036,.041,iron,0,0,.535)
 }
}

// Lidén records one war memorial at the gate and three other stones
// outside it. Silhouettes, plaques and exact positions are interpretive.
function memorials(g,ground){
 const stones=[
  [-31.31,-7.91,-.51, .45,2.47,.21,0x848685],
  [-36.14,-8.29,-.46, .68,1.23,.32,0x686a68],
  [-36.98,-2.06, 2.83,.49,2.11,.25,0x828078],
  [-39.3,-3.05, 3.02,.37,2.61,.22,0x716d69]
 ]
 for(const [x,z,yaw,w,h,d,c] of stones){
  const b=g.local(x,ground(x,z),z,yaw),f=b.near(90)
  b.box(0,.014,0,2*w+.46,.412,2*d+.42,stone(0x636360))
  b.box(0,.225,0,2*w+.21,.095,2*d+.22,stone(0x79796f))
  slab(b,[[w,.19],[w*.78,h*.88],[.15*w,h],[-.72*w,h*.925],[-w,.19]],d,stone(c))
  b.box(0,.57*h+.073,d+.017,w*1.07,.316*h,.045,0x514936)
  flowers(f.local(0,.042,d+.063),1.54*w,0xe7dfc7)
  for(const u of sides)for(const v of sides){
   const X=.436*w*u,Y=.57*h+.073+.126*h*v
   f.quad([X-.014,Y-.014,d+.044],[X+.014,Y-.014,d+.044],
    [X+.014,Y+.014,d+.044],[X-.014,Y+.014,d+.044],0xc0ad7f)
  }
 }
}

function mortuary(g,ground){
 // OSM 920037728 west of the nave. Keep the opening towards the path.
 const x=-19.896,z=8.072,y=ground(x,5.62)+.124
 const a=g.local(x,y,z,-.04),f=a.near(90)
 const door=a.finish(wood,[0,0,2.6],[2.6,0,0])(0x78583d)
 a.box(0,1.01,0,9.93,3.26,4.914,stone(0xb8b4a9))
 a.box(0,2.65,0,10.39,.224,5.51,slate)
 a.box(0,2.78,0,10.26,.14,5.38,0x6b7954)
 a.box(0,1.16,-2.49,2.74,2.36,.135,stone(0x7c7970))
 a.box(0,-.134,-2.648,2.89,.268,.53,stone(0x958e80))
 f.box(0,2.42,-2.63,3.15,.088,.536,slate)
 for(const s of sides){
  a.box(s*.608,1.13,-2.554,1.19,2.26,.114,door)
  a.box(s*3.17,1.65,-2.487,1.86,.644,.105,0x6b6e66)
  a.box(s*3.17,1.65,-2.54,1.71,.51,.067,glass(0x424c4f))
  f.box(s*3.17,1.65,-2.59,.066,.54,.054,white)
  f.box(s*3.17,1.33,-2.59,1.95,.078,.199,stone(0x929189))
  f.box(s*.119,1.03,-2.639,.043,.37,.082,0xb9995d)
  f.box(s*.608,.11,-2.62,1.175,.18,.032,0x686b66)
  f.box(s*1.253,1.134,-2.62,.091,2.28,.116,0x4a3f36)
  f.box(s*4.785,1.17,-2.507,.092,2.82,.092,iron)
  // Bank the turf up against the flanks below the sod roof.
  const point=(u,v,h)=>{
   const X=x+s*u*Math.cos(.04)-v*Math.sin(.04),Z=z+s*u*Math.sin(.04)+v*Math.cos(.04)
   return [s*u,h??ground(X,Z)-y-.065,v]
  }
  const rings=[
   [point(4.94,-2.36),point(5.18,-2.36)],
   [point(4.94,-1.45,.29),point(5.72,-1.61)],
   [point(4.94,.28,1.04),point(6.18,-.08)],
   [point(4.94,2.42,1.72),point(6.37,2.56)],
   [point(3.64,2.42,1.84),point(4.08,3.53)],
   [point(0,2.42,1.98),point(0,3.6)]
  ]
  for(let i=1;i<rings.length;i++){
   const verts=[rings[i-1][0],rings[i][0],rings[i][1],rings[i-1][1]]
   if(s<0)verts.reverse()
   a.quad(...verts,0x657647,[.77,1,1,.77])
  }
 }
}

export function yard(g,ground){
 let seed=1845
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
 // Turn the northeastern wall along the lip of the bank, keeping the
 // steep cut down to the ferry parking area clear of railings and graves.
 const nw=[-39.07,-51.4],ne=[14.4,-39.1],se=[18.19,7.53],sw=[-32.7,10.08]
 fence(g,ground,nw,[2,-50.9],false,random)
 fence(g,ground,[2,-50.9],[8.9,-39.1],false,random)
 fence(g,ground,[8.9,-39.1],ne,false,random)
 fence(g,ground,ne,se,true,random)
 fence(g,ground,se,[-12.5,12.34],true,random)
 fence(g,ground,[-12.5,12.34],[-26.18,12.18],true,random)
 fence(g,ground,[-26.18,12.18],sw,true,random)
 fence(g,ground,nw,[gateX-.15,gateZ-1.68],false,random)
 fence(g,ground,[gateX+.15,gateZ+1.68],sw,false,random)
 const m=g.near(300)
 gate(m,ground)
 paths(m,ground)
 memorials(m,ground)
 mortuary(m,ground)
 graves(m,ground,random)
}
