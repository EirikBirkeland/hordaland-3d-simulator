// Street-side top edge of both garden walls in the Kronstad 334 model.
// Keep the entrance between them clear and retain the existing timber panels.
const runs=[
 [[370.386,31.364,1344.727],[370.020,31.347,1345.330],[369.654,31.273,1345.934],
  [369.562,31.243,1346.085],[368.464,30.745,1347.895],[368.372,30.711,1348.046],
  [368.006,30.667,1348.650],[367.183,30.758,1350.008],[367.091,30.786,1350.159]],
 [[366.646,30.929,1351.194],[366.383,31.009,1351.642],[366.208,31.053,1351.941],
  [366.120,31.058,1352.090],[364.980,30.909,1354.033],[364.015,30.961,1355.676],
  [363.840,30.946,1355.975],[363.576,30.960,1356.423],[363.489,30.956,1356.573],
  [362.085,30.794,1358.964],[361.997,30.781,1359.113],[361.471,30.657,1360.009],
  [360.682,30.666,1361.354],[360.243,30.623,1362.101],[359.980,30.584,1362.550],
  [359.103,30.388,1364.044],[358.050,30.335,1365.837],[357.963,30.325,1365.986],
  [357.875,30.306,1366.136],[357.787,30.282,1366.285],[356.823,29.994,1367.929],
  [356.384,29.804,1368.676]]
]

export function gardenWall(quad,stone,kerb,wood){
 for(const line of runs){
  const [x,,z]=line[0], [X,,Z]=line.at(-1), len=Math.hypot(X-x,Z-z)
  const dx=(X-x)/len,dz=(Z-z)/len
  // Depth is positive towards the garden. Wrap masonry courses around
  // the returns, with a projecting granite coping over the joints.
  const point=(s,y,d,u,v)=>[x+s*dx-d*dz,y,z+s*dz+d*dx,u,v]
  const path=line.map(([a,b,c],i)=>[Math.hypot(a-x,c-z)+(i===0?-.008:i===line.length-1?.008:0),b])
  for(let i=1;i<path.length;i++){
   const [s,h]=path[i-1],[t,k]=path[i]
   const face=(m,d,y,D,Y,tint)=>{
    const p=(l,b,r,v)=>m===stone?point(l,b+v,r,l/1.88,(b+v)/1.68):point(l,b+v,r,.24+r*.69+v,l/1.75)
    quad(m,p(s,h,d,y),p(s,h,D,Y),p(t,k,D,Y),p(t,k,d,y),tint)
   }
   face(stone,-.016,-1.82,-.016,-.063,0x9c9a91)
   face(kerb,-.016,-.063,-.043,-.063,0x635f58)
   face(kerb,-.043,-.063,-.043,.011,0xaaa79c)
   face(kerb,-.043,.011,-.036,.018,0xc4c1af)
   face(kerb,-.036,.018,.277,.018,0xb7b3a7)
   face(kerb,.277,.018,.277,-.063,0x98958a)
   face(kerb,.277,-.063,.259,-.063,0x666159)
  }
  for(const [s,h] of [path[0],path.at(-1)]){
   const end=(d,v)=>point(s,h+v,d,(s+(s<0?-1:1)*(d+.016))/1.88,(h+v)/1.68)
   quad(stone,end(-.016,-1.82),end(.26,-1.82),end(.26,-.063),end(-.016,-.063),0x96948a)
   quad(kerb,end(-.043,-.063),end(.277,-.063),end(.277,.018),end(-.043,.018),0xaaa79c)
   const post=(w,a,b,col)=>{
    const p=(i,y)=>point(s+(s<0?.048:-.048)+(i<2?-w:w),h+y,.129+([0,3].includes(i)?-w:w),0,0)
    for(let i=0;i<4;i++){
     const j=(i+1)%4
     quad(wood,p(i,a),p(j,a),p(j,b),p(i,b),col)
    }
    quad(wood,p(0,b),p(1,b),p(2,b),p(3,b),col)
   }
   post(.056,.008,.945,0x78422c)
   post(.067,.945,.968,0x514e49)
  }
 }
}
