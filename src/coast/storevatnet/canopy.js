import * as T from '../../../vendor/three/three.module.js'
import {mesh} from '../green/mesh.js'
import {sprays} from '../green/sprays.js'

const {sin,cos,PI,floor,min,max}=Math
const {rng,mix,tint}=mesh()
const tau=2*PI
const step=(p,a,d,h,s=0)=>new T.Vector3(p.x+d*cos(a)-s*sin(a),p.y+h,p.z+d*sin(a)+s*cos(a))

// The fourth square is for individual shoots at arm's length. Their stems
// start at the middle of the lower edge, so they can grow out of real forks.
function shoot(pixels,pine,r){
 function stroke(x,y,X,Y,w,value,leaf){
  const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy)||1
  const nx=dy/len,nz=-dx/len
  for(let j=max(2,floor(min(y,Y)-w));j<=min(509,max(y,Y)+w);j++){
   for(let i=max(2,floor(min(x,X)-w));i<=min(509,max(x,X)+w);i++){
    const t=((i-x)*dx+(j-y)*dy)/(len*len)
    if(t<0||t>1)continue
    const v=((i-x)*nx+(j-y)*nz)/w
    const span=leaf?(pine?1-t*t:sin(PI*t)**.73*(1.4-.85*t)*(.96+.04*sin(t*56))):1-.5*t
    if(Math.abs(v)>span)continue
    const k=4*((j+512)*1024+i+512)
    pixels[k]=min(254,value*(.84+.31*t+.17*v+(leaf&&Math.abs(v)<.068?.19:0)))
    pixels[k+1]=128+nx*72*v
    pixels[k+2]=128+nz*72*v
    pixels[k+3]=255
   }
  }
 }
 function sprig(x,y,X,Y){
  stroke(x,y,X,Y,3,61,false)
  const count=pine?43:10
  for(let i=0;i<count;i++){
   const side=i%2?1:-1,f=(i+.5*r())/count
   const a=Math.atan2(Y-y,X-x)+side*(.63+.68*r()-.36*f)
   const u=x+(X-x)*f,v=y+(Y-y)*f,len=(pine?46:40)*(.65+.52*r())
   const light=75+72*r()+25*f
   if(pine)stroke(u,v,u+len*cos(a),v+len*sin(a),1.84,light,true)
   else{
    const m=u+9*cos(a),n=v+9*sin(a)
    stroke(u,v,m,n,1.35,68,false)
    stroke(m,n,m+len*cos(a),n+len*sin(a),len*(.17+.21*r()),light,true)
   }
  }
 }
 let x=256,y=1
 for(let i=0;i<7;i++){
  const u=x+27*(r()-.49),v=y+62
  stroke(x,y,u,v,4.4-.49*i,52,false)
  for(const side of [-1,1]){
   const span=(.66+.34*r())*min(166-i*9,54*(7-i))
   const h=min(453-v,42+90*r())
   sprig(u,v,u+side*span,v+h)
   if(i<5)sprig(u,v,u+side*span*.56,v+h*1.06+16)
  }
  x=u;y=v
 }
}

// Horizontal lenticels interrupt the birch's paper skin. The pale lip
// curls above the exposed inner bark. Older scars are wider and forked.
function lenticels(pixels,r){
 for(let i=0;i<138;i++){
  const x=floor(r()*512),y=floor(r()*512),a=r()-.5
  const length=floor(3+32*r()**2),width=.63+length*.085*r()
  for(let j=-length;j<=length;j++){
   const t=j/length
   const mid=y+Math.round(a*4*t+(i%6===0?8:1)*t*t+.8*r())
   const w=Math.round(width*(1-t*t)*(.67+.73*r()))
   for(let h=-w;h<=w+1;h++){
    if(!w&&r()<.48)continue
    const k=4*(((mid+h)&511)*1024+((x+j)&511))
    const lip=h>w
    pixels[k]=lip?187+67*r():34+43*r()
    pixels[k+2]=lip?230:35
   }
  }
 }
}

