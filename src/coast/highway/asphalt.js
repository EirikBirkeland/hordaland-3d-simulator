import * as T from '../../../vendor/three/three.module.js'
import {registerMarker,registerSection,section} from './roadside/registry.js'
import {apronHeight} from './places/austfjord/junction.js'

const {abs,min,max,hypot}=Math
const clamp=t=>min(1,max(0,t))
const mix=(a,b,t)=>a+(b-a)*t

export function roadGrain(){
 const size=256,grain=new Uint8Array(size*size*4)
 let seed=5637
 for(let i=0;i<grain.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  grain[i]=seed>>>24
 }
 const texture=new T.DataTexture(grain,size,size)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.magFilter=T.LinearFilter
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true
 texture.anisotropy=4
 texture.needsUpdate=true
 return texture
}

// Evaluate the markings in metres on the same triangles as the asphalt.
// Pixel footprints soften the narrow paint in the distance and the dashed
// outer lines never compete with the road for the same depth sample.
export function pavement(packed=false){
 const texture=roadGrain()
 const m=new T.MeshLambertMaterial({name:'Fensfjordvegen · aggregate and paint'})
 m.aggregate=texture
 m.customProgramCacheKey=()=>packed?'regional-pavement-packed':'regional-pavement'
 m.onBeforeCompile=shader=>{
  shader.uniforms.aggregate={value:texture}
  const vary='varying vec2 vLighting; varying vec4 vLane; varying vec2 vGround;\n'
  shader.vertexShader=vary+'attribute vec4 lane; attribute vec3 lighting; flat out vec2 vMarking;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vLane=lane${packed?'*vec4(1./1024.,1./16.,1./1024.,1./255.)':''};
   vGround=position.xz;
   vMarking=vec2(mod(lighting.x,8.),floor(lighting.x/8.));
   vLighting=lighting.yz*vec2(1./255.,.125);
  `)
  shader.fragmentShader=vary+'uniform sampler2D aggregate; flat in vec2 vMarking;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  {
   float u=abs(vLane.x), s=vLane.y;
   float widthHalf=vLane.z;
   // A span crossing a pattern change ends in the next 12 m cycle.
   float style=vMarking.y>0.&&mod(s,12.)<6.?vMarking.y:vMarking.x;
   bool unmarked=style==5.||style==6.;
   bool solidEdges=style>0.&&!unmarked;
   bool climbingRoute=style==4.;
   bool divided=style==7.;
   bool centreLine=solidEdges&&style!=3.&&!divided;
   float edge=widthHalf-u;
   float px=max(.001,fwidth(vLane.x));
   float along=max(.001,fwidth(s));
   vec4 grit=texture(aggregate,vGround*.31)-.5;
   vec4 stain=texture(aggregate,vGround*.007)-.5;
   vec4 broad=texture(aggregate,vGround*.0017)-.5;

   // On the narrow lanes drivers share a pair of wheel paths. On the
   // wider ones the tracks straddle the centre of each running lane.
   float inset=centreLine||divided?clamp(widthHalf-3.,.30,.55):.30;
   float separate=smoothstep(2.37,3.05,widthHalf);
   // Masfjordtunnelen widens symmetrically, but both southbound lanes
   // belong to the +x side of the yellow line. Keep the downhill lane
   // 3.05 m wide as the third lane opens and closes at the portals.
   float shift=climbingRoute?max(0.,widthHalf-3.6):0.;
   float centre=vLane.x+shift;
   float running=widthHalf-inset-shift;
   float track=abs(centre)+.11*broad.a+.035*stain.g;
   float twin=abs(abs(track-.5*running)-.78);
   if(centre>running&&shift>0.){
    float third=abs(abs(track-running-shift)-.78);
    twin=mix(twin,third,smoothstep(1.,1.45,shift));
   }
   float worn=1.-mix(smoothstep(.04,.46,abs(track-.78)),smoothstep(.03,.37,twin),separate);
   float joint=abs(centre+.025*stain.r+.01*grit.g);
   float seal=clamp((.017-joint)/px+.5,0.,min(1.,.034/px));
   float wear=(.16+.09*broad.b)*worn+separate*seal*(.24+.18*stain.b);

   // Sparse darker resurfacing, with an irregular tar edge and finer
   // stone inside. All variation lives in ground space across tile joins.
   float bound=broad.g+.063*stain.a+.018*grit.b-.316;
   float blur=.014+min(.10,along*.042);
   float repair=smoothstep(-blur,blur,bound);
   float tar=(1.-smoothstep(.003,blur+.007,abs(bound)))*(.014/blur);
   float stone=.31*grit.r+.28*smoothstep(.28,.49,grit.a);
   float mineral=.99+stone*(1.-.4*repair)+.11*stain.g+.15*broad.b;
   vec3 base=vec3(.173,.177,.176)*mineral*(1.-wear*vLane.w-.145*repair-.095*tar);
   vec3 shoulder=vec3(.28,.255,.205)*(.98+.57*grit.g+.28*stain.r+.17*broad.r);
   float lip=smoothstep(-.08-px,.05+px,edge+.12*stain.b+.067*grit.b);
   base=mix(base,shoulder,.21*vLane.w*(1.-smoothstep(.0,.34,edge+.15*stain.g)));
   base=mix(shoulder,base,mix(1.,lip,vLane.w));
   if(style==6.)base=mix(shoulder,base,.19+.12*grit.b);

   // N302 1012.2: 3 m on, 3 m off. Yellow warning marks (1002) have
   // 9 m on, 3 m off, shortened to 3/1 on the built-up approaches.
   bool town=style==2.;
   float pitch=centreLine?(town?4.:12.):6.;
   float duty=centreLine?.75:.5;
   float dash=clamp((pitch*.5*duty-abs(mod(s,pitch)-pitch*.5))/along+.5,0.,1.);
   dash=mix(dash,duty,smoothstep(pitch*.3,pitch,along));
   float cap=min(1.,.10/px);
   float halfPaint=.05+.011*grit.b;
   float white=clamp((halfPaint-abs(edge-inset))/px+.5,0.,cap)*(solidEdges?1.:dash);
   float yellow=centreLine?clamp((halfPaint-abs(centre))/px+.5,0.,cap):0.;
   yellow*=mix(dash,1.,smoothstep(0.,.25,shift));
   if(shift>.05||divided){
    // Broken white divider, 3 m on and 9 m off, in the same station
    // coordinates as the warning marks across successive mesh tiles.
    float stripe=clamp((1.5-abs(mod(s,12.)-6.))/along+.5,0.,1.);
    stripe=mix(stripe,.25,smoothstep(3.6,12.,along));
    float divider=divided?u:abs(centre-running);
    white=max(white,stripe*clamp((halfPaint-divider)/px+.5,0.,cap));
   }
   float chips=smoothstep(.24,.50,grit.g+.29*stain.r+.32*broad.r);
   float coverage=unmarked?0.:vLane.w*clamp(.92+.13*grit.r+.17*stain.b-.51*chips,0.,1.);
   base=mix(base,vec3(.77,.77,.705),white*coverage);
   diffuseColor.rgb=mix(base,vec3(.86,.52,.067),yellow*coverage);
  }
  `).replace('#include <opaque_fragment>',`
   // Tungsten-coloured pools directly below the overhead luminaires.
   if(vLighting.x>0.){
    vec2 offset=vec2(vLane.x,mod(vLighting.y,12.)-6.);
    float pool=exp(-.063*dot(offset,offset));
    vec3 lit=diffuseColor.rgb*(vec3(.109,.114,.133)+vec3(.53,.405,.245)*pool);
    outgoingLight=mix(outgoingLight,lit,min(1.,vLighting.x));
   }
   #include <opaque_fragment>
  `)
 }
 return m
}

