import {wood,glass,zinc,concrete} from '../../../village/finishes.js'

const white=0xe5e3d7, lead=0x484f51, timber=0x85725a
const sides=[-1,1]

// Sloping banks leave the two existing cabin doors without a level approach.
// Turn the stairs along the wall towards the higher end of each foundation.
function porch(g,b,height){
 const direction=b.id===920043130?1:-1
 const bays=Math.floor(b.w/2.6)
 const door=bays%2?0:b.w/(2*bays)
 const deck=g.local(door,0,b.d/2),near=deck.near(80)
 const ground=(x,z)=>{
  const p=deck.local(direction*x,0,z)
  return height(p.x,p.z)-deck.y
 }
 const plank=deck.finish(wood,[0,0,3.32],[2.1,0,0])
 deck.box(0,-.15,.875,2.2,.12,1.75,0x5e5546)
 for(let j=0;j<12;j++)near.box(0,-.065,.08+.145*j,2.2,.05,.137,plank(j%3?0xa79172:0x998363))
 for(const s of sides){
  const x=1.025*s
  const floor=Math.min(-.28,ground(x,.28),ground(x,1.59))-.16
  deck.box(direction*x,floor/2,1.59,.13,-floor,.13,timber)
  deck.box(direction*x,floor/2,.28,.13,-floor,.13,timber)
 }
 const rail=deck.near(180)
 for(const x of [-1.04,0,1.04])rail.box(x,.37,1.67,.091,1.09,.091,white)
 for(const y of [.14,.86]){
  rail.box(0,y,1.67,2.24,.082,.111,white)
  rail.box(-direction*1.04,y,.81,.103,.075,1.62,white)
 }
 for(let j=0;j<15;j++)if(j!==7)near.box(-.91+j*.13,.5,1.67,.046,.65,.047,white)
 for(let j=0;j<12;j++)near.box(-direction*1.04,.5,.122+j*.13,.046,.65,.047,white)
 const tread=.264
 let steps=1
 while(steps<15&&ground(1.1+steps*tread,.8)<-.04-(steps+1)*.172)steps++
 const rise=(-.04-ground(1.1+tread*steps,.8))/(steps+1)
 const run=steps*tread,drop=steps*rise
 for(let j=1;j<=steps;j++){
  const x=direction*(1.1+(j-.5)*tread)
  rail.box(x,-.078-rise*j,.85,tread+.027,.066,1.32,plank(0x937b5e))
 }
 const angle=Math.atan2(drop,run)
 for(const z of [.28,1.44]){
  const end=direction*(1.1+run)
  rail.box(direction*(1.1+run/2),-.21-drop/2,z,Math.hypot(run,drop)+.12,.18,.093,timber,0,0,-direction*angle)
  const floor=ground(1.1+run,z)-.17
  rail.box(end,(floor+.8-drop)/2,z,.093,.8-drop-floor,.093,white)
  if(z>1){
   rail.rod([end,.81-drop,z],[direction*1.04,.81,1.67],.04,white)
   rail.rod([end,.27-drop,z],[direction*1.04,.27,1.67],.028,white)
  }
 }
}

// Timber casements, deep sill and a narrow opening light across the top.
function casement(g,x,y,w,h,divisions=2){
 const frame=g.local(x,y,0),mid=frame.near(180),near=frame.near(80)
 frame.box(0,h/2,.044,w+.21,h+.19,.11,white)
 frame.box(0,h/2,.095,w+.06,h+.052,.046,0x4e5551)
 for(let i=0;i<divisions;i++){
  const l=w*(i/divisions-.5),r=l+w/divisions
  frame.quad([l,0,.133],[r,0,.133],[r,h,.133],[l,h,.133],glass(i%2?0x3c4e53:0x34464f),[.48,.53,1.21,1.18])
  if(i)mid.box(l,h/2,.147,.053,h+.018,.06,white)
 }
 mid.box(0,h*.73,.156,w,.046,.044,white)
 mid.box(0,-.088,.117,w+.29,.06,.245,0xd1d0c5,0,.13)
 near.box(0,h+.12,.094,w+.32,.043,.231,lead,0,.125)
 for(const side of sides)near.box(side*(w*.5+.062),h*.26,.128,.029,.116,.038,0x838780)
}

