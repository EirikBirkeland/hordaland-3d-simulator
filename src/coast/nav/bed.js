import {inChannel} from './channel.js'

const {abs,max,sqrt}=Math

// Leave clearance and cave ceilings to the caller. The original swimBed
// deliberately omits arch roofs, so both passages stay open to swimmers.
export function bed({ground,terrain,highway},crossing){
 const {swimBed,rocks=[]}=ground
 const height=terrain.outcropHeight??terrain.height
 const south=terrain.bounds[3]
 const grid=terrain.grid
 const xmax=grid&&grid.xmin+(grid.cols-1)*grid.step
 const zmax=grid&&grid.zmin+(grid.rows-1)*grid.step
 const rim=[]
 let extent=50
 // A few reef rocks straddle the chart boundary. Continue their clearance
 // ellipsoids without extending the old chart's clamped floor out to sea.
 for(const {x,z,y,r,h} of rocks){
  const radius=1.18*r,edge=max(abs(x),abs(z))+radius
  if(edge<=50)continue
  rim.push({x,z,y,h:1.08*h,r2:radius*radius})
  extent=max(extent,edge)
 }
 return function floor(x,z){
  // Beyond the island grid use the same regional triangles as the road
  // network, including the far linkspan and the ground under bridges.
  if(highway?.height&&(grid&&(x<grid.xmin||x>xmax||z<grid.zmin||z>zmax)||
    z>south&&crossing&&inChannel(x,z,-1)))return highway.height(x,z)
  const distance=max(abs(x),abs(z))
  if(distance<=50&&swimBed)return swimBed(x,z)
  let y=height(x,z)
  if(distance<extent)for(const rock of rim){
   const q=((x-rock.x)**2+(z-rock.z)**2)/rock.r2
   if(q<1)y=max(y,rock.y+rock.h*sqrt(1-q))
  }
  return y
 }
}
