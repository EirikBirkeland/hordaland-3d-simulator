import * as T from '../../../vendor/three/three.module.js'
import {masfjord} from '../../sub/masfjord.js'
import {breadth,deck,keel,rail,width,random} from './common.js'

const {abs,sin,cos,PI,max,min,sqrt}=Math
const iron=0x716053,oxide=0x784830
const finishes={
 'Wrought iron':iron,'Tar black':0x574f48,'Ironwork':0x33312e,
 'Antifouling red':0x744836,'Boot stripe':0x573d33,'Warm white enamel':0x958d77,
 'Varnished timber':0x71614e,'Bronze':0x76806a,'Teak':0x42392f
}

// Select structures by their physical properties in the original 1924
// reconstruction. The unmodified afloat ship is still available separately.
// All structural coordinates are distances from the stem, before centring.
export function hull(w){
 const rand=random(1924)
 for(const part of masfjord().children){
  const g=part.geometry,m=part.material.name
  let c=finishes[m]
  const {x,y,z}=part.position
  const {position}=g.attributes
  if(g.type==='BufferGeometry'){
   if(m.startsWith('Pine board')){
    // Planks lost in stretches, leaving the dark steel deck underneath.
    c=[0x867357,0x88785f,0x8e7e65,0x756858,0x786b54][+m.slice(-1)]
    const ix=g.index.array,kept=[]
    const a=1+Math.floor(rand()*58),b=a+1+Math.floor(rand()*5)
    const raised=position.getY(0)>3.6
    for(let i=0;i<ix.length;i+=6){
     const u=position.getX(ix[i]),v=position.getX(ix[i+2])
     if(!raised&&u>18.25&&v<31.16)continue
     if(i/6>=a&&i/6<b)continue
     kept.push(...ix.subarray(i,i+6))
    }
    g.setIndex(kept)
   }else if(c==null||position.count<=28||position.count===248)continue
   else if(m==='Antifouling red'){
    for(let i=0;i<position.count;i++){
     const u=position.getX(i),v=position.getY(i)
     if(u>6||v>1)continue
     position.setZ(i,position.getZ(i)*dent(u,v))
    }
    g.computeVertexNormals()
   }else if(m==='Boot stripe'||m==='Warm white enamel'||m==='Bronze'||
     m==='Tar black'&&position.count!==129)continue
  }else if(g.type==='TubeGeometry'){
   continue
  }else if(g.type==='CylinderGeometry'){
   const {radiusTop:r}=g.parameters
   if(y<0&&c!=null){
    // Shaft, boss and rudder stock.
   }else if(y<3.6&&x<35&&((m==='Wrought iron'&&r===.1)||(m==='Tar black'&&r===.142))){
    // Twin mooring bitts.
   }else if(m==='Warm white enamel'&&abs(x-31.715)<.01&&r===.053){
    c=iron
   }else continue
  }else if(g.type==='BoxGeometry'){
   if(c==null)continue
   if(x===17.85||x===36.88||x===18.23||x===31.17){
    // Keel, counter and salon bulkheads.
   }else if(x===16.73&&abs(z)<.01){
    // Open up the sides of the bridge base for the three recessed
    // scuttles. Keep both end walls and the original floor and roof.
    g.setIndex(Array.from(g.index.array.slice(0,24)))
   }else if(x===16.55&&abs(z)<.01||x===16.63&&y===4.65||x===15&&y===4.69){
    // Bridge wings and base.
   }else if(m==='Teak'&&(x===14.24||x>=31.25&&x<32.13)&&y<3.8){
    // Step treads and boarding cutouts.
   }else continue
  }else continue
  w.add(g.applyMatrix4(part.matrix),c)
 }

 for(const side of [-1,1]){
  shell(w,side)
  rubbingBands(w,side)
  shipName(w,side)
 }
 sternGear(w)
 portAnchor(w)
 deckIronwork(w)

 // Separate rail spans terminate where posts have failed. Both rails
 // buckle with their posts, instead of hanging free above a gap.
 for(const s of [-1,1]){
  for(const [from,to,n] of [[.36,13.42,15],[18.32,31.04,14],[31.25,36.7,7]]){
   const row=[],salon=from===18.32
   for(let k=0;k<=n;k++){
    const x=from+(to-from)*k/n
    const z=s*Math.max(.03,width(x)-.035)
    const y=salon?3.72:rail(x)-.01
    const crushed=Math.exp(-((x-(s===1?9.1:5.5))**2)/2.5)+Math.exp(-((x-(s===1?29:21))**2)/3)
    const angle=.06*(rand()-.5)+crushed*1.18
    const h=salon?.826:.74,loss=rand()<.15?.22:1
    const p=t=>[x+.14*t*crushed,y+h*cos(angle)*t,z+s*h*sin(angle)*t]
    w.tube(p(0),p(loss),.024,iron)
    w.tube(p(0),p(.12),.044,0x645241,true,7,.034)
    if(k&&salon&&x<26.65){
     promenade(w,s,k,row[k-1],{p,loss})
    }else if(k&&loss===1&&row[k-1].loss===1){
     for(const f of [.48,1])w.tube(row[k-1].p(f),p(f),f===1?.029:.016,f===1?0x8f816e:oxide)
    }
    row.push({p,loss})
   }
  }
 }
 // A scalloped standing shell with a dark recess down to the uptake.
 w.tube([22.5,3.71,0],[22.55,4.4,0],1.16,iron,false,40,.89)
 w.tube([22.55,4.36,0],[22.55,4.425,0],.92,oxide,false,40)
 w.tube([22.55,4.42,0],[22.55,4.44,0],.79,0x161819,false,40)
 const p=[],index=[],n=56
 for(let j=0;j<n;j++){
  const a=j*PI*2/n,b=.82+.025*sin(3*a),top=4.96+.14*sin(2*a)+.24*rand()
  for(const [r,y] of [[.83,4.4],[b,top],[b-.043,top-.008],[.78,4.4]]){
   p.push(22.55+(y-4.4)*.06+r*cos(a),y,r*sin(a))
  }
  for(let i=0;i<3;i++){
   const l=j*4+i,h=(j+1)%n*4+i
   index.push(l,l+1,h,h,l+1,h+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setIndex(index)
 g.computeVertexNormals()
 w.add(g,0x664e42)
}

// A shallow local buckle at the foot of the stem blends back to the original
// offsets above the waterline. The wreck's precise impact site is unknown.
function dent(x,y){
 return 1-.42*Math.exp(-((x-2.17)**2)/1.53-((y+1.18)**2)/.65)
}
export const half=(x,y)=>breadth(x,y)*dent(x,y)

// Small lofts share one colour buffer. Reverse the winding on starboard so
// the outside stays the front face even around the return on a flange.
function loft(side){
 const points=[],colors=[],ix=[],tint=new T.Color()
 function point(x,y,z,c,f=1){
  tint.setHex(c)
  colors.push(f*tint.r,f*tint.g,f*tint.b)
  return points.push(x,y,side*z)/3-1
 }
 function tri(a,b,c){
  if(side===1)ix.push(a,b,c)
  else ix.push(a,c,b)
 }
 function join(a,b,closed=false){
  for(let i=0;i<a.length-(closed?0:1);i++){
   const j=(i+1)%a.length
   tri(a[i],b[i],b[j])
   tri(a[i],b[j],a[j])
  }
 }
 function finish(w,detail=false){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(ix)
  g.computeVertexNormals()
  w.add(g,null,detail)
 }
 return {point,tri,join,finish}
}

// Raised castings and rivets share the curved skin of the hull. The six
// dished facets are just visible in the torch at a few metres.
function rivet(mesh,x,y,skin,r,c,h=0){
 const top=mesh.point(x,y,skin(x,y)+h+r*.78,c,1.28)
 const ring=[]
 for(let i=0;i<6;i++){
  const u=x+r*cos(i*PI/3),v=y+r*sin(i*PI/3)
  ring.push(mesh.point(u,v,skin(u,v)+h-.001,c,.67))
 }
 for(let i=0;i<6;i++)mesh.tri(top,ring[i],ring[(i+1)%6])
}

function shell(w,side){
 const body=loft(side),fine=loft(side)
 const rand=random(1944+side)
 const black=finishes['Tar black'],enamel=0xaca28b
 // The light passenger panel carries a different pattern on each side in
 // UBB-KK-N-306-104 and Dykking's port photograph. Rectify each separately
 // between the ends of the raised deck. The photographs may differ in date.
 const passenger=(side>0?[458,483,507,541,563,596,627,658,678]:[395,383,371,360,348,338,331,314,308,297,280])
  .map(u=>18.24+12.93*(side>0?(u-438)/259:(403-u)/134))
 const lower=[5.06,7.53,9.85,11.47,12.96,14.41,15.72,25.49,27.78,28.77,29.78,30.91,31.87,32.83]
 const lowY=x=>deck(x)-1.94
 const cabin=(x,y)=>width(x)+.019
 // At the rail, the oval leads are open all the way through the plating.
 // Elsewhere let the recess darken towards an unlit, inset deadlight.
 function aperture(x,y,r,skin,kind,left,right){
  const through=kind==='lead',metal=through?iron:0xa58d63
  const dx=(skin(x+.005,y)-skin(x-.005,y))*100
  const dy=(skin(x,y+.005)-skin(x,y-.005))*100
  const rx=r/sqrt(1+dx*dx),ry=r/sqrt(1+dy*dy)*(through?.59:1)
  const n=16,bezel=through?.049:.032
  const outline=[]
  // The four panel corners are shared vertices with the surrounding shell.
  const corners=[right[1],left[1],left[0],right[0]]
  let previous
  for(const [scale,h,c] of [[1.14,0,kind==='cabin'?0x706453:0x392f2a],
    [1,bezel*.91,metal],[.83,bezel,through?0x998975:0xb6a583],
    [.73,bezel-.013,0x5f5038],[.72,through?-.021:-.081,0x181b19]]){
   const ring=[]
   for(let j=0;j<n;j++){
    const a=PI/4+2*PI*j/n,u=x+rx*scale*cos(a),v=y+ry*scale*sin(a)
    ring.push(body.point(u,v,skin(u,v)+h,c,.76+.33*rand()))
   }
   if(!previous)outline.push(...ring)
   else body.join(ring,previous,true)
   previous=ring
  }
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   for(let i=0;i<4;i++){
    const l=4*j+i
    body.tri(corners[i<2?j:k],outline[(l+1)%n],outline[l])
   }
   body.tri(corners[j],corners[k],outline[4*j+2])
  }
  if(through){
   const inner=Array.from({length:n},(_,j)=>{
    const a=PI/4+2*PI*j/n,u=x+rx*1.04*cos(a),v=y+ry*1.04*sin(a)
    return body.point(u,v,skin(u,v)-.004,0x604638)
   })
   body.join(inner,previous,true)
  }else{
   const cap=body.point(x,y,skin(x,y)-.105,0x070e10)
   for(let j=0;j<n;j++)body.tri(previous[j],previous[(j+1)%n],cap)
  }
  for(let i=0;i<8;i++){
   const a=PI*i/4+.18,u=x+.92*rx*cos(a),v=y+.92*ry*sin(a)
   if(rand()>.09)rivet(fine,u,v,skin,.009,rand()<.23?oxide:0xc4b386,bezel-.003)
  }
 }
 // Cut a rectangular cell either side of each aperture and join its lower
 // and upper neighbours on those exact stations. A dark backing behind
 // the low row sits within the hull and stays visible at a grazing angle.
 function run(start,end,ports,rows,hole,r,skin,kind,step){
  let prev,last=start
  function station(x,port){
   const next=rows(x)
   if(prev){
    if(port){
     const l=prev.slice(hole,hole+2),q=next.slice(hole,hole+2)
     body.join(prev.slice(0,hole+1),next.slice(0,hole+1))
     body.join(prev.slice(hole+1),next.slice(hole+1))
     const y=kind==='low'?lowY(port):kind==='lead'?deck(port)+.208:kind==='house'?3.74:3.17
     aperture(port,y,r,skin,kind,l,q)
    }else body.join(prev,next)
   }
   prev=next
   last=x
  }
  function to(x){
   const u=last,count=Math.ceil((x-u)/step)
   for(let i=1;i<=count;i++)station(u+(x-u)*i/count)
  }
  station(start)
  for(const p of ports){
   to(p-1.52*r)
   station(p+1.52*r,p)
  }
  to(end)
 }
 // Keep the exact original grid at the sheer where individual shells
 // attach, and at the stripe where the red underwater sections terminate.
 // The inner courses have extra stations at the portlight cutouts.
 const stripeEdge=[],sheerEdge=[],lowerEdge=[],upperEdge=[]
 let last,prev
 for(let i=0;i<=168;i++){
  const x=36.88*i/168
  const stripe=[-.065,.05].map(y=>{
   y=max(y,keel(x))
   return body.point(x,y,half(x,y),finishes['Boot stripe'])
  })
  const top=deck(x),bottom=max(.05,keel(x))
  const sheer=[top-(top-bottom)/6,top].map((y,j)=>body.point(x,y,half(x,y),black,j?.51:.94))
  if(last)body.join(last,stripe)
  if(prev)body.join(prev,sheer)
  last=stripe
  prev=sheer
  stripeEdge.push([x,stripe[1]])
  sheerEdge.push([x,sheer[0]])
 }
 function sideRows(x){
  const floor=max(.05,keel(x)),top=deck(x)
  const centre=lowY(x)
  const levels=[centre-.228,centre+.228,top-1.23,top-.79]
  const row=levels.map((y,i)=>{
   if(x>33.13)y=floor+(top-floor)*(i+1)/6
   return body.point(x,y,half(x,y),black,.96)
  })
  lowerEdge.push([x,row[0]])
  upperEdge.push([x,row[3]])
  return row
 }
 function stitch(low,high){
  let i=0,j=0
  while(i+1<low.length||j+1<high.length){
   const a=low[i][1],b=high[j][1]
   if(j+1===high.length||i+1<low.length&&low[i+1][0]<=high[j+1][0])
    body.tri(a,low[++i][1],b)
   else body.tri(a,high[++j][1],b)
  }
 }
 run(0,36.88,lower,sideRows,0,.126,half,'low',.213)
 stitch(stripeEdge,lowerEdge)
 stitch(upperEdge,sheerEdge)
 // One full panel height either side of the fairlead is needed to loft
 // the rolled inside lip. Behind the bow use shallower bulwarks.
 run(0,13.47,[3.94,5.46,7.09,9.47,12.42],x=>[deck(x),rail(x)].map((y,i)=>
   body.point(x,y,width(x),black,i?.81:.98)),0,.159,width,'lead',.14)
 for(const [a,b] of [[15.1,18.25],[31.16,36.88]])
  run(a,b,[],x=>[deck(x),rail(x)].map(y=>body.point(x,y,width(x),black)),0,0,width,'',.117)
 // Enamel sweeps out at each foot, in the distinctive pale after stripe.
 function saloon(x){
  return [deck(x)-.132,2.75,3.48,3.722].map((y,i)=>{
   const ends=max(0,1-min(x-18.24,31.17-x)/.45)
   const u=x+(x<22?-1:1)*ends*([.294,.054,0,0][i])
   return body.point(u,y,cabin(u,y),enamel,[.66,.95,.98,.76][i])
  })
 }
 run(18.24,31.17,passenger,saloon,1,.137,cabin,'cabin',.247)
 run(15.185,18.275,[15.7,16.65,17.63],x=>[2.425,3.47,4.02,4.395].map(y=>
   body.point(x,y,2.77,black)),1,.151,()=>2.77,'house',.49)
 body.finish(w)
 fine.finish(w,true)
}
// Half-round guard irons with a dark underside and a narrow crown catching
// the torch. Use close stations where the contour turns around the stern.
function rubbingBands(w,side){
 const mesh=loft(side),fine=loft(side),rand=random(782+side)
 function band(a,b,yAt,skin,depth,height,color,cap=false){
  let prev
  for(let x=a;;){
   const y=yAt(x),c=skin(x,y)
   // The final inboard return is visible on the bulwark and saloon rail.
   const profile=cap?
    [[-.92,-.42,.58],[.48,-.53,.73],[.97,-.31,1],[.97,.26,.93],[.54,.49,1.19],[-.71,.51,1.08],[-.97,.24,.78],[-.92,-.42,.58]]:
    [[-.31,-.51,.45],[.64,-.52,.57],[1,-.18,.87],[1,.27,1.01],[.73,.47,1.21],[-.31,.54,.81]]
   const ring=profile.map(([out,up,light])=>{
    const v=y+up*height,z=cap?c:skin(x,v)
    return mesh.point(x,v,z+depth*out,color,light*(.89+.19*rand()))
   })
   if(prev)mesh.join(prev,ring)
   if(!prev||x===b){
    for(let i=1;i<ring.length-1;i++)mesh.tri(ring[0],ring[i],ring[i+1])
   }
   if(x===b)break
   prev=ring
   x=min(b,x+(x>36?.033:x>31?.13:x<7?.227:.61))
  }
 }
 for(const [a,b] of [[0,13.47],[15.1,18.24],[31.17,36.88]]){
  band(a,b,rail,width,.064,.082,0x8b775c,true)
 }
 band(18.08,31.27,()=>3.708,x=>width(x)+.034,.078,.115,0x887362,true)
 for(const [a,b] of [[.02,18.18],[31.21,36.88]])
  band(a,b,x=>deck(x)-.068,half,.063,.097,0x856950)
 band(18.03,31.35,x=>deck(x)-.125,(x,y)=>half(x,y)+.019,.064,.109,0x665041)
 for(const [a,b] of [[.02,.84],[1.36,36.72]])
  band(a,b,x=>deck(x)-.32,half,.033,.055,0x695347)
 band(.02,34.15,x=>deck(x)-1.22,half,.022,.04,0x836753)

 // A thick stem bar and paired rows of heads on the apron. The ship was
 // ice-strengthened. Its exact scantlings and seam locations are unknown.
 let last
 for(let j=0;j<=48;j++){
  const f=j/48,y=keel(0)+(rail(0)-keel(0))*f
  const edge=y>0?0x765e49:0x804932
  const row=[[-.043,0,.82],[-.04,.033,1],[.007,.052,1.2],[.093,.012,.89],
             [.215,.011,.81],[.215,-.006,.57]].map(([x,z,light])=>{
   const v=y+(rail(max(0,x))-rail(0))*f
   return mesh.point(x,v,z+(x>.01?half(x,v):0),edge,light)
  })
  if(last)mesh.join(last,row)
  if(j===48)for(let i=1;i<row.length-1;i++)mesh.tri(row[0],row[i],row[i+1])
  last=row
 }
 for(let i=0;i<33;i++){
  const y=-1.37+.168*i
  for(const x of [.096,.173])
   rivet(fine,x,y+(x>.1?.064:0),half,.019,rand()<.76?iron:oxide,.014)
 }
 // A fine line of through heads below the deck coaming. Skip the hawse.
 for(let i=0;i<208;i++){
  const x=.31+.162*i
  if(abs(x-1.1)<.26||rand()<.054)continue
  rivet(fine,x,deck(x)-.208,half,.017,rand()<.56?0x967151:0x675549,.002)
 }
 // Staggered plate ends below the scuttles coincide with the weather
 // material's longitudinal seams. Omit fasteners at the actual openings.
 for(let j=-1;j<=1;j++)for(let k=0;k<10;k++){
  const x=3.7*k+(j?1.85:0)
  if(x<.3||x>32.4)continue
  const start=j-.15+.00185*(x-22)**2
  for(let i=0;i<7;i++){
   const y=start+.063+.144*i
   if(y>.26&&y<1.32||y>deck(x)-.37||rand()<.14)continue
   for(const u of [x-.044,x+.044])rivet(fine,u,y,half,.014,rand()<.47?oxide:0x76614f,.003)
  }
 }
 mesh.finish(w)
 fine.finish(w,true)
}

// Narrow block capitals shared by the bow and bridge wings.
export function markings(){
 const glyphs={
  M:['0 0 0 10 1.45 10 3.5 4.1 5.55 10 7 10 7 0 5.85 0 5.85 7.4 3.92 2.1 3.08 2.1 1.15 7.4 1.15 0'],
  A:['0 0 2.76 10 4.24 10 7 0 5.7 0 5.03 2.57 1.97 2.57 1.3 0','2.27 3.75 4.73 3.75 3.5 8.6'],
  S:['.2 1 .2 2.65 1.41 2.65 1.41 1.69 2 1.16 5.09 1.16 5.66 1.77 5.66 3.53 5.1 4.03 1.32 5.24 .25 6.26 .25 8.7 1.52 10 5.47 10 6.74 8.74 6.74 7.17 5.51 7.17 5.51 8.26 4.93 8.84 2.04 8.84 1.46 8.22 1.46 6.75 2.01 6.25 5.8 5.01 6.9 4 6.9 1.27 5.63 0 1.26 0'],
  F:['.56 0 .56 10 6.74 10 6.74 8.83 1.82 8.83 1.82 5.65 5.69 5.65 5.69 4.49 1.82 4.49 1.82 0'],
  J:['0 1.5 0 3.22 1.22 3.22 1.22 2 2 1.17 4.31 1.17 5.08 2 5.08 8.83 2.53 8.83 2.53 10 6.35 10 6.35 1.5 4.82 0 1.51 0'],
  O:['0 1.69 0 8.31 1.64 10 5.34 10 7 8.31 7 1.69 5.34 0 1.64 0','1.22 2.21 2.15 1.16 4.85 1.16 5.78 2.21 5.78 7.81 4.84 8.84 2.16 8.84 1.22 7.81'],
  R:['.24 0 .24 10 5.33 10 6.75 8.54 6.75 5.59 5.42 4.24 4.51 4.24 6.92 0 5.46 0 3.13 4.24 1.5 4.24 1.5 0','1.5 5.39 4.92 5.39 5.53 6.05 5.53 8.17 4.92 8.84 1.5 8.84'],
  D:['.24 0 .24 10 4.87 10 6.79 8.1 6.79 1.91 4.87 0','1.46 1.16 4.35 1.16 5.58 2.39 5.58 7.61 4.35 8.84 1.46 8.84']
 }
 return [...'MASFJORD'].map(letter=>{
  const rings=glyphs[letter].map(s=>{
   const values=s.split(' ').map(Number)
   const p=[]
   for(let j=0;j<values.length;j+=2)p.push(new T.Vector2(.026*values[j],.027*values[j+1]))
   return p
  })
  const shape=new T.Shape(rings[0])
  for(const path of rings.slice(1))shape.holes.push(new T.Path(path))
  return shape
 })
}

// Individually bevel each casting so the oblique bow view reveals its
// edge. The backs follow the changing sheer and flare.
function shipName(w,side){
 for(const [i,shape] of markings().entries()){
  const g=new T.ExtrudeGeometry(shape,{depth:.016,bevelSize:.0025,bevelThickness:.003,bevelSegments:1})
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const x=2.56+side*((i-3.5)*.269+p.getX(j)-.091)
   p.setXYZ(j,x,rail(x)-.468+p.getY(j),side*(width(x)+.005+p.getZ(j)))
  }
  g.computeVertexNormals()
  w.add(g,[0xc6b782,0xd3c189,0xbba272,0xc5b485][i%4])
 }
}


// A stockless port anchor drawn up into the hawse as in UBB-KK-N-306-109.
// Its survival, and the cable paid out on starboard, are interpretations.
function portAnchor(w){
 const z=breadth(1.1,2.99)+.138
 w.tube([1.1,2.99,z-.274],[1.1,2.99,z],.18,iron,false,24,.218)
 w.tube([1.1,2.99,z-.003],[1.1,2.99,z+.006],.14,0x14191a,false,24)
 w.add(new T.TorusGeometry(.17,.036,7,26).translate(1.1,2.99,z+.005),0x927554)
 for(let i=0;i<8;i++){
  const u=1.1+.178*cos(i*PI/4),v=2.99+.178*sin(i*PI/4)
  w.tube([u,v,z+.022],[u,v,z+.049],.017,iron,true,6)
 }
 const anchor=loft(1),rand=random(1907)
 // The shank follows the rake of the pipe. Spread the two palms along
 // the flare, each drawn to a narrow bill and stiffened down its centre.
 const p=(u,v,d)=>[1.1+.896*u+.19*v,2.99-v,z+.444*u+.187*v+d]
 const at=(u,v,d,c)=>anchor.point(...p(u,v,d),c,.8+.31*rand())
 function section(rows){
  let prev
  for(const [i,[u,v,d,span,thick]] of rows.entries()){
   const ring=[[-1,-.65],[-.7,-1],[.7,-1],[1,-.65],[1,.7],[.65,1],[0,1.24],[-.68,1],[-1,.67]]
    .map(([a,b])=>at(u+a*span,v,d+b*thick,b<0?0x493a35:b>1?0x89664d:0x625347))
   if(prev)anchor.join(prev,ring,true)
   if(!prev||i===rows.length-1)for(let j=1;j<ring.length-1;j++)
    anchor.tri(ring[0],ring[j],ring[j+1])
   prev=ring
  }
 }
 section([[0,-.055,-.021,.067,.048],[0,.196,.105,.078,.072],[0,.525,.203,.093,.078],
          [0,.703,.207,.124,.088]])
 section([[0,.547,.164,.202,.097],[0,.638,.156,.357,.119],[0,.766,.131,.36,.12],
          [0,.81,.125,.253,.073]])
 for(const s of [-1,1]){
  section([[.374*s,.746,.129,.09,.047],[.397*s,.614,.117,.129,.077],
   [.413*s,.478,.067,.135,.066],[.435*s,.252,-.046,.074,.038],
   [.481*s,.169,-.107,.016,.014]])
  w.tube(p(.205*s,.67,.135),p(.424*s,.67,.135),.077,0x513f32,false,12)
  w.tube(p(.427*s,.67,.135),p(.504*s,.67,.135),.054,0x85654c,true,10)
 }
 w.tube(p(0,.676,.208),p(0,.676,.298),.081,iron,false,14)
 w.tube(p(0,.676,.295),p(0,.676,.313),.046,oxide,true,10)
 anchor.finish(w)
}

// The broadside shows a sharply undercut counter. The single screw, blade
// sections, pin straps and rudder are interpretations below that overhang.
function sternGear(w){
 const bronze=0x848267,green=0x708574,shaft=0x483b34
 const mesh=loft(1)
 for(let j=0;j<4;j++){
  let prev
  for(let i=0;i<=18;i++){
   const f=i/18,a=PI*j/2+.31+.39*f*f,r=.119+.767*f
   const chord=(.172+.151*f)*sqrt(max(.0006,1-((f-.55)/.452)**2))
   const halfChord=chord+.084*(1-f)
   // Closed elliptical sections. The blade flattens and thins towards
   // the tip and sweeps aft from its fillet on the shaft boss.
   const pitch=Math.atan2(.207,r)
   const ring=Array.from({length:18},(_,k)=>{
    const t=k*PI/9,s=cos(t)*halfChord
    const h=(.045-.038*f)*sin(t)+.015*(1-cos(t)**2)
    const x=34.466+.067*f+s*sin(pitch)+h*cos(pitch)
    const v=s*cos(pitch)-h*sin(pitch)
    const y=-2.04+r*cos(a)-v*sin(a),z=r*sin(a)+v*cos(a)
    return mesh.point(x,y,z,sin(t)<-.13?green:bronze,.75+.3*f+.12*cos(t))
   })
   if(prev)mesh.join(ring,prev,true)
   if(i===18)for(let k=1;k<ring.length-1;k++)mesh.tri(ring[0],ring[k],ring[k+1])
   prev=ring
  }
 }
 for(const [a,b,r,r2,c] of [[34.18,34.278,.205,.195,shaft],[34.27,34.35,.206,.174,green],
   [34.32,34.583,.18,.156,bronze],[34.58,34.64,.16,.14,green],[34.64,34.703,.118,.109,shaft]]){
  w.tube([a,-2.04,0],[b,-2.04,0],r,c,false,24,r2)
 }
 w.tube([34.696,-2.04,0],[34.766,-2.04,0],.093,bronze,true,6)
 // Thin curved trailing edge, rounded heel, broad head around the stock.
 let previous
 for(const [y,edge,depth] of [[-2.81,35.38,.044],[-2.78,35.52,.047],[-2.67,35.62,.051],
  [-2.52,35.664,.053],[-1.08,35.674,.055],[-.38,35.646,.056],[-.164,35.51,.051],[-.08,35.07,.041]]){
  const row=[[34.941,-depth],[edge-.078,-depth],[edge,-.021],[edge,.021],[edge-.078,depth],[34.941,depth]]
   .map(([x,z])=>mesh.point(x,y,z,0x704739,.72+.22*sin(4*x+3*y)))
  if(previous)mesh.join(previous,row,true)
  if(!previous||y===-.08)for(let j=1;j<row.length-1;j++)mesh.tri(row[0],row[j],row[j+1])
  previous=row
 }
 for(const [i,y] of [-2.67,-1.94,-1.12,-.34].entries()){
  const len=i===0?.53:i===3?.48:.63
  w.tube([34.95,y-.063,0],[34.95,y+.063,0],.118,shaft,false,16)
  w.tube([34.95,y+.061,0],[34.95,y+.095,0],.123,iron,true,16)
  for(const side of [-1,1]){
   w.box([34.95+len/2,y,side*.058],[len,.099,.026],0x74513a)
   for(let j=1;j<=4;j++){
    const x=34.968+(len-.067)*j/4
    w.tube([x,y,side*.067],[x,y,side*.092],.019,iron,true,6,.013)
   }
  }
 }
 w.tube([34.95,-2.96,0],[34.95,-2.802,0],.123,iron,false,16)
 w.tube([34.95,-.028,0],[34.95,.478,0],.162,0x674b3b,false,18,.191)
 mesh.finish(w)
}

// The dark bulwark above the pale saloon ends short of the stern. Bolt
// each remaining sheet to its two posts so it bends with a damaged rail.
function promenade(w,side,k,left,right){
 const mesh=loft(side),rand=random(8319+side*127+k)
 const torn=left.loss<1||right.loss<1||side<0&&k===4
 const a=left.loss<1?.31:.97,b=right.loss<1?.26:.97
 const point=(u,v,d=0)=>{
  const p=left.p(v),q=right.p(v)
  return p.map((x,j)=>x+(q[j]-x)*u+(j===2?side*(.021+d):0))
 }
 let last
 const cap=[]
 for(let i=0;i<=8;i++){
  const u=i/8,bend=sin(PI*u)
  const end=a+(b-a)*u
  const h=torn?max(.08,end-(.29+.22*rand())*bend):end
  const row=[0,.43,.88,1].map((f,j)=>{
   const buckle=.017+.25*(1-h),d=bend*(f-.2)*buckle
   const [x,y,z]=point(u,f*h,d)
   return mesh.point(x,y,z*side,j===3&&torn?oxide:0x4d463e,.82+.25*rand())
  })
  if(last)mesh.join(last,row)
  last=row
  cap.push(new T.Vector3(...point(u,h,bend*.8*(.017+.25*(1-h)))))
 }
 w.add(new T.TubeGeometry(new T.CatmullRomCurve3(cap),torn?13:5,torn?.012:.032,6),torn?oxide:0x83684d)
 for(const u of [.04,.96]){
  const height=u<.5?a:b
  for(let v=.1;v<height-.1;v+=.2)w.tube(point(u,v,-.012),point(u,v,.019),.015,iron,true,6,.012)
 }
 mesh.finish(w)
}

// Angle knees on the inboard bulwarks and reinforcing straps behind the
// paired after ladders. Their sections and remaining fasteners are inferred.
function deckIronwork(w){
 for(const s of [-1,1]){
  const knees=loft(s)
  for(const x of [.58,1.33,2.09,2.86,3.62,4.37,5.12,5.88,6.62,7.43,8.23,
    9.01,9.84,10.61,11.38,12.13,13.34,31.31,32.61,33.45,34.66,35.43,36.09]){
   const top=rail(x),bottom=deck(x)
   let prev
   for(const dx of [-.012,.012]){
    const u=x+dx,z=width(u)-.007
    const ring=[[bottom-.028,z],[bottom-.028,z-.179],[bottom+.047,z-.179],
      [top-.026,z-.046],[top-.026,z]].map(([y,v],i)=>
      knees.point(u,y,v,i===3?0x897255:0x655040))
    if(prev)knees.join(ring,prev,true)
    for(let i=1;i<4;i++)knees.tri(ring[0],ring[i],ring[i+1])
    prev=ring
   }
   // Bent heel flange, with a fixing either side of the gusset.
   w.box([x,bottom+.018,s*(width(x)-.132)],[.139,.024,.139],iron,true)
   for(const dx of [-.045,.045]){
    const u=x+dx,v=s*(width(x)-.161)
    w.tube([u,bottom+.026,v],[u,bottom+.048,v],.014,oxide,true,6)
   }
  }
  knees.finish(w)
  for(const z of [1.34,1.98]){
   for(const [x,y] of [[31.244,3.658],[32.196,deck(32.2)+.022]])
    w.box([x,y,z*s],[.142,.061,.178],iron)
  }
  // One rail bent back towards the stringer and the opposite still rising
  // to the landing. The stair clearances themselves remain unchanged.
  const z=s*1.98,h=s>0?.57:.19
  const foot=[32.096,2.639,z],head=[31.313,3.58,z]
  const a=[32.12,2.639+h,z+s*.08],b=[31.27,3.58+h,z]
  w.tube(foot,a,.023,iron)
  w.tube(a,b,.026,0x877364)
  w.tube(b,head,.023,iron)
 }
 for(const z of [-2.31,-1.108,-.054,.991,2.31]){
  w.box([31.246,3.082,z],[.058,1.175,.038],0x5a4636)
  w.box([31.229,3.082,z+.037],[.025,1.16,.079],iron)
  for(let i=0;i<7;i++){
   const h=2.61+i*.153
   w.tube([31.239,h,z+.049],[31.26,h,z+.049],.014,oxide,true,6,.011)
  }
 }
 for(const h of [2.553,3.635])
  w.box([31.254,h,0],[.076,.059,5.68],iron)
}
