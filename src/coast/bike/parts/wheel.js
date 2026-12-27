// Axle on X, radial positions in the local up/forward plane. Both rims
// share the same rolling radius used by the drive simulation.
const tau=2*Math.PI
const polar=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)]
const sides=[-1,1]

function lathe(m,profile,color,n=64,angle=0){
 m.surface(profile.map(([x,r])=>Array.from({length:n},(_,i)=>polar(x,r,angle+i*tau/n))),color,true)
}

// Raised V4 RACE lettering. Each stroke follows the taper of the sidewall,
// with its baseline in millimetres along the arc, reading outwards on both sides.
function tyreMark(m,x,angle){
 const point=(u,v)=>{
  const r=.236+.001*v,s=Math.sign(x)
  return polar(x*(1-2*(.252-r))+s*.0008,r,angle+s*(u+.24*v-2)/244)
 }
 function stroke(a,b,c,d,e,f,g,h,color=0xede6ce){
  m.quad(point(a,b),point(c,d),point(e,f),point(g,h),color)
 }
 for(const i of [-70,-61])stroke(i,0,i+6,0,i+10,15,i+4,15,i===-70?0xd7a555:0xed3421)
 // V4
 stroke(-49,15,-43,15,-39,0,-44,0)
 stroke(-40,0,-36,0,-29,15,-35,15)
 stroke(-25,15,-20,15,-26,7,-31,7)
 stroke(-31,7,-14,7,-14,3,-31,3)
 stroke(-21,0,-16,0,-16,13,-21,12)
 // R
 stroke(-8,0,-4,0,-4,15,-8,15)
 stroke(-4,15,3,15,5,12,-4,12)
 stroke(1,12,5,12,5,8,1,8)
 stroke(-4,8,5,8,2,5,-4,5)
 stroke(-3,5,2,5,6,0,1,0)
 // A
 stroke(7,0,12,0,16,15,12,15)
 stroke(16,15,20,15,24,0,19,0)
 stroke(12,6,19,6,19,3,12,3)
 // C and E
 stroke(26,3,30,3,30,12,26,12)
 stroke(26,12,29,15,39,15,39,12)
 stroke(26,3,38,3,38,0,29,0)
 stroke(41,0,45,0,45,15,41,15)
 for(const v of [0,6,12])stroke(45,v,54,v,54,v+3,45,v+3)
 stroke(57,0,69,0,73,15,61,15,0xed3421)
}

function tyre(m,width,front){
 // The alternating long and short sipes are recessed into the crown.
 // Sweep them around the shoulder, keeping the contact patch slick.
 const crown=[[0,.312],[.13,.3115],[.31,.309],[.48,.304],[.66,.296],
  [.81,.285],[.92,.272],[.98,.261],[1,.252]]
 const widths=[[0,0,.005,.009,.012,.013,.012,.006,0],[0,0,0,0,.005,.009,.009,.005,0]]
 for(const s of sides){
  const sweep=t=>t*(s*.048-width*(1.8+2.2*t))
  for(let j=0;j<24;j++){
   const cut=[],groove=widths[j%2],next=widths[1-j%2]
   const block=crown.map(([t,r],i)=>{
    const a=j*tau/24+sweep(t),x=s*t*width,g=groove[i]
    const inset=.0035*g/.013
    cut.push([polar(x,r,a-g),polar(x-s*t*inset,r-inset*(1-t*t),a),polar(x,r,a+g)])
    const arc=tau/24-g-next[i]
    return Array.from({length:5},(_,k)=>polar(x,r,a+g+k*arc/4))
   })
   m.surface(block,0x292b2e)
   for(let i=j%2?4:2;i<cut.length;i++){
    const [a,b,c]=cut[i-1],[d,e,f]=cut[i]
    if(!groove[i-1]){
     m.tri(a,d,e,0x0c0d10);m.tri(a,e,f,0x0c0d10)
    }else if(!groove[i]){
     m.tri(a,d,b,0x0c0d10);m.tri(b,d,c,0x0c0d10)
    }
    else{
     m.quad(a,d,e,b,0x0c0d10)
     m.quad(b,e,f,c,0x0c0d10)
    }
   }
  }
  const x=s*width
  lathe(m,[[x,.252],[x*.966,.235],[x*.9,.228],[x*.78,.221]],0x1c1e22,96,sweep(1))
  lathe(m,[[x*.966,.235],[x*.977,.235],[x*.975,.2335]],0x35373a,96,sweep(1))
  for(const a of [0,Math.PI])tyreMark(m,x,a+(front?1.07:-.81))
 }
}

