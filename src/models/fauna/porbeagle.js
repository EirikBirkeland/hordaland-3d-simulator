import * as T from '../../../vendor/three/three.module.js'

// Lamna nasus. Dimensions are thousandths of total length, measured aft
// from the nose. The main keel continues over the root of the caudal fin.
const length=2.26
const {PI,sin,cos,sqrt,abs,min,max,exp}=Math
const mix=(a,b,t)=>a+(b-a)*t
const tint=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
const shade=(c,v)=>c.map(x=>min(1,x*v))
const fade=(a,b,x)=>{
  const f=max(0,min(1,(x-a)/(b-a)))
  return f*f*(3-2*f)
}
const steel=[.144,.208,.269], ink=[.036,.061,.09], pearl=[.81,.84,.795]
const black=[.003,.005,.009], fold=[.026,.016,.023]
const noise=(x,y,z)=>{
  const n=sin(128.75*x+33.83*y+73.78*z)*9387.238
  return n-Math.floor(n)-.5
}

// [station, dorsal height, ventral height, half beam]
const lines=[
  [0,6,6,0],[4,10,1,5],[18,16,-5,14],[42,26,-14,25],
  [65,36,-24,35],[76,40,-32,39],[100,48,-43,46],
  [135,58,-53,54],[179,69,-63,64],[226,79,-73,73],
  [285,86,-84,78],[359,89,-91,80],[431,86,-91,77],
  [505,78,-80,68],[590,64,-62,55],[661,49,-45,42],
  [722,35,-31,31],[767,25,-21,25],[796,19,-16,23],
  [810,18,-15,22],[827,22,-17,19],[852,22,-15,14],[884,6,6,0]
]
// Local Hermite sections preserve the tangent across the shoulder and waist.
function body(u){
  let i=1
  while(lines[i][0]<u)i++
  const a=lines[max(0,i-2)],b=lines[i-1],c=lines[i],d=lines[min(lines.length-1,i+1)]
  const h=c[0]-b[0],t=(u-b[0])/h
  const result=[]
  for(let j=1;j<=3;j++){
    const m=(c[j]-a[j])*h/(c[0]-a[0]),n=(d[j]-b[j])*h/(d[0]-b[0])
    result.push(mix(b[j],c[j],t*t*(3-2*t))+t*(1-t)*(m*(1-t)-n*t))
  }
  return result
}
function skin(u,y,z,r){
  const seam=-.32-.15*exp(-(((u-216)/50)**2))+.17*exp(-(((u-352)/73)**2))
    +.049*sin(.045*u+.7)+.03*cos(.083*u)+.02*sin(.21*u)
  const pale=fade(seam+.125,seam-.11,r)
  const band=fade(-.16,.94,r)
  const wash=.041*sin(.061*u+.18*y)*sin(.093*u-.115*y+.04*z)+.068*noise(u,y,z)
  const sheen=.048*sin(.017*u+.053*y)
  const side=tint(steel,ink,band)
  return shade(tint(side,pearl,pale),1+wash+sheen*(1-pale))
}

