import * as T from '../../../../../vendor/three/three.module.js'
import {addBatch} from '../../../terrain/treeline.js'
import {pitchDistance} from './grounds.js'

// OSM 368033897, from the valley floor to the tidal reach. Columns are
// X, Z, estimated stage above sea level and approximate half-width.
const river=[
 [15423.3,-7821.7,9.18,1],[15425.7,-7805.8,8.9,6],[15418.9,-7769.8,8.38,7],
 [15408.6,-7657.6,6.27,7],[15412.1,-7602.5,5.32,7],[15425.1,-7534.2,4.03,8],
 [15447.4,-7439.6,2.47,8],[15453.9,-7391.2,1.44,8.5],[15454.8,-7349,.81,9],
 [15444.8,-7322.6,.45,10],[15420.4,-7303.9,.17,12],[15394,-7291,-.12,15],[15371.2,-7279.3,-.68,20]]
// Surface reaches 424786829 and 424785849. Stop the southern runnel at
// the rock cut, before the buried reach above the station portals.
const burns=[
 [[16010.3,-7292.5],[15988,-7297.3],[15950,-7294.3],[15895,-7272.5],[15800,-7246.5],[15770.6,-7232],[15758.1,-7238.5]],
 [[16002,-6835.5],[15982.3,-6847.5],[15973.9,-6875],[15931.4,-6919.9],[15893.5,-6992],[15828.8,-7059.8],[15813.7,-7099],[15765.3,-7141.6],[15728,-7164.9]]]
const {hypot,sin,cos,abs,max,min}=Math
function nearest(path,x,z){
 let best=Infinity,level=0,width=0
 for(let i=1;i<path.length;i++){
  const [X,Z,Y,R]=path[i-1],[a,b,h,r]=path[i],dx=a-X,dz=b-Z
  const t=max(0,min(1,((x-X)*dx+(z-Z)*dz)/(dx*dx+dz*dz)))
  const d=(x-X-t*dx)**2+(z-Z-t*dz)**2
  if(d<best){
   best=d
   if(R){level=Y+t*(h-Y);width=R+t*(r-R)}
  }
 }
 return {d:Math.sqrt(best)-width,level}
}
export function matreOpen(x,z){
 if(x<14930||x>16020||z< -7835||z> -6820)return false
 if(x>15715)return burns.some(path=>nearest(path,x,z).d<3.8)
 if(x>15355&&x<15472&&z< -7255&&nearest(river,x,z).d<2.7)return true
 if(x>15210&&x<15455&&z> -7240&&z< -7030){
  if(pitchDistance(x,z)<2.1)return true
  if(x<15311&&z< -7054&&z> -7188&&x>15223)return true
  if(x>15365&&z< -7164&&z> -7227)return true
 }
 // The open meadow west of the main street and the waterfront lab yards.
 return (x>15058&&x<15228&&z< -7300&&z> -7386)||
  (x>15340&&x<15525&&abs(z+7259+.49*(x-15429))<25)
}

// The OSM shore at the school (422244265). The coarse grid had
// diagonal cuts across the point and unnaturally square corners.
const shore=[[15218.0,-7159.1],[15211.3,-7151.8],[15197.7,-7129.8],[15194.6,-7123.2],[15204.5,-7122.5],[15209.6,-7124.9],[15212.0,-7123.2],[15214.6,-7119.2],[15219.0,-7108.5],[15220.9,-7097.7],[15220.3,-7091.1],[15217.5,-7086.3],[15207.1,-7075.6],[15204.8,-7067.9],[15204.8,-7064.3],[15206.9,-7056.2],[15209.0,-7051.8],[15211.9,-7047.3],[15217.8,-7040.9],[15225.7,-7039.1],[15249.9,-7040.3],[15276.7,-7043.4],[15311.3,-7052.4],[15324.4,-7057.6],[15366.2,-7077.2],[15412.7,-7100.2],[15419.8,-7104.6],[15423.6,-7108.6],[15439.9,-7161.3],[15451.5,-7204.7]]
function coastDistance(x,z){
 let d=Infinity,sign=1
 for(let j=1;j<shore.length;j++){
  const [X,Z]=shore[j-1],dx=shore[j][0]-X,dz=shore[j][1]-Z
  const u=x-X,v=z-Z,t=min(1,max(0,(u*dx+v*dz)/(dx*dx+dz*dz)))
  const r=(u-t*dx)**2+(v-t*dz)**2
  if(r<d){d=r;sign=u*dz-v*dx>0?1:-1}
 }
 return sign*Math.sqrt(d)
}

