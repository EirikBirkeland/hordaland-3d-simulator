import {wood,zinc,tiles,concrete,glass} from '../../../village/finishes.js'
import {sash} from '../masfjordnes/cottage.js'

// Romarheim kryss, Soltun and Nordli. Oriented footprints and road
// centrelines from OpenStreetMap contributors. Cladding and heights inferred.
const red=0x9b3b2d,cream=0xefe8d6,slate=0x414649,ochre=0xcb954c
const stone={layer:concrete,color:0x979592}
const lots=[
 [18065.5,7791.3,9.6,7.6,2.101,3.5,ochre,'home'],
 [18040.9,7805.2,6.4,3.9,.139,2.7,red,'shed'],
 [18106.4,7780,11.6,9.7,.946,5.3,cream,'home'],
 [18119.1,7796.6,15.1,7.5,2.407,3.4,0xceccbb,'home'],
 [18131.1,7813.2,8.9,4.3,2.358,2.9,0x755b45,'shed'],
 [18105.1,7838.1,12.2,6.8,2.248,4,red,'barn'],
 [17941.9,7955.8,9.6,4.9,2.723,3.6,0x80644e,'shed'],
 [18016.7,7910.2,17.2,15.7,2.965,5.6,0x858c91,'depot'],
 [18366.5,7938.5,12.7,10.5,3.019,4.9,cream,'home'],
 [18375.3,7898.5,9.5,9.1,1.502,3.6,red,'shed'],
 [18398.6,7883.5,20.2,12.5,3.057,5.7,red,'barn'],
 [18384.5,7865.3,9.2,7.6,.559,3.2,0x796045,'shed'],
 [18364.9,7912.8,6.6,5,1.464,3.2,red,'shed'],
 [18387.1,8159,12.6,8.7,2.111,4.9,red,'barn']
]
const roads=[
 [6.2,[[18000,7732],[18008,7734],[18015,7738],[18030,7747],[18042,7755],[18059,7768],[18105,7810],[18148,7848],[18218,7900],[18241,7920],[18335,7998],[18354,8013],[18388,8034],[18444,8055],[18480,8065]]],
 [4,[[18105,7810],[18101,7812],[18077,7813],[18045,7811]]],
 [3.6,[[17988,7835],[17985,7836],[17960,7832],[17943,7826],[17933,7828],[17931,7835],[17935,7863]]],
 [4,[[18080,9028],[18092,9025],[18110,9018],[18122,9008],[18128,8997],[18129,8991],[18121,8956],[18120,8933],[18135,8883],[18150,8864],[18168,8853],[18179,8853],[18187,8875],[18202,8927],[18228,8976],[18245,9050],[18256,9146],[18277,9186],[18318,9234],[18333,9265]]],
 [5,[[17994,7898],[18023,7894],[18026,7901]]],
 [6,[[17994,7694],[17987,7710],[17986,7736],[17994,7746]]],
 [8,[[18001,7678],[18008,7696],[18011,7713],[18016,7738]]],
 [13,[[18014,7711],[18019,7723],[18022,7742]]]
]
const fields=[[17918,7838,52,75],[17944,7940,37,66],[18077,7800,55,36],[18125,7820,38,44],[18029,7950,38,83],[18378,7910,72,94],[18396,8190,60,75],[18170,9035,49,107]]
export function villageClear(x,z){
 if(z<7650||z>9280||x<17850||x>18495)return false
 if(z<7770&&x>17976&&x<18034)return true
 for(const [u,v,a,b] of fields)if(((x-u)/a)**2+((z-v)/b)**2<1)return true
 for(const [w,line] of roads){
  for(let j=1;j<line.length;j++){
   const [a,b]=line[j-1],[c,d]=line[j]
   if(z<Math.min(b,d)-10||z>Math.max(b,d)+10||x<Math.min(a,c)-10||x>Math.max(a,c)+10)continue
   const dx=c-a,dz=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
   if((x-a-t*dx)**2+(z-b-t*dz)**2<(w/2+3)**2)return true
  }
 }
 return false
}

