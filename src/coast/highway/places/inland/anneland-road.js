import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const stone=[0x77746b,0x686968,0x818278,0x888579,0x737467,0x736e66,0x626462]
const cap=[0x8e8b78,0x7c8170,0x868574,0x76786d]
const grass=[0x777839,0x8a8748,0x768047,0x989561,0x69733e]
const {cos,sin,floor}=Math

// Keep the strike of adjacent slabs aligned. The pale upper faces dip
// west towards the road. The buried skirt closes the downhill side.
function slab(g,r,w,d,h){
 const pick=a=>a[floor(r()*a.length)]
 const material=g.finish(concrete,[1.6,0,0],[0,1,.63])
 const side=material(pick(stone)),lid=material(pick(cap))
 const base=[],rim=[],edge=[]
 const cut=()=>.21+.62*r()
 const shape=[[-1,-cut()],[-1,cut()],[-cut(),1],[cut(),1],
              [1,cut()],[1,-cut()],[cut(),-1],[-cut(),-1]]
 const dx=(r()-.5)*.11*w,dz=(r()-.5)*.1*d,tilt=(r()-.5)*.4
 for(const [a,b] of shape){
  const x=w*a*(.48+.04*r()),z=d*b*(.47+.06*r())
  base.push([x*1.14,-.16*w-.22*d,z*1.12])
  edge.push([x,h*(.32+.31*r()-.17*b+tilt*a),z])
  rim.push([dx+x*(.77+.14*r()),h*(.91+.11*r()+tilt*a-.27*b),dz+z*(.75+.16*r())])
 }
 const crest=[dx,h*(1.04+.1*r()),dz]
 for(let j=0;j<8;j++){
  const k=(j+1)%8
  g.quad(base[j],base[k],edge[k],edge[j],side,[.46,.46,.97,.95])
  g.quad(edge[j],edge[k],rim[k],rim[j],side,[.95,.97,1.02,1.03])
  g.tri(rim[j],rim[k],crest,lid)
 }
}

function tussock(g,r){
 const h=.12+.24*r()
 for(let j=0;j<17;j++){
  const angle=j*2.4,a=cos(angle),b=sin(angle)
  const root=r()*.085,reach=.07+.14*r(),w=.008+.012*r(),y=h*(.6+.4*r())
  const p=[root*a,-.042,root*b]
  const q=[(root+reach*.29)*a,y*.65,(root+reach*.29)*b]
  const tip=[(root+reach)*a,y,(root+reach)*b]
  const blade=grass[floor(r()*grass.length)]
  const lip=[q[0]+b*w,q[1],q[2]-a*w]
  g.quad(p,[p[0]+b*w,p[1],p[2]-a*w],lip,q,blade,[.36,.36,.94,.9])
  g.tri(q,lip,tip,blade,[.9,.94,1.26])
 }
}

function scrub(g,r){
 const leaves=[0x465532,0x6f7136,0x5f6935,0x68663b,0x778447]
 for(let i=0;i<11;i++){
  const a=i*2.4,dx=cos(a),dz=sin(a)
  const reach=.13+.25*r(),h=.19+.29*r()
  g.rod([0,-.06,0],[dx*reach,h,dz*reach],.008,0x645038,4)
  for(let j=0;j<8;j++){
   const t=.37+.09*j,l=.05+.05*r(),k=j%2?1:-1
   const x=dx*reach*t,z=dz*reach*t,y=(h+.06)*t-.06
   const bud=[x-dz*k*l,y+.048,z+dx*k*l]
   const color=leaves[floor(r()*leaves.length)]
   g.quad([x,y,z],[x+.025*dx-.4*dz*k*l,y+.035,z+.025*dz+.4*dx*k*l],
    bud,[x-.027*dx-.4*dz*k*l,y+.014,z-.027*dz+.4*dx*k*l],color,[.51,.87,1.17,.75])
  }
 }
}

// Outcrops on the rising east bank opposite the grassy island. Leave
// the sign at z -28 and the lower, flatter stretch by z +30 clear.
export function build({x,z,g,height}){
 const r=random(83689661)
 const mid=g.near(180),close=g.near(80)
 for(const [u,v,w,h] of [
  [23.18,-52.2,2.8,.57],[21.44,-47.6,3.4,.92],[20.11,-44.4,2.9,.72],
  [17.32,-37.2,4.4,.84],[16.32,-33.9,2.1,.43],
  [12.83,-23.9,2.8,.64],[11.52,-20.8,4.7,.91],[10.30,-17,3.6,.78],
  [8.59,-10.3,2.4,.62],[7.41,-6.5,3.9,.83],[6.26,-3,3.1,.61],
  [4.23,5.7,2.6,.42],[-4.93,54.8,2.7,.56],[-6.35,66.3,3.4,.75],
  [-7,69.4,3.8,.86],[-7.42,73.1,2.5,.61],[-8.7,82.9,2.1,.41]
 ]){
  const yaw=-1.57-(v<0?.33:.15),c=cos(yaw),s=sin(yaw)
  function at(frame,t,f,turn=0){
   const a=x+u+c*t+s*f,b=z+v-s*t+c*f
   return frame.local(a,height(a,b),b,yaw+turn)
  }
  slab(at(mid,0,0,.18*r()-.09),r,w,.93+.5*r(),h)
  for(const k of [-1,1]){
   slab(at(mid,k*w*.32,.45+r()*.26,.31*r()-.15),r,w*(.28+.32*r()),.56+.29*r(),h*(.28+.36*r()))
   scrub(at(close,k*w*(.41+.25*r()),.41+.57*r()),r)
  }
  for(let j=0;j<14;j++){
   const t=(r()-.5)*w*1.5,f=.77+.63*r()
   if(r()<.55)tussock(at(close,t,f),r)
   else{
    const size=.11+.38*r()
    slab(at(close,t,f,r()-.5),r,size,size*.74,size*(.18+.3*r()))
   }
  }
 }
}
