// Local offsets in metres from the route pin, east and south positive.
// Protect road furniture, side streets and waterfronts from the generic
// forest. Field margins get a broken edge instead of a circular cut.
const oval=(x,z,a,b,r,s=r)=>((x-a)/r)**2+((z-b)/s)**2<1
function strip(x,z,r,...path){
 for(let i=2;i<path.length;i+=2){
  const u=x-path[i-2],v=z-path[i-1],a=path[i]-path[i-2],b=path[i+1]-path[i-1]
  const t=Math.min(1,Math.max(0,(u*a+v*b)/(a*a+b*b)))
  if((u-a*t)**2+(v-b*t)**2<r*r)return true
 }
 return false
}
const yards={
 Hosteland:(x,z)=>strip(x,z,5,18,6,-4,14,-31,22,-53,46)||oval(x,z,24,-6,30,10),
 Matre:(x,z)=>oval(x,z,12,-8,51,44)||oval(x,z,-32,9,20,33),
 Haugsvær:(x,z)=>strip(x,z,6,4,-6,-17,-12,-44,-32),
 'Ytre Oppedal':(x,z)=>oval(x,z,-3,9,48,31),
 Rutledal:(x,z)=>oval(x,z,7,14,30,43),
 Sløvåg:(x,z)=>oval(x,z,1,-9,32,45),
 Byrknes:(x,z)=>strip(x,z,9,-4,-66,0,0,-2,25,-7,49,-24,91)||
  strip(x,z,7,-78,12,-51,10,0,0)||strip(x,z,10,0,0,84,3.5)||
  strip(x,z,10,-7,49,44,48)||oval(x,z,34,25,43,26),
 Mjømna:(x,z)=>oval(x,z,-8,0,40,36)||oval(x,z,20,-26,14,17),
 Skjerjehamn:(x,z)=>oval(x,z,-24,5.5,10,7)||oval(x,z,1.5,-13,7)||oval(x,z,-4,-49,18,25),
 Brandanger:(x,z)=>oval(x,z,-14,-17,20,13)||strip(x,z,7,10,-22,-3,-12,-4,4,-1,18),
 Skipavik:(x,z)=>oval(x,z,-23,31,23)||oval(x,z,-28,-25,21)||oval(x,z,-22,1,22,22),
 Mjåneset:(x,z)=>oval(x,z,2,6,6)||strip(x,z,8,11,-4,28,-9,40,-20),
 Dalsøyra:(x,z)=>x>2&&x<14&&z>-40&&z<20||oval(x,z,-23,13,28,48),
 Eivindvik:(x,z)=>x>=-22&&x<=21&&z>=3&&z<=39||oval(x,z,-9,32,51,28),
 Dingja:(x,z)=>strip(x,z,4,-33,80,-11,63,10,53,32,47),
 Brekke:(x,z)=>oval(x,z,1,-5,29,19),
 Leversund:(x,z)=>oval(x,z,0,0,15,12),
 Nordgulen:(x,z)=>oval(x,z,9,0,23),
 Takle:(x,z)=>strip(x,z,3,18,3,20,-24,15,-42,9,-60,9,-80),
 Instefjord:(x,z)=>x>15&&x<61&&Math.abs(z)<60||oval(x,z,59,-31,35,33),
 Austgulen:(x,z)=>x>60&&x<83&&z>-10&&z<18,
 Kringla:(x,z,y)=>x+.267*z>5&&y<233.3,
 Ånneland:(x,z)=>x>-33&&x<2&&z>-30&&z<32||x>-6&&x<12&&z>-59&&z<-29,
 Sleire:(x,z)=>oval(x,z,1,-18,36,20),
 Risnes:(x,z)=>strip(x,z,7,-55,15,0,6,49,-7),
 Eikemo:(x,z)=>oval(x,z,9,2,5,7)
}
const fields={
 Hosteland:(x,z)=>oval(x,z,17,-22,19,30)||x>56&&Math.abs(z)<48,
 Matre:(x,z)=>oval(x,z,-38,-28,50,45),
 Haugsvær:(x,z)=>x<-.6*z-5&&z<56,
 Byrknes:(x,z)=>oval(x,z,-36,-23,42,37)||oval(x,z,37,37,45,51),
 Skjerjehamn:(x,z)=>oval(x,z,-23,31,22,28),
 Brandanger:(x,z)=>oval(x,z,41,-28,36,42),
 Eivindvik:(x,z)=>oval(x,z,0,-19,49,19),
 Dingja:(x,z)=>x>-.54*z+8&&z<65,
 Brekke:(x,z)=>z>-49&&x<29,
 Nordgulen:(x,z)=>oval(x,z,-36,10,39,67)||oval(x,z,26,-19,45,50),
 Takle:(x,z)=>oval(x,z,-37,8,32,51)||oval(x,z,54,-48,25,30),
 Instefjord:(x,z)=>x<17&&z>-30,
 Austgulen:(x,z)=>z>5-.21*x&&z<61,
 Kringla:(x,z)=>Math.abs(x+.267*z+21)<24,
 Ånneland:(x,z)=>oval(x,z,-40,-35,26,33),
 Sleire:(x,z)=>z>4&&z<53&&x>-64&&x<34,
 Risnes:(x,z)=>z<-.24*x+3&&z>-58&&x<55
}
const key=(x,z)=>x+65536*z
export function landUse(destinations){
 const cells=new Map()
 for(const {x,z,name} of destinations){
  const yard=yards[name],field=fields[name]
  if(!yard&&!field)continue
  for(let i=Math.floor((x-100)/256);i<=Math.floor((x+100)/256);i++)
   for(let j=Math.floor((z-100)/256);j<=Math.floor((z+100)/256);j++){
    const k=key(i,j)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push({x,z,yard,field})
   }
 }
 return (x,y,z)=>{
  // Duesund pastures between the fork at Fv570 and the two farmyards.
  if(x>228&&x<380&&z> -922&&z< -852){
   if(oval(x,z,274,-890,51,25)||oval(x,z,313,-881,61,23)||
      strip(x,z,9,285,-906,316,-903,327,-900))return 'field'
  }
  // Duesund fire station and garage forecourt.
  if(x>399&&x<485&&z> -1390&&z< -1290){
   const dx=x-450.5,dz=z+1332.6,u=-.444*dx+.896*dz,v=-.896*dx-.444*dz
   if(u> -44&&u<39&&v> -9&&v<31)return 'yard'
  }
  if(x>15549&&x<15788&&z> -7358&&z< -7156){
   const u=x-15692,v=z+7286
   if((Math.abs(.847*u+.531*v)<62&&Math.abs(.847*v-.531*u+3)<39)||
      strip(x,z,8,15610,-7300,15655,-7360)||
      strip(x,z,10,15714,-7166,15718,-7185,15739,-7201,15763,-7197)||
      strip(x,z,13,15558,-7298,15634,-7265,15678,-7226,15690,-7193,15691,-7157)||
      oval(x,z,15707,-7226,30,47))return 'yard'
  }
  const pins=cells.get(key(Math.floor(x/256),Math.floor(z/256)))
  if(!pins)return
  for(const p of pins){
   const u=x-p.x,v=z-p.z,d=u*u+v*v
   if(d>10000)continue
   if(p.yard?.(u,v,y))return 'yard'
   if(p.field?.(u,v)&&d<8400+1400*Math.sin(2*u+v))return 'field'
  }
 }
}
