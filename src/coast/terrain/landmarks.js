// At the lip of the west ridge, the bridge and the island jetty flank
// the channel. The second stop puts the waterline behind a pool rim.
export function landmarks(ctx,field,pools=[]){
 function stand(id,name,x,z,heading,tilt){
  ctx.spots.push({id,name,x,y:field.height(x,z)+1.65,z,heading,tilt})
 }
 stand('west-ridge','Duesundet overlook',-22,-330,122,-10)

 // Prefer the shelf facing the dive, then the sheltered northern inlet.
 for(const [cx,cz,bearing] of [[99,-32,237],[128,-208,333]]){
  const pool=pools.find(p=>Math.hypot(p.x-cx,p.z-cz)<7)
  if(!pool)continue
  for(const offset of [0,-22,22,-44,44]){
   const heading=(bearing+offset)%360,a=heading*Math.PI/180
   const d=Math.max(2.55,pool.r+1.45)
   const x=pool.x-d*Math.sin(a),z=pool.z+d*Math.cos(a)
   const h=field.height(x,z)
   if(h<.48||h>pool.y+.55||field.normal(x,z).y<.92||!field.isClear(x,z,.45))continue
   const pitch=Math.atan2(pool.y-h-1.65,d)*180/Math.PI
   stand('rock-pool','Rock pool',x,z,heading,pitch+10)
   return
  }
 }
 stand('west-ledge','West ledge',88,-78,228,-10)
}
