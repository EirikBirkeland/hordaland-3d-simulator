import {Color} from '../../vendor/three/three.module.js'
import {book,zones} from './patterns.js'

let storage
try{storage=globalThis.localStorage}catch{}
export const designs=book(storage)
// Nine vec4s per region. Updating the same uniform cells keeps the two
// renderers, cached models and new LODs in sync without rebuilding geometry.
const data=new Float32Array(36*zones.length)
const uniforms={oPaint:{value:data},oTime:{value:0},oOn:{value:false}}
let running=false,held=false
export function holdMotion(value){held=value}
export function bindOctopus(u,unit){
 return {...u,...uniforms,oMillimetres:{value:unit}}
}
export function animateOctopus(elapsed){
 if(!running||held)return false
 uniforms.oTime.value+=elapsed
 return true
}
export function updateOctopus(){
 const {enabled,regions}=designs.current
 uniforms.oOn.value=enabled
 running=false
 function color(offset,hex,value){
  new Color(hex).toArray(data,offset)
  data[offset+3]=value/100
 }
 for(const [i,r] of regions.entries()){
  const n=i*36
  const strength=r.painted?r.strength:0
  color(n,r.base,strength)
  for(const [j,l] of [r.first,r.second].entries()){
   const k=n+4+j*12
   color(k,l.color,l.shape===0?0:l.opacity)
   data.set([l.shape,l.pitch,l.angle*Math.PI/180,l.cover/100,l.warp/100,l.soft/100,l.rate,l.phase],k+4)
   if(enabled&&strength&&l.shape&&l.opacity&&l.rate)running=true
  }
  data.set([r.grain/100,r.seed,r.relief/100,r.sheen/100,r.pulse/100,r.length,r.pace,r.phase],n+28)
  if(enabled&&strength&&r.pulse&&r.pace)running=true
 }
}
updateOctopus()

export const octoVertex=`
#ifdef OCTOPUS
 attribute vec3 octoRegion;
 uniform float oMillimetres;
 varying vec3 inkRegion,inkPoint;
 void placeInk(){
  inkRegion=octoRegion;
  inkPoint=position*oMillimetres;
 }
#endif
`
export const octoFragment=`
#ifdef OCTOPUS
varying vec3 inkRegion,inkPoint;
uniform vec4 oPaint[90];
uniform float oTime;
uniform bool oOn;

vec3 inkHash(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
float inkNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 vec3 a=inkHash(i),b=inkHash(i+vec3(0,1,0));
 vec3 c=inkHash(i+vec3(0,0,1)),d=inkHash(i+vec3(0,1,1));
 return mix(mix(mix(a.x,inkHash(i+vec3(1,0,0)).x,f.x),mix(b.x,inkHash(i+vec3(1,1,0)).x,f.x),f.y),
            mix(mix(c.x,inkHash(i+vec3(1,0,1)).x,f.x),mix(d.x,inkHash(i+vec3(1)).x,f.x),f.y),f.z);
}
// Slices through organic cells wrap around the animal with no UV seams.
float inkCell(vec3 p){
 vec3 cell=floor(p),within=fract(p);
 float nearest=2.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
  vec3 offset=vec3(i,j,k);
  vec3 delta=offset+.19+.62*inkHash(cell+offset)-within;
  nearest=min(nearest,dot(delta,delta));
 }
 return sqrt(nearest);
}
float patternLayer(vec4 form,vec4 motion,vec3 xyz,float seed,float path,float footprint){
 int mode=int(form.x+.5);
 if(mode==0||form.w<=0.)return 0.;
 float s=sin(form.z),c=cos(form.z);
 mat2 tilt=mat2(c,s,-s,c);
 vec3 p=xyz/form.y;
 p.xz=tilt*p.xz;
 p.y+=seed*.243;
 float shift=motion.w-oTime*motion.z;
 vec3 key=vec3(seed*.64,seed*.39,seed*.97);
 float low=inkNoise(p*.81+key);
 float high=inkNoise(p*3.3-key.yxz);
 float warp=motion.x*((low-.5)*1.31+(high-.5)*.51);
 vec3 q=p+key+vec3(warp,-.43*warp,warp*.72);
 float span=footprint/form.y;
 float aa=clamp(.56*span,.006,.29);
 float edge=.008+motion.y*.32+aa;
 float fill=form.w;
 float mask=0.;
 if(mode==1||mode==2||mode==9){
  vec3 point=q+vec3(shift,.37*shift,-.12*shift);
  float f=.67*inkNoise(point)+.25*inkNoise(point*2.2)+.08*inkNoise(point*5.8);
  if(mode==9)f=inkNoise(point*2.65);
  if(mode==1)edge+=.14;
  mask=smoothstep(.5-edge,.5+edge,f+(fill-.5)*.88);
 }else if(mode==3||mode==4){
  float distanceToCentre=inkCell(q+vec3(shift,0.,.32*shift));
  float radius=.035+fill*.63;
  float field=mode==3?radius-distanceToCentre:
    .023+.058*fill-abs(distanceToCentre-radius);
  mask=smoothstep(-edge*.64,edge*.64,field);
 }else{
  float phase=q.x+.28*q.y+shift;
  if(mode==5)phase=1.65*inkNoise(q*.94)+.3*high+shift;
  if(mode==7)phase=path/form.y*c+p.z*s+warp+shift;
  if(mode==8)phase+=.46*sin(p.z*3.6+low*2.+p.y);
  float band=abs(fract(phase+.5)-.5);
  mask=1.-smoothstep(.5*fill-edge*.6,.5*fill+edge*.6,band);
 }
 // Band-limit small markings as their pitch approaches a screen pixel.
 return mix(mask,mode==4?.19:fill,smoothstep(.17,.68,span));
}
vec3 chromatophores(vec3 natural,vec4 grain,float width,out vec3 response){
 response=vec3(1.,0.,0.);
 if(!oOn||inkRegion.z<=0.)return natural;
 int zone=clamp(int(inkRegion.x+.5),0,9);
 int start=zone*9;
 vec4 body=oPaint[start],detail=oPaint[start+7],wave=oPaint[start+8];
 float amount=body.a*inkRegion.z;
 if(amount<=0.)return natural;
 // Impulses travel from the rear mantle over the crown and out to the
 // curled tips. The arm path stays monotone even when an arm doubles back.
 float path=zone==0?inkPoint.x+169.:(zone==1?169.+inkRegion.y*82.:169.+inkRegion.y*267.);
 vec3 pigment=body.rgb;
 for(int j=0;j<2;j++){
  int k=start+1+j*3;
  vec4 layer=oPaint[k];
  if(layer.a<=0.)continue;
  float a=patternLayer(oPaint[k+1],oPaint[k+2],inkPoint,detail.y,path,width);
  pigment=mix(pigment,layer.rgb,layer.a*a);
 }
 float travel=path/wave.y+wave.w-oTime*wave.z;
 float cloud=smoothstep(.12,.92,cos(6.283185*travel+grain.a*.67));
 pigment*=1.-.94*cloud*wave.x;
 // Keep local pigmentation and papillae under even an opaque display.
 float fleck=dot(natural,vec3(.37,.51,.12));
 pigment*=mix(1.,clamp(.65+1.42*fleck+.39*(grain.r-.5),.52,1.44),detail.x);
 response=vec3(mix(1.,detail.z,amount),amount,detail.w);
 return mix(natural,pigment,amount);
}
#endif
`