// Folded faces and a flat central seat against the steel post. Retain
// the upper and lower edges of the matching bridge approach profile.
const beam=[[0,.465],[-.054,.498],[-.062,.511],[-.062,.569],[-.054,.582],[0,.606],
 [0,.636],[-.054,.660],[-.062,.673],[-.062,.731],[-.054,.744],[0,.777]]
const zinc=[0x576369,0x727f84,0x97a3a8,0xa4afb3,0xb5bec0,0x778387,
 0x697478,0x79868a,0x99a4a7,0xabb6b8,0xc0cacc,0xafb9bb].map(hex=>new T.Color(hex))

// The network builder assigns nominal widths by road class. 4.1 m is a
// one-way link. Keep the broken edges of the Duesund approach elsewhere
// unless marked lanes are known (E39 and Fv57 ways 34605475, 435689765).
function markings(road,i,highway,s){
 const {id,w}=road
 if(id===662)return road.limits?.[i]<=50?2:1
 if(w===4.1)return 3 // continuous edges without opposing traffic
 // Approximate the 50 km/h stretches at Ytre Oppedal, Matre and
 // Sløvåg using distance along the existing smoothed roads.
 if(highway){
  if(id===661)return 4 // E39 southbound, climbing lane where widened
  const town=id===600||id===601||id===660||(id===502&&s>=27525)
  return town?2:1
 }
 if(id===646)return s<3520?1:2
 if(id===615)return 2
 return 0
}

