import {wood,zinc,glass as glazing} from './finishes.js'
import {foundation,siding,grade} from './siding.js'

// Mapped farm outbuildings, workshops and distribution cabinets. The
// dimensions and uses come from survey.js; the finishes are inferred.
const shadow=0x303739, metal=0x747c7d, glass=glazing(0x28353c)
const types=new Set(['garage','garages','shed','barn','warehouse','industrial','service'])

function tint(c,k){
  const f=n=>Math.min(255,Math.round((n&255)*k))
  return (f(c>>16)<<16)|(f(c>>8)<<8)|f(c)
}

// Plane parallel to the facade in the current frame.
function panel(g,x,y,z,w,h,c,lo=1,hi=1){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
  g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],c,[lo,lo,hi,hi])
}

// Keep loading doors at the uphill end of a bench. The remaining step
// down to the yard is spanned by a short tapered concrete threshold.
function apron(v,g,x,w,bank=false){
  const c=Math.cos(g.yaw),s=Math.sin(g.yaw)
  const x0=g.x+c*x,z0=g.z-s*x
  const at=(u,f)=>v.height(x0+c*u+s*f,z0-s*u+c*f)-g.y
  const drop=bank?-Math.min(at(-w/2,1),at(w/2,1)):-at(0,1)
  const d=Math.max(1.12,Math.min(bank?4.8:2.6,drop*3.6))
  const toe=u=>Math.min(.04,Math.max(-.35*d,at(bank?u:0,d)+.04))
  let left=toe(-w/2),right=toe(w/2)
  if(bank){
    // A local crest can break through even when both corners clear it.
    let lift=0
    for(let i=1;i<8;i++){
      const u=i/8
      lift=Math.max(lift,at((u-.5)*w,d)+.015-(left*(1-u)+right*u))
    }
    left+=lift
    right+=lift
  }
  const bottom=Math.min(left,right,at(-w/2,d),at(w/2,d),at(-w/2,0),at(w/2,0))-.3
  const l=x-w/2,r=x+w/2
  g.quad([l,0,-.03],[l,left,d],[r,right,d],[r,0,-.03],0x999992,[.74,1,1,.74])
  for(const [side,to] of [[l,left],[r,right]]){
    g.quad([side,0,-.03],[side,to,d],[side,bottom,d],[side,bottom,-.03],0x70716d)
  }
  g.quad([l,bottom,d],[r,bottom,d],[r,right,d],[l,left,d],0x76756f)
  // Follow the rendered diagonal where the two corners differ in height.
  v.ctx.decks.push({x:x0+s*d/2,z:z0+c*d/2,w,d,yaw:g.yaw,y:g.y+right/2,
    height:(px,pz)=>{
      const u=.5+((px-x0)*c-(pz-z0)*s)/w,f=((px-x0)*s+(pz-z0)*c)/d
      return g.y+right*f+(left-right)*Math.max(0,f-u)
    }})
}

