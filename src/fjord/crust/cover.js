import {current} from '../current.js'

const {abs,atan2,cos,hypot,max,min,PI,sin,sqrt}=Math
const edge=49.8

// Project onto exposed arcs and try both mouths of each gap where the
// expanded footprints meet. The same geometry finds exits from rock piles.
function candidates(c,near,extra,offer){
 for(let i=0;i<near.length;i++){
  const a=near[i],r=a.radius+extra
  const bearing=c.x===a.x&&c.z===a.z?-(c.yaw??0):atan2(c.z-a.z,c.x-a.x)
  for(let k=-5;k<=5;k++){
   const angle=bearing+k*PI/12
   offer(a.x+r*cos(angle),a.z+r*sin(angle),a)
  }
  // Clip the arc at the edge of the chart.
  if(abs(a.x)+r>edge||abs(a.z)+r>edge)for(const sign of [-1,1]){
   const x=Math.sign(a.x)*edge,z=Math.sign(a.z)*edge
   if(abs(x-a.x)<=r)offer(x,a.z+sign*sqrt(r*r-(x-a.x)**2),a)
   if(abs(z-a.z)<=r)offer(a.x+sign*sqrt(r*r-(z-a.z)**2),z,a)
  }
  for(let j=0;j<i;j++){
   const b=near[j],s=b.radius+extra
   const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz)
   if(d<=abs(r-s)||d>r+s)continue
   const along=(r*r-s*s+d*d)/(2*d),side=sqrt(max(0,r*r-along*along))
   for(const h of [-side,side]){
    offer(a.x+(dx*along-dz*h)/d,a.z+(dz*along+dx*h)/d,a,b)
   }
  }
 }
}

// Test the whole swept body, including little stones between the endpoints.
function clear(near,x,z,dx=0,dz=0){
 const length2=dx*dx+dz*dz
 for(const rock of near){
  const u=rock.x-x,v=rock.z-z
  const t=length2?max(0,min(1,(u*dx+v*dz)/length2)):0
  if((u-dx*t)**2+(v-dz*t)**2<rock.radius**2)return false
 }
 return true
}

export function coverMap(site,ground){
 const rocks=ground?.rocks||[]
 const bed=ground?.bed??site.floor
 return c=>{
  const L=c.L,reach=min(2.4,.36+6*L)
  // A ledge or cave can occupy an otherwise clear gap between rocks.
  const open=(x,z)=>site.floor(x,z)<=-.2&&bed(x,z)-site.floor(x,z)<=.04*L
  function nearby(range){
   const result=[]
   for(const rock of rocks){
    const radius=rock.r*1.18+.45*L
    if((rock.x-c.x)**2+(rock.z-c.z)**2<=(radius+range)**2)
     result.push({x:rock.x,z:rock.z,radius,top:rock.y+rock.h*1.08})
   }
   return result
  }
  let near=nearby(reach+.1*L)
  if(!clear(near,c.x,c.z)||!open(c.x,c.z)){
   let best=Infinity,x0=c.x,z0=c.z
   for(let range=3;range<=12&&best===Infinity;range*=2){
    near=nearby(range)
    candidates(c,near,.001,(x,z)=>{
     const dist=hypot(x-c.x,z-c.z)
     if(dist>range||dist>=best||max(abs(x),abs(z))>edge||!clear(near,x,z)||!open(x,z))return
     best=dist
     x0=x
     z0=z
    })
    // The nearest ledge may not have any separate rock in its vicinity.
    if(best===Infinity)for(let k=1;k<=96;k++){
     const r=range*k/96,angle=2.399963*k-c.yaw
     const x=c.x+r*cos(angle),z=c.z+r*sin(angle)
     if(max(abs(x),abs(z))>edge||!clear(near,x,z)||!open(x,z))continue
     x0=x;z0=z;best=r
     break
    }
   }
   c.x=x0
   c.z=z0
   near=nearby(reach+.1*L)
  }
  Object.assign(c,{safeX:c.x,safeZ:c.z,hasCover:false})
  if(!near.length)return
  const y=site.floor(c.x,c.z),flow=current(c.x,y,c.z,0,{})
  const speed=max(.001,hypot(flow.x,flow.z))
  let best=Infinity
  candidates(c,near,.08*L,(x,z,rock,gap)=>{
   const dx=x-c.x,dz=z-c.z,dist=hypot(dx,dz)
   if(dist>reach||max(abs(x),abs(z))>edge||!clear(near,c.x,c.z,dx,dz))return
   const steps=max(1,Math.ceil(dist/.2))
   let floor=y
   for(let i=1;i<=steps;i++){
    const u=c.x+dx*i/steps,v=c.z+dz*i/steps,next=site.floor(u,v)
    if(next>-.2||abs(next-floor)>1.4*dist/steps+.001||bed(u,v)-next>.04*L)return
    floor=next
   }
   if(rock.top<floor+.1*L||gap&&gap.top<floor+.1*L)return
   // Seek the downstream face, with a stronger preference for two walls.
   const lee=((x-rock.x)*flow.x+(z-rock.z)*flow.z)/(speed*(rock.radius+.08*L))
   const score=dist+.35*abs(floor-y)-reach*(.17*lee+(gap?.38:0))
   if(score>=best)return
   best=score
   Object.assign(c,{safeX:x,safeZ:z,hasCover:true})
  })
 }
}
