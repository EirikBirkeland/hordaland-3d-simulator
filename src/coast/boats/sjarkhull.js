// Half-breadths. Follow one gunwale over the shoulder of the stern all
// the way back to the centreline. Each rail has its own rake and fullness.
// [sheer z, x, y, waterline z, x, keel z, depth]
const stations=[
 [-4.54,  0,   1.78, -4.13,0,   -3.67,.67],
 [-4.34, .33,  1.74, -3.94,.174,-3.54,.733],
 [-4,    .70,  1.66, -3.67,.417,-3.35,.785],
 [-3.5, 1.02,  1.55, -3.26,.75, -3.04,.831],
 [-3,   1.22,  1.45, -2.82,1.03,-2.65,.87],
 [-2.5, 1.36,  1.37, -2.36,1.22,-2.23,.911],
 [-2,   1.46,  1.29, -1.89,1.36,-1.79,.936],
 [-1.5, 1.52,  1.23, -1.42,1.45,-1.35,.945],
 [-1,   1.57,  1.16,  -.94,1.51,-.9,  .947],
 [ -.5, 1.59,  1.12,  -.47,1.54,-.45, .943],
 [0,    1.6,   1.09,   0,  1.56,0,    .92],
 [1,    1.6,   1.045, .99, 1.57,.98,  .818],
 [2,    1.57,  1.035, 1.98,1.54,1.89, .667],
 [3,    1.52,  1.05,  2.96,1.46,2.84, .46],
 [3.5,  1.483, 1.08,  3.44,1.4, 3.31, .342],
 [4,    1.43,  1.12,  3.91,1.34,3.77, .26],
 [4.25, 1.38,  1.14,  4.12,1.27,3.97, .219],
 [4.36, 1.327, 1.147, 4.22,1.18,4.04, .208],
 [4.42, 1.25,  1.15,  4.28,1.05,4.08, .2],
 [4.48,  .8,   1.15,  4.34,.73, 4.11, .19],
 [4.51,  .46,  1.15,  4.37,.43, 4.13, .188],
 [4.525,0,     1.15,  4.38,0,   4.14, .187]
]

const mix=(a,b,t)=>a+(b-a)*t
const deck=.68, rubber=0x25282b, alloy=0x9ca7a3
const oxide=0x793f35

