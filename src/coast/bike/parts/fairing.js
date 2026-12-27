// Runs across the two digits of the race plate. Each run gives the left
// and right edges at the bottom of a strip, then at its top. Fill the
// intervening carbon too, so the numerals can't flicker or peel off.
function racePlate(at,side,coat,{white,carbon}){
 for(const nine of [false,true]){
  const offset=nine ? .565 : -.565
  const pt=(x,v)=>at(side*(x-.5+offset),v)
  function band(a,b,...runs){
   let l=nine?-.065:-.245,r=l
   const span=(x,y,color)=>{
    coat.quad(pt(l,a),pt(x,a),pt(y,b),pt(r,b),color)
    l=x;r=y
   }
   for(const [x,y,u=x,v=y] of runs){
    span(x,u,carbon)
    span(y,v,white)
   }
   const end=nine?1.245:1.065
   span(end,end,carbon)
  }
  band(-.067,0)
  band(0,.125,[.005,.81,.065,1])
  band(.125,.202,[.065,1,.102,1])
  band(.202,.39,[.713,1])
  if(nine){
   band(.39,.50,[.19,1,.005,1])
   band(.50,.595,[.005,1])
   band(.595,.798,[.005,.287],[.713,1])
   band(.798,.88,[.005,1])
   band(.88,1,[.005,1,.18,.82])
  }else{
   band(.39,.415,[.713,1,.713,.958])
   band(.415,.51,[.237,.958,.192,.823])
   band(.51,.598,[.192,.823,.151,.958])
   band(.598,.625,[.713,.958,.713,1])
   band(.625,.798,[.713,1])
   band(.798,.88,[.005,1,.046,1])
   band(.88,1,[.046,1,.106,.82])
  }
  band(1,1.067)
 }
}

