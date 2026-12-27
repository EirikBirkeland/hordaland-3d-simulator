const concrete=0x96958b, coping=0xb3b2a7, steel=0x656f71, socket=0x495354

export function build({g,span,height}){
 const {a,b,h,r,length,frame}=span
 for(const [end,tower,dir] of [[0,a,1],[length,b,-1]]){
  for(const side of [-1,1]){
   const foot=frame(end).local(side*r,.5,0)
   const top=frame(tower).local(side*r,h,0)
   // Align the sleeve with the straight stay even on a curved approach.
   const dx=top.x-foot.x, dz=top.z-foot.z, dy=top.y-foot.y
   const tilt=Math.atan2(dy,Math.hypot(dx,dz))
   const f=g.local(foot.x,foot.y,foot.z,Math.atan2(dx,dz)).near(650)
   const out=side*dir, offset=out*.76
   let base=-2
   for(const x of [offset-1.27,offset+1.27]){
    for(const z of [-4.8,0]){
     const p=f.local(x,0,z)
     base=Math.min(base,height(p.x,p.z)-p.y-.6)
    }
   }
   f.box(offset,(base+.46)/2,-2.4,2.54,.46-base,4.8,concrete)
   f.box(offset,.535,-2.4,2.62,.15,4.88,coping)
   const detail=f.near(210)
   const along=t=>[0,t*Math.sin(tilt),t*Math.cos(tilt)]
   detail.box(0,0,.065,.92,.9,.12,socket)
   detail.rod(along(0),along(.96),.31,steel,8)
   detail.rod(along(.17),along(.34),.39,socket,8)
   detail.rod(along(.88),along(1.05),.255,socket,8)
   for(const x of [-.36,.36])for(const y of [-.35,.35])
    detail.near(90).rod([x,y,.12],[x,y,.2],.055,steel,6)
  }
 }
}
