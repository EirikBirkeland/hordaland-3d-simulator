// Follow both the rising carriageway and the narrowing deck at the high span.
// The village material is double-sided, so thin steel webs need only one face.
export function rails({g,frame,point,edge}){
 const main=g.near(600),mid=g.near(180),zinc=0x9ca7a8,steel=0x67777d
 for(const side of [-1,1])for(const outer of [false,true]){
  const offset=s=>outer?edge(s,side)-side*.13:side*3.92
  const top=outer?1.36:1.12
  let a=0
  while(a<1608){
   const b=Math.min(a+8,a<1226?1226:a<1246?1246:1608)
   const x=offset(a),y=offset(b)
   const band=(lod,u,h,v,k,color)=>lod.quad(
    point(a,x+side*u,h),point(b,y+side*u,h),
    point(b,y+side*v,k),point(a,x+side*v,k),color)
   band(main,-.05,top-.09,-.05,top,outer?0xb35937:zinc)
   band(main,-.05,top,.05,top,outer?0xd98057:0xc2c9c9)
   if(outer){
    for(const h of [.36,.66,.96])band(mid,0,h,0,h+.042,zinc)
   }else{
    // The two folded lobes catch light on their upper faces.
    for(const h of [.46,.62]){
     band(main,-.07,h,-.14,h+.055,steel)
     band(main,-.14,h+.055,-.14,h+.113,zinc)
     band(main,-.14,h+.113,-.07,h+.16,0xc4cbcb)
    }
   }
   a=b
  }
  // Crossed webs keep the upright silhouettes from both directions.
  for(let s=1;s<1608;s+=2){
   const post=frame(s).local(offset(s),0,0).near(outer?180:600)
   const u=outer ? .045 : .075
   post.quad([-u,.15,0],[u,.15,0],[u,top,0],[-u,top,0],steel)
   post.quad([0,.15,-.05],[0,.15,.05],[0,top,.05],[0,top,-.05],zinc)
   if(!outer&&(s-1)%16===0){
    const plate=post.near(180)
    plate.box(0,.9,0,.105,.16,.12,0x354147)
    plate.box(0,.9,0,.055,.104,.125,0xf2eed6)
   }
  }
 }
}
