import * as T from '../../../vendor/three/three.module.js'
import {droplets} from './spray.js'
import {createBasinReference} from './basin.js'

// The 12.5 m contour closes inside this rectangle in masland.json.
// Flood just that hollow. The existing terrain is both bed and walking surface.
const x=182,z=-114,level=12.5
const width=20,depth=16,columns=101,rows=81

export function footprint(height){
 return (X,Z)=>Math.abs(X-x)<width/2&&Math.abs(Z-z)<depth/2&&height(X,Z)<level+.08
}

function surface(state,field,height){
 const g=new T.PlaneGeometry(width,depth,columns-1,rows-1).rotateX(-Math.PI/2)
 const p=g.attributes.position,waterDepth=new Float32Array(p.count)
 for(let i=0;i<p.count;i++)waterDepth[i]=level-height(x+p.getX(i),z+p.getZ(i))
 g.setAttribute('depthBelow',new T.BufferAttribute(waterDepth,1))
 g.setAttribute('wave',new T.InterleavedBufferAttribute(field,4,0))
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{time:{value:0},wind:{value:0},sky:{value:state.zenith},
   haze:{value:state.horizon},sun:{value:state.sunDir},lightColor:{value:state.sunColor}},
  vertexShader:`
   attribute vec4 wave;
   attribute float depthBelow;
   varying vec3 world;
   varying vec4 ripple;
   void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;
    world.y+=wave.x*smoothstep(0.,.15,depthBelow);
    ripple=vec4(wave.yzw,depthBelow);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   uniform float time,wind;
   uniform vec3 sky,haze,sun,lightColor;
   varying vec3 world;
   varying vec4 ripple;
   void main(){
    vec2 p=world.xz;
    p+=.068*vec2(sin(p.y*2.3+time),cos(p.x*1.4-time*.7));
    float gust=.7+.3*sin(dot(p,vec2(1.12,.45))-time*1.3);
    vec2 breeze=vec2(.85,.35)*sin(dot(p,vec2(17.,7.))-time*12.)
               +vec2(.42,.54)*sin(dot(p,vec2(23.,29.))-time*17.)
               +vec2(.45,-.23)*sin(dot(p,vec2(41.,-21.))-time*20.);
    vec2 slope=ripple.xy+breeze*gust*wind;
    vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 eye=normalize(cameraPosition-world);
    vec3 ray=reflect(-eye,n);
    float fresnel=.05+.95*pow(1.-clamp(dot(eye,n),0.,1.),5.);
    vec3 reflection=mix(haze,sky,smoothstep(.03,.87,ray.y));
    reflection=mix(vec3(.037,.066,.042),reflection,smoothstep(.20,.54,ray.y));
    float glint=pow(max(0.,dot(ray,sun)),550.);
    float deep=smoothstep(.0,.54,ripple.w);
    vec3 water=mix(vec3(.11,.19,.115),vec3(.019,.087,.084),deep);
    vec3 color=mix(water,reflection,fresnel)+lightColor*glint*1.6;
    // Break up the solver's coarse foam cells into short-lived flecks.
    vec2 q=p*91.;
    float flecks=sin(q.x+sin(q.y))+sin(q.y*1.37+cos(q.x*.8));
    float foam=ripple.z*(.12+.53*smoothstep(.75,1.75,flecks));
    color=mix(color,vec3(.81,.90,.88),foam);
    gl_FragColor=vec4(color,smoothstep(-.015,.06,ripple.w)*min(1.,.29+.52*deep+fresnel+glint+foam));
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(g,m)
 mesh.name='Duesund · Waterworks pond'
 mesh.position.set(x,level,z)
 return mesh
}

export function createPond(ctx){
 const basin=createBasinReference({width,depth,columns,rows,waveSpeed:2.25,damping:1.65})
 const field=new T.InterleavedBuffer(basin.field,4).setUsage(T.DynamicDrawUsage)
 const mesh=surface(ctx.sky.state,field,ctx.terrain.height)
 const u=mesh.material.uniforms
 ctx.coast.add(mesh)
 ctx.spots.push({id:'pond',name:'Duesund · Pond',x:174,z:-115,y:ctx.nav.floor(174,-115)+1.65,heading:90,tilt:-21})

 const drops=droplets()
 mesh.add(drops.spray)
 let active=0,stride=0,foot=1,wet=false
 const last=new T.Vector3()
 function splash(a,b,speed){
  basin.splash(a,b,Math.min(1.6,.65+.21*speed),.31)
  active=5
  drops.emit(a,b,speed)
 }
 function update({camera,dt,clock,weather,paused}){
  const pos=camera.position,a=pos.x-x,b=pos.z-z
  mesh.visible=pos.distanceToSquared(mesh.position)<100*100
  if(!mesh.visible||paused){
   wet=false
   last.copy(pos)
   return
  }
  u.time.value=clock
  u.wind.value=.018+.055*(weather?.roughness??.2)
  const dx=pos.x-last.x,dz=pos.z-last.z,d=Math.hypot(dx,dz)
  const contact=Math.abs(a)<width/2&&Math.abs(b)<depth/2&&pos.y<=level+1.67&&
   ctx.terrain.height(pos.x,pos.z)<level-.025
  if(ctx.water.wakes.enabled&&contact&&dt>0&&d>.001&&d<2){
   stride+=d
   if(!wet||stride>=.66){
    foot=-foot
    splash(a+(.24*dx-.12*foot*dz)/d,b+(.24*dz+.12*foot*dx)/d,d/dt)
    stride=0
   }
  }
  last.copy(pos)
  wet=contact
  drops.update(dt)
  if(active<=0)return
  active-=dt
  basin.step(null,dt)
  if(active<=0)basin.field.fill(0)
  field.needsUpdate=true
 }
 return {update,dispose:()=>basin.dispose()}
}
