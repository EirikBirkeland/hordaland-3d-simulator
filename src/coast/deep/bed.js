import * as T from '../../../vendor/three/three.module.js'

// Reuse the coast's linear sand and rock tiles. The basin floor is much
// finer than the shallows; no wave crests, weed wash or shore exposure.
const finish = /* glsl */`
 {
  vec3 face=normalize(N);
  vec3 p=P-vec3(2048.,-256.,-1408.);
  vec2 wash=texture2D(field,p.xz*.079+p.y*vec2(.062,-.027)).rb-.5;
  float rock=1.-smoothstep(.753,.981,face.y+.18*wash.x+.04*wash.y);
  float closeUp=1.-smoothstep(16.,42.,distanceM);
  vec2 bend=sin(p.zx*vec2(1.71,1.46)+p.xz*vec2(.51,-.82));
  vec2 s=p.xz+.064*bend;
  const mat2 grains=mat2(1.66,-1.17,1.17,1.66);
  vec4 fines=texture2D(sandSkin,grains*s);
  vec4 chips=texture2D(sandSkin,.438*s+.23);
  float gravel=smoothstep(.04,.31,wash.x+.34*wash.y+.32*(1.-face.y));
  float scatter=.32+.87*gravel;
  float soft=.9*(fines.r-.431)+scatter*(chips.r-.431);
  float stain=.32*(fines.g-.492)+.55*scatter*(chips.g-.492);
  vec3 mud=(1.+soft)*(1.+vec3(.44,.04,-.5)*stain);
  vec2 slope=.22*((fines.ba-.5)*grains)+.58*scatter*(chips.ba-.5);
  vec3 grad=vec3(slope.x,0.,slope.y);

  // Strike and dip follow the raised stone in the bathymetry field.
  // Compute texture footprints before branching at the mud/rock boundary.
  const mat3 axes=mat3(.450,0.,.893, .405,.891,-.204, -.796,.454,.401);
  vec3 q=(p*axes)*.38+vec3(.064*bend,.024*bend.y);
  vec3 dx=dFdx(q),dy=dFdy(q);
  if(rock*closeUp>0.){
   vec3 w=face*axes;
   w*=w;w*=w;
   w/=w.x+w.y+w.z;
   vec4 a=textureGrad(rockSkin,q.zy+.17,dx.zy,dy.zy)*w.x;
   vec4 b=textureGrad(rockSkin,q.xz+.73,dx.xz,dy.xz)*w.y;
   vec4 c=textureGrad(rockSkin,q.xy,dx.xy,dy.xy)*w.z;
   vec2 vein=(a+b+c).rg;
   float strata=sin(45.*q.y+1.63*bend.x+2.6*vein.r);
   vec3 stone=(1.+1.63*(vein.r-.428)+.17*strata)*
              (1.+vec3(.75,.09,-.32)*(vein.g-.54));
   mud=mix(mud,stone,rock);
   vec3 ridges=vec3(b.b+c.b,a.a+c.a,a.b+b.a)-.5*(1.-w);
   grad=mix(grad,1.24*(axes*ridges),rock);
  }
  base=mix(C,base,.32)*(1.+.54*wash.x)*mix(vec3(1.),mud,closeUp);
  n=normalize(mix(face,n,.29)-closeUp*(grad-face*dot(face,grad)));
  shine=mix(.009,.038,rock);

  // The coast wildlife pass moves this ten-metre mask with the observer.
  vec2 uvShadow=(P.xz-contactCentre)*.1;
  float edge=max(abs(uvShadow.x),abs(uvShadow.y));
  if(edge<.5)ao*=1.-(1.-smoothstep(.39,.5,edge))*textureLod(contacts,uvShadow+.5,0.).r;
 }
`

function sediment(ctx){
 const material=ctx.water.material(0)
 const mask=ctx.terrain?.waterContacts
 if(mask&&material.uniforms){
  material.uniforms.contacts=mask.contacts
  material.uniforms.contactCentre=mask.contactCentre
 }
 if(material.isShaderMaterial&&material.fragmentShader){
  const light='float net=caustics(distanceM);'
  material.fragmentShader=material.fragmentShader.replace(light,finish+light)
 }
 return material
}

export function bed(ctx,field){
 const {values:h,cols,rows,xmin,zmin,step}=field.grid
 const material=sediment(ctx),tiles=[]
 const size=64
 const {sin,sqrt,min,max}=Math
 for(let j=0;j<rows-1;j+=size)for(let i=0;i<cols-1;i+=size){
  const w=min(size+1,cols-i),d=min(size+1,rows-j)
  const p=new Float32Array(w*d*3),n=new Float32Array(p.length),rgb=new Float32Array(p.length)
  const indices=new Uint16Array((w-1)*(d-1)*6)
  let t=0
  for(let v=j;v<j+d;v++)for(let u=i;u<i+w;u++){
   const k=u+v*cols,a=u-i+(v-j)*w,b=3*a
   const x=xmin+u*step,y=h[k],z=zmin+v*step
   p[b]=x;p[b+1]=y;p[b+2]=z

   // Differences across the entire field keep normals and pigment identical
   // along shared tile rims. Only the outer survey edge is one-sided.
   const left=u?h[k-1]:y,right=u+1<cols?h[k+1]:y
   const back=v?h[k-cols]:y,front=v+1<rows?h[k+cols]:y
   const dx=(left-right)/(u&&u+1<cols?2*step:step)
   const dz=(back-front)/(v&&v+1<rows?2*step:step)
   const slope=sqrt(dx*dx+dz*dz),up=1/sqrt(1+slope*slope)
   n[b]=dx*up;n[b+1]=up;n[b+2]=dz*up

   const rock=T.MathUtils.smoothstep(slope,.18,.85)
   const along=.45*x+.893*z,across=.405*x+.891*y-.204*z
   const fold=sin(.14*along+.19*across+1.6*sin(.11*x-.16*z))
   const streak=sin(.43*across+.083*along+1.67*fold)
   const swale=sin(.066*x-.047*z+1.2*streak)
   const tint=.48*swale+.32*fold+.2*streak
   const hollow=max(0,(left+right+front+back-4*y)*up/step)
   const shade=1-min(.35,.32*hollow)
   const mud=shade*(1-rock),stone=shade*rock*(1+.38*streak)
   rgb[b]=(.205+.071*tint)*mud+.110*stone
   rgb[b+1]=(.183+.054*tint)*mud+.113*stone
   rgb[b+2]=(.142+.032*tint)*mud+.103*stone

   // Both the collision query and this mesh use the SW–NE diagonal.
   if(u+1===i+w||v+1===j+d)continue
   indices[t++]=a;indices[t++]=a+w;indices[t++]=a+1
   indices[t++]=a+1;indices[t++]=a+w;indices[t++]=a+w+1
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('normal',new T.BufferAttribute(n,3))
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.name='Masfjorden · seabed '+i+'/'+j
  mesh.userData.coastTerrain=true
  mesh.matrixAutoUpdate=false
  ctx.subsea.add(mesh)
  tiles.push(mesh)
 }
 return {update({camera,air}){
  // Beyond 115 m transmit() is zero even at maximum clarity.
  for(const mesh of tiles)mesh.visible=!air&&(camera.userData?.fullRange||mesh.geometry.boundingBox.distanceToPoint(camera.position)<=115)
 }}
}
