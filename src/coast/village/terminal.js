// The two outlines of building 176651008 share a small raised landing.
// The programme, colours and joinery are interpreted, not surveyed.
const landing=2.34
const oxide=0x95483b, trim=0xe9e4d6, zinc=0x545e62, iron=0x354044, slate=0x40474b

function footprint(p){
  const [[u,f],,[a,b],[c,d]]=p
  const x=(u+a)/2,z=(f+b)/2,yaw=Math.atan2(d-f,u-c)
  return {x,z,yaw}
}

function block(v,frame,u,f,w,d,top){
  const {x,z,yaw}=frame.local(u,0,f)
  v.ctx.blocks.push({x,z,w,d,yaw,bottom:landing-.12,top:landing+top})
}

// The apron meets the sloping east footway of the ferry road. Both the
// concrete panels and the walking surface use the same fall toward the drain.
function forecourt(v){
  const [[x,z],[tx,tz]]=v.source[114].points
  const yaw=Math.atan2(x-tx,z-tz)
  const g=v.g.local(x,0,z,yaw)
  const west=5.09, joint=7.75, east=15.35, start=-23.75,end=-12.85
  const slope=(u,f)=>{
    const sidewalk=1.55+.052-f*.80/28.32
    return landing+(sidewalk-landing)*Math.max(0,(joint-u)/(joint-west))
  }
  const at=(u,f)=>[u,slope(u,f),f]
  for(const [l,r,n] of [[west,joint,2],[joint,east,6]]){
    const center=g.local((l+r)/2,0,(start+end)/2)
    const deck={x:center.x,z:center.z,y:landing,yaw,w:r-l,d:end-start}
    if(l===west)deck.height=(xx,zz)=>slope((xx-x)*g.c-(zz-z)*g.s,(xx-x)*g.s+(zz-z)*g.c)
    v.ctx.decks.push(deck)
    const du=(r-l)/n,df=(end-start)/9
    for(let i=0;i<n;i++)for(let j=0;j<9;j++){
      const u=l+du*i,f=start+j*df
      const pigment=[0xa5a49e,0xaaa9a2,0xaba9a1,0xa7a6a0][(i*i+j*7+i*j)%4]
      g.quad(at(u,f),at(u,f+df),at(u+du,f+df),at(u+du,f),pigment)
    }
    for(const f of [start,end]){
      g.quad(at(l,f),at(r,f),[r,.65,f],[l,.65,f],0x706e66)
    }
  }
  for(const u of [west,east])g.quad(at(u,start),at(u,end),[u,.65,end],[u,.65,start],0x777670)
  const close=g.near(90)
  // Grated storm drain, cast edging, and a short kerb along the seawall.
  close.box(8.45,landing+.004,-19.8,.21,.009,1.35,iron)
  for(let j=0;j<22;j++)close.box(8.45,landing+.011,-20.43+j*.06,.2,.012,.025,0x747978)
  for(let j=0;j<5;j++)g.box(8.55+j*1.27,landing+.052,end-.09,1.26,.104,.175,0xb5b2a6)
}

function windowPanel(g,x,w,y=1.49,h=1.15){
  g.box(x,y,.036,w+.16,h+.16,.072,trim)
  g.box(x,y,.076,w+.044,h+.044,.036,0x3a4546)
  g.box(x,y,.097,w,h,.012,0x4f656e)
  const n=g.near(210)
  const left=x-w/2,right=x+w/2,b=y-h/2,t=y+h/2
  n.quad([left,y-.09,.105],[right,y+.02,.105],[right,t,.105],[left,t,.105],0x78909a)
  n.quad([left,b,.107],[right,b,.107],[right,y-.16,.107],[x,y-.13,.107],0x39494e)
  n.box(x,b-.052,.084,w+.20,.051,.162,0xb5bbaf)
  n.box(x,t-.23,.113,w,.047,.045,trim)
  if(w>1.1)n.box(x,y,.114,.046,h,.045,trim)
}

function timetable(g){
  g.box(0,0,0,1.17,.88,.09,iron)
  g.box(0,0,.055,1.12,.83,.024,0xd6d6c8)
  const n=g.near(90)
  n.box(0,.306,.07,1.11,.18,.012,0x34566b)
  // A ferry pictogram, route line and paper inserts. No invented sailings.
  n.quad([-.5,.303,.079],[-.336,.303,.079],[-.367,.265,.079],[-.48,.265,.079],trim)
  n.box(-.419,.329,.08,.092,.033,.009,trim)
  n.box(-.419,.354,.08,.025,.023,.009,trim)
  n.box(.087,.311,.08,.642,.014,.008,0xdad8c8)
  for(const u of [-.233,.408])n.rod([u,.311,.08],[u,.311,.091],.029,0xe3ae50,8)
  for(const u of [-.35,0,.35]){
    n.box(u,-.092,.072,.312,.54,.009,0xf1efe4)
    n.box(u,.132,.082,.253,.042,.008,0x637482)
    for(let i=0;i<9;i++)n.box(u,-.314+i*.047,.081,.24,.012,.007,0x9c9f9b)
  }
}