// In the bark square, red carries reflectance, green carries lichen and
// blue carries relief. The noise wraps on both axes around a tapered limb.
function atlas(pine){
 const pixels=new Uint8Array(1024*1024*4),r=rng(pine?15421:7573)
 const grain=Float32Array.from({length:65536},r)
 function noise(x,y,w,h){
  const u=x*w/512,v=y*h/512,i=floor(u),j=floor(v),a=u-i,b=v-j
  const p=i&(w-1),q=(i+1)&(w-1),s=(j&(h-1))*256,t=((j+1)&(h-1))*256
  return (1-b)*((1-a)*grain[s+p]+a*grain[s+q])+b*((1-a)*grain[t+p]+a*grain[t+q])
 }
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
  const k=4*(j*1024+i),grainy=r()-.5
  const x=i+24*noise(i,j,8,8)+4*noise(i,j,32,32)+2*grainy
  const y=j+18*noise(i,j,4,8)+4*noise(i,j,16,32)+2*grainy
  const plates=noise(x,y,32,8),fine=noise(x,y,128,16)
  const fleck=noise(x,y,8,128),scar=noise(x,y,8,16)
  const lichen=noise(x,y,8,8)+.4*noise(x,y,64,32)+.22*grainy
  const relief=pine?.58*plates+.35*fine+.15*scar:
   .44*fleck+.12*fine+.39*scar
  const split=pine?plates+.43*fine<.44:fleck+.26*scar<.29||scar<.17
  pixels[k]=max(12,min(252,(split?(pine?62:32):pine?54:91)+relief*(split?48:128)+51*grainy))
  pixels[k+1]=max(0,min(245,(lichen-1.02)*918))
  pixels[k+2]=max(1,min(254,relief*196+(split?0:32)+24*grainy))
  pixels[k+3]=255
 }
 if(!pine)lenticels(pixels,r)
 sprays(pixels,1,pine,r)
 sprays(pixels,2,pine,r)
 shoot(pixels,pine,r)
 const map=new T.DataTexture(pixels,1024,1024)
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.generateMipmaps=true
 map.anisotropy=2
 map.needsUpdate=true
 return map
}

