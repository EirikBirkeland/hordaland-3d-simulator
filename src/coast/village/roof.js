import {tiles,zinc as metal,glass} from './finishes.js'

// Local coordinates on either slope run from ridge (z = 0) to gutter.
// Tile laps and standing seams share edges with the roof skin. At the long
// sight lines across the sound, a second layer of decals would flicker.
const graphite = 0x383d40
const zinc = 0x616a6d
const sides = [-1,1]

function tint(rgb, k){
  const channel = n => Math.min(255, Math.round(((rgb>>n)&255)*k))
  return (channel(16)<<16)|(channel(8)<<8)|channel(0)
}

function covering(g,s,span,run,p){
  const c=tint(s.roof,.93+.016*((s.id*7)%9)),shadow=tint(c,.7)
  if(s.modern && c<0x82453b){
    const n=Math.ceil(span*2/.54)
    const pan=g.finish(metal,[16*span/n,0,0,n/16],[0,0,4.3])
    for(let i=0;i<n;i++){
      const l=(2*i/n-1)*span, r=(2*(i+1)/n-1)*span
      const finish=pan(i%4===1?tint(c,1.04):i%4===3?tint(c,.965):c)
      g.quad(p(l,0),p(l,run),p(r,run),p(r,0),finish,[1.04,.75,.79,1.04])
      // Standing seam folded up from the joint between steel pans.
      if(i)g.quad(p(l,0),p(l+.013,0,.033),p(l+.013,run,.033),p(l,run),shadow)
    }
  }else{
    const n=Math.ceil(Math.hypot(run,s.rise)/.347)
    const roll=g.finish(tiles,[4.72,0,0,s.id*.17],[0,0,12*run/n])
    for(let i=0;i<n;i++){
      const a=run*i/n, b=run*(i+1)/n
      const finish=roll(i%5===1?tint(c,1.035):i%3===0?tint(c,.975):c)
      const wash=1-.23*(i/n)**4
      g.quad(p(-span,a),p(-span,b,.029),p(span,b,.029),p(span,a),finish,
        [.88*wash,wash,1.04*wash,.94*wash])
      g.quad(p(-span,b,.029),p(-span,b),p(span,b),p(span,b,.029),shadow)
    }
  }
}

function rooflight(g,x,z,p,slope){
  const half=.43, dz=.61/Math.hypot(1,slope)
  const frame=(r,a,b,h,color)=>{
    g.quad(p(x-r,a,h),p(x-r,b,h),p(x+r,b,h),p(x+r,a,h),color)
  }
  // Raised curb and flashing around a single recessed pane.
  const pane=half-.056
  frame(half,z-dz,z-dz+.077,.126,0x364144)
  frame(half,z+dz-.077,z+dz,.126,0x364144)
  for(const sign of sides){
    const a=x+sign*half, b=z+sign*dz, i=x+sign*pane
    g.quad(p(a,z-dz),p(a,z+dz),p(a,z+dz,.126),p(a,z-dz,.126),graphite)
    g.quad(p(x-half,b),p(x+half,b),p(x+half,b,.126),p(x-half,b,.126),graphite)
    g.quad(p(a,z-dz+.077,.126),p(i,z-dz+.077,.11),p(i,z+dz-.077,.11),p(a,z+dz-.077,.126),0x4d585b)
    const f=b-sign*.077
    g.quad(p(x-half,f,.126),p(x+half,f,.126),p(x+pane,f,.11),p(x-pane,f,.11),graphite)
  }
  frame(pane,z-dz+.077,z+dz-.12,.11,glass(0x364550))
  frame(pane,z+dz-.12,z+dz-.077,.11,0x9ba7a8)
}

