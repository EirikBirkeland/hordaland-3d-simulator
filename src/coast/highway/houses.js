import {matreStructure,matreHomes} from './places/matre/town.js'
import {depot} from './places/duesund/depot.js'
import {duesundFarm} from './places/duesund/farm.js'
import {getJSON} from '../../sites.js'
import * as T from '../../../vendor/three/three.module.js'
import {batch} from '../village/batch.js'
import {wood,zinc,tiles,glass,concrete} from '../village/finishes.js'

// Oriented rectangles derived from OSM footprints. Heights without a mapped
// storey count, paint, openings and roof treatments are scenic estimates.
const paint=[0xe4decd,0x98352b,0x967044,0xe7e4d8,0x643f31,0xc1bfac,0x716d61,0xd6d5ce]
const slates=[0x47484a,0x43474b,0x5b5750,0x993e29,0x424448,0x894230]
const glazing=[0x283940,0x3f535b,0x22313a,0x3c4448,0x353a3a].map(glass)
const {sin,cos,min,max,PI}=Math
// Each label is attached to the building containing its mapped amenity.
// Typography, facade details and forecourts are original approximations.
// Optional fourth value turns the entrance to the short side by the road.
// These footprints are built in full in places/hosteland and places/brekkestranda.
const bespoke=new Set([920039322,920039284,920039134,920039627,920039246,920039607,920038970,
 920042527,920042740,920046391,920046393,920046159])
const fronts={
 920039284:['Duesund brannstasjon','#8f241c',3.58],
 920038960:['Nordbygda skule','#394f59',2.98],
 920039134:['SPAR   Hosteland','#186039',3.87],
 368636723:['Joker   Haugsvær','#29613a',3.87],
 368636725:['Haugsvær Auto','#9e3325',3.87],
 920046044:['Matkroken Dalsøyra','#8b2925',3.87,-1],
 920046257:['SPAR   Eivindvik','#186039',3.87,-1],
 677656981:['Gulen kommunehus','#354d5c',2.98],
 920044680:['Eivindvik skule','#394f59',2.98],
 920044767:['Dalsøyra skule','#394f59',2.98],
 920043628:['Joker   Brekke','#29613a',3.87],
 920046026:['Joker   Byrknesøy','#29613a',3.87],
 920042667:['Dinge Landhandel','#723526',2.78],
 440463251:['Oppedal Servicesenter','#334956',2.98,1]
}

function nameboard(ctx,site){
 const {x,y,z,d,yaw,id,kind}=site
 const [name,color,high]=fronts[id]
 const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1024,96):
  typeof document!=='undefined'?document.createElement('canvas'):null
 if(!canvas)return
 canvas.width=1024;canvas.height=96
 const c=canvas.getContext('2d')
 c.fillStyle=color;c.fillRect(0,0,1024,96)
 c.fillStyle='#fffdf0';c.font='bold 76px sans-serif';c.textAlign='center'
 c.fillText(name,512,74,959)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(9.6,.9),new T.MeshLambertMaterial({map}))
 const f=d/2+(kind==='retail'?.56:.183)
 mesh.name=name
 mesh.position.set(x+f*sin(yaw),y+high,z+f*cos(yaw))
 mesh.rotation.y=yaw
 ctx.coast.add(mesh)
 return mesh
}

