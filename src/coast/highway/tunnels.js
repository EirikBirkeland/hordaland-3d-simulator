import * as T from '../../../vendor/three/three.module.js'
import {batch} from '../village/batch.js'
import {concrete} from '../village/finishes.js'

const {cos,sin,PI,hypot,atan2,min,max}=Math
const sides=[-1,1]
const spring=2.15,rise=3.35,steps=20
const boreRange=4200
function arch(half,i){
 const angle=PI*i/steps
 return [half*cos(angle),spring+rise*sin(angle)]
}

// Arch abutments sit just outside the terrain cut. The shell has a full
// outer surface at each end, so it also reads from above the road.
function portal(g,row,sign){
 const {x,y,z,nx,nz,half}=row
 const a=g.near(boreRange).local(x,y,z,atan2(nz*sign,-nx*sign))
 const cast=a.finish(concrete,[3.6,0,0],[0,2.5,0])
 const radius=half+.58,w=half+1.38,h=6.34
 for(let i=0;i<steps;i++){
  const [l,b]=arch(radius,i),[r,t]=arch(radius,i+1)
  a.quad([l,b,0],[r,t,0],[r,h,0],[l,h,0],cast(0x979691))
  a.quad([l,b,-.045],[r,t,-.045],[r,t,0],[l,b,0],0x5e6162)
  // A projecting concrete drip edge catches the sun along the curve.
  const lip=j=>[...arch(radius+.163,j),-.052]
  const p=lip(i),q=lip(i+1)
  p[1]+=.17*sin(i*PI/steps);q[1]+=.17*sin((i+1)*PI/steps)
  a.quad([l,b,-.045],[r,t,-.045],q,p,cast(0xb3b3aa))
 }
 a.box(0,h-.06,1.71,2*w,.12,3.38,cast(0x808580))
 a.box(0,h+.055,-.01,2*w+.16,.125,.35,cast(0xb7b3a9))
 for(const side of sides){
  // Recess the return so the straight concrete frame clears the curved lining.
  a.quad([side*radius,-.44,0],[side*w,-.44,0],[side*w,h,0],[side*radius,h,0],cast(0x999990))
  a.box(side*(radius+w+.25)*.5,(h-.56)*.5,1.71,w-radius-.25,h+.32,3.38,cast(0x999990))
  a.box(side*(radius+.08),spring*.5,-.029,.16,spring,.058,cast(0xadafa7))
  const xx=side*(radius+.38)
  a.box(xx,1.21,-.054,.322,1.72,.1,0x222728)
  for(let i=0;i<4;i++){
   const y=.385+i*.38
   a.quad([xx-.155*side,y,-.106],[xx+.155*side,y+.17,-.106],
    [xx+.155*side,y+.368,-.106],[xx-.155*side,y+.198,-.106],0xffc83b)
  }
 }
}

