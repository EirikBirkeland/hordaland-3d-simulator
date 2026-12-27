import {concrete,glass,wood} from '../../../village/finishes.js'

// The three houses uphill of the bend face out over a steep bank. Fit
// interpreted timberwork to the existing thresholds and visible plinths.
const ends=[-1,1],steel=0x424749,stone={layer:concrete,color:0x8a8982}
const homes={
 920038624:{floors:2,left:-1.14,right:4.91,down:-1,steps:15,paint:0xd9d6c8,trim:0x575752},
 920037150:{floors:1,left:-1.31,right:2.68,down:-1,steps:16,paint:0x76624f,trim:0xe4e1d4,horizontal:true},
 920036771:{floors:1,left:-3.07,right:1.16,down:1,steps:13,paint:0xa19f92,trim:0xe5e2d6}
}

// Local +x runs along the rail. Pitch the stair stringers and cap alike,
// leaving the pickets plumb. The turn posts belong to the long rail.
function railing(g,length,drop,paint,horizontal,returns=false){
 const mid=g.near(180),fall=drop/length,angle=-Math.atan(fall)
 const span=Math.hypot(length,drop)
 const line=(frame,y,h,w,c)=>frame.box(length/2,y-drop/2-(returns?.007:0),0,
  span+.035,h,returns?w*.8:w,c,0,0,angle)
 line(g,.932,.072,drop?.114:.125,0x534a40)
 line(mid,.115,.09,drop?.059:.07,paint)
 const bays=Math.ceil(length/1.54)
 for(let i=0;i<=(returns?bays-1:bays);i++){
  const x=i*length/bays
  if(!i&&drop)continue
  g.box(x,.39-x*fall,0,.107,1.04,.111,paint)
  mid.box(x,.98-x*fall,0,.132,.032,.14,0x77746a)
 }
 if(horizontal){
  for(let i=0;i<5;i++)line(mid,.227+.147*i,.109,drop?.04:.05,paint)
 }else{
  const n=Math.ceil(length/bays/.137)
  for(let i=1;i<n*bays;i++){
   if(i%n===0)continue
   const x=i*length/(bays*n)
   mid.box(x,.524-x*fall,0,.064,.778,.045,paint)
  }
 }
}

function porch(wall,ground,{left,right,down,steps,paint,horizontal}){
 const width=right-left,x=(right+left)*.5
 const outside=1.79,inside=.54,span=outside-inside
 const deck=wall.local(0,-.038,0),mid=deck.near(180)
 const woodwork=deck.finish(wood,[0,2.55,0],[2.6,0,0])
 const edge=down===1?right:left,other=down===1?left:right
 // Ledger, joists and the two external beams over concrete shoes.
 deck.box(x,-.097,.935,width,.188,1.846,0x776354)
 deck.box(x,-.152,1.864,width+.09,.283,.081,woodwork(paint))
 deck.box(x,-.285,1.633,width-.043,.215,.153,0x584d41)
 mid.box(x,-.188,.105,width,.248,.133,0x52463d)
 for(let i=0;i<=Math.ceil(width/.55);i++){
  const u=left+.07+(width-.14)*i/Math.ceil(width/.55)
  mid.box(u,-.228,.94,.078,.113,1.791,0x6b594a)
 }
 const bays=Math.ceil(width/2.35)
 for(let i=0;i<=bays;i++){
  const u=left+.13+(width-.26)*i/bays,bottom=ground(u,1.63)+.038
  deck.box(u,bottom+.06,1.63,.34,.48,.35,stone)
  deck.box(u,(bottom-.15)/2,1.63,.157,-bottom-.51,.157,woodwork(0x726455))
  mid.box(u,bottom+.333,1.63,.177,.117,.173,0x505453)
  for(const s of ends)if(i+s>=0&&i+s<=bays)
   mid.box(u+s*.31,-.68,1.63,.966,.114,s<0?.112:.103,0x71604e,0,0,s*.77)
 }
 railing(deck.local(left,0,outside),width,0,paint,horizontal)
 // End return, kept clear of the narrow stair opening at the other end.
 const cap=deck.local(other,0,outside,-Math.PI/2)
 railing(cap.local(-1.69,0,0),1.629,0,paint,horizontal,true)

 const run=.282,length=steps*run,foot=edge+down*(length+.264)
 const landing=ground(foot,inside-.055)+.131
 const drop=-landing-.038,rise=drop/steps
 const low=ground(foot,outside+.12)-.32,top=landing-.078
 deck.box(foot,(top+low)/2+.038,(inside+outside)/2,.73,top-low,span+.24,stone)
 const stair=deck.local(edge,0,(inside+outside)/2,down===1?0:Math.PI)
 for(let j=0;j<steps;j++){
  stair.box(run*(j+.5),-rise*(j+1)-.029,0,run+.023,.058,span+.079,
   j%3===0?0x887460:0x927c65)
 }
 for(const s of ends){
  const rail=stair.local(0,0,s*span/2)
  rail.box(length/2,-.228-drop/2,0,Math.hypot(length,drop)+.14,.239,.099,
   paint,0,0,-Math.atan2(drop,length))
  railing(rail,length,drop,paint,horizontal)
  if(s!==down)rail.box(0,.401,0,.104,1.067,.103,paint)
 }
 // Slope-side support under the middle of the flight.
 const u=edge+down*length*.5
 for(const v of [inside,outside]){
  const bottom=ground(u,v)-.066,top=-drop/2-.234
  deck.box(u,(top+bottom)/2,v,.138,top-bottom,.139,0x6c594a)
 }
 const post=mid.local(edge,0,inside)
 post.box(0,.46,-.217,.076,.855,.434,paint)
 post.box(0,.911,-.227,.125,.074,.461,0x594f42)
}

