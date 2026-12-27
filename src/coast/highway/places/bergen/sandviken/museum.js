import {wood,tiles,glass} from '../../../../village/finishes.js'

const trim=0xeee5d1, tar=0x423833, windowGlass=glass(0x36474b)

function panel(g,x,y,z,w,h,color){
  g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color)
}

function sash(g,x,y){
  panel(g,x,y,.04,1.09,1.33,trim)
  panel(g,x,y+.1,.062,.88,1.13,windowGlass)
  const close=g.near(140)
  panel(close,x,y,.08,.053,1.33,trim)
  panel(close,x,y+.65,.08,1.04,.06,trim)
}

function store(g,w,d,h,paint,roof){
  const rise=w*.41
  const boards=g.finish(wood,[3.8,0,3.8],[0,5,0])(paint)
  g.box(0,h/2,0,w,h,d,boards)
  for(const yaw of [0,Math.PI]){
    const half=g.local(0,0,0,yaw)
    const end=half.local(0,0,d/2)
    end.tri([-w/2,h,0],[w/2,h,0],[0,h+rise,0],boards)
    const cover=half.finish(tiles,[0,0,3.2],[2.8,-2.3,0])(roof)
    const e=w/2+.27, l=d/2+.34
    half.quad([0,h+rise,l],[e,h-.22,l],[e,h-.22,-l],[0,h+rise,-l],cover)
    const face=end.near(480)
    for(const sign of [-1,1]){
      face.rod([sign*e,h-.22,.34],[0,h+rise,.34],.12,trim,4)
      face.box(sign*(w/2-.1),h/2,.04,.2,h,.12,trim)
      for(let y=.77;y+1.35<h;y+=2.94)sash(face,sign*w*.3,y)
    }
    // The projecting top beam serves stacked pairs of cargo doors.
    for(let y=.04;y<h-.6;y+=2.94){
      panel(face,0,y,.04,2.55,2.57,tar)
      for(const sign of [-1,1])panel(face,sign*.582,y+.06,.07,1.11,2.35,0x744034)
      face.box(0,y+2.56,.13,2.74,.12,.29,trim)
    }
    sash(face,0,h+.54)
    face.box(0,h+rise-.85,.91,.26,.28,1.92,tar)
    face.near(200).rod([0,h+rise-.9,1.65],[0,h+1.08,1.65],.032,tar,4)
    const side=half.local(w/2,0,0,Math.PI/2).near(340)
    side.box(0,h-.27,.25,d+.66,.21,.18,tar)
    for(let x=3-d/2;x<d/2-1;x+=4.7)sash(side,x,h-2.19)
  }
}

export function build({g,height}){
  // Sandviksboder 23. Local +Z points inland toward Sjøgaten.
  const y=Math.max(1.65,Math.min(3.5,height(1075,44681)+.16))
  const quay=g.near(1050).local(1056,y,44681,Math.PI/2-.11)
  quay.box(0,-y/2-.6,3,54,y+1.2,41,0x898277)
  for(const [x,w,d,h,front,paint,roof] of [
    [-19.5,11,34,8.72,18,0xe6d9bd,0x985039],
    [-4.7,12,39,8.9,20,0xa64030,0xa14b36],
    [7.2,10.6,36,8.36,17,0x973829,0x904331],
    [19.7,10,30,6.02,15,0xa84632,0xaf593b]
  ])store(quay.local(x,0,front-d/2),w,d,h,paint,roof)

  const wharf=quay.near(600)
  wharf.box(0,-.3,-20.5,54,.6,6,0x937658)
  wharf.box(-12,-.33,-31,3,.66,15,0x907253)
  for(let x=-26;x<=26;x+=4){
    wharf.box(x,-y/2,-23.52,.44,y+1.3,.44,tar)
    wharf.near(260).box(x,.62,-23.52,.47,.09,.47,trim)
  }
  for(const x of [-13.2,-10.8])for(const z of [-27,-32,-38])
    wharf.box(x,-y/2,z,.39,y+1,.39,tar)
}
