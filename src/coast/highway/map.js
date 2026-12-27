import {lakes} from './places/romarheim/lakes.js'
import {lakes as bergenLakes} from './places/bergen/lakes/data.js'
import {lakes as austfjordLakes} from './places/austfjord/lakes.js'
import {imageUrl} from '../../sites.js'
import {panChart} from './spawn.js'
import {northLandingGate as duesund,southLandingGate as masfjordnes} from '../boats/crossing.js'

// Kartverket NHM DTM hillshade (CC BY 4.0), 24 m/px in Duesund east/south metres.
// Road lines and place names © OpenStreetMap contributors, ODbL 1.0.
const west=-58000,north=-33936,extent=119808
const trunk=new Set([114,7,115,23,6,5,4,25,500])
const ink='#062a32',mint='#9df5d9',gold='#ffda88',sea='#90e5ff'
const terminals=[{...duesund,name:'Duesund'},{...masfjordnes,name:'Masfjordnes'}]
const crossing=[(duesund.x+masfjordnes.x)/2,(duesund.z+masfjordnes.z)/2+56,1200]
const towns=[
 {name:'Duesund',x:338,z:150},{name:'Hosteland',x:-2370,z:-2940},
 {name:'Matre',x:15269,z:-7307},{name:'Bergsvik',x:2092,z:-6345},
 {name:'Eikemo',x:6170,z:-8981},{name:'Haugsvær',x:11958,z:-10651}
]

// Split long ways into small paths. Index each section once by its start.
// A 512 metre margin covers the end of a section even on a bend.
function pathSections(roads){
 const all=[],cells=new Map(),major=[]
 const cell=x=>Math.floor(x/1024)
 for(const {points,id,flags,kind} of roads){
  const rank=!kind||id<10000||/^(motorway|trunk|primary|secondary)/.test(kind)?0:
    kind.startsWith('tertiary')?1:2
  let start=0
  while(start<points.length-1){
   const tunnel=flags?.[start]===1
   const from=start
   const [x,z]=points[start]
   do{
    const p=points[++start]
    if(Math.abs(p[0]-x)>350||Math.abs(p[1]-z)>350)break
   }while(start<points.length-1&&(flags?.[start]===1)===tunnel)
   const p={id,points,from,to:start,path:null,tunnel,x,z,rank}
   all.push(p)
   if(!rank)major.push(p)
   const key=cell(x)+256*cell(z)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(p)
  }
 }
 function near(x,z,radius=560,rank=2){
  const r=radius+512
  if(r>=40000)return rank===0?major:all
  const result=[]
  for(let j=cell(z-r);j<=cell(z+r);j++)for(let i=cell(x-r);i<=cell(x+r);i++){
   const parts=cells.get(i+256*j)
   if(parts)for(const p of parts)if(p.rank<=rank&&Math.abs(x-p.x)<=r&&Math.abs(z-p.z)<=r)result.push(p)
  }
  return result
 }
 return {near}
}

// Choosing a distant destination only builds the local paths. Opening
// the regional chart or approaching a new cell fills the rest on demand.
function sectionPath(p,regional){
 const key=regional?'outline':'path'
 if(p[key])return p[key]
 const path=new Path2D()
 let x=p.x,z=p.z
 path.moveTo(x,z)
 for(let i=p.from+1;i<=p.to;i++){
  const q=p.points[i]
  // Preserve both endpoints while dropping subpixel survey samples.
  if(i<p.to){
   const dx=q[0]-x,dz=q[1]-z
   if(regional&&dx*dx+dz*dz<23**2)continue
   // In the local view, combine only short, nearly straight runs. Check
   // the perpendicular deviation before adding the next survey sample.
   if(!regional&&dx*dx+dz*dz<10**2){
    const next=p.points[i+1],u=next[0]-x,v=next[1]-z
    if((dx*v-dz*u)**2<.08**2*(u*u+v*v))continue
   }
  }
  x=q[0];z=q[1]
  path.lineTo(x,z)
 }
 p[key]=path
 return path
}

