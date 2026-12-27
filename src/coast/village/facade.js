import {glass} from './finishes.js'

// Interpreted openings for the surveyed house envelopes. All four faces
// use the same right-handed wall frame, with positive z pointing outside.
const panes=[0x243035,0x202a32,0x455051,0x292f31,0x373e3a,0x454444]
const doors=[0x475858,0x7a4233,0x48525a,0x526052,0x72543d]

function panel(g,x,y,z,w,h,colour,lo=1,hi=1){
  const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2
  g.quad([a,c,z],[b,c,z],[b,d,z],[a,d,z],colour,[lo,lo,hi,hi])
}

// Mitred casing, with the glazing set back from the lip. Adjacent faces
// meet at shared edges to keep the window legible from across the fjord.
function casing(g,outer,inner,trim){
  const near=g.near(90)
  for(let i=0;i<outer.length;i++){
    const j=(i+1)%outer.length,a=outer[i],b=outer[j]
    const reveal=i===2?.42:i===0?.83:.68
    g.quad([...a,.106],[...b,.106],[...inner[j],.072],[...inner[i],.072],trim,
      [1,1,reveal,reveal])
    near.quad([...a,0],[...b,0],[...b,.106],[...a,.106],trim,[.5,.5,.91,.91])
  }
}

function rectangle(w,h){
  return [[-w/2,0],[w/2,0],[w/2,h],[-w/2,h]]
}

function opening(g,s,x,y,w,h,seed,door=false){
  const frame=g.local(x,y,0)
  const edge=s.modern?.068:.094
  const width=w-edge*2,height=h-edge*2
  casing(frame,rectangle(w,h),rectangle(width,height).map(([a,b])=>[a,b+edge]),s.trim)
  const near=frame.near(90),mid=frame.near(210)
  const pane=glass(panes[seed%panes.length])
  if(door){
    const paint=s.modern?0x775c46:doors[s.id%doors.length]
    panel(frame,0,h/2,.072,width,height,paint,.65,.94)
    const sw=s.modern?.24:.58,sh=s.modern?1.46:.64
    const dx=s.modern?-.165:0,dy=s.modern?1.1:1.49
    panel(mid,dx,dy,.105,sw,sh,pane,.81,1.32)
    panel(near,dx,dy+sh*.32,.12,sw,.034,s.trim)
    // Flush escutcheon and straight pull.
    near.box(.334,1.04,.09,.068,.21,.032,0x424646)
    near.box(.334,1.04,.127,.036,.15,.049,0xb0ada0)
    near.box(0,.036,.116,w+.035,.06,.16,0x707474)
    for(let k=0;k<4;k++){
      const seam=width*((k+1)/5-.5),top=s.modern?.34:1.07
      panel(near,seam,(top+.12)/2,.081,.011,top-.12,0x362f28)
    }
    // Wall light with a pressed-metal cap.
    near.box(.795,1.82,.078,.153,.25,.116,0x383e3e)
    near.box(.795,1.8,.146,.124,.153,.064,0xcec6ac)
    near.box(.795,1.9,.14,.18,.045,.152,0x50504a)
    return
  }

  // The upper portion catches sky while the lower portion reflects land.
  const split=edge+height*(s.modern?.63:.7)
  const cap=glass(seed%2?0x45525a:0x3a4951)
  panel(frame,0,(edge+split)/2,.072,width,split-edge,pane,.65,1.11)
  panel(frame,0,(h-edge+split)/2,.072,width,h-edge-split,cap,1.1,.46)
  const count=width>2.3?3:width>(s.modern?1.63:.91)?2:1
  for(let j=1;j<count;j++){
    const offset=width*(j/count-.5)
    panel(mid,offset,h/2,.114,.054,height,s.trim)
  }
  if(!s.modern&&height>.96&&s.id%3!==1){
    panel(mid,0,split,.114,width,.047,s.trim)
    if(s.id%3===0)panel(near,0,edge+height*.34,.114,width,.032,s.trim)
  }
  if(seed%5===2&&height>.8){
    // A partly drawn shade behind the sash.
    panel(mid,0,h-edge-height*.105,.088,width,height*.21,0x939084,1,.56)
    panel(near,0,h-edge-height*.21,.097,width,.014,0x5e635f)
  }
  // Projecting metal sill, folded down at its outer edge.
  const a=-w/2-.035,b=-a
  near.quad([a,.04,.08],[a,.018,.175],[b,.018,.175],[b,.04,.08],0x868683)
  near.quad([a,-.01,.175],[b,-.01,.175],[b,.018,.175],[a,.018,.175],0x656767)
}

