// Knarvik terminal A–D, OpenStreetMap contributors (ODbL).
// Anchor each bay on the simplified E39 so the pull-ins stay outside the lane.
const stops=[
 [-867,29247,true],[-808,29216,false],[-761,29191,true],[-749,29201,false]
]

function bus(f){
 const red=0xc72c36,glass=0x233642,black=0x202326
 // Front faces local -X, boarding side -Z.
 f.box(0,.95,0,12.6,1.18,2.5,red)
 f.box(0,2.24,0,12.54,1.4,2.48,glass)
 f.box(0,3.02,0,12.6,.17,2.5,red)
 f.box(1,3.22,0,5.3,.25,1.8,0xced0c9)
 f.box(0,.37,0,10.9,.36,1.96,black)
 for(const x of [-3.7,3.85]){
  f.rod([x,.5,-1.27],[x,.5,1.27],.5,black,12)
 }
 const d=f.near(190)
 for(const side of [-1,1]){
  for(const x of [-3.7,3.85]){
   d.rod([x,.5,1.27*side],[x,.5,1.29*side],.3,0x969a98,10)
  }
  for(let x=-4.5;x<6;x+=1.8)d.box(x,2.24,side*1.245,.085,1.4,.025,black)
  d.box(-6.31,.79,side*.92,.045,.18,.43,0xffedcf)
  d.box(6.31,1.01,side*1.08,.04,.51,.16,0x991520)
  d.box(.1,1.4,side*1.255,11.9,.07,.025,0xeae2d6)
 }
 for(const x of [-5.43,.57])d.box(x,1.61,-1.27,1.38,2.54,.07,black)
 d.box(-6.29,2.7,0,.06,.38,2.37,black)
 for(const z of [-.82,-.63,-.22,.04,.3,.58])d.box(-6.33,2.7,z,.035,.14,.13,0xeeb24d)
}

function shelter(f){
 const metal=0x46565b
 f.box(0,2.56,0,6.3,.18,2.24,metal)
 f.box(0,2.68,0,6.2,.08,2.15,0xadb8b5)
 f.box(0,1.3,-.88,5.8,2.2,.065,0x80999d)
 for(const x of [-2.9,0,2.9])f.box(x,1.25,-.82,.1,2.5,.1,metal)
 for(const x of [-2.9,2.9])f.box(x,1.25,.83,.1,2.5,.1,metal)
 const d=f.near(180)
 d.box(.9,.47,-.38,3.12,.12,.51,0xab7956)
 for(const x of [-.4,2.2])d.box(x,.22,-.38,.12,.44,.43,metal)
 d.box(-1.8,1.42,-.79,.88,1.15,.08,0xece7db)
 d.box(-1.8,1.91,-.73,.84,.14,.04,0xb73736)
}

export function build({g,height,road}){
 const town=g.near(550)
 for(const [index,[x,z,occupied]] of stops.entries()){
  let best=Infinity,k=0
  for(let i=0;i<road.points.length;i++){
   const p=road.points[i],dist=(p[0]-x)**2+(p[1]-z)**2
   if(dist<best){best=dist;k=i}
  }
  const [u,v]=road.points[k],next=road.points[k+1]
  const opposite=index===3
  const yaw=Math.atan2(next[1]-v,u-next[0])+(opposite?Math.PI:0)
  const edge=road.halfWidths?.[k]??road.w/2
  const anchor=town.local(u,0,v,yaw).local(0,0,-edge-2)
  const y=Math.max(road.ys[k],height(anchor.x,anchor.z))+.06
  const bay=anchor.local(0,y,0)
  bay.box(0,-.48,0,23,.96,4,0x66696a)
  bay.box(0,-.35,-3.6,22,1,3.2,0xb7b5ad)
  bay.box(0,.16,-2.35,21,.025,.13,0xe3d7ae)
  if(!opposite)shelter(bay.local(0,.15,-3.87))
  bay.box(-5.8,1.53,-2.65,.08,2.8,.08,0x52616a)
  bay.box(-5.8,2.71,-2.65,.1,.62,.64,0x215ba2)
  bay.near(180).box(-5.73,2.71,-2.65,.05,.41,.45,0xe4ece9)
  if(occupied)bus(bay)
 }
}