function rim(m,width,red){
 const lip=width*.82
 const bronze=0xba8343,chamfer=0xecc27a,barrel=0x815630
 lathe(m,[[-lip,.21],[-lip*.6,.207],[-lip*.3,.196],[lip*.3,.196],[lip*.6,.207],[lip,.21]],barrel)
 for(const s of sides){
  const x=s*lip
  lathe(m,[[x,.21],[x*1.04,.212],[x*1.04,.215]],chamfer)
  lathe(m,[[x*1.04,.215],[x*1.04,.218]],red)
  lathe(m,[[x*1.04,.218],[x*1.04,.222],[x,.225],[x*.93,.225]],bronze)
 }
 // Forged Y spokes. Start with a deep central rib and fork into
 // swept, bevelled blades that flare again at the rim.
 for(let i=0;i<5;i++){
  const spoke=(profile,branch)=>{
   const rows=profile.map(([r,offset,w,h])=>{
    const a=i*tau/5+offset*branch-.205*(r/.2)**2
    const p=(x,y)=>polar(x*h,r,a+y*w/r)
    return [p(-1,-.58),p(-.75,-1),p(.75,-1),p(1,-.58),
     p(1,.58),p(.75,1),p(-.75,1),p(-1,.58)]
   })
   for(let k=0;k<8;k++){
    const finish=k%2===0?chamfer:k%4===1?barrel:bronze
    m.surface(rows.map(row=>[row[k],row[(k+1)%8]]),finish)
   }
  }
  spoke([[.03,0,.019,.036],[.062,0,.014,.028],[.087,0,.015,.022],[.10,0,.016,.018]],0)
  for(const s of sides)spoke([[.084,.056,.009,.022],[.106,.092,.009,.018],
   [.141,.189,.008,.013],[.175,.264,.007,width*.285],[.205,.3,.014,width*.46]],s)
 }
 // Valve stem nestled between two spokes.
 m.rod(polar(0,.197,.45),polar(0,.175,.45),.0035,0x9a9ca1,.0035,7)
 m.rod(polar(0,.179,.45),polar(0,.171,.45),.0043,0x1c2025,.0043,7)
}

// One annulus cell per drilled hole. The two braking faces and the
// inner bore share their edges, so the open holes work from either side.
function disc(m,x,outer){
 const inner=outer-.03,n=outer>.12?24:18
 const edge=0x65686b
 const outline=[[0,0],[.5,0],[1,0],[1,.5],[1,1],[.5,1],[0,1],[0,.5]]
 for(let row=0;row<2;row++)for(let i=0;i<n;i++){
  const a=i*tau/n,r=inner+.015*row,bore=row?.0035:.003
  const rim=[],hole=[]
  const ac=a+(.5+(row?.13:-.13))*tau/n
  for(let j=0;j<8;j++){
   const t=(j-3)*tau/8,u=Math.cos(t),v=Math.sin(t)
   const y=r+.0075
   const [da,dr]=outline[j]
   rim.push([r+dr*.015,a+da*tau/n])
   hole.push([y+v*bore,ac+u*bore/y])
  }
  for(let j=0;j<8;j++){
   const k=(j+1)%8
   const p=(point,side)=>polar(x+.0025*side,...point)
   for(const s of sides)m.quad(p(rim[j],s),p(rim[k],s),p(hole[k],s),p(hole[j],s),row?0xc1c5c7:0xa9afb4)
   m.quad(p(hole[j],-1),p(hole[k],-1),p(hole[k],1),p(hole[j],1),edge)
   if((!row&&j<2)||(row&&j>=4&&j<6))
    m.quad(p(rim[j],-1),p(rim[k],-1),p(rim[k],1),p(rim[j],1),edge)
  }
 }
}

function sprocket(m,x){
 lathe(m,[[x-.0045,.068],[x-.0045,.084],[x+.0045,.084],[x+.0045,.068],[x-.0045,.068]],0xb28f54,72)
 for(let i=0;i<36;i++){
  const a=i*tau/36
  const tooth=s=>[[.084,-.077],[.089,-.032],[.089,.032],[.084,.077]].map(([r,t])=>polar(x+s*.0045,r,a+t))
  const left=tooth(-1),right=tooth(1)
  m.quad(...left,0xc6a76b);m.quad(...right,0xc6a76b)
  for(let k=0;k<3;k++)m.quad(left[k],left[k+1],right[k+1],right[k],0x8e7245)
 }
}

function carrier(m,x,outer,chain){
 const r=outer-(chain?.018:.028),count=chain?6:8
 const dir=Math.sign(x)
 for(let i=0;i<count;i++){
  const a=i*tau/count
  const blade=s=>[polar(x+s*.005,.034,a-.54),polar(x+s*.005,.034,a+.16),
   polar(x+s*.003,r,a+.07),polar(x+s*.003,r,a-.09)]
  const left=blade(-1),right=blade(1),color=chain?0x92754d:0x21252b
  m.quad(...left,color);m.quad(...right,color)
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   m.quad(left[j],left[k],right[k],right[j],0x474b50)
  }
  const pin=polar(x,r,a)
  const cap=d=>[pin[0]+d*dir,pin[1],pin[2]]
  m.rod(cap(-.004),cap(.004),.009,chain?0x676a6d:0xe8b75d,.008,10)
  m.rod(cap(.004),cap(.005),.0045,chain?0xb7b6b7:0x17191d,.0045,6)
 }
}

export function wheel({batch,paint},front){
 const metal=batch('metal'),width=front?.065:.096
 tyre(batch('matte'),width,front)
 rim(metal,width,paint.red)
 const left=front?-.067:-.118,right=front?.067:.087
 metal.rod([left,0,0],[right,0,0],.039,0x3c424b,.039,24)
 for(const x of [left,right]){
  const chain=!front&&x<0,s=Math.sign(x),r=front?.155:chain?.089:.114
  metal.rod([x-.006*s,0,0],[x+.003*s,0,0],.042,0x252b33,.042,24)
  metal.rod([x+.003*s,0,0],[x+.007*s,0,0],.026,0x72787c,.022,20)
  if(chain)sprocket(metal,x)
  else disc(metal,x,r)
  carrier(metal,x,r,chain)
 }
}