// This ribbon carries both directions even where the surveyed path follows
// one side of a splitter island. Missing lane counts on one-way roads
// default to one. Keep both edges and wheel tracks at the two-lane width.
function bergenDividers(rows,lanes){
 const count=min(rows.length-1,lanes.length)
 let end=-1
 for(let i=0;i<count;){
  if(!(lanes[i]>1)){
   if(lanes[i]!==1)end=-1
   i++
   continue
  }
  const start=i
  while(i<count&&lanes[i]>1)i++
  // Isolated junction approaches are at most 251 m. The two sustained
  // runs through Eikåstunnelen and Åsane are 1 km and 8.8 km, with a
  // 164 m one-way connector between them. Keep the white divider through
  // that link, but never extend it across an opposing-traffic section.
  if(rows[i].s-rows[start].s<300)continue
  const first=end>=0&&rows[start].s-rows[end].s<200?end:start
  for(let j=first;j<i;j++)rows[j].marking=7
  end=i
 }
}

// Town, rural and divided dashes all leave a gap at multiples of 12 m.
// Pick the style at each cycle's midpoint. Survey spans here are under
// 6 m, so a span straddling a change ends in the first half of the new
// cycle. Only that span needs a second style, packed above the low 3 bits.
function bergenDashChanges(rows){
 const phase=rows.phase??0
 const styles=Uint8Array.from(rows,r=>r.marking)
 let j=0
 for(let i=0;i<rows.length;i++){
  const middle=Math.floor((rows[i].s+phase)/12)*12+6-phase
  while(j+1<rows.length&&rows[j+1].s<=middle)j++
  const style=styles[j]
  if(i&&rows[i-1].marking!==style)rows[i-1].marking+=8*style
  rows[i].marking=style
 }
}

export function rowsFor(road){
 const {points,ys,flags,w}=road
 const rows=[]
 let s=0,dx=0,dz=0
 for(let i=0;i<points.length;i++){
  const [x,z]=points[i]
  const prevX=dx,prevZ=dz
  if(i<points.length-1){
   const [X,Z]=points[i+1],len=hypot(X-x,Z-z)
   if(len){dx=(z-Z)/len;dz=(X-x)/len}
  }
  const a=rows[i-1]
  if(a)s+=hypot(x-a.x,z-a.z)
  const k=1/max(.92,1+prevX*dx+prevZ*dz)
  const nx=(prevX+dx)*k,nz=(prevZ+dz)*k
  const structure=flags?.[i-1]||flags?.[i]
  const ref=road.refs?.[min(i,points.length-2)]??road.ref
  const highway=w>5&&/^E\s?39$/.test(ref)
  rows.push({road,x,z,y:ys[i],nx,nz,s,w:road.halfWidths?.[i]??w*.5,paint:1,structure,
   open:!!structure,highway,marking:markings(road,min(i,points.length-2),highway,s),lamp:0,dark:0})
 }
 // The Matre fork is unpainted. Count back from the town/rural change
 // at the far end so both dash patterns meet in a gap at the portal.
 if(road.id===660)rows.phase=-s%12
 if(road.id===662&&road.lanes)bergenDividers(rows,road.lanes)
 for(let i=0;i<points.length-1;i++){
  if(flags?.[i]!==1)continue
  const start=i
  while(i<points.length-1&&flags[i]===1)i++
  for(let j=start;j<=i;j++){
   const a=rows[j]
   a.lamp=a.s-rows[start].s
   a.dark=clamp(min(a.lamp,rows[i].s-a.s)/14)
  }
 }
 return rows
}

