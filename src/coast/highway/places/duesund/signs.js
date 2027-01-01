// Statens vegvesen, NVDB skiltplate 96. Survey positions in metres east
// and south of the village origin. Face normals point back at the ferry.
const white='#f7f5e8', ink='#171918'
export function distancePanel(c,w,label,km){
 const route=!km
 c.fillStyle=route?'#ffb52c':'#ffca39'
 c.fillRect(-1,-1,w+2,102)
 c.strokeStyle=ink
 c.lineWidth=route?1.9:3.6
 const pad=route?2.7:5
 c.beginPath();c.roundRect(pad,pad,w-2*pad,100-2*pad,route?3:6);c.stroke()
 function row(t,n,y,size){
  c.fillStyle=ink;c.font=size+'px Arial, sans-serif'
  c.textBaseline='middle';c.textAlign='left'
  c.fillText(t,pad+size*.39,y,w-size*2.8)
  c.textAlign='right'
  c.fillText(n,w-pad-size*.39,y)
 }
 if(!route){row(label,km,53,51);return}
 c.fillStyle='#d68d1a'
 for(const y of [37,68])c.fillRect(4,y,w-8,.42)
 for(const [x,b,number] of [[w/2-51,46,'570'],[w/2+1,51,'E 39']]){
  const green=number!=='570'
  c.fillStyle=green?'#057044':white
  c.beginPath();c.roundRect(x,9,b,27,1.5);c.fill()
  c.lineWidth=1;c.strokeStyle=green?white:ink
  if(green)c.setLineDash([3,4])
  c.stroke()
  c.fillStyle=green?white:ink;c.font='20px Arial, sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillText(number,x+b/2,23.6,b-5)
 }
 row('Førde','103',54,22.5)
 row('Oppedal','39',83,22.5)
}

export function duesundSigns(g,height,sheet){
 const steel=0x91999c
 function post(x,z,yaw,rise,legs){
  const f=g.near(850).local(x,height(x,z)+rise,z,yaw)
  for(const u of legs){
   const p=f.local(u,0,-.09)
   const low=height(p.x,p.z)-p.y-.24
   if(legs.length===1&&rise>2){
    p.box(0,low/2+.24,0,.194,.48-low,.11,steel)
    for(const k of [-1,1])p.box(.095*k,low/2+.24,.04,.018,.48-low,.104,0xb0b5b5)
   }else p.rod([0,low,0],[0,legs.length===1?-.24:.49,0],.042,steel,8)
  }
  return f
 }
 function plate(f,w,h,y,type,label,ref){
  f.box(0,y,0,w,h,.034,steel)
  f.near(130).box(0,y,-.035,w*.95,.05,.035,0x6f7678)
  sheet?.face(f,w,h,y,type,label,ref)
 }
 // FV570 S5D1 m147, 1023832971 at 60.80851870 N, 5.30716211 E.
 const first=post(266.49,48.50,1.045,2.11,[0])
 plate(first,2.28,1.50,0,'distance','Førde')
 // NVDB 82622885 and 82622882 share the same three supports at m1421.
 const second=post(309.49,-1095.60,-.345,1.85,[-1.04,0,1.04])
 plate(second,2.27,.531,.28,'distance','Rutledal','42')
 plate(second,2.27,.531,-.28,'distance','Leversund','30')
 // The farm turnoff ends the 60 zone. The reverse panels start it.
 for(const [x,z,right] of [[240.60,-903.50,true],[230.31,-906.20,false]]){
  const frame=post(x,z,-.331,1.96,[0])
  frame.rod([0,0,-.018],[0,0,.018],.36,steel,32)
  sheet?.face(frame,.72,.72,0,'end60','60')
  sheet?.face(frame.local(0,0,0,Math.PI),.72,.72,0,'speed','60')
  if(right)priority(frame,plate)
 }
 // Keep the small quay stack clear of the simulated rock cut behind the loop.
 const quay=post(331.8,91.85,.73,1.98,[0])
 quay.rod([0,0,-.018],[0,0,.018],.32,steel,32)
 sheet?.face(quay,.64,.64,0,'speed','50')
 priority(quay,plate)
}

function priority(frame,plate){
 for(const [w,z,color] of [[.51,0,0x252925],[.478,.015,0xf2f0e3],[.36,.03,0xffc438]]){
  frame.box(0,-.79,z,w,w,.022,color,0,0,Math.PI/4)
 }
 plate(frame,.60,.283,-1.36,'county','570')
}
