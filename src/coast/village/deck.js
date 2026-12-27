// The mapped footprints describe the buildings. These small outdoor spaces
// are inferred, and shrink or disappear where the rock or road is too close.
const tread = .29
const clamp = (x,lo,hi)=>Math.max(lo,Math.min(hi,x))

function occupied(v,s,roads,x,z){
  for (const b of v.sites){
    if (s===b || Math.abs(x-b.x)+Math.abs(z-b.z)>b.w+b.d+3) continue
    const c=Math.cos(b.yaw), t=Math.sin(b.yaw)
    if (Math.abs((x-b.x)*c-(z-b.z)*t)<b.w/2+.8 &&
        Math.abs((x-b.x)*t+(z-b.z)*c)<b.d/2+.8) return true
  }
  for (const road of roads){
    const limit=road.w*.5+1, pts=road.points
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1], b=pts[i]
      if(x<Math.min(a[0],b[0])-limit || x>Math.max(a[0],b[0])+limit ||
         z<Math.min(a[1],b[1])-limit || z>Math.max(a[1],b[1])+limit)continue
      const dx=b[0]-a[0], dz=b[1]-a[1]
      const f=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1)
      if((x-a[0]-f*dx)**2+(z-a[1]-f*dz)**2<limit*limit)return true
    }
  }
  return false
}

