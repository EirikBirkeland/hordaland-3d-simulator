import {wood,concrete,glass} from '../../../village/finishes.js'

const tar=0x37271e, pine=0x795035, bark=0x4b3223, edge=0x956842
const stone={layer:concrete,color:0x716f67}
const panes=[0x32505a,0x405862,0x293c44,0x556566,0x394748,0x614e38].map(glass)
const grass=[0x71863a,0x788c45,0x677f35,0x657f3b,0x758c41]
const mix=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x))
const lift=([x,y,z],d)=>[x,y+d,z]

// Roof planes fan out from irregular crowns. Keep the facets joined at
// their seams, with shorter grass on the upper slope and tufts at the rim.
function meadow(g,a,b,c,seed,random){
 const mat={layer:concrete,color:grass[seed%grass.length]}
 const mid=g.near(210),fine=g.near(85)
 const w=Math.hypot(a[0]-b[0],a[2]-b[2]),n=Math.ceil(w/.68)
 const rows=Math.ceil(Math.hypot(a[0]-c[0],a[2]-c[2])/.64)
 const at=(u,v)=>mix(mix(a,b,u),c,v)
 const tone=([x,,z])=>.91+.13*Math.sin(.8*x-1.5*z)+.09*Math.cos(2*x+1.9*z)+.15*random()
 for(let i=0;i<n;i++){
  let p=at(i/n,0),q=at((i+1)/n,0)
  let h=tone(p),j=tone(q)
  for(let k=1;k<=rows;k++){
   const r=at(i/n,k/rows),s=at((i+1)/n,k/rows),m=tone(r),o=tone(s)
   if(k===rows)g.tri(p,c,q,mat,[h,m,j])
   else g.quad(p,r,s,q,mat,[h,m,o,j])
   p=r;q=s;h=m;j=o
  }
 }
 const count=Math.ceil(w*(3+rows*.32))
 for(let i=0;i<count;i++){
  const v=i<2*w ? .008 : 1-Math.sqrt(random()),u=random()
  const [x,y,z]=at(u,v),l=.055+.13*random()
  const f=v<.02?mid:fine
  const color=random()<.4?0xb7b358:0x879c40
  f.tri([x-.055,y-.025,z],[x+l*.34,y+l,z-.028],[x+.063,y-.025,z],color,[.57,1.36,.54])
  fine.tri([x,y-.025,z-.064],[x-.022,y+l*.88,z+l*.5],[x,y-.03,z+.049],color,[.61,1.26,.56])
 }
 // A dark bark flashing, turf retainer and narrow timber fascia.
 g.quad(lift(a,-.17),lift(b,-.17),b,a,0x63552d,[.5,.5,1,1])
 g.quad(lift(a,-.41),lift(b,-.41),lift(b,-.17),lift(a,-.17),bark)
 g.tri(lift(a,-.41),lift(b,-.41),lift(c,-.41),tar)
 mid.rod(lift(a,-.205),lift(b,-.205),.063,pine,6)
 for(let i=0;i<n;i++){
  const p=mix(a,b,(i+.5)/n)
  fine.rod(lift(p,-.435),lift(p,-.115),.027,0x302b25,5)
 }
}

function glazing(g,w,h,door,random){
 const mid=g.near(210),fine=g.near(85)
 const slope=(random()-.5)*.3
 const l=-w/2,r=w/2,top=h-.19,bot=door ? .07 : .36+.25*random()
 const p=(u,v,d)=>[u,bot+(top-bot+slope*(u/w))*v,d]
 g.quad(p(l,0,.015),p(r,0,.015),p(r,1,.015),p(l,1,.015),tar)
 const split=door?r-.86:l+w*(.25+.3*random())
 const low=.6+.17*random()
 for(const [a,b] of [[l+.055,split-.035],[split+.035,r-.055]]){
  const transom=door&&a>split?1:low
  const pane=(v,t)=>{
   g.quad(p(a,v,.041),p(b,v,.041),p(b,t,.041),p(a,t,.041),
    panes[Math.floor(random()*panes.length)],[.51,.64,1.12,.98])
  }
  pane(.023,transom-.024)
  if(transom<1){
   pane(low+.008,.973)
   mid.rod(p(a,low-.008,.06),p(b,low-.008,.06),.043,pine,4)
  }
 }
 for(const x of [l,split,r])mid.box(x,(top+bot)/2+slope*x/(2*w),.063,.082,top-bot+.07+slope*x/w,.127,pine)
 mid.rod(p(l,1,.06),p(r,1,.06),.071,edge,4)
 mid.box(0,bot,.088,w+.17,.092,.186,edge)
 if(door)fine.rod([split+.13,.89,.146],[split+.13,1.23,.146],.027,0xd4ac60)
}

