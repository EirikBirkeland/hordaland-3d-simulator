import {concrete} from '../../../village/finishes.js'

// The county road ends at a four-way crossing. The three municipal
// approaches are scenery only. Their curves are estimates between the road
// end, the bus stop, and the existing shop forecourt (plan figures 5-8, 5-20).
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.min(1,Math.max(0,t))
const pavement=0x777875, gravel=0x989383
const cast=color=>({color,layer:concrete})
const tones=[.81,.97,.94,.85,.94,.99,.86,.96,.81]
const walkWidths=[0,.1,.91,1]

// Cross-sections ordered left to right while looking to the north. Keep
// short spans so that the strips follow the terrain triangles at the hollow.
function strip(g,point,stations,color=cast(pavement),widths=[0,.04,.19,.33,.5,.67,.81,.96,1]){
 let last
 for(let j=1;j<stations.length;j++){
  const a=stations[j-1],b=stations[j]
  const n=Math.ceil(Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(b[2]-a[2],b[3]-a[3])))
  for(let k=last?1:0;k<=n;k++){
   const [x,z,u,v]=a.map((f,i)=>mix(f,b[i],k/n))
   const next=widths.map(t=>point(mix(x,u,t),mix(z,v,t)))
   if(last){
    const edge=Math.max(fade(x,z),fade(u,v)),surface=edge>.33?cast(0x828271):edge>0?cast(0x7c7d74):color
    for(let i=1;i<next.length;i++){
     const lo=tones[i-1],hi=tones[i]
     g.quad(last[i-1],next[i-1],next[i],last[i],surface,[lo,lo,hi,hi])
    }
    for(const i of widths===walkWidths?[0]:[0,next.length-1]){
     const [p,q]=i?[last[i],next[i]]:[next[i],last[i]]
     g.quad(p,q,[q[0],q[1]-.26,q[2]],[p[0],p[1]-.26,p[2]],gravel)
    }
   }
   last=next
  }
 }
}

// Get close to the county road's squared-off end without overlapping it.
// The radial clearance function alone would leave a 2.8 m gap here.
const alignment=[[-65,-9],[-43,-6.5],[-20,-4],[-9,-2.65],[8,-2.65],[26,-1.55],
 [40,-2.35],[55,-2.35],[69,-5.85],[79,-9],[91,-14]]
function fade(x,z){
 return clamp((Math.max(-z-59,z-85,-x-71)+.53*Math.sin(2*x+z))/5)
}
function axis(z){
 for(let j=1;j<alignment.length;j++){
  const [a,b]=alignment[j-1],[c,d]=alignment[j]
  if(z<=c)return mix(b,d,(z-a)/(c-a))
 }
 return alignment.at(-1)[1]
}
function junction(g,point,shop){
 const road=alignment.map(([z,x])=>[x-2.55,z,x+2.55,z])
 strip(g,point,road)
 // The edge parallel to the Fv5582 end lies 10 cm behind its cap.
 for(const s of [-1,1]){
  const p=point(-.1,2.8*s),q=point(-.1,0)
  const h=point(-.1,3.38*s),a=point(-.1,8*s)
  const b=point(.5,5.85*s),c=point(1.62,4.36*s),d=point(3.3,3.67*s),e=point(6.28,3.4*s)
  const tri=(p,q,r,color)=>s>0?g.tri(p,q,r,color):g.tri(p,r,q,color)
  const y=point(0,0)[1]
  tri(q,p,[0,y,0],cast(pavement))
  tri(p,[0,y,2.8*s],[0,y,0],cast(pavement))
  tri(p,h,[0,y,2.8*s],gravel)
  tri(h,[0,y-.062,3.3*s],[0,y,2.8*s],gravel)
  for(const [l,r] of [[a,b],[b,c],[c,d],[d,e]])tri(h,l,r,cast(pavement))
 }
 // Nedgardsvika bends downhill into the village. Leave the proposed
 // widening and the proposed crossing markings out of the present street.
 strip(g,point,[[-5.2,-4.5,-5.2,5.5],[-6.8,-2.5,-6.8,4.3],[-9,-1.3,-9,3.4],
  [-13,-.05,-13,3.69],[-26,4.35,-26,8.04],[-43,10.83,-43,14.7],
  [-53,13.45,-53,17.25],[-65,15.16,-65,18.94],[-77,16.88,-77,20.69]])
 if(!shop)return
 // The parking entrance meets the side edge of the apron already in houses.js.
 const c=Math.cos(shop.yaw),s=Math.sin(shop.yaw)
 const p=d=>[shop.x+shop.w/2*c+(shop.d/2+d)*s,shop.z-shop.w/2*s+(shop.d/2+d)*c]
 function entrance(x,z){
  const r=point(x,z),dx=x-shop.x,dz=z-shop.z
  const side=dx*c-dz*s-shop.w/2,depth=dx*s+dz*c-shop.d/2
  r[1]=mix(r[1],Math.max(r[1]-.008,shop.y-.12-.15*depth),clamp(1-side/3))
  return r
 }
 // Share the apron mesh's exact one-metre stations at the join.
 strip(g,entrance,[[.2,48,.2,40.5],[2.8,47.64,2.8,41.69],[10,48.31,10,42.27],
  [17,49.49,17,43.29],[...p(4),...p(10)]],cast(0x777773),[0,1/6,2/6,.5,4/6,5/6,1])
}

