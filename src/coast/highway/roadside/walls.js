import {concrete} from '../../village/finishes.js'

const {min,max,floor}=Math
const rock=[0x737571,0x87857a,0x676968,0x828480,0x78766c,0x6a706a,0x898b85,0x777879]
const joint=0x373c36
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
const mineral=color=>({layer:concrete,color})

// Probe the bank first. The road grading keeps the strip directly beside
// the lane nearly flat, even at the foot of a substantial cutting.
function station(site,i,side){
 const s=5*i,p=site.sample(s,side,4.4)
 if(p.blocked||p.rail||p.ground-p.y<1.27||site.busy(s,side,3))return
 const {x,z,nx,nz}=p
 if(!site.clear(x-1.25*nx,z-1.25*nz,1.65))return
 const soil=site.height(x-2.5*nx,z-2.5*nz)
 if(soil<.25||Math.abs(soil-p.y)>.58)return
 return {p,soil,key:side*i,rise:min(2.48,.83*(p.ground-soil)+.08)}
}

// Batter the wall back into the bank. Rake the last bay down and sweep
// the toe away from traffic so the end returns disappear into the soil.
function profile(left,{p,soil,key,rise},right,hash){
 const terminal=!left||!right
 const point=(u,y)=>[p.x-u*p.nx,y,p.z-u*p.nz]
 const h=terminal ? .48 : .25*(left.rise+2*rise+right.rise)
 const toe=terminal?1.93:2.5
 const top=toe-.19*h,y=soil+h
 const low=point(toe,soil-.28),high=point(top,y)
 const heel=point(top-.52,y-.025)
 const bank=point(0,min(y-.12,p.ground-.21))
 const back=point(0,soil-.4)
 const bed=[0,.34+.09*hash(key,811),.67+.06*hash(key,812),1]
 return {p,key,low,high,heel,bank,back,bed,terminal}
}

// Build the bed joints into the surface instead of laying thin black
// strips over it. The two half blocks in the middle course meet the
// matching halves in adjacent bays, including across chunk boundaries.
function masonry(g,a,b,hash,finish){
 const rand=k=>hash(a.key,840+k)
 const stone=(key,salt)=>finish(rock[floor(rock.length*hash(key,salt))])
 let left=a.low,right=b.low
 for(let row=0;row<3;row++){
  const upper=p=>mix(p.low,p.high,p.bed[row+1])
  const l=upper(a),r=upper(b)
  const low=t=>mix(left,right,t),high=t=>mix(l,r,t)
  let u=0,v=0
  const count=row===1?4:3
  for(let j=0;j<count;j++){
   const k=24*row+5*j,last=j===count-1
   const t=last?1:(j+(row===1 ? .5 : 1))/3+.084*(rand(k)-.5)
   const skew=last?0:.041*(rand(k+1)-.5)
   const bottom=t-skew,top=t+skew
   const shade=row===0 ? .43 : .72
   const color=row===1&&(j===0||last)?stone(j===0?a.key:b.key,820):stone(a.key,940+k)
   const baseGap=row===1&&last?0:.004+.005*rand(k+2)
   const topGap=j===1&&row!==1?0:baseGap
   const x=bottom-baseGap,y=top-topGap
   g.quad(low(u),low(x),high(y),high(v),color,
    [shade,shade+.19*rand(k+3),.84+.3*rand(k+4),1.09])
   if(topGap)g.quad(low(x),low(bottom),high(top),high(y),joint)
   else if(baseGap)g.tri(low(x),low(bottom),high(top),joint)
   u=bottom;v=top
  }
  if(row<2){
   left=mix(a.low,a.high,a.bed[row+1]+.015)
   right=mix(b.low,b.high,b.bed[row+1]+.015)
   g.quad(l,r,right,left,joint,[.58,.71,1,.82])
  }
 }
}

// A weep hole and its runoff sit on the lower triangle of the pour.
// Follow that triangle's actual slope, even on a tightening bend.
function poured(g,a,b,finish){
 const foot=mix(a.low,b.low,.006),head=mix(a.high,b.high,.006)
 g.quad(a.low,foot,head,a.high,0x545751)
 a={...a,low:foot,high:head}
 if(a.high[1]-a.low[1]>b.high[1]-b.low[1])[a,b]=[b,a]
 g.quad(a.low,b.low,b.high,a.high,finish(0x96958b),[.4,.54,1.02,.88])
 const close=g.near(100)
 const h=b.high[1]-b.low[1]
 const point=(u,v,d)=>{
  const t=.56+u/5,f=(.59+v)/h
  const p=mix(a.low,b.low,t)
  p[0]+=(b.high[0]-b.low[0])*f-d*b.p.nx
  p[1]+=.59+v
  p[2]+=(b.high[2]-b.low[2])*f-d*b.p.nz
  return p
 }
 close.quad(point(-.085,-.5,.016),point(.064,-.47,.016),point(.055,0,.016),point(-.048,0,.016),
  0x53564a,[.72,.64,.93,1.08])
 for(const [radius,d,color] of [[.073,.024,0x7a7e74],[.053,.037,0x232725]]){
  const ring=[]
  for(let j=0;j<8;j++){
   const t=j*Math.PI/4
   ring.push(point(radius*Math.cos(t),radius*Math.sin(t),d))
  }
  for(let j=1;j<7;j+=2)close.quad(ring[0],ring[j],ring[j+1],ring[j+2],color)
 }
}

function bay(site,a,b){
 const {g,hash}=site
 const cast=hash(floor(Math.abs(a.key)/48),a.key<0?806:807)<.21
 const {tx,tz}=a.p
 const finish=g.finish(concrete,[2.65*tx,0,2.65*tz],[0,2.1,0])
 if(cast)poured(g,a,b,finish)
 else masonry(g,a,b,hash,finish)
 const cap=mineral(cast?0x9a998f:0x797a6c)
 g.quad(a.high,b.high,b.heel,a.heel,cap,[1.15,1.07,.89,.72])
 g.quad(a.heel,b.heel,b.bank,a.bank,mineral(0x656947),[.7,.82,1,1.08])
 g.quad(a.bank,b.bank,b.back,a.back,0x514f3d)
 for(const p of [a,b])if(p.terminal){
  g.quad(p.low,p.high,p.heel,p.back,cap,[.39,.95,.8,.3])
  g.tri(p.heel,p.bank,p.back,0x555942)
 }
}

export function walls(site){
 const first=Math.ceil(site.start/5)
 for(const side of [-1,1]){
  let prev=station(site,first-1,side),a=station(site,first,side),b=station(site,first+1,side)
  for(let i=first;5*i<site.end;i++){
   const next=station(site,i+2,side)
   // A single isolated bay isn't long enough for two tapered ends.
   if(a&&b&&(prev||next))bay(site,profile(prev,a,b,site.hash),profile(a,b,next,site.hash))
   prev=a;a=b;b=next
  }
 }
}
