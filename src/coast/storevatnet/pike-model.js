import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {geometry,swimmer} from './fish-rig.js'

const {abs,cos,sin,PI,sqrt,min,max,floor}=Math
const {lerp,smoothstep}=T.MathUtils
const tau=2*PI
// Fraction back from the projecting lower jaw, crown, belly, half-width.
// The long, flat bill broadens at its tip and dips just ahead of the eyes.
const stations=[
 [0,-.004,-.006,.009],[.004,.001,-.015,.019],[.013,.002,-.020,.028],
 [.022,.009,-.022,.031],[.044,.011,-.025,.032],[.072,.012,-.027,.029],
 [.098,.016,-.031,.028],[.119,.026,-.036,.030],[.135,.034,-.04,.033],
 [.15,.04,-.043,.036],[.17,.044,-.049,.037],[.19,.046,-.052,.042],
 [.218,.049,-.055,.046],[.242,.051,-.06,.049],[.254,.052,-.061,.046],
 [.28,.055,-.064,.048],[.32,.06,-.066,.05],[.38,.065,-.068,.052],
 [.45,.066,-.067,.052],[.51,.065,-.065,.05],[.56,.063,-.062,.046],
 [.63,.059,-.055,.041],[.69,.055,-.048,.036],[.73,.049,-.044,.031],
 [.77,.042,-.035,.023],[.8,.033,-.029,.017],[.825,.028,-.026,.013],
 [.851,.03,-.027,.009],[.87,.035,-.031,.005],[.88,.001,0,0]
]
function profile(s){
 let i=1
 while(i<stations.length-1&&stations[i][0]<s)i++
 const a=stations[i-1],b=stations[i],t=(s-a[0])/(b[0]-a[0])
 return [lerp(a[1],b[1],t),lerp(a[2],b[2],t),lerp(a[3],b[3],t)]
}

function skin(){
 const w=1024,h=384,rand=random(57039),pixels=new Uint8ClampedArray(w*h*4)
 const belly=[237,226,180],green=[95,112,53],back=[37,53,33]
 // Rows of broken cream lozenges over olive scales. The two flanks have
 // different markings, meeting at the dark back and unspotted belly.
 for(let y=0;y<h;y++){
  const a=tau*(y+.5)/h-PI/2,v=sin(a),row=floor(y/5)
  for(let x=0;x<w;x++){
   const s=.88*x/w,k=4*(y*w+x),side=smoothstep(s,.208,.3)
   const m=smoothstep(v,-.93,-.22),n=smoothstep(v,.02,1)
   const flank=side*(1-smoothstep(abs(v),.62,.99))
   const scale=((x+3*(row%2)+.42*(y%5-2)**2)%6)/6
   const patch=sin(80*s+2.8*v)+cos(119*s-3.7*v)+.6*sin(213*s+10*v)
   const line=abs(v-.02+.045*sin(s*9))
   const stripe=(1-side)*(1-smoothstep(abs(v-.38+.15*cos(24*s)),.06,.3))
   const value=10*(rand()-.5)+flank*(10*patch+16*(scale-.45)+(line<.021?-19:0))-37*stripe
   for(let c=0;c<3;c++)pixels[k+c]=lerp(lerp(belly[c],green[c],m),back[c],n)+value
   pixels[k+3]=255
  }
 }
 for(const side of [-1,1])for(let row=-2;row<=3;row++){
  for(let i=0;i<24;i++){
   if(rand()<.13)continue
   const s=.266+.025*i+.011*rand(),a=row*.264+.12*(rand()-.5)
   const cx=s/.88*w,cy=(side>0?.25:.75)*h+side*a*h/tau
   const u=6+rand()*8,v=3+rand()*5,slope=rand()*.6-.3
   const strength=.58+.36*rand()-.16*max(0,row-1)
   for(let y=floor(cy-v-5);y<=cy+v+5;y++)for(let x=floor(cx-u);x<=cx+u;x++){
    const dx=x-cx,dy=y-cy+slope*dx+.75*sin(.53*x)
    const r=(dx/u)**2+(dy/v)**2
    if(r>=1)continue
    const light=strength*(1-smoothstep(r,.43,1)),k=4*(y*w+x)
    pixels[k]+=123*light;pixels[k+1]+=102*light;pixels[k+2]+=66*light
   }
  }
 }
 const map=new T.DataTexture(new Uint8Array(pixels.buffer),w,h)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}

function body(){
 const points=[],uv=[],index=[],n=40
 for(const [s,top,base,width] of stations){
  for(let i=0;i<=n;i++){
   const a=tau*i/n-PI/2,k=points.length
   points.push([s,width*cos(a),lerp(base,top,(1+sin(a))*.5)])
   uv.push(s/.88,i/n)
   if(s&&i)index.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
  }
 }
 const g=geometry(points,index)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 return [g,new T.MeshPhongMaterial({map:skin(),specular:0x4d5330,shininess:49})]
}

