// All flat markings face local +Z. Keep the little projecting sign readable
// from both directions without adding a texture or a separate sign material.
function panel(p,x,y,z,w,h,color){
 const a=x-w/2,b=x+w/2,l=y-h/2,t=y+h/2
 p.quad([a,l,z],[b,l,z],[b,t,z],[a,t,z],color)
}

function lettering(p,y,z,scale){
 const ink=0x161d22
 const stroke=(x,v,w,h)=>panel(p,x*scale,y+v*scale,z,w*scale,h*scale,ink)
 for(const x of [-4,4]){
  for(const v of [-2,0,2])stroke(x,v,3,1)
  stroke(x-1,1,1,1)
  stroke(x+1,-1,1,1)
 }
 for(const s of [-1,1]){
  stroke(s,0,1,5)
  stroke(0,2*s,1,1)
 }
}

export function cabinet({p,half},side){
 // Tube wall at half + .58, raised kerb at half - .024. A shallow
 // shadow reveal keeps the recessed doors clear of the lining stripes.
 const c=p.near(210).local(side*(half+.58),0,0,-side*Math.PI/2)
 c.box(0,1.1,.035,1.1,1.58,.19,0x33383b)
 const orange=0xef6026,white=0xfff9e6
 panel(c,-.293,1.1,.139,.445,1.51,orange)
 panel(c,.239,1.1,.139,.55,1.51,0xbe3022)
 c.box(0,1.864,.111,1.1,.052,.14,0x969894)

 // Double-sided blade within the verge, just above the cabinet.
 c.box(0,2.115,.215,.075,.34,.54,orange)
 for(const s of [-1,1]){
  const face=c.local(s*.038,2.115,.245,s*Math.PI/2)
  panel(face,0,0,.004,.417,.254,white)
  lettering(face,0,.009,.031)
 }

 const d=c.near(90)
 panel(d,-.293,1.63,.146,.355,.183,white)
 lettering(d,1.63,.151,.026)
 // Telephone recess, receiver and call button.
 panel(d,-.293,1.245,.146,.288,.422,0x373b39)
 panel(d,-.362,1.245,.153,.042,.245,white)
 for(const y of [1.13,1.36])panel(d,-.34,y,.16,.088,.065,white)
 panel(d,-.226,1.239,.153,.074,.074,orange)
 // Twin extinguishers visible behind a common glazed panel.
 panel(d,.239,1.134,.146,.445,.93,0x232b2c)
 for(const x of [.135,.343]){
  panel(d,x,1.068,.153,.167,.64,0xe83929)
  panel(d,x,1.184,.161,.146,.108,white)
  panel(d,x,1.426,.153,.045,.078,0xb2b5ad)
  panel(d,x+.028,1.47,.161,.14,.032,0xe0dfcf)
 }
 d.box(-.039,1.106,.163,.036,.194,.047,0xc8c9be)
}
