import {concrete} from '../../../village/finishes.js'

const stone=color=>({layer:concrete,color})
const {sin,cos,PI,hypot}=Math
const steel=0x939f9f, iron=0x435456

// The raised walk ends in a dropped kerb on the Matre side. Use the same
// mitres as the bridge so both edges meet the existing cast deck exactly.
function bridgeEnd({g,roads,height}){
 const road=roads.find(r=>r.id===502)
 if(!road)return
 const {points,ys,flags,w}=road
 const end=flags.lastIndexOf(2)+1
 if(!end||points.length<=end+6)return
 const path=g.near(180)
 const side=i=>{
  const dx=points[i+1][0]-points[i][0],dz=points[i+1][1]-points[i][1],d=hypot(dx,dz)
  return [dz/d,-dx/d]
 }
 let last
 for(let j=0;j<=5;j++){
  const i=end+j,[x,z]=points[i],[a,b]=side(i-1),[c,d]=side(i)
  const k=1/(1+a*c+b*d),nx=k*(a+c),nz=k*(b+d)
  const p=(u,h)=>[x+nx*(w/2+u),ys[i]+h,z+nz*(w/2+u)]
  const taper=[1,1,1,1,.55,0][j],y=.15*taper
  const toe=p(2.08,0)
  const section=[p(.065,-.09),p(.085,y-.033),p(.117,y),p(.26,y),
    p(1.99,y-.008*j),p(2.08,y-.008*j-.038),p(2.08,height(toe[0],toe[2])-ys[i]-.24)]
  if(last){
   const finishes=[0x85877e,0xbcbbb1,0xaaa89e,0x81827d,0x96968c,0x7a807b]
   for(let n=0;n<6;n++)path.quad(last[n],section[n],section[n+1],last[n+1],stone(finishes[n]))
   if(j===5){
    for(const n of [0,1,2,3,4]){
     const down=([x,y,z])=>[x,y-.35,z]
     path.quad(section[n],section[n+1],down(section[n+1]),down(section[n]),stone(0x77786d))
    }
   }
  }
  // A short returned handrail above the sloping abutment.
  if(j<3){
   const rail=p(1.81,1.11),foot=p(1.81,.326)
   if(j){
    // Let the end caps sit inside the new uprights.
    const join=([x,y,z])=>j===1?[x,y,z]:[x-.02*nz,y,z+.02*nx]
    path.rod(join(last.rail),rail,.057,steel,8)
    path.rod(join(last.foot),foot,.034,iron)
    path.rod(rail,p(1.81,.14),.055,steel,8)
    path.box(...p(1.81,.16),.21,.046,.22,iron,Math.atan2(-nz,nx))
    for(let t=1;t<16;t++){
     const lerp=(v,n)=>v+(rail[n]-v)*t/16
     const [X,Y,Z]=last.rail.map(lerp)
     path.near(80).rod([X,Y-.79,Z],[X,Y,Z],.016,0x82918e,5)
    }
   }
   section.rail=rail
   section.foot=foot
  }
  last=section
 }
}

// OSM 9673684435 at the west end of the crossing. The letter slot has a
// folded rain lip above it and a small collection card on the opening panel.
function postBox({x,z,height,g}){
 x+=9.9
 z+=51.91
 const a=g.local(x,height(x,z),z,2.79).near(180)
 a.box(0,-.07,.28,1.12,.36,1.41,stone(0x96948a))
 a.box(0,.13,0,.34,.05,.31,iron)
 a.rod([0,.15,0],[0,.77,0],.065,steel,10)
 a.box(0,.676,0,.35,.09,.26,0x742d23)
 a.box(0,1.04,0,.49,.686,.34,0xb92b20)
 a.box(0,1.373,0,.515,.075,.369,0xce3622)
 a.box(0,1.227,.174,.398,.074,.013,0x321d1d)
 a.box(0,1.271,.193,.444,.03,.085,0xe24930,0,.19)
 const detail=a.near(80)
 detail.box(0,.938,.175,.446,.422,.014,0x87281e)
 detail.box(0,.941,.182,.429,.408,.013,0xc53525)
 detail.box(-.047,.965,.193,.21,.144,.012,0xeee8d4)
 detail.box(-.047,1.02,.201,.21,.033,.008,0x853126)
 detail.rod([.145,.941,.18],[.145,.941,.204],.019,steel,9)
 for(const y of [.93,.952,.975])detail.box(-.061,y,.201,.145,.005,.006,0x747776)
}

