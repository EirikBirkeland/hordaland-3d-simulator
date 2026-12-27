// Staged ranges in body lengths. Reef fish compete over small feeding
// patches, den residents over a rock entrance. A zero marks visitors that
// can give way but don't claim a patch of their own.
const reef={goldsinny:4.5,'ballan-wrasse':3.6,'cuckoo-wrasse':4,'red-wrasse':0,
 corkwing:4,'rock-cook':3.5,lumpsucker:3}
const dens={wolffish:2.1,conger:1.35,tusk:2.4,eel:0}
const {min,max,hypot,cos,sin}=Math
const present=(a,t)=>!a.dead&&!a.absent&&a.alive!==false&&a.awake!==false&&(a.visibility??1)>.28&&
 (a.arrivedAt==null||t>=a.arrivedAt+2)
const free=(a,t)=>present(a,t)&&!a.pilot&&!a.cleaning&&!a.sheltering&&!a.memory?.interest&&!(a.fedUntil>t)&&!(a.fear>.1)&&!(a.hunt>.1)
const distance2=(p,q)=>(p.x-q.x)**2+(p.y-q.y)**2+(p.z-q.z)**2
function reach(a,group){
 // Only some rock cooks hold a patch. The others can still yield.
 if(a.id==='rock-cook'&&!a.station&&a.seed>.5)return 0
 return a.length*group[a.id]*(1+.025*min(5,a.memory?.wins??0))
}