function surface(pine,time,wind){
 const material=new T.MeshLambertMaterial({map:atlas(pine),vertexColors:true,side:T.DoubleSide,alphaTest:.29})
 material.customProgramCacheKey=()=>'Storevatnet canopy'
 material.onBeforeCompile=s=>{
  s.uniforms.breeze=time
  s.uniforms.strength=wind
  s.vertexShader='uniform float breeze, strength; attribute vec3 growth; varying vec3 grain;\n'+s.vertexShader
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    grain=growth;
    vec2 base=instanceMatrix[3].xz;
    float phase=dot(base,vec2(.176,-.069));
    float tint=fract(dot(base,vec2(.617,.729)));
    vColor.rgb*=mix(vec3(.81,.89,.98),vec3(1.16,1.09,.86),tint);
    float h=max(position.y,0.);
    float sway=sin(breeze*1.07-phase)+.43*sin(breeze*1.87-phase*.85+h*.43);
    float rustle=sin(breeze*3.25+position.z*3.+position.x-phase);
    vec2 drift=vec2(.9,-.38)*strength*(sway*h*h*.0014+rustle*growth.z*.037);
    transformed.xz+=vec2(dot(instanceMatrix[0].xz,drift),dot(instanceMatrix[2].xz,drift));
    transformed.y+=growth.z*.024*strength*rustle;
   `)
  s.fragmentShader='varying vec3 grain;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    bool leaf=vMapUv.x>.499 || vMapUv.y>.499;
    vec2 uvBark=.004+.492*fract(grain.xy);
    vec4 sampleTree=texture2D(map,leaf?vMapUv:uvBark,leaf?-.42:0.);
    if(leaf){
      vec2 edge=abs(fract(vMapUv*2.)*2.-1.);
      diffuseColor.a*=sampleTree.a*(1.-smoothstep(.87,1.,max(edge.x,edge.y)));
      sampleTree.rgb/=max(.01,sampleTree.a);
      diffuseColor.rgb*=2.23*sampleTree.r*mix(vec3(.78,.94,1.08),vec3(1.2,1.1,.79),sampleTree.r);
    }else{
      vec3 wood=sampleTree.rgb;
      diffuseColor.rgb*=1.72*wood.r;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.225,.253,.147)*wood.b,wood.g*.78);
    }
   `)
   .replace('#include <normal_fragment_maps>',`
    if(leaf){
      vec2 curl=sampleTree.gb-.5;
      normal=normalize(vNormal+.22*viewMatrix[1].xyz+vec3(0.,0.,.11)
                      +curl.x*viewMatrix[0].xyz+curl.y*viewMatrix[1].xyz);
      totalEmissiveRadiance+=.043*diffuseColor.rgb;
      #if NUM_DIR_LIGHTS > 0
        float back=max(0.,-dot(normal,directionalLights[0].direction));
        totalEmissiveRadiance+=.044*back*directionalLights[0].color*diffuseColor.rgb;
      #endif
    }else{
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 a=cross(dy,normal),b=cross(normal,dx);
      float det=dot(dx,a);
      vec3 grad=dFdx(sampleTree.b)*a+dFdy(sampleTree.b)*b;
      normal=normalize(normal-sign(det)*.003*grad/max(abs(det),.0000001));
    }
   `)
 }
 return material
}

