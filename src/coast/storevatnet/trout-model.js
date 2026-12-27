import * as T from '../../../vendor/three/three.module.js'
import {random} from '../../sites.js'
import {geometry,swimmer} from './fish-rig.js'

const {sin,cos,PI,abs,min,max,sqrt,floor}=Math
const {smoothstep,lerp}=T.MathUtils
const tau=PI*2
// Distance aft of snout, upper and lower outlines, half beam. The backbone
// straightens into a narrow peduncle before widening at the caudal rays.
const sections=[
 [0,.009,.009,0],[.004,.016,-.003,.012],[.014,.022,-.016,.022],
 [.035,.029,-.027,.032],[.059,.037,-.035,.039],[.078,.044,-.042,.044],
 [.093,.049,-.047,.047],[.108,.053,-.050,.049],[.126,.057,-.055,.051],
 [.147,.061,-.06,.053],[.17,.066,-.065,.055],[.194,.072,-.071,.057],
 [.215,.076,-.076,.059],[.235,.081,-.080,.06],[.27,.087,-.086,.063],
 [.31,.093,-.09,.065],[.36,.097,-.093,.065],[.41,.099,-.092,.064],
 [.45,.098,-.089,.061],[.49,.095,-.084,.057],[.53,.091,-.079,.053],
 [.57,.085,-.073,.048],[.61,.078,-.066,.043],[.65,.07,-.058,.038],
 [.69,.061,-.05,.032],[.73,.053,-.043,.027],[.76,.047,-.038,.023],
 [.79,.043,-.035,.019],[.81,.042,-.034,.016],[.834,.044,-.036,.012],
 [.85,.044,-.036,.008],[.865,.039,-.031,.004],[.88,.005,.005,0]
]
function section(s){
 let i=1
 while(i<sections.length-1&&sections[i][0]<s)i++
 const a=sections[i-1],b=sections[i],u=(s-a[0])/(b[0]-a[0])
 const top=lerp(a[1],b[1],u),bottom=lerp(a[2],b[2],u)
 return [(top+bottom)/2,(top-bottom)/2,lerp(a[3],b[3],u)]
}

// Unroll the skin starting at the belly. Spot radii are measured on the
// curved flank, so the ocelli taper naturally in a view across the back.
function skin(parr){
 const w=896,h=512,data=new Uint8ClampedArray(w*h*4),rand=random(parr?3578:8926)
 const bands=[[-1,248,238,207],[-.73,239,223,175],[-.41,219,181,104],[-.09,196,151,72],
  [.16,165,136,70],[.5,126,114,57],[.79,87,88,49],[1,50,57,38]]
 for(let y=0;y<h;y++){
  const a=tau*(y+.5)/h-PI/2,v=sin(a)
  let i=1
  while(v>bands[i][0])i++
  const lo=bands[i-1],hi=bands[i],f=(v-lo[0])/(hi[0]-lo[0])
  const r=lerp(lo[1],hi[1],f),g=lerp(lo[2],hi[2],f),b=lerp(lo[3],hi[3],f)
  const row=floor(y/5),dy=(y%5-2)*.5
  for(let x=0;x<w;x++){
   const s=.88*x/w,j=4*(y*w+x),scaled=smoothstep(s,.19,.255)
   const scale=((x+4*(row%2)+2*dy*dy)%8)/8
   const line=abs(v-.032+.055*sin(s*7))
   const flank=scaled*(7*sin(a*8+s*11)+14*(scale-.5)+(scale>.86?14:0)
    +(line<.019?(x%7<2?-49:-17):line<.04?13:0))
   const sheen=flank+6*sin(.089*x+sin(.1*y)*2)*cos(.13*y)+10*(rand()-.5)
   const cheek=(1-scaled)*smoothstep(s,.04,.19)*(1-v*v)
   data[j]=r+sheen+cheek*13
   data[j+1]=g+sheen+cheek*19
   data[j+2]=b+sheen+cheek*41+(parr?18:0)
   data[j+3]=255
  }
 }
 function mark(s,a,rx,ry,ink,opacity=1,feather=.78){
  const cx=s*w/.88,cy=(a/tau+.25)*h
  const [,depth,width]=section(s)
  const dx=rx*w/.88,dy=ry*h/(tau*max(.034,Math.hypot(depth*cos(a),width*sin(a))))
  for(let y=max(0,floor(cy-dy));y<=min(h-1,cy+dy);y++)
   for(let x=max(0,floor(cx-dx));x<=min(w-1,cx+dx);x++){
    const d=((x-cx)/dx)**2+((y-cy)/dy)**2
    if(d>=1)continue
    const k=opacity*(1-smoothstep(d,feather**2,1)),j=4*(y*w+x)
    for(let c=0;c<3;c++)data[j+c]+=k*(ink[c]-data[j+c])
   }
 }
 for(const side of [1,-1]){
  const angle=a=>side===1?a:PI-a
  if(parr)for(let i=0;i<9;i++){
   const s=.254+.066*i+.01*rand()
   mark(s,angle(.035+.14*rand()),.024+.008*rand(),section(s)[1]*(.56+.19*rand()),[44,61,63],.69,.37)
  }
  const spots=[]
  function spot(s,v,r,red){
   const a=angle(v)
   if(spots.some(([x,y,b])=>(x-s)**2+(.072*(y-v))**2<(1.42*(r+b))**2))return
   spots.push([s,v,r])
   const minor=r*(.78+.36*rand())
   mark(s,a,r*1.7,minor*1.7,[255,238,177],red?.93:.67,.48)
   mark(s,a,r,minor,red?[187,42,18]:[29,28,19])
   if(red)mark(s,a,r*.62,minor*.62,[234,75,24],.86)
  }
  for(let i=0;i<14;i++)spot(.255+i*.04+.021*rand(),-.35+.56*rand(),.005+.0037*rand(),true)
  for(let i=0;i<105;i++){
   const s=.155+.68*rand(),v=-.29+1.81*rand()
   if(s<.229&&v<-.04||s>.73&&v<0)continue
   spot(s,v,(.0038+.0064*rand())*(s>.71||s<.23?.7:1),false)
  }
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),w,h)
 map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true
 map.needsUpdate=true
 return map
}