// Andåskrysset. End the flared Fv570 two survey spans short of the
// centre of E39. The last panel shares all seven points along the E39
// edge and turns the two gravel shoulders back along the side road.
function andas(main,branch){
 const {rows,i}=main,side=branch.rows
 const edge=[],faces=[]
 for(let j=i-3;j<=i+3;j++){
  const a=rows[j]
  a.mouth=true
  a.cutShoulder=j<i+3
  // Match the float positions on both sides of the contact mesh.
  const add=(du,dy)=>edge.push(Float32Array.of(a.x+a.nx*(a.w+du),a.y-dy,a.z+a.nz*(a.w+du)))
  if(j===i-3){add(.56,.78);add(.5,.062)}
  add(0,0)
  if(j>i-3){
   // Carry E39's cross-section to its centre, even where the closest
   // survey line still belongs to Fv570.
   const b=rows[j-1],centre=[b.x,b.y,b.z],tip=edge.at(-1)
   faces.push([edge.at(-2),tip,centre],[tip,[a.x,a.y,a.z],centre])
  }
  if(j===i+3){add(.5,.062);add(.56,.78)}
 }
 side.apron={edge,faces,cut:side.length-3}
}

// Endpoint-to-vertex matches include T junctions on otherwise continuous
// stretches of road. Pick the straightest pair for the through carriageway.
function junctions(ctx,sections){
 const nodes=new Map()
 for(const {rows} of sections)for(const {x,z} of [rows[0],rows.at(-1)])nodes.set(x+','+z,[])
 for(const {rows,road} of sections){
  for(let i=0;i<rows.length;i++){
   const a=rows[i],node=nodes.get(a.x+','+a.z)
   if(!node)continue
   const dir=i===0?1:i===rows.length-1?-1:0
   node.push({rows,i,a,dir,ref:road.refs?.[min(i,rows.length-2)]??road.ref})
  }
 }
 for(const node of nodes.values()){
  const main=node.find(e=>!e.dir)
  const branch=main?.a.road.id===662&&main.i>=3&&main.i+3<main.rows.length&&
   node.find(e=>e.a.road.id===663&&e.dir===-1&&e.rows.length>=5)
  if(branch)andas(main,branch)
  const fork=node.length>2||main
  let left=main,right=main,best=-Infinity
  if(!main&&node.length>1){
   for(const u of node)for(const v of node){
    if(u===v)continue
    const k=-u.dir*v.dir
    const score=k*(u.a.nx*v.a.nx+u.a.nz*v.a.nz)+(u.ref&&u.ref===v.ref ? .28 : 0)
    if(score<=best)continue
    best=score;left=u;right=v
   }
   const a=left.a,b=right.a,k=-left.dir*right.dir
   const scale=1/max(.92,1+k*(a.nx*b.nx+a.nz*b.nz))
   a.nx=(a.nx+k*b.nx)*scale;a.nz=(a.nz+k*b.nz)*scale
   b.nx=a.nx*k;b.nz=a.nz*k
   // At a simple section boundary the dash phase passes through the
   // seam, even if the next way was digitised in the opposite direction.
   if(!fork){
    // Preserve the existing dash positions on the approach from Hope.
    if(a.road.id===663&&b.road.id===441)left.rows.phase=b.s%12
    else right.rows.phase=(k*(a.s+(left.rows.phase??0))-b.s)%12
   }
  }
  const width=left?(left.a.w+right.a.w)/2:0
  for(const e of node){
   const {rows,i,a,dir}=e
   const thru=e===left||e===right
   for(let j=i;j>=0&&rows[j].s>a.s-22;j--)adjust(rows[j])
   for(let j=i+1;j<rows.length&&rows[j].s<a.s+22;j++)adjust(rows[j])
   function adjust(row){
    const d=abs(row.s-a.s)
    if(d<(fork?21:16))row.open=true
    if(branch){
     if(e===branch)row.paint=clamp((d-9)/5)
     return
    }
    if(fork)row.paint=min(row.paint,clamp((d-6)/4))
    if(!dir||!left)return
    if(thru)row.w=mix(row.w,width,clamp(1-d/14))
    else {
     // Recess the bellmouth a little so overlapping surfaces don't flicker.
     const t=clamp((10-d)/7)
     row.y=mix(row.y,left.a.y-.055,t)
     row.w+=1.05*t*t
    }
   }
  }
 }
 const approach=sections.find(s=>s.road.id===500)?.rows
 const prev=ctx.village?.roads?.find(r=>r.id===25)
 if(approach&&prev?.normals){
  const [x,z]=prev.points.at(-1),[nx,nz]=prev.normals.at(-1)
  Object.assign(approach[0],{x,z,y:prev.ys.at(-1),nx:-nx,nz:-nz,w:prev.w/2})
  // village/marks.js starts its first dash at the preceding abutment.
  const [X,Z]=prev.points[0]
  const bridge=ctx.village.roads.find(r=>r.bridge&&r.points.at(-1)[0]===X&&r.points.at(-1)[1]===Z)
  let phase=1.5
  for(const points of [bridge?.points??[],prev.points])for(let i=1;i<points.length;i++){
   phase+=hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1])
  }
  approach.phase=phase%6
 }
}