// The skins and pinstripes share edges so the livery doesn't flicker at distance.
export function fairing({batch,paint}){
 const lacquer=batch('gloss'),lining=batch('matte'),metal=batch('metal')
 const {red,scarlet,white,carbon,black,rubber,iron,alloy,gold}=paint
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const bands=(rows,...colors)=>colors.forEach((c,i)=>{
  const [material,color]=Array.isArray(c)?c:[lacquer,c]
  material.surface(rows.map(row=>row.slice(i,i+2)),color)
 })
 for(const side of [-1,1]){
  const p=(f,y,x)=>[side*x,y,f]
  const inset=([x,y,f],d)=>[x-side*d,y,f]
  function screw(at){
   const head=(r,d,c,n)=>metal.rod(inset(at,.004),inset(at,-d),r,c,r,n)
   head(.008,.001,carbon,12)
   head(.006,.002,alloy,12)
   head(.0028,.0026,black,6)
  }

  // Splitter keel folds up alongside the crankcase. The rear tip tapers
  // between the downpipes, aft of the lower engine mount.
  const keel=[
   // travel, bottom, lip, half-width
   [-.339,.193,.201,.099],[-.293,.171,.218,.125],[-.191,.148,.238,.155],
   [-.034,.137,.267,.177],[.101,.138,.296,.19],[.222,.15,.311,.191],
   [.303,.18,.314,.179],[.341,.227,.326,.156],[.36,.282,.327,.123]
  ].map(([f,y,h,x])=>{
   const at=(a,t)=>p(f,y+t*(h-y),x*a)
   const t=(f+.339)/.699
   const stripe=.16+.29*t*t
   return [at(0,0),at(.57,0),at(.78,.055),at(.88,.14),at(.93,stripe),
    at(.95,stripe+.033),at(.97,stripe+.069),at(.99,stripe+.075+.15*t),
    at(1,.94),at(.985,1),at(.902,1)]
  })
  lining.surface(keel.map(row=>row.slice(0,4)),carbon)
  bands(keel.map(row=>row.slice(3,8)),carbon,[metal,gold],black,white)
  lacquer.surface(keel.map(row=>row.slice(7,10)),red)
  lining.surface(keel.map(row=>row.slice(9)),black)
  for(const i of [0,keel.length-1]){
   const edge=keel[i]
   for(let j=1;j<edge.length-1;j++)lining.tri(edge[0],edge[j],edge[j+1],carbon)
   lining.tri(edge[0],edge.at(-1),[0,edge.at(-1)[1],edge[0][2]],carbon)
  }

  // Rear cutout clears the engine covers. The leading edge curls around the
  // radiator, with a deep, backwards-facing hot-air outlet between the two.
  const flanks=[
   // y, four longitudinal stations, then the corresponding widths
   [.257,-.013,.061,.109,.311,.171,.184,.185,.147],
   [.3,.041,.09,.133,.342,.19,.204,.204,.168],
   [.354,.088,.13,.162,.364,.202,.215,.216,.181],
   [.395,.104,.15,.181,.376,.211,.222,.225,.184],
   [.454,.124,.162,.258,.389,.219,.23,.246,.187],
   [.533,.168,.197,.317,.409,.222,.238,.258,.19],
   [.608,.203,.234,.366,.447,.221,.241,.26,.191],
   [.644,.21,.26,.38,.467,.219,.243,.251,.191],
   [.681,.205,.298,.4,.485,.208,.237,.249,.191],
   [.715,.202,.352,.421,.511,.202,.228,.235,.187]
  ].map(([y,a,b,c,d,w,x,u,v])=>[p(a,y,w),p(b,y,x),p(c,y,u),p(d,y,v)])
  const arch=(a,b,t,bulge)=>inset(mix(a,b,t),-4*bulge*t*(1-t))
  const rim=flanks.map(([a,b])=>[inset(a,.033),inset(a,.006),a,arch(a,b,.5,.003),b])
  lining.surface(rim.map(row=>row.slice(0,2)),black)
  lacquer.surface(rim.map(row=>row.slice(1)),scarlet)
  const blade=flanks.map(([,,c,d],i)=>{
   const t=i/(flanks.length-1)
   const width=.017+.275*Math.sin(Math.PI*t)
   const at=u=>arch(c,d,u,.02)
   return [c,at(.065),at(.093),at(.133),at(.133+width),at(.49),
    at(.68),at(.85),d,inset(d,.017)]
  })
  bands(blade,carbon,[metal,gold],carbon,white)
  lacquer.surface(blade.map(row=>row.slice(4,9)),red)
  lining.surface(blade.map(row=>row.slice(8)),carbon)
  // Split lower oil cooler and inward returns on either side of the radiator.
  lining.surface(blade.slice(1,8).map(row=>{
   const [,y,f]=row.at(-1)
   return [row.at(-1),p(f-.042,y,.172),p(f-.089,y,.159)]
  }),black)
  const cooler=t=>[p(.345-.024*t,.311+.11*t,0),p(.345-.024*t,.311+.11*t,.159+t*.005)]
  lining.surface([cooler(0),cooler(1)],rubber)
  for(let i=1;i<=8;i++){
   const a=cooler(i/9)
   metal.surface([a.map(([x,y,f])=>[x,y,f+.004]),a.map(([x,y,f])=>[x,y+.003,f+.006])],iron)
  }
  lining.rod([side*.077,.311,.352],[side*.077,.421,.328],.004,black,.004,6)
  const outlet=flanks.map(([,b,c])=>[b,c])
  lacquer.surface(outlet.slice(0,4),red)
  lacquer.surface(outlet.slice(8),red)
  const mouth=outlet.slice(3,9)
  const throat=mouth.map(([b,c])=>[inset(mix(b,c,.1),.024),inset(mix(b,c,.88),.041)])
  for(const i of [0,1])lining.surface(mouth.map((row,k)=>[row[i],throat[k][i]]),i?carbon:black)
  for(const i of [0,mouth.length-1])lining.surface([mouth[i],throat[i]],black)
  lining.surface(throat,rubber)
  // The vanes sit proud of the recessed throat and cast real shadows.
  for(let i=1;i<4;i++){
   const [a,b]=mouth[i], [c,d]=mouth[i+1]
   const louvre=[]
   for(const t of [0,.23,.54,.82,1]){
    const pt=mix(mix(a,b,t),mix(c,d,t),.04+.67*t)
    const edge=inset(pt,.003-.018*Math.sin(Math.PI*t))
    const tip=[edge[0],edge[1]+.005,edge[2]]
    louvre.push([inset(pt,.028),edge,tip,inset([tip[0],tip[1]+.006,tip[2]],.026)])
   }
   bands(louvre,[lining,black],i===3?scarlet:[metal,iron],carbon)
  }
  screw(blade[2][6])
  screw(rim[4][3])

  // Swept shoulder, from the tank's knee pocket into the nose moulding.
  // The outer facet is planar to take the number. A shoulder crease
  // sweeps under it, curving up into the nose along the pearl flash.
  const plate=(u,v)=>{
   const f=.345+.034*(v-.5)+u*.082,y=.695+.102*v+.118*(f-.345)
   return p(f,y,.269-.14*(y-.68))
  }
  const cheek=[
   // forward, lower/upper y and widths, radius at the ends of the mould
   [.046,.76,.766,.183,.179,.184],
   [.107,.724,.787,.208,.199,.214],
   [.165,.686,.798,.223,.202,.238],
   [.218,.653,.806,.227,.201],
   [.279,.661,.81,.249,.204],
   [.364,.674,.818,.258,.218],
   [.42,.683,.82,.254,.222],
   [.439,.686,.825,.25,.223],
   [.508,.704,.8392,.228,.2221,.253],
   [.585,.765,.855,.199,.221,.237],
   [.651,.846,.869,.187,.216,.22],
   [.66,.864,.87,.194,.216,.214]
  ].map(([f,y,h,x,u,w])=>{
   const at=t=>p(f,y+t*(h-y),x*(1-t)+u*t+(w-(x+u)*.5)*4*t*(1-t))
   const lower=p(f,y,x),upper=p(f,h,u),across=2.62*(f-.218)/.221-1.31
   const a=w?at(.4):plate(across,-.067)
   const b=w?at(.81):plate(across,1.067)
   const lip=t=>arch(lower,a,t,w ? .004 : .002)
   return [inset(lower,.05),inset(lower,.006),lower,lip(.17),lip(.68),lip(.8),a,b,
    mix(b,upper,.26),upper,inset(upper,.067)]
  })
  bands(cheek,[lining,rubber],[lining,carbon],scarlet,white,carbon,[metal,gold])
  for(const end of [cheek.slice(0,4),cheek.slice(7)])
   lacquer.surface(end.map(row=>row.slice(6,8)),red)
  racePlate(plate,side,lacquer,paint)
  bands(cheek.map(row=>row.slice(7)),scarlet,red,[lining,carbon])
  // Folded inner returns under the clip-ons, visible in the saddle.
  lining.surface(cheek.slice(3,8).map(row=>{
   const [x,y,f]=row.at(-1)
   return [row.at(-1),[x-side*.012,y-.007,f],p(f,.748,.091)]
  }),black)
  for(let k=0;k<4;k++){
   const f=.301+k*.022,y=.814+.002*k,x=.156+k*.003
   lining.rod(p(f,y,x),p(f+.012,y+.002,x+.034),.003,rubber,.002,6)
  }
  screw(cheek[2][6])
  screw(cheek[9][6])
 }
}