function shell(v,g,s,steel){
  const {w,d,h,rise,roof,trim}=s
  const wall=s.kind==='barn'?tint(s.wall,.9+.022*((s.id*3)%7)):s.wall
  const mid=g.near(210),near=g.near(90)
  const plinth=steel?.5:.18
  g.footing(v.ctx.terrain,w,d)
  for(const sign of [-1,1]){
    for(const end of [-1,1]){
      mid.box(sign*w/2,(h+plinth)/2,end*d/2,.112,h-plinth,.112,trim)
    }
    for(const side of [false,true]){
      const span=side?d:w,depth=(side?w:d)/2
      const f=side?g.local(sign*depth,0,0,sign*Math.PI/2):g.local(0,0,sign*depth,sign<0?Math.PI:0)
      const n=Math.round(span/(steel?.57:.24))
      const period=steel?8:24
      const paint=f.finish(steel?zinc:wood,[period*span/n,0,0,n/(period*2)],[0,4.4,0,s.id*.27])
      foundation(v,f,s,span/2,plinth,.028,steel?0x97938c:0x8a877c)
      siding(f,span/2,plinth,h,side?rise:0,paint(wall))
      const close=f.near(90)
      for(let i=1;i<n;i++){
        const u=(i/n-.5)*span
        const top=h+(side?rise*(1-2*Math.abs(u)/d):0)
        panel(close,u,(top+plinth)/2,.011,steel?.025:.019,top-plinth,tint(wall,steel?.86:.78))
      }
      if(s.kind==='barn'&&(side||sign<0))cellar(v,f,span)
    }
  }
  const projection=steel?.30:.34
  const pitch=Math.atan2(rise,d/2)
  const half=d/2+projection, length=half/Math.cos(pitch)
  const y=h+rise-half*rise/d+.057/Math.cos(pitch)
  const eave=h-projection*2*rise/d
  const span=w+projection*1.6
  for(const sign of [-1,1]){
    const z=sign*half/2, tilt=pitch*sign
    const ribs=Math.round(span/(steel?.91:.55))
    const pan=g.finish(zinc,[8*span/ribs,0,0,ribs/16],[0,0,sign*4.3*Math.cos(pitch)])
    g.box(0,y,z,span,.12,length,pan(tint(roof,.91+.015*(s.id%11))),0,tilt)
    g.box(0,eave,sign*half,span+.08,.16,.086,tint(roof,.73))
    for(const end of [-1,1]){
      g.box(end*span/2,y-.024,z,.09,.186,length+.04,steel?metal:trim,0,tilt)
    }
    for(let i=1;i<ribs;i++){
      const x=span*(i/ribs-.5)
      const a=h+rise+.129/Math.cos(pitch),b=eave+.129/Math.cos(pitch)
      near.quad([x-.018,a,0],[x+.018,a,0],[x+.018,b,2*z],[x-.018,b,2*z],tint(roof,1.19))
    }
    const q=(w/2-.16)*sign
    const f=sign*(d/2+.07)
    const foot=Math.min(.13,grade(v,g,q,f)+.09)
    mid.rod([q,eave,sign*half],[q,eave-.27,f],.048,metal)
    mid.rod([q,eave-.27,f],[q,foot,f],.048,metal)
  }
  g.box(0,h+rise+.129,0,span+.09,.075,.238,tint(roof,1.2))
  if(s.kind==='barn'&&w>12){
    // Louvered ridge vents on the longer livestock sheds.
    for(const x of [-w*.24,w*.24]){
      g.box(x,h+rise+.26,0,.84,.72,.69,shadow)
      g.box(x,h+rise+.64,0,1.08,.11,.94,tint(roof,1.23))
      for(let i=0;i<3;i++)mid.box(x,h+rise+.21+i*.132,0,.9,.048,.76,metal)
    }
  }
}

function light(g,x,y,w,h,trim,n=2){
  // Cut the centre out of the trim. Two planes a few millimetres apart
  // compete for the same depth samples when seen across the sound.
  for(const side of [-1,1]){
    panel(g,x+side*(w+.075)/2,y,.094,.075,h,trim,.73,1)
    panel(g,x,y+side*(h+.075)/2,.094,w+.15,.075,trim)
  }
  panel(g,x,y,.086,w,h,glass,.81,1.25)
  const near=g.near(90)
  panel(near,x,y+.22*h,.093,w,.43*h,glazing(0x45545a),1.16,.6)
  for(let i=1;i<n;i++)panel(g.near(210),x+w*(i/n-.5),y,.105,.045,h,trim)
  near.box(x,y-.5*h-.05,.094,w+.20,.045,.19,metal)
}

function shutter(g,x,w,h,trim,paint,glazed){
  const mid=g.near(210),near=g.near(90)
  panel(g,x,h/2+.052,.031,w+.24,h+.104,trim)
  panel(g,x,h/2,.048,w+.074,h,shadow)
  panel(g,x,h/2,.064,w,h-.10,paint,.58,1)
  const n=Math.round(h/.46)
  for(let i=1;i<n;i++){
    panel(mid,x,h*i/n,.074,w,.023,tint(paint,.63))
  }
  if(glazed){
    const count=Math.max(2,Math.round(w/.86))
    const z=h*(n-1.5)/n
    for(let i=0;i<count;i++){
      const q=x+w*((i+.5)/count-.5)
      panel(mid,q,z,.083,w/count-.13,.29,shadow)
      panel(near,q,z+.014,.093,w/count-.19,.20,0x61717a)
    }
  }
  near.box(x,.51,.094,.22,.044,.078,shadow)
  near.box(x,h+.12,.11,w+.26,.07,.22,metal)
}