// Keep barriers out of close parallel slip roads, even where an acute
// fork stays together for longer than the standard junction clearance.
function clearForks(sections){
 const bins=new Map(),cell=x=>Math.floor(x/12),key=(i,j)=>i+j*8192
 for(const {rows} of sections)for(const a of rows){
  const k=key(cell(a.x),cell(a.z))
  let bin=bins.get(k)
  if(!bin)bins.set(k,bin=[])
  bin.push(a)
 }
 for(const {rows} of sections)for(const a of rows){
  if(a.open)continue
  const x=cell(a.x),z=cell(a.z)
  neighbors:for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
   const bin=bins.get(key(i,j))
   if(!bin)continue
   for(const b of bin){
    if(abs(a.s-b.s)<16&&b.road===a.road)continue
    if(abs(a.y-b.y)<2.4&&(a.x-b.x)**2+(a.z-b.z)**2<(a.w+b.w+1.7)**2){
     a.open=true
     break neighbors
    }
   }
  }
 }
}

// Signed sentinel means no barrier; zero means a buried terminal. Find
// continuous runs before chunking so a rail doesn't dip at tile seams.
export function barrier(rows,side,height){
 const rise=new Float32Array(rows.length)
 let last=-Infinity
 for(let i=0;i<rows.length;i++){
  const {x,z,y,nx,nz,w,s,open}=rows[i]
  const offset=side*(w+5)
  if(open)last=-Infinity
  else if(y-height(x+offset*nx,z+offset*nz)>2.15)last=s
  rise[i]=s-last<=9?1:-1
 }
 let next=Infinity
 for(let i=rows.length-1;i>=0;i--){
  const a=rows[i]
  if(a.open)next=Infinity
  else if(rise[i]>0)next=a.s
  else if(next-a.s<=9)rise[i]=1
 }
 // Weathered guardrail starts beyond the Duesund farm drive.
 if(rows[0]?.road.id===500&&side===1)for(let i=0;i<rows.length;i++){
  const z=rows[i].z
  if(z< -889&&z> -941)rise[i]=1
 }
 // Leave the lake-side junction onto Indre Haugsdal open.
 if(rows[0]?.road.id===661&&side<0)for(let i=0;i<rows.length;i++){
  const p=rows[i]
  if(p.x>15840&&p.x<15859&&Math.abs(p.z+3261)<30)rise[i]=-1
 }
 for(let i=0;i<rows.length;i++){
  if(rise[i]<0)continue
  let j=i
  while(rise[j+1]>0)j++
  const start=rows[i].s,end=rows[j].s
  for(let k=i;k<=j;k++)rise[k]=end-start<9?-1:clamp(min(rows[k].s-start,end-rows[k].s)/6)
  i=j
 }
 return rise
}

export function strip(p,indices){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(p instanceof Float32Array?p:new Float32Array(p),3))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 // Packed normals are sufficient for a matte surface.
 const n=geo.attributes.normal.array,packed=new Int8Array(n.length)
 for(let i=0;i<n.length;i++)packed[i]=Math.round(n[i]*127)
 geo.setAttribute('normal',new T.BufferAttribute(packed,3,true))
 geo.computeBoundingSphere()
 return geo
}

