import {station} from './verge.js'

const cream=0xfffeee,ink=0x131c21,blue=0x07579b,yellow=0xffc525,red=0xc72b28
const steel=0x9aa6a8,iron=0x586568,rubber=0x252b2d

// Mixed-case sign lettering in the village batch. Units run from the
// baseline to a cap height of 10. Ascenders and descenders keep their
// height even when a long name needs a slightly narrower typeface.
const strokes={
 A:[[0,0,3,10,4,10,7,0],[1,3,6,3]],
 B:[[0,0,0,10,5,10,6,9,6,6,5,5,0,5],[5,5,6,4,6,1,5,0,0,0]],
 D:[[0,0,0,10,4,10,6,8,6,2,4,0,0,0]],
 E:[[6,10,0,10,0,0,6,0],[0,5,5,5]],
 H:[[0,0,0,10],[0,5,6,5],[6,10,6,0]],
 K:[[0,0,0,10],[0,4,6,10],[2,6,6,0]],
 M:[[0,0,0,10,4,3,8,10,8,0]],
 S:[[6,9,5,10,1,10,0,9,0,6.5,1,5.5,5,4.5,6,3.5,6,1,5,0,1,0,0,1]],
 V:[[0,10,3,0,4,0,7,10]],
 a:[[0,6,1,7,4,7,5,6,5,0],[5,4,1,4,0,3,0,1,1,0,3,0,5,1]],
 d:[[5,10,5,0],[5,6,4,7,1.5,7,0,5.5,0,1.5,1.5,0,4,0,5,1]],
 e:[[0,3.5,5,3.5,5,5.5,3.5,7,1.5,7,0,5.5,0,1.5,1.5,0,4,0,5,1]],
 f:[[1,0,1,9,2,10,4,10],[0,7,4,7]],
 g:[[0,5.5,1.5,7,4,7,5,6,5,1,4,0,1.5,0,0,1.5,0,5.5],[5,7,5,-2,4,-3,1,-3,0,-2]],
 h:[[0,10,0,0],[0,5.5,2,7,4,7,5,6,5,0]],
 i:[[0,0,0,7],[0,9.5,0,10]],j:[[1,7,1,-2,0,-3,-1,-3],[1,9.5,1,10]],
 k:[[0,10,0,0],[0,2,5,7],[2,4,5,0]],l:[[0,10,0,0]],
 m:[[0,0,0,7],[0,6,1.5,7,3,7,4,6,4,0],[4,6,5.5,7,7,7,8,6,8,0]],
 n:[[0,0,0,7],[0,5.5,2,7,4,7,5,6,5,0]],
 o:[[0,1.5,0,5.5,1.5,7,3.5,7,5,5.5,5,1.5,3.5,0,1.5,0,0,1.5]],
 p:[[0,-3,0,7],[0,6,1,7,3.5,7,5,5.5,5,1.5,3.5,0,1,0,0,1]],
 r:[[0,0,0,7],[0,5,2,7,4,7]],
 s:[[5,6,4,7,1,7,0,6,0,5,1,4,4,3,5,2,5,1,4,0,1,0,0,1]],
 t:[[1,9,1,1,2,0,4,0],[0,7,4,7]],
 u:[[0,7,0,1,1,0,3,0,5,1.5],[5,0,5,7]],v:[[0,7,2.5,0,3.5,0,6,7]],
 0:[[0,2,0,8,1.5,10,4.5,10,6,8,6,2,4.5,0,1.5,0,0,2]],
 1:[[0,8,3,10,3,0]],
 3:[[0,9,1,10,5,10,6,9,6,6,5,5,2,5],[5,5,6,4,6,1,5,0,1,0,0,1]],
 4:[[5,0,5,10,4,10,0,4,0,3,6,3]],
 5:[[6,10,0,10,0,5,1,6,4.5,6,6,4.5,6,1.5,4.5,0,1,0,0,1]],
 7:[[0,10,6,10,2,0]],
 8:[[1,5,0,6,0,9,1,10,5,10,6,9,6,6,5,5,1,5,0,4,0,1,1,0,5,0,6,1,6,4,5,5]],
 9:[[0,1,1,0,4.5,0,6,1.5,6,8.5,4.5,10,1.5,10,0,8.5,0,6,1.5,4.5,4.5,4.5,6,6]],
 ' ':[]
}

