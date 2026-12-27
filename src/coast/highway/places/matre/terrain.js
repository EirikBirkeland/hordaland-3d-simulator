import {lane} from './lower.js'

// Local earthworks in the coarse coastal DEM. Plan geometry follows Matre's
// OSM fence, access roads and watercourse. Pad and bank elevations inferred.
const {abs,min,max,sin,cos,sqrt}=Math
const lerp=(a,b,t)=>a+(b-a)*t
function ease(a,b,v){
 const t=max(0,min(1,(v-a)/(b-a)))
 return t*t*(3-2*t)
}
const drive=[[15613,-7303.4],[15624.9,-7293.8],[15652.5,-7276.3],
 [15692.9,-7251],[15706.4,-7242.2],[15715.2,-7235.8],[15723.3,-7229],
 [15728.7,-7223.5],[15733.9,-7217.3]]
const portals=[[15713.9,-7165.1],[15714.3,-7172.7],[15715.6,-7178.2],[15717.2,-7182.4],
 [15721.6,-7189.6],[15726.2,-7194.2],[15732.3,-7198.6],[15738.3,-7200.8],
 [15744.5,-7201.9],[15751,-7201.6],[15756.9,-7199.8],[15763,-7197.2]]
const exit=[[15739,-7210.1],[15744.5,-7201.9]]
const stream=[[15676,-7196],[15698,-7203],[15709.7,-7202.8],[15722.3,-7207.2],
 [15733.6,-7212],[15736.45,-7213.7],[15742.3,-7218.4],[15748.6,-7226.4],
 [15757.5,-7238.6],[15768,-7261],[15788,-7305]]
function project(path,x,z){
 let d=Infinity,k=0,f=0
 for(let i=0;i<path.length-1;i++){
  const a=path[i],b=path[i+1],u=b[0]-a[0],v=b[1]-a[1],p=x-a[0],q=z-a[1]
  const t=min(1,max(0,(u*p+v*q)/(u*u+v*v))),r=(p-u*t)**2+(q-v*t)**2
  if(r<d){d=r;k=i;f=t}
 }
 return {d:sqrt(d),k,f}
}

// Raise the rock behind the two separate station portals, but leave a flat
// apron across the full doorway. The concrete returns bury into this ramp.
function wall(x,y,z,c,s,w,h){
 const depth=-x*s-z*c,across=abs(x*c-z*s)
 const t=ease(.55,2.85,depth)*(1-ease(6,25,depth))*(1-ease(w,w+11,across))
 return max(y,lerp(y,h+.42*sin(2*x+z)+.6*cos(x-z*.3),t))
}
export function stationGround({points,ys,flags}){
 return {
  // Zoom in on the carriageway and river, keep the broad apron coarser.
  x:15674,z:-7211,radius:222,
  split(x,z,len){
   const pad=len*.5
   // The first E39 bridge straddles two surveys.
   if(len>1.85&&z>=-7094-pad&&z<=-6800+pad&&x>15556-pad&&x<15712+pad)return true
   if(x<15546-pad||x>15812+pad||z< -7366-pad||z> -7074+pad)return false
   if(len>4)return true
   if(z> -7226-pad&&x>15672-pad&&x<15777+pad)return len>.93
   if(z< -7211+pad&&abs(z+7316-(x-15566)*.61)<42+pad)return len>1.5
   return len>1.6&&x>15643-pad&&x<15767+pad&&z> -7276-pad
  },
  grade(x,y,z){
   if(x<15550||x>15808||z< -7362||z> -7076)return y
   const X=x-15692,Z=z+7286
   const u=X*cos(.56)+Z*sin(.56),v=-X*sin(.56)+Z*cos(.56)
   const edge=min(max(abs(u)-57.5,abs(v)-23.5),max(abs(u-26.5)-12.5,abs(v+30)-7))
   y=lerp(y,6.3,1-ease(3,10,edge))
   const access=project(drive,x,z).d
   y=lerp(y,6.22-.82*ease(15652,15730,x),1-ease(3.5,6,access))
   const lower=min(project(portals,x,z).d,project(exit,x,z).d)
   const width=3.6+2.1*ease(-7183,-7170,z)
   y=lerp(y,5.4,1-ease(width,width+5,lower))
   y=wall(x-15713.9,y,z+7165.1,-.999,.052,6.1,16)
   y=wall(x-15763,y,z+7197.2,-.435,-.90,4.5,15.5)
   // Mown islands between the three approaches and their separate bridges.
   y=lerp(y,5.65,1-ease(10,21,Math.hypot(x-15710,z+7220)))
   y=lerp(y,5.4,1-ease(5,12,Math.hypot(x-15718.2,z+7197)))
   const local=project(lane,x,z)
   y=lerp(y,lerp(6.19,3.45,ease(-7295,-7223,z)),1-ease(3.8,8,local.d))
   const road=project(points,x,z)
   const grade=lerp(ys[road.k],ys[road.k+1],road.f)-.19
   const bore=ease(-7160,-7154,z)
   if(bore>0){
    const cliff=5.4+18*ease(-7156,-7141,z)*(1-ease(-7109,-7090,z))
    y=max(y,lerp(y,cliff,(1-ease(12,23,road.d))*(1-ease(-7090,-7078,z))*bore))
   }
   // The tunnel has a pavement of its own below this hillside.
   const abutment=road.k===points.length-2&&road.f===1
   if(flags[road.k]!==1||abutment)y=lerp(y,grade,1-ease(5.2,lerp(12,7.2,bore),road.d))
   if(z> -7175&&z< -7154&&x>=15709)y=lerp(y,5.4,(1-ease(.25,.9,z+7165.1))*(1-ease(4.55,5.45,lower)))
   // Between the abutments drop the bed into the sea. The intermittent
   // upper reach recedes to shingle above the tidal stretch.
   const river=project(stream,x,z)
   const span=ease(15728,15734,x)*(1-ease(15739,15744,x))
   const narrow=1-ease(15689,15696,x)
   const r=river.d+.105*sin(x*1.2-z*.73)
   const bed=-1.8+2.25*ease(15714,15736,x)+.09*max(0,x-15740)
   return lerp(y,bed,(1-ease(4.25-2.6*span-1.5*narrow,7.2-3.45*span-2.1*narrow,r))*(1-ease(15756,15784,x)))
  }
 }
}
