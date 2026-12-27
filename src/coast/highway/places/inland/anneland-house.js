import {concrete,wood} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'

const iron=0x343737, zinc=0x717777, trim=0xe4dfd0
const sides=[-1,1]

// A few courses of fieldstone over the exposed downhill foundation.
// The stonework is inspired by farm outbuildings elsewhere on Sandøyna.
function plinth(face,len,height,r){
 const rock=face.finish(concrete,[1.26,0,0],[0,1.13,0])
 const colors=[0x686b68,0x686760,0x908d81,0x85827d,0x797771]
 let y=.008
 for(const h of [.21,.26,.24]){
  let x=-len/2+.012
  while(x<len/2-.02){
   let end=x+.3+r()*.49
   if(end>len/2-.23)end=len/2-.012
   const p=face.local((x+end)/2,y,0)
   if(height(p.x,p.z)<p.y+.08){
    const z=.015+r()*.044,paint=rock(colors[Math.floor(r()*colors.length)])
    const a=[x+.018,y-h+.008,z],b=[end-.057,y-h+.019,z+.011]
    const c=[end-.029,y-.021,z],d=[x+.042,y-.012,z-.01]
    const back=t=>[t[0],t[1],-.081]
    face.quad(a,b,c,d,paint,[.61,.7,1.03,.99])
    face.quad(d,c,back(c),back(d),paint)
    face.quad(b,back(b),back(c),c,paint)
    face.quad(a,d,back(d),back(a),paint)
    face.quad(a,back(a),back(b),b,0x565853)
   }
   x=end
  }
  y-=h
 }
}

// The east door sits uphill of the floor. At the north one the land
// drops away across its width. Fit each sill to the actual ground.
function threshold(face,half,depth,height){
 function ground(x,z){
  const p=face.local(x,0,z)
  return height(p.x,p.z)-face.y
 }
 const lip=Math.max(.05,...sides.map(s=>ground(s*half,.13)+.055))
 const slab=face.finish(concrete,[1.3,0,0],[0,0,1.5])(0x96958d)
 const skirt=([x,y,z])=>[x,Math.min(y,ground(x,z))-.09,z]
 const sill=x=>[x,lip,.035]
 const toe=x=>[x,ground(x,depth)+.038,depth]
 for(let i=0;i<8;i++){
  const x=half*(i/4-1),u=x+half/4
  const a=sill(x),b=toe(x),c=toe(u),d=sill(u)
  face.quad(a,b,c,d,slab,[.63,.95,.95,.63])
  face.quad(b,skirt(b),skirt(c),c,0x777770)
  if(!i)face.quad(a,skirt(a),skirt(b),b,0x76756b)
  if(i===7)face.quad(c,skirt(c),skirt(d),d,0x76756b)
 }
 face.box(0,lip+.022,.099,half*2,.058,.1,iron)
}

// Keep the door openings and transom glass already in houses.js.
function doors(face,width,h,gable,height){
 const close=face.near(80),half=width/2,top=h-.22
 const strip=top*.72+.16
 threshold(face,half+.075,gable?1.9:1.08,height)
 face.box(0,top+.051,.062,width+.24,.112,.12,trim)
 close.box(0,top+.109,.08,width+.31,.033,.19,zinc,0,.12)
 face.box(0,top*.5,.112,.066,top,.063,0x552e22)
 for(const y of [strip-.178,strip+.178])
  close.box(0,y,.113,width*.84+.05,.047,.046,0x543023)
 const panes=gable?2:3
 for(const s of sides){
  face.box(s*(half+.056),top*.5,.066,.108,top,.115,trim)
  for(let j=1;j<=panes;j++)
   close.box(s*half*.84*j/panes,strip,.117,.041,.345,.039,0x572f24)
  for(const y of [.46,top-.435]){
   close.box(s*(half-.28),y,.102,.61,.065,.047,iron)
   const pin=s*(half+.025)
   close.rod([pin,y-.083,.134],[pin,y+.083,.134],.027,iron)
   for(const u of [.09,.29,.53]){
    const x=s*(half-u)
    close.rod([x,y,.122],[x,y,.14],.012,zinc)
   }
  }
  const x=.137*s
  close.box(x,1.17,.1,.067,.28,.045,iron)
  close.rod([x,1.07,.157],[x,1.27,.157],.016,zinc)
  for(const y of [1.07,1.27])close.rod([x,y,.11],[x,y,.158],.016,zinc)
 }
}

