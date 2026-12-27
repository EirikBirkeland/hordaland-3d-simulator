import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const {sin,cos,atan2,floor}=Math
const needles=[0x32473b,0x354c3a,0x405336,0x3b5139,0x354c42,0x425841]
const gneiss=[0x737572,0x6b6b66,0x686b68,0x767470,0x726e69]

// Narrow spruce with a bare skirt. Each branch has a hanging fan on
// either side of its spine and smaller serrated edges seen from the road.
function spruce(g,r,h){
 const lean=(r()-.5)*.7,spread=h*(.161+.03*r()),lift=1.8+1.1*r()
 const bark=0x625448,phase=6.28*r(),close=g.near(80),mid=g.near(180)
 const axis=y=>lean*y/h
 let last
 for(const [y,w,light] of [[-.32,.025,.4],[.48,.015,.86],[lift+.6,.011,.74],[h,.0009,.54]]){
  const ring=[]
  for(let j=0;j<8;j++){
   const a=phase+.785398*j
   ring.push([axis(y)+h*w*cos(a),y,h*w*sin(a)])
  }
  if(last)for(let j=0;j<8;j++){
   const k=(j+1)%8
   g.quad(last.ring[j],ring[j],ring[k],last.ring[k],bark,[last.light,light,light,last.light])
  }
  last={ring,light}
 }
 for(let i=0;i<8;i++){
  const a=phase+2.4*i,y=.65+r()*(lift-.53),d=.14+.32*r()
  mid.rod([axis(y),y,0],[axis(y)+d*cos(a),y-.06-r()*.19,d*sin(a)],.022,bark,4)
 }
 for(let i=0;i<55;i++){
  const t=(i+.74*r())/55,a=phase+2.4*i+.48*r(),c=cos(a),s=sin(a)
  const y=lift+t*(h-lift),d=spread*(1-t)**.72*(.78+.41*r())
  const sag=d*(.26+.2*r()-.56*t)-.14*t
  const tint=needles[floor(needles.length*r())]
  const point=(u,v,w)=>[axis(y)+c*d*u-s*v,y-sag*u+w,s*d*u+c*v]
  const root=point(0,0,0),bend=point(.61,0,-.08*d),tip=point(1,0,.06)
  const width=.14+.27*d,drop=.16+.24*d
  for(const side of [-1,1]){
   const w=width*side*(.8+.27*r()),b=point(.37,w,-drop),e=point(.82,w*.56,-drop*.72)
   const glow=1+.38*t
   g.tri(root,b,bend,tint,[.38,.63,glow])
   g.tri(bend,b,e,tint,[glow,.63,.84])
   g.tri(bend,e,tip,tint,[glow,.84,1.38])
   // Pendulous branchlets leave broken silhouettes at riding speed.
   for(let j=0;j<4;j++){
    const u=.25+.17*j,t=j/3
    const p=bend.map((value,k)=>.53*value+.47*(b[k]*(1-t)+e[k]*t))
    const q=point(u+.08,w*(1.1-.14*j),-drop*(.92+.51*r()))
    const end=point(u+.22,w*(.84-.13*j),-drop*(.63+.23*r()))
    close.tri(p,q,end,tint,[.52,.86,1.21])
   }
  }
  if(t<.45)mid.rod(root,bend,.018,bark,4)
 }
}

// Fractured gneiss in the two steep southern banks. Pale, pinching
// mineral bands are part of the face itself so they cannot flicker.
function ledge(g,r,w,d,h){
 const rock=g.finish(concrete,[1.8,0,0],[0,1.3,.94])
 const grey=rock(gneiss[floor(r()*gneiss.length)])
 const vein=rock(r()<.28?0x977d71:0xa3a197)
 const cap=rock(r()<.62?0x626844:0x797d66)
 const dip=(r()-.5)*.43,cut=()=>.29+.39*r()
 const columns=[[-1,-cut()],[-cut(),-1],[.1,-1],[cut(),-1],[1,-cut()],
  [1,cut()],[cut(),1],[-cut(),1],[-1,cut()]].map(([a,b])=>{
  const x=a*w*(.46+.08*r()),z=b*d*(.46+.08*r())
  const y=h*(.32+dip*a+.18*r()),gap=h*(.009+.067*r()**2)
  return [[x*.95,-.24-d*.47,z*.95],[x,y,z],[x,y+gap,z],
   [.94*x,h*(.67+.21*r()+.12*b),.93*z],[.76*x,h*(.9+.16*r()+.12*b),.73*z]]
 })
 const crown=[w*.06,h*1.09,d*.09]
 for(let i=0;i<columns.length;i++){
  const a=columns[i],b=columns[(i+1)%columns.length]
  g.quad(a[0],a[1],b[1],b[0],grey,[.32,.91,.93,.37])
  g.quad(a[1],a[2],b[2],b[1],vein)
  g.quad(a[2],a[3],b[3],b[2],grey)
  g.quad(a[3],a[4],b[4],b[3],r()<.33?cap:grey)
  g.tri(a[4],crown,b[4],cap)
 }
}

export function build({x,z,roads,g,height}){
 const road=roads.find(q=>q.id===657)
 if(!road)return
 const r=random(169342570)
 // The road runs west to east here. Work down its south normal and
 // let the actual slope set every root and stone independently.
 const i=road.points.findIndex(([a,b])=>a===x&&b===z)
 if(i<18||i+19>=road.points.length)return
 function place(dx,offset,yaw){
  let j=i-17
  while(road.points[j][0]<x+dx)j++
  const [a,b]=road.points[j-1],[c,e]=road.points[j]
  const angle=atan2(b-e,c-a),t=(x+dx-a)/(c-a)
  const X=x+dx+offset*sin(angle),Z=b+(e-b)*t+offset*cos(angle)
  return g.local(X,height(X,Z),Z,angle+yaw)
 }
 // The regional forest already fills the western end of this line.
 for(let dx=-19;dx<83;dx+=2.82+r()*1.16){
  const frame=place(dx,8.75+r()*.55,r()*6.28)
  spruce(frame,r,9.6+3.4*r()+.79*sin(dx*.17))
 }
 for(const [dx,offset,w,d,h] of [
  [-70,6.52,2.3,1.55,.56],[-67.7,6.36,3.2,1.37,.82],
  [-65,6.54,2.9,1.74,1.06],[-62.4,6.74,3.5,1.6,.93],
  [-59.8,6.38,2.7,1.45,.62],[-55.3,6.63,2.1,1.44,.42],
  [-51.5,6.69,3.9,1.69,.85],[-48.8,6.55,2.4,1.6,.69],
  [14,6.9,2.2,1.62,.51],[17.9,7.04,3.6,1.92,1.07],
  [20.8,6.57,3.61,1.89,1.31],[23.5,6.65,2.93,1.7,1.04],
  [25.9,6.94,3.42,1.9,1.19],[28.3,6.24,2.58,1.68,.72],
  [30.4,6.93,2.48,1.7,.88],[34.7,6.96,1.86,1.26,.41]
 ]){
  ledge(place(dx,offset,.34*r()-.17).near(180),r,w,d,h)
  for(let j=0;j<5;j++){
   const chip=place(dx+(r()-.5)*w,offset-d*.47-r()*.56,r()*1.3-.65)
   const width=.18+r()*.55
   ledge(chip.near(80),r,width,.64*width,width*(.18+.34*r()))
  }
 }
}