// Timber paired doors with diagonal braces and strap hinges.
function timberDoor(g,x,w,h,trim,paint){
  const boards=g.finish(wood,[3.6,0,0],[0,3.7,0])
  panel(g,x,h/2+.05,.039,w+.21,h+.10,trim)
  panel(g,x,h/2,.056,w+.055,h,shadow)
  for(const sign of [-1,1]){
    const u=x+sign*w/4,mid=g.near(210),near=g.near(90)
    panel(g,u,h/2,.068,w/2-.022,h-.09,boards(paint),.64,1)
    for(const y of [.23,h-.23]){
      panel(mid,u,y,.084,w/2-.022,.115,tint(paint,1.29))
      near.box(u+sign*(w/4-.15),y,.102,.36,.056,.035,shadow)
    }
    const t=x+sign*(w/2-.06),b=x+sign*.06
    mid.quad([t,.24,.085],[t,.40,.085],[b,h-.24,.085],[b,h-.4,.085],tint(paint,1.22))
  }
}

// Exposed downhill walls can contain a second working level. Only put
// doors where a full-height opening clears the slope across its width.
function cellar(v,g,span){
  const face=g.local(0,0,-.028)
  const n=Math.max(1,Math.round(span/3.95))
  for(let i=0;i<n;i++){
    const x=span*((i+.5)/n-.5)
    const at=u=>grade(v,g,x+u,.18)
    const y=Math.max(at(-1.35),at(0),at(1.35))
    if(i===(n-1)/2&&span>9&&y< -3.17){
      timberDoor(face.local(0,y-.03,0),x,2.82,2.79,0x837c6d,0x4b5048)
    }else if(y< -1.72){
      light(face,x,-.79,1.32,.73,0xb5b2a3)
    }
  }
}

function timber(v,g,s){
  const {w,d,h,wall,trim,kind,id}=s
  const barn=kind==='barn', garage=kind==='garage'
  // On shallow footprints put the vehicle entrance on a gable end.
  const end=garage&&d<4.8
  const front=g.local(0,0,d/2)
  const right=g.local(w/2,0,0,Math.PI/2)
  const door=end?right:front
  const span=end?d:w
  if(garage){
    const count=span>6.2&&![48,81,86].includes(id)?2:1
    const width=Math.min((span-.47-(count-1)*.34)/count,3.28)
    for(let i=0;i<count;i++){
      shutter(door,(i-(count-1)*.5)*(width+.34),width,2.23,trim,
        id%3===0?0x666961:0xc1c1b7,id%2===1)
    }
    apron(v,door,0,count*(width+.34))
  }else{
    const width=Math.min(span-.68,barn?3.6:1.65)
    timberDoor(door,0,width,barn?3.42:2.18,trim,tint(wall,.71))
    apron(v,door,0,width+.42)
  }
  const side=end?front:right, length=end?w:d
  const count=length>7?2:1
  for(let i=0;i<count;i++){
    light(side,(i-(count-1)*.5)*2.75,barn?2.2:1.55,1.04,barn?.86:.64,trim)
  }
  if(barn){
    const left=g.local(-w/2,0,0,-Math.PI/2)
    light(left,0,h-.55,1.14,.88,trim)
    const rear=g.local(0,0,-d/2,Math.PI)
    for(const sign of [-1,1])light(rear,sign*w*.28,1.51,1.02,.75,trim)
  }
}

// The inside corner of the mapped L at the western farm leaves a yard
// in front of the adjoining barn. Carry that recess through to navigation.
function garageRow(v,g,s){
  const [x,z]=v.source[s.id].points[3]
  const cornerX=g.c*(x-s.x)-g.s*(z-s.z),cornerZ=g.s*(x-s.x)+g.c*(z-s.z)
  const span=s.w/2+cornerX,depth=s.d/2+cornerZ
  const main=g.local((span-s.w)/2,0,0)
  const wing=g.local(span/2,0,(depth-s.d)/2)
  const rise=Math.min(s.rise,depth*.235)
  shell(v,main,{...s,w:span},false)
  shell(v,wing,{...s,w:s.w-span,d:depth,rise},false)
  const block=v.ctx.blocks.find(b=>b.x===s.x&&b.z===s.z)
  if(block){
    Object.assign(block,{x:main.x,z:main.z,w:span})
    v.ctx.blocks.push({...block,x:wing.x,z:wing.z,w:s.w-span,d:depth,top:s.y+s.h+rise+.2})
  }
  const door=main.local(0,0,s.d/2)
  const count=Math.max(1,Math.round(span/3.5)),bay=span/count
  for(let i=0;i<count;i++){
    const x=bay*(i+.5-count/2),width=Math.min(3.34,bay-.41)
    const floor=Math.min(0,.06+Math.max(grade(v,door,x-bay/2),grade(v,door,x+bay/2)))
    const threshold=door.local(0,floor,0)
    shutter(threshold,x,width,2.23-.8*floor,s.trim,i===1?0x7d807c:0xacaea5,true)
    apron(v,threshold,x,width+.33,true)
  }
  light(wing.local(0,0,depth/2),0,1.63,1.9,.84,s.trim,3)
  const side=main.local(-span/2,0,0,-Math.PI/2)
  for(const x of [-2,2])light(side,x,1.35,1.25,.78,s.trim)
}