// A single lit tube per bore. Lamp falloff is evaluated in longitudinal
// metres, so neither road tessellation nor camera motion change the pools
// of light. Keep the pitch in sync with the pavement shader.
function lining(){
 const texels=new Uint8Array(128*128*4)
 let seed=571
 for(let i=0;i<texels.length;i++){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  texels[i]=seed>>>24
 }
 const grain=new T.DataTexture(texels,128,128)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter
 grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true
 grain.needsUpdate=true
 const m=new T.MeshBasicMaterial({name:'Masfjorden · tunnel lining',side:T.DoubleSide,vertexColors:true})
 m.grain=grain
 m.customProgramCacheKey=()=>'regional-bore'
 m.onBeforeCompile=shader=>{
  shader.uniforms.concreteNoise={value:grain}
  const vary='varying vec4 vBore;\n'
  shader.vertexShader=vary+'attribute vec4 bore;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vBore=bore;
  `)
  shader.fragmentShader=vary+'uniform sampler2D concreteNoise;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float s=vBore.x, h=vBore.z, mouth=vBore.w;
   if(mouth>=0.){
    vec2 uv=vBore.xy;
    vec3 fine=texture(concreteNoise,.4*uv).rgb-.5;
    vec3 damp=texture(concreteNoise,.032*uv).rgb-.5;
    float drip=texture(concreteNoise,uv*vec2(.11,.004)).g-.5;
    float crushed=smoothstep(2.06,2.25,h)*smoothstep(4.,10.,mouth);
    float rough=1.+.24*fine.r+.22*damp.r+.11*drip;
    rough+=crushed*(.48*fine.g+.57*damp.g+.21*drip);
    float width=max(fwidth(s),.001);
    float seam=clamp(.5+(.012-abs(mod(s+1.5,3.)-1.5))/width,0.,1.)*min(1.,.024/width);
    rough*=1.-.45*seam*(1.-crushed);
    float d=abs(mod(s,12.)-6.);
    float lamp=exp(-d*d*(.071+.027*h));
    float sun=1.-smoothstep(0.,14.,mouth);
    vec3 shade=vec3(.089,.104,.136)+vec3(.42,.314,.187)*(.15+lamp);
    shade+=sun*vec3(.64,.71,.82);
    shade*=.61+.39*smoothstep(.06,.92,h);
    diffuseColor.rgb*=shade*rough;
   }
  `)
 }
 return m
}

function sections({points,ys,w,halfWidths,cover},first,last){
 const normal=i=>{
  const a=points[i],b=points[i+1]
  if(!a||!b)return
  const dx=b[0]-a[0],dz=b[1]-a[1],d=hypot(dx,dz)
  if(d>.001)return [-dz/d,dx/d]
 }
 const rows=[]
 let s=0
 for(let i=first;i<=last;i++){
  const [x,z]=points[i],p=rows.at(-1)
  const a=normal(i-1)??normal(i)??[1,0],b=normal(i)??a
  const k=1/max(.92,1+a[0]*b[0]+a[1]*b[1])
  const nx=(a[0]+b[0])*k,nz=(a[1]+b[1])*k
  if(p)s+=hypot(x-p.x,z-p.z)
  rows.push({x,y:ys[i],z,nx,nz,s,half:halfWidths?.[i]??w*.5,top:cover?.[i]})
 }
 return rows
}

