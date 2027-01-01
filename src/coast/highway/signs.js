import {distancePanel,duesundSigns} from './places/duesund/signs.js'
import * as T from '../../../vendor/three/three.module.js'
import {zones} from '../bike/zones.js'
import {batch} from '../village/batch.js'
import {section,isOpen,registerSign} from './roadside/registry.js'

// Place names, directions and changes of speed follow the OSM routes. The
// roadside furniture and the distances of the advance signs are illustrative.
const white='#fffef0',ink='#111719',yellow='#ffc62c',blue='#085398'
const {max,min,hypot,atan2,abs}=Math

function signSheet(size=4096,height=2048,scale=1){
 const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(size,height):
  typeof document!=='undefined'?document.createElement('canvas'):null
 if(!canvas)return
 canvas.width=size;canvas.height=height
 const c=canvas.getContext('2d')
 if(!c)return
 const slots=new Map(),positions=[],uv=[],indices=[]
 const rows=new Uint16Array(Math.floor(height/(120*scale)))
 function draw(key,w,h,paint){
  if(slots.has(key))return slots.get(key)
  // Let discs and short place names share a row with full-width boards.
  const width=100*w/h,pw=min(496*scale,Math.ceil(1.12*scale*width))
  const i=rows.findIndex(x=>x+pw+8<=size),x=rows[i]+4,y=120*scale*i+4
  rows[i]+=pw+8
  c.save()
  c.translate(x,y)
  c.scale(pw/width,1.12*scale)
  paint(width)
  c.restore()
  const rect=[x/size,y/height,pw/size,112*scale/height]
  slots.set(key,rect)
  return rect
 }
 function text(t,x,y,px,width,color=ink){
  c.fillStyle=color
  c.font='bold '+px+'px Arial, sans-serif'
  c.textAlign='center'
  c.textBaseline='alphabetic'
  c.fillText(t,x,y+px*.345,width)
 }
 function face(frame,w,h,dy,type,label,ref,arrow){
  const speed=type==='speed',place=type==='place',tunnel=type==='tunnel'
  const [u,v,du,dv]=draw([type,label,ref,arrow].join('/'),w,h,W=>{
   if(type==='distance'){distancePanel(c,W,label,ref);return}
   if(type==='county'){
    c.fillStyle=white;c.fillRect(-1,-1,W+2,102)
    c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(3,3,W-6,94)
    text(label,W/2,51,76,W-21)
    return
   }
   if(type==='end60'){
    c.fillStyle=white
    c.beginPath();c.arc(50,50,50,0,Math.PI*2);c.fill();c.clip()
    text('60',50,50,48,59,'#686965')
    c.rotate(-Math.PI/4);c.fillStyle='#3b4042'
    for(let i=-2;i<=2;i++)c.fillRect(-56,69+i*6,112,2.4)
    return
   }
   if(speed){
    c.fillStyle='#cc2528'
    c.beginPath();c.arc(50,50,50,0,Math.PI*2);c.fill()
    c.fillStyle=white
    c.beginPath();c.arc(50,50,39,0,Math.PI*2);c.fill()
    text(label,50,50,48,59)
    return
   }
   c.fillStyle=place||tunnel?blue:yellow
   c.fillRect(-1,-1,W+2,102)
   c.strokeStyle=place||tunnel?white:ink
   c.lineWidth=4;c.lineJoin='round'
   c.strokeRect(5,5,W-10,90)
   if(place){text(label,W*.5,50,56,W-38,white);return}
   if(tunnel){
    c.fillStyle=white
    c.fillRect(14,14,72,72)
    c.fillStyle=ink
    c.beginPath()
    c.moveTo(20,77);c.lineTo(20,42);c.lineTo(35,26)
    c.lineTo(50,33);c.lineTo(61,21);c.lineTo(80,40);c.lineTo(80,77);c.fill()
    c.fillStyle=white
    c.beginPath();c.arc(50,56,18,Math.PI,2*Math.PI);c.fill()
    c.fillRect(32,56,36,22)
    c.fillStyle=ink
    c.beginPath();c.arc(50,56,13,Math.PI,2*Math.PI);c.fill()
    c.fillRect(37,56,26,21)
    text(label,(W+80)/2,34,36,W-114,white)
    text(ref,(W+80)/2,74,32,W-114,white)
    return
   }
   c.save()
   c.translate(48,50);c.rotate(arrow*Math.PI/2)
   c.fillStyle=ink
   c.beginPath()
   for(const [x,y] of [[0,-33],[24,-6],[7,-6],[7,31],[-7,31],[-7,-6],[-24,-6]])c.lineTo(x,y)
   c.closePath();c.fill();c.restore()
   if(!ref){text(label,(W+72)/2,50,54,W-110);return}
   const european=ref.startsWith('E')
   c.fillStyle=european?'#09613c':white
   c.fillRect(90,20,113,60)
   c.lineWidth=3
   c.strokeStyle=european?white:ink
   c.strokeRect(90,20,113,60)
   text(ref,146.5,50,49,98,european?white:ink)
   text(label,(W+202)/2,50,54,W-238)
  })
  const base=positions.length/3,p=new T.Vector3()
  for(const [s,t] of [[0,1],[1,1],[1,0],[0,0]]){
   frame.point(p,(s-.5)*w,dy+(.5-t)*h,.021)
   positions.push(p.x,p.y,p.z)
   uv.push(u+s*du,1-v-t*dv)
  }
  indices.push(base,base+1,base+2,base,base+2,base+3)
 }
 function finish(coast){
  if(!indices.length)return
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const panel=new T.Mesh(geo,new T.MeshLambertMaterial({map,alphaTest:.42,polygonOffset:true,
   polygonOffsetFactor:-1,polygonOffsetUnits:-2}))
  panel.name='Masfjorden · road sign faces'
  coast.add(panel)
 }
 return {face,finish,get full(){return rows.every(x=>x+496*scale+8>size)}}
}

