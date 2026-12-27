// Hordvikneset. The main assembly bays are an approximation within
// the industrial parcel. Office, foundry and stores follow OSM footprints.
const halls = [
  // centre x,z, length, depth, eaves, cladding
  [-180,31609,187,104,20,0xb4bec0],
  [-163,31682,137,36,13,0x87969d],
  [-171,31740,89,16,14,0xd0d2ce],
  [278,31891,108,99,16,0xa5a9a5],
  [202,31861,52,29,10,0x828e96],
  [271,31819,27,11,7,0x9ca8ad],
  [214,31818,15,9,6,0x859097],
  [357,31893,13,35,8,0xa8aca7]
]

export function clear(x,z){
  if(x < -345 || x > 1160 || z < 31450 || z > 32134)return false
  if(x < -22)return z < 31805 && x > -320 && z > 31480
  if(x > 400)return x > 1116 && x < 1144 && z > 32095
  return x > 150 && z > 31797 && z < 31980
}

export function build({g,height}){
  const far=g.near(1600)
  for(const [x,z,w,d,h,tint] of halls){
    const y=Math.max(2,height(x,z))
    const f=far.local(x,y,z,-.45)
    const base=Math.min(y,height(x-w*.4,z-d*.4),height(x+w*.4,z+d*.4))-y-4
    f.box(0,(base+h)/2,0,w,h-base,d,tint)
    f.box(0,h+.4,0,w+1,.85,d+1,0x56646a)
    if(d>40){
      for(const side of [-1,1]){
        f.box(0,h+2,side*d*.24,w*.92,2.5,9,0x879295)
        f.box(0,h+3.4,side*d*.24,w*.93,.6,10,0xc0c5c3)
      }
      for(const dx of [-8,0,8]){
        const foot=[dx,h,-d*.36]
        f.rod(foot,[dx,h+16,-d*.36],1.5,0x657174)
      }
    }
    if(w>50){
      for(let row=h-2;row>2;row-=4)
        f.box(0,row,d/2,w*.96,1.75,.4,0x384f5a)
    }
  }

  // Hordvikhamnen boathouse and the narrow landing on the south bank.
  const boat=g.near(1000).local(1130,Math.max(1.6,height(1130,32114)),32114,-.67)
  boat.box(0,-1,0,9,9,6,0x934839)
  for(const side of [-1,1]){
    boat.box(0,4.2,side*1.5,10,.35,3.9,0x38434a,0,side*.45)
    boat.tri([side*4.5,3.5,-side*3],[side*4.5,4.9,0],[side*4.5,3.5,side*3],0x934839)
  }
  const pier=g.near(1000).local(1144,0,32231,1)
  pier.box(15,.88,0,36,.62,4,0x988874)
  for(let i=4;i<34;i+=7){
    for(const side of [-1,1])pier.box(i,-.6,side*1.6,.5,4,.5,0x524e46)
  }
}
