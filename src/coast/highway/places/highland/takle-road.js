import {random} from '../../../../sites.js'
import {concrete,glass} from '../../../village/finishes.js'

const {sin,cos,max,min}=Math
const stone=[0x696b63,0x808078,0x646461,0x666b59,0x767269,0x555958]

// Fractured stones with a low, off-centre crown. The foot is buried
// independently of the crown so the same shape seats on the steep bank.
function cobble(g,r,x,y,z,radius,finish){
 const angle=6.28*r(), depth=.5+.5*r(), h=radius*(.47+.39*r())
 const cut=.3+.35*r(), top=[x+radius*(r()-.5)*.35,y+h,z]
 const base=[],rim=[]
 for(let i=0;i<6;i++){
  const a=angle+i*1.047+.32*r(), d=radius*(.77+.33*r())
  const dx=cos(a)*d,dz=-sin(a)*d*depth
  base.push([x+dx,y-radius*.66,z+dz])
  rim.push([x+dx*(cut+.17),y+h*(.46+.48*r()),z+dz*(cut+.17)])
 }
 const c=finish(stone[Math.floor(r()*stone.length)])
 for(let i=0;i<6;i++){
  const j=(i+1)%6
  g.quad(base[i],base[j],rim[j],rim[i],c,[.42,.42,.86,.86])
  g.tri(rim[i],rim[j],top,c,[.86,.86,1.06])
 }
}

// The northbound tractor track is visible through a gap in the existing
// woodland. Ease the crossfall into a gravel berm below the outer rut.
function tractorTrack(g,ground,r,grit){
 const fine=g.near(80)
 const strips=[0x646948,0x82795e,0x968776,0x968e7d,0x796e59,0x73764f,
  0x796e59,0x968e7d,0x988775,0x82795e,0x6c6956,0x68644e].map(grit)
 let prev
 for(let i=0;i<=115;i++){
  const t=i/115, z=5.94-37.94*t
  const x=10.65-9.67*sin(min(1,t*1.86)*1.571)+max(0,-z-16)*.064
  const apron=max(0,1-t*6),fade=min(1,(1-t)*7)
  const width=1+.14*apron+.03*sin(z*1.12)+.025*r()
  const level=ground(x-1,z)+.027
  const row=[]
  const offsets=[-1.5,-1.25,-1.06,-.89,-.69,-.49, .46,.68,.89,1.06,1.25,1.53,1.94]
  for(let j=0;j<offsets.length;j++){
   const u=offsets[j]*width, a=x+u
   // Three consecutive shoulder edges at the 622 / 623 miter. Slip
   // the mouth under the lip, keeping it below the loose aggregate.
   const lip=4.98+min(0,a-9.11)+.738*max(0,min(a,12.36)-9.11)+.131*max(0,a-12.36)
   const b=z+apron*(lip+.023-5.94)
   const y=ground(a,b),rut=Math.abs(Math.abs(offsets[j])-.78)<.16
   const rise=max(.032,level-.075*(u+1)-y)
   const edge=j===0||j===12
   const lift=edge?-.05:(rise+(rut?0:.019)+.008*r())*(j===11?.56:1)
   const track=y+fade*lift-.047*(1-fade)
   const shoulder=34.118+.024*(a-9.11)+.088*max(0,a-12.36)
   const p=[a,edge?track:track+apron**3*(shoulder-track),b]
   row.push(p)
   if(prev&&j){
    const tone=.88+.17*r()+.075*cos(.8*z+j*.65)
    g.quad(prev[j-1],prev[j],p,row[j-1],strips[j-1],[tone,tone*.97,tone,1.01*tone])
   }
  }
  prev=row
  if(i<4||i>105)continue
  if(i%2===0){
   const a=x+1.64*width
   cobble(fine,r,a,ground(a,z)+.035,z,.10+.24*r(),grit)
  }
  // Embedded chips at the lips, with a little exposed aggregate between.
  for(let j=0;j<3;j++){
   const [a,y,b]=row[[1,2,5,6,9,10][Math.floor(6*r())]]
   const size=.023+.046*r()
   cobble(fine,r,a+.062*(r()-.5),y-.1*size,b+.12*(r()-.5),size,grit)
  }
 }
}

// Follow the surveyed crease below the eastern turn. The little drop
// ends in a plunge pool where the terrain turns back uphill under trees.
function stream(g,ground,r,grit){
 const fine=g.near(80),water=glass(0x38595b)
 let prev
 for(let i=0;i<=100;i++){
  const z=2.5-.25*i, s=-z
  const x=s<8?17.3+.30*s:s<13.5?19.7-.20*(s-8):min(21.62,18.6+.75*(s-13.5))
  const y=ground(x,z),pool=26.89-.006*(s-16)
  const level=max(pool,y+.167+.024*sin(s*3.3))-.29*max(0,1-i/9)
  const h=s>17?pool:level
  const left=x-1.33-.12*sin(s*2.4)-max(0,h-y-.26)*3.8
  const right=x+1.1+.14*sin(s*1.9)
  const row=[]
  for(let j=0;j<=10;j++){
   const t=j*.1,a=left+(right-left)*t
   const ripple=(.017*cos(s*5+3*t)+.012*sin(s*7-21*t))*(s>17?.3:1)
   const edge=j===0||j===10
   const p=[a,edge?min(h-.05,ground(a,z)-.055):h+ripple,z]
   row.push(p)
   if(prev&&j){
    const light=.65+.36*sin(3.14*t)+.35*r()
    g.quad(prev[j-1],prev[j],p,row[j-1],water,[light*.88,light,light*1.14,light])
   }
  }
  if(prev&&s>0&&s<16){
   for(let k=0;k<2;k++){
    const j=3+Math.floor(r()*4),a=prev[j],b=row[j],w=.018+.087*r()
    const foam=r()<.18?0xc2d6cc:0x7d9d9b
    fine.tri([a[0]-w,a[1]+.018,a[2]],[a[0]+w,a[1]+.018,a[2]],
     [b[0],b[1]+.025,b[2]],foam,[.67,1,.62])
   }
  }
  prev=row
  for(const side of [-1,1]){
   const a=(side===-1?left+.17:right-.35)+.52*(r()-.5)
   const radius=.18+.42*r()**2
   const base=ground(a,z)
   cobble(g,r,a,base,z,radius,grit)
   const u=a+side*(.38+.62*r())
   cobble(fine,r,u,ground(u,z),z,.07+.28*r(),grit)
  }
  if(i%3===0||i<8||i>88){
   const a=x+(r()-.6)*1.44
   cobble(g,r,a,ground(a,z),z,.25+.37*r(),grit)
  }
 }
}

export function addTakleRoad(site){
 const g=site.g.near(180).local(site.x,0,site.z)
 const ground=(x,z)=>site.height(site.x+x,site.z+z)
 const grit=g.finish(concrete,[1.06,0,0],[0,0,1.32])
 const r=random(558402)
 tractorTrack(g,ground,r,grit)
 stream(g,ground,r,grit)
}