function gallery(g,w,depth){
 const mid=g.near(210),fine=g.near(85)
 const deck=g.finish(wood,[0,0,2.5],[3.8,0,0])
 g.box(0,-.115,depth/2,w,.23,depth,deck(0x896345))
 g.box(0,-.16,depth,w,.22,.13,bark)
 function rails(frame,len){
  const n=Math.ceil(len/1.6)
  frame.box(0,.96,0,len,.115,.17,pine)
  frame.box(0,.2,0,len,.125,.11,bark)
  for(let i=0;i<=n;i++)frame.box(len*(i/n-.5),.455,0,.12,1.01,.125,bark)
  for(let j=0;j<6*n;j++)frame.near(210).box(len*((j+.5)/(6*n)-.5),.56,0,.069,.73,.065,pine)
 }
 rails(g.local(0,0,depth),w)
 for(const side of [-1,1]){
  rails(g.local(side*w/2,0,depth/2,Math.PI/2),depth)
  mid.box(side*(w/2-.15),-1.59,depth-.25,.18,2.95,.18,bark)
  fine.rod([side*(w/2-.15),-1.34,depth-.24],[side*(w/2-.15),-.18,.16],.078,pine,4)
 }
}

function facet(g,a,b,wallHeight,floors,kind,random){
 const [x,z]=a,[u,v]=b,w=Math.hypot(u-x,v-z)
 // Clockwise in plan, with the local +Z axis facing out from each bay.
 const f=g.local((x+u)/2,0,(z+v)/2,Math.atan2(v-z,x-u))
 const mid=f.near(210),fine=f.near(85),l=-w/2,r=w/2
 const panel=(lo,hi,mat,tones)=>f.quad([l,lo,0],[r,lo,0],[r,hi,0],[l,hi,0],mat,tones)
 panel(-3.25,.05,stone,[.4,.4,.97,.97])
 panel(.05,wallHeight,f.finish(wood,[3.85,0,0],[0,3.5,0])(random()<.55?0x533727:0x5e3e2a),[.91,.86,.58,.58])
 f.box(l,wallHeight/2,0,.22,wallHeight,.25,bark)
 for(let y=-.22;y>-.95;y-=.32){
  let t=l
  while(t<r-.05){
   const len=Math.min(r-t,.37+.8*random())
   fine.box(t+len/2,y,0,len-.02,.28,.13+.09*random(),[0x898275,0x65605b,0x837e76][Math.floor(random()*3)])
   t+=len
  }
 }
 if(kind==='-'||w<1.42)return
 const pitch=wallHeight/floors,count=Math.max(1,Math.round(w/(kind==='h'?2.16:3.33)))
 for(let j=0;j<floors;j++){
  const level=f.local(0,j*pitch,0)
  if(j)level.box(0,0,0,w,.2,.19,tar)
  for(let i=0;i<count;i++){
   const bay=level.local(w*((i+.5)/count-.5),0,0)
   const door=(kind==='b'&&j>0)||(kind==='d'&&j===0&&i===Math.floor(count/2))
   const width=(w/count)*(kind==='h' ? .91 : kind==='s' ? .54 : .80)
   glazing(bay.local(0,kind==='s' ? .6 : 0,0),width,Math.min(2.54,pitch-.15)-(kind==='s' ? .7 : 0),door,random)
   mid.box(-w/(2*count)+.04,pitch/2,0,.115,pitch,.19,pine)
   if(kind==='b'&&j>0&&width>1.35)gallery(bay,w/count-.14,1.58)
  }
 }
}

