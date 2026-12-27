import {glass,wood} from '../../../../village/finishes.js'

const cream=0xf0e4c7, gold=0xe5b255, iron=0x2a2723
const shops=[0x24483f,0x612b22,0x403633,0x283d48]
const panes=[0x39454b,0x283439,0x47565b,0x383736].map(glass)

// The fronts face local +Z. Keep thin glazing bars in the same batches
// as nearby details, using only their outward faces.
function panel(g,x,y,z,w,h,paint,tones){
  const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
  g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],paint,tones)
}

export function facades(f,width,height,color,id){
  const mid=f.near(360), close=f.near(90)
  const half=width/2, rise=width*.47, floor=height/3
  const trim=id%3===1?0xd6bd8b:cream, shop=shops[id%shops.length]
  const boards=f.finish(wood,[0,3.8,0],[4,0,0])
  f.tri([-half,height,0],[half,height,0],[0,height+rise,0],boards(color),[1,1,.74])
  for(const side of [-1,1]){
    mid.box(side*half/2,height+rise/2-.13,.09,Math.hypot(half,rise),.16,.18,
      id%2?trim:shop,0,0,-side*Math.atan(.94))
    mid.box(side*(half-.1),height/2,.045,.17,height,.12,id%3?trim:shop)
  }
  for(let row=1;row<=3;row++){
    mid.box(0,row*floor,.07,width,.12,.16,row===1?shop:trim)
  }

  function sash(x,y,w,h,key){
    panel(f,x,y,.035,w,h,trim)
    panel(f,x,y,.055,w-.15,h-.16,panes[key%4],[.6,.7,1.22,1.15])
    panel(close,x,y,.08,.055,h-.14,trim)
    for(const s of [-1,1])panel(close,x,y+s*(h-.16)/6,.084,w-.15,.034,trim)
    close.box(x,y-h/2,.09,w+.14,.085,.2,trim)
    close.box(x,y+h/2,.075,w+.09,.065,.16,trim)
  }

  const count=Math.max(3,Math.round(width/1.8)), bay=(width-.42)/count
  for(let row=1;row<=2;row++){
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*bay
      sash(x,(row+.5)*floor,Math.min(1.23,bay*.7),floor*.53,id+i+row)
    }
  }
  const attic=width>7?3:2
  for(let i=0;i<attic;i++){
    sash((i-(attic-1)/2)*width*.19,height+rise*.26,width*.125,rise*.31,id+i)
  }
  if([0,2,3,4,6,8].includes(id)){
    const y=height+rise*.61,r=id===4?.66:.39
    mid.rod([0,y,0],[0,y,.12],r+.085,trim,18)
    mid.rod([0,y,.12],[0,y,.15],r,id===4?cream:panes[0],18)
    if(id===4){
      // Enhjørningen clock and the carved red unicorn over the doorway.
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6
        close.box(.55*Math.sin(a),y+.55*Math.cos(a),.17,.048,.094,.035,iron,0,0,-a)
      }
      mid.rod([0,y,.2],[.39,y+.27,.2],.04,iron,5)
      mid.rod([0,y,.2],[-.24,y+.21,.2],.045,iron,5)
      const mark=mid.local(-.53,3.57,.41)
      mark.box(0,-.02,-.16,.32,.3,.55,cream)
      mark.rod([0,0,0],[.12,.71,0],.19,0x69271b)
      mark.rod([.12,.62,0],[.28,1.01,0],.127,0x69271b)
      mark.rod([.25,.99,0],[.55,.91,0],.106,0x69271b)
      mark.rod([.35,1.04,0],[.49,1.34,0],.027,gold)
      for(const s of [-1,1])mark.rod([.06,.44,s*.1],[-.31,.64+s*.11,s*.11],.059,0x69271b)
    }else{
      panel(mid,0,y,.17,r*2,.058,trim)
      panel(mid,0,y,.171,.058,r*2,trim)
    }
  }else sash(0,height+rise*.65,.105*width,rise*.23,id)

  // Raised shopfront, divided display windows and a panelled entrance.
  panel(f,0,.49*floor,.065,width-.42,.96*floor,shop)
  const door=Math.floor((count-1)/2)+(count%2===0?id%2:0)
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*bay, w=bay-.15
    if(i===door){
      panel(mid,x,.41*floor,.09,w,.78*floor,trim)
      panel(mid,x,.41*floor,.11,w-.14,.74*floor,shop)
      panel(mid,x,.54*floor,.125,w-.28,.4*floor,panes[1])
      close.box(x+w*.31,.33*floor,.16,.055,.27,.085,gold)
      close.box(x,.07,.25,w+.1,.14,.54,0x776d5c)
    }else{
      panel(mid,x,.47*floor,.085,w,.62*floor,trim)
      panel(mid,x,.47*floor,.105,w-.1,.62*floor-.1,panes[(i+id)%4],[.38,.48,1.3,1.2])
      panel(close,x,.64*floor,.13,w,.05,trim)
      panel(close,x,.47*floor,.132,.045,.62*floor,trim)
      close.box(x,.16*floor,.12,w+.08,.09,.25,shop)
    }
  }
  mid.box(0,.91*floor,.115,width-.4,.145*floor,.14,id%2?trim:shop)
  // Projecting gilt fish on a wrought bracket, visible along the street.
  if(id%2===0){
    const x=half-.35,y=floor-.32
    mid.box(x,y+.32,.63,.055,.055,1.32,iron)
    for(const z of [.55,1])mid.box(x,y+.17,z,.03,.3,.03,iron)
    mid.quad([x,y,.29],[x,y-.18,.74],[x,y,1.13],[x,y+.14,.74],gold)
    mid.tri([x,y,1.02],[x,y-.17,1.28],[x,y+.17,1.28],gold)
  }
}
