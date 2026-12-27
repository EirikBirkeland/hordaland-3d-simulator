import * as T from '../../../../vendor/three/three.module.js'

const {sin,cos,abs,max,min,sqrt}=Math
const ramp=T.MathUtils.smoothstep
const mica=new T.Color(0x37383a),quartz=new T.Color(0xcebfaa),oxide=new T.Color(0x935f49)

// Closely spaced columns follow two folded beds and the central joint.
// Extra sections at the lee end let the two blocks break off separately.
const across=[-1,-.982,-.93,-.855,-.76,-.655,-.593,-.557,-.538,-.508,-.483,
 -.38,-.26,-.15,-.08,-.043,-.018,.018,.045,.096,.21,.31,.38,.42,.441,
 .466,.49,.58,.68,.78,.87,.94,.984,1]
const along=[-1,-.95,-.87,-.78,-.68,-.58,-.48,-.38,-.28,-.18,-.08,.02,.12,
 .22,.32,.42,.51,.58,.625,.66,.685,.71,.755,.79,.82,.85,.89,.95,1]

export function dome({site,frame,rand,add,ao}){
 const pos=[],rgb=[],index=[],stride=across.length
 const base=new T.Color(0x686767).lerp(new T.Color(0x887c6e),rand())
 const phase=rand()*Math.PI*2,hand=rand()<.5?-1:1
 const width=3.39+.28*rand(),length=6.29+.48*rand(),crest=.21+.1*rand()
 let low=Infinity
 for(const u of along){
  const z=length*u,radius=width*sqrt(1-.935*u*u)
  const bend=.19*sin(3*u+phase),lee=ramp(u,.07,.79)
  const rise=max(0,1-((u-crest)/(1+crest))**2)
  for(const t of across){
   const fold=.091*sin(3*u+phase)+.047*sin(6*u+2*t)+.035*sin(8*t-4*u+phase)
   const x=bend+radius*(t+(1-t*t)*fold)
   const p=frame(x,0,z),floor=site.floor(p.x,p.z)
   low=min(low,floor)

   // The long abraded stoss face gives way to two steep steps. The
   // fracture widens and deepens down-ice between their offset lips.
   const cut=.625+.132*ramp(hand*t,-.04,.04)+.037*t+.017*sin(7*t+phase)
   const ledge=ramp(u,cut,cut+.073)
   const back=rise**1.32*(1-.61*ledge)*(1-ramp(u,.865,1))
   const crack=lee*(1-ramp(abs(t),.014,.049+.072*lee))
   const ridge=sqrt(max(0,1-(t+.058*hand*(1-t*t))**2))
   const grain=.031*sin(18*t+2*u+phase)+.016*cos(31*t-5*u)
   const h=min(4,(4.29+grain+.052*cos(6*t+3*u))*back*ridge*(1-.91*crack)-.34)
   p.y=floor+h
   pos.push(p.x,p.y,p.z)

   // Pale feldspar lenses pinch out against a darker mica selvage.
   const pale=max(1-ramp(abs(t+.523),.015,.038),.78*(1-ramp(abs(t-.453),.013,.034)))
   const dark=max(1-ramp(abs(t+.557),0,.047),1-ramp(abs(t-.49),0,.053))
   const lens=.17+.56*ramp(cos(7*u+6*t+phase)+.36*sin(15*u),-.92,.94)
   const stain=ramp(sin(5*t+phase)+cos(8*u+3*t),.68,1.94)
   const c=base.clone().lerp(oxide,.31*stain).lerp(mica,.79*dark).lerp(quartz,pale*lens)
   c.multiplyScalar((.47+.55*ramp(h,-.32,2.4))*(1-.67*crack)*(1+.05*sin(37*t+u)+grain))
   rgb.push(c.r,c.g,c.b)
   const k=pos.length/3-1
   if(k>=stride&&k%stride){
    const a=k-stride-1,b=k-1,d=k-stride
    if(abs(pos[3*a+1]-p.y)<abs(pos[3*b+1]-pos[3*d+1]))index.push(a,b,k,a,k,d)
    else index.push(a,b,d,b,k,d)
   }
  }
 }

 // Close the buried rim below the lowest point on the sampled slope.
 const root=frame(0,0,0),end=pos.length/3,last=end-stride
 pos.push(root.x,low-1.6,root.z)
 rgb.push(.02,.02,.02)
 for(let k=0;k<stride-1;k++)index.push(end,k,k+1,end,last+k+1,last+k)
 for(let k=0;k<last;k+=stride)index.push(end,k+stride,k,end,k+stride-1,k+2*stride-1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(index)
 g.computeVertexNormals()
 add(g)
 for(const u of [-.68,-.34,0,.34,.68]){
  const p=frame(0,0,u*length)
  ao.shade(p.x,p.z,width*sqrt(1-.85*u*u),.54)
 }
}
