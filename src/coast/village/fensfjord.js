// The outer edge is aligned with the straight face in the aerial reference.
// The dimensions and heights are approximate. Local +Z points out to sea.
const x0=418.5,z0=-506.7,yaw=.53,c=Math.cos(yaw),s=Math.sin(yaw)
const width=22,depth=10,level=2.14
const {abs,min,max}=Math
function fade(d){
 const t=max(0,min(1,d))
 return 1-t*t*(3-2*t)
}
export function landingHeight(x,z,y){
 if(x<386||x>440||z< -539||z> -490)return y
 const u=c*(x-x0)-s*(z-z0),v=s*(x-x0)+c*(z-z0)
 // Set the gravel back under the cap so the face stays vertical all the
 // way to the water. Retain the original contours on either side.
 const shoulder=fade((abs(u)-width/2)/5)
 const approach=fade((-v-depth)/7)*fade((v+depth-3)/3)*shoulder
 const lip=fade((abs(u)-width/2+2)/4)*fade((-v-depth+5)/3)*fade(v/4)
 const yard=y+(level-.07-y)*approach
 const cut=min(yard,-2.10)
 return yard+(cut-yard)*lip
}
export function fensfjord(v){
 const g=v.g.local(x0,level,z0,yaw),n=g.near(145)
 const mid=-depth/2
 g.box(0,-2.07,mid,width-.17,3.71,depth-.17,0x78776e)
 g.box(0,-.12,mid,width,.24,depth,0x9e978b)
 g.box(0,-2.21,mid,width-.14,.74,depth-.14,0x42483c)
 for(let i=1;i<6;i++){
  const u=width*(i/6-.5)
  n.box(u,.001,mid,.018,.004,depth-.1,0x888479)
  n.box(u,-1.01,-.082,.027,1.54,.01,0x565650)
 }
 g.box(0,.032,-.15,width,.064,.25,0xa6a195)
 // Low iron mooring posts, set behind the edge of the wearing course.
 for(const u of [-9,0,9]){
  n.box(u,.025,-.53,.43,.05,.36,0x423f38)
  n.rod([u,.05,-.53],[u,.32,-.53],.118,0x383936,10)
  n.rod([u,.29,-.53],[u,.35,-.53],.16,0x47443d,10)
 }
 v.ctx.decks.push({x:x0+s*mid,z:z0+c*mid,w:width,d:depth,y:level,yaw,thickness:3.92})
}
