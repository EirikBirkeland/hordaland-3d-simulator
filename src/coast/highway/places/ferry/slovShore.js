import {random} from '../../../../sites.js'
import {concrete} from '../../../village/finishes.js'

// Guides run round the inside of the queue loop, then down the eastern
// edge of the inlet. The offsets step from the water up the bank.
const cove=[
 [2.4,-17],[5,-22],[1,-37],[-1.8,-48],[-1,-55],[-3.6,-62],
 [-2,-64.8],[2,-65],[9,-60],[24,-52],[23,-45],[24,-39],[30,-30],
 [32,-23],[30,-20],[42,-18],[49,-6],[48,1],[53,6],[56,16],[67,24],
 [72,34],[76,46],[75,54]
]
const west=[
 [-2,40],[-3,30],[-7,20],[-17,14],[-18,8],[-10,4],[-13,-5],[-9,-8]
]
const stone=[0x838383,0x757a79,0x968d82,0x6b7071,0x797974,0x9c968b,0x666766,0x818380]
const wet=[0x4d5352,0x565448,0x494e49,0x5d5c52,0x53544c,0x625f53]

// Split faces with a dark embedded heel. The rim follows the local
// triangulation while the upper fracture is a tilted, nearly flat plane.
function block(g,bed,rand,x,y,z,r,angle,ledge){
 const small=r<.26,n=small?5:6
 const c=Math.cos(angle),s=Math.sin(angle)
 const width=r*(ledge ? .43+.22*rand() : .59+.38*rand())
 const h=r*(ledge ? .33+.24*rand() : .52+.41*rand())
 const colors=y+.45*h<.33?wet:stone
 const material={layer:concrete,color:colors[Math.floor(rand()*colors.length)]}
 const top=[x,y+h,z],foot=[],rim=[],tone=[]
 const tilt=.46*(rand()-.5),pitch=.4*(rand()-.5)
 for(let i=0;i<n;i++){
  const a=(i+.28*rand())*Math.PI*2/n
  const u=Math.cos(a),v=Math.sin(a)
  const scale=(.78+.31*rand())/Math.pow(u**4+v**4,.25)
  const dx=scale*(u*r*c-v*width*s),dz=scale*(u*r*s+v*width*c)
  const floor=bed(x+dx,z+dz)
  const k=.58+.32*rand()
  const cap=y+h*(.82+tilt*u+pitch*v+.14*rand())+.3*k*(floor-y)
  foot.push([x+dx,Math.min(floor-.16*h,cap-.21*h),z+dz])
  rim.push([x+k*dx,cap,z+k*dz])
  tone.push((cap<.27 ? .65 : .91)+.21*rand())
 }
 for(let i=0,j=n-1;i<n;j=i++){
  g.quad(foot[j],rim[j],rim[i],foot[i],material,[.2,tone[j],tone[i],.2])
  g.tri(rim[j],top,rim[i],material,[tone[j],1.05,tone[i]])
 }
}

// The rock cut behind the bus stop. Trace pale folded seams through
// the split gneiss, tapering back into the hillside at both ends.
function cutting(g,bed,rand){
 const strata=[0x555651,0x777776,0x928f85,0x706f6c,0x575854,0x777975,
  0xb2ad9e,0x696a68,0x808079,0x68685f,0x858477,0x686c59]
 let prev
 for(let i=0;i<=26;i++){
  const z=-48.5+i*.74,span=Math.min(1,i*.34,(26-i)*.34)
  const fold=.38*Math.sin(.68*z)+.16*Math.sin(2.1*z)
  const x=-41.15+.38*Math.sin(1.37*z)-.46*rand()
  const top=.55*Math.sin(.5*z)+1.05*rand()
  const seam=.38*Math.sin(.85*z)+.12*rand()
  const profile=[]
  for(const [offset,rise] of [[-1,-.3],[-.19,.81],[.57,1.28],[.59,1.36],
   [.53,1.86],[1.04,2.04],[1.29,2.58],[1.31,2.64],[1.22,3.22],
   [1.64,3.84],[2.32,4.52],[4.3,4.86],[7.36,4.65]]){
   const u=x-offset+.53*(rand()-.5)
   const v=z+.24*rise*span+.18*(rand()-.5)
   const ground=bed(u,v)
   const y=2.39+rise+fold+(rise>3?top:rise>2.1?seam:0)
   const margin=rise<0||offset>7
   profile.push([u,margin?ground-.85:ground-.42+span*(y-ground+.42),v])
  }
  if(prev)for(let k=0;k<strata.length;k++){
   const tint={layer:concrete,color:strata[k]}
   const shade=.68+rand()*.45
   g.quad(prev[k],prev[k+1],profile[k+1],profile[k],tint,[shade*.73,1,shade,.76])
  }
  prev=profile
 }
 for(let i=0;i<65;i++){
  const x=-40.4-.69*rand(),z=-47+17*rand()
  block(g,bed,rand,x,bed(x,z),z,.12+.53*rand(),1.1+rand(),false)
 }
}

export function build({g,x,z,height,clearance}){
 const bed=(a,b)=>height(a+x,b+z)
 const rand=random(107654),mid=g.local(x,0,z).near(180),fine=mid.near(80)
 function bank(points,ledge){
  for(let i=1;i<points.length;i++){
   const [a,b]=points[i-1],[u,v]=points[i]
   const length=Math.hypot(u-a,v-b),dx=(u-a)/length,dz=(v-b)/length
   // The exposed western point has wider bedrock shelves. On the
   // sheltered side the riprap breaks down into chips near the crest.
   for(let row=0;row<6;row++){
    const chips=row===5
    const size=chips ? .18 : ledge?1.15:.54
    for(let d=rand()*size;d<length;){
     const r=size*(.64+.8*rand())
     const offset=chips?rand()*4:(row-.5)*size*1.38+size*(rand()-.5)
     const px=a+dx*d+dz*offset,pz=b+dz*d-dx*offset
     d+=r*(1.18+.69*rand())
     const y=bed(px,pz)
     if(y<-.53*r||y>1.08+.27*rand()||clearance(x+px,z+pz)<3+1.5*r)continue
     if(px<-16+1.5*r&&pz<-4+1.5*r)continue
     const angle=ledge?-.42+.47*rand():Math.atan2(dz,dx)+2.9*rand()
     block(chips?fine:mid,bed,rand,px,y,pz,r,angle,ledge)
    }
   }
  }
 }
 bank(cove,false)
 bank(west,true)
 cutting(mid,bed,rand)
}