function tube(ctx,rows,material){
 const positions=[],colors=[],indices=[],bore=[]
 const color=new T.Color(),length=rows.at(-1).s
 const joinStart=rows[0].joined,joinEnd=rows.at(-1).joined
 function vertex(row,u,h,v,c,glow=false){
  const {x,y,z,nx,nz,s}=row
  positions.push(x+nx*u,y+h,z+nz*u)
  color.setHex(c).toArray(colors,colors.length)
  bore.push(s,v,h,glow?-1:min(joinStart?14:s,joinEnd?14:length-s))
  return positions.length/3-1
 }
 function quad(a,b,c,d){
  indices.push(a,b,c,a,c,d)
 }
 function ribbon(left,right,c){
  let previous
  for(const r of rows){
   const a=vertex(r,...left(r.half),c),b=vertex(r,...right(r.half),c)
   if(previous!==undefined)quad(previous,previous+1,b,a)
   previous=a
  }
 }
 let last
 for(const r of rows){
  const start=positions.length/3
  for(let i=0;i<=steps;i++){
   const [u,h]=arch(r.half+.58,i)
   const j=vertex(r,u,h,i*.58,0x605d59)
   if(last!==undefined&&i)quad(last+i-1,last+i,j,j-1)
  }
  last=start
 }
 for(const side of sides){
  const at=(x,y)=>w=>[(w+x)*side,y,y]
  ribbon(at(.58,.14),at(.58,spring),0xb6b4a9)
  ribbon(at(.56,1.91),at(.56,2.015),0x505051)
  ribbon(at(.56,.23),at(.56,.43),0x858786)
  ribbon(at(.58,.155),at(-.024,.155),0x92948d)
  ribbon(at(-.024,.155),at(-.024,-.16),0x696b69)
  ribbon(at(-.03,.13),at(-.03,.15),0xc3c3b7)
  // Overhead cable tray, supported at each luminaire.
  const rail=(x,y)=>()=>[x*side,y,y]
  ribbon(rail(.18,5.31),rail(.18,5.49),0x403f3a)
  ribbon(rail(.13,5.31),rail(.18,5.31),0xa3a19b)
 }

 let i=1
 function rowAt(s){
  while(i+1<rows.length&&s>rows[i].s)i++
  const a=rows[i-1],b=rows[i],f=(s-a.s)/max(.001,b.s-a.s)
  const row={s}
  for(const key of ['x','y','z','nx','nz','half'])row[key]=a[key]+(b[key]-a[key])*f
  return row
 }
 for(let s=6;s<length-.85;s+=12){
  const a=rowAt(s-.8),b=rowAt(s+.8)
  function band(u,h,v,k,tint,lit=false){
   const point=(r,x,y)=>vertex(r,x,y,y,tint,lit)
   quad(point(a,u,h),point(a,v,k),point(b,v,k),point(b,u,h))
  }
  band(-.17,5.246,.17,5.246,0x272828)
  band(-.127,5.237,.127,5.237,0xffefd6,true)
  for(const side of sides){
   band(side*.17,5.246,side*.17,5.34,0x969995)
   const u=(a.half+.55)*side
   const pin=(s,y)=>vertex({...a,x:a.x+s*a.nz,z:a.z-s*a.nx},u,y,y,0xffdb9a,true)
   quad(pin(.74,.65),pin(.86,.65),pin(.86,.84),pin(.74,.84))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('bore',new T.Float32BufferAttribute(bore,4))
 g.setIndex(indices)
 g.computeBoundingSphere()
 const mesh=new T.Mesh(g,material)
 mesh.name='Masfjorden · tunnel'
 mesh.castShadow=true
 ctx.coast.add(mesh)
 return mesh
}

// Reuse exactly the same endpoints and bisectors for the terrain openings,
// the concrete headwalls and the inner lining.
export function tunnelSections(roads){
 const bores=[],ends=new Map()
 // The urban graph splits a bore where OSM changes lane count or road
 // class. Keep one lined tube across the seam without a second headwall.
 function endpoint(row,sign){
  const key=row.x+','+row.z
  let entry=ends.get(key)
  if(!entry)ends.set(key,entry=[])
  entry.push({row,sign})
 }
 for(const road of roads){
  const {flags}=road
  if(!flags)continue
  for(let i=0;i<flags.length;i++){
   if(flags[i]!==1)continue
   const first=i
   while(flags[i+1]===1)i++
   const rows=sections(road,first,i+1)
   if(road.id>=10000){
    endpoint(rows[0],1)
    endpoint(rows.at(-1),-1)
   }
   bores.push({road,rows})
  }
 }
 for(const pair of ends.values()){
  if(pair.length<2)continue
  for(const {row} of pair)row.joined=true
  if(pair.length!==2)continue
  const [{row:a,sign:s},{row:b,sign:t}]=pair
  const dir=-s*t,x=a.nx+b.nx*dir,z=a.nz+b.nz*dir
  const len=hypot(x,z)
  if(len<.1)continue
  a.nx=x/len;a.nz=z/len
  b.nx=a.nx*dir;b.nz=a.nz*dir
  a.half=b.half=max(a.half,b.half)
 }
 return bores
}

export function tunnels(ctx,sections){
 if(!sections.length)return
 const ends=batch(ctx),material=lining(),bores=[]
 for(const {rows} of sections){
  if(!rows[0].joined)portal(ends.g,rows[0],1)
  if(!rows.at(-1).joined)portal(ends.g,rows.at(-1),-1)
  bores.push(tube(ctx,rows,material))
 }
 ends.finish()
 return {update(frame){
  ends.update(frame)
  const {camera,fullRange}=frame
  for(const mesh of bores){
   const {center,radius}=mesh.geometry.boundingSphere
   mesh.visible=fullRange||camera.userData?.fullRange||camera.position.distanceToSquared(center)<(boreRange+radius)**2
  }
 }}
}