// Sculpt the banks into the terrain used by both rendering and height
// queries. The tidal end joins the existing fjord underneath the water.
export const valley={
 x:15377,z:-7445,radius:515,bounds:[15135,15490,-7850,-6950],
 split(x,z,len){
  if(len<=1.58)return false
  if(z> -7235){
   if(abs(coastDistance(x,z))<len*.5+13)return true
   if(z> -7125&&len>7.5)return true
  }
  if(len<2.1)return false
  if(z> -7210&&pitchDistance(x,z)<len*.5+8)return len>4
  return z< -7240&&nearest(river,x,z).d<len*.5+6
 },
 grade(x,y,z){
  if(z> -7210){
   const shore=coastDistance(x,z)
   // Outside the point, keep the coarse survey submerged too. A
   // short blend would expose its old rectangular shoreline as an island.
   if(shore< -6&&z> -7116&&x<15446)return min(y,-2.25)
   if(abs(shore)<17){
    const a=min(1,(17-abs(shore))/7)
    const bank=max(-2.25,min(5.62,.576*shore+.127*sin(x*1.37)*cos(z*.5)))
    y+=a*(bank-y)
   }
   const d=pitchDistance(x,z)
   return y+(6.14-y)*max(0,min(1,1-d/4))
  }
  const {d,level}=nearest(river,x,z)
  if(d>=5)return y
  const edge=max(0,min(1,(5-d)/4))
  const bed=level+max(-1.26,min(.46,.315*d+.078*sin(x*.97+z*.39)))
  // The last vertices lie in the existing fjord. Only excavate
  // there, otherwise a crescent of raised sea bed dams the mouth.
  return y+min(0,bed-y)*edge
 }
}