function opening(g,x,y,w,h,trim){
 const f=g.near(180).local(x,y,0)
 f.box(0,0,.006,w+.175,h+.159,.135,trim)
 f.box(0,0,.081,w,h,.042,glass(0x324046))
 f.box(0,0,.124,.053,h+.032,.063,trim)
 f.box(0,-h/2-.055,.087,w+.246,.066,.195,0x9e9e94,0,.123)
}

function faceDetails(wall,w,floors,trim){
 const mid=wall.near(180),near=wall.near(80)
 const n=Math.floor(w/2.6),pitch=w/n
 for(let i=0;i<n;i++){
  const x=(i+.5)*pitch-w/2
  for(let j=0;j<floors;j++){
   const door=!j&&i===Math.floor(n/2)
   const base=door?0:.81+2.78*j,h=door?2.19:1.44
   for(const s of ends)mid.box(x+s*(door?.575:.647),base+h/2,.076,.085,h,.079,trim)
   mid.box(x,base+h+.024,.088,door?1.31:1.483,.097,.123,trim)
   if(!door){
    mid.box(x,base+.018,.114,1.483,.076,.213,trim,0,.115)
    near.box(x,base+.716,.127,.052,1.361,.053,trim)
    near.box(x,base+1.022,.133,1.23,.052,.056,trim)
    if(i%3===1&&j===1)near.box(x,base+1.222,.096,1.19,.313,.019,0x98988a)
   }else{
    near.box(x+.411,1.054,.125,.059,.222,.059,steel)
    near.box(x+.345,1.091,.164,.168,.031,.032,0xa2a49b)
    near.box(x+.809,1.82,.085,.168,.246,.145,steel)
    near.box(x+.809,1.802,.164,.132,.154,.07,0xdfd4b4)
    near.box(x+.809,1.929,.121,.21,.048,.208,steel)
    for(const s of ends){
     mid.box(x+s*.72,2.392,.526,.082,.121,1.021,trim)
     mid.box(x+s*.72,2.105,.365,.069,.821,.079,trim,0,.85)
    }
   }
  }
 }
}

function drain(wall,ground,x,h){
 const g=wall.near(180),bottom=ground(x,.3)+.201
 g.rod([x,h-.12,.34],[x,h-.5,.139],.051,steel,8)
 g.rod([x,h-.5,.139],[x,bottom,.139],.05,steel,8)
 g.rod([x,bottom,.139],[x,bottom-.14,.327],.051,steel,8)
 for(let y=h-.75;y>bottom;y-=1.98)
  g.near(80).box(x,y,.11,.132,.046,.176,0x878980)
}

