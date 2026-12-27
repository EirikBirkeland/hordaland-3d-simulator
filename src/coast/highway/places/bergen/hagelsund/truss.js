// Approximate the dark continuous stiffening girder visible below the
// concrete edge in the Wikimedia Commons side view (Hagelsundbrua.JPG).
const web=0x70554b, flange=0x846454, soffit=0x49413e
const section=[
 [-3.95,-.24,web],[3.95,-.24,flange],[3.95,-.43,web],
 [3.25,-1.76,flange],[3.25,-1.91,soffit],[-3.25,-1.91,flange],
 [-3.25,-1.76,web],[-3.95,-.43,flange]
]

export function build({g,span}){
 const {a,b,frame,rows,r}=span
 let last
 function girder(s){
  const f=frame(s)
  const ring=section.map(([x,y])=>[f.x+x*f.c,f.y+y,f.z-x*f.s])
  if(last){
   for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length
    g.quad(last[i],ring[i],ring[j],last[j],section[i][2])
   }
  }else{
   for(let i=2;i<ring.length;i++)g.tri(ring[0],ring[i-1],ring[i],soffit)
  }
  last=ring
 }
 girder(a)
 for(const row of rows)if(row.s>a&&row.s<b)girder(row.s)
 girder(b)
 for(let i=2;i<last.length;i++)g.tri(last[0],last[i],last[i-1],soffit)

 // Cantilevers meet the lower sockets at the 26-bay spacing in cables.js.
 const bays=26
 for(let i=1;i<bays;i++){
  const f=frame(a+(b-a)*i/bays).near(600)
  for(const side of [-1,1]){
   const outer=r+.22,inner=3.5
   f.box(side*(inner+outer)/2,-.42,0,outer-inner,.24,.54,flange)
   f.rod([side*3.43,-1.46,0],[side*r,-.46,0],.16,web,4)
  }
 }
}
