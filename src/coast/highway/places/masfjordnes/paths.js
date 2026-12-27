// Austfjordvegen access roads, © OpenStreetMap contributors (ODbL).
// X, Z in village coordinates, then optional fitted ground level. Allow
// for the square corners of the boathouse and uphill farmhouse models.
export const paths=[
 {id:608336503,r:1.46,points:[
  [25.65,907.47,3.6],[24.41,897.35,3.29],[22.84,890.66,2.76],[21.63,889.12,2.7],
  [18.19,887.94,2.67],[14.24,887.94,2.76],[4.13,889.88,3.07],[-5.22,889.84,3.47],
  [-27.1,892.76,3.78],[-49.13,896.2,3.82],[-56.24,898.03,3.43],[-66.18,901.5,2.76],
  [-74.06,905.31,2.33],[-85.18,914.11,2.1],[-89.36,918.16,2.1]
 ]},
 {id:608336291,r:1.39,points:[
  [-102.02,1024.4,3.68],[-96.11,1026.94,4.52],[-89.68,1030.21,5.12],
  [-85.38,1033.09,5.92],[-69.97,1043.4,9.37],[-56.46,1050.86,12.35],
  [-41.3,1055.86,15.32],[-28.64,1058.3,17.6],[-19.73,1057.88,18.82],
  [-13.9,1053.07,19.57],[-11.03,1044.27,19.95],[-6.53,1028.22,20.13],[-4.94,1019.89,20.47]
 ]},
 {id:608336295,r:1.51,points:[
  [6.05,901.24],[5.68,902.39],[4.08,907],[1.69,908.9],[-2.92,910.02],[-7.28,909.94],
  [-18.13,910.78],[-23.47,912.88],[-25.25,914.56],[-26.04,916.32],[-26.02,918.41],
  [-25.26,920.44],[-19.68,928.71],[-18.14,931.96],[-17.08,936.35],[-14.38,953.15],
  [-12.36,961.53],[-10.65,966.39],[-6.46,973.24],[-.34,980.18,10.755],
  [33.79,1009.35,18.85],[58.1,1019.06,21.86]
 ]},
 {id:608336277,r:1.21,points:[
  [-18.14,931.96],[-5.75,949.51],[-3.42,951.71],[-1.67,952.94]
 ]}
]

export const flare=s=>.72*Math.max(0,1-s/10)
const segments=[]
for(const {id,r,points} of paths){
 let dist=id===608336277?10:0
 for(let i=1;i<points.length;i++){
  const [x,z,y]=points[i-1],[X,Z,Y]=points[i],dx=X-x,dz=Z-z
  const len=Math.hypot(dx,dz),dy=y===undefined?0:Y-y
  segments.push({x,z,y,dx,dz,dy,inv:1/(len*len),r:r+.26,dist,len})
  dist+=len
 }
}
const clamp=t=>Math.max(0,Math.min(1,t))
export function laneClearance(x,z){
 let gap=Infinity
 for(const s of segments){
  const a=x-s.x,b=z-s.z,t=clamp((a*s.dx+b*s.dz)*s.inv)
  gap=Math.min(gap,Math.sqrt((a-t*s.dx)**2+(b-t*s.dz)**2)-s.r-flare(s.dist+t*s.len))
 }
 return gap
}

// Keep the church paths on their common continuous hillside. Elsewhere
// cut the sharpest banks and ease the outer slope back into the ground.
const graded=segments.filter(s=>s.y!==undefined)
export function laneGrade(x,z,h){
 if(x< -114||x>70||z<876||z>1071)return h
 // Keep the grass bank between the bus stop and the farmhouse open.
 // Ease the coarse terrain ridge back to a mown slope behind the kerb.
 if(x< -64&&z>999&&z<1040){
  const u=clamp(Math.max((1015-z)/16,(z-1029)/11,(x+73)/9,(-104-x)/10))
  const meadow=3.66+.184*(x+102)+.02*(z-1020)
  h-=Math.max(0,h-meadow)*(1-u*u*(3-2*u))
 }
 let best=121,level=h
 for(const s of graded){
  const a=x-s.x,b=z-s.z,t=clamp((a*s.dx+b*s.dz)*s.inv)
  const d=(a-t*s.dx)**2+(b-t*s.dz)**2
  if(d<best){best=d;level=s.y+t*s.dy}
 }
 const t=clamp((Math.sqrt(best)-2.55)/(z<935?3.5:8.45))
 return level+(h-level)*t*t*(3-2*t)
}