function shell(b,side,stripe){
 const rings=stations.map(([z,w,y,zw,ww,zk,d],i)=>{
  const prev=stations[i-1],next=stations[i+1]
  const dx=prev&&next ? next[1]-prev[1] : i ? -1 : 1
  const dz=prev&&next ? next[0]-prev[0] : 0
  const nx=dz/Math.hypot(dx,dz), nz=-dx/Math.hypot(dx,dz)
  const rim=(offset,down)=>[side*(w+offset*nx),y-down,z+offset*nz]
  const skin=h=>{
   const t=h/y
   return [side*mix(ww,w+.055*nx,t),h,mix(zw,z+.055*nz,t)]
  }
  const foot=offset=>{
   const [x,,q]=skin(deck)
   // A constant normal offset would turn the gutter inside out around
   // the transom's tight top corners. Ease this turn at deck level.
   if(i>=16&&i<=19){
    const angle=[.384,.646,.977,1.396][i-16]
    return [x-side*Math.cos(angle)*offset,deck,q-Math.sin(angle)*offset]
   }
   return [x-side*nx*offset,deck,q-nz*offset]
  }
  const bilge=(a,k)=>[side*ww*a,-d*k,mix(zw,zk,1-a)]
  return [
   // Deck, gutter, moulded inner bulwark, rounded top land
   foot(.265),foot(.182),foot(.119),rim(-.06,.092),
   rim(-.078,.055),rim(-.078,.012),rim(-.066,0),rim(.063,0),
   rim(.076,.012),rim(.076,.044),
   // Reinforced black D section, painted sheer band with fine pinstripe
   rim(.096,.05),rim(.105,.077),rim(.101,.108),rim(.074,.127),
   skin(y-.132),skin(y-.262),skin(y-.285),skin(y-.302),
   skin(.265),skin(.214),skin(.164),skin(.11),skin(.04),skin(0),
   // Rounded sections on the turn of the bilge, narrowing to a fine entry
   bilge(.991,.168),bilge(.96,.333),bilge(.897,.49),
   bilge(.806,.622),bilge(.687,.73),bilge(.551,.808),
   bilge(.387,.867),bilge(.228,.92),bilge(.092,.962),bilge(0,1)
  ]
 })
 // Split the normal at mouldings and seams but fair the painted surfaces.
 const panel=(start,end,color)=>{
  const positions=[],indices=[],stride=end-start+1
  for(let i=0;i<rings.length;i++)for(let j=start;j<=end;j++){
   const k=positions.length/3
   positions.push(...rings[i][j])
   if(i&&j>start){
    const a=k-stride-1,h=k-1,c=k,f=k-stride
    // At the stem, keep the diagonal away from the centreline.
    if(i===1&&j===33){
     if(side>0)indices.push(a,h,f,h,c,f)
     else indices.push(a,f,h,h,f,c)
    }else if(side>0)indices.push(a,h,c,a,c,f)
    else indices.push(a,c,h,a,f,c)
   }
  }
  b.mesh(positions,indices,color,true)
 }
 for(let i=1;i<rings.length;i++){
  const a=rings[i-1][0],c=rings[i][0]
  b.tri([0,deck,0],side>0?c:a,side>0?a:c,0x919f9a)
 }
 const colours=[0x86958e,0x6d7c77,0xcacabe,0x999d95,0xd3d1c6,0xe7e6da,0xe0e1d6,0xc4c9c2,0x9ea7a2,0x41484a,0x35393c,rubber,0x202327,0x411f23,stripe,0xe2dfd1,stripe,0xe2e2d7,0xd1d1c6,0x435358,0x343c3b,0x6d453a,0x695044]
 colours.forEach((color,j)=>panel(j,j+1,color))
 panel(23,25,0x73473c)
 panel(25,33,oxide)
 return rings
}

// Keep all the fittings on the actual curved sheer rather than floating
// above an approximate rectangular deck.
function fittings(b,side,rings,underway){
 const pos=(z,j)=>{
  const i=stations.findIndex(r=>r[0]>=z)
  const t=(z-stations[i-1][0])/(stations[i][0]-stations[i-1][0])
  return rings[i-1][j].map((v,k)=>mix(v,rings[i][j][k],t))
 }
 for(const [x,h,z,y,rx,ry] of [[1.29,1.5,-2.75,1.41,.16,.27],[1.43,1.18,3.43,1.076,-.063,-.073]]){
  const xx=x*side
  b.at([xx,y+.009,z],[rx,ry*side,0],()=>{
   b.box([0,0,0],[.15,.025,.237],0x666e6b)
   if(z>0)b.box([0,-.041,0],[.124,.061,.214],0x999f99)
   for(const sx of [-.052,.052])for(const sz of [-.093,.093])
    b.rod([sx,.011,sz],[sx,.019,sz],.011,0xb4bcb5,6)
  })
  b.rod([xx,y,z],[xx,h+.065,z],.049,0x596566,10)
  b.rod([xx,h+.045,z],[xx,h+.067,z],.067,alloy,10)
 }
 // Knees inside bulwarks
 for(const z of [-3.05,-2.1,-1.15,-.2,.75,1.7,2.65,3.6,4.16]){
  const [x,,q]=pos(z,2),top=pos(z,3)
  b.rod([x-.025*side,deck,q],[top[0]-.018*side,top[1],top[2]],.037,0xc3c2b5,5,.025)
 }
 // Narrow open scuppers at deck level
 for(const z of [.27,1.28,2.26,3.19]){
  for(const [j,k] of [[17,18],[3,2]]){
   const edge=(t,h)=>{
    const a=pos(t,j),c=pos(t,k)
    const p=a.map((v,i)=>mix(v,c[i],(h-a[1])/(c[1]-a[1])))
    p[0]+=(j===17?.006:-.006)*side
    return p
   }
   const a=edge(z-.125,.685),c=edge(z+.125,.685)
   b.quad(a,c,edge(z+.125,.733),edge(z-.125,.733),0x394340)
  }
 }
 if(underway)return
 // Soft vinyl fenders with darker end caps and recessed moulding lines
 for(const [n,z] of [-1.7,.15,2.65].entries()){
  const [x,y,q]=pos(z,6)
  const cy=[.696,.564,.586][n],cz=q+side*(.03-.038*n)
  const upper=pos(z,17),lower=pos(z,18)
  const lean=(upper[0]-lower[0])/(upper[1]-lower[1])
  const cx=lower[0]+side*.135+(cy-lower[1])*lean
  const tint=n===1?0xac5437:0xd8d7c9
  const profile=[[-.367,.012],[-.342,.055],[-.305,.055],[-.263,.11],
   [-.213,.129],[-.194,.122],[-.171,.13],[.171,.13],[.194,.122],
   [.213,.129],[.263,.11],[.305,.055],[.342,.055],[.367,.012]]
  const radial=12
  for(const [start,end,col] of [[0,3,0x294359],[3,10,tint],[10,13,0x294359]]){
   const xyz=[],ix=[]
   for(let j=start;j<=end;j++)for(let k=0;k<radial;k++){
    const [h,r]=profile[j],t=k*2*Math.PI/radial
    const i=xyz.length/3
    xyz.push(cx+h*lean+r*Math.cos(t),cy+h,cz+r*Math.sin(t))
    if(j>start){
     const next=k===radial-1?i-radial+1:i+1
     ix.push(i-radial,i,next,next,next-radial,i-radial)
    }
   }
   b.mesh(xyz,ix,col)
  }
  b.line([[x+.024*side,y-.047,q],[x+.08*side,y+.01,q],[x+.168*side,y+.01,q],[cx+.353*lean,cy+.353,cz]],.011,0xa3a08f,6)
 }
}