function apron(g,site,height){
 const {x,y,z,w,d,yaw,kind}=site
 const front=g.near(590).local(0,0,d/2)
 const width=min(w,38),depth=kind==='school'?4:site.id===920043628?5:10
 const c=cos(yaw),s=sin(yaw)
 function at(u,v,offset=0){
  const ground=height(x+u*c+(d/2+v)*s,z-u*s+(d/2+v)*c)
  const level=max(ground-y+.065,-.12-.15*v)
  return [u,level+offset,v]
 }
 for(let j=0;j<depth;j++){
  const n=Math.ceil(width/1.5)
  for(let i=0;i<n;i++){
   const a=width*(i/n-.5),b=width*((i+1)/n-.5)
   const p=at(a,j),q=at(a,j+1),r=at(b,j+1),t=at(b,j)
   front.quad(p,q,r,t,j===0?0xaaa9a1:0x696a68)
   if(j===depth-1)front.quad(q,[a,q[1]-1.2,j+1],[b,r[1]-1.2,j+1],r,0x747575)
   for(const side of [-1,1])if(side===1?i===n-1:i===0){
    const h=side===1?t:p,k=side===1?r:q
    front.quad(h,k,[k[0],k[1]-1.2,k[2]],[h[0],h[1]-1.2,h[2]],0x747575)
   }
  }
 }
 if(kind==='retail'&&depth>=7)for(const side of [-1,1]){
  for(let u=3.8;u<width/2-.3;u+=2.68){
   const a=u*side,b=a+.115
   for(let j=2;j<7;j++)front.quad(at(a,j,.032),at(a,j+1,.032),at(b,j+1,.032),at(b,j,.032),0xebe6d9)
  }
  const [u,v,f]=at(2.1*side,2)
  front.box(u,v+.47,f,.13,1,.13,0xd6b244)
  front.box(u,v+.78,f,.14,.14,.14,0x454441)
 }
}

function panel(g,x,y,z,w,h,c,tones){
 const a=x-w/2,b=x+w/2
 g.quad([a,y,z],[b,y,z],[b,y+h,z],[a,y+h,z],c,tones)
}

