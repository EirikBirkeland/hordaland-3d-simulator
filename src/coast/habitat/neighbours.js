import * as T from '../../../vendor/three/three.module.js'
import {tubePatch} from './tubes.js'
import {spongePatch} from './sponges.js'
import {acornPatch} from './barnacles.js'
import {tunicatePatch} from './tunicates.js'

// Close neighbours on the two near-vertical faces. Offsets along the
// face are relative to the central soft coral or anemone in each group.
// Find the actual attachment on the mesh and reject the edges of ledges.
const reefs={
 wall:{x:522.83,y:-26.89,z:130.38,side:1,patches:[
  [.20,.11,'shell'],[.11,.22,'tube'],[.31,.29,'sponge'],[-.31,.12,'tube'],
  [.01,.37,'shell'],[.23,.49,'tube'],[.10,.40,'tunicate'],[-.06,-.3,'tube'],
  [.21,-.15,'tunicate'],[-.27,.22,'tunicate'],[-.32,.6,'shell']
 ]},
 rift:{x:79.72,y:-17.12,z:12.46,side:-1,patches:[
  [.19,-.21,'tube'],[.29,-.09,'tunicate'],[.29,.01,'sponge'],[.11,.20,'tube'],
  [.05,-.12,'tube'],[-.01,-.41,'shell'],[.32,-.35,'tube'],[.23,-.42,'tunicate'],
  [-.18,-.51,'sponge'],[-.28,.17,'tube'],[-.04,.29,'tunicate']
 ]}
}
const radius={tube:.04,tunicate:.033,sponge:.082,shell:.09}
const up=new T.Vector3(0,1,0)

export function neighbours(site,rock,garden,items,rand){
 const reef=reefs[site.id]
 if(!reef)return
 const {x,y,z,side,patches}=reef
 const centre=new T.Vector3(x,y,z)
 const contacts=[]
 for(const a of items)if(a.pos.distanceToSquared(centre)<1.3&&a.pose[2]<0)
  contacts.push({p:a.pos,r:a.id==='plumose'?.073:.061})
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(-side,0,0),0,1)
 const pos=rock.geometry.attributes.position
 const tri=new T.Triangle(),weights=new T.Vector3()
 for(const [dy,dz,type] of patches){
  ray.ray.origin.set(x+side*.5,y+dy,z+dz)
  const hit=ray.intersectObject(rock)[0]
  if(!hit)continue
  const {face,point:p}=hit,n=face.normal,r=radius[type]
  if(n.x*side<.62||contacts.some(o=>o.p.distanceTo(p)<o.r+r))continue
  tri.a.fromBufferAttribute(pos,face.a)
  tri.b.fromBufferAttribute(pos,face.b)
  tri.c.fromBufferAttribute(pos,face.c)
  tri.getBarycoord(p,weights)
  const {a,b,c}=tri
  const space=2*tri.getArea()*Math.min(weights.x/b.distanceTo(c),weights.y/c.distanceTo(a),weights.z/a.distanceTo(b))
  if(space<r||!site.clear(p.clone().addScaledVector(n,.095),.094))continue
  const g=type==='tube'?tubePatch(rand,3):type==='shell'?acornPatch(rand):
    type==='sponge'?spongePatch(rand,true,r):tunicatePatch(8,rand)
  const q=new T.Quaternion().setFromUnitVectors(up,n)
  garden.emit({p,n,q,shade:.86},g)
  contacts.push({p,r})
 }
 return {centre,contacts}
}

// The diver's light catches tiny shadows under each foot. Bake both
// patches into a single local map so the cost is independent of population.
export function contactLight(material,sites,range){
 if(!material.isShaderMaterial)return
 const patches=sites.map(s=>s.patch).filter(Boolean)
 const size=128,data=new Uint8Array(size*size*patches.length)
 for(const [i,{centre,contacts}] of patches.entries()){
  for(const {p,r} of contacts){
   const x=(p.z-centre.z+1)*size*.5,y=(p.y-centre.y+1)*size*.5,s=r*size*.5
   for(let j=Math.max(0,Math.floor(y-s*2));j<Math.min(size,y+s*2);j++)
    for(let k=Math.max(0,Math.floor(x-s*2));k<Math.min(size,x+s*2);k++){
     const d=((k+.5-x)**2+(j+.5-y)**2)/(s*s),offset=(i*size+j)*size+k
     data[offset]=Math.max(data[offset],Math.round(205*Math.exp(-.87*d)))
    }
  }
 }
 const map=new T.DataTexture(data,size,size*patches.length,T.RedFormat)
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearFilter
 map.needsUpdate=true
 material.uniforms.holdfasts={value:map}
 material.uniforms.gardenRange=range
 material.uniforms.gardens={value:patches.map(p=>p.centre)}
 material.fragmentShader=material.fragmentShader
  .replace('void main(){',`
   uniform sampler2D holdfasts;
   uniform float gardenRange;
   uniform vec3 gardens[${patches.length}];
   void main(){`)
  .replace('float net=caustics(distanceM);',`
   for(int i=0;i<${patches.length};i++){
    vec3 local=P-gardens[i];
    if(dot(local,local)<1.){
     vec2 uv=(local.zy*.5+vec2(.5,.5+float(i)))/vec2(1.,${patches.length}.);
     float fade=1.-smoothstep(.85,1.,distanceM/gardenRange);
     ao*=1.-texture2D(holdfasts,uv).r*(1.-smoothstep(.74,1.,dot(local,local)))*fade;
    }
   }
   float net=caustics(distanceM);`)
 return ()=>map.dispose()
}
