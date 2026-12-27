import * as T from '../../vendor/three/three.module.js'

export const ids = ['glacier-lanternfish', 'greater-argentine']

// The stations describe the upper and lower contours and half beam in
// thousandths of total length, starting at the tip of the jaw.
// Lanternfish have a high, blunt forehead. The argentine has a much
// longer, tapered face, with deep shoulders behind the gill cover.
const lamp = [
  [0,4,-3,6],[4,15,-16,17],[10,27,-27,26],[21,42,-41,34],
  [40,56,-56,44],[67,69,-73,50],[103,83,-88,56],[143,94,-100,60],
  [193,103,-106,61],[250,107,-108,58],[315,105,-106,54],[396,95,-99,49],
  [470,83,-91,43],[540,70,-82,37],[594,61,-71,31],[655,52,-56,24],
  [720,43,-43,19],[770,39,-35,16],[808,38,-32,14],[844,39,-34,12],
  [861,32,-25,9],[878,13,-9,4],[883,4,2,1]
]
const smelt = [
  [0,1,-6,8],[3,8,-11,15],[9,13,-17,19],[19,19,-23,23],
  [40,29,-33,30],[69,42,-45,38],[105,55,-54,44],[150,63,-61,49],
  [199,70,-67,51],[264,75,-72,52],[346,76,-74,51],[414,73,-72,48],
  [480,69,-69,44],[548,63,-61,39],[620,56,-52,32],[688,47,-43,26],
  [750,38,-34,20],[792,31,-28,16],[834,28,-24,14],[864,30,-25,12],
  [878,26,-21,9],[891,11,-8,5],[896,3,1,1]
]
const {sin,cos,PI,abs,sqrt,exp,max,min,floor}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>min(1,max(0,t))
const bell=t=>exp(-t*t)
const rgb=h=>new T.Color(h).toArray()
const tone=(c,n)=>[c[0]*n,c[1]*n,c[2]*n]
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const path=(points,t)=>{
  const u=clamp(t)*(points.length-1),i=min(floor(u),points.length-2)
  const f=u-i,p=points[max(0,i-1)],q=points[min(points.length-1,i+2)]
  return points[i].map((a,j)=>{
    const b=points[i+1][j],l=(b-p[j])*.5,r=(q[j]-a)*.5
    return mix(a,b,f*f*(3-2*f))+f*(1-f)*((1-f)*l-f*r)
  })
}