function build(g,{w,d,kind,levels,id,base,compact},profile){
 const hall=(kind==='warehouse'||kind==='industrial'||kind==='yes')&&d>17
 const utility=hall||['warehouse','industrial','garage','garages','barn','boathouse','service','shed'].includes(kind)
 const large=['office','civic','commercial','retail','school','kindergarten','apartments','hotel'].includes(kind)
 const shop=kind==='retail'
 const church=kind==='church',fire=id===920039284
 const flat=profile?false:large||d>16&&!church
 // Graphite gables by the Haugsvær and Matre pins.
 const graphite=id===920036771||id===920039447
 const roof=profile?profile[1]:graphite?0x3d4247:utility?0x565857:slates[id%slates.length]
 const wall=profile?profile[0]:church?0xeceae1:hall?(id%2?0x66747b:0xabb4b3):utility?(id%3?0x96382c:0x705445):large?(shop?0xdad8c6:0xb4b1a5):paint[id%paint.length]
 const trim=wall===0xe4decd||large?0x55534b:0xf0edde
 const count=profile?profile[2]:levels||(utility||shop||w<10||kind==='cabin'?1:large||id%3===1?2:1)
 const floor=hall?min(11,5.5+w*.08):utility?min(5.1,2.35+w*.107):shop?5.1:large?3.21:2.78
 const h=count*floor,rise=flat?0:min(d*(utility?.235:.328),4)
 const close=g.near(230),mid=g.near(590)
 if(!compact)g.box(0,-base/2,0,w-.1,base,d-.1,0x86847c)
 for(let i=0;i<4;i++){
  const side=i%2,L=side?d:w
  const face=g.local(0,0,0,i*PI/2).local(0,0,(side?w:d)/2)
  const plank=face.finish(hall?zinc:large?concrete:wood,[2.4,0,0],[0,2.4,0])(wall)
  panel(face,0,0,0,L,h,plank,[.73,.73,.94,.94])
  if(side&&rise)face.tri([-L/2,h,0],[L/2,h,0],[0,h+rise,0],plank)
  if(hall){
   if(compact)panel(face,0,-base,0,L,base,0x777973)
   const bays=max(1,Math.floor(L/10))
   for(let j=0;j<bays;j++){
    const x=L*((j+.5)/bays-.5)
    panel(face,x,h-2.1,.065,L/bays-.64,1.15,glazing[1])
    if(i===0){
     panel(face,x,0,.05,5.6,4.5,0x4a5055)
     panel(face,x,.09,.09,5.2,4.18,0xb5b9b9)
     if(!compact)panel(face,x,2.74,.13,4.87,.78,glazing[3])
    }
   }
   continue
  }
  // Across fields or down by a jetty, keep each building's silhouette,
  // glazing and textured siding in one batch. Reserve fittings and
  // freestanding eaves for homes facing the road at close range.
  if(compact){
   panel(face,0,-base,0,L,base,0x807e76)
   if(utility){
    if(!i)panel(face,0,0,.05,min(L*.68,5),min(h-.18,3.88),kind==='garage'?0x90918c:0x60352c)
   }else{
    const n=max(1,min(9,Math.floor(L/3.3))),pitch=L/n
    for(let j=0;j<n;j++)for(let level=0;level<count;level++){
     const door=!level&&!i&&j===Math.floor(n*.5)
     panel(face,(j+.5)*pitch-L/2,level*floor+(door?0:.78),.072,
      door?1.08:min(2.4,pitch*.52),door?2.16:1.43,door?0x553b31:glazing[(id+j+level)%5])
    }
   }
   continue
  }
  const front=face.near(590),details=face.near(230)
  for(const sign of [-1,1])panel(front,sign*(L-.14)*.5,0,.025,.14,h,trim)
  if(utility){
   if(fire&&i===0){
    for(const x of [-5.3,0,5.3]){
     panel(front,x,0,.05,4.72,3.14,trim)
     panel(front,x,0,.09,4.47,3.02,0x983528)
     for(let j=0;j<5;j++)panel(front,x+(j-2)*.83,1.39,.117,.77,.54,glazing[2])
    }
    continue
   }
   if(i===0||i===1){
    const bw=min(L*.68,4.6),bh=min(h-.22,3.88)
    panel(front,0,0,.035,bw+.22,bh+.095,trim)
    panel(front,0,0,.06,bw,bh,kind==='garage'?0x888a85:0x6e3025)
    for(let j=0;j<7;j++)panel(details,0,.16+j*bh/7,.09,bw,.024,0x3b3531)
    panel(details,0,bh*.72,.09,bw*.84,.32,glazing[0])
   }
   continue
  }
  const n=max(1,Math.floor(L/2.6)),pitch=L/n
  for(let j=0;j<n;j++)for(let level=0;level<count;level++){
   const x=pitch*(j+.5)-L/2
   const door=!level&&!i&&j===Math.floor(n*.5)
   const bottom=floor*level+(door?0:shop?.38:.81)
   const a=shop?pitch*.93:door?1.07:large?1.79:1.22
   const b=shop?2.92:door?2.15:1.36
   panel(front,x,bottom,.04,a+.16,b+.09,trim)
   panel(front,x,bottom+.06,.079,a,b,door&&!shop?0x604130:glazing[(id+j+level)%5],[.71,.71,1.16,1.16])
   if(door){
    details.box(x,-.103,.38,a+.38,.2,.78,0x918f86)
    panel(details,x,bottom+b*.51,.103,a*.63,b*.37,glazing[2])
    details.box(x,b+.36,.5,a+.64,.13,1.09,roof)
   }else{
    panel(details,x,bottom+.04,.109,.055,b,trim)
    panel(details,x,bottom+.75*b,.111,a,.054,trim)
   }
  }
  if(shop&&i===0){
   front.box(0,3.87,.25,L+.24,.84,.57,fronts[id]?.[1]??0x6c3930)
   front.box(0,3.49,.7,L+.36,.14,1.48,0x464849)
   for(let j=-1;j<=1;j++)details.box(j*(L*.46),1.7,1.14,.17,3.4,.17,trim)
  }
 }
 if(compact){
  const a=w/2+.25,b=d/2+.23
  const top=h+rise,edge=h-.46*rise/d
  for(const sign of [-1,1]){
   const cover=g.finish(utility?zinc:tiles,[2,0,0],[0,-2*rise/b,sign*2])(roof)
   g.quad([-sign*a,top,0],[-sign*a,edge,sign*b],[sign*a,edge,sign*b],[sign*a,top,0],cover)
  }
  return
 }
 if(church){
  const tower=g.local(-w*.39,h,0)
  tower.box(0,1.64,0,4.44,4.7,4.44,wall)
  for(let i=0;i<4;i++){
   const side=tower.local(0,0,0,PI*i/2)
   side.tri([-2.48,3.94,2.48],[2.48,3.94,2.48],[0,10,0],0x38393d)
   for(const x of [-.66,.66])panel(side,x,2.74,2.24,.63,.93,0x3f4248)
  }
  tower.box(0,10,0,.135,2.5,.135,0x6d6654)
  tower.box(0,10.68,0,.14,.133,1.14,0x6d6654)
 }
 if(flat){
  g.box(0,h+.135,0,w+.46,.28,d+.46,roof)
  mid.box(w*.18,h+.55,0,min(4,w*.4),.63,min(2.4,d*.32),0x868982)
 }else{
  const angle=Math.atan2(rise,d/2),span=(d/2+.34)/cos(angle)
  for(const sign of [-1,1]){
   const z=sign*(d/2+.34)/2,y=h+rise-span*sin(angle)*.5+.065
   const covering=g.finish(utility?zinc:tiles,[2,0,0],[0,-2*sin(angle),sign*2*cos(angle)])(roof)
   g.box(0,y,z,w+.66,.175,span,covering,0,sign*angle)
   for(const s of [-1,1])mid.box(s*(w/2+.35),y,z,.091,.227,span+.065,trim,0,sign*angle)
   close.box(0,h-.12,2*z,w+.68,.12,.125,0x393a3a)
  }
  if(!utility)mid.box(-w*.25,h+rise+.22,.31,.52,1.35,.6,0x66554b)
 }
}

