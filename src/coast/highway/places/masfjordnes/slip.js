import {southLandingGate} from '../../../boats/crossing.js'

// Station zero is the nose of the lowered ferry apron. The shore span
// rises towards the hinge, with local +Z pointing inland at Masfjordnes.
const run=12.5,apron=2.1,grade=(apron-1.55)/run
const {x:x0,z:z0,yaw}=southLandingGate
const c=Math.cos(yaw),s=Math.sin(yaw)
const level=z=>1.55+grade*Math.min(run,Math.max(0,z))
export const southRamp={...southLandingGate,run,apron,grade,level}

export function spanHeight(x,z){
 const u=c*(x-x0)-s*(z-z0),v=s*(x-x0)+c*(z-z0)
 return level(v)+(Math.abs(u)>4.6 ? .09 : 0)
}

// Surveyed alignments © OpenStreetMap contributors (ODbL), ways
// 1054472447/8, 1054472472 and 1534343347/8. The entry flares from
// Austfjordvegen into three holding lanes before the turn to the ferry.
const hinge=u=>[x0+u*c+run*s,z0-u*s+run*c]
const mouth=[[100.5,914.45],[100.5,924.85]],east=[[126.47,907.8],[128.53,912.2]]
export const queueEntry=[
 [[63.1,916.1],[62.8,920.1]],[[65,914.05],[65.2,920.42]],
 [[76,913.98],[76,923.1]],[[85,914.7],[85.2,925.52]],mouth
]
export const pierRoad=[
 east,[[150.8,893.94],[153.2,898.06]],[[159.5,888.2],[162.5,891.8]],
 [[166.3,880.92],[169.7,884.08]]
]
export const forecourt=[
 mouth[0],[106,908],hinge(-5.5),hinge(5.5),...east,[119.2,919.04],
 [118.93,931.8],[99.4,929.4],mouth[1]
]

// The unmarked eastern loop (367998024) returns from the forecourt
// to the pier. The fork (1054472446) follows the inside of the mole.
// Paired edges join the asphalt at each end without overlapping it.
const edge=(a,b,k)=>[a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])]
export const serviceLoop=[
 [edge(forecourt[6],forecourt[7],.5),edge(forecourt[6],forecourt[7],.82)],
 [[128.89,923.44],[129.65,927.46]],[[138.56,921.66],[139.34,925.68]],
 [[147.54,919.8],[148.62,923.76]],[[153.95,916.97],[155.54,920.15]],
 [[157.56,914.59],[159.79,917.49]],[[158.69,913.98],[162.25,916]],
 [[159.93,910.89],[163.89,911.99]],[[160.02,909.55],[164.08,908.99]],
 [[159.2,906.41],[163.04,904.95]],[[158.34,905.02],[161.6,902.54]],
 [[156.35,902.78],[159.21,899.84]],
 [edge(east[1],pierRoad[1][1],.85),pierRoad[1][1]]
]
export const moleRoad=[
 [serviceLoop[11][1],serviceLoop[10][1]],[[171.64,890.51],[174.3,893.63]],
 [[197.38,862.4],[200.4,865.16]]
]

// Use the very same boundary for the asphalt mesh and surface queries.
const perimeter=[...queueEntry.map(row=>row[0]),...forecourt.slice(1,4),
 ...pierRoad.map(row=>row[0]),...pierRoad.map(row=>row[1]).reverse(),
 ...forecourt.slice(6,-1),...queueEntry.map(row=>row[1]).reverse()]
const outline=rows=>[...rows.map(row=>row[0]),...rows.map(row=>row[1]).reverse()]
const loop=outline(serviceLoop),mole=outline(moleRoad)
function contains(points,x,z){
 let inside=false
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[i],[u,v]=points[j]
  if((b>z)!==(v>z)&&x<a+(u-a)*(z-b)/(v-b))inside=!inside
 }
 return inside
}
export function southApron(x,z){
 if(x<62||x>201||z<862||z>932)return
 if(contains(perimeter,x,z)||contains(loop,x,z)||contains(mole,x,z))return apron
}