// Section of a freestanding cast divider. Sloping flanks, clipped arrises,
// a darker toe at road level and recessed joints between the castings.
const profile=[[-.253,-.125],[-.253,.114],[-.127,.342],[-.094,.713],[-.071,.74],
 [.071,.74],[.094,.713],[.127,.342],[.253,.114],[.253,-.125]]
function walk(g,point,start,end){
 const breaks=[start,...alignment.map(a=>a[0]).filter(z=>z>start&&z<end),end]
 strip(g,point,breaks.map(z=>[axis(z)-4.84,z,axis(z)-2.55,z]),cast(0x93918a),walkWidths)
 const fine=g.near(80),mid=g.near(180)
 for(let k=1;k<breaks.length;k++){
  const a=Math.max(-58,breaks[k-1]),b=Math.min(84,breaks[k]),n=Math.ceil((b-a)/3.45)
  for(let j=0;j<n;j++){
   const z=mix(a,b,j/n)+.009,t=mix(a,b,(j+1)/n)-.009
   const h=v=>point(axis(v)-2.83,v)[1]
   const section=v=>profile.map(([u,y])=>[axis(v)-2.83+u,h(v)+y,v])
   const p=section(z),q=section(t)
   const tint=cast([0xacaaa1,0xb2b0a6,0xa9a89e,0xaeada3][(k+j)%4])
   for(let i=1;i<p.length;i++){
    const toe=i===1||i===9
    g.quad(p[i-1],q[i-1],q[i],p[i],toe?cast(0x888982):tint,toe?[.61,.62,.84,.84]:[.88,.95,.93,1])
   }
   for(let i=1;i<5;i++){
    const m=10-i
    g.quad(p[i-1],p[i],p[m-1],p[m],cast(0x777770))
    g.quad(q[m],q[m-1],q[i],q[i-1],cast(0x777770))
   }
   for(const v of [z+.38,t-.4]){
    const x=axis(v)-2.83,y=h(v)
    fine.box(x+.247,y+.055,v,.022,.081,.204,0x51534e)
    fine.box(x,y+.74,v,.057,.013,.111,0x92938c)
   }
   if(j===0||j===n-1||j%4===2){
    const v=z+.24,x=axis(v)-2.83,y=h(v)
    mid.box(x+.105,y+.613,v,.027,.116,.19,0x565a58)
    fine.box(x+.121,y+.613,v,.013,.081,.135,0xe6dcc2)
   }
  }
 }
}