// Each prototype grows at three resolutions. Structure and detail
// use different random streams so the skyline stays fixed at a changeover.
function tree(pine,form,lod){
 const seed=7323+form*411+(pine?52:0)
 const r=rng(seed),detail=rng(seed+9901),outline=rng(seed+169)
 const near=lod===0,far=lod===2
 const pos=[],norm=[],uv=[],color=[],growth=[],faces=[]
 const col=new T.Color()
 function vertex(p,n,c,u,v,barkU,barkV,flex){
  pos.push(p.x,p.y,p.z)
  norm.push(n.x,n.y,n.z)
  uv.push(u,v)
  growth.push(barkU,barkV,flex)
  col.setHex(c)
  color.push(col.r,col.g,col.b)
 }
 // Continuous rings at joints keep the silhouette closed when a bough
 // changes direction. A single bark seam runs up the back of each limb.
 function limb(points,radii,colors,n,flute=false){
  let u=new T.Vector3(1,0,0),v=detail()
  for(let i=0;i<points.length;i++){
   const p=points[i],before=points[max(i-1,0)],after=points[min(i+1,points.length-1)]
   const axis=after.clone().sub(before).normalize()
   if(Math.abs(axis.dot(u))>.98)u.set(0,0,1)
   const w=new T.Vector3().crossVectors(axis,u).normalize()
   u.crossVectors(w,axis).normalize()
   v+=p.distanceTo(before)*.58
   for(let j=0;j<=n;j++){
    const a=tau*j/n
    const d=u.clone().multiplyScalar(cos(a)).addScaledVector(w,sin(a))
    const ridge=flute?.065*sin(5*a+form+.34*p.y)+.034*sin(3*a+p.y):0
    const q=p.clone().addScaledVector(d,radii[i]*(1+ridge))
    const k=pos.length/3
    vertex(q,d,tint(colors[i],1+ridge),.23,.23,j/n,v,0)
    if(i&&j)faces.push(k-n-2,k-n-1,k-1,k-1,k-n-1,k)
   }
  }
 }
 // Small lateral stems are already thinner than a pixel from the far
 // shore. Keep their profile as a single taper against open sky.
 function taper(start,tip,width){
  const k=pos.length/3,d=tip.clone().sub(start).normalize()
  const n=new T.Vector3(-d.z,0,d.x).normalize()
  const side=d.cross(n).multiplyScalar(width)
  vertex(start.clone().add(side),n,twig,.23,.23,.12,.42,0)
  vertex(start.clone().sub(side),n,twig,.23,.23,.56,.42,0)
  vertex(tip,n,twig,.23,.23,.34,.81,0)
  faces.push(k,k+1,k+2)
 }
 // Light follows the volume of the fork, including on reversed faces.
 // A fine spray uses the third mask, the coarse crowns use the first two.
 function spray(p,a,span,height,reach,tile,c,tilt=0){
  const side=new T.Vector3(-sin(a)*span,tilt,cos(a)*span)
  const along=new T.Vector3(cos(a)*reach,height,sin(a)*reach)
  const offset=tile===3?0:.316,k=pos.length/3
  for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
   const q=p.clone().addScaledVector(side,2*i-1).addScaledVector(along,j-offset)
   const n=side.clone().multiplyScalar(2*i-1).addScaledVector(along,j-.48).normalize()
   n.x+=cos(a)*.46
   n.z+=sin(a)*.46
   n.y+=.66
   n.normalize()
   const shade=tile===3?(j?1.17:.91):(j?1.13:.76)
   vertex(q,n,tint(c,shade),.5*(tile%2+.003+.994*i),.5*((tile>>1)+.003+.994*j),0,0,j*(tile===3?1:.57))
  }
  faces.push(k,k+1,k+2,k,k+2,k+3)
 }
 const base=pine?0x514035:0x524e42,twig=pine?0x57412f:0x594635
 const trunk=pine?0x80553b:0xc9c8b9,upper=pine?0xaf7049:0x999381
 const leaves=pine?mix(0x30493c,0x566439,r()):mix(0x526632,0x7b873f,r())
 const phase=r()*tau,lean=[.65,1.52,.98][form],sweep=(r()-.5)*.71
 const height=pine?9.25:7.68
 function axis(t){
  return new T.Vector3(lean*t*t+.16*sin(8*t)*min(1,t*3),height*t,sweep*sin(t*6)+.18*t)
 }
 const root=pine?.21:.145
 const stem=far?[-.08,.22,.52,1]:[-.08,.018,.065,.17,.28,.39,.52,.63,.73,.83,.925,1]
 limb(stem.map(axis),stem.map(t=>root*(1-.91*t+(t<.08?.54-6*t:0))),
  stem.map(t=>t<.05?base:t<.26?mix(base,trunk,min(1,t*4.7)):mix(trunk,upper,min(1,(t-.26)*1.66))),
  near?13:far?3:6,near)
 if(near){
  for(let i=0;i<6;i++){
   const a=phase+i*tau/6+.34*detail(),length=root*(2.7+1.7*detail())
   const p=step(axis(.01),a,root*1.35,.018)
   limb([axis(.052),p,step(p,a+.29,length*.44,-.12),step(p,a,length,-.59)],
    [root*.66,root*.67,root*.37,.024],[base,base,0x423b30,0x393328],5)
  }
  // Old whorls leave cracked collars and occasional forked dead ends.
  for(let i=0;i<(pine?9:4);i++){
   const t=.087+i*.034,a=phase+i*2.38,p=axis(t),radius=root*(1-.84*t)
   const foot=step(p,a,radius,.046),tip=step(foot,a,.036+.87*detail()**3,.15*detail()-.085)
   limb([p,foot,tip],[.075,.055,.017],[base,twig,0x86705a],5)
   const end=pos.length/3-6
   for(let j=1;j<4;j++)faces.push(end,end+j,end+j+1)
   if(foot.distanceTo(tip)>.35){
    limb([tip,step(tip,a-.85,.24,.14)],[.017,.002],[twig,twig],3)
    limb([tip,step(tip,a+.33,.38,-.09)],[.017,.003],[twig,0x897258],3)
   }
  }
 }
 function crown(head,a,w,h,c){
  const mask=outline()<.5?1:2
  spray(head,a,w,h*1.54,w*.66,mask,c,w*.28*(outline()-.5))
  spray(head,a+1.52,1.04*w,h*1.68,-w*.73,3-mask,c,.22*w)
  if(far)return
  spray(head,a-.51,w*.96,h*.53,w*1.63,3-mask,c,-.19*w)
  if(!near)return
  for(let i=0;i<6;i++){
   const b=a+2.4*i+.46*detail(),size=.51+.36*detail()
   const elbow=step(head,b,w*(.29+.22*detail()),h*(detail()-.39))
   const tip=step(elbow,b+.32*(detail()-.5),.26*w,pine?.12:.08*detail())
   if(i%2===0)limb([head,elbow,tip],[.02,.012,.005],[twig,twig,twig],3)
   else{
    taper(head,elbow,.022)
    taper(elbow,tip,.013)
   }
   const drop=!pine&&i%3!==1
   spray(tip,b,.41*size,drop?-size:pine?size*.52:size*.9,size*(drop?.23:.74),3,
    tint(c,.88+.24*detail()),(detail()-.5)*.31)
   spray(elbow,b+1.34,.44*size,size*(pine?.58:.87),size*.48,3,c,-.11)
  }
 }
 // Birch coppices split low. Old pines carry a second, broken leader
 // higher up the bole, with the heavy lateral limbs curling skyward.
 const split=pine?.43:form===1?.035:.19
 const angle=phase-.76
 function fork(t){
  if(!t)return splitPoint.clone()
  const p=axis(split+(1-split)*t*.82)
  return step(p,angle,(pine?1.39:1.65)*(1-(1-t)**2),0,.17*sin(t*6))
 }
 const second=far?[0,.56,1]:[0,.24,.56,.81,1]
 function along(knots,path,t){
  const i=knots.findIndex(x=>x>=t)
  const lo=knots[i-1],hi=knots[i]
  return path(lo).lerp(path(hi),(t-lo)/(hi-lo))
 }
 const splitPoint=along(stem,axis,split)
 if(!far){
  limb([splitPoint,fork(.24),fork(.56),fork(.81),fork(1)],
   [.096,.083,.065,.039,.013],[trunk,trunk,upper,upper,twig],near?7:3)
 }else limb([splitPoint,fork(.56),fork(1)],[.098,.054,.011],[trunk,upper,twig],3)
 const count=pine?15:14
 for(let i=0;i<count;i++){
  const t=i/(count-1),a=phase+i*2.4+.78*(r()-.5)
  const side=i%4===1
  const f=side?.23+.67*t:(pine?.365:.225)+(pine?.544:.60)*t
  const p=side?fork(f):axis(f)
  const joint=side?along(second,fork,f):along(stem,axis,f)
  const wind=.24*cos(a)*lean
  const reach=(side?1.03:1.95)*(1+wind)*(.76+.48*r())*(1-.62*t*t)
  const rise=(pine?.39:1.56)+.64*r()+t*(pine?.36:-.21)
  const knee=step(p,a+.35*(r()-.5),reach*.48,rise*(pine?.08:.54)-.16)
  const tip=step(p,a,reach,rise,.38*(r()-.5))
  tip.x+=lean*.22
  const crook=step(knee.clone().lerp(tip,.63),a,.12,-.23,.2*(r()-.5))
  const width=(pine?1.43:1.23)*(.87+.31*r())*(1-.23*t*t)
  const h=(pine?.86:1.27)*(.77+.42*r())
  const c=tint(leaves,.79+.27*t+.17*r())
  const b=step(knee,a+(i%2?1:-1)*1.08,width*.67,rise*.47)
  if(near){
   limb([joint,knee,crook,tip],[.069-.027*t,.043,.028,.011],[upper,upper,twig,twig],5)
   limb([knee,knee.clone().lerp(b,.45).add(new T.Vector3(0,-.105,0)),b],
    [.035,.02,.006],[upper,twig,twig],3)
  }else if(!far){
   limb([joint,knee,tip],[.07-.031*t,.04,.009],[upper,twig,twig],3)
   taper(knee,b,.045)
  }else taper(joint,tip,.081)
  crown(tip,a,width,h,c)
  if(!far){
   spray(b,a+.82,width*.62,h,.77,1,tint(c,.93),-.24)
   spray(b,a-.34,width*.57,h*1.18,.57,2,c,.13)
  }
 }
 crown(axis(1),phase,1.12,1.03,tint(leaves,1.12))
 crown(fork(1),angle,1.02,.95,tint(leaves,1.04))
 const geometry=new T.BufferGeometry()
 for(const [name,array,size] of [['position',pos,3],['normal',norm,3],['color',color,3],['uv',uv,2],['growth',growth,3]])
  geometry.setAttribute(name,new T.Float32BufferAttribute(array,size))
 geometry.setIndex(faces)
 geometry.computeBoundingSphere()
 return geometry
}

