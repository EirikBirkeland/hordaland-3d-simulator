// Split levels at the municipality. The north car park drains west from
// Austfjordvegen, a storey below the front door. The through road applies
// its own crown and shoulders afterwards, independent of this terrace.
const c=Math.cos(-.962),s=Math.sin(-.962)
export function laneLevel(x){return Math.max(2.02,3.66+.042*(x+102))}
function taper(from,to,edge,width){
 const t=Math.max(0,Math.min(1,edge/width))
 return from+t*t*(3-2*t)*(to-from)
}
export function civicGrade(x,z,h){
 if(x< -152||x> -80||z<1019||z>1096)return h
 const u=c*(x+106.31)-s*(z-1059.87),v=s*(x+106.31)+c*(z-1059.87)
 const forecourt=Math.max(-24.4-u,u-26,-14.2-v,v-(u< -4?4:11.4))
 const level=taper(7.09,3.82,v+(u< -4?8:2),8)
 h=taper(level,h,forecourt,4.2)
 // Keep the café slab to the north at 2.10 m, with a narrow strip
 // between its back wall and the lane for surface drainage.
 const north=Math.max(0,Math.min(1,(x+137)/5,(x+111)*-1/4))
 const lot=Math.max(-146-x,x+104,(1023+3.9*north-z)*2.1,z-1037,u+25)
 return taper(laneLevel(x),h,lot,4.6)
}