function transom(b){
 // Wet exhaust, stainless flange and rubber flap, plus the smaller discharge.
 for(const [side,x,y,r] of [[-1,.74,.394,.068],[1,.343,.426,.028]]){
  const z=4.38+.17*y-.06*x
  const p=t=>[side*(x+t*.068),y-t*.172,z+t]
  b.rod(p(-.045),p(.029),r*1.32,0x686d68,16)
  b.rod(p(.028),p(.039),r*1.22,0xc0c5bd,16)
  b.rod(p(.039),p(.041),r*.94,rubber,16)
  if(side<0){
   b.rod([-.789,y+.061,z+.027],[-.695,y+.061,z+.027],.012,alloy,7)
   for(const dx of [-.074,.074])b.rod([dx-x,y,z+.035],[dx-x,y,z+.045],.008,0x42504d,6)
  }
 }
 // Two nested, straight ladder sections stowed clear of the water.
 const step=(x,h,d)=>[x,h,4.408-.066*x+.17*h+d]
 for(const x of [.633,1.052]){
  for(const h of [.284,.924]){
   b.rod(step(x,h,-.06),step(x,h,-.012),.047,0x78817d,10)
   b.rod(step(x,h,-.013),step(x,h,.047),.019,alloy)
  }
  b.rod(step(x,.189,.045),step(x,1.01,.045),.02,0xb7bfbb,8)
  b.rod(step(x,.202,.09),step(x,.972,.09),.018,0x86948f,8)
  b.rod(step(x,.21,.026),step(x,.21,.113),.032,0x687776,9)
  b.rod(step(x,.949,.029),step(x,.949,.111),.026,rubber,7)
 }
 for(const h of [.326,.606,.886]){
  b.rod(step(.633,h,.045),step(1.052,h,.045),.02,alloy,8)
  b.rod(step(.633,h,.09),step(1.052,h,.09),.02,0xc1c8c4,8)
  b.rod(step(.716,h,.09),step(.969,h,.09),.023,0x454f50,8)
 }
}