export function build(id,level='high'){
  const lod=['low','medium','high','master'].indexOf(level)
  const pick=(a,b,c,d)=>[a,b,c,d][lod]
  const xyz=[],rgb=[],ix=[],canines=[]
  const add=(u,y,z,c)=>{
    xyz.push((500-u)*length*.001,y*length*.001,z*length*.001)
    rgb.push(...c)
    return rgb.length/3-1
  }
  function join(a,b,reverse=false,closed=true){
    const n=max(a.length,b.length)
    for(let k=0;k<n-(closed?0:1);k++){
      const p=a[k%a.length],q=b[k%b.length]
      const r=b[(k+1)%b.length],s=a[(k+1)%a.length]
      if(q!==r)reverse?ix.push(p,r,q):ix.push(p,q,r)
      if(s!==p)reverse?ix.push(p,s,r):ix.push(p,r,s)
    }
  }
  const ring=(n,fn)=>Array.from({length:n},(_,j)=>fn(2*PI*j/n))
  const sections=lod?lines.map(row=>row[0]):[0,18,65,100,179,285,359,505,661,767,810,852,884]
  const steps=pick(1,1,3,8)
  let prev=[add(0,6,0,steel)]
  for(let i=1;i<sections.length;i++){
    for(let j=1;j<=steps;j++){
      const u=mix(sections[i-1],sections[i],j/steps)
      const [top,base,w]=body(u)
      const row=u===884?[add(884,6,0,steel)]:ring(pick(8,20,32,88),a=>{
        const r=cos(a),y=mix(base,top,.5+.5*r),z=w*sin(a)
        return add(u,y,z,skin(u,y,z,r))
      })
      join(prev,row)
      prev=row
    }
  }

  // Each foil is a succession of asymmetric sections. A blunt leading
  // edge gives way to a sharper trailing edge. Paired fins extend in Z.
  // [height or span, leading station, trailing station, thickness, drop]
  function foil(name,rows,side=0,small=false){
    const n=small?pick(4,6,10,22):pick(4,10,16,36)
    const count=small?pick(1,1,2,5):pick(1,1,2,6)
    const flip=side?side===1:rows[1][0]<rows[0][0]
    let last
    for(let i=0;i<=count*(rows.length-1);i++){
      const k=min(Math.floor(i/count),rows.length-2)
      const f=i/count-k
      const [t,front,back,r,y0]=rows[k].map((x,j)=>{
        const y=rows[k+1][j]
        if(!j||!f||f===1)return mix(x,y,f)
        // Interpolate the outline without overshooting the small notches
        // on the free margin and the trailing edge of the upper lobe.
        const h=rows[k+1][0]-rows[k][0]
        const monotone=(a,b)=>a*b<=0?0:2*a*b/(a+b)
        const a=k?monotone((x-rows[k-1][j])*h/(rows[k][0]-rows[k-1][0]),y-x):y-x
        const b=k+2<rows.length?monotone((rows[k+2][j]-y)*h/(rows[k+2][0]-rows[k+1][0]),y-x):y-x
        return mix(x,y,f*f*(3-2*f))+f*(1-f)*(a*(1-f)-b*f)
      })
      let row
      if(front===back)row=[add(front,side?y0:t,side*t,ink)]
      else row=ring(n,a=>{
        const f=.5-.5*cos(a),h=sin(a),u=mix(front,back,f)
        const thick=r*h*(1.38-.94*f)
        const y=side?y0+thick:t,z=side?side*t:thick
        const paleEdge=fade(.875,1,f)
        const mottling=noise(u,y,z)*.084+.04*cos(67*f+.05*t)
        let c=tint(ink,steel,.18+.44*f)
        if(name==='first'){
          // A white wedge on the free rear corner, well below the apex.
          c=tint(c,pearl,fade(414,432,u)*fade(122,103,y))
        }else if(name==='tail'){
          c=tint(c,steel,.52*fade(43,-42,y))
          c=tint(c,pearl,.52*fade(-18,-126,y)*paleEdge)
        }else if(name==='pectoral'){
          const light=fade(.03,-.27,h)*fade(.03,.4,f)*fade(208,141,t)
          c=tint(c,pearl,.91*light)
        }else if(name==='anal'||name==='pelvic'){
          c=tint(c,pearl,.63-.4*h)
        }else if(name==='keel'){
          c=tint(ink,steel,.6+.31*h)
        }
        return add(u,y,z,shade(c,1+mottling+.17*paleEdge))
      })
      if(last)join(last,row,flip)
      last=row
    }
  }

  const first=[[78,283,412,14],[90,308,454,12],[99,319,446,11],
    [115,333,418,10],[141,354,404,8],[165,376,401,6],
    [176,386,400,4],[179,392,392,0]]
  const tail=[[-137,950,950,0],[-134,944,953,2],[-115,919,945,4],
    [-78,876,922,7],[-50,849,904,10],[-26,830,894,13],
    [-13,818,891,16],[5,815,891,17],[24,819,898,15],[48,837,909,12],
    [89,877,932,9],[127,918,961,6],[141,936,974,4.6],
    [149,945,971,4],[153,951,982,4],[176,986,998,2],[180,1000,1000,0]]
  const subset=(rows,indices)=>lod?rows:indices.map(i=>rows[i])
  foil('first',subset(first,[0,1,4,7]))
  foil('tail',subset(tail,[0,2,4,6,7,9,11,16]))
  foil('second',[[25,695,751,5],[35,710,755,4],[40,719,740,3],[51,740,740,0]],0,true)
  foil('anal',[[-19,713,762,4],[-28,723,764,3],[-33,729,750,3],[-44,751,751,0]],0,true)
  for(const side of [-1,1]){
    const pectoral=[[44,224,332,16,-45],[69,247,359,14,-46],[94,265,348,12,-52],
      [128,292,357,10,-62],[166,328,378,8,-74],[193,358,392,6,-86],
      [207,378,396,4,-94],[211,391,391,0,-96]]
    foil('pectoral',subset(pectoral,[0,2,5,7]),side)
    foil('pelvic',subset([[13,541,610,8,-56],[32,557,621,6,-61],
      [45,575,616,4,-66],[61,603,603,0,-73]],[0,1,3]),side,true)
    if(lod){
      foil('keel',[[9,698,886,9,1],[18,727,879,6,1],[29,754,866,4,1],
        [36,786,844,2,1],[38,814,814,0,1]],side,true)
      foil('keel',[[6,826,888,4,-13],[16,838,881,3,-13],
        [22,849,872,1.5,-13],[24,860,860,0,-13]],side,true)
    }
    // Fit lids, nostrils and gill margins to the same curved skin as the
    // body. Keep the reflective cap separate from the ring of dark iris.
    function surface(u,y,offset,c){
      const [top,base,w]=body(u)
      const r=2*(y-base)/(top-base)-1
      return add(u,y,side*(w*sqrt(max(0,1-r*r))+offset),c)
    }
    function disc(u,y,rx,ry,layers,n){
      let last
      for(const [fraction,offset,c] of layers){
        const row=fraction===0?[surface(u,y,offset,c)]:ring(n,a=>{
          const color=typeof c==='function'?c(a):c
          return surface(u-rx*fraction*cos(a),y+ry*fraction*sin(a),offset,color)
        })
        if(last)join(last,row,side<0)
        last=row
      }
    }
    const iris=a=>shade([.042,.06,.063],1-.42*sin(a)+.14*cos(17*a))
    const lids=[
      [0,5,black],[.33,4.8,[.007,.011,.017]],[.6,4.3,black],[.66,4,iris],
      [.78,3,iris],[.88,1.9,black],[1,1,black],[1.1,1.9,steel],
      [1.23,2,[.089,.13,.16]],[1.48,-.4,a=>tint(steel,pearl,.13-.12*sin(a))]
    ]
    disc(79,1,10.8,10.1,lod===0?[lids[0],lids[6]]:lod===1?[lids[0],lids[5],lids[7],lids[9]]:lids,pick(6,12,24,64))
    if(lod){
      disc(75.6,4.7,1.56,1.17,[[0,5.52,[.97,1,1]],[1,4.87,[.41,.58,.69]]],pick(0,6,9,18))
      disc(47,-8,5.1,2.4,[[0,2,black],[.67,1.3,fold],[.91,1.6,steel],[1.3,-.15,pearl]],pick(0,6,13,27))
    }
    if(lod===3){
      // Short irregular rows of sensory pores round the rostrum.
      for(let i=0;i<34;i++){
        const u=14+i%17*2.96+noise(i,side,5), y=3+.068*u-5*Math.floor(i/17)+1.2*sin(.34*i)
        disc(u,y,.42+.15*sin(i*5),.34,[[0,.47,ink],[1,.3,steel]],7)
      }
    }

    // Five tall slits with a rolled leading edge and a recessed dark seam.
    const gills=pick(2,5,10,26)
    for(let i=-2;i<=2;i++){
      let last
      for(let j=0;j<=gills;j++){
        const t=j/gills
        const y=mix(-49+1.55*i,40-i*1.5,t)
        const middle=211+i*13+4.8*sin(PI*t)-6*t
        const extent=.18+.82*sin(PI*t)**.63
        const creases=[[-5,-.18,steel],[-3,1.9,steel],[-1.8,2.6,ink],
          [-1.35,1.1,fold],[0,.59,black],[1.45,.77,[.065,.034,.04]],
          [2.3,1.3,ink],[4,-.13,steel]]
        const sample=lod===0?(j===1?[[-2,5,ink],[2,5,ink]]:[[0,3,steel]]):
          lod===1?[creases[1],creases[4],creases[6]]:creases
        const row=sample.map(([dx,offset,c])=>{
          const u=middle+dx*extent
          const [top,base]=body(u)
          const light=skin(u,y,side*64,(2*y-top-base)/(top-base))
          return surface(u,y,offset,tint(light,c,lod?(.22+.78*extent):1))
        })
        if(last)join(last,row,side<0,false)
        last=row
      }
    }

    // Curved gape wraps underneath the projecting nose, then sweeps up
    // the cheek. Both halves meet sagittally at the front of the jaw.
    function lip(t,v,offset,c){
      const u=68+69*t*t+v*(5-3*t)
      const angle=t*(.948-.131*v)
      const [top,base,w]=body(u)
      const y=.5*(top+base)-(.5*(top-base)+offset)*cos(angle)
      return add(u,y,side*(w+offset)*sin(angle),c)
    }
    const ridge=[[-1.32,-.7,pearl],[-1,1.1,[.59,.56,.51]],[-.86,1.8,[.32,.234,.22]],
      [-.77,1.3,fold],[-.45,1,fold],[0,.85,black],[.62,1,fold],
      [.8,1.5,[.19,.106,.081]],[.95,1.8,[.66,.59,.52]],[1.3,-.2,pearl]]
    const layers=lod===0?[ridge[3],ridge[6]]:lod===1?[ridge[1],ridge[3],ridge[6],ridge[8]]:ridge
    const jaw=pick(3,8,16,45)
    let last
    for(let j=0;j<=jaw;j++){
      const t=j/jaw
      const row=layers.map(([v,offset,c])=>lip(t,v*(1-.96*t**6),offset,c))
      if(last)join(last,row,side<0,false)
      last=row
    }
    if(lod>=2){
      // Offset the two dental rows. Anchor each cusp to its own jaw for
      // the breathing animation, including the little lateral cusplets.
      for(const lower of [false,true]){
        const first=rgb.length/3
        const sense=lower?1:-1
        for(let i=0;i<12;i++){
          const t=(i+.53+(lower?.39:0))*.071
          const height=(lower?.67:.94)*(1-.38*t)
          function tooth(center,r,h){
            const a=lip(center-r,.76*sense,1.87,[.64,.53,.392])
            const b=lip(center+r,.76*sense,1.87,[.7,.616,.52])
            const tip=lip(center+.009,(.75-h)*sense,1.64,[.97,.955,.84])
            const ridge=lip(center+.003,(.76-.34*h)*sense,2.28,[.928,.86,.715])
            const indices=[a,ridge,b,b,ridge,tip,tip,ridge,a]
            if(side*sense<0)indices.reverse()
            ix.push(...indices)
          }
          tooth(t,.024,height)
          if(lod===3){
            tooth(t-.026,.008,.32*height)
            tooth(t+.026,.008,.32*height)
          }
        }
        canines.push({first,end:rgb.length/3,lower})
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geometry.setIndex(ix)
  geometry.userData.canines=canines
  geometry.computeVertexNormals()
  const root=new T.Group()
  root.name='Porbeagle · Lamna nasus'
  root.userData.size=length
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.47})
  root.add(new T.Mesh(geometry,material))
  return root
}
