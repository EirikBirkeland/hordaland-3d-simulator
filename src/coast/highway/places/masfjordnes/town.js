import {laneClearance,laneGrade} from './paths.js'
import {civicGrade} from './civic-land.js'

// Minimum-area rectangles from OpenStreetMap footprints, © OpenStreetMap
// contributors, ODbL. See research/masfjordnes-village.md. Long axes
// follow local X. The optional last numbers are fitted plinth
// elevations. These are metres above the simulation datum.
const footprints=[
 [381751140,26.08,973.33,-0.493,30.34,11.51], // church
 [677827290,-57.62,1032.20,1.446,15.51,10.60,12], // house
 [677827292,-106.31,1059.87,-0.962,49.61,20.30], // office
 [677827295,-126.84,1010.40,-0.072,25.05,24.92], // retail
 [677827296,-136.09,985.64,1.067,9.98,8.69,2.1], // cabin
 [677827297,-115.98,979.63,1.140,11.97,8.20,3.2], // house
 [677827298,-121.11,963.62,1.102,9.62,7.90,2.4], // house
 [677827299,-103.32,955.53,1.014,13.80,11.08,3.1], // house
 [677827300,-72.06,951.98,0.814,10.95,8.63,8], // house
 [677827301,-63.58,932.29,0.841,13.78,8.93,4.1], // semidetached_house
 [677827302,-84.93,925.07,0.606,14.56,12.03,3.5], // apartments
 [677827303,-86.70,903.25,-0.876,8.50,7.31], // boathouse
 [677827304,-107.56,921.39,-0.767,12.00,11.80], // apartments
 [920037724,-76.44,898.13,0.875,5.48,5.47,1.6], // boathouse
 [920037726,-91.86,905.64,-0.859,11.96,4.61], // retail
 [920037728,4.74,971.02,-0.533,9.93,4.91], // warehouse
 [920037730,-59.21,889.57,-0.937,10.08,9.64,2.2], // house
 [920037732,-118.98,935.20,0.864,24.71,13.33], // retail
 [920037736,-65.07,943.28,-0.656,7.14,4.89,5.15], // garage
 [920037738,-53.86,920.46,0.859,16.94,7.29,4.25], // industrial
 [920037740,-106.92,963.75,-0.595,6.61,3.70,3.1], // garage
 [920037753,-0.23,880.75,1.537,7.98,5.09,1.8], // boathouse
 [920037755,-31.75,884.68,1.305,10.40,9.46,2.1], // boathouse
 [920037963,38.21,1023.21,-0.147,19.79,7.96,22], // barn
 [920037965,97.11,1013.92,0.399,13.50,8.60,21.2], // house
 [920037978,-128.76,1056.79,-0.655,10.35,6.28,1.96], // boathouse
 [920037979,-11.55,1014.12,0.706,8.63,8.27,20.45], // house
 [920037980,-149.41,1049.68,0.578,6.46,5.47,1.22], // boathouse
 [920037981,242.42,876.68,0.143,8.92,6.13,5.86], // cabin
 [920037982,-2.30,1037.32,1.263,14.87,8.43,20], // house
 [920037983,-2.50,1054.42,1.182,9.64,5.59,21.67], // barn
 [920037987,113.72,944.88,0.147,14.17,9.85,3.3], // house
 [920037989,200.38,993.98,0.166,5.39,4.75,33.05], // barn
 [920038328,112.20,1072.47,0.531,13.01,9.78,42.09], // service
 [920038330,-30.30,1072.00,0.691,15.22,12.95,20.32], // barn
 [920039300,-131.11,947.20,-0.553,12.39,10.80], // hotel
 [920039437,-134.93,1106.20,0.484,10.51,7.00,2.01], // barn
 [920039977,-153.30,1135.76,-0.261,10.61,7.15,1.77], // boathouse
 [920039989,-155.44,1143.53,-0.266,10.61,7.10,1.77], // boathouse
 [920039990,-157.55,1151.19,-0.266,10.60,7.05,1.77], // boathouse
 [1534773561,189.62,902.59,0.709,3.24,2.38], // service
]
export const towns=footprints.map(([id,x,z,yaw,w,d,level])=>({id,x,z,yaw,w,d,level,c:Math.cos(yaw),s:Math.sin(yaw)}))
export const parcel=id=>towns.find(b=>b.id===id)
function gap(b,x,z){
 const u=x-b.x,v=z-b.z
 return Math.max(Math.abs(b.c*u-b.s*v)-b.w/2,Math.abs(b.s*u+b.c*v)-b.d/2)
}
export function occupied(x,z,margin=0){return towns.some(b=>gap(b,x,z)<margin)}
export function townClearance(x,z){
 // Open pasture on the rise opposite the café, up to the orchard.
 // The hillside stands use wide clustered crowns. Keep the pasture edge
 // below them and leave the orchard to the individually planted rowans.
 const meadow=((x+61)/52)**2+((z-1028-.16*(x+61))/30)**2
 return meadow<1+.1*Math.sin(.29*x+.16*z)||(x> -51&&x< -15&&z>1016&&z<1039)||
  (x< -84&&x> -153&&z>1021&&z<1100)||occupied(x,z,3)||
  (x<68&&x> -109&&z<1067&&z>877&&laneClearance(x,z)<2.1)
}

// Three of the sheds are raised on piles. Cut into the bank without
// infilling the shallow water directly beneath the overhanging floors.
const piled=new Set([920037978,920037980,920039437])
const graded=towns.filter(b=>b.level!==undefined)
function ease(outside,reach){
 const t=Math.max(0,Math.min(1,outside/reach))
 return t*t*(3-2*t)
}

// Distance weights soften seams between neighbouring level plots. Keep
// the grade change clear of the building sill.
export function townGrade(x,z,h){
 // The houses between café and shop share a narrow sloping terrace.
 // Suppress two false humps in the coarse elevation samples between them.
 if(x< -98&&x> -140&&z>952&&z<1001){
  const blend=ease(Math.max(-130-x,x+108,962-z,z-991),10)
  h+=(Math.min(h,3.15+.036*(x+108))-h)*(1-blend)
 }
 // The farm sits on a narrow grass bench behind a low wall.
 if(x> -91&&x< -59&&z>1010&&z<1045){
  const alpha=ease(Math.max(-80-x,x+67,1021-z,z-1036),8)
  h+=(Math.min(h,12+.23*(x+67))-h)*(1-alpha)
 }
 let sum=0,weight=0,influence=0
 for(const b of graded){
  if(Math.abs(x-b.x)>23||Math.abs(z-b.z)>23)continue
  const outside=gap(b,x,z)
  if(outside>=8)continue
  const power=1-ease(outside-.95,b.level>10?7:4)
  const w=power/Math.max(.05,outside)**2
  if(w>0){
   sum+=(piled.has(b.id)?Math.min(b.level,h):b.level)*w
   weight+=w
   influence=Math.max(influence,power)
  }
 }
 if(weight>0)h+=(sum/weight-h)*influence
 // Haul-out strips from the three contiguous sheds on the western inlet.
 if(x< -151&&z>1127&&z<1158){
  const u=x+160-.267*(1144-z)
  if(u<0){
   const mask=ease(Math.max(1130-z,z-1154,-168-x),3)
   h=Math.min(h,1.77+.38*u+(h-1.77-.38*u)*mask)
  }
 }
 return laneGrade(x,z,civicGrade(x,z,h))
}