function bed(g,rand){
 const n=24,rim=stone(0xb4ab98)
 const point=(i,r,h)=>[cos(i*2*PI/n)*r,h,sin(i*2*PI/n)*r]
 for(let i=0;i<n;i++){
  const strip=(r,y,R,Y,c)=>g.quad(point(i,r,y),point(i+1,r,y),point(i+1,R,Y),point(i,R,Y),c)
  strip(1.37,-.14,1.39,.29,stone(i%5===0?0x867f75:0x929087))
  strip(1.39,.29,1.42,.31,stone(0x6e7064))
  strip(1.42,.31,1.42,.375,rim)
  strip(1.42,.375,1.395,.4,stone(0xcac5b4))
  strip(1.395,.4,1.22,.4,rim)
  strip(1.22,.4,1.22,.3,stone(0x776f60))
  g.tri(point(i,1.22,.3),[0,.4,0],point(i+1,1.22,.3),0x4b3b2a)
 }
 const bloom=g.near(80)
 for(let i=0;i<86;i++){
  const t=2.4*i,r=1.06*Math.sqrt(i/86)
  const x=r*cos(t),z=r*sin(t),h=.54+(.38+.21*rand())*(1.16-r)
  const leaf=[0x446338,0x557340,0x728543,0x809351][i%4]
  for(let j=0;j<6;j++){
   const a=j*PI/3+t,l=.11+.15*rand(),u=.071*sin(a),v=-.071*cos(a)
   const tip=[x+l*cos(a),h-.14*rand(),z+l*sin(a)]
   const y=(h+.29)*.53
   g.quad([x,.31,z],[x-u,y,z-v],tip,[x+u,y,z+v],leaf,[.46,.86,1.16,.95])
  }
  if(i<17||i%3===0)continue
  const flower=[0xd89082,0xd9be63,0xeae4cf,0xbf625d][i%4]
  bloom.rod([x,.34,z],[x,h,z],.009,0x687e3d,4)
  for(let p=0;p<5;p++){
   const a=t+p*2*PI/5
   bloom.tri([x,h,z],[x+.066*cos(a),h+.04,z+.066*sin(a)],
    [x+.066*cos(a+1.18),h+.04,z+.066*sin(a+1.18)],flower)
  }
  bloom.disc(x,h+.015,z,.025,.025,0xe4ac41)
 }
}

// Rounded shoulders on clipped beech hedges. Individually lifted sections
// keep the bottom of the planting buried in the verge on the rising ground.
function hedge(f,ground,rand,x,z,u,v,h){
 const length=hypot(x-u,z-v),n=Math.ceil(length/.38)
 const row=f.local(x,0,z,Math.atan2(u-x,v-z))
 const leaves=row.near(80)
 let prev
 for(let i=0;i<=n;i++){
  const s=i*length/n,y=ground(x+(u-x)*i/n,z+(v-z)*i/n),top=y+h+.083*rand()
  const w=.43+.08*rand()
  const profile=[[-.39,y-.1,s],[-w,top-.25,s],[-.34,top-.03,s],
   [0,top,s],[.32,top-.025,s],[w,top-.29,s],[.4,y-.1,s]]
  const palette=[0x455c30,0x617536,0x708546,0x788a49,0x637b41,0x475f32]
  if(prev)for(let j=0;j<6;j++){
   const a=.87+.2*rand()
   row.quad(prev[j],profile[j],profile[j+1],prev[j+1],palette[j],[a,a,1,1])
   for(let k=0;k<3;k++){
    const t=rand(),[X,Y]=profile[j], [U,V]=profile[j+1]
    const b=X+(U-X)*t,c=Y+(V-Y)*t,d=s-rand()*.33
    leaves.tri([b-.025,c-.07,d],[b+.045,c+.083,d+.035],
     [b+.105*Math.sign(b),c+.06,d+.103],rand()<.5?0x61733a:0x859652)
   }
  }
  if(!i||i===n)for(let j=1;j<6;j++)
   row.tri(profile[0],profile[j],profile[j+1],0x516734)
  prev=profile
 }
}

