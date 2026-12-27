import {zinc,concrete} from '../../../../village/finishes.js'

// Bradbenken and Dreggekaien. OSM 376651052 and 376651111.
// Local X follows the quay and the roof ridge. Colours are approximate.
function shed(b,length,width,bays,historic=false){
 const cladding=historic?0x44674d:0xd5d6cb,roof=historic?0x52745b:0x656a6d,iron=0x353d40
 const h=historic?6.27:5.24,r=width/2,rise=historic?2.2:1.8,pitch=rise/r
 b.box(0,-1.25,0,length+.18,2.7,width+.18,{layer:concrete,color:0x786f65})
 for(const s of [-1,1]){
  const f=b.local(0,0,s*r,s>0?0:Math.PI)
  const end=b.local(s*length/2,0,0,s*Math.PI/2)
  for(const [wall,w,count] of [[f,length,bays],[end,width,historic?1:2]]){
   const sheet=wall.finish(zinc,[3.5,0,0],[0,0,4])(cladding)
   wall.quad([-w/2,0,0],[w/2,0,0],[w/2,h,0],[-w/2,h,0],sheet)
   if(wall===end)wall.tri([-r,h,0],[r,h,0],[0,h+rise,0],sheet)
   const bay=w/count,door=historic?3.23:bay*.68,close=wall.near(220)
   for(let j=0;j<count;j++){
    const x=(j+.5)*bay-w/2
    wall.box(x,1.68,.055,door+.22,3.44,.11,iron)
    close.box(x,1.62,.13,door,3.24,.085,historic?0x375747:0x848b8a)
    if(historic){
     for(const t of [-1,1]){
      close.box(x+t*.8,1.62,.19,.12,3.56,.08,iron,0,0,t*.455)
      close.box(x+t*1.74,1.81,.16,.21,3.8,.21,0xa4a39c)
     }
    }else for(let i=1;i<=6;i++)close.box(x,i*.46,.18,door,.036,.025,0x596162)
    close.box(x,3.78,.28,.72,.11,.49,iron)
   }
  }
  b.box(0,h+rise/2,s*r/2,length+.6,.16,Math.hypot(r,rise)+.42,roof,0,s*Math.atan(pitch))
 }
}

export function sheds({g}){
 const quay=g.near(940)
 const masonry={layer:concrete,color:0x968f84}
 const bradbenken=quay.local(943.9,2.1,45773.4,.0698)
 bradbenken.box(-5,-1.74,-3,83,3.48,34,masonry)
 shed(bradbenken,60.5,13.8,7)
 const dreggekaien=quay.local(1010.9,2.1,45806.9,-.716)
 dreggekaien.box(0,-1.74,5.7,41.2,3.48,40,masonry)
 shed(dreggekaien,21,21,2)
 // The green Skur 11 opposite the merchant blocks, OSM 393025479.
 shed(quay.local(1206.7,2.38,45980.22,-.78),30.4,8.46,2,true)
}