// Both quays at Byrknes butikk have a flag. Leave the pedestrian opening
// and the vehicle entrance free. The eastern flag position is approximate.
function stop(g,point,x,z,yaw){
 const m=g.near(180).local(...point(x,z),yaw),f=m.near(80)
 const metal=0x979d9d,ink=0x252c30,blue=0x235692
 m.rod([0,-.22,0],[0,2.75,0],.034,metal,9)
 m.rod([0,-.18,0],[0,.12,0],.086,cast(0x86867b),10)
 m.box(0,2.52,.05,.44,.57,.035,metal)
 m.box(0,2.52,.074,.428,.556,.02,blue)
 m.box(0,2.56,.09,.354,.369,.014,0xf5f2e5)
 // Side-on bus pictogram cut from the face, with a small schedule case.
 f.box(0,2.556,.103,.302,.13,.013,ink)
 for(let i=-2;i<=2;i++)f.box(i*.055,2.581,.115,.044,.053,.013,0xeceadc)
 for(const dx of [-.095,.091])f.rod([dx,2.492,.097],[dx,2.492,.119],.026,ink,10)
 for(const y of [2.33,2.69])f.box(0,y,.02,.268,.03,.051,0x616e71)
 f.box(0,1.32,.07,.282,.414,.112,0x606970)
 f.box(0,1.324,.131,.249,.38,.015,0xefeddc)
 f.box(0,1.473,.141,.231,.039,.012,blue)
 for(let i=0;i<6;i++)f.box(-.011,1.41-.043*i,.141,.193,.012,.012,0x8d908b)
}

// Single overhead service along Søre garden, visible above the verge in
// the north-facing planning photograph. Pole spacing and fittings estimated.
function utility(g,point){
 const line=g.near(180),fine=g.near(80)
 let last
 for(const z of [-21,-8,23,54,79]){
  const x=axis(z)-5.69,y=point(x,z)[1]-.075
  g.rod([x,y-.28,z],[x,y+7.27,z],.103,0x655242,9)
  const a=[x+.178,y+6.92,z]
  line.rod([x,y+7.24,z],[x,y+7.31,z],.123,0x535658,9)
  for(const h of [6.89,7.06]){
   line.box(x+.03,y+h,z,.231,.045,.206,0x555d5e)
   fine.box(x+.139,y+h,z,.102,.047,.054,0x949997)
  }
  line.rod([x+.172,y+6.88,z],[x+.172,y+7.07,z],.038,0x343939)
  if(last){
   let p=last
   for(let j=1;j<=12;j++){
    const t=j/12,q=a.map((v,i)=>mix(last[i],v,t))
    q[1]-=.085*(z-last[2])*t*(1-t)
    // Overlap the spans slightly so adjacent end caps never coincide.
    line.rod(p,[q[0],q[1],q[2]+.006],.022,0x303232,5)
    p=q
   }
  }
  last=a
 }
}

export function build(site){
 const road=site.roads.find(r=>r.id===656)
 if(!road)return
 const [u,v]=road.points.at(-2),yaw=Math.atan2(site.z-v,u-site.x)
 const g=site.g.local(site.x,0,site.z,yaw)
 const terrain=(x,z)=>site.height(site.x+g.c*x+g.s*z,site.z-g.s*x+g.c*z)
 const point=(x,z)=>{
  const y=terrain(x,z)+.073,cap=clamp(1-Math.abs(x)/4)*clamp((7-Math.abs(z))/4)
  return [x,mix(y,road.ys.at(-1),cap)-fade(x,z)*.148,z]
 }
 const b=site.buildings.find(b=>b.id===920046026)
 junction(g,point,b&&{...b,x:g.c*(b.x-site.x)-g.s*(b.z-site.z),
  z:g.s*(b.x-site.x)+g.c*(b.z-site.z),yaw:b.yaw-yaw})
 walk(g,point,-65,-5)
 walk(g,point,6,46)
 strip(g,point,[[-7.19,46,-4.9,46],[-7.19,53,-4.9,53]],cast(0x93918a),walkWidths)
 walk(g,point,53,91)
 stop(g,point,-5.48,49.12,0)
 stop(g,point,.76,50.68,Math.PI)
 utility(g,point)
}
