import {concrete, glass, tiles} from '../../../../village/finishes.js'

const stucco=[0xe2bd91,0xdad7c6,0xc8d3c8,0xe3cdac,0xd6a899,0xeee3cc,0xafc2ca]
const joinery=[0x294d45,0x633832,0x364450,0x494337]
const roofs=[0x994f3b,0x605953,0x884738,0x484e52,0xad5941]
const trim=0xf3eddd
const glazing=[0x324046,0x47585c,0x3a484d,0x5c6665].map(glass)
const granite={layer:concrete,color:0x88847b}

function panel(g,x,y,z,w,h,color){
  const l=x-w/2,r=x+w/2
  g.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],color)
}

function storefront(g,w,count,seed){
  const detail=g.near(180),paint=joinery[seed%joinery.length]
  const bay=(w-.86)/count,entry=seed%count
  panel(g,0,.22,.03,w-.7,3.02,paint)
  for(let i=0;i<count;i++){
    const x=(i+.5-count/2)*bay,door=i===entry
    const width=door?Math.min(1.24,bay-.27):bay-.27
    panel(g,x,door?.24:.58,.065,width,door?2.39:2.05,glazing[(seed+i)%3])
    panel(detail,x,2.13,.092,width,.09,paint)
    if(door){
      panel(detail,x,.24,.105,width,.37,paint)
      detail.box(x+width*.37,1.26,.137,.046,.44,.08,0xd0ac6a)
      detail.box(x,.12,.22,width+.27,.24,.52,granite)
    }else{
      panel(detail,x,.58,.09,.066,2.05,paint)
      detail.box(x,.54,.113,width+.1,.09,.19,granite)
      if(seed%3===1){
        detail.box(x,2.83,.51,bay-.09,.07,1.06,paint,0,.31)
        detail.box(x,2.61,1,bay-.09,.17,.06,paint)
      }
    }
  }
  detail.box(0,3.15,.095,w-.68,.055,.12,0xc4ac78)
}

export function shop(g,x,y,z,yaw,w,d,h,seed){
  const id=seed>>>0,body=g.local(x,y,z,yaw).near(1600)
  const wall={layer:concrete,color:stucco[id%stucco.length]}
  body.box(0,-1.34,0,w+.08,3.32,d+.08,granite)
  body.box(0,(h+.32)/2,0,w,h-.32,d,wall)

  // Hipped tile roof with a long ridge parallel to the street.
  const a=w/2+.29,b=d/2+.29,r=a-Math.min(a*.59,b*.78),rise=Math.min(4.3,b*.71)
  const cap=roofs[id%roofs.length],top=h+rise
  for(const s of [-1,1]){
    const slope=body.finish(tiles,[3.6,0,0],[0,-3.6*rise/b,3.6*s])
    body.quad([-s*a,h,s*b],[s*a,h,s*b],[s*r,top,0],[-s*r,top,0],slope(cap))
    const end=body.finish(tiles,[0,0,3.6],[s*3.6,-3.6*rise/(a-r),0])
    body.tri([s*a,h,s*b],[s*a,h,-s*b],[s*r,top,0],end(cap))
  }
  body.box(0,h-.075,0,w+.58,.15,d+.58,0x47433e)
  body.box(r*.57,top+.26,0,.74,1.68,.73,0x8d6858)
  body.near(600).box(r*.57,top+1.16,0,.9,.14,.89,0x434443)

  const mid=body.near(600),front=mid.local(0,0,d/2),fine=front.near(180)
  mid.box(0,h-.26,0,w+.35,.23,d+.35,trim)
  mid.box(0,3.36,0,w+.26,.22,d+.26,trim)
  const levels=h>=11.4?3:2,pitch=(h-3.55)/levels
  const count=Math.max(2,Math.round((w-.86)/2.52)),bay=(w-.86)/count
  storefront(front,w,count,id)
  for(const side of [-1,1]){
    front.box(side*(w/2-.18),h/2,0,.35,h-.42,.18,trim)
    fine.box(side*(w/2-.42),h/2,.11,.085,h-.32,.1,0x575956)
  }

  const ww=Math.min(1.36,bay*.63),wh=Math.min(2.04,pitch*.66)
  const rear=mid.local(0,0,-d/2,Math.PI)
  for(let floor=0;floor<levels;floor++){
    const sill=3.55+(floor+.5)*pitch-wh/2
    for(let i=0;i<count;i++){
      const x=(i+.5-count/2)*bay,pane=glazing[(id+floor*3+i)%4]
      panel(front,x,sill,.032,ww,wh,trim)
      panel(front,x,sill+.1,.064,ww-.2,wh-.2,pane)
      panel(rear,x,sill,.045,ww-.1,wh-.1,pane)
      panel(fine,x,sill+.08,.084,.065,wh-.16,trim)
      panel(fine,x,sill+wh*.64,.09,ww-.16,.068,trim)
      fine.box(x,sill,.103,ww+.19,.11,.22,trim)
      if(!floor)fine.box(x,sill+wh+.06,.085,ww+.22,.15,.2,trim)
    }
    for(const s of [-1,1]){
      const end=mid.local(s*w/2,0,0,s*Math.PI/2)
      for(const t of [-1,1])panel(end,t*d*.28,sill,.035,ww-.12,wh-.1,glazing[floor])
    }
  }
}
