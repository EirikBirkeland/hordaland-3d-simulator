import {wood,tiles,glass,concrete} from '../../../../village/finishes.js'
import {block} from './blocks.js'

const pane=glass(0x35474e),stone={layer:concrete,color:0x85837b}
function panel(g,x,y,w,h,color,z=.05){
  const l=x-w/2,r=x+w/2
  g.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],color,[.7,.7,1,1])
}

// Sandviksboder 81. The steep roof flattens out just above the eaves.
function warehouse(b){
  const wall={layer:wood,color:0x804638}
  b.box(0,4.8,0,35,9.6,16,wall)
  for(const angle of [0,Math.PI]){
    const s=b.local(0,0,0,angle)
    const roof=s.finish(tiles,[4.6,0,0],[0,0,2.8])(0x854536)
    s.quad([-18,17,0],[-18,10.1,6.9],[18,10.1,6.9],[18,17,0],roof)
    s.quad([-18,10.1,6.9],[-18,9.44,8.5],[18,9.44,8.5],[18,10.1,6.9],roof)
    const end=s.local(17.5,0,0,Math.PI/2)
    end.quad([-8,9.6,0],[8,9.6,0],[6.9,10.1,0],[-6.9,10.1,0],wall)
    end.tri([-6.9,10.1,0],[6.9,10.1,0],[0,17,0],wall)
    const front=end.near(620),side=s.local(0,0,8).near(620)
    for(let i=0;i<4;i++){
      const y=.16+3.16*i
      panel(front,0,y,3.1,2.7,0x3d2c24)
      panel(front,0,y+.15,2.74,2.4,0x60382f,.1)
      if(i===3)break
      for(const x of [-5.4,5.4])panel(front,x,y+1,1,1.2,pane)
      for(const x of [-13,-4,4,13])panel(side,x,y+.94,1.22,1.34,pane)
      panel(side,0,y,2.4,2.6,0x47302b)
    }
    front.box(0,13.2,.9,.36,.45,2,0x402f27)
  }
}

function apartments(b){
  b.box(0,8,0,42,16,16,0xddd8ca)
  b.box(0,16.14,0,42.4,.32,16.4,0x595b59)
  b.box(0,17.4,0,32,2.6,11,0x686d6a)
  for(const angle of [0,Math.PI]){
    const s=b.local(0,0,0,angle).near(770)
    const face=s.local(0,0,8),end=s.local(21,0,0,Math.PI/2)
    for(const x of [-14,0,14])panel(face,x,0,6.3,16,0xb15c39)
    for(let i=0;i<5;i++){
      const y=.6+i*3.2
      for(let j=-5;j<=5;j++)panel(face,j*3.5,y,2.55,2.06,pane,.11)
      panel(end,0,y,12,2.08,pane)
      if(i>0){
        end.box(0,y-.42,.83,13,.23,1.74,0xd0cdc3)
        panel(end,0,y-.32,13,.99,glass(0x71868a),1.68)
      }
    }
  }
}

export function build({g,height}){
  const site=g.near(1600).local(972,0,44127,.29)
  function lot(x,z,w,d,angle=0){
    const p=site.local(x,0,z,angle)
    const y=Math.max(2.1,height(p.x,p.z)+.25)
    const b=p.local(0,y,0)
    b.box(0,-(y+2)/2,0,w,y+2,d,stone)
    return b
  }
  warehouse(lot(-57,37,41,21,-.18))
  lot(-27,41,23,6)
  apartments(lot(9,40,53,26))
  apartments(lot(-32,-22,50,23))
  // Pale double house inland and tiled residential wings to the north.
  for(const [x,z,w,d,h,seed,yaw] of [[36,-5,25,12,6.6,4,Math.PI/2],
    [-23,-54,39,14,12,0,0],[25,-54,39,14,14.9,5,0]]){
    const b=lot(x,z,w+4,d+4,yaw)
    block(b,0,0,0,0,w,d,h,seed)
  }
}