function features(){
 const points=[],colors=[],index=[],tint=new T.Color()
 function grid(rows,cols,point){
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   const k=points.length,[s,x,y,ink,gain=1,motion=0]=point(i,j)
   points.push([s,x,y,motion])
   tint.setHex(ink).multiplyScalar(gain).toArray(colors,colors.length)
   if(i&&j)index.push(k-cols-1,k-1,k,k-cols-1,k,k-cols)
  }
 }
 function flank(s,y){
  const [top,b,w]=profile(s)
  return w*sqrt(max(0,1-((2*y-top-b)/(top-b))**2))
 }
 for(const sign of [-1,1]){
  function seam(path,shade,edge,width){
   grid(path.length,4,(i,j)=>{
    const [s,h]=path[i],y=h+width*(j-1.5)
    return [s,sign*(flank(s,y)+[.0002,.0014,.0016,.0002][j]),y,j<2?edge:shade]
   })
  }
  seam([[.004,-.004],[.012,-.006],[.022,-.007],[.044,-.007],[.072,-.009],
   [.098,-.011],[.119,-.014],[.135,-.017],[.15,-.019],[.17,-.015]],0x28251a,0xe7d191,.0021)
  seam([[.172,.035],[.19,.032],[.218,.022],[.238,.008],[.242,-.007],[.232,-.027],
   [.218,-.039],[.19,-.046],[.17,-.044]],0x293724,0xead693,.0025)
  seam([[.177,.008],[.19,-.008],[.196,-.023],[.182,-.033],[.157,-.034]],0x6b6835,0xb7b366,.0015)
  const eye=[[1.22,0,0x534825],[1,.1,0x0c1512],[.89,.22,0xc88b28],[.68,.33,0xffde65],
   [.55,.39,0x1a1c0f],[.5,.47,0x080e0e],[0,.56,0x070a09]]
  grid(eye.length,25,(i,j)=>{
   const [r,lift,ink]=eye[i],a=j*tau/24,s=.151+.012*r*cos(a),y=.021+.011*r*sin(a)
   return [s,sign*(flank(s,y)+.012*lift),y,ink]
  })
  grid(2,13,(i,j)=>{
   const s=.148+.0014*i*cos(j*tau/12),y=.024+.0014*i*sin(j*tau/12)
   return [s,sign*(flank(s,y)+.0068),y,0xe8ffff]
  })
 }
 // Swept dorsal and anal fins sit opposite each other just before the
 // narrow tail wrist. The fins fold and travel with the body wave.
 function rays(count,base,edge,ink,side=1,fan=false){
  grid(count*2+1,13,(i,j)=>{
   const u=i/(2*count),v=j/12,t=u*(edge.length-1),k=min(edge.length-2,floor(t))
   const [s,x,y]=base[0].map((b,n)=>lerp(lerp(b,base[1][n],u),lerp(edge[k][n],edge[k+1][n],t-k),v))
   const bar=sin(24*v+4*u+sin(20*u))>.15&&j>2
   return [s,side*(x+.002*(i%2)*sin(PI*v)),y,j===12?0xe7bd79:bar?0x594528:ink,
    (i%2?.68:1)*(.62+.38*v),fan?side*v:0]
  })
 }
 rays(18,[[.835,0,.03],[.835,0,-.026]],[[.967,0,.098],[1,0,.10],[.984,0,.058],
  [.923,0,0],[.977,0,-.05],[.995,0,-.09],[.967,0,-.093]],0xbb6133)
 rays(14,[[.628,0,.05],[.765,0,.033]],[[.691,0,.127],[.732,0,.135],[.787,0,.111],
  [.805,0,.088],[.79,0,.053]],0x988044)
 rays(12,[[.66,0,-.041],[.762,0,-.029]],[[.72,0,-.115],[.763,0,-.115],[.808,0,-.085],[.796,0,-.049]],0xbd6c35)
 for(const side of [-1,1]){
  rays(10,[[.244,.035,-.029],[.272,.025,-.048]],[[.304,.094,-.067],[.354,.081,-.087],
   [.362,.06,-.078],[.34,.041,-.059]],0xbd7c34,side,true)
  rays(8,[[.49,.016,-.055],[.527,.014,-.051]],[[.562,.056,-.107],[.584,.052,-.106],
   [.593,.035,-.087],[.578,.018,-.067]],0xb9712a,side)
 }
 const g=geometry(points,index)
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return [g,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x342d16,shininess:31})]
}

export function pikeModel(){
 return swimmer('Gjedde · Esox lucius',[body(),features()])
}
