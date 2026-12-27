import {ShapeUtils,Vector2} from '../../../../../vendor/three/three.module.js'
import {concrete} from '../../../village/finishes.js'

const ink=0x141819, red=0xca2628, white=0xfffeef
const steel=0x96a0a3, rim=0xc1c9c8, strap=0x68767b

function arc(x,y,r,a=0,b=360,n=44){
 return Array.from({length:n+(b-a<360?1:0)},(_,i)=>{
  const t=(a+(b-a)*i/n)*Math.PI/180
  return new Vector2(x+r*Math.cos(t),y+r*Math.sin(t))
 })
}

// Cut the numerals and ring into the same surface. At highway viewing
// distances even several millimetres of separation can give depth flicker.
function print(g,loop,holes,color){
 const points=[loop,...holes].flat().map(p=>[p.x,p.y,.016])
 for(const [a,b,c] of ShapeUtils.triangulateShape(loop,holes)){
  g.tri(points[a],points[b],points[c],color)
 }
}

function speedPlate(g,speed){
 const zero=r=>[...arc(.104,.055,r,0,180,10),...arc(.104,-.055,r,180,360,10)]
 const first=speed===40?[
  [-.114,.135],[-.069,.135],[-.149,-.037],[-.073,-.037],
  [-.073,.024],[-.034,.024],[-.034,-.037],[-.008,-.037],
  [-.008,-.074],[-.034,-.074],[-.034,-.135],[-.073,-.135],
  [-.073,-.074],[-.191,-.074],[-.191,-.037]
 ].map(([x,y])=>new Vector2(x,y)):[
  ...arc(-.103,-.05,.085,150,455,34),
  new Vector2(-.057,.135),new Vector2(-.106,.135)
 ]
 const edge=arc(0,0,.39),outer=arc(0,0,.38),field=arc(0,0,.301)
 const second=zero(.081),counter=zero(.041)
 print(g,edge,[outer],white)
 print(g,outer,[field],red)
 print(g,field,[first,second],white)
 print(g,second,[counter],ink)
 print(g,counter,[],white)
 const hole=speed===60?[arc(-.103,-.05,.045,0,360,28)]:[]
 print(g,first,hole,ink)
 if(hole.length)print(g,hole[0],[],white)
 // Formed aluminium edge and recessed back.
 for(let i=0;i<edge.length;i++){
  const a=edge[i],b=edge[(i+1)%edge.length]
  g.quad([a.x,a.y,.016],[a.x,a.y,-.014],[b.x,b.y,-.014],[b.x,b.y,.016],rim)
  g.tri([0,0,-.014],[b.x,b.y,-.014],[a.x,a.y,-.014],steel)
 }
}

function speedSign(g){
 const fine=g.near(80), mid=g.near(180)
 g.rod([0,-.22,0],[0,.078,0],.119,{layer:concrete,color:0x918e80},14)
 g.rod([0,.069,0],[0,.164,0],.058,strap,12)
 g.rod([0,.14,0],[0,2.293,0],.037,steel,12)
 fine.rod([0,2.286,0],[0,2.301,0],.041,strap,12)
 fine.rod([-.07,.12,0],[.07,.12,0],.012,steel,6)
 // Back-to-back plates on both verges at the open-road speed change.
 speedPlate(g.local(0,2.06,.081),40)
 speedPlate(g.local(0,2.06,-.081,Math.PI),60)
 for(const y of [1.895,2.225]){
  fine.rod([0,y-.025,0],[0,y+.025,0],.045,strap,12)
  for(const side of [-1,1]){
   mid.box(0,y,.052*side,.602,.037,.031,strap)
   fine.box(side*.062,y,0,.058,.033,.077,steel)
   fine.rod([side*.071,y,-.057],[side*.071,y,.057],.012,rim,6)
   for(const z of [-.048,.048])fine.rod([side*.26,y,z],[side*.26,y,z*.56],.01,rim,6)
  }
 }
}

export function addBrekkeRoad(site){
 // Yndesdalsvegen, OSM 1537111147 / 1537111146. The mapped 60 to 40
 // boundary falls between two samples of the resmoothed road centreline.
 const road=site.roads.find(r=>r.id===625)
 if(!road)return
 const [a,b]=road.points[25],[c,d]=road.points[26]
 const yaw=Math.atan2(a-c,b-d)
 const station=site.g.local(site.x-83.323,0,site.z+47.739,yaw)
 for(const side of [1,-1]){
  const pole=station.local(side*(road.w/2+1.3),0,0)
  speedSign(pole.local(0,site.height(pole.x,pole.z),0))
 }
}