function porch(v,s,w,d){
  const {yaw,id}=s, c=Math.cos(yaw), t=Math.sin(yaw)
  const door=s.doorX??0, y=s.y-.055
  const mid=clamp(door,-(s.w-w)*.5,(s.w-w)*.5)
  const left=mid-w*.5, right=mid+w*.5
  if(door-left<.85 || right-door<.85)return false
  const radius=Math.hypot(s.w/2,s.d/2+d+8*tread)+3
  const roads=v.roads.filter(r=>r.points.some(([x,z])=>
    Math.abs(x-s.x)<radius+r.w && Math.abs(z-s.z)<radius+r.w))
  // Measure z outwards from the facade, with local y=0 at the decking.
  function at(u,f){
    return {x:s.x+c*u+t*(s.d*.5+f),z:s.z-t*u+c*(s.d*.5+f)}
  }
  function drop(u,f,check=false){
    const {x,z}=at(u,f)
    return check&&occupied(v,s,roads,x,z) ? Infinity : y-v.height(x,z)
  }
  let deepest=0
  for(let j=0;j<=Math.ceil(w);j++){
    const u=left+w*j/Math.ceil(w)
    for(let i=0;i<=4;i++){
      const h=drop(u,d*i/4,i===4||i===2)
      if(h<.035 || h>(d<=1.24?7:3.6))return false
      deepest=Math.max(deepest,h)
    }
  }
  // Find a landing with uniform risers. A steep drop calls for a closed
  // balcony entered only from the house.
  let n=-1, rise=0
  for(let i=0;i<=8;i++){
    const f=d+i*tread
    const h=drop(door,f,true)
    if(!Number.isFinite(h))break
    if(h>(i+1)*.185)continue
    if(h<0||Math.abs(drop(door-.52,f)-h)>.17||Math.abs(drop(door+.52,f)-h)>.17)break
    if(i>0&&h/(i+1)<.1)break
    rise=h/(i+1)
    n=i
    break
  }
  const pos=at(0,0), g=v.g.local(pos.x,y,pos.z,yaw), near=g.near(90), detail=g.near(210)
  const post=id%3===0?0x424542:s.trim
  const board=[0x968473,0x928776,0xa99881,0x887a68][id%4]
  function block(x,z,w,d,bottom,top){
    v.ctx.blocks.push({...at(x,z),yaw,w,d,bottom:y+bottom,top:y+top})
  }
  v.ctx.decks.push({...at(mid,d*.5),yaw,w,d,y,thickness:.19})
  g.box(mid,-.095,(d-.12)/2,w,.19,d+.12,board)
  detail.box(mid,-.134,d,w+.016,.081,.03,0x736657)
  near.shadow(mid,.009,.13,w,.42,.35)
  for(let f=.125;f<d-.01;f+=.125){
    near.quad([left,.004,f],[left,.004,f+.006],[right,.004,f+.006],[right,.004,f],0x5f5446)
  }
  const bays=Math.ceil((w-.38)/2.2)
  if(deepest>.5 && deepest<=3.6){
    detail.box(mid,-.245,d-.19,w-.21,.16,.125,0x665849)
    detail.box(mid,-.245,-.025,w-.21,.16,.16,0x504942)
  }
  for(let i=0;i<=bays;i++){
    const u=left+.19+(w-.38)*i/bays, f=d-.19, h=drop(u,f)
    if(h<=.18)continue
    if(deepest>3.6){
      // Bracket a shallow balcony against the concrete basement, instead
      // of running stilts all the way to the bottom of a steep bank.
      g.box(u,-.71,-.055,.106,1.08,.13,0x4d5250)
      g.box(u,-.655,.472,.089,.105,1.53,0x4d5250,0,-.741)
      continue
    }
    g.box(u,-(h+.24)/2,f,.135,h+.06,.135,0x655c50)
    detail.box(u,-h+.012,f,.25,.28,.25,0x7b7a71)
    if(h>.62)block(u,f,.14,.14,-h,-.19)
  }
  if(deepest>.5 || n<0 || n>=3){
    // A post-and-cap silhouette at distance, narrow timber pickets or
    // powder-coated horizontal rails only when the gaps are visible.
    function guard(a,b,f,side=false){
      const span=b-a, m=(a+b)/2
      const r=side?g.local(f,0,m,-Math.PI/2):g.local(m,0,f)
      block(side?f:m,side?m:f,side?.1:span,side?span:.1,0,.98)
      const bays=Math.ceil(span/1.56)
      for(let j=0;j<=bays;j++){
        if(side&&j===bays)continue
        r.box(span*(j/bays-.5),.464,0,.079,.928,.079,post)
      }
      r.box(side?-.068:0,.95,0,side?span-.056:span+.08,.052,.114,post)
      const infill=r.near(210)
      if(id%3===0){
        for(const h of [.19,.43,.67])infill.box(0,h,0,span,.04,.033,post)
      }else{
        infill.box(0,.119,0,span,.063,.056,post)
        const count=Math.ceil(span/bays/.129)
        for(let j=1;j<bays*count;j++){
          if(j%count===0)continue
          const x=span*(j/(bays*count)-.5)
          infill.quad([x-.021,.13,0],[x+.021,.13,0],[x+.021,.932,0],[x-.021,.932,0],post)
        }
      }
    }
    guard(.09,d-.05,left+.05,true)
    guard(.09,d-.05,right-.05,true)
    if(n<0)guard(left+.05,right-.05,d-.05)
    else{
      guard(left+.05,door-.59,d-.05)
      guard(door+.59,right-.05,d-.05)
    }
  }
  if(n>0){
    for(let i=1;i<=n;i++){
      const f=d+(i-.5)*tread
      g.box(door,-rise*i-.024,f,1.18,.048,tread+.018,board)
      v.ctx.decks.push({...at(door,f),w:1.18,d:tread,yaw,y:y-rise*i,thickness:.05})
    }
    const pitch=Math.atan2(rise,tread), length=Math.hypot(tread,rise)*n
    const z=d+tread*n/2
    for(const u of [door-.54,door+.54]){
      g.box(u,-rise*(n+1)/2-.095,z,.075,.18,length,0x695d51,0,pitch)
      if(n>=3){
        g.box(u,.905-rise*n/2,z,.08,.057,length+.16,post,0,pitch)
        g.box(u,.43-rise*n,d+tread*n-.025,.072,.95,.072,post)
        detail.box(u,.416-rise*n/2,z,.04,.047,length+.05,post,0,pitch)
        block(u,z,.075,tread*n,-rise*n,.905)
      }
    }
  }
  // Bench with a raked back and a matching low coffee table. Keep the
  // path from the stair to the threshold open.
  if(w>4.7 && d>2 && id%3!==1){
    const side=door-left>right-door?-1:1, u=side<0?left+1.12:right-1.12
    const f=d/2-.43
    detail.box(u,.428,f,1.52,.067,.5,0x927756)
    detail.box(u,.665,f-.262,1.52,.337,.048,0x82694f,0,-.19)
    for(const end of [-.62,.62]){
      detail.box(u+end,.207,f,.06,.414,.41,0x41413c)
      detail.box(u+end*.71,.18,f+.79,.056,.36,.39,0x444642)
    }
    detail.box(u,.368,f+.79,1.07,.048,.49,0xab9374)
    near.shadow(u,.01,f+.37,1.72,1.69,.28)
    block(u,f+.37,1.52,1.33,0,.82)
  }
  return true
}

export function deck(v){
  for(const s of v.sites){
    if(!['cabin','house','farm'].includes(s.kind)||s.w<2.7)continue
    const wide=s.kind==='cabin'||s.id%2===1
    const breadth=Math.min(5.54+.42*((s.id*5)%7),s.w*.82)
    if(wide&&porch(v,s,breadth,2.28+.29*(s.id%4)))continue
    if(s.w>4&&porch(v,s,3.08+.21*(s.id%5),1.57+.14*(s.id%4)))continue
    porch(v,s,2.28,1.24)
  }
}
