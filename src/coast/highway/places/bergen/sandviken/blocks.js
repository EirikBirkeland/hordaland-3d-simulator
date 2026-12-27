import {concrete,glass,tiles} from '../../../../village/finishes.js'

const plaster=[0xe0d8c4,0xd1cec4,0xdcc9aa,0xc7c9bc,0xe1d8cd]
const roofs=[0x914837,0x803f34,0x9e513d,0x754036]
const balconyPaint=[0xe3dfd1,0xc5d0cc,0xdad5bd]
const panes=[0x314046,0x414c50,0x293537,0x555854,0x344348].map(glass)
const trim=0xeee9dc

// Wall frames face +Z. Keep repeated windows to a single shaded quad at distance.
function panel(g,x,y,z,w,h,color,tones){
  const l=x-w/2,r=x+w/2
  g.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],color,tones)
}

function balcony(g,detail,x,y,w,paint){
  const l=x-w/2,r=x+w/2,t=y+.94
  g.quad([l,y,0],[l,y,1.26],[r,y,1.26],[r,y,0],0x989893,[.46,.87,.87,.46])
  panel(g,x,y,1.26,w,t-y,paint,[.74,.74,1,1])
  for(const a of [l,r]){
    g.quad([a,y,0],[a,y,1.26],[a,t,1.26],[a,t,0],paint,[.46,.75,1,.68])
  }
  panel(detail,x,t,1.26,w,.065,0x525955)
}

function facade(g,w,h,levels,seed,front,end){
  const detail=g.near(180),pitch=(h-.54)/levels
  const count=end?1:Math.max(3,Math.round(w/3.75)),bay=w/count
  const paint=balconyPaint[seed%balconyPaint.length]
  for(let j=0;j<count;j++){
    const x=bay*(j+.5)-w/2
    const stair=!end && (j-Math.floor(count/2))%6===0
    const deck=front && !stair && (j%3===0 || j===count-1)
    for(let i=0;i<levels;i++){
      const base=.36+i*pitch
      if(stair && !i){
        panel(g,x,0,.065,1.92,2.44,0x493e35)
        panel(detail,x,1,.09,1.62,1.19,panes[2])
        detail.box(x,2.53,.66,2.85,.16,1.38,0x646664)
        detail.box(x,.08,.45,2.4,.16,.92,0xa9a99f)
        continue
      }
      const wide=deck?2.78:stair?.98:end?1.38:1.94
      const width=Math.min(wide,bay*.82)
      const sill=base+(stair?-.32:deck?.09:.75)
      const height=deck?2.18:stair?1.86:1.44
      const pane=panes[(seed+j*3+i*7+i*j)%panes.length]
      panel(detail,x,sill-.085,.032,width+.17,height+.17,trim)
      panel(g,x,sill,.075,width,height,pane,[.67,.67,1,1])
      if(!stair)panel(detail,x-width*.16,sill,.097,.065,height,trim)
      if(deck)balcony(g,detail,x,base,Math.min(3.48,bay*.96),paint)
    }
  }
}

export function block(g,x,y,z,yaw,w,d,h,seed){
  seed=seed>>>0
  const b=g.local(x,y,z,yaw).near(1600),mid=b.near(650)
  const wall=plaster[seed%plaster.length],roof=roofs[seed%roofs.length]
  const levels=Math.max(1,Math.round((h-.54)/2.92))
  const half=w/2,run=d/2,span=half+.33
  const slope=.36+.035*(seed%4),ridge=h+slope*run
  b.box(0,-2.32,0,w+.06,5.36,d+.06,{layer:concrete,color:0x98958c})
  b.box(0,(h+.36)/2,0,w,h-.36,d,wall)
  for(const s of [-1,1]){
    const side=b.local(0,0,0,s===1?0:Math.PI)
    side.tri([half,h,run],[half,h,-run],[half,ridge,0],wall)
    const tile=side.finish(tiles,[4.72,0,0],[0,0,4/Math.hypot(1,slope)])
    const edge=h-.35*slope
    side.quad([-span,ridge,0],[-span,edge,run+.35],[span,edge,run+.35],[span,ridge,0],
      tile(roof),[1,.74,.74,1])
    panel(side,0,edge-.13,run+.35,2*span,.14,0x514a43)
    facade(side.near(650).local(0,0,run),w,h,levels,seed,s===1,false)
    facade(mid.local(s*half,0,0,s*Math.PI/2),d,h,levels,seed+1,false,true)
  }
  for(let a=-half+6;a<half-2;a+=13){
    mid.box(a,ridge+.23,-.66,1.06,1.3,.76,0x765044)
    mid.box(a,ridge+.92,-.66,1.21,.11,.91,0x474945)
  }
}
