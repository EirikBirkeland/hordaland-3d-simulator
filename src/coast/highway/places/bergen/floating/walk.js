import {concrete} from '../../../../village/finishes.js'

const kerb={layer:concrete,color:0xb3b2a9}
const fascia={layer:concrete,color:0x918f87}
const service={layer:concrete,color:0x95958e}

// The outboard strips carry the parapets. Between them and the road
// barriers the west side has a wide paved path, the east a service ledge.
export function walk({g,point,edge}){
 const slab=g.near(1600),detail=g.near(90)
 for(const side of [-1,1]){
  function section(s){
   const p=(x,y)=>point(s,side*x,y)
   const width=side*edge(s,side)
   return [
    p(3.6,-.12),p(3.6,.12),p(3.64,.16),p(4.43,.16),
    p(4.46,.135),p(width-.59,.135),p(width-.56,.16),
    p(width,.16),p(width,-.12)
   ]
  }
  const colors=[fascia,kerb,kerb,fascia,side<0?0x777a79:service,fascia,kerb,fascia]
  const shade=[.45,.93,1.08,1,.86,.86,1,1,.6]
  let a=section(0)
  function extend(s){
   const b=section(s)
   for(let i=0;i<colors.length;i++){
    const j=i+1,lo=shade[i],hi=shade[j]
    if(side>0)slab.quad(a[i],b[i],b[j],a[j],colors[i],[lo,lo,hi,hi])
    else slab.quad(b[i],a[i],a[j],b[j],colors[i],[lo,lo,hi,hi])
   }
   a=b
  }
  // Follow the two breaks in the taper between the steel and concrete decks.
  for(let s=8;s<=1608;s+=8){
   if(s===1232)extend(1226)
   if(s===1248)extend(1246)
   extend(s)
   // Transverse sealant joints on the inner concrete strip.
   if(s%16===0&&s<1608){
    const lip=(x,d)=>point(s+d,side*x,.166)
    detail.quad(lip(3.65,-.018),lip(3.65,.018),lip(4.43,.018),lip(4.43,-.018),0x605f59)
   }
  }
  for(const s of [0,1608]){
   const row=section(s)
   for(let i=1;i<7;i++){
    const a=row[i],b=row[i+1]
    const bottom=p=>[p[0],row[0][1],p[2]]
    slab.quad(a,b,bottom(b),bottom(a),fascia)
   }
  }
 }
}
