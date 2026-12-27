import {concrete} from '../../../../village/finishes.js'

// Simplified Bergenhus retaining wall from the local OSM survey, z relative
// to 45000. Keep the foot of the southern curtain back from the road bend.
const perimeter=[[878,688],[886,693],[900,695],[913,667],[947,681],[951,617],
  [915,576],[935,520],[893,496],[899,457],[863,447],[842,400],[804,436],
  [736,442],[719,444],[767,531],[791,603],[820,636],[851,672],[858,680],[862,677]]
const stone=[0x78776d,0x85847a,0x716e66,0x89887e,0x787a75].map(color=>({layer:concrete,color}))

export function build({g,height,road}){
  const fort=g.local(0,0,45000).near(1100),detail=fort.near(90)
  const verge=[]
  road.points.forEach(([x,z],i)=>{
    if(z>45300&&z<45760&&x<1020)verge.push([x,z-45000,(road.halfWidths?.[i]??road.w/2)+2])
  })
  const vertices=perimeter.map(([x,z])=>{
    const y=height(x,z+45000)
    return [x,Math.max(6.4,Math.min(11,y+3.8)),z]
  })
  // Intersect neighbouring offsets so the bank also closes at bastion tips.
  const inward=vertices.map(([x,,z],i)=>{
    const [a,,b]=vertices[(i+vertices.length-1)%vertices.length]
    const [u,,v]=vertices[(i+1)%vertices.length]
    const l=Math.hypot(x-a,z-b),r=Math.hypot(u-x,v-z)
    const scale=Math.max(.42,1+((x-a)*(u-x)+(z-b)*(v-z))/(l*r))
    return [((z-b)/l+(v-z)/r)/scale,((a-x)/l+(x-u)/r)/scale]
  })
  vertices.forEach(([x,y,z],i)=>{
    const [u,v,w]=vertices[(i+1)%vertices.length]
    const length=Math.hypot(u-x,w-z),dx=(u-x)/length,dz=(w-z)/length
    const n=Math.ceil(length/4)
    function section(t){
      const a=x+(u-x)*t,b=z+(w-z)*t,h=y+(v-y)*t
      const [nx,nz]=inward[i],[mx,mz]=inward[(i+1)%vertices.length]
      const p=(offset,level)=>[a+offset*(nx+t*(mx-nx)),level,b+offset*(nz+t*(mz-nz))]
      const [r,,s]=p(6,h)
      return [p(0,-1),p(.55,h-.25),p(.5,h),p(1.45,h),p(6,height(r,s+45000)+.09)]
    }
    let left=section(0)
    for(let j=1;j<=n;j++){
      const right=section(j/n)
      const a=(left[0][0]+right[0][0])/2,b=(left[0][2]+right[0][2])/2
      if(!verge.some(([rx,rz,r])=>(rx-a)**2+(rz-b)**2<(r+2)**2)){
        const wall=stone[(i+j)%stone.length]
        fort.quad(left[0],right[0],right[1],left[1],wall,[.36,.36,1,1])
        fort.quad(left[1],right[1],right[2],left[2],stone[2])
        fort.quad(left[2],right[2],right[3],left[3],stone[1])
        fort.quad(left[3],right[3],right[4],left[4],0x77894e)
        // Staggered masonry joints on the harbour side.
        if(i>=13||i<3){
          const course=(q,k)=>q[0].map((c,m)=>c+(q[1][m]-c)*k+(m===0?-.022*dz:m===2?.022*dx:0))
          const rows=Math.round((y+v+1.5)/.96)
          for(let k=3;k<rows;k++){
            const t=k/rows
            detail.quad(course(left,t),course(right,t),course(right,t+.004),course(left,t+.004),0x53534c)
            const f=k%2?.28:.71,p=course(left,t),q=course(right,t)
            const joint=p.map((c,m)=>c+(q[m]-c)*f)
            const end=course(right,t+1/rows)
            const top=course(left,t+1/rows).map((c,m)=>c+(end[m]-c)*f)
            const shift=([a,h,b])=>[a+.04*dx,h,b+.04*dz]
            detail.quad(joint,shift(joint),shift(top),top,0x53534c)
          }
        }
      }
      left=right
    }
  })
}
