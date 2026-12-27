import {random} from '../../../../../sites.js'
import {footprints} from './lots.js'
import {house} from './houses.js'
import {block} from './blocks.js'
import {shop} from './shop.js'
import {pavement} from './sidewalk.js'
import {build as hall} from './hall.js'
import {build as tower} from './tower.js'
import {build as fort} from './fort.js'
import {build as church} from './church.js'
import {build as fire} from './fire.js'
import {build as museum} from './museum.js'
import {build as hospital} from './hospital.js'
import {build as gamle} from './gamle.js'
import {build as maase} from './maase.js'
import {build as skute} from './skute.js'
import {build as skyline} from './skyline.js'

// Leave the wooded ridge above the terraces intact, and retain the park
// around Gamle Bergen. Limits follow the bend of the Sandviken shore.
export function clear(x,z){
 if(z>45400&&z<45700&&x>730&&x<940)return true
 if(z<42500||z>45400||x<0||x>1700)return false
 if(z<43600)return Math.abs(x-(z-42600)*.52-96)<105
 if(z<44000)return Math.abs(x-610-(z-43600)*1.16)<150
 return x>(z<45000?850:725)&&x<(z<45000?1430:1350)
}

// Modelled precincts take precedence over the procedural infill.
const reserved=[[522,43571,90],[669,43560,54],[972,44127,95],[1056,44681,50],
 [1189.68,44896.02,18],[1264,44965,28],[997,45250,108]]

// Åsaneveien ramps, Sandviksveien split and the Sjøgaten junctions.
const gaps=[[15353,15361],[15447,15455],[15559,15623],[15674,15686],[15760,15764],[16000,16004]]
function sections({points,ys,flags,halfWidths,w}){
 const rows=[]
 let s=0
 for(let i=1;i<points.length-1;i++){
  const [x,z]=points[i]
  if(z<42500||z>45400)continue
  const [a,b]=points[i-1],[c,d]=points[i+1]
  s+=Math.hypot(x-a,z-b)
  const closed=flags[i]||flags[i-1]||gaps.some(([lo,hi])=>i>=lo&&i<=hi)
  rows.push({x,z,s,i,y:ys[i],yaw:Math.atan2(c-a,d-b),w:halfWidths?.[i]??w*.5,closed})
 }
 return rows
}

// Carry the paving up to each shop door. Interpolate across the setback
// in short strips so entrances stay connected to the raised pavement.
function forecourt(g,height,row,x,y,z,yaw,w,d){
 const f=g.near(420).local(x,0,z,yaw)
 const span=Math.hypot(x-row.x,z-row.z)-row.w-1.56-d*.5
 const n=Math.max(2,Math.ceil(span/1.4))
 const count=Math.ceil(w/1.9)
 let last
 for(let i=0;i<=n;i++){
  const t=i/n,front=d*.5+span*t
  const edge=[]
  for(let j=0;j<=count;j++){
   const u=w*(j/count-.5),p=f.local(u,0,front)
   const h=Math.max(height(p.x,p.z)+.035,y+(row.y+.17-y)*t)
   edge.push([u,h,front])
   if(j&&last)f.quad(last[j-1],last[j],edge[j],edge[j-1],(i+j)%3?0x96948c:0x9b9993)
  }
  if(last)for(const j of [0,count]){
   const a=last[j],b=edge[j]
   f.quad(a,b,[b[0],b[1]-1.4,b[2]],[a[0],a[1]-1.4,a[2]],0x66635f)
  }
  last=edge
 }
}

function infill({g,height},rows){
 const rand=random(194717),lots=reserved.slice()
 // Reject footprints that cross the curved roadway, even on the return
 // leg of a tight bend, and step foundations to the downhill facade.
 function place(row,model,x,z,yaw,w,d,h){
  const r=Math.hypot(w,d)/2+.56
  if(z<42550||z>45396||x>1500)return
  for(const [u,v,radius] of lots)if((x-u)**2+(z-v)**2<(r+radius)**2)return
  for(const row of rows)if((x-row.x)**2+(z-row.z)**2<(row.w+1.9+r)**2)return
  const a=Math.cos(yaw),b=Math.sin(yaw)
  const samples=[height(x,z)]
  for(const u of [-w*.5,w*.5])for(const v of [-d*.5,d*.5])
   samples.push(height(x+a*u+b*v,z-b*u+a*v))
  const lo=Math.min(...samples),hi=Math.max(...samples)
  if(lo<.52||hi>164||hi-lo>(model===block?6:model===house?4.8:3.1))return
  const y=lo+.57*(hi-lo)+.1
  model(g,x,y,z,yaw,w,d,h,Math.floor(rand()*65536))
  if(row&&model===shop)forecourt(g,height,row,x,y,z,yaw,w,d)
  lots.push([x,z,r])
 }
 // In the surveyed district fit the known lots before filling the gaps.
 for(const [x,z,yaw,w,d,type,levels] of footprints){
  const model=[house,block,shop][type]
  const h=model===house ? .35+2.85*Math.min(3,levels||2):model===block ? .54+2.92*(levels||4):levels>=4?12.4:10.4
  place(null,model,x,z,yaw,w,d,h)
 }
 for(const tier of [0,1,2,3])for(const side of [1,-1]){
  if(side<0&&tier>1)continue
  let next=0
  for(const row of rows){
   const {s,x,z,yaw,w,closed}=row
   // Keep the waterfront open for the separate clusters of warehouses.
   if(s<next||closed||row.i>=16030||(row.i>=15623&&side<0))continue
   const city=z>44100
   if(city&&tier>0)continue
   const model=!tier&&city&&rand()<.5?shop:
    z<44100&&tier<2&&rand()<.48?block:house
   const width=model===house?6+rand()*3:model===block?19+rand()*9:11+rand()*4
   const depth=model===house?8+rand()*3:11+rand()*2
   const h=model===house?(rand()<.8?6.05:8.9):model===block?12.22+Math.floor(rand()*3)*2.92:10+rand()*2
   const setback=city?3+rand()*2:10+rand()*8
   const offset=side*(w+setback+Math.hypot(width,depth)*.5+tier*23)
   const dx=Math.cos(yaw)*offset,dz=-Math.sin(yaw)*offset
   place(row,model,x+dx,z+dz,yaw-side*Math.PI*.5,width,depth,h)
   next=s+width+2+rand()*6
  }
 }
}

export function build(site){
 const rows=sections(site.road)
 for(const detail of [fort,hall,tower,church,fire,museum,hospital,gamle,maase,skute,skyline])detail(site)
 infill(site,rows)
 let street=[]
 for(const row of rows){
  if(row.i<15624)continue
  if(!row.closed)street.push(row)
  if(row.closed||row===rows.at(-1)){
   for(const side of [-1,1])pavement(site.g,street,side)
   street=[]
  }
 }
}