function office(v){
  const {x,z,yaw}=footprint(v.source[50].points)
  const g=v.g.local(x,landing,z,yaw),n=g.near(210)
  const a=4.26,b=1.11
  block(v,g,0,0,2*a,2*b,3.25)
  g.shadow(.14,.013,-.12,9.5,3.2,.38)
  g.box(0,.055,0,8.56,.25,2.27,0x757570)
  g.box(0,1.405,0,8.52,2.49,2.22,oxide)
  g.box(0,.217,0,8.55,.11,2.25,0x75382f)
  for(const s of [-1,1]){
    const side=g.local(0,0,s*b,s===1?0:Math.PI)
    const end=g.local(a*s,0,0,s*Math.PI/2)
    for(const [wall,r] of [[side,a],[end,b]]){
      const close=wall.near(90)
      for(let i=0;i<15;i++){
        const h=.31+i*.155
        close.quad([-r,h,.004],[r,h,.004],[r,h+.014,.004],[-r,h+.014,.004],0x69342c)
      }
      wall.box(0,2.535,.02,r*2,.21,.04,0x73372e)
    }
    for(const t of [-1,1])g.box(s*(a-.044),1.405,t*(b-.044),.15,2.52,.15,trim)
    end.tri([-b,2.64,.001],[b,2.64,.001],[0,3.25,.001],oxide)
    windowPanel(end,0,1.32)
    windowPanel(side,s*-.86,1.66)
    if(s<0)windowPanel(side,-2.74,1.22)
    else{
      side.box(-2.99,1.114,.044,1.17,2.228,.096,trim)
      side.box(-2.99,1.072,.10,1.005,2.144,.044,0x354847)
      windowPanel(side.local(-2.99,0,.12),0,.717,1.47,.90)
      side.box(-2.99,.125,.128,.93,.175,.015,0x899194)
      n.rod([-2.56,.92,b+.175],[-2.56,1.27,b+.175],.019,0xbfc1b5)
      for(const y of [.924,1.266])n.rod([-2.56,y,b+.12],[-2.56,y,b+.185],.015,0xbfc1b5)
      timetable(side.local(.86,1.43,.067))
    }
    // Folded metal sheets with narrow raised seams.
    const pitch=s*Math.atan(.55),run=1.405,roofY=3.255-run*.55/2
    g.box(0,roofY,s*run/2,9,.14,run/Math.cos(pitch)+.03,slate,0,pitch)
    for(const t of [-1,1])g.box(t*4.503,roofY-.017,s*run/2,.06,.19,1.63,trim,0,pitch)
    for(let i=0;i<20;i++)n.box(-4.275+i*.45,roofY+.074,s*(run/2+.041),.022,.03,1.60,zinc,0,pitch)
    n.rod([-4.5,2.45,s*1.44],[4.5,2.45,s*1.44],.071,zinc,8)
    n.rod([-3.97,2.45,s*1.44],[-3.97,2.18,s*1.19],.049,zinc)
    n.rod([-3.97,2.18,s*1.19],[-3.97,.10,s*1.19],.049,zinc)
  }
  g.box(0,3.337,0,9.05,.092,.172,zinc)
}

function waitingBay(v){
  const [a,b,c]=v.source[109].points
  const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2
  const g=v.g.local(x,landing,z,Math.atan2(b[1]-c[1],c[0]-b[0])),n=g.near(210)
  // Sheltered from the fjord side, open to the ramp and north approach.
  block(v,g,0,-1.49,2.79,.13,2.39)
  block(v,g,1.31,0,.12,3.07,2.39)
  block(v,g,-1.31,1.44,.13,.13,2.27)
  block(v,g,0,-1.09,2.36,.62,.89)
  g.shadow(.23,.017,-.31,3.97,4.15,.33)
  g.box(0,1.26,-1.49,2.76,2.40,.128,0x754338)
  g.box(1.31,.446,0,.12,.86,3,oxide)
  g.box(1.31,2.19,0,.124,.146,3.03,trim)
  for(const side of [-1,1])for(const end of [-1,1]){
    const u=side*1.31,f=end*1.44
    g.box(u,1.175,f,.13,2.35,.13,trim)
    n.box(u,.091,f,.154,.18,.154,zinc)
  }
  g.box(1.31,1.5,0,.097,1.26,.072,trim)
  g.box(1.31,.879,0,.154,.081,2.84,trim)
  g.box(0,2.199,1.44,2.67,.175,.126,trim)
  g.box(0,2.356,-.14,3.10,.146,3.86,slate,0,.061)
  for(const s of [-1,1])g.box(s*1.54,2.334,-.14,.055,.182,3.87,zinc,0,.061)
  g.box(0,2.216,1.782,3.11,.168,.063,zinc)
  for(let i=0;i<8;i++)n.box(-1.33+.38*i,2.44,-.14,.023,.028,3.83,zinc,0,.061)
  // Sealed light, bench cleats, oiled timber slats and galvanised feet.
  n.box(0,2.221,.22,1.22,.058,.15,iron)
  n.box(0,2.186,.22,1.13,.031,.118,0xe1dfc8)
  g.shadow(0,.022,-1.06,2.65,.96,.53)
  for(const u of [-.89,.89]){
    n.box(u,.23,-1.08,.066,.46,.089,iron)
    n.box(u,.037,-1.08,.12,.074,.43,iron)
    n.box(u,.411,-1.08,.072,.065,.512,iron)
    n.box(u,.647,-1.307,.061,.51,.045,iron,0,-.13)
  }
  for(let i=0;i<5;i++){
    const wood=[0xac8059,0x9f7752,0xae835f][i%3]
    g.box(0,.461,-1.272+.103*i,2.35,.046,.091,wood)
    if(i<3)g.box(0,.62+i*.115,-1.25-i*.015,2.35,.101,.039,wood,0,-.13)
  }
}

export function terminal(v){
  forecourt(v)
  office(v)
  waitingBay(v)
}