function grove(lake){
 const r=rng(325631),groups=Array.from({length:6},()=>[])
 const {island,level,height,onIsland,holes}=lake
 const loop=holes[2],xs=loop.map(p=>p[0]),zs=loop.map(p=>p[1])
 const west=min(...xs),north=min(...zs),width=max(...xs)-west,depth=max(...zs)-north
 const planted=[]
 function plant(x,z,pine,size,form,heading){
  if(!onIsland(x,z))return
  const dx=x-island.x,dz=z-island.z
  // Keep the landing open to the south and a swathe of afternoon light
  // through the middle clearing, between two trees flanking the vista.
  if((x-16417)**2+(z+3524)**2<5.1**2||dx*dx+dz*dz<5.5**2)return
  if(dz>0&&dz<15&&Math.abs(dx+dz)<3.45)return
  if(z>-3524&&Math.abs(x-16417)<4.3)return
  const y=height(x,z)
  if(y<level+.32+.28*size)return
  for(const other of planted){
   if((other.x-x)**2+(other.z-z)**2<(1.74*(other.size+size))**2)return
  }
  const slope=Math.hypot(height(x+.51,z)-height(x-.51,z),height(x,z+.51)-height(x,z-.51))
  if(slope>.77)return
  const span=size*(.88+.26*r()),rise=size*(.91+.29*r())
  const matrix=new T.Matrix4().makeRotationY(heading)
  matrix.scale(new T.Vector3(span,rise,span))
  matrix.setPosition(dx,y-level,dz)
  const t={x,y,z,size,matrix,range:(.86+.3*r())*(.66+.34*size)}
  groups[(pine?3:0)+form].push(t)
  planted.push(t)
  lake.trees.push({x,y,z,r:span*(pine?.21:.145)})
 }

 // Large individuals on the headlands, coppices at the glade margins.
 for(const [x,z,pine,size,form,a] of [
  [16411,-3526,1,1.17,1,.8],[16423,-3522,0,.96,1,-.4],[16421,-3530,1,1.36,0,.4],
  [16427,-3587,0,1.13,1,.38],[16434,-3581,1,1.28,2,-.22],[16439,-3593,0,.88,0,1.23],
  [16415,-3590,1,1.32,1,.3],[16443,-3677,1,1.12,1,.34],[16464,-3615,0,1.04,1,-.36],
  [16407,-3550,1,1.47,0,.66],[16449,-3551,1,1.42,2,.39],[16432,-3634,1,1.38,0,.04]
 ])plant(x,z,pine,size,form,a)

 // Broken groups across the ridge. Birch fills the moister margins and
 // recruits in the shelter of mature stems. The west wind pulls to +X.
 for(let i=0;i<1550;i++){
  const x=west+r()*width,z=north+r()*depth
  const dx=x-island.x,dz=z-island.z
  const cover=sin(dx*.24+dz*.14)+cos(dz*.196-dx*.086)+.68*sin(dx*.62+dz*.31)
  if(cover<-.8&&r()<.85)continue
  if(!onIsland(x,z))continue
  const shelter=T.MathUtils.smoothstep(height(x,z)-level,.48,4.8)
  const patch=.16*sin(dz*.094+dx*.075)+.17*cos(dx*.217-dz*.13)
  const pine=r()<.24+.34*shelter+patch
  const size=(.71+.55*r())*(.79+.24*shelter)*(pine?1.08:.96)
  plant(x,z,pine,size,floor(3*r()),.41+(r()-.5)*(pine?1.82:3.94))
 }
 const mature=planted.length
 for(let i=0;i<mature;i++){
  if(r()>.38)continue
  const base=planted[i],a=tau*r(),n=1+floor(3*r())
  for(let j=0;j<n;j++){
   const h=a+.71*j,d=2.62+2*r()
   plant(base.x+d*cos(h),base.z+d*sin(h),r()<.23,.32+r()*.32,floor(3*r()),.49+3*(r()-.5))
  }
 }
 return groups
}

