import {concrete,glass,wood,zinc} from '../../../village/finishes.js'
import {random} from '../../../../sites.js'

const chalk=0xe6e2d5, iron=0x3c4040, red=0x96382c, oak=0x836449
const {sin,cos,atan,atan2,hypot,PI}=Math

function ground(site,g,x,z){
 return site.height(g.x+x*g.c+z*g.s,g.z-x*g.s+z*g.c)-g.y
}

function windowFrame(g,x,y,w,h,panes=2){
 const f=g.local(x,y,0),fine=f.near(80)
 f.box(0,0,.04,w+.14,h+.14,.11,chalk)
 f.quad([-w/2,-h/2,.109],[w/2,-h/2,.109],[w/2,h/2,.109],[-w/2,h/2,.109],
  glass(0x2d4048),[.68,.66,1.24,1.18])
 for(let i=1;i<panes;i++)f.box(w*(i/panes-.5),0,.126,.045,h,.045,chalk)
 if(h>.9)fine.box(0,.16*h,.131,w,.04,.048,chalk)
 fine.box(0,-h/2-.069,.087,w+.26,.065,.2,0xc2c1b5,0,.09)
 fine.box(0,h/2+.086,.082,w+.24,.057,.18,chalk)
}

// Rainwater from the existing eaves. Bend each outlet down against the
// wall and terminate it just clear of the sloping ground at its own foot.
function spouts(site,g,w,h){
 const fine=g.near(80)
 for(const sign of [-1,1]){
  const x=sign*(w/2-.32),low=ground(site,g,x,.23)+.19
  const path=[[x,h-.14,.34],[x,h-.28,.34],[x,h-.49,.22],[x,low+.18,.22],[x,low,.43]]
  for(let i=1;i<path.length;i++)g.rod(path[i-1],path[i],.055,iron,9)
  for(let y=h-.61;y>low+.24;y-=1.57){
   fine.rod([x,y,.01],[x,y,.22],.022,iron)
   fine.rod([x,y-.018,.22],[x,y+.018,.22],.064,0x8f9391,9)
  }
 }
}

// Long red gable inside the switchback. Keep the surveyed garage outline
// and the pitch of houses.js, with a folded sheet covering above its roof.
function garageRoof(g,{w,d},h){
 const slope=.47,ridge=h+slope*d/2+.203
 const extent=d/2+.38,top=w/2+.333,angle=atan(slope)
 for(const side of [-1,1]){
  const edge=ridge-extent*slope,z=side*extent
  const pan=g.finish(zinc,[2,0,0],[0,-2*sin(angle),side*2*cos(angle)])(0x9a402d)
  g.quad([-side*top,ridge,0],[-side*top,edge,z],[side*top,edge,z],[side*top,ridge,0],pan)
  g.box(0,edge-.063,z,2*top,.14,.032,0x853226)
  const near=g.near(80)
  for(let x=-6;x<=6;x+=.5)
   near.box(x,(ridge+edge)/2+.014,z/2,.026,.038,extent/cos(angle),0x8b3727,0,side*angle)
 }
 g.rod([-top-.046,ridge,0],[top+.046,ridge,0],.094,0x873527,10)
}

// The base generator puts the bay floors at the high side of the hill.
// Continue the cladding over its generic doors and step the new thresholds
// down the road grade, with a splayed apron tapering into the verge.
const threshold=x=>-1.55-.036*x
function forecourt(site,g){
 const surface=g.finish(concrete,[1.71,0,0],[0,0,2.19])(0x9c9688)
 let prev
 for(let i=0;i<=28;i++){
  const x=(i/14-1)*5.64
  const row=[],end=site.clearance(g.x+x*g.c,g.z-x*g.s)-.55
  for(let j=0;j<=6;j++){
   const t=j/6,z=.13+(end-.13)*t,u=x*(1+.025*t)
   const terrain=ground(site,g,u,z)
   const y=Math.max(terrain+.045,threshold(x)+t*(terrain+.115-threshold(x)))
   const p=[u,y,z]
   row.push(p)
   if(prev&&j)g.quad(prev[j-1],prev[j],p,row[j-1],surface,[1,.96,.97,1])
   const skirt=q=>g.quad(q,p,[u,y-.54,z],[q[0],q[1]-.54,q[2]],0x807a6e)
   if((!i||i===28)&&j)skirt(row[j-1])
   if(j===6&&prev)skirt(prev[j])
  }
  prev=row
 }
}