function routeBounds(roads){
 if(!roads.length)return crossing
 // The full chart reserves room below southern Sotra for the scale.
 if(roads.some(r=>r.id===662))return [west+extent/2,north+extent/2,extent]
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
 for(const {points} of roads)for(const [x,z] of points){
  x0=Math.min(x0,x);x1=Math.max(x1,x)
  z0=Math.min(z0,z);z1=Math.max(z1,z)
 }
 if(roads.some(r=>r.id>=600)){
  // Include the outer islands and the shore beyond each ferry terminal.
  x0=Math.min(-32000,x0);x1=Math.max(17000,x1)
  z0=Math.min(-31000,z0);z1=Math.max(1000,z1)
  return [(x0+x1)/2,(z0+z1)/2,Math.max(x1-x0,z1-z0)*1.07]
 }
 const span=Math.max(4100,(x1-x0)*1.19,(z1-z0)*1.3)
 return [(x0+x1)/2,(z0+z1)/2+.02*span,span]
}

function label(c,text,x,y,size,colour='#f2fff8'){
 c.font='600 '+size+'px system-ui'
 c.strokeStyle=ink;c.lineWidth=5
 c.strokeText(text,x,y)
 c.fillStyle=colour;c.fillText(text,x,y)
}

function drawPin(c,x,y,selected,small,isolated=false){
 c.beginPath()
 if(isolated){
  const d=selected?13:10
  c.moveTo(x,y-d);c.lineTo(x+d,y);c.lineTo(x,y+d);c.lineTo(x-d,y);c.closePath()
 }else c.arc(x,y,(selected?10:7)*(small ? .72 : 1),0,2*Math.PI)
 c.lineWidth=4;c.strokeStyle=ink;c.stroke()
 c.fillStyle=selected?mint:isolated?sea:gold;c.fill()
}

// Preserve fine turns at walking pace, then add about 13 seconds of
// forward visibility to the bike and 18 seconds to the jet.
function speedSpan({speed=0,jet}){
 const v=Math.abs(speed)
 return jet?Math.min(13600,4000+v*28):Math.min(3450,910+21*Math.max(0,v-4))
}

// Ease out of the road view on the last few metres of either approach.
// Keep both quays in view aboard, including when looking back at shore.
function closeView({x,z,heading,aboard,jet},ferry,span){
 const cx=x+Math.sin(heading)*span/8,cz=z-Math.cos(heading)*span/8
 if(!ferry||jet)return [cx,cz,span]
 if(aboard)return crossing
 const distance=Math.min(Math.hypot(x-duesund.x,z-duesund.z),Math.hypot(x-masfjordnes.x,z-masfjordnes.z))
 const u=Math.min(1,Math.max(0,(180-distance)/130)),t=u*u*(3-2*u)
 return [cx+t*(crossing[0]-cx),cz+t*(crossing[1]-cz),span+t*(crossing[2]-span)]
}

function drawFerry(c,X,Y,ferry,aboard,k){
 c.save()
 c.beginPath()
 c.moveTo(X(duesund.x),Y(duesund.z));c.lineTo(X(masfjordnes.x),Y(masfjordnes.z))
 c.setLineDash(k<.15?[5,6]:[10,10])
 c.strokeStyle=ink;c.lineWidth=6;c.stroke()
 c.strokeStyle=sea;c.lineWidth=3;c.stroke()
 c.setLineDash([])
 for(const p of terminals){
  const a=X(p.x),b=Y(p.z)
  c.fillStyle=ink;c.fillRect(a-7,b-7,14,14)
  c.fillStyle=sea;c.fillRect(a-4,b-4,8,8)
 }
 // The vessel is double-ended and keeps the same yaw on both passages.
 c.translate(X(ferry.x),Y(ferry.z));c.rotate(-duesund.yaw)
 const size=aboard?1.35:k<.15?.64:1
 c.scale(size,size)
 c.beginPath()
 c.moveTo(-6,-16);c.lineTo(6,-16);c.lineTo(10,-10);c.lineTo(10,10)
 c.lineTo(6,16);c.lineTo(-6,16);c.lineTo(-10,10);c.lineTo(-10,-10);c.closePath()
 c.strokeStyle=ink;c.lineWidth=5;c.stroke()
 c.fillStyle=sea;c.fill()
 if(!aboard){
  c.fillStyle=ink;c.fillRect(-6,-4,12,8)
 }
 c.restore()
}