function gable(g,s,seed){
  if(s.modern){
    // Paired clerestories follow the actual roof slope.
    for(const side of [-1,1]){
      const half=s.d*.265,high=s.rise-.55
      const low=high-half*2*s.rise/s.d
      const pane=g.local(0,s.h+.18,0)
      const outline=[[.025,0],[half,0],[half,low],[.025,high]]
      const inset=[[.084,.061],[half-.062,.061],[half-.062,low-.046],[.084,high-.088]]
      for(const p of [outline,inset]){
        for(const a of p)a[0]*=side
        if(side<0)p.reverse()
      }
      casing(pane,outline,inset,s.trim)
      const [a,b,c,d]=inset.map(p=>[...p,.072])
      pane.quad(a,b,c,d,glass(0x3d4950),[1,1,.49,.49])
    }
  }else if(s.rise>2){
    const twin=s.rise>2.65&&s.d>8
    for(const x of twin?[-.89,.89]:[0]){
      opening(g,s,x,s.h+.25,1.03,Math.min(1.3,s.rise*.51),seed)
    }
  }
}

function wall(v,s,g,side){
  const front=side===0,end=side%2===1
  const span=end?s.d:s.w
  const bays=Math.max(end?1:3,Math.min(6,Math.round((span-.86)/(end?3.68:3.04))))
  const pitch=(span-.86)/bays
  const entry=Math.floor(bays/2)-(bays%2||s.id%2?0:1)
  for(let i=0;i<bays;i++){
    const x=pitch*(i-(bays-1)/2)
    for(let level=0;level<s.levels;level++){
      const seed=s.id*13+17*i+side*31+level*7
      const door=front&&level===0&&i===entry
      if(door){
        s.doorX=x
        opening(g,s,x,.005,1.096,2.18,seed,true)
        continue
      }
      const tall=front&&s.modern&&level===0
      const high=!front&&!level&&(i===0||i===bays-1)&&seed%3===0
      const sill=high?1.52:tall?.16:s.modern?.67:.81
      const width=tall?pitch-.25:high?1.06:s.modern?1.75:s.kind==='farm'?1.21:1.48
      const head=s.modern?2.325:2.185
      opening(g,s,x,sill+level*s.h/s.levels,Math.min(width,pitch-.33),head-sill,seed)
    }
    if(front&&s.y-s.low>2.8&&i!==entry){
      // Only show a basement light if the concrete plinth is exposed.
      const c=Math.cos(s.yaw),a=Math.sin(s.yaw),z=s.d/2+.12
      const clear=[x-.75,x,x+.75].every(u=>s.y-v.height(s.x+u*c+z*a,s.z-u*a+z*c)>2)
      if(clear)opening(g.local(0,0,-.09),s,x,-1.56,1.28,.87,s.id+i)
    }
  }
  if(end)gable(g,s,s.id*7+side)
}

export function facade(v){
  for(const s of v.sites){
    if(s.kind!=='house'&&s.kind!=='cabin'&&s.kind!=='farm')continue
    const home=v.g.local(s.x,s.y,s.z,s.yaw)
    wall(v,s,home.local(0,0,s.d/2),0)
    wall(v,s,home.local(s.w/2,0,0,Math.PI/2),1)
    wall(v,s,home.local(0,0,-s.d/2,Math.PI),2)
    wall(v,s,home.local(-s.w/2,0,0,-Math.PI/2),3)
  }
}
