// Suspended warning beam on older portals, clear of the raised arch panels.
export function gauge({p,half}){
 const g=p.near(210)
 const reach=.84*half
 g.box(0,4.685,-.68,2*reach,.25,.18,0x222728)
 for(const side of [-1,1]){
  const x=side*.63*half
  g.box(x,5.44,-.37,.105,.105,.78,0x586061)
  g.box(x,5.1,-.68,.038,.62,.038,0x939b99)

  // Mirror the diagonal bands about the road centre.
  const count=Math.max(1,Math.round(reach/.5))
  const pitch=reach/count
  for(let i=0;i<count;i++){
   const point=(offset,y)=>[side*(i+offset)*pitch,y,-.785]
   const stripe=[point(.04,4.57),point(.47,4.8),point(.96,4.8),point(.53,4.57)]
   if(side<0)stripe.reverse()
   g.quad(...stripe,0xffc83b)
  }
 }
}