function garage(site,g,b,h){
 const {w,d}=b,f=g.local(0,0,d/2),end=g.local(w/2,0,0,PI/2)
 garageRoof(g,b,h)
 forecourt(site,f)
 for(const [face,width] of [[f,w],[end,d]]){
  const paint=face.finish(wood,[2.82,0,0],[0,3.11,0])(red)
  face.box(0,h/2-.055,.063,width,.17+h,.14,paint)
  for(const s of [-1,1])face.box(s*(width/2-.037),h/2,.125,.195,h,.08,chalk)
 }
 f.box(0,-.13,.129,w-.1,.17,.074,0x792e24)
 for(const x of [-3.72,0,3.72]){
  const door=f.local(x,threshold(x),.148),fine=door.near(80)
  door.box(0,1.32,.024,3.29,2.72,.16,chalk)
  door.box(0,1.28,.11,3.07,2.59,.045,iron)
  for(let j=0;j<5;j++){
   const y=.29+j*.504
   door.box(0,y,.137,3.01,.483,.039,j%2?0xbebfb5:0xc4c6bc)
   fine.box(0,y-.226,.158,3,.024,.033,0x9b9e98)
  }
  for(const u of [-1.07,-.356,.356,1.07]){
   fine.box(u,1.805,.162,.58,.298,.03,iron)
   fine.box(u,1.805,.183,.515,.232,.025,glass(0x34444a))
  }
  fine.box(0,.746,.183,.22,.048,.07,iron)
  door.box(0,2.705,.082,3.43,.064,.26,0x646661,0,.14)
  windowFrame(f.local(0,0,.144),x,2.375,1.28,.66,3)
 }
 for(const x of [-1.54,1.54])windowFrame(end.local(0,0,.14),x,1.75,1.41,.81,3)
 for(const side of [-1,1]){
  const peak=g.local(side*w/2,h+.62,0,side*PI/2)
  peak.box(0,0,.04,.86,.56,.09,iron)
  for(let i=-2;i<=2;i++)peak.box(0,i*.106,.098,.865,.062,.094,0x813325,0,.37)
 }
}

// Hinged plank doors, dark iron straps and split-light loft windows on
// the western barn. The eastern opening meets the lower yard.
function barn(site,g,{w,d},h){
 for(const [f,width,base] of [[g.local(0,0,d/2),w,-1.22],[g.local(w/2,0,0,PI/2),d,-.34]]){
  const paint=f.finish(wood,[3.64,0,0],[0,3.14,0])
  const fine=f.near(80)
  f.box(0,h/2-.072,.07,width-.23,h+.126,.13,paint(0x8e3429))
  for(let x=.14-width/2;x<width/2-.07;x+=.304)
   fine.box(x,h/2,.145,.058,h-.045,.046,0x93392d)
  const bh=h-.44-base
  f.box(0,base+bh/2,.142,4.77,bh+.175,.117,chalk)
  f.box(0,base+bh/2,.206,4.49,bh,.038,iron)
  f.box(0,h-.275,.16,4.99,.087,.39,0x535753,0,.16)
  for(const s of [-1,1]){
   const leaf=f.local(s*1.119,base+.5*bh,.226)
   leaf.box(0,0,0,2.19,bh-.06,.062,paint(0x71302a))
   leaf.box(0,0,.048,.128,hypot(1.94,bh-.56),.054,0x9b4937,0,0,s*atan(1.94/(bh-.56)))
   for(const j of [-1,1]){
    const y=j*(bh/2-.258)
    leaf.box(0,y,.053,2.18,.16,.064,0x934432)
    leaf.box(s*.715,y,.096,.85,.09,.046,iron)
    fine.rod([s*1.13,base+bh/2+y-.105,.35],[s*1.13,base+bh/2+y+.105,.35],.036,iron)
   }
   leaf.box(-s*.969,0,.078,.052,.316,.107,iron)
   windowFrame(f.local(0,0,.179),s*(width/4+1.15),1.57,1.16,1.11)
  }
  const apron=f.finish(concrete,[1.6,0,0],[0,0,1.76])(0x969284)
  const edge=(x,z)=>[x,Math.max(ground(site,f,x,z)+.055,base-.035-.185*z),z]
  let last
  for(let j=0;j<=7;j++){
   const z=.42*j,a=edge(-2.41,z),b=edge(2.41,z)
   if(last){
    f.quad(last[0],a,b,last[1],apron)
    for(const [p,q] of [[last[0],a],[last[1],b]])
     f.quad(p,q,[q[0],q[1]-.82,z],[p[0],p[1]-.82,p[2]],0x726e62)
   }
   last=[a,b]
  }
  const [p,q]=last
  f.quad(p,q,[q[0],q[1]-.41,q[2]],[p[0],p[1]-.41,p[2]],0x79776f)
 }
}

