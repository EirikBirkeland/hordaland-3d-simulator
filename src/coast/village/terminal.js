import {wood,tiles} from './finishes.js'
import {busShelter} from './bus-shelter.js'

// The mapped quay building has two staggered footprints. Both ridges
// run parallel to the slip, with the green door facing the vehicle lanes.
const landing=2.34
const blue=0x507994, trim=0xe6e4da, iron=0x354044, rail=0x345570

function block(v,frame,u,f,w,d,top){
  const {x,z,yaw}=frame.local(u,0,f)
  v.ctx.blocks.push({x,z,w,d,yaw,bottom:landing-.12,top:landing+top})
}

// The apron meets the sloping east footway of the ferry road. Both the
// concrete panels and the walking surface use the same fall toward the drain.
function forecourt(v){
  const [[x,z],[tx,tz]]=v.source[114].points
  const yaw=Math.atan2(x-tx,z-tz)
  const g=v.g.local(x,0,z,yaw)
  const west=5.09, joint=7.75, east=15.35, start=-23.75,end=-12.85
  const slope=(u,f)=>{
    const sidewalk=1.55+.052-f*.80/28.32
    return landing+(sidewalk-landing)*Math.max(0,(joint-u)/(joint-west))
  }
  const at=(u,f)=>[u,slope(u,f),f]
  for(const [l,r,n] of [[west,joint,2],[joint,east,6]]){
    const center=g.local((l+r)/2,0,(start+end)/2)
    const deck={x:center.x,z:center.z,y:landing,yaw,w:r-l,d:end-start}
    if(l===west)deck.height=(xx,zz)=>slope((xx-x)*g.c-(zz-z)*g.s,(xx-x)*g.s+(zz-z)*g.c)
    v.ctx.decks.push(deck)
    const du=(r-l)/n,df=(end-start)/9
    for(let i=0;i<n;i++)for(let j=0;j<9;j++){
      const u=l+du*i,f=start+j*df
      const pigment=[0x858379,0x868479,0x878579,0x85847a][(i*i+j*7+i*j)%4]
      g.quad(at(u,f),at(u,f+df),at(u+du,f+df),at(u+du,f),pigment)
    }
    for(const f of [start,end]){
      g.quad(at(l,f),at(r,f),[r,.65,f],[l,.65,f],0x706e66)
    }
  }
  for(const u of [west,east])g.quad(at(u,start),at(u,end),[u,.65,end],[u,.65,start],0x777670)
  const close=g.near(90)
  // Grated storm drain, cast edging, and a short kerb along the seawall.
  close.box(8.45,landing+.004,-19.8,.21,.009,1.35,iron)
  for(let j=0;j<22;j++)close.box(8.45,landing+.011,-20.43+j*.06,.2,.012,.025,0x747978)
  for(let j=0;j<5;j++)g.box(8.55+j*1.27,landing+.052,end-.09,1.26,.104,.175,0xb5b2a6)
}

