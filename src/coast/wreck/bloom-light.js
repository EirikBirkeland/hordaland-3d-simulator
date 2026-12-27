import * as T from '../../../vendor/three/three.module.js'
import {shared} from '../../fjord/optics.js'

// A local irradiance volume in the ship's frame. Bake the coloured spill and
// root contact shadows once. The moving fish, wreck and bed read the same field.
export function glowField(uniforms,inverse){
 const step=4, nx=52*step,ny=20*step,nz=32*step
 const voxels=new Uint8Array(nx*ny*nz*4)
 const uv=new T.Matrix4().makeScale(1/52,1/20,1/32)
 uv.multiply(new T.Matrix4().makeTranslation(8,9,16)).multiply(inverse)
 const volume=new T.Data3DTexture(voxels,nx,ny,nz)
 volume.minFilter=volume.magFilter=T.LinearFilter
 volume.needsUpdate=true
 uniforms.wreckUV.value.copy(uv)
 uniforms.wreckGlow.value=volume
 function paint(p,r,[red,green,blue,occlusion]){
  const x=(p.x+8)*step-.5,y=(p.y+9)*step-.5,z=(p.z+16)*step-.5
  const s=r*step,k=1/(s*s)
  for(let w=Math.max(1,Math.ceil(z-s));w<=Math.min(nz-2,z+s);w++){
   const zz=(w-z)**2
   for(let v=Math.max(1,Math.ceil(y-s));v<=Math.min(ny-2,y+s);v++){
    const yz=zz+(v-y)**2
    for(let u=Math.max(1,Math.ceil(x-s));u<=Math.min(nx-2,x+s);u++){
     let t=1-((u-x)**2+yz)*k
     if(t<=0)continue
     const i=((w*ny+v)*nx+u)*4
     t*=t*t
     voxels[i]=Math.min(255,voxels[i]+red*t+.5)
     voxels[i+1]=Math.min(255,voxels[i+1]+green*t+.5)
     voxels[i+2]=Math.min(255,voxels[i+2]+blue*t+.5)
     voxels[i+3]=Math.min(255,voxels[i+3]+occlusion*t+.5)
    }
   }
  }
 }
 function dispose(){
  if(uniforms.wreckGlow.value===volume)uniforms.wreckGlow.value=null
  volume.dispose()
 }
 return {paint,dispose}
}

export function tissue(uniforms){
 return new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,vertexColors:true,
  vertexShader:`
   uniform float clock;
   attribute float glow;
   attribute float flex;
   varying vec3 P,N,C,local;
   varying float gleam,tip;
   void main(){
    vec3 a=position;
    float phase=dot(instanceMatrix[3].xyz,vec3(.83,.31,-.57));
    float wave=sin(clock*.72+phase-1.65*a.y)+.37*sin(clock*1.21+.52*phase-a.y);
    a.xz+=vec2(1.,.38)*flex*wave*a.y*a.y;
    P=(modelMatrix*instanceMatrix*vec4(a,1.)).xyz;
    mat3 m=mat3(instanceMatrix);
    vec3 n=normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
    N=normalize(mat3(modelMatrix)*m*n);
    C=color*instanceColor;
    local=position+instanceMatrix[3].xyz*.34;
    gleam=glow*(.97+.18*sin(.88*clock+phase-a.y*2.9));
    tip=a.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:shared+`
   uniform highp sampler3D wreckGlow;
   uniform mat4 wreckUV;
   varying vec3 P,N,C,local;
   varying float gleam,tip;
   void main(){
    vec3 ray=P-cameraPosition,n=normalize(N)*(gl_FrontFacing?1.:-1.);
    float dist=length(ray);
    vec3 d=ray/max(.0001,dist);
    float facing=clamp(dot(n,-d),0.,1.);
    float torch=lampAt(dot(d,gaze),dist);
    vec4 light=texture(wreckGlow,(wreckUV*vec4(P,1.)).xyz);
    float key=max(0.,dot(n,vec3(-.52,.76,.39)));
    float rim=pow(1.-facing,2.);
    vec2 mark=local.xy+local.z*vec2(.7,-.46);
    vec3 grain=texture2D(field,mark*vec2(.95,.41)).rgb;
    vec3 pores=texture2D(field,(local.yz+local.x*vec2(-.38,.72))*3.5+.18*grain.r).rgb;
    float dots=smoothstep(.67,.88,grain.b+.28*(pores.r-.5));
    float ao=(.30+.72*smoothstep(.02,.84,tip))*(1.-.68*light.a);
    ao*=clamp(.85+1.13*(grain.r-.5)+.85*(pores.r-.5)+.58*(pores.b-.5)-.26*pores.g,.32,1.36);
    vec3 lit=vec3(.095,.148,.235)+vec3(.58,.75,.98)*key;
    lit+=light.rgb*.48+vec3(1.68,1.46,1.29)*torch*(.19+.81*facing);
    vec3 skin=mix(C*C*.41+C*.66,sqrt(C)*vec3(1.18,.97,.74),dots*.66);
    vec3 c=skin*lit*ao+sqrt(C)*vec3(.088,.134,.21)*rim*(.24+tip*.62);
    c+=C*gleam*(1.19+.69*smoothstep(.33,.93,gleam))+vec3(.19,.21,.25)*torch*pow(facing,21.)*ao;
    vec3 dye=vec3(.062,.045,.027)*(1.-.68*smoothstep(.95,1.,clarity));
    c*=exp(-max(0.,dist-2.)*dye);
    c=mix(water(d),c,transmit(dist));
    if(fullPass<.5)c+=vec3(.32,.64,.61)*shafts(d,dist);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
}

// Small slowly rising specks, concentrated around the luminous plumes.
// Instanced camera-facing quads avoid hardware point-size limits near the lens.
export function spores(uniforms,seeds){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 g.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
 g.instanceCount=seeds.length/4
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float clock;
   attribute vec4 origin;
   varying vec2 st;
   varying vec3 colour;
   void main(){
    float phase=dot(origin.xyz,vec3(7.8,3.2,5.1));
    float life=fract(phase+clock*(.055+.019*sin(phase)));
    bool halo=origin.w<0.;
    vec3 p=origin.xyz;
    if(!halo)p+=vec3(.24*sin(phase+clock*.41),life*1.52,.16*cos(phase*2.+.32*clock));
    vec4 v=modelViewMatrix*vec4(p,1.);
    float dist=length(v.xyz);
    float strength=smoothstep(.55,1.95,dist)*exp(-.117*dist);
    vec3 core=mix(vec3(.13,.95,1.),vec3(1.,.61,.2),smoothstep(.53,.77,sin(phase)));
    colour=halo?vec3(.02,.62,.92)*.12:core*(.63+.37*sin(3.*phase+clock*1.32))*sin(3.14159*life);
    colour*=strength;
    st=position.xy*2.;
    v.xy+=position.xy*abs(origin.w);
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   varying vec2 st;
   varying vec3 colour;
   void main(){
    float r=dot(st,st);
    gl_FragColor=vec4(colour*(exp(-5.*r)+1.8*exp(-65.*r)),1.);
    #include <colorspace_fragment>
   }`
 })
 const veil=new T.Mesh(g,mat)
 veil.name='Drifting bloom'
 veil.raycast=()=>{}
 veil.frustumCulled=false
 return veil
}