export function canopy(lake){
 const {root,island,level}=lake
 const groups=grove(lake)
 const time={value:0},wind={value:.6}
 const materials=[surface(false,time,wind),surface(true,time,wind)]
 const stand=new T.Group()
 stand.position.set(island.x,level,island.z)
 stand.name='Storevatnet · Birch and Scots pine'
 root.add(stand)
 const batches=groups.map((trees,i)=>{
  const pine=i>=3,form=i%3
  const levels=[0,1,2].map(lod=>{
   const geometry=tree(pine,form,lod)
   const node=new T.InstancedMesh(geometry,materials[+pine],trees.length)
   node.name='Storevatnet · '+(pine?'Pine ':'Birch ')+form+'/'+lod
   node.castShadow=lod<2
   node.receiveShadow=lod<2
   node.instanceMatrix.setUsage(T.DynamicDrawUsage)
   node.visible=false
   node.count=0
   stand.add(node)
   return node
  })
  return {trees,levels}
 })
 const previous=new T.Vector3(Infinity,0,0)
 let quality,distant=false
 return {update({camera,clock,near,weather,fullRange,treeReach=Infinity}){
  const p=camera.position
  const d=(p.x-island.x)**2+(p.z-island.z)**2+(p.y-level)**2
  stand.visible=d<min(fullRange?camera.far+120:4250,treeReach+120)**2
  if(!stand.visible)return
  time.value=clock??0
  wind.value=.38+.87*(weather?.roughness??.23)
  if(distant&&d>300**2)return
  if(quality===near&&previous.distanceToSquared(p)<.92)return
  previous.copy(p)
  quality=near
  distant=d>300**2
  const q=near==='low'?.64:near==='medium'?.81:1
  for(const {trees,levels} of batches){
   let changed=false
   for(const t of trees){
    const dist=(p.x-t.x)**2+(p.y-t.y-3.5*t.size)**2+(p.z-t.z)**2
    const lod=dist<(23*q*t.range)**2?0:dist<(98*q*t.range)**2?1:2
    if(lod!==t.lod){t.lod=lod;changed=true}
   }
   if(!changed)continue
   for(const node of levels)node.count=0
   for(const t of trees){
    const node=levels[t.lod]
    node.setMatrixAt(node.count++,t.matrix)
   }
   for(const node of levels){
    node.visible=node.count>0
    if(node.visible){
     node.instanceMatrix.needsUpdate=true
     node.computeBoundingSphere()
     node.boundingSphere.radius+=1
    }
   }
  }
 }}
}