function hut(v,id,yaw,a,b,floor,eave){
  const [[x,z],,[u,t]]=v.source[id].points
  const g=v.g.local((x+u)/2,landing,(z+t)/2,yaw)
  const pitch=.76,run=b+.30,ridge=eave+b*pitch
  const span=Math.hypot(run,run*pitch),angle=Math.atan(pitch)
  block(v,g,0,0,2*a,2*b,ridge)
  g.shadow(0,.015,0,2*a+.85,2*b+.89,.54)
  const close=g.near(120)
  for(const s of [-1,1]){
    g.box(0,floor-.09,s*(b-.14),2*a,.18,.18,0x463e35)
    for(const x of [0,a-.17,.5*a,-.5*a,.17-a]){
      g.box(x,(floor-.24)/2,s*(b-.17),.15,floor+.04,.16,0x8a887e)
    }
  }
  g.box(0,(floor+eave)/2,0,2*a,eave-floor,2*b,g.finish(wood,[0,3.2,0],[2,0,2])(blue))
  for(const side of [-1,1]){
    const end=g.local(side*a,0,0,side*Math.PI/2)
    end.tri([-b,eave,0],[b,eave,0],[0,ridge,0],end.finish(wood,[0,3.2,0],[2,0,0])(blue))
    // Return the painted lap siding around the gable, shortening
    // the last boards with the roof pitch. Leave the door reveal clear.
    const wall=g.local(0,0,side*b,side===1?0:Math.PI)
    const lines=wall.near(78),rake=end.near(78)
    const count=Math.round((eave-floor)/.146)
    for(let j=1;j<(ridge-floor)/((eave-floor)/count);j++){
      const h=floor+j*(eave-floor)/count
      const w=b-.04-Math.max(0,h-eave)/pitch
      if(w>.03)rake.box(0,h,.007,2*w,.016,.017,0x35586f)
      if(h>=eave)continue
      if(id===50&&side>0){
        lines.box((-a-.99)/2,h,.007,a-1.1,.016,.017,0x35586f)
        lines.box((a+.05)/2,h,.007,a-.16,.016,.017,0x35586f)
      }else lines.box(0,h,.007,2*a-.21,.016,.017,0x35586f)
    }
    wall.box(0,floor+.052,.016,2*a-.18,.104,.04,0x3b6178)
    end.box(0,floor+.052,.016,2*b-.18,.104,.04,0x3b6178)
    const pipe=side*(a-.19),top=eave-.245
    lines.rod([pipe,top,.30],[pipe,top-.21,.08],.043,iron,8)
    lines.rod([pipe,top-.21,.08],[pipe,floor+.04,.08],.043,iron,8)
    lines.rod([pipe,floor+.04,.08],[pipe,floor-.04,.17],.043,iron,8)
    for(const h of [floor+.25,top-.35])lines.box(pipe,h,.055,.105,.039,.14,0x647786)
    const y=ridge-run*pitch/2+.033,z=side*run/2
    const roof=g.finish(tiles,[3.5,0,0],[0,-1.5*pitch,side*1.5])(0x46494d)
    g.box(0,y,z,2*a+.59,.118,span+.04,roof,0,side*angle)
    for(const k of [-1,1]){
      g.box(k*(a+.31),y,z,.064,.191,span+.13,trim,0,side*angle)
      g.box(k*(a-.048),(floor+eave)/2,side*(b-.048),.126,eave-floor,.126,trim)
    }
    close.rod([-a-.28,eave-.23,side*run],[a+.28,eave-.23,side*run],.058,iron,8)
  }
  g.box(0,ridge+.079,0,2*a+.67,.061,.136,0x3c4043)
  return g.local(0,0,b)
}

function entrance(v,g){
  g.box(0,1.66,.031,1.10,2.18,.082,trim)
  g.box(0,1.62,.081,.92,2.07,.028,0x243926)
  const n=g.near(95)
  n.rod([-.375,1.54,.09],[-.375,1.54,.164],.034,0x90948b)
  n.rod([-.375,1.54,.164],[-.239,1.54,.164],.017,0xbdbeb5)
  n.box(-.68,2.48,.085,.083,.214,.13,iron)
  n.box(-.68,2.51,.146,.071,.115,.046,0xece0b4)
  for(const x of [-.48,.48])n.box(x,1.62,.097,.064,2.14,.068,0xf6f4e9)
  for(let k=-4;k<=4;k++)n.box(k*.094,1.63,.098,.012,2.018,.009,0x192d26)
  n.box(0,2.766,.092,1.23,.057,.24,0x515756)
  n.box(0,.614,.094,1.082,.062,.22,0xabb0ad)
  // Three treads descend to the left from the raised doorway.
  for(let i=0;i<4;i++){
    const x=i?-.46-.286*i:0,w=i?.28:1.21,y=.58-.145*i
    g.box(x,y-.04,.51,w,.08,1.01,0x69665c)
    for(let j=0;j<5;j++)n.box(x,y+.002,.114+j*.198,w,.012,.185,0x938471)
    const step=g.local(x,y,.51)
    v.ctx.decks.push({x:step.x,z:step.z,w,d:1.01,yaw:g.yaw,y:step.y})
    for(const z of [.094,.95])g.box(x,(y-.08)/2,z,.082,y-.08,.081,rail)
  }
  for(const x of [-1.43,-.585,.566]){
    const y=x<-1?.14:.58
    g.box(x,(y+.84)/2,.95,.076,y+.84,.075,rail)
  }
  for(const y of [1.02,1.42]){
    g.box(0,y,.95,1.22,.075,.079,rail)
    g.box(-1.02,y-.22,.95,.988,.075,.079,rail,0,0,.473)
  }
}

export function terminal(v){
  forecourt(v)
  const [[x,z],,,[u,t]]=v.source[50].points
  const yaw=Math.atan2(t-z,x-u)
  const main=hut(v,50,yaw,4.26,1.11,.53,2.97)
  entrance(v,main.local(-.47,0,0))
  const small=hut(v,109,yaw,1.39,1.53,.17,2.41).near(90)
  small.box(.35,1.51,.053,.163,.24,.107,iron)
  small.rod([.35,1.52,.102],[.35,1.48,.22],.076,0x284f84,10)
  small.box(.85,.45,.12,.56,.90,.249,0x898e8d)
  small.rod([.35,1.48,.21],[.72,.87,.25],.017,iron)
  busShelter(v)
}
