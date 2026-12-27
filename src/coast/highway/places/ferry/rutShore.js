import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

const stone=[0x858381,0x757978,0x888577,0x707374,0x969188,0x7e7973,0x696c6a]
const quartzy={layer:concrete,color:0xb7b4a7}

export function build({g,x,z,height,clearance}){
 const rand=random(6107436),shore=g.local(x,0,z)
 const bed=(u,v)=>height(x+u,z+v)

 // Split faces, an occasional thin pale band and a worn bevel. Sink
 // every corner independently so slabs bridge the changes in bank pitch.
 function rock(u,v,a,b,h,yaw,shelf=false){
  const y=bed(u,v)
  if(y+h<.04||clearance(x+u,z+v)<1.4*a+(v>30?5.15:3))return
  const frame=a<.32?shore.near(80):a<1?shore.near(180):shore
  const finish={layer:concrete,color:stone[Math.floor(rand()*stone.length)]}
  const c=Math.cos(yaw),s=Math.sin(yaw),vein=a>.51&&rand()<.25
  const count=shelf?10:6,lip=[],crest=[],foot=[]
  const pitch=shelf?.28:(rand()-.5)*.32,fall=(rand()-.5)*.41
  const peak=[u+(rand()-.5)*b*.47,y+h,v+(rand()-.5)*b*.47]
  for(let i=0;i<count;i++){
   const angle=(i+.48*rand())*2*Math.PI/count
   const p=Math.cos(angle),q=Math.sin(angle)
   const r=(.65+.35*rand())/Math.pow(p**4+q**4,.25)
   const dx=r*(a*p*c+b*q*s),dz=r*(b*q*c-a*p*s)
   const lean=pitch*p+fall*q,w=.39+rand()*.48
   const X=u+dx,Z=v+dz
   foot.push([X,Math.min(y,bed(X,Z))-.18*h-.04,Z])
   lip.push([X,y+h*(.22+rand()*.29+.57*lean),Z])
   crest.push([u+dx*w,y+h*(.71+.24*rand()+lean),v+dz*w])
  }
  // Reduce the reflectance of the wet lower faces at the tide line.
  const light=p=>.48+.52*Math.min(1,Math.max(0,p[1]*2))
  const band=(i,f)=>lip[i].map((d,k)=>d+f*(crest[i][k]-d))
  for(let i=0;i<count;i++){
   const j=(i+1)%count,A=lip[i],B=lip[j],C=crest[i],D=crest[j]
   frame.quad(foot[i],A,B,foot[j],finish,[.22,.76*light(A),.76*light(B),.22])
   if(vein&&i>=2&&i<count-1){
    const f=i/count,g=(i+1)/count
    const a=band(i,f),b=band(j,g),m=band(i,f+.08),n=band(j,g+.08)
    frame.quad(A,a,b,B,finish,[.76*light(A),light(a),light(b),.76*light(B)])
    frame.quad(a,m,n,b,quartzy,[light(a),light(m),light(n),light(b)])
    frame.quad(m,C,D,n,finish,[light(m),light(C),light(D),light(n)])
   }else frame.quad(A,C,D,B,finish,[.76*light(A),light(C),light(D),.76*light(B)])
   frame.tri(C,peak,D,finish,[light(C),1.06*light(peak),light(D)])
  }
 }

 // The low point west of the ferry and the shelf below Sognefjordvegen.
 // Keep the berth and the two narrow inlets beside it open.
 for(const [u,v,a,b,h] of [
  [-21.1,8.4,2.1,1.2,.64],[-24.3,9.7,1.9,1.26,.69],
  [-26.7,11.8,2.65,1.44,.83],[-28.9,14.2,1.93,1.43,.62],
  [-29.3,17.2,2.53,1.58,.73],[-28,20.3,2.12,1.81,.58],
  [46.9,-8.8,2.52,1.42,.61],[49.9,-9.1,1.8,1.16,.72],
  [52.8,-10.7,2.1,1.25,.96],[54.9,-12.2,1.77,1.39,.81]
 ]){
  rock(u,v,a,b,h,.42+.26*rand(),true)
  // Parallel fractures expose shorter stepped ledges outside the main slab.
  for(let i=0;i<3;i++){
   const p=(i-1)*a*.67
   rock(u+.83*p-.49*b,v-.56*p-.8*b,a*(.31+.33*rand()),.57*b,h*(.55+.49*rand()),.53,true)
  }
  for(let i=0;i<11;i++){
   const p=2*rand()-1,q=2*rand()-1,r=.14+.48*rand()
   rock(u+p*a+.72*q*b,v+1.68*q*b,r,r*.69,r*.63,.4+.6*rand())
  }
 }

 // Pin-relative low-water contours sampled on the two steepest stretches
 // below roads 57 and 602. Larger angular blocks form the toe of each bank.
 function apron(line){
  for(let i=1;i<line.length;i++){
   const [x0,z0]=line[i-1],[x1,z1]=line[i]
   const length=Math.hypot(x1-x0,z1-z0)
   for(let d=0;d<length;d+=.62+.39*rand()){
    const u=x0+(x1-x0)*d/length,v=z0+(z1-z0)*d/length
    for(const offset of [-.31,.57,1.34,2.08]){
     const a=.4+.51*rand()-.07*offset
     rock(u+offset+.4*rand(),v+.43*rand(),a,a*(.53+.35*rand()),a*(.63+.42*rand()),3.14*rand())
    }
    for(let k=0;k<4;k++){
     const a=.1+.19*rand()
     rock(u-.83+4.2*rand(),v+.71*rand(),a,.68*a,.83*a,3.14*rand())
    }
   }
  }
 }
 apron([[-29.8,20],[-27.8,24],[-22.8,28],[-23,32],[-25.9,44],[-22.9,50],[-25.6,56]])
 apron([[65,-40],[56,-25],[57.6,-22],[56.6,-16],[55.5,-14],[52.9,-12]])
}