// Each 4 m panel laps its neighbour over a post. Shade the splice,
// washers and button heads on the folded surface itself.
function splice(shader){
 shader.vertexShader='attribute vec2 panel; varying vec2 vPanel;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  vPanel=panel*vec2(.015625,.001)-vec2(0.,.621);
 `)
 shader.fragmentShader='varying vec2 vPanel;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  {
   vec2 pixel=max(fwidth(vPanel),vec2(.001));
   float x=mod(vPanel.x+2.,4.)-2.;
   float lap=clamp((.006-abs(x-.145))/pixel.x+.5,0.,1.);
   vec2 q=abs(vec2(x,vPanel.y));
   vec2 pair=vec2(q.x-.064,abs(q.y-.081)-.036);
   float bolt=min(length(pair),length(q));
   float px=max(pixel.x,pixel.y);
   float rim=clamp((.020-bolt)/px+.5,0.,1.);
   float head=clamp((.014-bolt)/px+.5,0.,1.);
   diffuseColor.rgb*=1.-.47*lap*min(1.,.012/pixel.x);
   diffuseColor.rgb*=1.+(.96*head-.61*rim)*(1.-smoothstep(.015,.065,px));
  }
 `)
}

// N300, sign 920. Local x points away from the lane, so the +z face
// always shows the right-hand reflector to the approaching rider.
function postFinish(shader){
 shader.vertexShader='varying vec4 vPost;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  float width=length(instanceMatrix[0].xyz);
  vPost=vec4(position.x*width,(.5-position.y)*instanceMatrix[1].y,normal.z,width);
 `)
 shader.fragmentShader='varying vec4 vPost;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  {
   float x=vPost.x,y=.19-vPost.y;
   // Distinguish 120 mm plastic markers from 140 mm steel supports.
   if(vPost.w<.13){
    float slope=y-.57735*x;
    float band=clamp((.125-abs(slope))/max(.001,fwidth(slope))+.5,0.,1.);
    vec2 px=max(fwidth(vPost.xy),vec2(.001));
    vec2 bar=clamp((vec2(.020,.090)-abs(vec2(x,y)))/px+.5,0.,1.);
    float dotPair=length(vec2(x,abs(y)-.066));
    float discs=clamp((.032-dotPair)/max(px.x,px.y)+.5,0.,1.);
    float lens=vPost.z>0.?bar.x*bar.y:discs*abs(vPost.z);
    lens*=min(1.,.064/px.x)*min(1.,.18/px.y);
    diffuseColor.rgb*=1.-vec3(.32,.39,.47)*smoothstep(.82,1.16,vPost.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.017,.020),band);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.92,.85),lens);
    totalEmissiveRadiance+=vec3(.19,.18,.15)*lens;
   }else{
    // Recess between the folded edges of the post, seen in profile.
    float web=1.-smoothstep(.044,.063,abs(x));
    diffuseColor.rgb*=(1.-.47*web*abs(vPost.z))*(.67+.33*smoothstep(.26,.39,vPost.y));
   }
  }
 `)
}

// Approximate the signed curvature over several survey points to avoid
// reacting to small kinks. Tight bends only need an outer row of markers.
function markerAt(rows,i,side,d){
 const a=rows[max(0,i-3)],b=rows[min(rows.length-1,i+2)]
 const bend=(a.nx*b.nz-a.nz*b.nx)/max(.01,b.s-a.s)
 if(abs(bend)>1/50)return side*bend<0&&d%10===0
 return d%(abs(bend)>1/300?25:50)===0
}

