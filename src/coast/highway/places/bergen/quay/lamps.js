import {edge,quayY} from './wharf.js'

const iron=0x293334

function lantern(f){
  f.rod([0,-.18,0],[0,.66,0],.135,iron)
  f.rod([0,.65,0],[0,3.64,0],.065,iron)
  f.box(0,3.64,0,.34,.09,.34,iron)
  f.box(0,4.18,0,.59,.065,.59,iron)
  const close=f.near(90)
  for(let i=0;i<4;i++){
    const side=f.local(0,0,0,i*Math.PI/2)
    const a=[-.15,3.68,.15],b=[.15,3.68,.15],c=[.25,4.15,.25],d=[-.25,4.15,.25]
    side.quad(a,b,c,d,0xffefc8,[.77,.77,1,1])
    side.tri([-.29,4.21,.29],[.29,4.21,.29],[0,4.47,0],iron)
    side.near(90).rod(a,d,.021,iron,4)
  }
  close.rod([0,4.42,0],[0,4.55,0],.038,iron,5)
  close.shadow(0,.014,0,.63,.63,.45)
}

function bench(f){
  for(const x of [-.68,.68]){
    f.box(x,.11,0,.105,.58,.39,iron)
    f.box(x,.61,-.215,.075,.51,.075,iron,0,-.12)
  }
  for(let j=0;j<3;j++)f.box(0,.44,j*.16-.16,1.92,.075,.145,0x976442)
  for(let j=0;j<2;j++)f.box(0,.66+j*.15,-.16-j*.018,1.92,.13,.055,0xa06b46,0,-.12)
  f.near(90).shadow(0,.014,0,2.18,.93,.37)
}

export function lamps({g,height}){
  // Follow the two granite edges. Local +Z faces Vågen.
  for(let i=1;i<edge.length;i++){
    const [x,z]=edge[i-1], dx=edge[i][0]-x,dz=edge[i][1]-z
    const row=g.near(210).local(x,0,z,-Math.atan2(dz,dx))
    function place(distance,build){
      const p=row.local(distance,0,-5)
      if(p.x+p.z>=47219)return // South end of the promenade paving.
      const y=Math.max(quayY,height(p.x,p.z)+.1)
      build(p.local(0,y,0))
    }
    const end=Math.hypot(dx,dz)-6
    for(let d=12;d<end;d+=23){
      place(d,lantern)
      if(d+5<end && (d-12)%46===0)place(d+5,bench)
    }
  }
}