// A single indexed strip per channel. Positions follow the actual
// mountain triangles. UVs measure transverse position and downstream
// distance, so the highlights flow around bends without moving the banks.
function flow({ctx,height},path,scale){
 const pos=[],uv=[],idx=[],steep=scale!==0
 let run=0
 const lanes=steep?10:6
 for(let i=1;i<path.length;i++){
  const [x,z,y,w]=path[i-1],[X,Z,Y,W]=path[i],dx=X-x,dz=Z-z,len=hypot(dx,dz)
  const steps=Math.ceil(len/(steep?.46:1.38))
  for(let k=i===1?0:1;k<=steps;k++){
   const t=k/steps,s=run+t*len
   const u=x+dx*t,v=z+dz*t
   const p=path[max(0,i-2)],q=path[min(path.length-1,i+1)]
   const ax=(X-p[0])*(1-t)+(q[0]-x)*t,az=(Z-p[1])*(1-t)+(q[1]-z)*t
   const inv=1/hypot(ax,az)
   const meander=steep?.53*sin(.33*s)+.27*cos(.81*s)+.93*sin(.1*s):0
   const width=steep?scale*min(1,.1+s/31)*(.92+.23*sin(.26*s)+.12*cos(.67*s)):w+(W-w)*t+1.1
   for(let j=0;j<=lanes;j++){
    const a=2*j/lanes-1,f=a*width+meander
    const b=u-az*f*inv,c=v+ax*f*inv
    const h=steep?height(b,c)+.075+.058*(1-a*a):y+t*(Y-y)
    const n=pos.length/3
    pos.push(b,h,c)
    uv.push(a,s)
    if(s&&j)idx.push(n-lanes-2,n-1,n,n-lanes-2,n,n-lanes-1)
   }
  }
  run+=len
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx)
 geo.computeVertexNormals()
 const material=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:!steep,depthWrite:steep})
 material.customProgramCacheKey=()=>steep?'matre-cascade':'matre-river'
 material.onBeforeCompile=shader=>{
  shader.uniforms.flowTime=ctx.water.uniforms.clock
  shader.vertexShader='varying vec2 stream;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstream=uv;')
  shader.fragmentShader='uniform float flowTime; varying vec2 stream;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   float x=stream.x,y=stream.y,t=flowTime;
   float r=sin(x*21.+sin(y*.58)*1.3)+.44*sin(x*41.+y*.77);
   float wave=sin(y*3.6-t*6.1+r*2.9)+.51*cos(y*7.3-t*12.3+x*22.);
   ${steep?`
   float edge=abs(x)+.08*sin(y*2.+r)+.08*cos(y*.42);
   float white=smoothstep(-.95,.86,r*.6+.34*wave+.4*cos(y*.74-t*3.45)-edge+.75);
   vec3 water=mix(vec3(.15,.255,.269),vec3(.94,.983,.986),white);
   diffuseColor.rgb=mix(water,vec3(.067,.078,.071),smoothstep(.57,.99,edge));`:`
   vec3 deep=mix(vec3(.021,.087,.091),vec3(.091,.196,.202),.54+.19*wave+.16*sin(y*.15+x*4.));
   diffuseColor.rgb=mix(deep,vec3(.189,.237,.211),smoothstep(.54,.98,abs(x)));
   diffuseColor.rgb+=.16*smoothstep(1.22,1.51,wave);
   diffuseColor.a=smoothstep(0.,25.,y)*(1.-smoothstep(${(run-104).toFixed(2)},${(run-37).toFixed(2)},y));`}
  `)
 }
 const water=new T.Mesh(geo,material)
 water.name=steep?'Matre · waterfall':'Matre · river'
 ctx.coast.add(water)
}
export function waterways(site){
 flow(site,river,0)
 flow(site,burns[0],1.26)
 flow(site,burns[1],1.79)
}

// Scattered slate blocks along the sloping outer shore. Each base sinks
// into its own terrain sample so the surface can fall towards the fjord.
export function shingle({ctx,g,height}){
 const trees={stems:[],branches:[],normals:[],colors:[],bounds:new T.Box3()}
 const material=ctx.coast.getObjectByName('Duesund · hillside forest')?.material
 const f=g.near(480)
 for(let k=1;k<shore.length;k++){
  const [x,z]=shore[k-1],[u,v]=shore[k],l=hypot(u-x,v-z)
  // A broken fringe of birches on the seaward bank, clear of the oval.
  if(material&&k>7&&k<28)for(let i=2;i<l;i+=3.88){
   const t=i/l,r=5.5+1.29*cos(3*i+x)
   const X=x+(u-x)*t+(v-z)*r/l,Z=z+(v-z)*t-(u-x)*r/l
   const y=height(X,Z),h=5.6+1.94*sin(x+i)
   if(y<1.4||pitchDistance(X,Z)<2.86||sin(Z*.23)<-.68)continue
   trees.stems.push(X,y-.28,Z,h)
   trees.branches.push(4+((i+k)&3),6.3*h)
   trees.normals.push(0,127,0)
   trees.colors.push(76+21*cos(i),123+20*sin(Z),41)
   trees.bounds.expandByPoint(new T.Vector3(X,y,Z))
  }
  for(let i=0;i<l*2.67;i++){
   const t=i/(l*2.67),across=1.7+2.2*sin(i*13.09+z)
   const X=x+(u-x)*t+(v-z)*across/l,Z=z+(v-z)*t-(u-x)*across/l
   const y=height(X,Z),size=.23+.58*(.5+.5*cos(i*3.377+u))**3
   if(y<-.42||y>2.9)continue
   const b=f.local(X,y-.13*size,Z,2.3*i+x)
   const c=[0x68665e,0x717370,0x817e74,0x969488,0x918878][(i+k)%5]
   const bottom=j=>[size*cos(j*1.257),-.72*size,size*.7*sin(j*1.257)]
   const edge=j=>[size*.73*cos(j*1.257),size*(.25+.16*sin(j*i)),size*.57*sin(j*1.257)]
   for(let j=0;j<5;j++){
    b.quad(bottom(j),edge(j),edge(j+1),bottom(j+1),c,[.53,.93,.85,.47])
    b.tri(edge(j),[.13*size,.52*size,0],edge(j+1),c)
   }
  }
 }
 if(trees.stems.length)addBatch(ctx,material,trees).name='Matre · school shore'
}