// A stringer laid between the landing and the measured toe of each stair.
function stair(site,f,width,n,run){
 const far=run*(n-1),top=-.035,drop=top-ground(site,f,0,far),rise=drop/n
 const fine=f.near(80)
 for(let j=1;j<n;j++){
  const y=top-rise*j,z=(j-.5)*run
  f.box(0,y-.033,z,width,.066,run+.023,oak)
  fine.box(0,y-.014,z+run/2,.996*width,.031,.03,0xa18365)
 }
 for(const side of [-1,1]){
  const x=side*(width/2-.055)
  f.box(x,top-drop/2-.119,far/2,.085,.214,hypot(far,drop),0x6c523f,0,atan2(drop,far))
  f.box(x,top+.92-drop/2,far/2,.098,.078,hypot(far,drop)+.11,chalk,0,atan2(drop,far))
  for(let j=0;j<n;j++){
   const y=top-drop*j/(n-1),z=j*run
   const d=j%4&&j<n-1?.053:.088
   f.box(x,y+.408,z,d,1.065,d,chalk)
   if(!j||j===n-1||j%6===0){
    const base=ground(site,f,x,z)-.12
    if(base<y-.12)f.box(x,(base+y)/2-.04,z,.105,y-base,.105,0x615042)
   }
  }
  for(let j=0;j<n-1;j++)fine.box(x,top+.41-drop*(j+.5)/(n-1),(j+.5)*run,.047,1.029,.047,chalk)
 }
}

function rail(g,length){
 g.box(0,.892,0,length+.09,.074,.101,chalk)
 g.box(0,.116,0,length,.071,.072,chalk)
 const n=Math.ceil(length/.14)
 for(let j=0;j<=n;j++){
  const d=j===0||j===n||j%13===0?.098:.061
  g.box(length*(j/n-.5),.419,0,d,.928,d,chalk)
 }
}

function entrance(site,g,b,east){
 const f=g.local(b.w/8,0,b.d/2),deck=east?f.local(.784,0,0):f
 const w=east?4.61:2.19,d=east?1.57:1.39
 deck.box(0,-.179,d/2,w,.19,d,0x6f5442)
 for(let j=0;j<10;j++)deck.box(0,-.066,d*(j+.5)/10,w,.064,d/10-.009,oak)
 for(const x of [-w/2+.102,0,w/2-.102]){
  const z=d-.12,low=ground(site,deck,x,z)
  deck.box(x,low/2-.07,z,.153,-low+.2,.153,0x67513e)
  deck.box(x,low,z,.286,.462,.29,0x908c81)
 }
 deck.box(0,-.185,d,w+.06,.24,.073,chalk)
 for(const sign of [-1,1]){
  const x=sign*(w/2-.054)
  if(!east||sign===1)rail(deck.local(x,0,d/2,-PI/2),d-.08)
  if(!east)rail(deck.local(sign*.845,0,d),.424)
  f.box(sign*.686,2.208,.357,.085,.086,.851,chalk,0,-.66)
 }
 if(east){
  rail(deck.local(0,0,d),w-.084)
  stair(site,deck.local(-w/2,0,d-.61,-PI/2),1.208,18,.282)
 }else stair(site,deck.local(0,0,d),1.22,8,.295)
 // Glazed door under the existing canopy, a brass lever and key plate.
 const fine=f.near(80)
 fine.box(.412,1,.125,.068,.275,.043,0x937957)
 fine.rod([.314,1.061,.168],[.44,1.061,.168],.022,0xc2a77a,8)
 fine.box(0,1.488,.119,.038,.77,.04,chalk)
}

