import {wood,tiles,concrete,glass} from '../../../../village/finishes.js'

const paint=[0xf2eee2,0xeae9e1,0xe4decf,0xf4ebd7,0xebc278,0xd79782,
  0xb7c9c3,0xb8c7d0,0xf0ddaa,0xa75140,0xe4e1db,0xeae8de]
const roof=[0x994c39,0xb45d40,0x814637,0x534e4b,0x41484c,0x686260]
const joinery=[0x35564a,0x425367,0x814137,0x52473f]
const white=0xf9f4e7
const panes=[glass(0x344348),glass(0x526369),glass(0x435158)]
const base={layer:concrete,color:0xa6a49b}

// Front-facing rectangles keep the window count affordable across the hillside.
function panel(g,x,y,z,w,h,c){
  const l=x-w/2,r=x+w/2
  g.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],c)
}

function sash(mid,near,x,y,w,h,pane,shutters){
  panel(mid,x,y,.035,w,h,white)
  panel(mid,x,y+.09,.066,w-.18,h-.18,pane)
  panel(near,x,y+.08,.08,.052,h-.16,white)
  panel(near,x,y+.58*h,.087,w-.16,.057,white)
  if(shutters){
    for(const s of [-1,1])panel(near,x+s*(w/2+.18),y,.04,.31,h,shutters)
  }
}

function entrance(mid,near,x,color){
  panel(mid,x,.36,.038,1.34,2.27,white)
  panel(mid,x,.36,.067,1.1,2.15,color)
  panel(near,x,1.76,.08,.82,.56,panes[0])
  panel(near,x,1.76,.09,.046,.56,white)
  near.box(x+.38,1.4,.118,.13,.042,.084,0xc9a968)
  near.box(x,.27,.2,1.52,.18,.42,base)
  near.box(x,.09,.35,1.68,.18,.74,base)
}

export function house(g,x,y,z,yaw,w,d,h,seed){
  const id=seed>>>0
  const body=g.local(x,y,z,yaw).near(1600)
  const wall=paint[id%paint.length],cap=roof[(id>>>4)%roof.length]
  const accent=joinery[(id>>>7)%joinery.length]
  const pitch=.67+.06*((id>>>3)%5),rise=pitch*w/2
  const floors=Math.max(1,Math.round((h-.35)/2.85))
  const storey=(h-.35)/floors
  for(let i=0;i<4;i++){
    const end=i%2===0,half=(end?w:d)/2
    const face=body.local(0,0,0,i*Math.PI/2).local(0,0,(end?d:w)/2)
    const mid=face.near(420),near=face.near(90)
    const boards=face.finish(wood,[0,3.5,0],[4,0,0])(wall)
    face.quad([-half,-4,0],[half,-4,0],[half,.35,0],[-half,.35,0],base,[.42,.42,.86,.86])
    panel(face,0,.35,0,half*2,h-.35,boards)
    for(const s of [-1,1])panel(mid,s*(half-.07),.35,.024,.14,h-.35,white)

    if(end){
      face.tri([-half,h,0],[half,h,0],[0,h+rise,0],boards)
      if(rise>1.8)sash(mid,near,0,h+.16,1.04,1.12,panes[1])
      for(const s of [-1,1]){
        const a=s*(half+.27),b=h-.27*pitch
        mid.quad([0,h+rise-.14,.26],[a,b-.14,.26],[a,b+.015,.26],[0,h+rise+.015,.26],white)
      }
    }else{
      // Tile courses follow the slope from the ridge to the projecting eave.
      const r=half+.26,t=h+rise,b=h-.27*pitch,k=-w/2
      const tile=face.finish(tiles,[4.4,0,0],[0,0,4/Math.hypot(1,pitch)])(cap)
      face.quad([-r,t,k],[-r,b,.27],[r,b,.27],[r,t,k],tile,[1,.76,.76,1])
      panel(face,0,b-.14,.27,r*2,.145,0x444447)
    }

    const count=Math.max(2,Math.min(5,Math.floor(half*2/2.23)))
    const spacing=half*2/count
    for(let row=0;row<floors;row++){
      for(let col=0;col<count;col++){
        const u=(col+.5)*spacing-half
        if(!i&&!row&&col===Math.floor(count/2))entrance(mid,near,u,accent)
        else sash(mid,near,u,.35+storey*(row+.26),1.18,Math.min(1.58,.54*storey),
          panes[(id+row+col+i)%3],!i&&spacing>2.12&&id%4===1&&accent)
      }
    }
  }
  const chimney=body.near(420),cx=(id%2?1:-1)*.65,cz=-d*.19
  chimney.box(cx,h+rise-.15,cz,.68,1.9,.62,id%3?0x675551:0xc1b9ac)
  chimney.near(90).box(cx,h+rise+.84,cz,.81,.11,.76,0x414144)
}