function homestead(b,w,d,h,color,type){
 const home=type==='home',depot=type==='depot',fine=b.near(320)
 const pitch=home?.64:depot?.16:.47,r=d/2+.4,peak=h+d/2*pitch
 const roof=home&&color===cream?0x8e4e37:slate
 b.box(0,-2.6,0,w+.06,5.2,d+.06,stone)
 for(const s of [-1,1]){
  const face=b.local(0,0,s*d/2,s<0?Math.PI:0),end=b.local(s*w/2,0,0,s*Math.PI/2)
  for(const [f,u] of [[face,w/2],[end,d/2]]){
   const paint=f.finish(depot?zinc:wood,[3.9,0,0],[0,4,0])(color)
   f.quad([-u,0,0],[u,0,0],[u,h,0],[-u,h,0],paint)
   if(f===end)f.tri([-u,h,0],[u,h,0],[0,peak,0],paint)
   if(home){
    for(const t of [-1,1]){
     sash(f,t*u*.62,1.48,1.27,1.34)
     if(h>4.7)sash(f,t*u*.62,4,1.15,1.21)
    }
    if(f===end)sash(f,0,h+.5,.86,1)
   }
  }
  const material=b.finish(home?tiles:zinc,[3.8,0,0],[0,0,4*s])(roof)
  b.box(0,peak-r*pitch/2+.06,s*r/2,w+.84,.16,r*Math.hypot(1,pitch)+.03,material,0,s*Math.atan(pitch))
  fine.box(0,peak-r*pitch-.04,s*r,w+.87,.14,.12,slate)
  for(const t of [-1,1]){
   fine.box(s*w/2,h/2,t*d/2,.16,h,.16,cream)
   fine.box(s*(w/2+.42),peak-r*pitch/2,t*r/2,.085,.2,r*Math.hypot(1,pitch)+.1,cream,0,t*Math.atan(pitch))
  }
  if(home&&s===1){
   face.box(0,1.1,.06,1.25,2.2,.14,0x453f39)
   sash(face.local(0,0,.1,0),0,1.58,.74,.73)
   face.box(0,-.48,.76,2.55,1,1.6,stone)
   face.box(0,2.59,.67,2.83,.14,1.74,slate,0,.13)
   for(const t of [-1,1])face.box(t*1.1,1.2,1.39,.13,2.4,.13,cream)
   b.box(-w*.27,peak-.1,.72,.7,2.1,.72,0x6c635b)
   b.box(-w*.27,peak+1,.72,.84,.17,.87,slate)
  }else if(!home&&s===1){
   const H=Math.min(h-.36,4.3),W=Math.min(w*.56,4.3)
   for(const x of depot?[-5,0,5]:[0]){
    face.box(x,H/2,.04,W+.23,H+.25,.16,cream)
    face.box(x,H/2,.14,W,H,.08,depot?slate:0x6b3931)
    if(depot){
     for(let j=0;j<10;j++)face.near(210).box(x,j*.43,.189,W,.035,.033,0x73787b)
     for(const t of [-1,0,1])face.box(x+1.29*t,2.35,.2,1.12,.52,.03,glass(0x334853))
    }else for(const t of [-1,1]){
     face.near(270).box(x+t*W/4,H/2,.2,.1,Math.hypot(H,W/2),.06,cream,0,0,t*Math.atan(W/(2*H)))
    }
   }
  }
 }
}

// Scenic branches off the main E39 ribbon. Sample each shoulder separately.
function branch(g,height,w,line,index){
 const h=(x,z)=>height(x,z)+.065+index*.012
 let last
 for(let i=1;i<line.length;i++){
  const [x,z]=line[i-1],[u,v]=line[i],L=Math.hypot(u-x,v-z),N=Math.ceil(L/1.85)
  const nx=(v-z)/L,nz=(x-u)/L,bridge=x===18092&&z===9025
  for(let k=0;k<=N;k++){
   const t=k/N,X=x+(u-x)*t,Z=z+(v-z)*t
   const pt=offset=>{
    const a=X+nx*offset,b=Z+nz*offset
    return [a,bridge?h(x,z)*(1-t)+h(u,v)*t:h(a,b),b]
   }
   const row=[pt(-w/2),pt(w/2)]
   if(last&&k){
    g.quad(last[0],row[0],row[1],last[1],index===0||index>4?0x666769:0x968e7e)
    if(bridge){
     for(const j of [0,1]){
      const lift=([a,b,c],y)=>[a,b+y,c]
      g.rod(row[j],lift(row[j],1),.06,slate)
      for(const y of [.5,1])g.rod(lift(last[j],y),lift(row[j],y),.055,0x959b9d)
      g.quad(last[j],row[j],lift(row[j],-.62),lift(last[j],-.62),stone)
     }
    }
   }
   last=row
  }
 }
}