function entrance(g,x,y){
 const trim=0x364e54
 const f=g.local(x,y,0),mid=f.near(180),near=f.near(80)
 f.box(0,1.115,.047,1.34,2.28,.155,white)
 f.box(0,1.075,.12,1.125,2.15,.055,trim)
 mid.box(0,1.477,.156,.876,1.076,.039,0xb5b6a9)
 mid.box(0,1.477,.183,.791,.981,.034,glass(0x253941))
 mid.box(0,.095,.172,1.072,.177,.058,0x999d98)
 near.box(0,1.76,.207,.82,.045,.045,white)
 for(let i=0;i<8;i++)near.box((i-3.5)*.119,.55,.154,.109,.653,.039,0x445e62)
 near.box(.493,.981,.183,.086,.27,.047,0x90938c)
 near.rod([.493,1.05,.19],[.493,1.05,.298],.023,lead)
 near.rod([.493,1.05,.298],[.35,1.05,.298],.019,0xadb2b0)
 f.box(0,-.203,.426,1.85,.387,.893,0x888b85)
 mid.box(0,-.021,.44,1.89,.039,.934,0xb3b1a7)
 mid.box(0,2.48,.456,1.93,.094,1.012,lead,0,.107)
 for(const sign of sides)mid.rod([sign*.804,2.024,.015],[sign*.804,2.39,.814],.035,0x696e6a)
}

// The source polygon (920043133) has a long road wing, the projecting
// waiting room and a shallow link on the quay side. Build only those
// projections around the stock 14.3 x 10.4 m shop. Squared intersections
// extend the roadside return enough to enclose the generic shop canopy.
function wing(g,x0,x1,z0,z1,h,paint){
 const w=x1-x0,d=z1-z0,mid=g.local((x0+x1)/2,0,(z0+z1)/2)
 const base=g.finish(concrete,[2.2,0,0],[0,2.2,0])(0x85857d)
 mid.box(0,-.93,0,w-.035,2.06,d-.035,base)
 const faces=[]
 for(let i=0;i<4;i++){
  const width=i%2?d:w,half=width/2
  const side=mid.local(0,0,0,i*Math.PI/2).local(0,0,(i%2?w:d)/2)
  faces.push(side)
  const clad=side.finish(wood,[0,3.27,0],[2.8,0,0])(paint)
  side.quad([-half,.08,0],[half,.08,0],[half,h,0],[-half,h,0],clad,[.76,.77,.91,.87])
  side.box(0,.19,.017,width,.195,.074,0xc3c2b8)
  for(const sign of sides)side.box(sign*(half-.058),h/2+.044,.029,.136,h-.066,.077,white)
  side.box(0,h-.135,.024,width,.217,.084,white)
  side.box(0,h+.027,.104,width+.396,.154,.204,lead)
 }
 const roof=mid.finish(zinc,[2.85,0,0],[0,0,3.46])(0x666b6b)
 mid.box(0,h+.087,0,w+.371,.127,d+.367,roof)
 for(let i=0;i<Math.floor(w/.355);i++)
  mid.near(180).box(-w/2+.2+i*.355,h+.159,0,.026,.038,d+.267,0x585e5e)
 return faces
}

function downpipe(g,x,h,toe=.14){
 const mid=g.near(180),near=g.near(80)
 mid.rod([x,h,.18],[x,toe,.18],.055,lead,8)
 mid.rod([x,toe,.18],[x,toe-.127,.36],.055,lead,8)
 for(let y=toe+.38;y<h;y+=1.36){
  near.box(x,y,.084,.17,.057,.17,lead)
  near.rod([x,y-.022,.18],[x,y+.022,.18],.068,0x828887,8)
 }
}

// Covered timetable case and slatted seat outside the passenger entrance.
function waitingArea(g){
 const mid=g.near(180),near=g.near(80)
 mid.box(1.93,1.566,.084,1.598,1.047,.143,lead)
 mid.box(1.93,1.566,.159,1.511,.961,.038,0x365663)
 mid.box(1.93,2.133,.159,1.735,.056,.407,0x505653,0,.174)
 for(let i=0;i<3;i++){
  const x=1.469+i*.458
  mid.box(x,1.518,.181,.407,.72,.023,0xe3e1d6)
  near.box(x,1.814,.2,.365,.073,.015,i===1?0xb26644:0x376783)
  for(let j=0;j<8;j++)near.box(x,1.719-j*.071,.2,j%4?.318:.354,.019,.014,j%4?0xaab3ad:0x72868d)
 }
 for(const x of [-3.82,-2.25]){
  mid.box(x,.185,.426,.083,.505,.081,lead)
  mid.box(x,.369,.255,.085,.091,.535,lead)
  mid.box(x,.616,.134,.085,.572,.073,lead)
 }
 for(let j=0;j<4;j++)mid.box(-3.04,.431,.152+.116*j,2.14,.052,.107,j===2?0x977659:0xa88360)
 for(let j=0;j<3;j++)mid.box(-3.04,.588+.126*j,.166,2.14,.106,.046,0x997859)
}

