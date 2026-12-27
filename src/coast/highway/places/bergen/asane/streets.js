// Simplified centrelines of the urban frontage roads, OpenStreetMap contributors.
// The E39 grade separations are intentionally left to the highway geometry.
const streets=[
  // Åsamyrane north and Liamyrane
  [3.85,[[2676,37078],[2640,37052],[2612,37043],[2492,37026],[2456,37028],[2418,37039],[2354,37079],[2291,37123],[2249,37150],[2195,37174],[2132,37188],[2028,37207],[1988,37217],[1908,37250],[1803,37298],[1779,37313],[1733,37334],[1718,37354],[1719,37405],[1729,37464],[1738,37531],[1748,37575],[1792,37674],[1814,37716],[1796,37759],[1741,37834],[1690,37909]]],
  // West side, Ikea turn to Myrdalsvegen
  [4.7,[[1710,37164],[1698,37178],[1684,37209],[1665,37230],[1647,37240],[1605,37257],[1583,37277],[1570,37308],[1573,37340],[1566,37392],[1549,37446],[1490,37561],[1463,37593],[1444,37606],[1381,37654],[1348,37686],[1298,37774],[1252,37810],[1188,37831],[1162,37862],[1160,37898],[1184,37922],[1198,37951],[1206,37992],[1203,38018],[1183,38140],[1148,38349],[1135,38381],[1117,38399],[1092,38418],[1084,38451]]],
  // East of the motorway
  [3.6,[[1330,37978],[1386,38058],[1400,38089],[1410,38139],[1409,38201],[1393,38330],[1374,38409],[1353,38459],[1296,38495],[1287,38552],[1273,38635],[1260,38670],[1236,38695],[1209,38709],[1159,38725],[1128,38745],[1097,38778],[1032,38868],[1000,38926],[956,39034],[946,39086]]],
  // Hesthaugvegen and the terrace loop
  [4,[[559,38408],[622,38447],[704,38491],[731,38497],[820,38493],[912,38472],[988,38466],[1035,38445],[1084,38451],[1120,38453]]],
  [2.55,[[718,38954],[741,38946],[781,38955],[798,38951],[812,38931],[845,38914],[883,38864],[901,38812],[909,38778],[904,38745],[886,38718],[858,38685],[825,38629]]]
]

const grid=new Map()
const cell=n=>Math.floor(n/64)
for(const [w,path] of streets){
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z
    const line={x,z,dx,dz,inv:1/(dx*dx+dz*dz),radius2:(w+2.8)**2}
    for(let a=cell(Math.min(x,u)-8);a<=cell(Math.max(x,u)+8);a++){
      for(let b=cell(Math.min(z,v)-8);b<=cell(Math.max(z,v)+8);b++){
        const k=b*128+a
        if(!grid.has(k))grid.set(k,[])
        grid.get(k).push(line)
      }
    }
  }
}
export function clear(x,z){
  if(x<540 || x>2690 || z<37010 || z>39100)return false
  const lines=grid.get(cell(z)*128+cell(x))
  if(!lines)return false
  for(const l of lines){
    const a=x-l.x,b=z-l.z,t=Math.max(0,Math.min(1,(a*l.dx+b*l.dz)*l.inv))
    if((a-t*l.dx)**2+(b-t*l.dz)**2<l.radius2)return true
  }
  return false
}

export function build({g,height}){
  const roads=g.near(1050)
  for(const [w,path] of streets){
    const normals=path.map((_,i)=>{
      const [x,z]=path[Math.max(0,i-1)],[u,v]=path[Math.min(path.length-1,i+1)]
      const d=Math.hypot(u-x,v-z)
      return [(v-z)/d,(x-u)/d]
    })
    let previous,travel=0,nextLamp=16
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z)
      const n=Math.ceil(d/3.2),a=normals[i-1],b=normals[i]
      for(let j=i===1?0:1;j<=n;j++){
        const t=j/n,dx=a[0]*(1-t)+b[0]*t,dz=a[1]*(1-t)+b[1]*t
        const row=[-w-1.25,-w,0,w,w+.47].map(r=>{
          const X=x+(u-x)*t+r*dx,Z=z+(v-z)*t+r*dz
          return [X,height(X,Z)+.075,Z]
        })
        if(previous){
          for(let k=0;k<4;k++)roads.quad(previous[k],row[k],row[k+1],previous[k+1],
            k===0?0x999890:k===3?0x87857d:0x666766)
        }
        previous=row
        if(w>3 && travel+d*t>=nextLamp){
          nextLamp+=43
          const [X,Y,Z]=row[0],lamp=roads.near(550).local(X,Y,Z,Math.atan2(-dz,dx))
          lamp.box(0,3.9,0,.12,7.8,.12,0x989e9c)
          lamp.box(.62,7.8,0,1.32,.08,.08,0x979e9f)
          lamp.box(1.42,7.79,0,.83,.14,.33,0xb8bcb7)
        }
      }
      travel+=d
    }
  }
}
