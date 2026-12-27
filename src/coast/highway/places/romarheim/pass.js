import {corridor} from '../../roadside/corridor.js'
import {registerSign} from '../../roadside/registry.js'
import {concrete} from '../../../village/finishes.js'

// Metres south from Lille Matretunnelen along 661. Keep the Storevatnet
// turnout and the exits at either end of each bore completely open.
const banks=[
 // Nipetjørna and its smaller neighbours
 [6336,6452],[7604,8240],[8276,8508],[8564,8680],
 // Romarheimselva bends upstream of the two short bridges
 [12640,13156],[13224,13644],[13748,13876],[13980,14468]
]
const cuts=[[5272,5376,-1],[5920,5996,1],[6880,6984,-1],
 [7352,7472,1],[8732,8856,-1],[10512,10600,1],[11524,11652,-1],[12160,12244,1]]
const granite=[0x716f67,0x86877f,0x807e72,0x757976,0x676967,0x777674]

function snowPole(g,p,r){
 const h=1.86+.21*r,lean=.12*r-.03
 const at=y=>[p.x+lean*y*p.nx,p.ground+y,p.z+lean*y*p.nz]
 const body=0xf04a18
 g.rod(at(-.12),at(.18),.032,0x413f37,5)
 g.rod(at(.18),at(h-.26),.019,body,5)
 g.rod(at(h-.26),at(h-.10),.021,0xfbf3d8,5)
 g.rod(at(h-.10),at(h),.019,body,5)
}

// Fold the beam across its width. Lower the terminal bays away from the lane.
function rail(g,row){
 let prev
 for(let i=0;i<row.length;i++){
  const p=row[i],rise=Math.min(i,row.length-1-i,2)*.5
  const top=p.y+.02+.74*rise
  const at=(d,y)=>[p.x+p.nx*(d+.52*(1-rise)),y,p.z+p.nz*(d+.52*(1-rise))]
  const section=[at(.08,top),at(0,top-.066),at(.064,top-.154),at(0,top-.24),at(.08,top-.31)]
  if(prev)for(let k=0;k<4;k++)
   g.quad(prev[k],section[k],section[k+1],prev[k+1],k%2?0x939b9e:0xc5cbca)
  if(rise){
   const [x,,z]=at(.12,top)
   const base=Math.min(p.y,p.ground)-.18
   g.box(x,(base+top)/2,z,.11,top-base,.13,0x7f8789,Math.atan2(p.tx,p.tz))
  }
  prev=section
 }
}

// Follow the slope of each section with staggered courses of split stone.
function wall(g,row,hash){
 const stone=k=>({layer:concrete,color:granite[Math.floor(hash(k,29)*granite.length)]})
 for(let i=1;i<row.length;i++){
  const a=row[i-1],b=row[i]
  const point=(t,u,v)=>[a.x+(b.x-a.x)*t+u*a.nx,
   a.ground+(b.ground-a.ground)*t+v,a.z+(b.z-a.z)*t+u*a.nz]
  for(let j=0;j<3;j++){
   const key=3*a.s+j
   const h=j===0?-.19:j===1?.25:.49
   const top=j===0?.24:j===1?.48:.58
   const seam=j===1?[0,.18,.51,.84,1]:[0,.33,.65,1]
   for(let k=1;k<seam.length;k++){
    const t=seam[k-1],v=seam[k]-.003
    const d=.05*j-.04*hash(key,k),c=stone(key+23*k)
    const y=top+(j===2?.035*hash(key,12+k):0)
    const f=point(t,d,y),r=point(v,d,y)
    g.quad(point(t,d-.04,h),point(v,d-.04,h),r,f,c,[.62,.76,1.04,.94])
    if(j===2)g.quad(f,r,point(v,.64,y),point(t,.64,y),c)
   }
  }
  for(const t of [0,1])if(t?i===row.length-1:i===1)
   g.quad(point(t,-.04,-.2),point(t,.64,-.2),point(t,.64,.59),point(t,.10,.59),stone(a.s))
  g.quad(point(0,.64,-.19),point(1,.64,-.19),point(1,.64,.59),point(0,.64,.59),stone(a.s))
 }
}

export function pass({network,height,g}){
 const road=network.find(r=>r.id===661)
 if(!road)return
 const [site]=corridor([road],height,[],[]).routes
 if(!site)return
 const geo=g.near(300)
 function run(start,end,side,masonry){
  let row=[]
  function finish(){
   if(row.length>=(masonry?4:7)){
    if(masonry)wall(geo,row,site.hash)
    else rail(geo,row)
    // Use the roadside reservation list so subsequent procedural scenery
    // leaves the new shoulder free.
    const first=row[0].s,last=row.at(-1).s
    registerSign(road,(first+last)/2,side,last-first)
   }
   row=[]
  }
  for(let s=start;s<=end;s+=4){
   const p=site.sample(s,side,masonry?1.64:.27)
   if(p.blocked||p.rail||site.busy(s,side,4)||Math.abs(p.ground-p.y)>.38){finish();continue}
   const bank=site.sample(s,side,4.4)
   const rise=bank.ground-p.y
   if(masonry?(rise<.22||rise>1.23):rise>.45){finish();continue}
   row.push({...p,s})
  }
  finish()
 }
 for(const side of [-1,1])for(let s=5052.5;s<14500;s+=30){
  const p=site.sample(s,side,.86)
  if(p.blocked||p.y<180||Math.abs(p.ground-p.y)>.4||site.busy(s,side,3))continue
  snowPole(geo,p,site.hash(Math.floor(s)*side,12))
 }
 for(const [start,end] of banks)run(start,end,1,false)
 for(const [start,end,side] of cuts)run(start,end,side,true)
}
