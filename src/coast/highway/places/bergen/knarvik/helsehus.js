import {glass,concrete} from '../../../../village/finishes.js'

// Region Nordhordland helsehus. OpenStreetMap way 1132164634.
// Six floors around a raised central courtyard. See Consto's project
// description and the patterned exterior photographed by Wikimedia Commons.
const footprint=[[-607,29247],[-597,29267],[-560,29286],[-529,29276],[-558,29220]]
const panels=[0xada89b,0xd6cabb,0xaba292,0xd3d2c9,0xb3afa7]
const trim=0xe2decf
const pane=glass(0x3e5057)

export function clear(x,z){
 return x>=-610&&x<=-523&&z>=29215&&z<=29291
}

export function build({g,height}){
 const x=-568,z=29253
 const levels=footprint.map(([u,v])=>height(u,v))
 const base=Math.max(...levels)-1.5
 const low=Math.min(...levels)-base-2
 const f=g.near(1500).local(x,base,z)
 const pts=footprint.map(([u,v])=>[u-x,v-z])
 const top=23.8
 for(let i=0;i<pts.length;i++){
  const [a,b]=pts[i],[c,d]=pts[(i+1)%pts.length]
  const length=Math.hypot(c-a,d-b)
  const wall=f.local((a+c)/2,0,(b+d)/2,Math.atan2(b-d,c-a))
  const close=wall.near(680)
  wall.box(0,(low+top)/2,-.23,length,top-low,.46,{layer:concrete,color:0xa6a397})
  wall.box(0,2.1,.02,length-.55,3.97,.125,pane)
  wall.box(0,4.2,.04,length+.12,.38,.76,0x686562)
  const bays=Math.round(length/3.25),step=length/bays
  for(let j=0;j<bays;j++){
   const left=-length/2+j*step,right=left+step
   close.box(left,2.15,.12,.23,4.3,.27,0xc0b5a3)
   for(let k=0;k<5;k++){
    const y=4.43+k*3.8,side=(j+k)%2
    const tint=panels[(j+2*k+i)%panels.length]
    const u=left+step*(side?.38:.62)
    wall.quad([left,y,.03],[right,y,.03],[right,y+3.8,.03],[left,y+3.8,.03],tint)
    wall.quad([u-.28*step,y+.69,.061],[u+.28*step,y+.69,.061],
     [u+.28*step,y+3.27,.061],[u-.28*step,y+3.27,.061],pane)
    const lo=side?right:left,hi=side?left:right
    close.tri([lo,y,.08],[hi,y,.08],[lo,y+.96,.08],side?0x8c897e:0xd5c9b8)
    close.rod([hi,y,.095],[lo,y+.96,.095],.041,trim,4)
    close.box(u,y+1.96,.11,.055,2.62,.055,0x859397)
   }
  }
  wall.box(0,top-.19,0,length+.2,.38,.6,0x545b5d)
  // Roof ring and glazed courtyard walls around a planted first-floor deck.
  const corner=(u,v,s,h)=>[u*s,h,v*s]
  const A=corner(a,b,.42,top-.3),B=corner(c,d,.42,top-.3)
  const C=corner(c,d,.42,4.3),D=corner(a,b,.42,4.3)
  f.quad([a,top-.3,b],[c,top-.3,d],B,A,0x646768)
  f.quad(A,B,C,D,glass(0x536768))
  f.tri(D,C,[0,4.3,0],0x697947)
 }
}