const widths={i:3.4,l:3.4,j:4,f:7,t:7,r:7,' ':6,M:11,m:11,V:10,A:10}
function label(frame,text,x,y,w,h,color=ink){
 const g=frame.near(180),advance=c=>widths[c]??(c>='a'&&c<='z'?8:9)
 const width=[...text].reduce((n,c)=>n+advance(c),-3)
 const sx=Math.min(h/10,w/(width+1.6)),sy=h/10
 let u=x-width*sx*.5
 for(const ch of text){
  for(const a of strokes[ch])for(let i=2;i<a.length;i+=2){
   const p=u+a[i-2]*sx,q=y+(a[i-1]-5)*sy,r=u+a[i]*sx,s=y+(a[i+1]-5)*sy
   const k=.078*Math.min(h,12*sx)/Math.hypot(r-p,s-q)
   const along=(r-p)*k,up=(s-q)*k
   const corner=(X,Y,d,t)=>[X+along*d-up*t,Y+up*d+along*t,.041]
   g.quad(corner(p,q,-.65,-1),corner(r,s,.65,-1),corner(r,s,.65,1),corner(p,q,-.65,1),color)
  }
  u+=advance(ch)*sx
 }
}

function board(g,w,h,field,line){
 g.box(0,0,0,w,h,.036,steel)
 g.box(0,0,.019,w-.012,h-.012,.009,field)
 const f=g.near(180)
 for(const side of [-1,1]){
  f.box(0,side*(h/2-.038),.027,w-.068,.019,.006,line)
  f.box(side*(w/2-.038),0,.027,.019,h-.066,.006,line)
  f.box(0,side*h*.28,-.033,w*.9,.026,.029,iron)
 }
}

function disc(g,value){
 g.rod([0,0,-.017],[0,0,.008],.351,steel,28)
 g.rod([0,0,.008],[0,0,.019],.344,red,28)
 g.rod([0,0,.019],[0,0,.026],.266,cream,28)
 if(value)label(g,value,0,0,.405,.243)
}

// Direction of travel is local +Z on departure. In that frame the
// driver's right is negative X and the visible side of a sign faces -Z.
function mount(g,height,road,s,dir,w,h){
 const edge=road.w/2+.39+w/2
 const a=station(road,s,-dir*edge)
 const f=g.near(480).local(a.x,a.y,a.z,a.yaw+(dir===1?Math.PI:0))
 const legs=(w>1.18?[-.31*w,.31*w]:[0]).map(u=>{
  const p=f.local(u,0,-.081)
  return [u,height(p.x,p.z)-a.y]
 })
 const rise=Math.max(0,...legs.map(p=>p[1]))+1.57+h/2
 for(const [u,y] of legs){
  f.rod([u,y-.2,-.081],[u,rise+h*.33,-.081],.037,steel,8)
  const n=f.near(180)
  n.rod([u,y-.14,-.081],[u,y+.065,-.081],.094,0x858581,8)
  for(const k of [-.28,.28])n.box(u,rise+k*h,-.072,.098,.044,.102,iron)
 }
 return f.local(0,rise,0)
}

function guide(g,w,name,route){
 board(g,w,.57,yellow,ink)
 const f=g.near(180).local(-w/2,0,0)
 f.tri([.095,.03,.04],[.28,.03,.04],[.187,.163,.04],ink)
 f.box(.187,-.052,.038,.055,.19,.006,ink)
 if(route){
  const european=route.startsWith('E'),line=european?cream:ink
  f.box(.568,0,.031,.49,.28,.008,line)
  f.box(.568,0,.036,.457,.246,.004,european?0x09613c:cream)
  label(f,route,.568,0,.411,.142,line)
 }else{
  // Ferry pictogram for Duesund.
  f.quad([.4,-.089,.041],[.688,-.089,.041],[.746,-.017,.041],[.342,-.017,.041],ink)
  f.box(.544,.039,.037,.26,.115,.006,ink)
  f.box(.544,.12,.037,.084,.06,.006,ink)
  f.box(.544,-.126,.037,.391,.03,.006,ink)
  for(let i=-1;i<=1;i++)f.box(.544+i*.078,.039,.042,.041,.05,.003,cream)
 }
 label(f,name,(w+.78)/2,.008,w-.97,name.length<=5 ? .196 : .148)
}

function cone(f){
 f.box(0,.026,0,.382,.062,.382,rubber)
 const g=f.near(110)
 g.shadow(0,.008,0,.56,.56,.37)
 const edge=(i,y)=>[Math.sin(i*Math.PI/5)*(.156-.199*y),y,Math.cos(i*Math.PI/5)*(.156-.199*y)]
 for(let i=0;i<10;i++)for(const [a,b,c] of [[.055,.255,0xe54717],[.255,.39,cream],[.39,.595,0xe54717]]){
  f.quad(edge(i,a),edge(i+1,a),edge(i+1,b),edge(i,b),c)
 }
 g.disc(0,.596,0,.037,.037,ink)
}