// An illustrative Masfjorden fishing mark. Project each stroke onto the
// actual two triangles per shell panel to follow the flare at the bow.
function mark(b,side,rings,number){
 const facets=[]
 for(let i=2;i<=7;i++){
  const a=rings[i-1][17],h=rings[i][17],c=rings[i][18],f=rings[i-1][18]
  facets.push([a,h,c],[a,c,f])
 }
 const paint=(u,v)=>{
  const y=.64+v,z=-2.85-side*u
  for(const [a,h,c] of facets){
   const ay=y-a[1],az=z-a[2],hy=h[1]-a[1],hz=h[2]-a[2],cy=c[1]-a[1],cz=c[2]-a[2]
   const det=hy*cz-hz*cy,s=(ay*cz-az*cy)/det,t=(hy*az-hz*ay)/det
   if(s>=-1e-8&&t>=-1e-8&&s+t<=1.00000001)
    return [a[0]+(h[0]-a[0])*s+(c[0]-a[0])*t+.005*side,y,z]
  }
 }
 const left=[0,0,0,1],right=[1,0,1,1],mid=[0,.5,1,.5],top=[0,1,1,1]
 const letters={
  H:[left,right,mid], '-':[[.15,.5,.85,.5]],
  7:[top,[1,1,.28,0]], 4:[right,[0,.34,1.1,.34],[0,.34,.79,1]],
  M:[left,right,[0,1,.5,.432],[.5,.432,1,1]], F:[left,top,[0,.5,.83,.5]]
 }
 for(const [i,ch] of [...number].entries()){
  for(const [u,v,p,q] of letters[ch]){
   const dx=(p-u)*.115,dy=(q-v)*.204,len=Math.hypot(dx,dy)
   const count=Math.ceil(len/.03),x=(i-3)*.178+(u-.5)*.115
   const point=(j,s)=>{
    const t=1.12*j/count-.06
    return paint(x+dx*t-s*dy*.016/len,v*.204+dy*t+s*dx*.016/len)
   }
   for(let j=0;j<count;j++)
    b.quad(point(j,-1),point(j+1,-1),point(j+1,1),point(j,1),0x252c2f)
  }
 }
}

// Swept, cambered three-blade bronze wheel in a protected aperture.
function propeller(b){
 const axis=-.86,hub=3.67
 const bronze=0xb68e57
 b.rod([0,axis,3.32],[0,axis,3.65],.045,0x82918b,12)
 b.rod([0,axis,3.35],[0,axis,3.48],.084,0x565f56,12,.062)
 b.rod([0,axis,3.56],[0,axis,3.76],.082,bronze,14,.074)
 b.rod([0,axis,3.76],[0,axis,3.829],.074,0x987340,14,.034)
 b.rod([0,axis,3.829],[0,axis,3.86],.034,0x6d6e5d,6)
 const blade=[
  [.064,-.013,.032,.047], [.114,-.017,.062,.07], [.169,-.019,.092,.077],
  [.237,-.015,.112,.072], [.3,-.004,.12,.059], [.356,.016,.106,.043],
  [.397,.038,.079,.026], [.423,.051,.041,.012], [.433,.058,.003,.001]
 ]
 for(let i=0;i<3;i++){
  const t=i*Math.PI*2/3+.244,s=Math.sin(t),c=Math.cos(t)
  const point=(j,u,v)=>{
   const [r,sweep,width,pitch]=blade[j]
   const off=sweep+width*u
   const camber=(.012+v*.009)*(1-u*u)*Math.min(1,width*16)
   return [r*c-s*off,axis+r*s+c*off,hub+pitch*u+camber-r*.032]
  }
  for(const f of [-1,1]){
   const pos=[],ix=[]
   for(let j=0;j<blade.length;j++)for(let k=0;k<=6;k++){
    const n=pos.length/3
    pos.push(...point(j,k/3-1,f))
    if(j&&k){
     if(f===1)ix.push(n-8,n-1,n,n,n-7,n-8)
     else ix.push(n-8,n,n-1,n,n-8,n-7)
    }
   }
   b.mesh(pos,ix,bronze)
  }
  for(let k=0;k<6;k++){
   const u=k/3-1,v=(k+1)/3-1,j=blade.length-1
   if(k>0)b.tri(point(j,u,-1),point(j,v,1),point(j,u,1),0xbfa272)
   if(k<5)b.tri(point(j,u,-1),point(j,v,-1),point(j,v,1),0xbfa272)
  }
 }
}