function wall(face,len,h,gable,opening){
 const close=face.near(80)
 const board=close.finish(wood,[2.4,0,0],[0,2.4,0])
 for(const s of sides)face.box(s*(len/2-.06),h/2,.026,.155,h,.076,trim)
 // Shallow battens follow the slope to the underside of the gable.
 for(let i=1;i<Math.floor(len/.2);i++){
  const x=i*.2-len/2
  const bottom=opening&&Math.abs(x)<opening/2+.115?h-.1:.022
  const top=h-.04+(gable?.47*(len/2-Math.abs(x)):0)
  if(top-bottom<.13)continue
  close.box(x,(bottom+top)/2,.016,.053,top-bottom,.044,board(i%4===0?0x6c5141:0x785d4b))
 }
 if(!gable)return
 const vent=face.local(0,h+.444,.061)
 vent.box(0,0,0,.76,.52,.068,0x302823)
 for(const s of sides){
  vent.box(s*.392,0,.017,.062,.54,.108,trim)
  vent.box(0,s*.271,.022,.855,.055,.14,trim)
 }
 for(let i=-2;i<=2;i++)vent.near(80).box(0,.093*i,.067,.73,.031,.108,0x917762,0,.53)
}

function roof(frame,w,d,h,height){
 const close=frame.near(80),run=d/2+.34,angle=Math.atan(.47)
 const peak=h+d*.235+.065+.0875/Math.cos(angle)
 // Fold a cap over the existing zinc pans. Their texture has 8 seams
 // in each 2 m repeat, aligned to the centre of the building.
 frame.rod([-w/2-.38,peak,0],[w/2+.38,peak,0],.081,0x535958,10)
 for(const s of sides){
  frame.box(0,peak+.018,.087*s,w+.7,.033,.201,0x606562,0,s*angle)
  for(let i=-14;i<=14;i++)
   close.box(i*.25,peak-.47*run/2+.012,s*run/2,.025,.036,run/Math.cos(angle),zinc,0,s*angle)
  const x=-s*(w/2-.206),z=s*(d/2+.115)
  const foot=frame.local(x,0,z+s*.18)
  const low=height(foot.x,foot.z)-frame.y+.13
  const path=[[x,h-.12,s*run],[x,h-.255,s*run],[x,h-.48,z],[x,low+.15,z],[x,low,z+s*.18]]
  for(let i=1;i<path.length;i++)frame.rod(path[i-1],path[i],.048,iron,8)
  for(const y of [.68,h-.67]){
   close.box(x,y,s*(d/2+.052),.084,.04,.127,zinc)
   close.rod([x,y-.019,z],[x,y+.019,z],.055,zinc,8)
  }
 }
}

// The fittings on this mapped Sandevegen barn are scenic estimates.
export function build({g,buildings,height}){
 const barn=buildings.find(b=>b.id===920043204)
 if(!barn||barn.compact)return
 const {x,y,z,yaw,w,d}=barn
 const frame=g.near(180).local(x,y,z,yaw),h=2.35+w*.107,r=random(barn.id)
 for(let i=0;i<4;i++){
  const gable=i%2,len=gable?d:w
  const face=frame.local(0,0,0,i*Math.PI/2).local(0,0,(gable?w:d)/2)
  const opening=i<2?Math.min(len*.68,4.6):0
  wall(face,len,h,gable,opening)
  if(i)plinth(face.near(80),len,height,r)
  if(opening)doors(face,opening,h,gable,height)
 }
 roof(frame,w,d,h,height)
}