function stops(g,height){
 for(const [x,z,s] of [[17986,7736,1],[18011,7713,-1]]){
  const b=g.local(x,height(x,z),z,s*Math.PI/2)
  b.box(0,-.23,0,3.9,.68,2.3,stone)
  b.box(0,1.16,-.88,3.48,2.3,.12,b.finish(wood,[4,0,0],[0,4,0])(0x744332))
  b.box(0,2.39,0,3.96,.17,2.22,slate,0,-.09)
  b.box(0,.57,-.43,2.83,.13,.45,ochre)
  for(const t of [-1,1]){
   b.box(t*1.68,1.18,0,.11,2.31,1.83,red)
   b.box(t*1.68,1.18,.91,.14,2.4,.14,cream)
  }
  b.rod([2.45,-.5,.8],[2.45,2.94,.8],.042,slate)
  const p=b.local(2.45,2.63,.8,Math.PI/2)
  p.box(0,0,0,.5,.67,.08,0x1557a0)
  for(const t of [-1,1]){
   p.box(0,.07,t*.05,.39,.43,.026,cream)
   p.box(0,.05,t*.07,.31,.145,.019,slate)
   p.box(0,.08,t*.085,.25,.071,.013,cream)
  }
 }
 // Eviny Romarheim pedestal and holstered leads
 const c=g.local(18023,height(18023,7721)+.17,7721,-1.84)
 c.box(0,-.23,0,2.8,.64,1.2,stone)
 c.box(0,1.04,0,.95,1.94,.72,cream)
 c.box(0,1.35,.37,.84,1.16,.052,0x202630)
 c.box(0,1.49,.41,.35,.25,.03,0x82b4c1)
 c.box(0,1.99,0,1,.19,.79,0x07ac92)
 for(const s of [-1,1]){
  c.rod([s*1.16,0,.3],[s*1.16,.88,.3],.072,0xeeb727)
  c.rod([s*1.16,.62,.3],[s*1.16,.74,.3],.073,slate)
  let prev
  for(let j=0;j<=14;j++){
   const a=j*Math.PI/14,p=[s*(.51+.26*Math.sin(a)),1.74-1.37*Math.sin(a)-.24*j/14,.13-.32*Math.cos(a)]
   if(prev)c.rod(prev,p,.024,0x202429)
   prev=p
  }
 }
}

export function village({g,height}){
 const local=g.near(1500)
 for(const [x,z,w,d,a,h,color,type] of lots){
  homestead(local.local(x,height(x,z)+.48,z,a),w,d,h,color,type)
 }
 roads.forEach(([w,line],i)=>branch(local,height,w,line,i))
 stops(local.near(480),height)
 const farm=local.near(550)
 for(const [x,z,n,angle] of [[17965,7907,6,1.56],[18010,7957,8,1.27],[18157,9020,7,1.32],[18366,7980,6,.35]]){
  for(let i=0;i<n;i++){
   const a=x+Math.cos(angle)*i*1.55,b=z+Math.sin(angle)*i*1.55
   const f=farm.local(a,height(a,b)+.63,b,-angle)
   f.rod([0,0,-.64],[0,0,.64],.68,0xe3e3d9,12)
   for(const s of [-1,1])f.rod([0,0,.64*s],[0,0,.68*s],.59,0xd4d8d1,12)
  }
 }
 for(const [x,z,u,v] of [[17974,7857,17968,7949],[18001,7934,18013,8035],[18138,9001,18142,9086],[18050,7821,18094,7822],[18318,7962,18386,7999]]){
  const n=Math.ceil(Math.hypot(x-u,z-v)/3)
  let prev
  for(let i=0;i<=n;i++){
   const a=x+(u-x)*i/n,b=z+(v-z)*i/n,h=height(a,b)
   const at=y=>[a,h+y,b]
   farm.rod(at(-.23),at(1.09),.067,0x776047,6)
   if(prev)for(const y of [.41,.88])farm.near(170).rod(prev(y),at(y),.019,0x8c928c,4)
   prev=at
  }
 }
}