function runningGear(b){
 // Centre keel tapers into a full skeg and an extended heel under the rudder.
 const profile=[ // z, top, base, half-width
  [-3.75,-.49,-.582,.014],[-3.52,-.60,-.83,.037],
  [-3.12,-.667,-1.015,.056],[-2.23,-.78,-1.17,.074],
  [-.7,-.79,-1.265,.083],[1,-.58,-1.32,.106],
  [2.5,-.36,-1.361,.112],[3.201,-.313,-1.368,.081],
  [3.39,-.728,-1.368,.059]
 ]
 const point=(i,side,j)=>{
  const [z,t,h,w]=profile[i]
  return [side*w*[1.27,1,.88][j],[t,t+.53*(h-t),h][j],z]
 }
 for(let i=1;i<profile.length;i++){
  for(const side of [-1,1])for(let j=0;j<2;j++){
   const a=point(i-1,side,j),c=point(i,side,j),d=point(i,side,j+1),f=point(i-1,side,j+1)
   if(side>0)b.quad(a,c,d,f,j?0x603930:0x703d31)
   else b.quad(f,d,c,a,j?0x603930:0x703d31)
  }
  b.quad(point(i-1,-1,2),point(i-1,1,2),point(i,1,2),point(i,-1,2),0x4d4740)
  b.quad(point(i-1,1,0),point(i-1,-1,0),point(i,-1,0),point(i,1,0),0x713c34)
 }
 for(const i of [0,profile.length-1])for(let k=0;k<2;k++)
  b.quad(point(i,1,k),point(i,1,k+1),point(i,-1,k+1),point(i,-1,k),0x643731)
 b.box([0,-1.347,3.719],[.102,.066,.904],0x51463c)
 b.rod([0,-1.36,4.082],[0,-1.252,4.082],.07,0x544e48,10)
 b.rod([0,-1.32,4.082],[0,-.115,4.082],.046,0x525f55,10)
 b.rod([0,-.345,4.082],[0,-.13,4.082],.074,0x6e453d,10,.117)
 // Balanced rudder. Rounded nose, fine trailing edge and clipped corners.
 const rudder=[[3.941,.012,-.351,-1.179],[3.98,.034,-.31,-1.24],
   [4.067,.044,-.31,-1.253],[4.288,.026,-.31,-1.249],
   [4.455,.012,-.312,-1.219],[4.506,.009,-.362,-1.16]]
 for(let i=1;i<rudder.length;i++){
  const section=(j,side,t)=>[side*rudder[j][1],rudder[j][2+t],rudder[j][0]]
  for(const side of [-1,1])
   b.quad(section(i-1,side,0),section(i,side,0),section(i,side,1),section(i-1,side,1),0x6d3e35)
  for(const t of [0,1]){
   b.quad(section(i-1,1,t),section(i,1,t),section(i,-1,t),section(i-1,-1,t),0x633931)
   if(i===1||i===rudder.length-1){
    const j=i===1?0:i
    if(t===0)b.quad(section(j,1,0),section(j,1,1),section(j,-1,1),section(j,-1,0),0x784437)
   }
  }
 }
 for(const side of [-1,1]){
  b.ball([.034*side,-.908,4.21],[.022,.045,.102],0x92978e,10,5)
  b.ball([.103*side,-.82,2.857],[.024,.06,.13],0x8d9386,10,5)
  for(const z of [4.16,4.26])
   b.rod([.053*side,-.91,z],[.059*side,-.91,z],.009,0x4d564b,6)
 }
}

export function sjarkhull(b,wheel){
 for(const side of [-1,1]){
  const rings=shell(b,side,wheel?0x23575a:0x7e3239)
  fittings(b,side,rings,!!wheel)
  mark(b,side,rings,wheel?'H-47-MF':'H-74-MF')
 }
 runningGear(b)
 propeller(wheel??b)
 transom(b)
}
