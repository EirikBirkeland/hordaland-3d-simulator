import {concrete} from '../../../../village/finishes.js'

const granite={layer:concrete,color:0xbab7ad}
const slate={layer:concrete,color:0x83898a}

function section({x,z,y,yaw,w},side){
  const dx=side*Math.cos(yaw), dz=-side*Math.sin(yaw)
  return (offset,h)=>[x+dx*(w+offset),y+h,z+dz*(w+offset)]
}

// Each strip shares its cross sections with the next road span. Keep small
// fittings on the same grade, even when the road widens around a bend.
export function pavement(g,rows,side){
  if(rows.length<2)return
  const base=g.near(420), detail=g.near(90)
  let a=section(rows[0],side)
  let distance=0, drain=side>0?6:18, cover=side>0?32:13
  for(let j=1;j<rows.length;j++){
    const row=rows[j], b=section(row,side)
    const p=a(.8,0), q=b(.8,0)
    const length=Math.hypot(q[0]-p[0],q[2]-p[2])
    if(length<.01){a=b; continue}

    function strip(frame,u,h,v,k,color,start=0,end=length){
      const at=(offset,height,d)=>{
        const l=a(offset,height), r=b(offset,height)
        const t=d/length
        return [l[0]+t*(r[0]-l[0]),l[1]+t*(r[1]-l[1]),l[2]+t*(r[2]-l[2])]
      }
      if(side<0)[start,end]=[end,start]
      frame.quad(at(u,h,start),at(u,h,end),at(v,k,end),at(v,k,start),color)
    }

    strip(base,-.16,.016,0,.014,0x575758)
    strip(base,0,-.12,0,.113,0x88877f)
    strip(base,0,.113,.03,.143,granite)
    strip(base,.03,.143,.21,.143,granite)
    strip(base,.21,.143,1.65,.172,slate)
    strip(base,1.65,.172,1.65,-.48,0x636563)

    const count=Math.max(1,Math.round(length/1.1))
    for(let n=0;n<count;n++){
      const d=length*n/count
      strip(detail,.03,.148,1.65,.178,0x555758,d,d+.016)
    }
    strip(detail,.92,.163,.94,.163,0x585d5d)

    // Cast iron inlet set along the channel, with narrow crossbars.
    if(distance+length>=drain&&length>.65){
      const d=Math.min(length-.6,Math.max(.03,drain-distance))
      strip(detail,-.15,.022,-.01,.022,0x252727,d,d+.56)
      for(let k=1;k<8;k++){
        const s=d+k*.07
        strip(detail,-.15,.027,-.01,.027,0x74716b,s,s+.024)
      }
      drain=distance+d+27+(row.i%7)
    }
    if(distance+length>=cover&&length>.85){
      const d=Math.min(length-.75,Math.max(.04,cover-distance))
      strip(detail,.57,.162,1.27,.176,0x393e3e,d,d+.7)
      strip(detail,.61,.167,1.23,.179,0x626560,d+.04,d+.66)
      for(const offset of [.69,1.11]){
        const h=.161+.02*offset
        strip(detail,offset,h,offset+.04,h+.001,0x303333,d+.3,d+.4)
      }
      cover=distance+d+53+(row.i%13)
    }
    distance+=length
    a=b
  }
}
