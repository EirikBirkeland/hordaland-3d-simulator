// Tank sections in mm, from the narrow seat junction to the steering head.
// Forward, half width, crown, base, knee relief, width of the shoulder flash.
const stations=[
 [-153, 73, 808,771, 0, 0],
 [-142, 94, 830,750, 3, 0],
 [-118,113, 868,736, 7, 0],
 [ -85,132, 908,724,12, 2],
 [ -49,150, 943,720,16, 4],
 [ -10,167, 973,720,18, 6],
 [  32,184, 992,720,17, 8],
 [  74,195,1001,721,13,10],
 [ 108,200,1004,723, 8,12],
 [ 146,202,1005,725, 4,13],
 [ 181,201,1005,729, 0,13],
 [ 216,196,1004,735, 0,11],
 [ 252,188, 998,743, 0, 8],
 [ 282,178, 986,749, 0, 5],
 [ 309,164, 966,753, 0, 2],
 [ 335,144, 939,758, 0, 0],
 [ 359,117, 908,773, 0, 0],
 [ 378, 84, 877,793, 0, 0]
]
const metres=mm=>mm*.001
const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t)

export function tank({paint,batch}){
 const {red,scarlet,white,iron,alloy,black,carbon,rubber,gold}=paint
 const coat=batch('gloss'),trim=batch('matte'),metal=batch('metal')
 // The paint bands share the shell's edges, so they remain crisp when viewed at a grazing angle.
 const sections=stations.map(([f,w,h,b,k,flash])=>{
  const point=(x,d,inset=0)=>[w*x-inset,h-(h-b)*d,f]
  // Widen the carbon centre around the cap. The shoulder rolls over a
  // sharp ridge just above the knee pocket, with a tapered ivory inset.
  const centre=.087+flash*.01,edge=point(.77,.108)
  return [point(0,0),point(centre,.003),point(centre+.015,.004),point(centre+.045,.005),
   point(.32,.011),point(.48,.027),point(.615,.052),point(.7,.076),edge,
   [edge[0]+flash*1.91,edge[1]-flash*1.46,f],point(.967,.248),point(.996,.313),
   point(1,.411,k*.16),point(.988,.50,k*.55),point(.946,.59,k*.86),
   point(.912,.69,k),point(.879,.78,k),point(.838,.846,k*.83),
   point(.772,.909,k*.54),point(.63,.983),point(.46,1),point(0,1)]
 })
 coat.surface(sections.map(([centre,edge])=>{
  const [x,y,f]=edge
  return [[-x,y,f],centre,edge].map(p=>p.map(metres))
 }),carbon)
 for(const side of [-1,1]){
  const p=([x,y,f],out=0)=>[side*(x+out)*.001,y*.001,f*.001]
  function panel(start,end,c,m=coat){
   m.surface(sections.map(row=>row.slice(start,end+1).map(v=>p(v))),c)
  }
  panel(1,2,gold,metal)
  panel(2,3,scarlet)
  panel(3,8,red)
  const flash=sections.filter((_,i)=>stations[i][5]>0).map(row=>[p(row[8]),p(row[9])])
  for(const [start,end,color] of [[0,.74,white],[.74,1,carbon]]){
   const stripe=flash.map(([a,b])=>[mix(a,b,start),mix(a,b,end)])
   coat.surface(stripe,color)
   coat.tri(p(sections[2][8]),...stripe[0],color)
   coat.tri(p(sections[15][8]),...stripe.at(-1),color)
  }
  panel(9,13,red)
  panel(13,18,scarlet)
  panel(18,19,carbon)
  panel(19,21,carbon,trim)
  for(const row of [sections[0],sections.at(-1)]){
   for(let j=1;j<row.length-1;j++)if(j!==8)trim.tri(p(row[0]),p(row[j]),p(row[j+1]),black)
  }

  // Moulded knee pads hug the undercut. The grooves sweep forward onto the shoulder.
  function flank(i,j,out){
   const a=Math.floor(i),b=Math.floor(j)
   const at=row=>mix(row[b],row[b+1],j-b)
   return p(mix(at(sections[a]),at(sections[a+1]),i-a),out)
  }
  const footprint=[[2,14.7,15.3],[3,13.5,16.3],[4,12.9,16.7],[5,12.6,16.6],
   [6,12.3,16.3],[7,12,15.9],[8,11.8,15.2],[9,11.7,14.3],[10,12,12.8]]
  const pad=footprint.map(([i,top,bottom])=>Array.from({length:8},(_,j)=>
   flank(i,top+(bottom-top)*j/7,(j===0||j===7||i===2||i===10) ? .3 : 3.3)))
  trim.surface(pad,carbon)
  for(let i=3;i<=8;i++){
   const [,top,bottom]=footprint[i-2]
   const rib=[[-.12,3],[-.07,5],[.07,5],[.12,3]].map(([width,out])=>
    Array.from({length:7},(_,j)=>flank(i+.58-j*.14+width,top+.44+(bottom-top-.89)*j/6,out)))
   trim.surface(rib,rubber)
  }

  // A split, swept V follows the curve of the shoulder.
  const badge=(i,j)=>flank(i,j,2.25)
  metal.surface([[badge(10.35,11.18),badge(10.71,11.18)],
   [badge(10.57,11.96),badge(10.86,11.96)],
   [badge(10.91,12.94),badge(11.05,12.8)]],gold)
  metal.surface([[badge(11.73,11.18),badge(12.14,11.18)],
   [badge(11.41,11.96),badge(11.69,11.96)],
   [badge(11.14,12.74),badge(11.26,12.67)]],gold)
 }

 // Recessed quick-release filler, machined bezel and countersunk hex fasteners.
 const cap=(r,y,a)=>[r*Math.cos(a)*.001,y*.001,.16+r*Math.sin(a)*.001]
 function rings(m,c,...profile){
  m.surface(profile.map(([r,y])=>Array.from({length:40},(_,i)=>cap(r,y,i*Math.PI/20))),c,true)
 }
 rings(trim,rubber,[56,996],[56,1004],[54,1006],[48,1006])
 rings(metal,gold,[53,1005],[52,1007],[50,1008])
 rings(metal,alloy,[50,1008],[38,1008],[36,1006])
 rings(trim,black,[37,1006],[36,1007],[32,1007])
 rings(metal,iron,[34,1006],[33,1008],[31,1008.5],[25,1008.5])
 metal.rod(cap(0,1003,0),cap(0,1008.5,0),.025,iron,.025,40)
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3
  metal.rod(cap(44,1007,a),cap(44,1008.3,a),.0042,iron,.0038,12)
  trim.rod(cap(44,1008,a),cap(44,1008.6,a),.002,black,.002,6)
 }
 trim.box([0,1.0088,.161],.025,.0015,.042,carbon)
 metal.box([0,1.0096,.154],.017,.0007,.013,gold)
 trim.box([0,1.0101,.154],.011,.0004,.0025,rubber)
 metal.rod([-.016,1.009,.181],[.016,1.009,.181],.002,iron)
}