function distanceTable({points}){
 const s=[0]
 for(let i=1;i<points.length;i++){
  s.push(s[i-1]+hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
 }
 return s
}

// The final asphalt stations are in metres, even where the survey switches
// from 2.4 m to 5.2 m spacing. The outward normal points to the chosen verge.
function verge(road,s,d,side,offset){
 const {points,ys,flags,w,halfWidths}=road
 let lo=0,hi=s.length-1
 while(hi>lo+1){
  const mid=(lo+hi)>>1
  if(s[mid]<d)lo=mid
  else hi=mid
 }
 if(isOpen(road,lo)||isOpen(road,hi)||flags?.[lo-1]||flags?.[lo]||flags?.[hi])return
 const [x,z]=points[lo],[X,Z]=points[hi],len=s[hi]-s[lo]
 if(!len)return
 const nx=(z-Z)*side/len,nz=(X-x)*side/len,t=(d-s[lo])/len
 const edge=(halfWidths?.[hi]??w/2)+offset
 return {d,nx,nz,cx:x+(X-x)*t+nx*edge,cz:z+(Z-z)*t+nz*edge,y:ys[lo]+(ys[hi]-ys[lo])*t}
}

// 904 Retningsmarkering, MS. The two wings meet at the edge nearest the
// road. A rider on the outside of the bend sees a left arrow, and one
// approaching on the opposite lane sees a right arrow on the same post.
// Tile the face with adjacent strips to avoid depth flicker at distance.
const chevronWidth=.945
function chevron(g,road,side,tilt,{d,cx,cz,y,nx,nz,ground}){
 const frame=g.local(cx,y+1.5,cz,atan2(-nz,nx))
 const reach=chevronWidth*.5*Math.sin(tilt)
 frame.rod([0,ground-y-1.66,0],[0,.28,0],.041,0x96a1a3,8)
 for(const h of [-.26,.26])frame.box(0,h,0,.04,.04,2*reach,0x889293)
 for(const arrow of [-1,1]){
  const wing=frame.local(0,0,-arrow*reach,arrow<0?-tilt:Math.PI+tilt)
  const r=chevronWidth*.5
  const edge=[-r,-.425,-.055,r],centre=[-r,.055,.425,r]
  for(let j=0;j<3;j++){
   const shade=j===1?0xffc329:0x111517
   const a=[arrow*edge[j],.5,0],b=[arrow*edge[j+1],.5,0]
   const u=[arrow*centre[j],0,0],v=[arrow*centre[j+1],0,0]
   wing.quad(a,b,v,u,shade)
   wing.quad(u,v,[b[0],-.5,0],[a[0],-.5,0],shade)
  }
  wing.box(0,0,-.024,chevronWidth,1,.022,0x889296)
 }
 registerSign(road,d,side,chevronWidth)
}

// Estimate curvature from two chords meeting at each candidate apex.
// Favour the sharpest bend in a series, avoiding the turns into junctions.
function bends(g,road,s,height,mounts){
 const {points,w,flags}=road,end=s.at(-1)
 if(end<150||w<5)return
 const candidates=[],threshold=w>=6?.56:.7
 for(let i=1,a=0,b=1;i<points.length-1;i++){
  const d=s[i]
  if(d<70||d>end-70)continue
  while(s[a+1]<d-27)a++
  while(s[b]<d+27)b++
  const [x,z]=points[i],[X,Z]=points[a],[Y,Q]=points[b]
  const ux=x-X,uz=z-Z,vx=Y-x,vz=Q-z
  const turn=atan2(ux*vz-uz*vx,ux*vx+uz*vz)
  if(abs(turn)>=threshold)candidates.push({d,a,b,turn})
 }
 const groups=[]
 next:for(const {d,a,b,turn} of candidates.sort((m,n)=>abs(n.turn)-abs(m.turn))){
  if(groups.some(at=>abs(d-at)<420)||mounts.some(m=>abs(d-m.d)<62))continue
  for(let i=a;i<=b;i++)if(flags?.[i]||isOpen(road,i))continue next
  const side=-Math.sign(turn),sharp=abs(turn)>1.5
  const interval=sharp?8:abs(turn)>.85?10:12
  const posts=[],count=sharp?1:2
  for(let j=-count;j<=count;j++){
   const site=verge(road,s,d+j*interval,side,1.28)
   if(!site)continue next
   const {cx,cz,nx,nz,y}=site
   // A second turn inside the sample window can put the end of the
   // group on the wrong side of a switchback.
   const prev=posts.at(-1)
   if(prev&&side*(prev.nx*nz-prev.nz*nx)>.04)continue next
   site.ground=height(cx,cz)
   if(site.ground<y-1.8||site.ground>y+.65||height(cx+nx*.48,cz+nz*.48)>y+.86)continue next
   posts.push(site)
  }
  groups.push(d)
  for(const post of posts)chevron(g,road,side,min(.64,.17+abs(turn)*.24),post)
 }
}

// Each leg names the next destination reached when leaving the junction.
// A negative id means the last point of the road meets the junction.
const forks=[
 [[645,'Hosteland'],[646,'Sløvåg'],[647,'Dalsøyra']],
 [[-645,'Sløvåg'],[657,'Hosteland'],[658,'Sleire']],
 [[-625,'Brekke'],[-658,'Sleire'],[-659,'Hosteland']],
 [[-646,'Hosteland'],[-615,'Sløvåg'],[648,'Byrknes']],
 [[-620,'Dalsøyra'],[-647,'Hosteland'],[649,'Byrknes']],
 [[619,'Nordgulen'],[620,'Dalsøyra'],[621,'Austgulen']],
 [[-619,'Dalsøyra'],[-612,'Rutledal'],[-644,'Eivindvik']],
 [[-610,'Dingja'],[-632,'Mjåneset'],[644,'Eivindvik']],
 [[610,'Dingja'],[611,'Rutledal'],[612,'Nordgulen']],
 [[-621,'Austgulen'],[622,'Rutledal'],[623,'Brekke']],
 [[-623,'Takle'],[624,'Instefjord'],[625,'Hosteland']],
 [[-608,'Matre'],[636,'Solheim'],[637,'Ytre Oppedal']],
 [[-626,'Byrknes'],[-648,'Sløvåg'],[-649,'Dalsøyra']],
 [[626,'Sløvåg'],[627,'Byrknes'],[628,'Brandanger']],
 [[-627,'Sløvåg'],[650,'Skipavik'],[651,'Ånneland']],
 [[-651,'Sløvåg'],[652,'Skipavik'],[653,'Byrknes']],
 [[-650,'Byrknes'],[-652,'Ånneland'],[-635,'Skipavik']],
 [[-653,'Ånneland'],[654,'Byrknes'],[655,'Skjerjehamn']],
 [[-654,'Ånneland'],[-629,'Mjømna'],[656,'Byrknes']]
]

function approaches(network){
 const guides=new Map()
 for(const fork of forks){
  if(!fork.every(([id])=>network.has(Math.abs(id))))continue
  const legs=fork.map(([id,name])=>{
   const {points,ref,refs}=network.get(Math.abs(id))
   const rev=id<0,span=min(3,points.length-1)
   const [x,z]=points.at(rev?-1:0),[X,Z]=points.at(rev?-1-span:span)
   return {id,name,ref:refs?.at(rev?-1:0)??ref,x,z,angle:atan2(X-x,z-Z)}
  })
  if(legs.some(l=>hypot(l.x-legs[0].x,l.z-legs[0].z)>1))continue
  for(const a of legs){
   const exits=legs.filter(b=>a!==b).map(b=>{
    const turn=b.angle-a.angle-Math.PI
    return {...b,turn:atan2(Math.sin(turn),Math.cos(turn))}
   }).sort((a,b)=>a.turn-b.turn)
   // At a Y fork both arrows turn. At T junctions keep the through route straight.
   guides.set(a.id,exits.map((b,k)=>[b.name,b.ref,Math.abs(b.turn)<.72?0:k?1:-1]))
  }
 }
 return guides
}

const tunnelNames={
 501:['Hostelandtunnelen'],
 502:['Lauviktunnelen','Eikemofosstunnelen','Trodaltunnelen','Matrebergtunnelen'],
 603:['Skrikebergtunnelen'],608:['Sandviktunnelen','Jernfjelltunnelen'],
 619:['Nesetunnelen'],620:['Undaltunnelen','Lundtunnelen'],
 624:['Hauglandtunnelen','Instefjordtunnelen'],657:['Hostelandtunnelen']
}

export function signs(ctx,roads,height=ctx.terrain.height,destinations=[]){
 let sheet=signSheet()
 const {g,finish,update}=batch(ctx)
 const network=new Map(roads.map(r=>[r.id,r])),east=network.has(502)
 const guides=approaches(network)
 // Regional destinations are snapped to road vertices by the network builder.
 const regional=destinations.filter(d=>d.name!=='Hosteland'&&d.name!=='Matre'&&
  d.name!=='Kjekallevågen bru'&&d.name!=='Andåskrysset')
 const places=new Map(regional.map(d=>[d.x,d]))
 for(const road of roads){
  const {id,points,flags}=road
  if(id<500||points.length<2)continue
  const s=section(road)?.s??distanceTable(road),end=s.at(-1)
  const mounts=[]
  function mount(distance,direction,type,panels){
   if(distance<4||distance>end-4)return
   const speed=type==='speed',place=type==='place',tunnel=type==='tunnel'
   const span=speed?.78:place?Math.max(1.93,.25*panels[0][0].length+.53):3.85
   // Search nearby verges for solid footings clear of cuttings and portals.
   let best,score=Infinity
   for(const scale of span>3?[1,.78]:[1]){
    const width=span*scale,h=(speed?.78:place?.63:tunnel?1.13:.76)*scale
    for(const shift of [0,5,-5,11,-11,17,-17,23,-23,31,-31,41,-41]){
     const d=distance+shift
     if(d<16||d>end-16||mounts.some(m=>direction===m.dir&&abs(d-m.d)<21))continue
     const site=verge(road,s,d,direction,.78+width*.5)
     if(!site)continue
     const {cx,cz,y,nx,nz}=site
     // Sample the actual setback of the poles and the outer end of the panel.
     const legs=(speed?[0]:[-width*.31,width*.31]).map(a=>[a,height(cx+nx*a+.071*nz,cz+nz*a-.071*nx)])
     const bank=height(cx+nx*width*.5,cz+nz*width*.5)
     const rise=max(0,...legs.map(([,e])=>e-y),bank-y-1.1)
     const drop=max(0,...legs.map(([,e])=>y-e))
     if(rise>1.35||drop>2.6)continue
     const penalty=2*rise+drop+abs(shift)*.048+(1-scale)*5
     if(penalty<score){
      score=penalty
      best={...site,width,h,legs,rise}
     }
     if(score<.4)break
    }
    if(score<1.1)break
   }
   if(!best)return
   mounts.push({d:best.d,dir:direction})
   const {cx,cz,y,nx,nz,legs,width,h,rise}=best
   const top=(panels.length-1)*(h+.045)
   const level=y+rise+(speed?1.87:1.94)
   const frame=g.near(850).local(cx,level,cz,atan2(-nz,nx))
   for(const [u,e] of legs){
    frame.rod([u,e-level-.16,-.071],[u,top+.21,-.071],.039,0x959fa2,8)
    frame.rod([u,e-level-.18,-.071],[u,e-level+.075,-.071],.105,0x858684,8)
   }
   panels.forEach(([label,ref,arrow],j)=>{
    const dy=top-j*(h+.045)
    if(speed)frame.rod([0,0,-.016],[0,0,.016],width*.5,0xabb4b6,32)
    else frame.box(0,dy,0,width,h,.032,0xa4adb0)
    for(const k of [-.21,.21])frame.box(0,dy+k*h,-.032,width*.83,.028,.034,0x788487)
    if(sheet?.full){sheet.finish(ctx.coast);sheet=signSheet()}
    sheet?.face(frame,width,h,dy,type,label,ref,arrow)
   })
   registerSign(road,best.d,direction,width)
  }
  const village=(at,name,dir=1)=>mount(at,dir,'place',[[name]])
  const limit=(at,forward,back)=>{mount(at,1,'speed',[[forward]]);mount(at,-1,'speed',[[back]])}
  const guide=(at,dir,...rows)=>mount(at,dir,'direction',rows)
  // Number by survey order, measuring each span on its final road mesh.
  const bores=tunnelNames[id]?.slice()??[]
  for(let i=0;i<flags?.length&&bores.length;i++){
   if(flags[i]!==1)continue
   const start=s[i]
   while(flags[i+1]===1)i++
   const stop=s[i+1],name=bores.shift()
   const plate=[[name,Math.round((stop-start)/10)*10+' m']]
   mount(start-105,1,'tunnel',plate)
   mount(stop+105,-1,'tunnel',plate)
  }
  // Use the same change points as the dash. The two faces show the
  // limit a rider enters from either direction.
  if(id===501||id===502||id===657||id===661){
   let before=80
   for(const [i,after] of zones[id]??[]){
    if(i&&i<s.length)limit(s[i],after,before)
    before=after
   }
  }
  if(id===500){
   // Larger lettering on the close approach from the landing.
   const local=signSheet(2048,1024,2)
   duesundSigns(g,height,local)
   local?.finish(ctx.coast)
   for(const [i,side,w] of [[46,1,.72],[46,-1,.72],[131,1,2.27]])registerSign(road,s[i],side,w)
   guide(end-107,1,['Hosteland','570',0],...(east?[['Matre','571',1]]:[]))
   guide(300,-1,['Duesund','570',0])
  }
  if(id===501){
   guide(105,-1,['Duesund','570',0],...(east?[['Matre','571',-1]]:[]))
   if(network.has(659))guide(3496,1,['Sløvåg','570',0],['Brekke','5436',1])
   village(3050,'Hosteland')
  }
  if(id===502){
   guide(68,-1,['Hosteland','570',1],['Duesund','570',-1])
   village(223,'Eidet')
   village(2640,'Lauvvik');village(5070,'Bergsvik');village(10430,'Eikemo')
   village(14970,'Solheim')
   guide(15320,1,['Matre','E39',-1])
   village(18820,'Vågset');village(20510,'Juvika')
   if(network.has(636)){
    guide(13610,1,['Kringla','571',-1],['Matre','',1])
    guide(13834,-1,['Hosteland','571',-1],['Kringla','571',0])
   }
   guide(21080,1,...(network.has(608)?[['Ytre Oppedal','E39',-1]]:[]),['Matre','E39',1])
   if(network.has(608))guide(21270,-1,['Hosteland','',-1],['Ytre Oppedal','E39',0])
   village(21205,'Haugsvær')
   village(27690,'Matre')
   guide(27915,1,['Matre','5444',1])
  }
  if(id===663){
   // Changes of limit on Austfjordvegen are recorded on outgoing spans.
   const {limits}=road
   for(let i=1;i<limits?.length;i++)if(limits[i]!==limits[i-1])limit(s[i],limits[i],limits[i-1])
   if(network.has(662))guide(end-118,1,['Matre','E39',-1],['Bergen','E39',1])
  }
  if(id===662&&network.has(663)){
   // The E39 survey continues past Andåskrysset as a single road.
   const [x,z]=network.get(663).points.at(-1)
   const i=points.findIndex(([u,v])=>u===x&&v===z)
   if(i>0){
    guide(s[i]-165,1,['Bergen','E39',0],['Masfjordnes','570',1])
    guide(s[i]+165,-1,['Matre','E39',0],['Masfjordnes','570',-1])
   }
  }
  if(id>=600){
   const approach=min(108,end*.38)
   if(end>75&&guides.has(id))guide(approach,-1,...guides.get(id))
   if(end>75&&guides.has(-id))guide(end-approach,1,...guides.get(-id))
   // Junctions with channelised slip lanes or branches joining mid-route.
   if(id===659)guide(108,-1,['Duesund','570',-1],['Sløvåg','570',1])
   if(id===657)guide(end-600,1,['Brekke','5436',-1],['Duesund','570',0])
   if(id===636)guide(end-100,1,['Matre','',0],['Hosteland','571',1])
   if(id===608)guide(115,-1,['Matre','E39',0],['Hosteland','',1])
   if(id===603)guide(end-95,1,['Matre','E39',0],['Brekke','602',1])
   if(id===631)guide(65,-1,['Brekke','602',-1],['Ytre Oppedal','E39',0])
   if(id===624)guide(end-125,1,['Ytre Oppedal','E39',-1],['Matre','E39',1])
   if(id===622)guide(end-105,1,['Nordgulen','57',-1],['Rutledal','57',0])
   if(id===611)guide(end-70,1,['Rutledal','57',0],['Brekke','602',1])
   if(end<140)continue
   const offset=min(255,end*.75),signed=new Set()
   for(let i=0;i<points.length;i++){
    const place=places.get(points[i][0])
    if(!place||place.z!==points[i][1])continue
    const {name}=place
    signed.add(name)
    village(s[i]-offset,name)
    village(s[i]+offset,name,-1)
   }
   // A village centred on a fork is approached on every connecting road.
   for(const [x,z,at,dir] of [[...points[0],offset,-1],[...points.at(-1),end-offset,1]]){
    const place=regional.find(d=>hypot(d.x-x,d.z-z)<45)
    if(place&&!signed.has(place.name))village(at,place.name,dir)
   }
   // The actual ferry ramps are shorter than the sign approach.
   if(id===603)village(230,'Ytre Oppedal',-1)
   if(id===612)village(240,'Rutledal',-1)
   if(id===646)village(end-255,'Sløvåg')
   if(id===657)village(2740,'Hosteland')
  }
  bends(g.near(440),road,s,height,mounts)
 }
 sheet?.finish(ctx.coast)
 finish()
 return {update}
}