function body(parr){
 const points=[],uv=[],index=[],m=32
 for(let i=0;i<sections.length;i++){
  const s=sections[i][0],[yc,depth,width]=section(s)
  for(let j=0;j<=m;j++){
   const a=tau*j/m-PI/2,p=points.length
   points.push([s,width*cos(a),yc+depth*sin(a)])
   uv.push(s/.88,j/m)
   if(i&&j)index.push(p-m-2,p-1,p,p-m-2,p,p-m-1)
  }
 }
 const g=geometry(points,index)
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const map=skin(parr)
 const mat=new T.MeshPhongMaterial({map,shininess:53,specular:0x403f36})
 mat.addEventListener('dispose',()=>map.dispose())
 return [g,mat]
}

function details(parr){
 const points=[],index=[],color=[],tint=new T.Color()
 function vertex(s,x,y,ink,shade=1,fan=0){
  points.push([s,x,y,fan])
  tint.setHex(ink).multiplyScalar(shade).toArray(color,color.length)
 }
 function grid(n,m,draw){
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   const p=points.length
   draw(i,j)
   if(i&&j)index.push(p-m-1,p-1,p,p-m-1,p,p-m)
  }
 }
 function surface(s,y){
  const [yc,h,w]=section(s)
  return w*sqrt(max(0,1-((y-yc)/h)**2))
 }
 // Folds of the operculum, suboperculum, and the long salmonid maxilla.
 for(const side of [-1,1]){
  function crease(path,width,dark,pale){
   grid(path.length,4,(i,j)=>{
    const [s,y]=path[i],a=path[max(0,i-1)],b=path[min(path.length-1,i+1)]
    const ds=b[0]-a[0],dy=b[1]-a[1],q=(j-1.5)*width/Math.hypot(ds,dy)
    const u=s+q*dy,v=y-q*ds
    vertex(u,side*(surface(u,v)+[.0003,.0015,.002,.0003][j]),v,j<2?dark:pale)
   })
  }
  crease([[.16,.043],[.187,.039],[.21,.027],[.226,.009],[.23,-.012],[.225,-.034],
   [.21,-.05],[.188,-.057],[.15,-.056]],.0026,0x422f1d,0xe6c37a)
  crease([[.155,.024],[.167,.012],[.177,-.013],[.173,-.031],[.158,-.043],[.128,-.049]],
   .0016,0x886133,0xe9ca83)
  crease([[.003,.006],[.014,.003],[.035,-.002],[.059,-.01],[.078,-.016],
   [.093,-.021],[.11,-.025],[.13,-.025],[.143,-.023]],.0025,0x30271b,0xe3bd76)
  // Raised cornea, dark limbal ring and golden iris.
  function disc(s,y,r,bands){
   grid(bands.length,21,(i,j)=>{
    const [f,depth,ink]=bands[i],a=j*tau/20
    const u=s+r*f*cos(a),v=y+r*f*sin(a)
    vertex(u,side*(surface(u,v)+depth*r),v,ink)
   })
  }
  const radius=parr?.020:.0165
  disc(.105,.022,radius,[[1.23,-.02,0x927740],[1,.14,0x382b15],[.90,.26,0x171b17],
   [.83,.32,0xd9a446],[.64,.42,0xffda80],[.59,.46,0x171913],[.5,.49,0x070e0e],[0,.56,0x050a10]])
  disc(.105-radius*.24,.022+radius*.25,radius*.129,[[1,4.3,0x96b6b3],[0,4.55,0xffffff]])
  disc(.050,.016,.004,[[1,.08,0xddb162],[.72,.29,0x574025],[0,.31,0x211f15]])
 }

 // Each ray runs from a buried base to a point on the free margin. A
 // recessed membrane between adjacent rays gives the fins a ribbed fan.
 function fin(rays,base,edge,ink,tip,side=1,mobile=false){
  grid(2*rays+1,5,(i,j)=>{
   const f=i/(2*rays),v=[0,.38,.78,.94,1][j],u=f*(edge.length-1)
   const k=min(floor(u),edge.length-2)
   const [s,x,y]=base[0].map((a,t)=>lerp(lerp(a,base[1][t],f),lerp(edge[k][t],edge[k+1][t],u-k),v))
   const rib=i%2===0,fold=sin(v*PI)
   const shade=(rib?1:.65)*(.72+.28*v)
   vertex(s-(rib?0:.002*v),side*(x+fold*(rib?.002:.0006)),y-.003*fold,
    j===4?tip:ink,shade,mobile?side*v:0)
  })
 }
 const notch=parr?.949:.969
 fin(16,[[.818,0,.037],[.818,0,-.029]],
  [[.978,0,.105],[1,0,.101],[.993,0,.074],[notch+.009,0,.04],[notch,0,.005],
   [notch+.009,0,-.03],[.992,0,-.067],[.997,0,-.093],[.972,0,-.097]],0x98613b,0x583f2c)
 fin(12,[[.386,0,.092],[.555,0,.08]],
  [[.45,0,.176],[.475,0,.183],[.505,0,.17],[.54,0,.15],[.586,0,.131],[.575,0,.111]],
  0x91743d,0x483c20)
 fin(5,[[.713,0,.05],[.766,0,.039]],
  [[.749,0,.075],[.77,0,.078],[.783,0,.072],[.79,0,.061],[.775,0,.057]],
  0xb76a39,0xd78044)
 fin(10,[[.645,0,-.055],[.742,0,-.036]],
  [[.706,0,-.118],[.723,0,-.124],[.747,0,-.108],[.767,0,-.091],[.773,0,-.071]],
  0xb26430,0xe1aa6f)
 for(const side of [-1,1]){
  fin(11,[[.22,.05,-.033],[.252,.033,-.065]],
   [[.319,.122,-.081],[.344,.121,-.092],[.357,.108,-.099],[.35,.083,-.101],[.318,.058,-.09]],
   0xbd7638,0xe9b87c,side,true)
  fin(8,[[.492,.018,-.074],[.534,.016,-.069]],
   [[.565,.064,-.134],[.587,.062,-.137],[.605,.054,-.132],[.601,.037,-.107],[.591,.025,-.094]],
   0xc4712e,0xf2c583,side)
 }
 const g=geometry(points,index)
 g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 return [g,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:34,specular:0x31281b})]
}

const templates=[]
export function troutModel(juvenile=false){
 const parts=templates[juvenile?1:0]??=[body(juvenile),details(juvenile)]
 return swimmer(juvenile?'Brown trout parr':'Resident brown trout',parts)
}
