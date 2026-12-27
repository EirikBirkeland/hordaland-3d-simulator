const wire=0x929995, steel=0x656f71, socket=0x495354

function point(f,h){
 return [f.x,f.y+h,f.z]
}

function hanger(f,h,slope){
 f.rod([0,-.42,0],[0,h,0],.052,steel,4)
 const detail=f.near(210)
 // The band follows the cable tangent while the socket hangs vertically.
 detail.rod([0,h-.24*slope,-.24],[0,h+.24*slope,.24],.24,steel,7)
 detail.rod([0,h-.47,0],[0,h-.14,0],.11,socket,5)
 detail.rod([0,.04,0],[0,.69,0],.098,steel,5)
 detail.box(0,-.14,0,.31,.56,.38,socket)
 detail.near(90).rod([-.19,.025,0],[.19,.025,0],.065,wire,6)
}

export function build({g,span}){
 const {a,b,h,r,length,frame}=span
 const main=g.near(1600), bays=26
 for(const x of [-r,r]){
  const at=s=>frame(s).local(x,0,0)
  // The side viaducts carry their own loads. Only the central span
  // has vertical suspenders, with the cable changing slope at each band.
  const north=point(at(a),h), south=point(at(b),h)
  main.rod(point(at(0),.5),north,.185,wire,7)
  main.rod(south,point(at(length),.5),.185,wire,7)
  let last=north
  for(let i=1;i<bays;i++){
   const t=i/bays, f=at(a+(b-a)*t)
   const rise=2.2+(h-2.2)*(2*t-1)**2
   const next=point(f,rise)
   main.rod(last,next,.185,wire,7)
   hanger(f.near(1600),rise,4*(h-2.2)*(2*t-1)/(b-a))
   last=next
  }
  main.rod(last,south,.185,wire,7)
 }
}
