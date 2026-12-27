import * as T from '../../../vendor/three/three.module.js'
import {pigment} from './palette.js'
import {inChannel} from '../nav/channel.js'

// The original mesh shades its perimeter from its own incident triangles.
// Accumulate the same face normals here to avoid a bright seam at grazing
// angles when a torch sweeps from the dive square onto the extended wall.
function matchChartNormal(h,k,x,z,step,cols,n,b){
 let dx=0,dy=0,dz=0
 for(let j=0;j<=1;j++)for(let i=0;i<=1;i++){
  const left=x-i*step,back=z-j*step
  if(left< -50||left>=50||back< -50||back>=50)continue
  const a=k-j*cols-i,d=a+cols+1
  if(i+j<=1){dx+=h[a]-h[a+1];dy+=step;dz+=h[a]-h[a+cols]}
  if(i+j>=1){dx+=h[d-1]-h[d];dy+=step;dz+=h[d-cols]-h[d]}
 }
 const inv=1/Math.hypot(dx,dy,dz)
 n[b]=dx*inv;n[b+1]=dy*inv;n[b+2]=dz*inv
}

// Keep the same moving light, sediment, caustics and distance attenuation as
// the chart square. Its 100 m contact texture ends at the square boundary.
function bedMaterial(water){
 const material=water.material(6)
 if(material.isShaderMaterial){
  material.fragmentShader=material.fragmentShader
   .replace('float skirting=chart.a;',`
    float fringe=1.-smoothstep(.5,.526,max(abs(coord.x-.5),abs(coord.y-.5)));
    float skirting=chart.a*fringe;`)
   .replace('ao=texture2D(dim,coord).r;',`
    ao=mix(1.,texture2D(dim,coord).r,fringe);
    // Soft contact on the sloping shelf below the Masfjord keel.
    vec2 wreckOffset=P.xz-vec2(-80.,-75.5);
    if(dot(wreckOffset,wreckOffset)<400.){
     vec2 axis=vec2(-12.,35.)/37.;
     vec2 hull=vec2(dot(wreckOffset,axis),dot(wreckOffset,vec2(axis.y,-axis.x)));
     float gap=length(max(abs(hull)-vec2(14.,.85),vec2(0.)))-1.35;
     ao*=.34+.66*smoothstep(0.,1.8,gap);
    }`)
 }
 return material
}

function shoreline(p,n,c,shore,air,wet){
 const added=[[],[],[]],source=[p,n,c],edges=new Map()
 const y=i=>p[3*i+1]
 function cut(i,j){
  if(y(i)===0)return i
  if(y(j)===0)return j
  if(i>j)[i,j]=[j,i]
  const key=i*p.length+j
  if(edges.has(key))return edges.get(key)
  const index=(p.length+added[0].length)/3,t=y(i)/(y(i)-y(j))
  for(let a=0;a<3;a++)for(let k=0;k<3;k++){
   const v=source[a],u=v[3*i+k]
   added[a].push(a===0&&k===1?0:u+(v[3*j+k]-u)*t)
  }
  edges.set(key,index)
  return index
 }
 for(let i=0;i<shore.length;i+=3){
  let a=shore[i],b=shore[i+1],d=shore[i+2]
  if(Math.min(y(a),y(b),y(d))>=0){air.push(a,b,d);continue}
  if(Math.max(y(a),y(b),y(d))<=0){wet.push(a,b,d);continue}
  // Rotate to put the isolated corner first without reversing winding.
  if((y(a)>0)===(y(b)>0))[a,b,d]=[d,a,b]
  else if((y(a)>0)===(y(d)>0))[a,b,d]=[b,d,a]
  const u=cut(a,b),v=cut(a,d)
  const one=y(a)>0?air:wet,two=y(a)>0?wet:air
  one.push(a,u,v)
  if(u!==b)two.push(u,b,d)
  if(v!==d)two.push(u,d,v)
 }
 return source.map((src,i)=>{
  if(!added[i].length)return new T.BufferAttribute(src,3)
  const dst=new Float32Array(src.length+added[i].length)
  dst.set(src);dst.set(added[i],src.length)
  return new T.BufferAttribute(dst,3)
 })
}

