// Three silhouettes per foliage atlas. The fourth tile holds the repeating
// ground-cover leaves and bark. Each sprig gets its own midrib, paired leaves
// and shade so the high-frequency detail filters into distinct boughs.
export function sprays(data, tile, needles, random) {
  const x0=512*(tile%2), y0=512*(tile>>1)
  const {sin,cos,floor,abs,min,max,atan2,hypot}=Math
  const r=random

  // Premultiply by coverage. Empty pixels stay black and do not introduce
  // a dark halo when the mask is sampled several mip levels down.
  function stroke(x,y,a,h,w,light,nx,ny) {
    const c=cos(a),s=sin(a)
    const dx=abs(c)*h+abs(s)*w,dy=abs(s)*h+abs(c)*w
    const x1=max(4,floor(x-dx)),x2=min(507,x+dx)
    const y1=max(4,floor(y-dy)),y2=min(507,y+dy)
    for(let j=y1;j<=y2;j++) for(let i=x1;i<=x2;i++) {
      const u=((i-x)*c+(j-y)*s)/h,v=((j-y)*c-(i-x)*s)/w
      if(u*u+v*v+.38*abs(u*v)>1)continue
      const k=4*((j+y0)*1024+i+x0)
      data[k]=min(255,118*light*(1+.14*u+.16*v+(abs(v)<.11?.10:0)))
      data[k+1]=128+72*nx+27*v*c
      data[k+2]=128+72*ny+27*v*s
      data[k+3]=255
    }
  }
  function stem(x,y,X,Y,w,light) {
    stroke((X+x)*.5,(Y+y)*.5,atan2(Y-y,X-x),.52*hypot(X-x,Y-y),w,light,0,0)
  }
  function sprig(x,y,a,len,light,nx,ny) {
    const dx=len*cos(a),dy=len*sin(a)
    stem(x,y,x+dx,y+dy,.88,.5*light)
    const count=needles?13:6
    for(let j=0;j<count;j++)for(const side of [-1,1]) {
      const f=(j+.6*r())/count
      const b=a+side*(.56+.72*r()-.35*f)
      const h=(needles?9:7)*(.72+.56*r())*(1.08-.28*f)
      const X=x+f*dx+.81*h*cos(b),Y=y+f*dy+.81*h*sin(b)
      stroke(X,Y,b,h,h*(needles?.16:.46),light*(.61+.67*r()+.15*f),nx,ny)
    }
  }
  function fan(x,y,a,len,light,fanAngle) {
    for(let i=0;i<5;i++) {
      const q=(i+r())/2.5-1
      const b=a+q*fanAngle
      sprig(x,y,b,len*(.64+.51*r()),light*(.81+.42*r()+.13*sin(b)),cos(b),sin(b))
    }
  }

  if(needles && tile===3) {
    // Side view of a spruce bough. A narrow ridge of fresh tips faces
    // the sky while long combs of older needles hang under the spine.
    const spine=t=>304+42*sin(t*3.9)+44*t**6
    stem(8,spine(0),284,spine(.56),5,.42)
    stem(274,spine(.56),478,spine(1),3,.52)
    for(let i=0;i<15;i++) {
      const t=(i+r())/15
      const x=42+365*t,y=spine(t),drop=(240-131*t)*(.59+.74*r())
      const bend=min(440-x,(.18+.41*r())*drop)
      stem(x,y,x+bend,y-drop,1.8,.35)
      for(let j=0;j<4;j++) {
        const f=j/3
        fan(x+bend*f,y-drop*f,-1.49+.46*r(),37+24*r(),
            (.51+.29*t)*(1.24-.38*f),.62)
      }
      fan(x,y,.8+.6*r(),36+52*r(),.94+.39*r(),.71)
    }
    fan(427,spine(1),.6,44,1.25,.75)
    return
  }

  // Open, irregular lobes. Birch has pendent runners underneath its
  // upright crown. The Scots pine shoots lift obliquely at their ends.
  const pendent=tile===3
  const phase=6.28*r()
  for(let i=0;i<12;i++){
    const a=phase+(i+.6*r())*6.283/12
    const d=141+52*r()
    const X=256+cos(a)*d,Y=(pendent?314:256)+sin(a)*d*(pendent?.62:1)
    const x=256+(X-256)*.48+(r()-.5)*52,y=162+(Y-162)*.49+32*r()
    stem(256,162,x,y,2,.37)
    stem(x,y,X,Y,1.4,.48)
    const light=(.73+.53*r())*(1+(Y-256)*.0012)
    for(let j=0;j<4;j++){
      const f=(j+r())/4,b=j%2?1:-1
      const u=x+f*(X-x)-sin(a)*b*36*r(),v=y+f*(Y-y)+cos(a)*b*38*r()
      const heading=needles?1.57-.96*cos(a)+.46*(r()-.5):a+b*r()*.79
      fan(u,v,heading,38+19*r(),light*(.67+.39*f),1.55)
    }
    if(pendent && Y<312){
      const L=83+97*r(),bend=16+22*r()
      stem(X,Y,X+bend,Y-L,1.2,.44)
      for(let j=0;j<4;j++)
        fan(X+bend*j/5,Y-L*j/5,-1.45,32,.76*light,.93)
    }
  }
  // The last sprays overlap the slender support stems in the hollow.
  for(let i=0;i<15;i++){
    const a=i*2.4,d=98*r()
    fan(256+d*cos(a),256+d*sin(a),a,46,.63+.58*r(),2)
  }
}