function flue(g,s,peak,slope){
  const x=s.w*(s.id%2?.17:-.21), z=.49
  const y=peak-z*slope
  const hat=peak+.79+.06*(s.id%4)
  // Sheet apron follows the pitch. Place the stove pipe on the sheltered
  // side of the ridge, clear of rooflights and of the ridge cap.
  const half=s.modern?.247:.385
  g.box(x,y+.045,z,2*half,.057,2*half*Math.hypot(1,slope),graphite,0,Math.atan(slope))
  if(s.modern){
    g.rod([x,y-.13,z],[x,hat,z],.131,graphite,9)
    g.near(210).rod([x,hat-.11,z],[x,hat,z],.141,0x222629,9)
    g.rod([x,hat,z],[x,hat+.088,z],.181,0x4d5457,9)
  }else{
    const lower=y-.26, finish=[0x6b6962,0x8b6453,0x4e5454,0x938f85][s.id%4]
    g.box(x,(hat+lower)/2,z,.52,hat-lower,.49,finish)
    g.box(x,hat,z,.64,.092,.61,graphite)
    g.box(x,hat+.10,z,.45,.12,.42,0x232827)
    g.box(x,hat+.185,z,.62,.055,.59,zinc)
  }
  if(s.levels===2 || s.w>15){
    const mid=g.near(210), f=s.d*.31, h=peak-f*slope
    mid.box(-x,h+.11,f,.26,.44,.26,graphite)
    mid.box(-x,h+.29,f,.35,.073,.35,tint(s.roof,1.18))
  }
}

function rainwater(g,s,span,run,edge,height,front){
  const under=edge-.166, back=run+.003, lip=run+.132
  const a=[-span,edge-.047,back], b=[-span,under,back+.04], c=[-span,under,lip-.019], d=[-span,edge-.047,lip]
  const other=([,y,z])=>[span,y,z]
  g.quad(a,b,other(b),other(a),0x282f30)
  g.quad(b,c,other(c),other(b),graphite)
  g.quad(c,d,other(d),other(c),0x464d50)
  g.quad(a,b,c,d,graphite)
  g.quad(other(d),other(c),other(b),other(a),graphite)
  const mid=g.near(210), x=s.w/2-.15, z=s.d/2+.105
  const outlet=[x,under+.01,run+.075], elbow=[x,under-.101,run+.075], pipe=[x,under-.37,z]
  mid.rod(outlet,elbow,.055,graphite,6)
  mid.rod(elbow,pipe,.049,graphite,6)
  // The two downhill corners can sit well above grade on a rock shelf.
  const cos=Math.cos(s.yaw),sin=Math.sin(s.yaw),sign=front?1:-1
  const ground=height(s.x+sign*(cos*x+sin*z),s.z+sign*(cos*z-sin*x))-s.y
  mid.rod(pipe,[x,Math.min(-.12,ground-.06),z],.046,graphite,6)
  for(let y=.4;y<under-.42;y+=1.8)
    g.near(90).box(x,y,z-.033,.104,.043,.173,zinc)
}

function pitch(g,s,span,run,peak,slope,front,height){
  const p=(x,z,offset=0)=>[x,peak-z*slope+offset,z]
  const edge=peak-run*slope
  const trim=s.modern?tint(s.trim,.84):s.trim
  covering(g,s,span,run,p)
  // Shaded soffit, eaves board, stepped bargeboards and metal capping.
  g.quad(p(-span,run,-.2),p(-span,0,-.2),p(span,0,-.2),p(span,run,-.2),tint(trim,.58))
  g.quad(p(-span,run),p(-span,run,-.2),p(span,run,-.2),p(span,run),trim)
  for(const side of sides){
    const end=span*side, inner=end-side*.09
    g.quad(p(end,0,-.2),p(end,run,-.2),p(end,run,.038),p(end,0,.038),trim)
    g.near(210).quad(p(inner,0,.038),p(inner,run,.038),p(end,run,.038),p(end,0,.038),zinc)
  }
  g.quad(p(-span,0,.09),p(-span,.139,.035),p(span,.139,.035),p(span,0,.09),tint(s.roof,1.1))
  rainwater(g,s,span,run,edge,height,front)
  if(front && (s.id%3===0 || s.w>15)){
    const detail=g.near(210)
    rooflight(detail,.19*s.w,run*.49,p,slope)
    if(s.w>13)rooflight(detail,.19*s.w-1.08,run*.49,p,slope)
  }
}

export function roof(v){
  for(const s of v.sites){
    if(!['cabin','house','farm','office'].includes(s.kind))continue
    const g=v.g.local(s.x,s.y,s.z,s.yaw)
    const roofSpan=s.w*.5+(s.modern?.26:.36)
    const run=s.d*.5+(s.modern?.32:.435)
    const peak=s.h+s.rise+.183, slope=s.rise*2/s.d
    pitch(g,s,roofSpan,run,peak,slope,true,v.height)
    const back=g.local(0,0,0,Math.PI)
    pitch(back,s,roofSpan,run,peak,slope,false,v.height)
    flue(back,s,peak,slope)
  }
}