function courtyard({x,z,g,height},rand){
 // Aligned with the barnehage frontage. Leave the two existing groups of
 // trees outside the apron, and run the narrow end up to the front step.
 const f=g.local(x,0,z,.5987).near(180)
 function ground(u,v){
  const p=f.local(u,0,v)
  return height(p.x,p.z)
 }
 const surface=(u,v)=>Math.max(3.769,ground(u,v)+.05)
 const mix=(a,b,t)=>a+(b-a)*t
 const rows=[[3.52,-2.91,3.14,9.8],[5.7,-1.2,5.7,8.5],
  [9,-1.2,9,8.5],[11,-1.2,11,9.25],[14,-1.2,14,9.25],
  [18,-1.2,18,9.25],[21,.7,21,8.1],[25,1,25,7],[29,1,29,7],
  [30.24,1,30.24,7],[33.1,1,33.1,7]]
 let prev
 const chip=stone(0x85847e),side=stone(0x787267)
 const down=([u,y,v])=>[u,y-.34,v]
 function edge(a,b){f.quad(a,b,down(b),down(a),side)}
 function row(a,b,t){
  const line=[]
  for(let i=0;i<=12;i++){
   const u=mix(mix(a[0],a[2],i/12),mix(b[0],b[2],i/12),t)
   const v=mix(mix(a[1],a[3],i/12),mix(b[1],b[3],i/12),t)
   line.push([u,surface(u,v),v])
   if(i&&prev)f.quad(prev[i-1],prev[i],line[i],line[i-1],chip)
   if(i&&(!prev||b===rows.at(-1)&&t===1))edge(line[i-1],line[i])
  }
  if(prev)for(const i of [0,12])edge(prev[i],line[i])
  prev=line
 }
 row(rows[0],rows[0],0)
 for(let i=1;i<rows.length;i++)for(let k=1;k<=4;k++)row(rows[i-1],rows[i],k/4)
 bed(f.local(11.4,surface(11.4,4),4),rand)
 for(const line of [[5.25,-3.6,12.6,-3.6,.82],[4.6,-5.1,5.05,-14.7,.94],
  [5.25,11,5.02,20,.79],[5.25,10.7,17.4,10.7,.89],
  [19.2,10.7,20.1,20,1.05],[19.1,9.1,25.3,8.3,.89],[26,8.3,30.2,8.3,.93],
  [32.7,8.3,39,8.3,.94]])hedge(f,ground,rand,...line)
 const gate=f.local(31.46,4.115,8.29)
 gate.box(0,-.165,-.01,2.46,.33,2.60,stone(0xa5a196))
 for(const dir of [-1,1]){
  gate.box(dir*1.06,.57,0,.092,1.36,.092,iron)
  gate.box(dir*1.06,1.259,0,.11,.023,.11,steel)
  for(const y of [.19,1.14])gate.box(dir*.51,y,0,1.016,.047,.047,iron)
  for(let i=0;i<9;i++)gate.rod([dir*(.05+i*.114),.2,0],[dir*(.05+i*.114),1.14,0],.013,steel)
 }
 gate.box(0,1.069,-.031,.23,.077,.062,0x404d4e)
}

// Walk from the commercial entrance. The skew at the lower end follows
// the road edge, independent of the rotation of the front landing.
function walk({g,buildings,height}){
 const b=buildings.find(b=>b.id===920039291)
 if(!b)return
 const f=g.local(b.x,0,b.z,b.yaw).local(0,0,b.d/2).near(180)
 const sand=stone(0x9a9384),edge=stone(0x807d70)
 const lower=([x,y,z])=>[x,y-.28,z]
 let prev
 for(let i=0;i<=20;i++){
  const t=i/20,w=1.04+.76*Math.pow(t,9)
  const line=[-w,0,w].map(x=>{
   const z=1.26+t*(12.36+.118*x)
   const p=f.local(x,0,z)
   const y=Math.max(height(p.x,p.z)+.037,3.791-.05*(13.62-z))
   return [x,y,z]
  })
  if(prev){
   for(let k=0;k<2;k++)f.quad(prev[k],line[k],line[k+1],prev[k+1],sand)
   for(const k of [0,2])f.quad(prev[k],line[k],lower(line[k]),lower(prev[k]),edge)
  }
  prev=line
 }
}

export function build(site){
 let seed=96736
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 bridgeEnd(site)
 postBox(site)
 courtyard(site,rand)
 walk(site)
}