export function build(id,detail='high'){
  const glacial=id===ids[0], master=detail==='master', high=detail==='high', low=detail==='low'
  const fine=master||high
  const lod=(a,b,c,d)=>master?a:high?b:low?d:c
  const spec=glacial?lamp:smelt, size=glacial?.071:.418, unit=size*.001
  const opercle=glacial?194:219, peduncle=glacial?843:870
  const orbit=glacial?[65,15,42]:[107,6,39]
  const [back,teal,flank,silver,belly,ink,fin,ray,bronze,opal]=
    (glacial?[0x291c23,0x60383b,0x83a6b3,0xd6e8d9,0x544946,0x181a26,0x435c69,0x83adbf,0xc38a4d,0xaff3ed]:
             [0x18181e,0x403837,0xcfdee1,0xe5eef4,0xcac9c8,0x191921,0x41404a,0x817778,0xd9a860,0x9eefff]).map(rgb)
  const black=rgb(0x060911), pearl=rgb(0xf5f4e3), brass=rgb(0xd6bd83)
  const nacre=rgb(0xc3b3d6), azure=rgb(0x468ac3), slate=rgb(0x555968)
  const brassShadow=rgb(0x583831), moss=rgb(0x7e996b)
  const colors=[],positions=[],glow=[],indices=[]
  function vertex(x,y,z,c,g=0){
    positions.push((500-x)*unit,y*unit,z*unit)
    colors.push(...c)
    glow.push(g)
    return glow.length-1
  }
  function face(a,b,c,flip){
    if(flip) indices.push(a,c,b)
    else indices.push(a,b,c)
  }
  function quad(a,b,c,d,flip){
    face(a,b,c,flip);face(a,c,d,flip)
  }
  function grid(n,m,fn,flip=false,loop=false){
    const w=loop?m:m+1
    let prev
    for(let i=0;i<=n;i++){
      const row=[]
      for(let j=0;j<w;j++)row.push(fn(i/n,j/m,i,j))
      if(prev)for(let j=0;j<m;j++){
        const k=(j+1)%w
        quad(prev[j],row[j],row[k],prev[k],flip)
      }
      prev=row
    }
  }
  // Interpolate along the body. Preserve extrema at neck and tail.
  function hull(x){
    let i=0
    while(i<spec.length-2&&spec[i+1][0]<x)i++
    const a=spec[i],b=spec[i+1],p=spec[max(0,i-1)],q=spec[min(spec.length-1,i+2)]
    const d=b[0]-a[0],t=clamp((x-a[0])/d)
    const value=k=>{
      const l=(a[k]-p[k])*(b[k]-a[k])<=0?0:(b[k]-p[k])/(b[0]-p[0])
      const r=(q[k]-b[k])*(b[k]-a[k])<=0?0:(q[k]-a[k])/(q[0]-a[0])
      return mix(a[k],b[k],t*t*(3-2*t))+t*(1-t)*d*((1-t)*l-t*r)
    }
    const hi=value(1),lo=value(2)
    return [(hi+lo)*.5,(hi-lo)*.5,value(3)]
  }
  function skin(x,y){
    const [c,r,w]=hull(x)
    return w*sqrt(max(0,1-((y-c)/r)**2))
  }
  function onSkin(s,x,a,h,color,g=0){
    const [c,r,w]=hull(x)
    return vertex(x,c+(r+h)*sin(a),s*(w+h)*cos(a),color,g)
  }
  function lateral(x){
    const bow=bell((x-opercle)/235)
    return (glacial?.22:.33)*bow+.018+.025*sin(x*.013)
  }
  // Broken flashes of blue on the argentine's shoulder and the much
  // warmer, dark red-brown roof of the lanternfish. Use the same light
  // bands on the hull and the scales so they survive at swimming distance.
  function pigment(x,v){
    const below=v-lateral(x)
    const wave=.5+.5*sin(.053*x+4*v)*cos(.123*x-11*v)
    const ripple=.5+.5*sin(.32*x+v*14+1.7*cos(x*.045))
    const fleck=sin(2.72*x+v*35)*cos(x*5.13-v*44)
    const border=(glacial?.51:.555)+.04*sin(x*.012)+.05*(wave-.5)
    let color=blend(flank,silver,.84*bell((v+.31)*2.5))
    if(glacial){
      color=blend(color,moss,.38*bell((v+.5)*3.8)*ripple)
      color=blend(color,bronze,.54*bell((below-.04)*6.7)*wave)
      color=blend(color,belly,clamp((-v-.59)*2.8))
      color=blend(color,ink,.42*bell((v+.82)*9))
    }else{
      color=blend(color,azure,.27*bell((below+.26)*5.2))
      color=blend(color,brass,.50*bell((below-.14)*6.9))
      color=blend(color,belly,clamp((-v-.62)*2.6))
    }
    const shadow=clamp((v-border)*9+.54)
    color=blend(color,blend(teal,back,clamp((v-border)*3.9)),shadow)
    const face=clamp((opercle+3-x)/19)
    if(face>0){
      const roof=clamp((v-.31+wave*.10)*4.2)
      const glint=sin(.55*x+v*18+wave*3.2)*cos(.13*x+v*21+1.4*ripple)
      const iridescence=blend(azure,brass,.5+.45*cos(.29*x+v*21))
      const nose=clamp((orbit[0]-.73*orbit[2]-x)*.052)
      let cheek=blend(silver,slate,.66*wave+.26*ripple)
      cheek=blend(cheek,opal,.46*bell((v+.21+.16*cos(.048*x))*5))
      cheek=blend(cheek,brass,.47*bell((v+.05-.18*cos(.12*x))*7)*ripple)
      cheek=blend(cheek,iridescence,.49*glint*glint)
      cheek=tone(cheek,.83+.37*glint+.25*ripple)
      cheek=blend(cheek,back,.93*roof)
      cheek=blend(cheek,blend(slate,brassShadow,ripple),nose*.82)
      const chin=clamp((12-x)/8)*clamp((.22-v)*2.2)
      cheek=blend(cheek,slate,chin)
      color=blend(color,cheek,face)
    }
    return tone(color,.93+.156*fleck+.17*(ripple-.5)-.33*bell(below*17)*(1-face))
  }
  const stations=[]
  for(let i=0;i<spec.length-1;i++){
    if(low&&i%2&&i!==1)continue
    const step=spec[i][0]<12?.65:spec[i][0]<opercle?1.86:6
    const n=lod(Math.ceil((spec[i+1][0]-spec[i][0])/step),3,1,1)
    for(let j=0;j<n;j++)stations.push(mix(spec[i][0],spec[i+1][0],j/n))
  }
  stations.push(spec.at(-1)[0])
  const arc=lod(72,26,12,8)
  const first=glow.length
  grid(stations.length-1,arc,(_,t,i)=>{
    const x=stations[i],a=t*2*PI
    const v=sin(a), color=pigment(x,v)
    if(high&&x>opercle){
      const shimmer=cos(.24*x+3*a)*sin(.75*x-13*v)
      return onSkin(1,x,a,.31*shimmer,tone(color,1+.18*shimmer))
    }
    return onSkin(1,x,a,0,color)
  },true,true)
  for(const end of [false,true]){
    const x=end?stations.at(-1):0,off=first+(end?stations.length-1:0)*arc
    const center=vertex(x,hull(x)[0],0,end?fin:slate)
    for(let k=0;k<arc;k++)face(center,off+k,off+(k+1)%arc,!end)
  }

  // Cycloid scales. The free edge is a bowed crescent with reflected
  // light on one shoulder, grading into pigment at its tucked-in root.
  function scales(s){
    const count=glacial?34:67, pitch=(peduncle-opercle)/count
    const rows=glacial?5:6, step=1.43/rows
    const shoulder=[-.19,.06,.33,.61,.79,.92,.99,1.04]
    const relief=[-.24,.21,.58,.84,1,.88,.56,-.07]
    const bevel=[.89,.95,1,1.08,1.12,1.19,.84,.59]
    for(let row=-rows;row<=rows;row++){
      const start=opercle-39*(row/rows)**2+(row%2===0?0:pitch*.48)
      for(let i=0;i<count;i++){
        const phase=i*1.854+row*4.414+s*1.1
        const x=mix(start,peduncle-pitch,i/(count-1))+.045*pitch*sin(phase)
        const a=row*step+.012*sin(phase)+lateral(x)*cos(row*step)
        const tilt=-.17*sin(a)+.089*cos(phase)
        const shine=.5+.28*sin(phase*5.47+1.7*cos(i*27-row*9))+.22*sin(row*13.48+3.7*i)
        const height=(glacial?.95:.73)*(.76+.49*shine)*(1-.52*abs(sin(a)))
        const tint=blend(glacial?brass:azure,opal,shine*.88)
        const luster=blend(glacial?moss:nacre,brass,shine)
        grid(7,9,(u,v,k)=>{
          const h=(v-.5)*2,fy=h+.053*cos(phase+4*u)
          const spread=.95-.38*h*h-.13*h**6+.038*cos(h*5.3+phase)
          const px=x+pitch*(tilt*h+shoulder[k]*spread)
          const theta=a+.62*step*fy
          const vertical=sin(theta)
          const pigmentHere=pigment(px,vertical+.065*cos(phase)*bell((vertical-.54)*7))
          const peak=bell((h-.37*cos(phase))*(1.1+shine))*bell((u-.55-.14*sin(phase))*4)
          const fleck=.5+.5*cos(phase+u*9+3.4*h)*sin(10*h+2*phase)
          const mirror=blend(luster,tint,clamp(.53+cos(phase+5*u)*.53))
          const flash=(.04+.63*peak*shine+.17*fleck)*clamp((.74-vertical)*4.4)
          const c=blend(pigmentHere,mirror,flash)
          const value=bevel[k]*(.54+.46*shine+.31*fleck+.37*peak-.14*h*h)
          return onSkin(s,px,theta,height*(relief[k]-.27*h*h+.08*fleck),tone(c,value))
        },s===1)
      }
    }
  }
  function canal(s){
    grid(lod(192,24,13,1),master?4:1,(u,v,_,j)=>{
      const x=mix(opercle-3,peduncle+4,u)
      const [,r]=hull(x),a=lateral(x)+(v-.5)*(glacial?3.7:2.4)/r
      const c=master?[flank,opal,ink,black,flank][j]:j?ink:silver
      return onSkin(s,x,a,master?[.05,1.31,1.44,1.28,.07][j]:1.5,c)
    },s===1)
    if(!master)return
    const n=glacial?34:67
    for(let j=0;j<n;j++){
      const x=mix(opercle,peduncle,(j+.42)/n),[,r]=hull(x),a=lateral(x)
      const size=glacial?1.62:1.08
      lens(s,8,2,(k,t)=>onSkin(s,x-size*k*.65*cos(t),a+size*k*.39*sin(t)/r,
        [1.64,1.83,1.21][k],[black,slate,flank][k]))
    }
  }

  // Concentric surfaces, wound from the centre to the outer rim.
  function lens(s,segments,rings,point){
    const centre=point(0,0,0)
    let prev
    for(let k=1;k<=rings;k++){
      const row=[]
      for(let j=0;j<segments;j++)row.push(point(k,2*PI*j/segments,j))
      for(let j=0;j<segments;j++){
        const b=(j+1)%segments
        if(prev)quad(prev[j],row[j],row[b],prev[b],s<0)
        else face(centre,row[j],row[b],s<0)
      }
      prev=row
    }
  }
  function organ(s,x,a,r,brightness=1){
    const [,rad,w]=hull(x)
    const metric=Math.hypot(rad*cos(a),w*sin(a))
    const profile=master?[[0,2.71,pearl,1],[.29,2.62,opal,.93],[.48,2.48,pearl,.78],
      [.61,2.23,brass,.23],[.74,2.38,ink,0],[.93,1.46,slate,0],[1.25,.31,flank,0]]:
      high?[[0,2.8,pearl,1],[.55,2.5,opal,.75],[1,1.3,ink,0]]:
      [[0,3.1,pearl,1],[.83,1.8,opal,.53]]
    lens(s,lod(18,7,5,4),profile.length-1,(k,t)=>{
      const [d,h,c,g]=profile[k]
      const py=a+.86*r*d*sin(t)/metric
      const col=k>=4?blend(c,pigment(x,sin(py)),.14+.65*clamp(d-.63)+.12*sin(t)):c
      return onSkin(s,x-r*d*cos(t),py,h,col,g*brightness)
    })
  }
  function organs(s){
    // Fresh and live fish both show pinpoints, most of them low and
    // tightly pressed against the ventral contour.
    const lights=[[14,.35,3.1],[73,-1,4.3],[112,-1.08,4.5],[149,-1.13,4.9],
      [153,-.32,5.1],[170,.17,4.8],[211,-.36,4.7],[227,-.59,4.5],[229,.07,4.8],
      [206,-1.22,5.2],[244,-1.24,5.3],[286,-1.23,5.1],[323,-.89,5.3],
      [365,-1.22,5.4],[390,-.54,5.1]]
    lights.push([422,-1.23,5.3],[452,-.98,5.3],[482,-1.19,5.1],[510,-1.14,5.2],
      [534,-1.12,5],[467,-.51,5.1],[523,-.24,5.2],[551,.05,4.7],
      [567,-.87,5],[590,-1.05,4.9],[614,-1.1,5],[636,-1.08,4.8],[657,-1.08,4.7],
      [680,-.78,4.9],[700,-.09,4.3],[724,-1.02,4.4],[747,-1.04,4.1],
      [771,-.98,4.1],[797,-.83,4.2],[825,-.15,4.2])
    lights.forEach(([x,y,r],i)=>{
      if(!low||i%3===2)organ(s,x,y,r*(low?1.48:1),.86+.13*sin(i*4.78))
    })
  }
  function eye(s){
    const [x,y,r]=orbit
    const iris=glacial?rgb(0x87a7af):rgb(0xe3ddc8)
    const pupil=glacial?.68:.54
    const rings=master?[
      [0,.334,black],[.13,.329,black],[.22,.322,black],[.30,.31,ink],[.35,.30,ink],
      [.40,.29,ink],[pupil-.074,.272,ink],[pupil-.013,.255,black],
      [pupil,.251,brassShadow],[pupil+.017,.244,brass],[pupil+.035,.233,iris],
      [pupil+.078,.218,iris],[pupil+.118,.203,iris],[.827,.184,iris],[.888,.162,iris],
      [.927,.132,slate],[.951,.118,ink],[.983,.103,black],[1.015,.11,slate],
      [1.053,.09,flank],[1.105,.05,silver],[1.15,-.025,teal]
    ]:low?[[0,.32,black],[pupil,.23,black],[.83,.18,iris],[1.06,.08,ink]]:
      [[0,.34,black],[.32,.30,black],[pupil-.04,.26,black],[pupil,.25,ink],[pupil+.055,.22,iris],
       [.88,.17,iris],[.984,.11,black],[1.12,.04,flank]]
    const z=skin(x,y),steps=lod(128,28,12,8)
    lens(s,steps,rings.length-1,(k,t,j)=>{
      const [d,h,c]=rings[k]
      // Anterior notch in the argentine pupil and a raised upper rim.
      const notch=bell((cos(t)-.76)*6)*clamp(-sin(t)*2)
      const d1=d*(1+(.016*sin(3*t)+(glacial?.028:.105)*notch)*bell((d-pupil)*7))
      const u=d1*cos(t),v=d1*sin(t)
      const px=x-r*u,py=y+r*v*.97
      const l=clamp((d-.45)/.70)
      let col=c
      if(d>=pupil){
        const stria=sin(j*2.63)*cos(j*14.4)+.48*cos(j*5.22)
        const lamina=.5+.5*sin(t*7+14*d+1.7*sin(t*3))
        const spectral=blend(azure,glacial?opal:nacre,lamina)
        const band=bell((d-.78)*6.5)
        col=blend(c,spectral,band*(.38+.31*sin(11*t+d*5)))
        col=blend(col,brass,band*.23*bell((sin(t)+.91)*5.2))
        col=blend(col,ink,.65*clamp(sin(t)+.03))
        col=tone(col,.97-.25*sin(t)+(master?.15:0)*stria+.085*sin(20*t+34*d))
        if(d>.98)col=blend(col,ink,.53*clamp(sin(t)+.37))
      }else{
        col=blend(black,glacial?azure:slate,.14*bell((v-.28)*5)*bell((u+.05)*2))
        col=blend(col,brassShadow,.25*bell((v+.49)*9))
        col=blend(col,opal,(master?.84:.025)*bell((u-.18)*15)*bell((v-.25+.41*(u-.18))*23))
        col=blend(col,pearl,(master?.43:.01)*bell((u-.061)*26)*bell((v-.31)*28))
      }
      if(d>1.015){
        const [cy,ry]=hull(px)
        col=blend(col,pigment(px,(py-cy)/ry),clamp((d-1.015)*7.4))
      }
      const roll=.043*bell((d-1.035)*23)*clamp(sin(t)+.12)
      return vertex(px,py,s*(mix(z,skin(px,py),l*l)+(h+roll)*r),col)
    })
  }

  function cheeks(s){
    const jaw=glacial?[[0,1],[4,-6],[12,-14],[25,-24],[44,-35],[67,-45],[90,-53],[112,-57],[132,-59]]:
      [[0,-2],[4,-4],[13,-6],[23,-9],[34,-14],[46,-19],[57,-23]]
    const edge=glacial?[[134,66],[161,56],[183,36],[193,8],[194,-26],[183,-59],[164,-84],[126,-93]]:
      [[151,45],[183,42],[199,23],[207,7],[217,-16],[210,-31],[184,-47],[146,-55]]
    function fold(p,span,cuts,seg){
      grid(seg,cuts.length-1,(t,_,i,j)=>{
        const [x,y]=path(p,t),[u,v]=path(p,t-.015),[a,b]=path(p,t+.015)
        const len=Math.hypot(a-u,b-v), [offset,h,col]=cuts[j]
        // Let the lip continue forward across the flat nose cap. A short
        // arc across the midline keeps the edges buried in the jaw.
        const lip=p===jaw
        const taper=.09+.91*sin(PI*t)**.56+(lip?.62*bell(8*t):0)
        const f=offset*taper*span/len
        const round=lip?clamp(x/5):1
        const px=max(0,x-round*f*(b-v))
        const py=mix(p[0][1]+offset*.71*span,y+mix(offset*taper*span,f*(a-u),round),round)
        const [mid,rad]=hull(px)
        const grain=sin(1.25*i+offset)*cos(3.1*offset+.6*i)
        const relief=h*(.4+.6*taper)*(1+.056*grain)
        const seam=clamp(.95-h*.7)+.64*(1-taper)+(!lip?.23:.04)
        const tint=blend(col,pigment(px,(py-mid)/rad),clamp(seam))
        const color=tone(tint,1+.13*grain)
        if(lip&&x<16){
          // Project the fold onto the curved chin in the forward
          // direction, easing back to the lateral normal at the sides.
          const arc=sin(clamp(x/5)*PI*.5)
          const depth=skin(px,py)*arc
          let l=0,r=px+5
          for(let n=0;n<12;n++){
            const p=(l+r)*.5
            if(skin(p,py)<=depth)l=p
            else r=p
          }
          const angle=clamp(x/16)*PI*.5
          const off=relief*(.74+.26*round)
          const front=mix(r,px,round*round)-off*cos(angle)
          return vertex(front,py,s*(depth+off*sin(angle)),color)
        }
        return vertex(px,py,s*(skin(px,py)+relief),color)
      },s>0)
    }
    fold(jaw,glacial?8:10,master?[
      [-1.15,-.15,teal],[-.78,1.7,flank],[-.52,3.9,flank],[-.27,3.8,brassShadow],
      [-.16,2.2,ink],[.12,2.4,black],[.23,3,brassShadow],[.37,3.5,slate],[.73,-.17,teal]]:
      low?[[-.56,2.6,bronze],[.24,2.7,black]]:[[-.81,3,silver],[-.28,4.2,brassShadow],[.1,3,black],[.56,2,teal]],
    lod(48,13,8,4))
    if(low)return
    fold(edge,glacial?12:9,master?[
      [-2,-.4,teal],[-1.56,.48,flank],[-1.07,1.14,flank],[-.69,1.64,silver],
      [-.44,2.21,opal],[-.33,2.59,flank],[-.21,2.62,silver],[-.13,1.92,ink],
      [.08,1.52,black],[.26,.87,teal],[.72,-.1,flank]]:
      [[-.86,1,silver],[-.41,3.1,flank],[.04,1.65,ink],[.36,1,teal]],lod(48,13,8,4))
    if(fine){
      const nx=glacial?13:32,ny=glacial?15:9
      for(let l=0;l<2;l++){
        const radius=(l?2.35:3.69)*(glacial?.71:1)
        lens(s,master?16:6,2,(k,t)=>{
          const px=nx+7*l-k*.86*radius*cos(t),py=ny+2*l+k*.66*radius*sin(t)
          return vertex(px,py,s*(skin(px,py)+[.65,1.45,-.12][k]),[black,ink,slate][k])
        })
      }
    }
    if(!master)return
    const pre=glacial?[[115,49],[125,32],[131,8],[134,-14],[133,-41],[126,-61],[101,-69]]:
      [[158,39],[159,24],[157,2],[155,-29],[150,-44],[126,-44]]
    fold(pre,8,[[-1,.04,teal],[-.5,1.6,silver],[-.17,2.1,flank],[.06,1.06,slate],[.66,.07,flank]],38)
    const cheek=glacial?[[13,26],[28,44],[54,58],[81,64],[108,70],[124,68],[154,58]]:
      [[24,16],[60,35],[90,44],[120,49],[160,49],[184,43]]
    fold(cheek,4,[[-.96,-.1,back],[-.47,.8,slate],[.15,1.06,flank],[.64,-.1,teal]],28)
    // Flattened silver cheek plates. The posterior plate fans out under
    // the cover and has a second seam visible above the pectoral root.
    const hinge=glacial?[[107,-65],[134,-60],[153,-48],[165,-35],[179,-30]]:
      [[149,-41],[161,-32],[177,-23],[194,-16],[213,-16]]
    const maxilla=glacial?[[34,-25],[58,-32],[82,-32],[106,-26],[127,-17]]:
      [[14,6],[28,1],[47,-3],[59,-10],[69,-21]]
    for(const seam of [hinge,maxilla]){
      fold(seam,glacial?9:11,[[-1,-.19,slate],[-.62,.7,flank],[-.28,1.7,silver],
        [-.06,2,opal],[.03,1.3,slate],[.3,.81,brass],[1,-.15,slate]],27)
    }
    const branch=glacial?[[30,-42],[47,-55],[67,-63],[90,-72],[111,-77],[129,-77]]:
      [[37,-22],[53,-27],[74,-33],[97,-39],[122,-43],[141,-44]]
    for(let j=0;j<4;j++)fold(branch.map(([x,y],i)=>[x+j*i*1.1,y-j*(1.14+i*.62)]),
      1.39,[[-1,-.11,flank],[-.31,.86,opal],[.08,.77,flank],[.47,.5,teal],[1,-.09,flank]],21)
    // Pored canals along the dentary and the rear border of the cheek.
    for(const curve of [pre,branch]){
      for(let j=0;j<8;j++){
        const [px,py]=path(curve,(j+.37)/8)
        lens(s,9,2,(k,t)=>{
          const x=px-.79*k*cos(t),y=py+.62*k*sin(t)
          return vertex(x,y,s*(skin(x,y)+[1.27,1.59,-.05][k]*(curve===pre?1:.68)),[ink,teal,flank][k])
        })
      }
    }
  }
  // Melanophores are concentrated dorsally on the bare skin of the head.
  function freckles(s){
    const noise=i=>{const u=sin(i*64.83+s*27.16)*14346.19;return u-floor(u)}
    for(let i=0;i<340;i++){
      const x=mix(23,opercle-11,noise(i)),a=.34+1.18*sqrt(noise(i+440))
      const [cy,ry,w]=hull(x),y=cy+ry*sin(a)
      if(Math.hypot(x-orbit[0],y-orbit[1])<1.16*orbit[2])continue
      const k=glacial?1.04:.96
      const r=k*(.31+noise(i+880)),m=Math.hypot(ry*cos(a),w*sin(a))
      const c=pigment(x,sin(a))
      lens(s,6,1,(j,t)=>onSkin(s,x-j*r*cos(t),a+j*r*sin(t)/m,.34-j*.22,j?c:blend(c,ink,.9)))
    }
  }
  // Rayed fins: each row runs from an insertion on the body to the distal
  // edge. The pleats flatten and split towards the tips of the rays.
  function web(rayCount,base,outline,sign,kind){
    const isTail=kind==='tail',adipose=kind==='adipose',paired=kind==='pair'
    const rows=adipose?lod(16,6,5,3):
      lod((rayCount-1)*8,isTail?22:14,isTail?13:8,isTail?10:5)
    const cols=adipose?lod(6,2,1,1):lod(17,3,2,1)
    grid(rows,cols,(u,v,i,j)=>{
      const [x,y,z]=base(u),[a,b,c=0]=path(outline,u)
      const rib=master?i%8:i%2*3
      const crease=sin(v*PI)
      const split=clamp((v-.57)*4.8)
      const ribHeight=adipose?0:([1,.37,.08,0,0,0,.08,.37][rib]*
        (1-.54*split)+(rib===2||rib===6?.74*split:0))
      const f=v-(1-ribHeight)*(master?.016:.007)*v**6
      const arch=paired?7.8:isTail?4.5:3.2
      const px=mix(x,a,f)-(isTail?6.8:4.3)*crease
      const py=mix(y,b,f)+(paired?-3.1:sign*2.6)*crease
      const pz=mix(z,c,f)+sign*(arch*crease+(paired?3.8*f*u:0)+ribHeight*(1.54-v))
      let color=blend(fin,ray,.95*clamp(ribHeight-.05))
      if(adipose)color=blend(teal,flank,v)
      else color=blend(color,teal,.65*bell(v*4))
      color=blend(color,back,(isTail?.76:.48)*clamp((v-.86)*7))
      color=blend(color,ink,(isTail?.83:.41)*bell(min(u,1-u)*24))
      if(isTail)color=blend(color,glacial?opal:brassShadow,.18*bell((u-.5)*3))
      // Translucent appearance without extra sort passes. Fins held
      // against the flank borrow some of the local scale color.
      if(paired)color=blend(color,pigment(px,py/hull(px)[1]),.38*clamp((py+104)/50))
      if(!adipose){
        const margin=clamp((v-.62)*2.7)
        color=blend(color,ink,margin*(.43-.21*ribHeight))
        const segment=bell(sin(PI*(v*10+.74*u))*4)
        color=tone(color,1-.28*segment*ribHeight)
      }
      const mottling=sin(1.54*i+2.9*j)*cos(.69*j-3.5*i)
      return vertex(px,py,pz,tone(color,1+.068*mottling))
    },sign<0)
  }
  function median(n,x0,x1,s,edge,kind){
    web(n,u=>{
      const x=mix(x0,x1,u),[cen,r]=hull(x)
      return [x,cen+(r-3.4)*s,0]
    },edge,s,kind)
  }
  function pair(n,s,rootA,rootB,ends){
    web(n,u=>{
      const x=mix(rootA[0],rootB[0],u),y=mix(rootA[1],rootB[1],u)
      return [x,y,s*max(1,skin(x,y)-2)]
    },ends.map(([x,y,z])=>[x,y,s*z]),s,'pair')
  }
  if(glacial){
    median(14,406,565,1,[[472,124],[498,136],[524,137],[554,128],[577,115],[599,103],[615,89],[628,80],[633,70]])
    median(18,551,734,-1,[[615,-118],[642,-113],[665,-102],[694,-90],[721,-73],[752,-57],[773,-47]])
    median(1,725,769,1,[[746,52],[763,59],[780,61],[791,56],[796,48],[792,43]],'adipose')
  }else{
    median(12,362,470,1,[[395,110],[432,142],[450,147],[459,143],[472,130],[484,114],[497,99],[508,90],[518,82]])
    median(14,700,783,-1,[[738,-66],[749,-73],[761,-72],[781,-63],[807,-52],[821,-42]])
    median(1,757,789,1,[[773,44],[790,51],[798,51],[804,48],[808,42],[807,36]],'adipose')
  }
  const fork=glacial?[
    [928,65],[968,75],[997,81],[993,68],[974,48],[953,28],[941,14],[935,2],
    [939,-12],[951,-28],[972,-47],[994,-65],[999,-76],[973,-72],[928,-61]]:
    [[943,89],[978,106],[1000,115],[990,89],[963,60],[939,28],[928,15],[925,3],
     [928,-10],[938,-26],[962,-54],[989,-85],[997,-105],[974,-98],[941,-81]]
  web(21,u=>[peduncle-14+27*sin(PI*u),3+(glacial?36:28)*(1-2*u),0],fork,1,'tail')
  // Male B. glaciale, with one luminous field above the caudal peduncle.
  if(glacial){
    grid(lod(24,7,5,3),lod(10,4,2,2),(u,v)=>{
      const x=mix(776,832,u),h=sin(PI*u)**.56
      const a=PI*.5+(v-.5)*1.39*(.14+.86*h)
      const intensity=.72*clamp((min(v,1-v)-.08)*5.5)*h
      return onSkin(1,x,a,1.1+2.1*h,blend(ink,opal,intensity),intensity)
    },true)
  }
  for(const s of [1,-1]){
    if(master)scales(s)
    if(!low)canal(s)
    if(master)freckles(s)
    cheeks(s)
    eye(s)
    if(glacial){
      organs(s)
      pair(13,s,[201,-8],[216,-52],[[299,-26,76],[369,-43,81],[384,-47,81],[360,-53,80],[325,-57,77],[281,-59,70],[249,-60,62]])
      pair(8,s,[391,-95],[417,-88],[[471,-119,46],[508,-121,50],[520,-119,46],[495,-110,37],[469,-97,31]])
    }else{
      pair(16,s,[216,-36],[232,-55],[[312,-47,65],[367,-52,72],[382,-56,73],[367,-61,73],[334,-64,68],[302,-65,59],[271,-63,49]])
      pair(10,s,[472,-62],[503,-60],[[552,-86,39],[587,-88,47],[599,-84,52],[592,-77,47],[561,-68,40],[538,-64,31]])
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(indices)
  for(const [name,data,n] of [['position',positions,3],['color',colors,3],['glow',glow,1]]){
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,n))
  }
  geometry.computeVertexNormals()
  const surface=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    roughness:glacial?.43:.32,metalness:glacial?.14:.28})
  const group=new T.Group(),mesh=new T.Mesh(geometry,surface)
  group.userData.size=size
  group.name=id
  mesh.name=id+' '+detail
  group.add(mesh)
  return group
}