function fittings(rows,first,last,rails,materials,height){
 const p=[],indices=[],colors=[],panel=[],posts=[]
 // Store distances locally at 1/64 m resolution. Keep the splice phase
 // across tile boundaries, half a metre clear of the white marker grid.
 const origin=Math.floor((rows[first].s-.5)/4)*4+.5
 for(const side of [-1,1]){
  const rise=rails[side]
  for(let i=first;i<=last;i++){
   const {x,z,y,nx,nz,w,s,open}=rows[i],r=rise[i],b=rows[i-1]
   const linked=i>first&&r>=0&&rise[i-1]>=0
   if(i>first&&!open&&!b.open){
    for(let d=Math.floor(b.s/5)*5+5;d<=s;d+=5){
     if(!markerAt(rows,i,side,d))continue
     const t=(d-b.s)/(s-b.s),u=linked?min(.435,.28+.18*(1-mix(rise[i-1],r,t))):.398
     const X=mix(b.x+side*b.nx*(b.w+u),x+side*nx*(w+u),t)
     const Z=mix(b.z+side*b.nz*(b.w+u),z+side*nz*(w+u),t)
     const Y=mix(b.y,y,t),ground=height(X,Z)
     if(ground>Y+.16)continue
     const dx=mix(b.nx,nx,t),dz=mix(b.nz,nz,t),len=hypot(dx,dz)
     if(len<.001)continue
     const h=1.1+max(.26,min(2,Y-ground+.05))
     posts.push([X,Y+1.1-h/2,Z,side*dx/len,side*dz/len,.12,h,.066,0xdedfd7])
     if(!linked)registerMarker(rows[i].road,d,side)
    }
   }
   if(r<0)continue
   const u=w+.21+.18*(1-r),top=y-.88*(1-r),count=beam.length
   if(linked){
    const base=p.length/3-count
    for(let j=base;j<base+count-1;j++)indices.push(j,j+1,j+count+1,j,j+count+1,j+count)
   }
   for(let j=0;j<beam.length;j++){
    const [n,h]=beam[j],c=zinc[j]
    p.push(x+side*(u+n)*nx,top+h,z+side*(u+n)*nz)
    colors.push(c.r*255,c.g*255,c.b*255)
    panel.push(Math.round((s-origin)*64),Math.round(h*1000))
   }
   if(!linked)continue
   // Locate each support on the actual chord of the central seat. The
   // front face meets the steel even on a tight bend or flared terminal.
   const prev=side*(b.w+.21+.18*(1-rise[i-1]))
   const x0=b.x+b.nx*prev,z0=b.z+b.nz*prev
   const dx=x+side*nx*u-x0,dz=z+side*nz*u-z0
   const len=hypot(dx,dz)
   if(len<.001)continue
   const ex=-side*dz/len,ez=side*dx/len
   for(let d=Math.floor((b.s-.5)/4)*4+4.5;d<=s;d+=4){
    const t=(d-b.s)/(s-b.s),f=mix(rise[i-1],r,t)
    if(f<.18)continue
    const X=x0+t*dx+.065*ex,Z=z0+t*dz+.065*ez
    const Y=mix(b.y,y,t),depth=max(.24,min(2,Y-height(X,Z)+.05))
    const h=.755-.88*(1-f)+depth
    posts.push([X,Y-depth+h/2,Z,ex,ez,.14,h,.096,0x8c999f])
   }
  }
 }
 const fixtures=new T.Group()
 if(indices.length){
  const geo=strip(p,indices)
  geo.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true))
  geo.setAttribute('panel',new T.Uint16BufferAttribute(panel,2))
  materials.rail.onBeforeCompile=splice
  materials.rail.customProgramCacheKey=()=>'regional-beam'
  const mesh=new T.Mesh(geo,materials.rail)
  mesh.name='Masfjorden · W-beam'
  mesh.castShadow=mesh.receiveShadow=true
  fixtures.add(mesh)
 }
 if(posts.length){
  materials.post.onBeforeCompile=postFinish
  materials.post.customProgramCacheKey=()=>'regional-markers'
  const mesh=new T.InstancedMesh(materials.box,materials.post,posts.length)
  const matrix=new T.Matrix4(),color=new T.Color()
  for(let k=0;k<posts.length;k++){
   const [x,y,z,nx,nz,w,h,d,c]=posts[k]
   matrix.set(nx*w,0,-nz*d,x,0,h,0,y,nz*w,0,nx*d,z,0,0,0,1)
   mesh.setMatrixAt(k,matrix)
   mesh.setColorAt(k,color.setHex(c))
  }
  mesh.name='Masfjorden · posts and reflectors'
  mesh.castShadow=mesh.receiveShadow=true
  fixtures.add(mesh)
 }
 return fixtures
}