export async function houses(ctx,roads,height){
 const {buildings}=await getJSON('public/data/hosteland-houses.json')
 const {g,finish,update}=batch(ctx)
 const objects=ctx.highwayBuildings=[],signs=[]
 const nearby=new Set()
 for(const road of roads)for(const [x,z] of road.points)nearby.add(Math.floor(x/512)+','+Math.floor(z/512))
 const regional=roads.some(road=>road.id>=600)
 for(const [x,z,w,d,yaw,kind,levels,id,distance] of buildings){
  if(ctx.bergen?.contains(x,z))continue
  // Matre has two purpose-built service structures. The halls are underground.
  if(id===728195708||id===920039200||id===550059246)continue
  if(!regional&&distance!=null)continue
  let found=false
  for(let u=-1;u<=1&&!found;u++)for(let v=-1;v<=1&&!found;v++)
   found=nearby.has((Math.floor(x/512)+u)+','+(Math.floor(z/512)+v))
  if(!found)continue
  const c=cos(yaw),s=sin(yaw),middle=height(x,z)
  const samples=[middle]
  for(const u of [-w/2,0,w/2])for(const v of [-d/2,0,d/2])
   if(u||v)samples.push(height(x+c*u+s*v,z-s*u+c*v))
  const hi=max(...samples),lo=min(...samples)
  if(!Number.isFinite(hi)||hi<.15||hi-lo>min(9,2+.38*w)||middle<-.4&&kind!=='boathouse')continue
  const y=max(.87,middle+.38,hi-.45)
  const compact=distance>45&&kind!=='church'&&!fronts[id]
  const turn=fronts[id]?.[3]??0
  const site={x,z,y,w:turn?d:w,d:turn?w:d,yaw:yaw+turn*PI/2,kind,levels,id,compact,r:.5*Math.hypot(w,d),base:y-lo+.79}
  const frame=g.near(2400).local(x,y,z,site.yaw)
  if(duesundFarm(frame,site,height,g)){site.compact=true;objects.push(site);continue}
  if(bespoke.has(id)){objects.push(site);continue}
  if(matreStructure(frame,site,height)){objects.push(site);continue}
  const profile=matreHomes.get(id)
  if(profile)site.compact=false
  build(frame,site,profile)
  if(fronts[id]){
   const sign=nameboard(ctx,site)
   if(sign)signs.push(sign)
   apron(frame,site,height)
  }
  objects.push(site)
 }
 if(roads.some(road=>road.id===500))depot(g,height,ctx)
 finish()
 return {objects,update(frame){
  update(frame)
  const {camera}=frame
  for(const sign of signs)sign.visible=camera.userData?.fullRange||sign.position.distanceToSquared(camera.position)<350**2
 }}
}
