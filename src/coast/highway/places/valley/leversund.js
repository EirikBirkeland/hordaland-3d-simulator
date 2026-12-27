import {concrete} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'

const sides=[-1,1]
const cast=color=>({layer:concrete,color})
const wall=cast(0x898b85),cap=cast(0x97988f),foot=cast(0x636765)
const iron=0x485257,galvanised=0x9fadb0

// Follow the flagged span eastwards from the Fv57 junction. Use horizontal
// chainage as in bridges.js, so the fittings land on the existing posts.
function survey(g,{points,ys,flags}){
 const first=flags.indexOf(2)
 if(first<0)return
 const rows=[]
 let length=0
 function normal(i){
  const [x,z]=points[i],[u,v]=points[i+1],l=Math.hypot(u-x,v-z)
  return [(v-z)/l,(x-u)/l]
 }
 for(let i=first;i===first||flags[i-1]===2;i++){
  const [x,z]=points[i],p=rows.at(-1)
  if(p)length+=Math.hypot(x-p.x,z-p.z)
  const [a,b]=normal(i-1),[c,d]=normal(i),k=1/(1+a*c+b*d)
  rows.push({x,y:ys[i],z,s:length,nx:(a+c)*k,nz:(b+d)*k})
 }
 function at(s,offset=0){
  let i=1
  while(i<rows.length-1&&rows[i].s<s)i++
  const a=rows[i-1],b=rows[i],t=(s-a.s)/(b.s-a.s)
  // The approach tangent shifts the first post by 10 cm along the span.
  const x=a.x+(b.x-a.x)*t+offset*(a.nx+(b.nx-a.nx)*t)
  const z=a.z+(b.z-a.z)*t+offset*(a.nz+(b.nz-a.nz)*t)
  return g.local(x,a.y+(b.y-a.y)*t,z,Math.atan2(b.x-a.x,b.z-a.z))
 }
 return {at,length}
}

// Statens vegvesen V420, Leversund bru (1964). The close-set columns in
// the side span are reconstructed. Cut each base into the actual rock.
function trestle(site,p,u){
 p.box(0,-1.28,0,2*u+1.06,.57,.82,cap)
 p.box(0,-1.57,0,2*u+.66,.16,.68,wall)
 for(const side of sides){
  const q=p.local(side*u,0,0),y=site.height(q.x,q.z)-q.y
  const close=q.near(180)
  q.box(0,y-.55,0,1.66,1.69,1.8,foot)
  q.box(0,y+.32,0,1.39,.23,1.53,wall)
  q.box(0,-.956,0,.81,.19,.59,iron)
  close.box(0,-.911,0,.86,.046,.68,0x5d6a6d)
  const section=[[-.27,-.305],[.27,-.305],[.34,-.235],[.34,.235],
   [.27,.305],[-.27,.305],[-.34,.235],[-.34,-.235]]
  for(let i=0;i<section.length;i++){
   const [x,z]=section[i],[v,w]=section[(i+1)%section.length]
   q.quad([x,y+.4,z],[x,-1.59,z],[v,-1.59,w],[v,y+.4,w],wall,[.61,.91,.96,.69])
  }
  for(const sign of sides){
   close.box(0,y+.49,sign*.307,.55,.109,.012,foot)
   for(let h=y+1.74;h<-1.86;h+=1.63){
    for(const x of [-.18,.18])close.rod([x,h,sign*.3],[x,h,sign*.313],.023,0x54585a)
   }
  }
 }
}

// Diagonal ties between the twin arch ribs. Evaluate the parabola at
// existing transverse members, including the difference in spring levels.
function ties({at,length},width){
 const start=length-123,west=at(start).y,east=at(start+100).y
 const peak=at(start+50).y-1.08
 function node(i,side){
  const t=i/12,p=at(start+100*t)
  const y=peak+(west+(east-west)*t-15.6-peak)*(2*t-1)**2
  return p.local(side*(width*.285-.37),y-p.y-.61,0)
 }
 for(let i=0;i<6;i++)for(const side of sides){
  const a=node(i,side),b=node(i+1,-side)
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  const q=a.local(0,0,0,Math.atan2(dx,dz)-a.yaw)
  const run=Math.hypot(dx,dz)
  q.box(0,dy/2,run/2,.38,.47,Math.hypot(run,dy),cast(0x787c78),0,-Math.atan2(dy,run))
 }
}

