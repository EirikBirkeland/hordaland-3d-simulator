// Simplified OpenStreetMap footprints. Local +X faces the motorway.
const glass=0x405560, fascia=0x454948, trim=0xe0ddd1
function wing(g,height,x,z,w,d,h,wall){
  const f=g.near(1350).local(x,height(x,z),z,-.173)
  f.box(0,h/2-5,0,w,h+10,d,wall)
  f.box(0,h+.22,0,w+.55,.44,d+.55,fascia)
  const front=f.near(750).local(w/2,0,0,Math.PI/2)
  front.box(0,3,.12,d-.6,4.3,.28,glass)
  front.box(0,5.25,.48,d,.42,1.1,trim)
  for(let i=5;i<d;i+=9)front.box(i-d/2,2.6,.32,.62,5.2,.48,wall)
  for(let i=15;i<d;i+=38){
    f.near(750).box(-w*.22,h+1.46,i-d/2,7,2.1,11,0x979a96)
  }
  return f
}

function entrance(f,z){
  const bay=f.near(750).local(18,0,z,Math.PI/2)
  bay.box(0,4,1,15,21,5,fascia)
  bay.box(0,5,3.6,13,10,.4,glass)
  bay.box(0,5.1,4.4,16,.48,4,trim)
  for(let x=-6;x<=6;x+=3)bay.box(x,5,3.9,.2,10,.18,trim)
  bay.box(0,10.3,3.8,15,.65,.44,0xb43832)
}

// Road-facing ÅSANE lettering, drawn on the raised north end.
function letters(f){
  const white=0xfff9e8
  const paths=['002440 1232','440402424000','002440 1232','00044044','44040040 0222']
  paths.forEach((glyph,i)=>{
    for(const stroke of glyph.split(' ')){
      for(let k=2;k<stroke.length;k+=2){
        const x=+stroke[k-2],y=+stroke[k-1],u=+stroke[k],v=+stroke[k+1]
        f.box((i-2)*4.8+(x+u-4)*.39,(y+v-4)*.46,0,
          Math.hypot((u-x)*.78,(v-y)*.92)+.38,.55,.24,white,0,0,Math.atan2((v-y)*.92,(u-x)*.78))
      }
    }
  })
  f.rod([-9.6,2.63,-.1],[-9.6,2.63,.13],.54,white,8)
  f.rod([-9.6,2.63,.13],[-9.6,2.63,.16],.24,fascia,8)
}

export function build({g,height}){
  // Arken stands on the thin strip between Åsamyrane and the E39.
  const arken=wing(g,height,1207,38224,36,143,11.6,0xb5aba1)
  wing(g,height,1186,38323,28,61,10,0x998d81)
  arken.box(18,4,-39,9,24,32,fascia)
  const sign=arken.near(750).local(22.65,0,-39,Math.PI/2)
  sign.box(0,3,0,30,6,.4,glass)
  sign.box(0,7,0,32,.65,.6,0xb43832)
  letters(sign.local(0,11,.28))
  entrance(arken,-5)
  entrance(arken,49)
  // The older centre steps back from the frontage road to the west.
  wing(g,height,1092,38207,85,95,11,0xc5bfb0)
  wing(g,height,1075,38308,53,117,12.2,0xa68c79)
  wing(g,height,1090,38319,39,69,13.8,0xbeb6aa)
}