// Temporary roadworks mark the limit of the rideable model. Leave the
// last stretch wide enough for a turn, with the cones on the margins.
function closure(g,height,road){
 const {length}=road,half=road.w/2
 const advance=mount(g,height,road,length-100.65,1,1.52,.78)
 board(advance,1.52,.78,0xff9e18,ink)
 label(advance,'Vegen stengd',0,.18,1.32,.155)
 label(advance,'100 m',0,-.144,1.16,.161)
 const end=mount(g,height,road,length-26,1,.73,.89)
 board(end,.73,.89,blue,cream)
 end.box(0,-.074,.035,.118,.51,.009,cream)
 end.box(0,.203,.035,.43,.19,.009,cream)
 end.box(0,.203,.042,.398,.161,.007,red)
 const a=station(road,length-.65)
 const frame=g.near(480).local(a.x,a.y,a.z,a.yaw+Math.PI)
 const near=frame.near(110)
 for(const side of [-1,1]){
  for(const d of [4,8,13]){
   const p=station(road,length-d,side*(half-.24))
   cone(g.near(240).local(p.x,p.y,p.z,p.yaw))
  }
  const f=frame.local(half*.5*side,0,0)
  for(const sign of [-1,1]){
   const x=sign*(half*.5-.32)
   f.box(x,.06,0,.293,.137,.86,rubber)
   f.box(x,.57,0,.084,1.12,.085,steel)
   f.near(110).shadow(x,.009,0,.51,1.08,.44)
   f.rod([x,1.19,-.066],[x,1.19,.072],.109,iron,12)
   f.rod([x,1.19,.072],[x,1.19,.098],.092,0xff7a0c,12)
   f.near(110).rod([x,1.19,.098],[x,1.19,.11],.056,0xffcf40,12)
  }
  for(const y of [.42,.926]){
   const width=half-.058
   f.box(0,y,.085,width,.229,.08,yellow)
   for(let i=0;i<5;i++)f.box((i-2)*width/5,y,.086,width/10,.231,.086,red)
  }
 }
 frame.rod([0,0,-.14],[0,2.06,-.14],.041,steel,8)
 near.box(0,.081,-.14,.28,.162,.84,rubber)
 disc(frame.local(0,2.03,-.081))
 const plate=frame.local(0,1.427,-.081)
 board(plate,1.1,.376,yellow,ink)
 label(plate,'Snu her',0,0,.89,.158)
}

export function directions({g,height,roads}){
 for(const road of roads){
  if(road.id!==441&&road.id!==442)continue
  const south=road.id===441,w=5-road.w/2-.41
  const post=(s,dir,width,h)=>mount(g,height,road,s,dir,width,h)
  function place(s,dir,name){
   const width=Math.min(w,.24+.213*name.length)
   const f=post(s,dir,width,.54)
   board(f,width,.54,blue,cream)
   label(f,name,0,.014,width-.19,.217,cream)
  }
  function limit(s,outbound,inbound){
   disc(post(s,1,.71,.7),outbound)
   disc(post(s,-1,.71,.7),inbound)
  }
  const street=post(122,1,w,.356)
  board(street,w,.356,cream,ink)
  label(street,south?'Austfjordvegen':'Andvikvegen',0,.02,w-.16,.137)
  guide(post(183,-1,w,.57),w,'Duesund')
  place(south?890:332,-1,'Masfjordnes')
  if(south){
   // Show both the next village and the onward route from the ferry.
   const advance=post(248,1,w,1.185)
   guide(advance.local(0,.3075,0),w,'Hope',road.ref)
   guide(advance.local(0,-.3075,0),w,'Bergen','E39')
   // OSM 367998006 → 367998000 → 608336223.
   disc(post(73,1,.71,.7),'40')
   limit(943,'50','40')
   limit(2047,'80','50')
   for(const [s,name] of [[2852,'Kvamme'],[5842,'Elvika'],[9022,'Hope']]){
    place(s-154,1,name)
    place(s+123,-1,name)
   }
   guide(post(4240,1,w,.57),w,'Hope',road.ref)
   guide(post(6730,-1,w,.57),w,'Duesund')
   guide(post(road.length-45,1,w,.57),w,'Bergen','E39')
  }else{
   guide(post(248,1,w,.57),w,'Bogen',road.ref)
   limit(74,'80','40')
   place(2490,1,'Bogen')
   place(2790,-1,'Bogen')
   closure(g,height,road)
  }
 }
}