// Hardware on the existing folded beam, handrail and baseplate.
function fastenings({at,length},half){
 const pitch=(length-.42)/Math.round((length-.42)/1.9)
 for(let i=0;.21+i*pitch<72;i++){
  for(const s of sides){
   const q=at(.21+i*pitch,s*(half+.33)).near(80)
   q.box(0,1.05,0,.14,.079,.135,0x65747a)
   q.rod([0,1.11,-.096],[0,1.11,.096],.068,galvanised,10)
   q.rod([-s*.104,.62,0],[-s*.154,.62,0],.029,iron,8)
   q.rod([-s*.15,.62,0],[-s*.168,.62,0],.019,0xbfc7c5)
   for(const x of sides)for(const z of sides){
    const u=x*.072,v=z*.077
    q.rod([u,.185,v],[u,.214,v],.018,0x667174)
   }
   if(i%4===1){
    const splice=at(.21+(i+.48)*pitch,s*(half+.33)).near(80)
    splice.rod([0,1.116,-.121],[0,1.104,.121],.065,0x748287,10)
    for(const z of [-.075,.075])splice.rod([0,1.11,z],[-.081*s,1.11,z],.013,galvanised)
   }
  }
 }
}

// Broad fractured ledges at the bridge seat, with small detached pieces
// along the break in slope. Each skirt follows the sloping terrain.
function bank(site,at){
 const rnd=random(1222)
 const shale=[0x706f68,0x646968,0x777870,0x77756d,0x666461]
 function block(x,s,r,d){
  const p=at(s).local(x,0,0)
  const y=site.height(p.x,p.z)
  const q=p.near(r>.75?180:80).local(0,y-p.y,0,.49+rnd()*.4)
  const h=(.24+.27*rnd())*r+.12*d,tilt=.23*rnd()-.115
  const rim=[],base=[],lip=[],split=[],vein=[]
  const n=6+Math.floor(4*rnd()),stone=cast(shale[Math.floor(rnd()*shale.length)])
  const quartz=cast(rnd()<.55?0x928c7b:0x4a4d47)
  for(let i=0;i<n;i++){
   const t=(i+rnd()*.59)*2*Math.PI/n,scale=.64+.44*rnd()
   const a=r*Math.cos(t)*scale,b=-d*Math.sin(t)*scale
   const v=q.local(a,0,b),bottom=site.height(v.x,v.z)-y
   const top=h*(.57+.4*rnd())+.5*bottom+tilt*a
   const seam=top-(.62+.14*rnd())*h
   const inset=.63+.32*rnd()
   base.push([a,Math.min(bottom,0,seam)-.68*h,b])
   split.push([a*.92,seam,b*.92])
   vein.push([a*.96,seam+(.015+.09*rnd())*h,b*.96])
   lip.push([a,top-(.08+.37*rnd())*h,b])
   rim.push([a*inset,top,b*inset])
  }
  const lichen=rnd()<.32?cast(0x777854):stone
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   if(r>.75){
    q.quad(base[i],base[j],split[j],split[i],stone,[.35,.35,.67,.63])
    q.quad(split[i],split[j],vein[j],vein[i],quartz)
    q.quad(vein[i],vein[j],lip[j],lip[i],stone,[.59,.56,.85,.91])
   }else q.quad(base[i],base[j],lip[j],lip[i],stone,[.34,.34,.74,.67])
   q.quad(lip[i],lip[j],rim[j],rim[i],stone,[.71,.8,1,.94])
   q.tri(rim[i],rim[j],[.12*r,h,-.08*d],lichen)
  }
 }
 for(const side of sides){
  for(const [x,s,r,d] of [[6.65,3.65,2.14,1.5],[7.65,5.15,2.2,1.22],
   // Pull the south ledge in under the tree at the top of this break.
   [5.97,6.91,1.66,1.03],[side<0?6.65:8.49,8.25,2.31,1.73],[6.78,10.74,2.12,1.31],
   [5.3,14.21,1.23,.91],[8.32,14.96,1.98,1.57],[5.8,17.16,1.56,1.37],
   [6.33,20.04,1.92,1.18],[5.97,23.18,1.64,1.06]]){
   block(x*side,s+(side<0?rnd()*2:0),r,d)
   block((x+.75)*side,s+1.24,r*1.08,d*.72)
   for(let i=0;i<9;i++){
    const size=.16+rnd()**2*.65
    block(side*Math.max(4+size,x+5*rnd()-2.5),s+3.8*rnd()-1.6,size,size*(.54+.27*rnd()))
   }
  }
 }
}

export function build(site){
 const road=site.roads.find(r=>r.id===619)
 if(!road)return
 const span=survey(site.g,road)
 if(!span)return
 const {at,length}=span
 for(const i of [1,2])trestle(site,at((length-123)*i/3),road.w*.285)
 ties(span,road.w)
 fastenings(span,road.w/2)
 bank(site,at)
}