function quayHouse(g){
 const [entry,end,,returnWall]=wing(g,-7.37,11.91,1.9,8.59,4.51,0xd9dacf)
 const [,,sea,passengers]=wing(g,-11.85,-5,-8.64,2.51,3.47,0xe1dfd2)
 const [,,link]=wing(g,-5.13,3.34,-8.27,-4.85,3.86,0xc9c9bf)
 // Roadside. The rise in the terrain terminates close to the left corner.
 for(const x of [-7.26,-4.38])casement(entry,x,1.44,1.74,1.52)
 entrance(entry,-1.72,.279)
 for(const x of [1.42,4.77])casement(entry,x,.971,2.435,1.83,3)
 casement(entry,7.943,1.495,1.281,1.293)
 downpipe(entry,8.995,4.51)
 downpipe(entry,-8.906,4.51,.81)
 for(const x of [-1.558,1.588])casement(end,x,1.112,1.699,1.573)
 casement(returnWall,1.452,1.413,1.71,1.515)
 // Quay entrance aligned with the concrete berth at 1.77 m above sea.
 entrance(passengers,0,.126)
 waitingArea(passengers)
 casement(passengers,-3.036,1.22,2.34,1.397,3)
 casement(passengers,4.055,1.132,1.38,1.447)
 downpipe(passengers,-5.1,3.47)
 entrance(sea,-1.09,.126)
 casement(sea,1.281,1.08,2.27,1.457,3)
 for(const x of [-2.51,0,2.51])casement(link,x,1.038,1.705,1.556)
 downpipe(link,-3.773,3.86)
}

// Small boathouse at the south edge of the landing. The existing wide
// west door is 0.8 m above the bank, so give it a timber loading platform
// with steps descending at one end.
function boathouse(g,b){
 const front=g.local(0,0,b.d/2),mid=front.near(180),near=front.near(80)
 const planks=front.finish(wood,[0,0,3.15],[2.1,0,0])
 for(const z of [.17,1.34]){
  front.box(0,-.201,z,5.54,.177,.136,0x675543)
  for(const x of [-2.61,0,2.61])front.box(x,-.782,z,.185,1.26,.185,0x645642)
  for(const x of [-2.61,2.61])mid.rod([x,-.733,z],[x*.75,-.194,z],.073,0x75614b,4)
 }
 for(let j=0;j<11;j++)front.box(0,-.079,.071+j*.134,5.58,.084,.127,planks(j%4?0x957c5e:0x897456))
 const rise=.151,run=.243
 for(let j=0;j<5;j++){
  const x=-2.91-j*run,top=-.037-rise*(j+1)
  front.box(x,top-.044,.733,.263,.088,1.216,planks(0x94846c))
  mid.box(x+.087,top-.13,.733,.055,.136,1.181,timber)
 }
 for(const z of [.181,1.286])front.box(-3.394,-.132-3*rise,z,1.54,.16,.087,timber,0,0,Math.atan2(rise,run))
 const h=2.35+b.w*.107
 for(const sign of sides){
  downpipe(front,sign*3.681,h-.19,-.58)
  mid.rod([sign*3.681,h-.19,.18],[sign*3.681,h-.122,.341],.057,lead,8)
  mid.box(sign*2.397,h*.464,.087,.089,h*.92,.147,white)
  for(const y of [.43,1.936,2.659]){
   mid.box(sign*2.136,y,.117,.421,.053,.043,lead)
   near.rod([sign*2.338,y-.067,.178],[sign*2.338,y+.067,.178],.026,0x7e8782,8)
  }
  for(let k=1;k<=2;k++)mid.box(sign*k*.965,2.317,.104,.068,.359,.073,lead)
  const end=g.local(sign*b.w/2,0,0,sign*Math.PI/2)
  end.box(0,h+.448,.056,.763,.582,.121,white)
  end.box(0,h+.448,.109,.603,.427,.082,lead)
  for(let j=0;j<5;j++)end.near(180).box(0,h+.297+j*.076,.155,.547,.041,.085,0x9d9e95,0,.393)
 }
 mid.box(0,1.474,.113,.042,2.939,.068,0x492e28)
 for(const x of [-.11,.11])near.box(x,1.176,.163,.034,.232,.131,0x282e30)
}

export function build(site){
 for(const b of site.buildings){
  if(![920043130,920043131,920043132,920043133].includes(b.id))continue
  const g=site.g.local(b.x,b.y,b.z,b.yaw)
  if(b.kind==='cabin')porch(g,b,site.height)
  if(b.kind==='retail')quayHouse(g)
  if(b.kind==='boathouse')boathouse(g,b)
 }
}
