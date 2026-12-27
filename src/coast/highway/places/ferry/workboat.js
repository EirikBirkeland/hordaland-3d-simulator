import {glass} from '../../../village/finishes.js'

// A small utility launch in the sheltered water inside the Sløvåg loop.
// The aerial view establishes a boat here. Hull lines and rig are estimates.
const paint=0x345965,white=0xdeddd1,rail=0xaeb6b5,black=0x283135
const window=glass(0x304952)
const hull=[
 // station, half beam, sheer
 [-3.7,1.26,.76],[-2.56,1.38,.72],[-.75,1.405,.72],
 [.8,1.385,.78],[1.92,1.24,.89],[2.87,.92,1.01],[3.55,.45,1.105],[3.97,.048,1.17]
]

function shell(g){
 const edge=(i,s)=>{
  const [z,w,y]=hull[i]
  return [[0,-.71,z*.82],[s*w*.76,-.38,z*.888],[s*w*.91,.073,z*.95],
   [s*w*.98,y-.211,z*.99],[s*w,y-.146,z],[s*w,y,z],[s*(w-.045),y+.04,z],
   [s*(w-.046),y-.087,z],[0,y-.087,z]]
 }
 const finish=[0x763e36,0x984d3d,paint,white,black,rail,paint,0x727f81]
 for(const s of [-1,1]){
  for(let i=1;i<hull.length;i++){
   const a=edge(i-1,s),b=edge(i,s)
   for(let k=0;k<finish.length;k++)
    g.quad(a[k],b[k],b[k+1],a[k+1],finish[k])
  }
 }
 for(const i of [0,hull.length-1]){
  const a=edge(i,-1),b=edge(i,1)
  g.tri(a[0],a[1],b[1],black)
  for(let k=1;k<6;k++)g.quad(a[k],a[k+1],b[k+1],b[k],k>2?paint:0x343f41)
 }
}

function cabin(g){
 const n=g.near(80)
 g.box(0,1.069,.591,1.91,.92,2.19,white)
 g.box(0,1.961,.58,1.87,.888,2.15,white)
 g.box(0,2.429,.606,2.107,.094,2.412,0x47545a)
 g.box(0,2.502,.598,2.045,.075,2.35,white)
 for(const s of [-1,1]){
  for(const z of [.01,1.058]){
   g.box(s*.944,1.938,z,.037,.751,.977,black)
   g.box(s*.969,1.947,z,.023,.664,.898,window)
  }
  g.box(s*.45,1.955,1.675,.855,.8,.056,black)
  g.box(s*.45,1.942,1.705,.786,.711,.024,window)
  n.rod([s*.421,2.337,1.739],[s*.17,1.801,1.739],.017,black)
  n.rod([s*.236,1.682,1.739],[s*.169,2.051,1.739],.021,black)
  g.box(s*.956,2.563,.308,.124,.138,.245,s===1?0x963930:0x216a54)
  n.rod([s*.76,2.635,-.322],[s*.76,2.635,1.41],.024,rail)
  for(const z of [-.32,1.41])n.rod([s*.76,2.51,z],[s*.76,2.638,z],.023,rail)
 }
 g.box(.335,1.505,-.525,.941,1.708,.061,0x8d9a99)
 g.box(.335,1.96,-.563,.779,.691,.024,window)
 n.box(-.021,1.46,-.599,.14,.04,.058,black)
 g.box(-.54,1.96,-.526,.559,.701,.051,window)
 // Mast light and compact radar on a welded gantry.
 for(const s of [-1,1]){
  g.rod([s*.58,2.5,.09],[s*.32,3.059,.035],.045,rail)
  g.rod([s*.58,2.5,.45],[s*.32,3.059,.035],.039,rail)
 }
 g.box(0,3.051,.031,.825,.086,.348,rail)
 g.rod([0,3.079,.046],[0,3.283,.046],.283,white,14)
 g.rod([-.421,2.504,-.356],[-.421,3.761,-.393],.03,black)
 g.rod([-.421,3.705,-.393],[-.421,3.848,-.393],.063,0xe8e8ce,8)
 n.rod([.48,2.507,-.296],[.48,4.081,-.419],.018,rail)
}

export function workboat({g,x,z}){
 const boat=g.local(x+11.7,0,z-39,.235).near(180)
 shell(boat)
 cabin(boat)
 const n=boat.near(80)
 for(const s of [-1,1]){
  let last
  for(const [u,w,y] of hull.slice(0,-1)){
   const top=[s*(w-.065),y+.507,u]
   boat.rod([top[0],y,u],top,.031,rail)
   if(last){
    boat.rod(last,top,.031,rail)
    n.rod([last[0],last[1]-.26,last[2]],[top[0],top[1]-.26,u],.019,rail)
   }
   last=top
  }
  for(const [u,w,y] of hull.slice(1,4)){
   n.rod([s*(w-.065),y+.507,u],[s*1.492,.75,u],.017,black)
   n.rod([s*1.492,.75,u],[s*1.492,.224,u-.048],.118,0x9aa8ab,10)
   n.rod([s*1.492,.76,u],[s*1.492,.674,u-.008],.091,paint,8)
  }
 }
 boat.box(0,.785,-2.28,1.58,.32,1.1,0x515f62)
 boat.box(0,.953,-2.28,1.61,.087,1.13,rail)
 for(const u of [-2.65,-1.91])n.box(0,1.005,u,1.365,.026,.033,black)
 // A slack painter and a red mooring buoy at the bow.
 const line=[[0,1.09,3.49],[0,1.22,3.99],[.068,.556,4.84],[.19,.251,5.57],[.327,.276,6.46]]
 for(let i=1;i<line.length;i++)boat.rod(line[i-1],line[i],.022,0xb09d6e)
 boat.rod([.327,-.17,6.46],[.327,.267,6.46],.304,0xb34426,12)
 boat.rod([.327,.255,6.46],[.327,.367,6.46],.097,black,8)
}