// Footprint pieces follow the surveyed bends of the four hotel ways.
// A crown is [x, z, rise] and each edge has a facade type in plan order.
// b balcony, h panorama, s service side, d entrance, - shared wall.
function pavilion(g,random,y,h,floors,ring,crown,kinds,overhang=.85){
 const f=g.local(0,y,0),[cx,cz,rise]=crown,peak=[cx,h+rise,cz]
 const rim=ring.map(([x,z],i)=>{
  const k=overhang/Math.hypot(x-cx,z-cz)
  return [x+(x-cx)*k,h+.15+.1*Math.sin(i*1.9+cx),z+(z-cz)*k]
 })
 ring.forEach((a,i)=>{
  const j=(i+1)%ring.length
  facet(f,a,ring[j],h,floors,kinds[i],random)
  meadow(f,rim[i],rim[j],peak,i+Math.abs(Math.floor(cx)),random)
 })
}

export function hotel(g,random){
 const wing=(...args)=>pavilion(g,random,...args)
 // Reception, panoramic restaurant, low glazed passage and western annex.
 wing(4.64,6.12,2,[[-17,4],[-12,0],[-4,-6],[2,-3],[3.5,3],[-6.7,9.6],[-13.8,11]],[-6.7,2,1.94],'bb--hdb',1.15)
 wing(4.56,4.24,1,[[-9,-10.7],[-6.6,-16.8],[-2.2,-19.1],[3.5,-16.2],[3.7,-11.6],[1.6,-7.5],[-5,-4.5]],[-1.5,-11.6,1.61],'hhhhhd-',1.25)
 wing(4.54,3.42,1,[[-19,12.6],[-10.8,8],[-6.8,12.1],[-7.5,17.5],[-12,16.1],[-17.7,16.5]],[-12.8,12.4,1.26],'-dshhs')
 wing(4.7,2.94,1,[[-2,-3.2],[7,-6.2],[18,-11.2],[20,-7.8],[8,-2.8],[.6,.45]],[8,-4.5,.74],'hh-dd-',.54)
 // Two bends along the water and the narrow covered link to the outer wing.
 wing(4.82,5.83,2,[[16,-15.6],[19.1,-17.6],[24.1,-19.6],[26.2,-22.4],[32.4,-24.7],[33.5,-15.4],[25,-9.5],[19.5,-7.7]],[24,-15.4,1.39],'bbhb-ssh')
 wing(4.97,5.58,2,[[30.5,-23.7],[35.6,-24.6],[41.8,-25.5],[43.6,-22.1],[45.4,-19.6],[43.4,-16.5],[37.6,-14.9],[31,-15]],[38,-20.4,1.7],'bbh-sds-')
 wing(5.08,2.76,1,[[42.4,-19.7],[48.7,-29],[51,-27.2],[44.8,-18.6]],[46.5,-23.8,.71],'h-s-',.46)
 wing(5.35,5.78,2,[[44,-32.8],[48.4,-40],[47.3,-42.4],[51.6,-47.4],[59,-42.3],[56,-37],[59,-33.5],[56.8,-28.5],[52.7,-25]],[51.7,-35.6,1.43],'bhb-shsds')
 wing(5.74,5.5,2,[[52.5,-44],[58.1,-50.5],[62,-54.7],[65.6,-57.5],[71.3,-50.4],[67.4,-46.2],[57,-38]],[62.2,-47.7,1.51],'bbbhss-')
 // Detached return wing facing the entrance green.
 wing(5.66,5.61,2,[[45.2,-4.3],[47.8,-9.2],[54.2,-8.8],[55.1,-5.9],[56.3,6.5],[55,9.6],[47,9.7],[45.9,5.1],[47.2,2.5]],[50.6,.27,1.26],'bhsss-bhb')
 wing(5.83,5.18,2,[[46.7,8],[56.2,7.4],[57,16.7],[54.7,21.3],[48.2,20.3],[46.8,14.7],[48.1,12.4]],[52,14.6,1.34],'-shhbbd')
 wing(4.43,3.14,1,[[-33.8,15.4],[-30.8,10.1],[-24,11.6],[-22.4,17.2],[-26.1,21.8],[-31.8,21.6]],[-27.6,15,1.51],'s-sd-s')
 for(const [x,y,z] of [[-5,11.3,2.8],[-2,9.3,-11],[26,11.1,-16],[50,11.6,3],[62,11.7,-46]]){
  const f=g.local(x,y,z,.42)
  f.box(0,.51,0,.91,2.9,.74,stone)
  f.box(0,1.97,0,1.07,.127,.89,0x464244)
  f.box(0,2.11,0,.73,.16,.48,0x302a28)
  f.box(0,2.24,0,.89,.14,.62,0x565657)
 }
}