// Offsets into open space on the regional chart. Positions are relative
// to road nodes so the actual pick targets stay on the mapped alignment.
const regionalOffsets={
 'Dingja':[-67,-31],'Mjåneset':[-77,-26],'Eivindvik':[-98,-15],
 'Skjerjehamn':[-105,9],'Mjømna':[-114,16],'Byrknes':[-93,6],
 'Ånneland':[-116,47],'Brandanger':[-95,117],'Skipavik':[-139,74],'Sløvåg':[-109,-4],
 'Rutledal':[-54,-13],'Nordgulen':[8,-36],'Leversund':[-179,3],
 'Ytre Oppedal':[79,-30],'Austgulen':[7,26],
 'Brekke':[70,-5],'Takle':[-4,-48],'Instefjord':[77,0],
 'Kringla':[75,-15],'Haugsvær':[86,-12],'Eikemo':[-11,31],
 'Dalsøyra':[64,2],'Sleire':[43,1],'Risnes':[-45,34],
 'Hosteland':[12,-65],'Matre':[69,-4],'Storevatnet':[85,2],
 'Duesund':[68,12],'Masfjordnes':[-41,-68],
 'Andvikvegen':[183,6],'Austfjordvegen':[-109,34],
 'Mjanger':[162,-13],'Nordkvingo':[164,1],'Sørkvingo':[-96,43],
 'Kjekallevågen bru':[-139,41],'Dyrdal':[108,-8],'Andåskrysset':[105,4],
 'Romarheim':[77,3],'Ostereidet':[73,16],'Knarvik':[-69,0],
 'Åsane':[-58,0],'Bergen':[69,27],'Flesland':[91,2],
 'Fedje':[-67,-5],'Austrheim':[-125,17],
 'Mongstad':[-98,-19],'Lindås':[-47,28],'Manger':[-78,10],'Frekhaug':[-49,4],
 'Herdla':[-71,-13],'Kleppestø':[-150,-34],
 'Hellesøykaien':[-78,-15],'Tjeldstø':[-48,0],'Rong':[-72,0],'Ågotnes':[-91,-6],
 'Straume':[-85,-4],'Telavåg':[-61,1],'Glesvær':[-70,17],'Klokkarvik':[80,13],
 'Fotlandsvåg':[79,-10],'Lonevåg':[74,8],'Haus':[55,1],'Bruvik':[54,5]
}
// Keep the long-distance route and island access points legible.
// Village pins appear as the chart zooms in. The current destination
// retains a label at every scale, even in dense groups around Bergen.
const anchors=new Set(['Duesund','Masfjordnes','Hosteland','Matre','Storevatnet',
 'Byrknes','Skjerjehamn','Eivindvik','Rutledal','Ytre Oppedal','Sløvåg','Haugsvær',
 'Romarheim','Knarvik','Nordkvingo','Dyrdal','Åsane','Bergen','Flesland',
 'Fedje','Austrheim','Mongstad','Lindås','Manger','Frekhaug','Herdla','Kleppestø',
 'Hellesøykaien','Rong','Ågotnes','Straume','Telavåg','Klokkarvik',
 'Fotlandsvåg','Lonevåg','Haus','Bruvik'])