// Beyond the last row of the island grid the regional mesh supplies the
// seabed. Keep the same triangles and normals along the ferry crossing,
// plus one underwater visibility range around the navigable strip.
function channelBed(ctx,edge,sediment){
 const source=ctx.coast.getObjectByName('Duesund · Masfjorden ridges')?.geometry
 if(!source)return
 const {position:p,normal:n,color:c}=source.attributes
 const faces=source.index.array,ids=new Map(),xyz=[],norm=[],rgb=[],shore=[],wet=[]
 const near=i=>p.getZ(i)>edge&&inChannel(p.getX(i),p.getZ(i),-124)
 function copy(i){
  if(!ids.has(i)){
   ids.set(i,ids.size)
   xyz.push(p.getX(i),p.getY(i),p.getZ(i))
   norm.push(n.getX(i),n.getY(i),n.getZ(i))
   rgb.push(c.getX(i),c.getY(i),c.getZ(i))
  }
  return ids.get(i)
 }
 for(let i=0;i<faces.length;i+=3){
  const a=faces[i],b=faces[i+1],d=faces[i+2]
  if(Math.min(p.getY(a),p.getY(b),p.getY(d))>=0)continue
  if(near(a)||near(b)||near(d))shore.push(copy(a),copy(b),copy(d))
 }
 const [position,normal,color]=shoreline(new Float32Array(xyz),new Float32Array(norm),
  new Float32Array(rgb),shore,[],wet)
 if(!wet.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',position);g.setAttribute('normal',normal);g.setAttribute('color',color)
 g.setIndex(wet)
 g.computeBoundingSphere()
 const mesh=new T.Mesh(g,sediment)
 mesh.name='Masfjordnes · Ferry channel seabed'
 mesh.userData.submergedOnly=true
 ctx.subsea.add(mesh)
 return mesh
}

export function relief(ctx,field){
 const {values:h,cols,rows,xmin,zmin,step}=field.grid
 const stone=field.stone,sediment=bedMaterial(ctx.water)
 // The original dive and the extension track separate schools. Keep the
 // second contact texture local to this bed, sharing only light and time.
 if(sediment.uniforms){
  // Habitat bakes overhang shadows after the outcrops are in place.
  field.seabedMaterial=sediment
  const contacts={value:null},contactCentre={value:new T.Vector2()}
  field.waterContacts={...ctx.water.uniforms,contacts,contactCentre}
  Object.assign(sediment.uniforms,{contacts,contactCentre})
 }
 const {max,min,sqrt}=Math
 const size=112,tint=new T.Color(),tiles=[]
 const channel=channelBed(ctx,zmin+(rows-1)*step,sediment)
 if(channel)tiles.push(channel)
 const up=2*step
 for(let j0=0;j0<rows-1;j0+=size)for(let i0=0;i0<cols-1;i0+=size){
  const w=min(size+1,cols-i0),d=min(size+1,rows-j0)
  const p=new Float32Array(w*d*3),norm=new Float32Array(p.length),rgb=new Float32Array(p.length)
  const air=[],wet=[],shore=[]
  for(let j=0;j<d;j++)for(let i=0;i<w;i++){
   const u=i+i0,v=j+j0,k=u+v*cols,a=i+j*w,b=a*3
   const x=xmin+u*step,y=h[k],z=zmin+v*step
   p[b]=x;p[b+1]=y;p[b+2]=z
   const left=u?h[k-1]:y,right=u<cols-1?h[k+1]:y
   const back=v?h[k-cols]:y,front=v<rows-1?h[k+cols]:y
   const dx=left-right,dz=back-front,inv=1/sqrt(dx*dx+up*up+dz*dz)
   norm[b]=dx*inv;norm[b+1]=up*inv;norm[b+2]=dz*inv
   if(max(Math.abs(x),Math.abs(z))===50)matchChartNormal(h,k,x,z,step,cols,norm,b)
   if(y>=-4){
    // Concave banks and the foot of a bluff receive less sky. Sample
    // short and long baselines in the global grid across tile boundaries.
    const wide=h[k-min(5,u)]+h[k+min(5,cols-u-1)]+
     h[k-cols*min(5,v)]+h[k+cols*min(5,rows-v-1)]
    const occlusion=max(0,left+right+back+front-4*y)*.055+max(0,wide-4*y)*.009
    pigment(x,y,z,dx*inv,up*inv,dz*inv,1-min(.44,occlusion),tint)
    rgb[b]=tint.r;rgb[b+1]=tint.g;rgb[b+2]=tint.b
   }else{rgb[b]=.127;rgb[b+1]=.134;rgb[b+2]=.103}
   if(i+1===w||j+1===d||x>=-50&&x<50&&z>=-50&&z<50)continue
   const next=h[k+1],below=h[k+cols],opposite=h[k+cols+1]
   if(min(y,next,below,opposite)>=0)air.push(a,a+w,a+1,a+1,a+w,a+w+1)
   else if(max(y,next,below,opposite)<=0)wet.push(a,a+w,a+1,a+1,a+w,a+w+1)
   else shore.push(a,a+w,a+1,a+1,a+w,a+w+1)
  }
  // Split only triangles crossing the waterline. The two material groups
  // share their coast vertices, keeping the same original SW–NE diagonal.
  const [position,normal,color]=shoreline(p,norm,rgb,shore,air,wet)
  function add(indices,parent,mat,name){
   if(indices.length===0)return
   const g=new T.BufferGeometry()
   g.setAttribute('position',position);g.setAttribute('normal',normal);g.setAttribute('color',color)
   g.setIndex(indices)
   g.computeBoundingSphere()
   const mesh=new T.Mesh(g,mat)
   mesh.userData.coastTerrain=true
   mesh.name='Duesund · '+name+' '+i0+'/'+j0
   mesh.castShadow=mesh.receiveShadow=parent===ctx.coast
   parent.add(mesh)
   return mesh
  }
  add(air,ctx.coast,stone,'bedrock')
  const mesh=add(wet,ctx.subsea,sediment,'seabed')
  if(mesh)tiles.push(mesh)
 }
 return {update({camera}){
  for(const mesh of tiles){
   const {radius,center}=mesh.geometry.boundingSphere
   const reach=camera.position.y>0?Math.hypot(camera.position.y,240):240
   mesh.visible=camera.userData?.fullRange||center.distanceToSquared(camera.position)<(radius+reach)**2
  }
 }}
}