function surface(rows,first,last,mat){
 // Seven vertices and six quads per section. Write the GPU buffers
 // directly so long routes don't grow and copy arrays for each tile.
 const apron=last===rows.length-1&&rows.apron
 if(apron)last=apron.cut
 const count=7*(last-first+1)+(apron?apron.edge.length:0)
 const p=new Float32Array(3*count),lanes=new Float32Array(4*count)
 const lighting=new Uint16Array(3*count)
 const Index=count>65535?Uint32Array:Uint16Array
 const indices=new Index(36*(last-first)+(apron?48:0))
 const phase=rows.phase??0
 let vertex=0,index=0
 for(let i=first;i<=last;i++){
  const {x,y,z,w,s,nx,nz,paint,structure,marking,lamp,dark}=rows[i]
  const shoulder=structure?.08:.5
  const shade=Math.round(dark*255),light=Math.round(lamp*8)
  for(const u of [-w-shoulder-.06,-w-shoulder,-w,0,w,w+shoulder,w+shoulder+.06]){
   const skirt=abs(u)>w+shoulder
   const a=vertex*3,b=vertex*4
   p[a]=x+nx*u;p[a+1]=y-(skirt?(structure?.15:.78):abs(u)>w?.062:0);p[a+2]=z+nz*u
   // At the turn the pavement continues into the apron. Move only that
   // edge's 55 cm inset outside the lane, retaining the through markings.
   const mouth=u>0&&rows[i].mouth
   lanes[b]=u;lanes[b+1]=s+phase;lanes[b+2]=mouth?w+.8:w;lanes[b+3]=mouth?0:paint
   lighting[a]=marking;lighting[a+1]=shade;lighting[a+2]=light
   vertex++
  }
  const stop=vertex-(rows[i-1]?.cutShoulder?10:8)
  if(i>first)for(let j=vertex-14;j<stop;j++){
   // WebGL takes flat attributes from the last vertex. Both triangles
   // use the outgoing span's style, while lighting and station interpolate.
   indices[index++]=j+1;indices[index++]=j+8;indices[index++]=j
   indices[index++]=j+8;indices[index++]=j+7;indices[index++]=j
  }
 }
 if(apron){
  // Keep the same aggregate shader across the join. The additional
  // vertices have no paint, lamp shading or road-edge tint.
  for(const point of apron.edge)p.set(point,3*vertex++)
  const a=vertex-apron.edge.length-7,b=a+7
  const point=i=>p.slice(3*indices[i],3*indices[i]+3)
  for(let i=0,j=0;i<6;i++){
   const start=index,n=i===2||i===3?3:1
   indices.set([a+i+1,b+j+n,a+i],index);index+=3
   for(let k=0;k<n;k++,j++){
    indices.set([b+j+1,b+j,a+i],index);index+=3
   }
   if(n===3)for(let k=start;k<index;k+=3)apron.faces.push([point(k),point(k+1),point(k+2)])
  }
  section(rows[0].road).apron=apronHeight(apron.faces)
 }
 const geo=strip(p,new T.BufferAttribute(indices.subarray(0,index),1))
 geo.setAttribute('lane',new T.BufferAttribute(lanes,4))
 geo.setAttribute('lighting',new T.BufferAttribute(lighting,3))
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Masfjorden · road surface'
 mesh.receiveShadow=true
 return mesh
}

export function asphalt(ctx,roads,height=ctx.terrain.height){
 const materials={pavement:pavement(),box:new T.BoxGeometry(1,1,1),
  rail:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
  post:new T.MeshLambertMaterial()}
 const sections=roads.filter(r=>r.points.length>1).map(road=>({road,rows:rowsFor(road)}))
 junctions(ctx,sections)
 clearForks(sections)
 const tiles=[]
 for(const {rows} of sections){
  if(rows[0].road.id===662)bergenDashChanges(rows)
  const rails={1:barrier(rows,1,height),'-1':barrier(rows,-1,height)}
  registerSection(rows,rails)
  for(let first=0;first<rows.length-1;){
   let last=first+1
   while(last<rows.length-1&&rows[last].s-rows[first].s<900)last++
   if(rows.apron&&last>=rows.apron.cut)last=rows.length-1
   const road=surface(rows,first,last,materials.pavement)
   const fixtures=fittings(rows,first,last,rails,materials,height)
   road.add(fixtures)
   ctx.coast.add(road)
   tiles.push({road,fixtures,sphere:road.geometry.boundingSphere})
   first=last
  }
 }
 return {update({camera,near,fullRange}){
  const detail=near==='low'?310:near==='medium'?440:560
  const full=fullRange||camera.userData?.fullRange
  for(const {road,fixtures,sphere} of tiles){
   const d=camera.position.distanceToSquared(sphere.center)
   road.visible=full||d<(6500+sphere.radius)**2
   fixtures.visible=full||d<(detail+sphere.radius)**2
  }
 }}
}