function thinPins(pins,goal,span){
 if(span<7000)return pins
 const priority=p=>p.name===goal?3:p.terminal?2:anchors.has(p.name)?1:0
 const visible=[]
 for(const p of pins.sort((a,b)=>priority(b)-priority(a))){
  const rank=priority(p)
  if(!rank&&span>72000)continue
  const gap=rank?14:span>25000?57:30
  if(rank>=2||!visible.some(q=>(q.a-p.a)**2+(q.b-p.b)**2<gap*gap))visible.push(p)
 }
 return visible
}
const localOffsets={
 'Duesund':[-90,0],'Masfjordnes':[-106,21],
 'Austfjordvegen':[-106,34],'Andvikvegen':[110,0],
 'Mjanger':[83,-6],'Nordkvingo':[104,-5],'Sørkvingo':[94,0],
 'Kjekallevågen bru':[-142,4],'Dyrdal':[74,-6],'Andåskrysset':[-113,4]
}

function captions(c,pins,width,regional,size){
 c.font='600 '+size+'px system-ui'
 const offsets=regional?regionalOffsets:localOffsets
 const taken=pins.map(p=>({x:p.a,y:p.b,w:11,h:11}))
 for(const p of pins){
  const w=c.measureText(p.name).width/2+6,h=size/2+3
  const sign=p.b>width*.75?1:-1
  const [dx,dy]=offsets[p.name]||[0,sign*29]
  const tx=p.a+dx,ty=p.b+dy
  let best=Infinity
  function tryLabel(u,v){
   const x=Math.max(w+3,Math.min(width-w-3,u)),y=Math.max(h+4,Math.min(width-42-h,v))
   let score=Math.hypot(x-tx,y-ty)
   for(const q of taken)score+=Math.max(0,q.w+w-Math.abs(x-q.x))*Math.max(0,q.h+h-Math.abs(y-q.y))
   if(score<best){best=score;p.box={x,y,w,h}}
  }
  tryLabel(tx,ty)
  if(best)for(const step of [29,-29,49,-49,68,-68])for(const shift of [0,-.55,.55,-1,1])
   tryLabel(p.a+shift*w,p.b+step)
  taken.push(p.box)
 }
 for(const {a,b,box} of pins){
  const dx=box.x-a,dy=box.y-b
  const d=1-Math.min(1,box.w/Math.abs(dx),box.h/Math.abs(dy))
  c.beginPath();c.moveTo(a,b);c.lineTo(a+dx*d,b+dy*d)
  c.strokeStyle=ink;c.lineWidth=4;c.stroke()
  c.strokeStyle='#e1fff8bf';c.lineWidth=1.7;c.stroke()
 }
}

export const southernRoute=pin=>pin.id===441||pin.id===442||pin.id===663

// Fixed north, like the dive charts. Pan a little ahead of the bike so
// the next bend comes into view without rotating labels under the rider.