export function territories(fish,ground){
 const residents=[],members=new Map()
 for(const a of fish){
  const group=Object.hasOwn(reef,a.id)?reef:dens
  if(a.guest||!Object.hasOwn(group,a.id))continue
  a.territory=null
  const r={a,group,radius:reach(a,group),scan:4+4*a.seed,ready:0,away:0,
   pair:null,last:null,note:null,returning:false}
  residents.push(r)
  members.set(a,r)
 }
 // Stable precedence if two neighbours arrive at the same empty cleft.
 residents.sort((p,q)=>q.a.length-p.a.length)

 function claim(r){
  // Recompute reach for a new recruit. On the coast the refuge is
  // temporary kelp cover, so claims stay centred on the home ledge.
  const {a,group}=r,radius=reach(a,group)
  const p=a.coast?a.home:a.refuge??a.home
  if(!p||distance2(a.pos,p)>(1.35*radius)**2)return
  for(const b of residents){
   const patch=b.a.territory
   if(b.group===r.group&&patch&&distance2(p,patch)<(.55*(radius+patch.radius))**2)return
  }
  a.territory={x:p.x,y:p.y,z:p.z,radius}
  r.radius=radius
  r.returning=false
  r.away=0
 }

 function challenge(r,t){
  const {a,radius}=r,patch=a.territory
  if(distance2(a.pos,patch)>radius**2)return
  let rival=null,nearest=radius**2
  for(const other of residents){
   const b=other.a
   if(r===other||other.group!==r.group||other.pair||other.ready>t||!free(b,t))continue
   // Partners at the cleaning station and the two cuckoo wrasse
   // forms can share their patch even between visits.
   if(a.station&&b.station||a.id==='cuckoo-wrasse'&&b.id==='red-wrasse')continue
   if(b.length>1.17*a.length||b.length<.28*a.length)continue
   const p=a.pos,q=b.pos,d=distance2(q,patch)
   if(d>=nearest||distance2(p,q)>(1.18*radius)**2)continue
   if(b.territory&&distance2(q,b.territory)<(.72*other.radius)**2)continue
   if(ground.bed(.5*(p.x+q.x),.5*(p.z+q.z))>.5*(p.y+q.y))continue
   nearest=d
   rival=other
  }
  if(!rival)return
  // Only the last encounter on this patch matters. A different fish of
  // the same species and size still gets the ordinary first challenge.
  const familiar=r.last?.rival===rival
  r.pair=rival.pair={owner:r,rival,start:t,display:familiar&&r.last.won,retry:familiar&&!r.last.won}
 }

 function settle(r,t){
  const {a,radius,pair}=r,b=pair.rival,patch=a.territory
  const active=patch&&free(a,t)&&free(b.a,t)
  const inside=active&&distance2(a.pos,patch)<=(1.12*radius)**2
  const d=active?distance2(b.a.pos,patch):Infinity
  const elapsed=t-pair.start
  if(inside&&d<=(1.22*radius)**2&&elapsed<=2.4+a.seed)return

  // A flight, a long gap while the reef was culled, or a draw at the
  // boundary teaches neither fish anything about the other.
  const resolved=active&&elapsed<5
  const won=resolved&&inside&&d>radius**2
  const lost=resolved&&d<(.8*radius)**2
  if(won||lost)r.last={rival:b,won,time:t}
  if(won&&a.memory){
   a.memory.wins=min(20,(a.memory.wins??0)+1)
   patch.radius=r.radius=reach(a,r.group)
  }
  r.pair=b.pair=null
  r.ready=b.ready=t+(lost?5+4*a.seed:7+6*a.seed)
  r.returning=!!patch&&distance2(a.pos,patch)>(.58*r.radius)**2
 }

 function update(t,h){
  if(!(h>0))return
  for(const r of residents){
   const {a,radius,pair}=r,patch=a.territory
   if(r.note){
    if(a.memoryNote===r.note)a.memoryNote=null
    r.note=null
   }
   if(patch){
    // Keep a claim through brief flights. Vacated shelters become
    // available to the next visitor, including after a successful hunt.
    r.away=distance2(a.pos,patch)>(2*radius)**2?r.away+h:0
    if(!present(a,t)||r.away>24){a.territory=null;r.returning=false}
   }
   const last=r.last
   if(last&&(!a.territory||t-last.time>65||!present(last.rival.a,t)||
      last.rival.a.arrivedAt>last.time||a.arrivedAt>last.time))r.last=null
   if(pair&&pair.owner===r)settle(r,t)
   if(!radius||r.pair||r.scan>t||r.ready>t||a.pilot||!present(a,t))continue
   r.scan=t+.32+.21*a.seed
   if(!a.territory)claim(r)
   if(a.territory&&free(a,t)&&!r.returning)challenge(r,t)
  }
 }

 // Add to the existing shoal steering, preserving collision avoidance,
 // species turn rates, the terrain test and the player's exclusive helm.
 function steer(a,t,n,o){
  const r=members.get(a)
  if(!r||!free(a,t))return
  const {pair,radius}=r,patch=a.territory,p=a.pos
  const cruise=a.profile.cruise,weight=max(.17,cruise)
  if(!pair){
   if(!patch)return
   const dx=patch.x-p.x,dz=patch.z-p.z,d=hypot(dx,dz)
   if(d<.58*radius)r.returning=false
   if(d>1.22*radius)r.returning=true
   if(!r.returning)return
   const k=2.55*weight/max(.01,d)
   n.x+=k*dx;n.z+=k*dz
   o.speed=max(o.speed,1.05)
   a.activity='Returning to territory'
   return
  }
  const defending=pair.owner===r
  const b=(defending?pair.rival:pair.owner).a
  const centre=pair.owner.a.territory
  if(!centre||!free(b,t))return
  const dx=pair.rival.a.pos.x-pair.owner.a.pos.x,dz=pair.rival.a.pos.z-pair.owner.a.pos.z
  const d=hypot(dx,dz),gap=.54*(a.length+b.length)
  const ux=d>.001?dx/d:cos(6.28*b.seed),uz=d>.001?dz/d:sin(6.28*b.seed)
  // Fan the fins and turn first. Only accelerate once pointing the right
  // way, and peel sideways before the two bodies could meet.
  // A familiar retreat lets the owner show its flank and hold back
  // while the visitor leaves. Resume pursuit if the display fails.
  const elapsed=t-pair.start,display=pair.display?min(1,max(0,(1.5-elapsed)*2)):0
  let room=min(1,max(0,(d-gap)/(.5*gap)))
  if(display){
   if(defending)room*=1-.8*display
   a.memoryNote=r.note=defending?'Displaying to a rival that yielded before.':'Giving way to a familiar defender.'
  }
  let side=defending?(1-room)*(a.seed<.5?-1:1):0
  // The visitor also remembers the patch. Veer toward its outer edge
  // instead of passing through the centre when the owner is off-axis.
  if(!defending&&display)side=.55*display*((p.z-centre.z)*ux-(p.x-centre.x)*uz)/centre.radius
  if(defending&&pair.retry){
   // After an unsuccessful defence, cut across the rival's path.
   // Lead only its transverse motion, fading out near body contact.
   const across=-sin(b.heading)*ux-cos(b.heading)*uz
   side+=room*across*min(.55,.6*(b.speed??0)/max(d,.01))
   a.memoryNote=r.note='Intercepting a rival that held its ground.'
  }
  const forward=defending?room:1,x=forward*ux-side*uz,z=forward*uz+side*ux
  const align=max(0,cos(a.heading)*x-sin(a.heading)*z)
  const delay=defending?(pair.retry?.18:.42):(display?0:.12)
  const drive=min(1,max(0,(elapsed-delay)*3))*min(1,align)*forward
  n.x+=3.6*weight*x;n.z+=3.6*weight*z
  n.y+=defending?max(-.11,min(.11,b.pos.y-p.y)):.06
  o.speed=min(.55*a.profile.burst/cruise,.38+drive*(defending?1.85:2.6))
  o.beat=.85+.47*drive
  o.bend=.68+.53*drive
  o.fin=defending?1.7-.5*drive:1.2
  a.activity=defending?'Defending territory':'Yielding ground'
 }
 return {update,steer}
}