function workshop(v,g,s){
  const {w,d,h,rise,roof}=s, mid=g.near(210)
  const bays=Math.max(1,Math.floor(w/11)),frame=0x535e61
  const front=g.local(0,0,d/2), rear=g.local(0,0,-d/2,Math.PI)
  for(let i=0;i<bays;i++){
    const x=w*((i+.5)/bays-.5)
    shutter(front,x-.93,4.15,h-.98,frame,0x7c888a,true)
    apron(v,front,x,6.65)
    panel(front,x+2.41,1.09,.033,1.19,2.18,frame)
    panel(front,x+2.41,1.04,.049,1.01,2.028,0x77807e)
    panel(front,x+2.41,1.59,.061,.63,.50,glass)
    mid.box(x+2.41,2.35,d/2+.3,1.67,.137,.76,frame,0,.09)
    mid.box(x-.93,h-.45,d/2+.136,.76,.16,.28,0xc8c9b4)
    light(rear,x,h*.67,Math.min(7,w/bays-.9),1.15,frame,6)
    const y=h+rise
    mid.box(x,y+.28,0,1.44,.56,1.2,metal)
    mid.box(x,y+.53,0,1.57,.13,1.31,roof)
    for(const sign of [-1,1]){
      for(let j=0;j<3;j++)panel(g.near(90),x,y+.23+.08*j,sign*.612,1.23,.04,shadow)
    }
  }
  for(const sign of [-1,1]){
    const end=g.local(sign*w/2,0,0,sign*Math.PI/2)
    for(const side of [-1,1])light(end,side*d*.24,h*.59,d*.355,1.23,frame,4)
  }
}

function cabinet(g,s){
  const {w,d,h,wall,roof}=s
  const depth=Math.max(.30,s.y-s.low+.12)
  g.box(0,(.16-depth)/2,0,w+.075,.16+depth,d+.075,0x797c78)
  g.box(0,h*.5+.08,0,w,h-.16,d,wall)
  g.box(0,h+s.rise*.5,0,w+.14,s.rise+.048,d+.14,roof)
  for(const sign of [-1,1]){
    const f=g.local(0,0,sign*d/2,sign>0?0:Math.PI)
    panel(f,0,h*.5+.07,.016,w-.21,h-.35,shadow)
    for(const end of [-1,1]){
      const x=end*w*.2375
      panel(f,x,h*.5+.07,.029,w*.475-.14,h-.395,tint(wall,.94))
      const near=f.near(90)
      for(let j=0;j<7;j++)panel(near,x,.44+.052*j,.047,w*.30,.024,shadow)
      near.box(end*.15,1.1,.064,.044,.185,.074,metal)
    }
    const close=f.near(90)
    close.tri([-.63,1.385,.055],[-.36,1.385,.055],[-.495,1.62,.055],0xd7b547)
    close.tri([-.53,1.47,.063],[-.46,1.51,.063],[-.49,1.41,.063],shadow)
  }
}

export function outbuild(v){
  for(const s of v.sites){
    if(!types.has(s.kind))continue
    // Surveyed sites with a drop on the side facing the road.
    const reverse=[49,51,56,59,74,83,86].includes(s.id)
    const g=v.g.local(s.x,s.y,s.z,s.yaw+(reverse?Math.PI:0))
    if(s.kind==='garages'){
      garageRow(v,g,s)
      continue
    }
    if(s.kind==='service'){
      cabinet(g,s)
      continue
    }
    const steel=s.kind==='industrial'||s.kind==='warehouse'
    shell(v,g,s,steel)
    if(steel)workshop(v,g,s)
    else timber(v,g,s)
  }
}