function house(site,b,spec){
 const {x,y,z,w,d,yaw}=b,{trim,floors}=spec
 const root=site.g.local(x,y,z,yaw),wall=root.local(0,0,d/2)
 const ground=(u,v)=>site.height(wall.x+wall.c*u+wall.s*v,wall.z-wall.s*u+wall.c*v)-y
 const h=floors*2.78,rise=d*.328,mid=wall.near(180)
 porch(wall,ground,spec)
 faceDetails(wall,w,floors,trim)
 mid.box(0,.022,.047,w+.044,.131,.111,trim)
 if(floors===2)mid.box(0,2.803,.051,w+.037,.142,.132,trim)
 mid.box(0,h-.206,.184,w+.59,.126,.298,trim)
 mid.box(0,h-.201,.389,w+.626,.058,.117,steel)
 for(const s of ends){
  drain(wall,ground,s*(w/2-.256),h)
  const gable=root.local(s*w/2,0,0,s*Math.PI/2)
  opening(gable,0,h+.892,1.077,1.087,trim)
  gable.near(180).box(0,h-.003,.05,d+.07,.14,.117,trim)
  if(floors===2){
   opening(gable,-s*2.743,-.819,1.209,.643,0xccc8ba)
   opening(wall,s*w*5/12,-.948,1.516,.801,0xd2cfc2)
  }
 }
 if(floors===2)opening(wall,1.88,-1.539,1.32,.877,0xcecbbd)
 else for(const x of [-.4,.4])opening(wall,w*x,-1.142,1.45,.894,0xbbb9ab)
 // Cap the existing stack with a slightly projecting sheet-metal hood.
 const stack=root.near(180).local(-w*.25,h+rise+.895,.31)
 stack.box(0,.013,0,.648,.087,.732,steel)
 for(const u of ends)stack.box(.223*u,.155,0,.072,.245,.49,0x474340)
 stack.box(0,.291,0,.685,.048,.703,steel)
}

// Only the nearest garage is exposed on approach. Its existing doors
// face both the gable end and the long side, above a metre of plinth.
// Return the edge of the apron into the uphill ground behind the gable.
function apron({g,height},b){
 const {x,y,z,w,d,yaw}=b,R=w/2,F=d/2
 const f=g.near(180).local(x,y,z,yaw),close=f.near(80)
 const rear=-F-2.6,right=R+3.32,front=F+2.89,left=-R+.063
 const surface={layer:concrete,color:0x767773}
 const rock=[0x68665e,0x7c7a73,0x827e76,0x727068,0x908b7e]
 f.box((left+right)/2,-1.014,(front+F)/2,right-left,1.948,front-F+.028,surface)
 f.box((R+right)/2,-1.038,(F+rear)/2,right-R+.034,1.962,F-rear+.073,surface)
 function retaining(frame,length,offsetY){
  frame.box(length*.5,-.107+offsetY,.039,length,.155,.196,stone)
  let index=0
  for(let row=0;row<4;row++){
   const top=-.192-.361*row+offsetY
   for(let u=0;u<length;){
    const remaining=length-u
    const a=remaining<1.47?remaining:.742+.103*((index+row*3)%5)
    const c=u+a*.5
    if(top>height(frame.x+frame.c*c,frame.z-frame.s*c)-y){
     const offset=.039+.009*((index*3+row)%4)
     frame.box(c,top-.175,offset,a-.014,.349,.157,rock[(index*3+row)%5])
    }
    u+=a
    index++
   }
  }
 }
 retaining(f.local(left,0,front),right-left+.146,0)
 retaining(f.local(right,0,front-.019,Math.PI/2),front-rear-.019,-.006)
 const white=0xeeeada,h=2.35+.107*w
 for(const face of [f.local(0,0,F),f.local(R,0,0,Math.PI/2)]){
  const near=face.near(80)
  for(const s of ends){
   face.box(s*2.357,h/2-.105,.078,.118,h-.156,.128,white)
   near.box(s*2.164,h*.458,.098,.04,h-.356,.049,0x747677)
  }
  face.box(0,h-.125,.079,4.94,.108,.172,white)
  for(let i=0;i<6;i++)near.box((i-2.5)*.652,(h-.22)*.72+.159,.121,.047,.347,.049,0x8d928f)
  near.box(0,.437,.136,.257,.055,.102,steel)
  face.box(0,-.032,.323,4.8,.071,.186,steel)
  for(let i=0;i<44;i++)near.box((i-21.5)*.107,.004,.323,.034,.018,.181,0x8e928e)
 }
 for(const s of ends){
  const u=s*(R-.091)
  f.box(u,h*.5,F+.055,.166,h-.013,.094,white)
  close.box(u,h*.5,F+.104,.059,h-.026,.04,0xdddcd2)
 }
 const end=f.local(R,0,0,Math.PI/2)
 end.box(0,h+.739,.057,.764,.516,.135,0xe0ddd2)
 for(let i=0;i<5;i++)end.box(0,h+.594+.076*i,.147,.621,.042,.103,steel,0,.32)
}

export function build(site){
 for(const b of site.buildings){
  const spec=homes[b.id]
  if(spec)house(site,b,spec)
  if(b.id===920037152)apron(site,b)
 }
}