function dwelling(site,g,b,east){
 const {w,d}=b
 entrance(site,g,b,east)
 for(const sign of [-1,1]){
  const end=g.local(sign*w/2,0,0,sign*PI/2)
  windowFrame(end,0,3.921,1.31,1.37)
  if(east)windowFrame(end,-sign*3.13,-.988,1.32,.76,3)
 }
 const f=g.local(0,0,d/2)
 for(let j=0;j<4;j++)if(j!==2){
  const x=w*((j+.5)/4-.5)
  f.box(x,.819,.135,1.534,.084,.191,chalk,0,.092)
  f.box(x,2.271,.102,1.515,.091,.171,chalk)
  if(!east)windowFrame(f,x,-.403,.89,.34)
 }
 if(east){
  windowFrame(f,3.324,-1.435,1.403,1.1)
  windowFrame(f,-1.256,-2.078,1.26,.767)
 }
 const cap=g.local(-w*.25,2.78+.328*d+.895,.31)
 cap.box(0,0,0,.61,.09,.694,iron)
 cap.rod([0,0,0],[0,.24,0],.16,0x555451,10)
 cap.box(0,.255,0,.49,.062,.49,iron)
}

// Cut turf above a dark birch-bark edge and a pegged sod-retaining log.
// Both slopes sample the same crown so the ridge stays closed.
function turfRoof(g,r){
 const fine=g.near(80),slope=.55,angle=atan(slope)
 const top=(x,z)=>3.222-Math.abs(x)*slope+.031*sin(3.8*z+2*x)+.018*cos(5*x-z)
 const green=[0x707044,0x747846,0x646939,0x656f3e,0x737c4b]
 for(const sign of [-1,1]){
  g.box(sign*.933,2.50,0,1.88/cos(angle),.124,4.33,0x45392c,0,0,-sign*angle)
  g.rod([sign*1.873,2.055,-2.219],[sign*1.873,2.055,2.219],.089,0x735638,9)
  for(let j=-2;j<=2;j++)
   g.box(sign*1.947,2.011,.87*j,.076,.307,.083,0x392e22,0,0,sign*.13)
  for(const end of [-1,1])g.box(sign*.923,2.532,end*2.162,2.145,.21,.075,0x795f41,0,0,-sign*angle)
  let prev
  for(let i=0;i<=12;i++){
   const row=[],x=sign*i*.154
   for(let j=0;j<=26;j++){
    const z=(j-13)*.165,p=[x,top(x,z),z]
    row.push(p)
    if(i&&j){
     const shade=.93+.085*sin(z*2+x*5)
     g.quad(prev[j-1],prev[j],p,row[j-1],green[Math.floor(5*r())],[shade,1,1.03,shade])
     for(let k=0;k<4;k++){
      const u=x-sign*.154*r(),v=z-.165*r(),y=top(u,v)-.031
      const dx=.017+.039*r(),dz=.05*(r()-.5),h=.064+.183*r()
      fine.tri([u-dx,y,v-dz],[u+dx,y,v+dz],[u+.066*sign,y+h,v-.013],
       r()>.5?0x85854b:0x69713f,[.58,.57,1.32])
     }
    }
    if(i===12&&j||i&&(!j||j===26)){
     const edge=q=>g.quad(p,q,[q[0],q[1]-.231,q[2]],[x,p[1]-.231,z],0x58482f)
     if(i===12&&j)edge(row[j-1])
     if(i&&(!j||j===26))edge(prev[j])
    }
   }
   prev=row
  }
 }
}

// Dry-stone piers flank a horizontal runner under the floor. Keep the
// tailrace open towards the low end of the channel, north of the hut.
function millBase(site,g,r){
 const stone=g.finish(concrete,[.91,0,0],[0,.83,0])
 const tones=[0x656257,0x6b7066,0x777568,0x5b6058,0x555451]
 for(const [x,z,w,d] of [[-1.233,0,.544,3.42],[1.14,1.264,.56,.888],[1.232,-1.422,.58,.544]]){
  const n=Math.round(d/.55)
  for(let i=0;i<n;i++){
   const u=z-d/2+(i+.5)*d/n,low=ground(site,g,x,u)
   for(let y=-.235;y>low-.32;y-=.224)
    g.box(x+.061*(r()-.5),y,u,w+.093*r(),.224+.019*r(),d/n+.031*r(),
     stone(tones[Math.floor(5*r())]),.15*(r()-.5),.07*(r()-.5),.062*(r()-.5))
  }
  g.box(x,-.131,z,w+.045,.19,d+.089,0x443629)
 }
 for(const z of [-1.678,-.617,.518,1.622])g.box(0,-.076,z,3.212,.166,.147,0x473829)
 const shaft=g.local(.63,-.916,-.761)
 shaft.rod([0,-.164,0],[0,.901,0],.096,0x433325,10)
 shaft.box(0,-.205,0,.32,.127,.316,0x51432f)
 g.box(.632,-1.229,-.764,.354,.173,.392,0x696758)
 for(let i=0;i<12;i++){
  const paddle=shaft.local(0,0,0,i*PI/6)
  paddle.box(0,0,.32,.046,.178,.514,0x5a442f,0,.069,.285)
 }
}

