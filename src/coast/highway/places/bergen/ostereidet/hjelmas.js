import {glass,wood,tiles,zinc,concrete} from '../../../../village/finishes.js'

// Simplified OSM footprints, in the local east/south grid. Colours and
// elevations are illustrative. The long axis of each roof runs along X.
const cream=0xe3ddcc,red=0x973f32,ochre=0xc69a59,blue=0x73878b
const slate=0x48494a,clay=0x95503b,trim=0xf1ede1,pane=glass(0x405866)
const sites=[
  // Hjelmåsen and the Sandvikavegen turnoff
  [3204,23898,10,4,2.21,3,red,'shed'],
  [3212,23919,10,8,2.23,5.1,cream],
  [3232,23972,8,6,-1.08,3.3,red,'shed'],
  [3205,24105,6,4,.77,2.6,ochre,'shed'],
  [3212,24155,7,5,-1.08,3,red],
  [3256,24173,10,8,2.09,3.3,blue],
  // Hjelmås kai
  [3301,24037,14,10,2.13,3.4,cream],
  [3311,24086,7,5,.76,2.8,red,'shed'],
  [3357,24042,8,7,-1.23,3,cream,'shed'],
  [3370,24068,11,9,.05,5.3,ochre],
  [3407,24105,21,14,1.8,5.4,0x8b9393,'works'],
  [3377,24135,16,13,-.99,5.8,cream,'store'],
  [3360,24156,8,4,2.26,2.9,red,'shed'],
  [3399,24038,10,6,2.51,3.5,red,'naust'],
  [3409,24050,8,6,-.78,3.2,cream,'naust'],
  [3402,24070,6,5,-3.02,3,ochre,'naust'],
  [3405,24078,9,7,.24,3.7,red,'naust'],
  [3380,24167,9,6,-2.43,3.3,red,'naust'],
  [3388,24178,8,6,-.96,3.1,ochre,'naust'],
  [3394,24186,8,6,2.24,3.4,red,'naust'],
  // Apalen and Hellesneset
  [3167,24359,8,5,2.5,2.9,red,'shed'],
  [3223,24396,9,7,.34,3.1,cream,'shed'],
  [3179,24488,13,10,-1.08,5.4,cream],
  [3189,24510,13,9,-1.09,4.8,blue],
  [3181,24535,11,8,.38,3.2,cream,'shed'],
  [3190,24590,21,11,-.95,6.5,cream,'chapel'],
  [3415,24464,16,10,2.06,5.4,cream],
  [3428,24484,6,6,1.96,2.8,red,'shed'],
  [3487,24525,46,11,-1.38,5.7,0xa6aaa3,'works'],
  [3502,24524,13,9,1.73,4.6,red,'works'],
  [3447,24553,22,11,-1.52,5.3,cream],
  [3451,24572,8,7,1.63,3,blue,'shed'],
  [3525,24602,14,9,2.04,5,ochre],
  [3528,24623,9,4,-1.13,2.9,red,'shed'],
  [3480,24624,10,9,-2.65,5,cream]
]

function windowBay(f,x,y,w,h){
  f.box(x,y,.045,w+.2,h+.2,.11,trim)
  f.box(x,y,.11,w,h,.04,pane)
  f.near(300).box(x,y,.15,.065,h,.05,trim)
}

// The copper spire sits above the north-west entrance, per Norges Kirker.
function bellTower(f,ridge){
  const tower=f.local(-7.7,ridge,0)
  tower.box(0,.7,0,3.5,5,3.5,cream)
  tower.box(0,3.17,0,4,.18,4,slate)
  for(let i=0;i<4;i++){
    const side=tower.local(0,0,0,i*Math.PI/2)
    side.near(900).box(0,1.8,1.77,1.65,1.9,.08,0x343938)
    for(let j=0;j<5;j++)side.near(520).box(0,1.1+j*.34,1.85,1.7,.1,.16,0x777770)
    side.quad([-2,3.25,2],[2,3.25,2],[1.2,4.6,1.2],[-1.2,4.6,1.2],0x526660)
    side.tri([-1.2,4.6,1.2],[1.2,4.6,1.2],[0,10,0],0x465c56)
  }
  tower.box(0,10.65,0,.12,1.7,.12,0x443e30)
  tower.box(0,10.9,0,.94,.12,.12,0x443e30)
}

export function build({g,height}){
  for(const [x,z,w,d,yaw,h,wall,kind='house'] of sites){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const grades=[height(x,z)]
    for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){
      grades.push(height(x+c*u+s*v,z-s*u+c*v))
    }
    const floor=Math.max(.65,grades[0]+.35,Math.max(...grades)-1.3)
    const base=Math.min(...grades)-.65
    const f=g.near(1200).local(x,floor,z,yaw)
    const hall=kind==='works',chapel=kind==='chapel'
    const rise=d*(hall?.16:chapel?.41:.32)
    f.box(0,(base-floor)/2,0,w,floor-base,d,{layer:concrete,color:0x85827b})
    const paint={layer:hall?zinc:wood,color:wall}
    f.box(0,h/2,0,w,h,d,paint)
    const roof={layer:hall?zinc:tiles,color:kind==='house'&&x%2?clay:slate}
    const pitch=Math.atan2(rise,d/2)
    for(const sign of [-1,1]){
      const end=f.local(sign*w/2,0,0,sign*Math.PI/2)
      end.tri([-d/2,h,0],[d/2,h,0],[0,h+rise,0],paint)
      f.box(0,h+rise/2,sign*(d/4+.16),w+.78,.2,(d/2+.64)/Math.cos(pitch),roof,0,sign*pitch)
      const facade=f.near(520).local(0,0,sign*d/2,sign===1?0:Math.PI)
      facade.box(0,h-.25,.32,w+.78,.19,.16,trim)
      if(kind==='naust'||kind==='shed'){
        const gate=end.near(520)
        gate.box(0,h*.41,.05,d*.73,h*.82,.12,trim)
        gate.box(0,h*.39,.13,d*.67,h*.78,.06,0x54483d)
        gate.box(0,h*.39,.18,.08,h*.78,.05,trim)
        continue
      }
      const count=Math.max(2,Math.floor(w/(hall?5:3.2)))
      for(let i=0;i<count;i++){
        const u=w*((i+.5)/count-.5)
        if(hall)facade.box(u,h-.96,.05,w/count-.38,.95,.13,pane)
        else if(chapel)windowBay(facade,u,3.2,1.18,3.35)
        else {
          if(i===Math.floor(count/2))facade.box(u,1.12,.08,1.2,2.24,.18,0x534637)
          else windowBay(facade,u,1.52,kind==='store'?2.64:1.54,kind==='store'?1.93:1.25)
          if(h>4.7)windowBay(facade,u,h-1.14,1.4,1.22)
        }
      }
      if(kind==='store')facade.box(0,2.88,.75,w,.22,1.55,red,0,.12)
      if(kind==='house')windowBay(end.near(520),0,h+.49,1.22,.94)
    }
    if(chapel)bellTower(f,h+rise)
    if(kind==='house')f.near(900).box(w*.23,h+rise,.48,.68,2.1,.68,0x5b5350)
  }
}
