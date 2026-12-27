import * as T from '../../../../vendor/three/three.module.js'

// Designers work in [right, up, forward] metres. Reflect Z once on upload.
const paint={red:0xf4131b,scarlet:0x990d1c,white:0xf3efe4,iron:0x454950,
 alloy:0xb5bdc4,gold:0xd99736,rubber:0x16171b,black:0x22242b,navy:0x15273a,
 carbon:0x262a30,bronze:0x957557}
const finishes={
 matte:[14,0x17181b],cloth:[9,0x101015],metal:[86,0xa5a9b0,.21],
 gloss:[158,0x797879,.054],glass:[132,0xdfeaf5,.16],smoke:[165,0xdfeaf5,.24]
}

// Project the same 2/2 twill across adjacent panels in local metres. The
// palette marker stays constant on a triangle, even as the rider tucks.
function carbonWeave(shader){
 const ink=new T.Color(paint.carbon).toArray().join(',')
 const varying='varying vec3 vTwill;\n'
 shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  vec3 delta = color.rgb - vec3(${ink});
  vTwill.z = 1.0 - step(.000001, dot(delta,delta));
  vTwill.xy = vec2(position.x - .5*(position.y + position.z),
                   .866*(position.y - position.z)) * 340.0;
 `)
 shader.fragmentShader=varying+shader.fragmentShader.replace('#include <lights_phong_fragment>',`
  #include <lights_phong_fragment>
  vec2 footprint = fwidth(vTwill.xy);
  float visibleWeave = vTwill.z * (1.0 - smoothstep(.3,1.15,max(footprint.x,footprint.y)));
  if (visibleWeave > 0.0) {
   vec2 tile = floor(vTwill.xy);
   float warp = step(2.0, mod(tile.x - tile.y, 4.0));
   vec2 fibre = fract(vTwill.xy)*2.0 - 1.0;
   float edge = mix(fibre.x,fibre.y,warp);
   float tow = mix(.79,1.55,warp) * (1.0 - .48*edge*edge);
   material.diffuseColor *= mix(1.0,tow,visibleWeave);
   material.specularColor *= mix(1.0,tow,visibleWeave*.65);
  }
 `)
}

// A dark shoreline, a thin bright horizon and the sky reflected in the
// finish. The fjord's hemisphere light already tracks the weather.
function reflection(type,strength){
 const response={
  gloss:`
   float redPaint = smoothstep(.14,.29,diffuseColor.r - 2.0*max(diffuseColor.g,diffuseColor.b));
   // The longer path through the red lacquer darkens the base coat at
   // grazing angles. The colourless surface reflection remains bright.
   outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse)
     * redPaint * (.085 - .57*edge*edge);
   outgoingLight += scenery * (coat + .39*rim);
  `,
  metal:`
   vec3 metalTint = .23 + .95*diffuseColor.rgb;
   outgoingLight += scenery * (coat*metalTint + .32*rim);
  `,
  glass:'outgoingLight += scenery * (coat + .52*rim);',
  smoke:`
   outgoingLight += scenery * (coat + .68*rim);
   diffuseColor.a += .32*rim;
  `
 }
 return `
  vec3 ray = reflect(-geometryViewDir,normal) * mat3(viewMatrix);
  float edge = 1.0 - saturate(dot(geometryViewDir,normal));
  float rim = edge*edge*edge;
  float coast = ray.y - .09 - .05*ray.x - .08*ray.z*ray.z;
  vec3 skyLight = vec3(.59,.89,1.25);
  #if NUM_HEMI_LIGHTS > 0
   skyLight = hemisphereLights[0].skyColor;
  #endif
  vec3 sky = skyLight * (.56 - .34*saturate(ray.y));
  vec3 scenery = mix(vec3(.067,.07,.072),sky,smoothstep(-.03,.045,coast));
  scenery += (.48 + .38*skyLight) * (1.0 - smoothstep(.009,.093,abs(coast-.061)));
  float coat = ${strength};
  ${response[type]}
  #include <opaque_fragment>`
}

function material(type){
 const options={vertexColors:true,side:T.DoubleSide}
 if(type==='lit')return new T.MeshBasicMaterial(options)
 // The screen is a single curved sheet, visible from both the seat and outside.
 if(type==='smoke')Object.assign(options,{transparent:true,opacity:.56,depthWrite:false,forceSinglePass:true})
 const [shininess,specular,strength]=finishes[type]
 const mat=new T.MeshPhongMaterial({...options,specular,shininess})
 const woven=type==='gloss'||type==='matte'
 if(strength||woven){
  mat.customProgramCacheKey=()=>'v4-'+type
  mat.onBeforeCompile=shader=>{
   if(woven)carbonWeave(shader)
   if(type==='metal')shader.fragmentShader=shader.fragmentShader.replace('#include <lights_phong_fragment>',`
    #include <lights_phong_fragment>
    material.specularColor *= .36 + .96*diffuseColor.rgb;
   `)
   if(strength)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',reflection(type,strength))
  }
 }
 return mat
}