// Wooden mill chute from the uphill reach of the creek. The timber
// supports below are individually fitted to the rough stream bed.
function chute(site,g){
 const dx=-2.251,dz=-5.591,dy=-1.35,length=hypot(dx,dz)
 const f=g.local(3.394,.504,4.99,atan2(dx,dz)),angle=atan2(-dy,length)
 const board=f.finish(wood,[2.56,0,0],[0,-sin(angle),cos(angle)])
 f.box(0,dy/2,length/2,.504,.082,hypot(length,dy),board(0x51402c),0,angle)
 for(const s of [-1,1])
  f.box(s*.229,dy/2+.132,length/2,.061,.299,hypot(length,dy),board(0x785b3c),0,angle)
 // Closed head gate. The runner is idle, and the creek bypasses it.
 f.box(0,.219,.29,.429,.496,.047,0x59432f,0,angle)
 for(const x of [-.293,.293])f.box(x,.222,.29,.091,.736,.082,0x483822)
 f.box(0,.491,.295,.76,.087,.107,0x674b33)
 for(const t of [.14,.408,.71]){
  const y=t*dy-.101,z=length*t
  f.box(0,y,z,.874,.162,.126,0x4f3b28,0,angle)
  for(const x of [-.33,.33]){
   const low=ground(site,f,x,z)-.23
   f.box(x,(low+y)/2+.15,z,.114,y-low+.296,.12,0x56432f)
   f.rod([x,y,z-.085],[x,y,z+.085],.033,iron)
  }
 }
}

// Restored kvernhus at the junction. Its exact footprint isn't mapped.
// Small inferred placement between existing trunks on the west bank.
function mill(site){
 const x=site.x+15.55,z=site.z-10.7,r=random(1785)
 const floor=site.height(x-1.55,z+1.825)+.222
 const g=site.g.near(180).local(x,floor,z)
 millBase(site,g,r)
 chute(site,g)
 g.box(0,.018,0,3.086,.11,3.632,0x49382b)
 for(let i=0;i<4;i++){
  const side=i%2,w=side?3.628:3.081
  const f=g.local(0,0,0,i*PI/2).local(0,0,side?1.54:1.814)
  const cladding=f.finish(wood,[3.84,0,0],[0,2.136,0])(0x836649)
  f.quad([-w/2,0,0],[w/2,0,0],[w/2,2.13,0],[-w/2,2.13,0],cladding,[.68,.73,1,.95])
  if(!side)f.tri([-w/2,2.13,0],[w/2,2.13,0],[0,2.984,0],cladding)
  const n=side?23:19
  for(let j=0;j<=n;j++){
   const u=w*(j/n-.5),h=side?2.13:2.971-.55*Math.abs(u)
   f.box(u,h/2,.015,.043,h,.044,0x745940)
  }
  if(side)windowFrame(f.local(-.314,0,.033),0,1.189,.565,.539)
 }
 const door=g.local(-.347,0,1.851)
 const plank=door.finish(wood,[3.54,0,0],[0,2.11,0])
 door.box(0,.932,.015,1.128,1.921,.125,0x423125)
 door.box(0,.897,.086,.919,1.756,.061,plank(0x96734c))
 for(const y of [.324,1.504])door.box(-.286,y,.124,.494,.059,.032,0x2c2a23)
 door.box(.348,.941,.146,.042,.203,.09,0x363329)
 door.box(0,1.916,.096,1.25,.071,.242,0x674d37,0,.128)
 door.box(0,-.139,.189,1.365,.263,.515,0x6e695e,-.025)
 turfRoof(g,r)
}

export function addTakleArchitecture(site){
 mill(site)
 for(const b of site.buildings){
  if(b.compact||![920042882,920042868,920042901,920042903].includes(b.id))continue
  const g=site.g.near(180).local(b.x,b.y,b.z,b.yaw)
  const utility=b.kind==='garages'||b.kind==='barn',h=utility?2.35+.107*b.w:2.78
  spouts(site,g.local(0,0,b.d/2),b.w,h)
  if(b.id===920042882)garage(site,g,b,h)
  else if(b.id===920042901)barn(site,g,b,h)
  else dwelling(site,g,b,b.id===920042868)
 }
}