export function roadMap(roads,destinations=[],ctx,islandLakes=[]){
 const map=new Image()
 map.src=imageUrl('public/data/highway-map.png')
 const ferry=ctx?.boats?.ferry
 const connected=roads.some(r=>r.id===663)
 const water=[]
 if(roads.some(r=>r.id===661))water.push(...lakes)
 if(roads.some(r=>r.id===662))water.push(...bergenLakes)
 if(connected)water.push(...austfjordLakes)
 const basins=water.concat(islandLakes).map(({points,ring,holes=[]})=>{
  const path=new Path2D()
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  for(const contour of [points??ring,...holes]){
   for(let i=0;i<contour.length;i++){
    const [x,z]=contour[i]
    x0=Math.min(x0,x);z0=Math.min(z0,z)
    x1=Math.max(x1,x);z1=Math.max(z1,z)
    if(i)path.lineTo(x,z)
    else path.moveTo(x,z)
   }
   path.closePath()
  }
  return {path,x0,z0,x1,z1}
 })
 const paths=pathSections(roads),overview=routeBounds(roads)
 // Fv570 joins E39 at Andåskrysset. Both quays now share one road
 // network even though the ferry itself is never part of a road route.
 const southern=connected?overview:routeBounds(roads.filter(r=>r.id>=440&&r.id<=443))
 const matre=roads.find(r=>r.id===502)
 const fork=matre?.points[0]
 const defaults=destinations.length?towns.slice(1,3):towns.slice(ferry?1:0,matre?6:2)
 const pins=new Map(defaults.map(p=>[p.name,p]))
 const southPins=connected?pins:new Map()
 for(const p of destinations){
  const shore=southernRoute(p)?southPins:pins
  shore.set(p.name,p)
 }
 const spawnPins=connected?pins:new Map([...pins,...southPins])
 let route,selected,hits=[],chart,layer,last,zoom,lastTick
 function background(c,width,cx,cz,k,drive,big){
  const {destination,south,aboard}=drive
  const target=!aboard&&(south?southPins:pins).get(destination)
  const routePoints=!aboard&&(connected||target)?drive.routePoints:null
  const span=width/k,left=cx-span/2,top=cz-span/2
  c.save()
  c.lineCap=c.lineJoin='round'
  c.fillStyle='#104350';c.fillRect(0,0,width,width)
  if(map.naturalWidth){
   const px=map.naturalWidth/extent
   c.drawImage(map,(left-west)*px,(top-north)*px,span*px,span*px,0,0,width,width)
   c.fillStyle='#04232f27';c.fillRect(0,0,width,width)
  }
  c.scale(k,k);c.translate(-left,-top)
  c.fillStyle='#21627a'
  for(const p of basins)if(p.x1>=left&&p.z1>=top&&p.x0<left+span&&p.z0<top+span)
   c.fill(p.path,'evenodd')
  // Side streets are useful at close range but overwhelm the arterial
  // network on the full chart. Always paint the selected path in full.
  const visible=paths.near(cx,cz,span/2,span>42000?0:span>7600?1:2)
  if(routePoints!==route){
   route=routePoints
   selected=route?.length?pathSections([{points:route}]):null
  }
  const branch=destination==='Matre'?502:501
  const active=selected?selected.near(cx,cz,span/2):target&&!connected?
    visible.filter(p=>south?p.id===target.id:trunk.has(p.id)||p.id===branch):[]
  function stroke(lines,colour,size,dashes=false){
   c.strokeStyle=colour;c.lineWidth=size/k
   for(const p of lines){
    if(dashes&&p.tunnel)c.setLineDash([9/k,8/k])
    c.stroke(sectionPath(p,k<.01))
    if(dashes&&p.tunnel)c.setLineDash([])
   }
  }
  const thin=big||drive.jet
  stroke(visible,ink,span>25000?3:thin?5:9)
  stroke(visible,'#f2d594',span>25000?1.5:thin?2.4:4,true)
  stroke(active,ink,thin?10:19)
  stroke(active,mint,thin?5.5:11,true)
  c.restore()
 }
 function draw(canvas,drive,big,view){
  const c=canvas.getContext('2d'),{x,z,heading,destination,south,aboard}=drive
  const targets=view?spawnPins:south?southPins:pins
  const goal=connected&&drive.direction<0&&!drive.mustTurn?(drive.homeName??(south?'Masfjordnes':'Duesund')):destination
  const width=big?720:400
  const [cx,cz,span]=view??(!big?closeView(drive,ferry,zoom):aboard?crossing:south?southern:overview)
  const k=width/span,left=cx-span/2,top=cz-span/2
  const X=u=>(u-left)*k,Y=v=>(v-top)*k
  c.save()
  c.scale(canvas.width/width,canvas.height/width)
  c.lineCap=c.lineJoin='round'
  c.textAlign='center'
  // Pan and zoom inside the cached raster. Repaint only at a sheet edge,
  // after a substantial scale change, or on route changes.
  if(!big&&canvas.ownerDocument){
   const pad=90
   if(!layer){
    const sheet=canvas.ownerDocument.createElement('canvas')
    sheet.width=sheet.height=width+pad*2
    layer={sheet}
   }
   if(!layer.span||span<layer.span*.87||span>layer.span*1.15||
      (Math.max(Math.abs(cx-layer.cx),Math.abs(cz-layer.cz))+span/2)*layer.k>width/2+pad||
      layer.route!==drive.routePoints||layer.destination!==destination||
      layer.south!==south||layer.loaded!==map.naturalWidth){
    const {sheet}=layer
    background(sheet.getContext('2d'),sheet.width,cx,cz,k,drive,false)
    layer={sheet,cx,cz,span,k,route:drive.routePoints,destination,south,loaded:map.naturalWidth}
   }
   const crop=span*layer.k,inset=(layer.sheet.width-crop)/2
   c.drawImage(layer.sheet,inset+(cx-layer.cx)*layer.k,inset+(cz-layer.cz)*layer.k,crop,crop,0,0,width,width)
  }else background(c,width,cx,cz,k,drive,big)
  if(!big&&fork&&!drive.jet){
   const a=X(fork[0]),b=Y(fork[1])
   if(a>65&&a<width-65&&b>20&&b<width-60){
    label(c,'Hosteland',Math.max(81,a-114),b+9,25)
    label(c,'Matre',Math.min(width-56,a+94),b+9,25)
   }
  }
  let show=[]
  for(const p of targets.values()){
   const a=X(p.x),b=Y(p.z)
   if(a>=0&&a<=width&&b>=0&&b<=width-38)show.push({name:p.name,a,b,small:k<.01&&southernRoute(p),isolated:p.isolated})
  }
  const crossingVisible=ferry&&X(duesund.x)>-30&&Y(masfjordnes.z)>-30&&
   X(masfjordnes.x)<width+30&&Y(duesund.z)<width+30
  if(crossingVisible){
   for(const p of terminals){
    const a=X(p.x),b=Y(p.z)
    if(big){
     if(!view||a>=0&&a<=width&&b>=0&&b<=width-38)show.push({name:p.name,a,b,terminal:true})
    }
    else if(a>16&&a<width-16&&b>20&&b<width-58){
     const right=a<width/2
     c.textAlign=right?'left':'right'
     label(c,p.name,a+(right?32:-32),b+(p.name==='Masfjordnes'&&b>50?-19:8),24,!aboard&&p.name===goal?mint:sea)
     c.textAlign='center'
    }
   }
  }
  const font=span>30000?17:21
  if(big){
   show=thinPins(show,goal,span)
   captions(c,show,width,span>30000,font)
   hits=view||connected&&!aboard?show:show.filter(p=>!p.terminal)
  }
  if(drive.jet&&!big)show=thinPins(show,goal,span)
  if(crossingVisible)drawFerry(c,X,Y,ferry,aboard,k)
  for(const {name,a,b,box,terminal,small,isolated} of show){
   const isTarget=!aboard&&name===goal
   if(terminal){label(c,name,box.x,box.y+7,font,isTarget?mint:sea);continue}
   drawPin(c,a,b,isTarget,small,isolated)
   if(big)label(c,name,box.x,box.y+7,font,isTarget?mint:isolated?sea:'#f5fff8')
   else{
    c.font='600 26px system-ui'
    const edge=c.measureText(name).width/2+8
    const px=Math.min(width-edge,Math.max(edge,a)),py=b+(b<58?43:-25)
    if(Math.hypot(px-X(x),py-Y(z))>92)label(c,name,px,py,26)
   }
  }
  const metres=span>30000?10000:span>15000?5000:span>6500?2000:span>3200?1000:span>1550?500:span>650?200:100
  c.fillStyle='#03232ccd';c.fillRect(0,width-38,width,38)
  c.fillStyle=mint;c.fillRect(19,width-21,metres*k,4)
  c.textAlign='left'
  label(c,metres>=1000?(metres/1000)+' km':metres+' m',32+metres*k,width-11,big?20:23)
  if(big&&show.some(p=>p.isolated)){
   drawPin(c,width-286,width-19,false,false,true)
   label(c,'Separate roads',width-266,width-12,18,sea)
  }
  c.textAlign='right';label(c,'N ↑',width-16,width-11,big?20:23)
  c.translate(X(x),Y(z));c.rotate(heading)
  if(aboard)c.scale(.45,.45)
  else if(ferry&&Math.hypot(ferry.x-x,ferry.z-z)*k<28)c.scale(.58,.58)
  else if(big)c.scale(.75,.75)
  c.strokeStyle=ink;c.lineWidth=6;c.fillStyle='#effff9'
  c.beginPath();c.moveTo(0,-27);c.lineTo(17,18);c.lineTo(0,11);c.lineTo(-17,18);c.closePath()
  c.stroke();c.fill()
  c.restore()
  return k
 }
 function pick(canvas,event,radius=26){
  if(chart?.pan?.dragged())return null
  const rect=canvas.getBoundingClientRect()
  const x=(event.clientX-rect.left)*720/rect.width,y=(event.clientY-rect.top)*720/rect.height
  let best=radius,name=null
  for(const p of hits){
   const d=Math.hypot(p.a-x,p.b-y)
   if(d<best){best=d;name=p.name}
  }
  if(name&&best<11)return name
  return hits.find(({box:b})=>Math.abs(x-b.x)<=b.w&&Math.abs(y-b.y)<=b.h)?.name??name
 }
 return {
  pick,
  overview,
  repaint(){chart?.paint()},
  onLake(canvas,x,z){
   const c=canvas.getContext('2d')
   return basins.some(b=>x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1&&c.isPointInPath(b.path,x,z,'evenodd'))
  },
  // For Observer views, use the nearest road, including the turn onto
  // E39. Latitude alone would put Andvikvegen on the opposite bank.
  nearSouth(x,z){
   let best=560**2,south=false
   for(const p of paths.near(x,z))for(let i=p.from;i<p.to;i++){
    const [a,b]=p.points[i],[u,v]=p.points[i+1]
    const dx=u-a,dz=v-b
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
    const d=(x-a-t*dx)**2+(z-b-t*dz)**2
    if(d<best||d===best&&p.id===663){best=d;south=southernRoute(p)||p.id===440||p.id===443}
   }
   return south
  },
  update(canvas,drive){
   // At 165 Hz a bike doing 80 km/h moves just 0.059 canvas pixels per
   // frame. Accumulate subpixel motion without imposing a frame-rate cap.
   const {x,z,heading,south,aboard,destination,routePoints}=drive
   const dock=ferry&&Math.abs(x-duesund.x)<1100&&Math.abs(z-duesund.z)<1900
   const now=performance.now(),target=speedSpan(drive)
   if(!last||!!last.jet!==!!drive.jet||now-lastTick>1000)zoom=target
   else zoom+=(target-zoom)*(1-Math.exp((lastTick-now)/420))
   lastTick=now
   if(!last||Math.abs(last.zoom-zoom)>.001*zoom||last.canvas!==canvas||last.loaded!==map.naturalWidth||
      last.destination!==destination||last.routePoints!==routePoints||
      last.aboard!==aboard||last.south!==south||Math.abs(heading-last.heading)>.006||
      (last.x-x)**2+(last.z-z)**2>(drive.jet?36:dock?.04:.64)||
      dock&&((last.fx-ferry.x)**2+(last.fz-ferry.z)**2>.64)){
    draw(canvas,drive,false)
    last={canvas,x,z,heading,south,aboard,jet:drive.jet,zoom,destination,routePoints,loaded:map.naturalWidth,fx:ferry?.x,fz:ferry?.z}
   }
   // Only repaint a stationary chart after a pixel of ferry travel.
   if(chart&&ferry&&Math.abs(chart.z-ferry.z)*chart.k>=1)chart.paint()
  },
  expand(canvas,drive,view){
   function paint(){
    if(chart?.paint!==paint)return
    chart.k=draw(canvas,drive,true,view)
    chart.z=ferry?.z
   }
   chart={paint}
   if(!view&&connected&&!drive.aboard&&canvas.style){
    view=overview.slice()
    chart.pan=panChart(canvas,view,overview,paint)
   }
   paint()
   if(!map.complete)map.addEventListener('load',paint,{once:true})
   return ()=>{if(chart?.paint===paint){chart.pan?.close();chart=null;hits=[]}}
  }
 }
}