// One indexed batch per finish on each independently moving assembly.
function geometryBatch(){
 const positions=[],normals=[],colors=[],indices=[],paint=new T.Color()
 function vertex(x,y,z,nx,ny,nz){
  positions.push(x,y,z);normals.push(nx,ny,nz)
  colors.push(paint.r,paint.g,paint.b)
 }
 function add(geom,color){
  if(!geom.attributes.normal)geom.computeVertexNormals()
  const {position:p,normal:n}=geom.attributes,base=positions.length/3
  const tint=color===undefined&&geom.attributes.color
  if(!tint)paint.set(color)
  for(let i=0;i<p.count;i++){
   if(tint)paint.fromBufferAttribute(tint,i)
   vertex(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i))
  }
  const idx=geom.index
  if(idx)for(const i of idx.array)indices.push(i+base)
  else for(let i=0;i<p.count;i++)indices.push(i+base)
  geom.dispose()
 }
 function shape(g,p,c,angle=0){
  if(angle)g.rotateX(angle)
  add(g.translate(p[0],p[1],-p[2]),c)
 }
 function oval(p,w,h,l,c,angle){shape(new T.SphereGeometry(1,14,10).scale(w,h,l),p,c,angle)}
 function box(p,w,h,l,c,angle){shape(new T.BoxGeometry(w,h,l),p,c,angle)}
 function rod(a,b,r,c,end=r,sides=10){
  const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],a[2]-b[2])
  const g=new T.CylinderGeometry(end,r,axis.length(),sides)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()))
  add(g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,-(a[2]+b[2])/2),c)
 }
 function ring(p,r,t,c,width=t){
  shape(new T.TorusGeometry(r,t,8,48).scale(1,1,width/t).rotateY(Math.PI/2),p,c)
 }
 function face(points,color){
  const base=positions.length/3
  const [a,b,c]=points
  const n=new T.Vector3(b[0]-a[0],b[1]-a[1],a[2]-b[2])
   .cross(new T.Vector3(c[0]-a[0],c[1]-a[1],a[2]-c[2])).normalize()
  paint.set(color)
  for(const [x,y,f] of points)vertex(x,y,-f,n.x,n.y,n.z)
  indices.push(base,base+1,base+2)
  if(points.length===4)indices.push(base,base+2,base+3)
 }
 function surface(rows,c,wrap=false){
  const width=rows[0].length,points=[],idx=[]
  for(const row of rows)for(const [x,y,f] of row)points.push(x,y,-f)
  for(let j=1;j<rows.length;j++)for(let i=0;i<(wrap?width:width-1);i++){
   const a=(j-1)*width+i,b=(j-1)*width+(i+1)%width
   idx.push(a,a+width,b,b,a+width,b+width)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setIndex(idx)
  add(g,c)
 }
 function finish(){
  if(!indices.length)return
  const geom=new T.BufferGeometry()
  for(const [key,array] of Object.entries({position:positions,normal:normals,color:colors}))
   geom.setAttribute(key,new T.Float32BufferAttribute(array,3))
  geom.setIndex(indices)
  return geom
 }
 return {box,oval,rod,ring,add,shape,finish,surface,
  tri:(a,b,c,col)=>face([a,b,c],col),quad:(a,b,c,d,col)=>face([a,b,c,d],col)}
}

export function builder(){
 const materials=new Map()
 return (parent,name,build)=>{
  const groups=new Map()
  function batch(type){
   if(!groups.has(type))groups.set(type,geometryBatch())
   return groups.get(type)
  }
  function lamp(geom,color){
   const light=new T.Mesh(geom,new T.MeshBasicMaterial({color}))
   parent.add(light)
   return light
  }
  const result=build({T,parent,paint,batch,lamp})
  for(const [type,group] of groups){
   const g=group.finish()
   if(!g)continue
   if(!materials.has(type))materials.set(type,material(type))
   const mesh=new T.Mesh(g,materials.get(type))
   mesh.name=name+' · '+type
   mesh.castShadow=mesh.receiveShadow=type!=='lit'&&type!=='smoke'
   parent.add(mesh)
  }
  return result
 }
}
