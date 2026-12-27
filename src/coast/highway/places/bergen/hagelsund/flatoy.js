// Flatøy, west side of E39. Simplified OSM ways 81043742, 1641,
// 14164612 and the two branches of Fv 564. Heights follow the local DTM
// with a raised embankment leading to the Krossnessund bridge.
const routes=[
 [2.7,[[-2434,30765,14.42],[-2440,30782,14.3],[-2444,30799,14],[-2449,30810,13.7],
  [-2453,30818,13.4],[-2460,30824,13],[-2467,30828,12.7],[-2475,30829,12.4],
  [-2481,30828,12.2],[-2487,30826,12],[-2495,30819,11.78]]],
 [2.6,[[-2504,30832,11.78],[-2494,30834,11.9],[-2485,30835,12],
  [-2474,30838,12.2],[-2466,30841,12.4],[-2459,30844,12.5],
  [-2452,30849,12.7],[-2447,30855,12.9],[-2442,30864,13],[-2439,30876,12.9],[-2435,30898,12.35]]],
 [4.5,[[-2520,30830,11.78],[-2526,30845,12],[-2536,30875,13.2],
  [-2547,30905,15],[-2556,30923,16.3],[-2573,30944,18.1],[-2592.4,30967.2,20]]],
 [4.2,[[-2517,30804,11.78],[-2518,30794,11.3],[-2516,30785,10.9],
  [-2510,30777,10.4],[-2501,30768,10],[-2493,30762,9.8],[-2485,30748,9.5],
  [-2473,30728,9.8],[-2465,30718,10.1],[-2447,30697,11.4],[-2432,30680,12.5],
  [-2417,30658,13.7],[-2405,30632,14.8],[-2401,30610,15.4],[-2403,30595,16]]]
]
export function clear(x,z){
 if(x< -2603||x> -2391||z<30585||z>30978)return false
 if((x+2510)**2+(z-30818)**2<24**2)return true
 for(const [w,path] of routes){
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[c,d]=path[i],u=c-a,v=d-b
   const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
   if((x-a-t*u)**2+(z-b-t*v)**2<(w+4)**2)return true
  }
 }
 return false
}

const asphalt=0x575a59,white=0xe2ded2,steel=0x909795
function ramp(g,height,w,path){
 let last
 for(let i=0;i<path.length;i++){
  const [x,z,y]=path[i],[a,b]=path[i-1]||path[i],[c,d]=path[i+1]||path[i]
  const len=Math.hypot(c-a,d-b),nx=(d-b)/len,nz=(a-c)/len
  const point=(u,h=0)=>[x+u*nx,y+h,z+u*nz]
  const toe=u=>{
   const p=point(u)
   p[1]=Math.min(y-.5,height(p[0],p[2])-.35)
   return p
  }
  const row=[toe(-w-2),point(-w),point(-w+.32,.025),point(-w+.45,.025),
   point(w-.45,.025),point(w-.32,.025),point(w),toe(w+2)]
  if(last){
   const colors=[0x777568,asphalt,white,asphalt,white,asphalt,0x777568]
   for(let j=0;j<colors.length;j++)g.quad(last[j],row[j],row[j+1],last[j+1],colors[j])
   if(w===4.5){
    const near=g.near(330)
    for(const j of [1,6]){
     const [px,py,pz]=row[j],[qx,qy,qz]=last[j]
     near.rod([qx,qy+.76,qz],[px,py+.76,pz],.105,steel,5)
     near.box(px,py+.37,pz,.12,.75,.12,steel)
    }
   }
  }
  last=row
 }
}

export function build({g,height}){
 const site=g.near(700)
 for(const [width,path] of routes)ramp(site,height,width,path)
 const circle=site.local(-2510,11.8,30818)
 let prev
 for(let i=0;i<=32;i++){
  const t=i*Math.PI/16
  const p=(r,y)=>[r*Math.cos(t),y,r*Math.sin(t)]
  const row=[p(10.7,.18),p(11,.15),p(11.12,0),p(19.5,0),p(21,-2.5)]
  if(prev){
   circle.tri([0,.55,0],row[0],prev[0],0x75804e)
   for(const [k,color] of [0xbfbdb1,0x989890,asphalt,0x737468].entries())
    circle.quad(prev[k],row[k],row[k+1],prev[k+1],color)
  }
  prev=row
 }
 // Lamps stand outside the bends, with short outreach arms over the lane.
 for(const [x,z,y,yaw] of [[-2452,30809,13.6,0],[-2476,30825,12.4,-1.57],
  [-2466,30845,12.3,1.57],[-2531,30819,11.8,0],[-2493,30804,11.8,2.4],
  [-2531,30876,13.2,3.45],[-2490,30744,9.5,.5],[-2442,30700,11.4,3.8]]){
  const lamp=site.near(440).local(x,y,z,yaw)
  lamp.rod([0,-4,0],[0,8.3,0],.085,steel,5)
  lamp.rod([0,8.28,0],[1.65,8.74,0],.06,steel,5)
  lamp.box(1.9,8.74,0,.85,.18,.35,0x485359)
  lamp.box(1.94,8.63,0,.68,.06,.28,0xeee7d1)
 }
 // Black and yellow directional chevrons facing the exit ramp.
 for(let i=-1;i<=1;i++){
  const board=site.near(280).local(-2501,11.98,30818+i*1.25,-Math.PI/2)
  board.box(0,.66,0,.065,1.36,.065,steel)
  board.box(0,1.41,0,1.17,.92,.06,0x232625)
  const tip=[-.47,1.41,-.035],inside=[-.01,1.41,-.035]
  board.quad(tip,[.02,1.83,-.035],[.48,1.83,-.035],inside,0xf1c335)
  board.quad(tip,inside,[.48,.99,-.035],[.02,.99,-.035],0xf1c335)
 }
}
