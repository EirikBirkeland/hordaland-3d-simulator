// Fjon-M. All fittings are in local metres. The upper wheelhouse cant
// keeps the coaming clear of the car lane while widening the view aft.
const white=0xe3e5df, blue=0x1e5281, seal=0x1b2b31, metal=0x99a5a9
const shade=0x728389, pale=0xbac6c8, dark=0x37464b, rescue=0xd35629
const signs=[-1,1]

// Glazing in the local XY plane, facing +Z. Rounded rubber seals, anodised
// surrounds and the reflected dark shore are separate flush layers.
function window(b,w,h){
  function panel(z,d,c){
    const x=w/2-d, y=h/2-d, r=.09-d
    const corners=[[-x+r,-y],[x-r,-y],[x,-y+r],[x,y-r],[x-r,y],[-x+r,y],[-x,y-r],[-x,-y+r]]
      .map(([u,v])=>[u,v,z])
    for(let j=1;j<7;j++) b.tri(corners[0],corners[j],corners[j+1],c)
  }
  panel(.012,0,metal)
  panel(.02,.016,seal)
  panel(.023,.047,0x405962)
  const x=w/2-.047, y=h/2-.047
  b.quad([-x,.01,.025],[x,-.057,.025],[x,y-.043,.025],[-x,y-.043,.025],0x2e444d)
  b.quad([-x+.043,-y,.025],[x-.043,-y,.025],[x-.043,-y+.036,.025],[-x+.043,-y+.036,.025],0x6a8088)
}

// Physical stencil on both sides of the saloon, readable in a side view.
// The glyphs are centreline segments in a four-by-six cell.
function board(b){
  const A='060110304146 0434', B='06003041422303 033344453606', E='40000646 0333',
        G='41301001051636454323', K='0006 4004 1346', L='000646', R='06003041423303 2346',
        F='400006 0333'
  const letters=[K,A,B,E,L,F,E,R,G,E]
  b.box([0,0,.012],[4.64,.57,.03],0x295988)
  b.box([0,0,.034],[4.55,.49,.023],white)
  letters.forEach((glyph,i)=>{
    for(const path of glyph.split(' ')){
      for(let j=0;j<path.length-2;j+=2){
        const x=(i-4.5)*.438+(+path[j]-2)*.066,y=(3-path[j+1])*.063
        const dx=(path[j+2]-path[j])*.066,dy=(path[j+1]-path[j+3])*.063
        const len=Math.hypot(dx,dy), a=dx*.027/len, c=dy*.027/len
        b.quad([x-a-c,y-c+a,.05],[x-a+c,y-c-a,.05],[x+dx+a+c,y+dy+c-a,.05],[x+dx+a-c,y+dy+c+a,.05],seal)
      }
    }
  })
}

function saloon(b){
  const x=4.425,z=.945
  b.box([x,2.74,z],[2.11,2.38,8.70],white)
  b.box([x,1.656,z],[2.15,.205,8.72],blue)
  b.box([x,1.581,z],[2.17,.063,8.74],dark)
  b.box([x,3.842,z],[2.135,.14,8.72],pale)
  b.box([x,3.972,z],[2.21,.157,8.82],blue)
  b.box([x,4.058,z],[2.18,.036,8.78],0x677d81)
  for(const s of signs){
    b.at([x+s*1.055,0,z],[0,s*Math.PI/2,0],()=>{
      b.at([0,2.146,0],[0,0,0],()=>board(b))
      for(let j=0;j<7;j++){
        const u=(j-3)*1.19
        b.at([u,3.065,0],[0,0,0],()=>window(b,1.067,1.045))
        b.box([u,3.625,.027],[1.107,.034,.082],pale)
      }
      // Downpipes at both corners and a toe rail below the sign.
      for(const u of [-4.252,4.252]) b.rod([u,1.714,.037],[u,3.903,.037],.035,metal)
      b.box([0,1.802,.017],[8.44,.027,.061],pale)
    })
    b.at([x,0,z+s*4.35],[0,s===1?0:Math.PI,0],()=>{
      // Steel weather door with dogged hinges and glazed panel.
      b.box([-s*.447,2.644,.02],[.962,2.036,.072],metal)
      b.box([-s*.447,2.644,.062],[.861,1.944,.043],0xd4dad6)
      b.at([-s*.447,3.035,.08],[0,0,0],()=>window(b,.665,.824))
      for(const y of [1.901,2.597,3.360]) b.box([-s*.877,y,.092],[.082,.137,.088],shade)
      b.line([[-s*.094,2.499,.073],[-s*.094,2.499,.164],[-s*.298,2.499,.164],[-s*.298,2.499,.084]],.02,dark)
      b.box([-s*.447,1.64,.163],[1,.046,.27],shade)
      b.box([-s*.447,1.668,.264],[1,.016,.052],0xcbad52)
      b.box([-s*.447,3.778,.056],[.504,.103,.117],dark)
      b.box([-s*.447,3.776,.12],[.426,.064,.035],0xf8efd0)
      // Vent slats and green safety placard.
      b.box([s*.451,3.331,.017],[.659,.47,.03],dark)
      for(let j=0;j<6;j++) b.box([s*.451,3.162+j*.064,.04],[.638,.04,.057],pale,[-.37,0,0])
      b.box([s*.466,2.887,.015],[.377,.208,.021],0x34705d)
      b.box([s*.447,2.886,.03],[.17,.031,.009],white)
      b.tri([s*.526,2.824,.036],[s*.593,2.886,.036],[s*.526,2.948,.036],white)
    })
  }
  // Two flights face the quay. The first is outside the saloon, the
  // second climbs from its roof to the cantilevered bridge landing.
  function stairs(y0,z0,y1,z1,steps){
    const rise=y1-y0,run=z1-z0
    for(let i=1;i<=steps;i++){
      const y=y0+rise*i/steps,z=z0+run*i/steps
      b.box([4.867,y-.031,z],[.98,.062,.215],shade)
      b.box([4.867,y-.004,z-.081],[.958,.013,.045],i===1||i===steps?0xdabc5a:pale)
    }
    for(const u of [4.382,5.352]){
      b.box([u,(y0+y1)/2-.05,(z0+z1)/2],[.073,.15,Math.hypot(run,rise)],white,[-Math.atan2(rise,run),0,0])
      for(const t of [0,.5,1]){
        const y=y0+rise*t,w=z0+run*t
        b.rod([u,y-.06,w],[u,y+.976,w],.026,white,6)
      }
      for(const h of [.492,.976])b.rod([u,y0+h,z0],[u,y1+h,z1],.026,white,6)
    }
  }
  stairs(1.55,-5.46,4.076,-3.42,12)
  stairs(4.076,-2.69,5.896,-1.28,9)
  for(const h of [.492,.976]){
    for(const u of [4.382,5.352])b.rod([u,4.076+h,-3.42],[u,4.076+h,-2.69],.026,white,6)
    b.line([[4.382,4.076+h,-3.42],[3.4,4.076+h,-3.42],[3.4,4.076+h,2.86]],.025,white,6)
  }
  for(const w of [-3.42,-2.29,-1.08,.25,1.58,2.86])b.rod([3.4,4.072,w],[3.4,5.06,w],.026,white,6)
  // Red fire locker on the inboard rail and a yellow threshold.
  b.box([3.48,4.59,-2.94],[.16,.58,.49],0xb5352d)
  b.box([3.38,4.59,-2.94],[.044,.52,.43],0xd04335)
  b.box([3.349,4.62,-3.08],[.034,.13,.034],pale)
  b.box([3.93,1.56,-3.68],[.83,.017,.21],0xe1b240)
  for(const z of [3.69,4.631]){
    // Packed liferafts, strapped to release saddles.
    for(const s of signs){
      const a=x+s*.486
      b.box([a,4.16,z],[.109,.193,.64],metal)
      b.rod([a-.027,4.56,z],[a+.027,4.56,z],.368,dark,16)
      b.rod([x+s*.684,4.56,z],[x+s*.753,4.56,z],.289,white,16,.236)
      b.rod([x+s*.753,4.56,z],[x+s*.792,4.56,z],.136,pale,12,.118)
      b.box([x,4.55,z+s*.362],[1.348,.026,.025],pale)
    }
    b.rod([x-.68,4.56,z],[x+.68,4.56,z],.353,white,16)
    b.rod([x-.683,4.56,z],[x+.683,4.56,z],.311,white,16)
    b.box([x,4.797,z-.267],[.454,.155,.016],0xd86835,[.728,0,0])
  }
}

function wheelhouse(b){
  // A common octagonal section forms the foot, raked windows and cap.
  const section=(y,w,d,k)=>[
    [-w+k,y,-d],[w-k,y,-d],[w,y,-d+k],[w,y,d-k],
    [w-k,y,d],[-w+k,y,d],[-w,y,d-k],[-w,y,-d+k]
  ]
  function band(lower,upper,col){
    for(let j=0;j<8;j++){
      const n=(j+1)%8
      b.quad(lower[j],upper[j],upper[n],lower[n],col)
    }
  }
  const base=y=>section(y,1.153,1.775,.349)
  const glass0=base(4.91),glass1=section(6.2,1.345,1.967,.46)
  const visor=y=>section(y,1.67,2.23,.51)
  band(base(4.063),base(4.199),blue)
  band(base(4.199),base(4.844),white)
  band(base(4.844),glass0,pale)
  band(glass0,glass1,white)
  band(glass1,visor(6.222),shade)
  band(visor(6.222),visor(6.398),0x204375)
  band(visor(6.398),visor(6.439),blue)
  const cap=visor(6.439)
  for(let j=1;j<7;j++) b.tri(cap[0],cap[j+1],cap[j],0xc1cdce)
  for(let j=0;j<8;j++){
    const n=(j+1)%8, panes=j%2?1:j%4===0?2:3
    // Bilinear pane positions remain on the slant of each facet.
    const pt=(s,t,r=0)=>{
      const u=glass0[j],v=glass0[n],p=glass1[j],q=glass1[n]
      const k=r/Math.hypot(v[0]-u[0],v[2]-u[2])
      return u.map((a,i)=>((1-s)*a+s*v[i])*(1-t)+((1-s)*p[i]+s*q[i])*t
        + (i===1?0:i===0?k*(v[2]-u[2]):k*(u[0]-v[0])))
    }
    for(let l=0;l<panes;l++){
      const strip=(x,y,z,d,r,c)=>b.quad(pt((l+x)/panes,z,r),pt((l+x)/panes,d,r),pt((l+y)/panes,d,r),pt((l+y)/panes,z,r),c)
      strip(.026,.974,.026,.978,.016,metal)
      strip(.051,.949,.038,.964,.024,seal)
      strip(.081,.919,.058,.942,.031,j%2?0x263b48:0x344b56)
      // The shaded lower part reflects the opposite shore.
      b.quad(pt((l+.081)/panes,.056,.034),pt((l+.081)/panes,.29,.034),
        pt((l+.919)/panes,.32,.034),pt((l+.919)/panes,.056,.034),0x223642)
      strip(.081,.919,.884,.942,.034,0x708288)
      if(j%4===0){
        const pos=(x,y)=>pt((l+x)/panes,y,.075)
        b.line([pos(.46,.985),pos(.344,.491),pos(.417,.456)],.012,seal)
        b.line([pos(.47,.818),pos(.35,.134)],.019,seal)
        b.box(pos(.466,.985),[.126,.059,.065],metal)
      }
    }
  }
  // Access from the upper platform. The ladder sits beside the door.
  b.box([-.546,4.518,1.777],[.724,.799,.062],pale)
  b.box([-.546,4.518,1.811],[.648,.743,.022],white)
  for(const x of [-.859,-.233])b.box([x,4.929,1.864],[.047,1.657,.048],metal,[-.141,0,0])
  b.rod([-.485,5.063,1.917],[-.3,5.063,1.917],.02,metal)
  for(const x of [.127,.602]){
    b.rod([x,4.073,2.355],[x,7.27,2.355],.026,pale)
    for(const [y,z] of [[4.413,1.76],[6.324,2.19]])b.rod([x,y,z],[x,y,2.355],.024,shade,6)
  }
  for(let i=0;i<8;i++) {
    const y=4.348+i*.285
    b.rod([.127,y,2.355],[.602,y,2.355],.02,metal,6)
  }
  for(const s of signs){
    // Folded triangular webs below overhang and deck floodlights.
    for(const z of [-1.257,.15,1.257]){
      b.tri([s*1.059,-.435+4.063,z],[s*1.059,4.092,z],[s*1.156,4.092,z],shade)
    }
    const lampY=s>0?6.31:4.54, lampZ=s>0?2.236:-1.788
    b.box([0,lampY,lampZ],[.388,.186,.084],metal)
    b.box([0,lampY-.033,lampZ+s*.087],[.341,.176,.107],dark,[.391*s,0,0])
    b.box([0,lampY-.058,lampZ+s*.144],[.288,.125,.012],0xf0e7cd,[.391*s,0,0])
    // Stanchioned guard rail, with separate bridge wing lamp housings.
    const pts=[[1.366*s,1.518],[1.366*s,.269],[1.366*s,-1.531],[.908*s,-1.968],[.012*s,-1.968]]
    for(const [x,z] of pts) b.rod([x,6.422,z],[x,7.251,z],.023,pale,6)
    for(const y of [6.812,7.251]) b.line(pts.map(([x,z])=>[x,y,z]),.023,pale,6)
    b.box([s*1.198,6.565,-.671],[.33,.257,.415],blue)
    b.rod([s*1.257,6.681,-.67],[s*1.257,6.871,-.67],.094,s>0?0x277853:0xa43826,10)
    b.rod([s*1.257,6.871,-.67],[s*1.257,6.894,-.67],.105,seal,10)
  }
}

function bridge(b){
  // Narrow support trunk and gussets leave a walkway below the wheelhouse.
  b.box([4.55,4.97,.86],[1.45,1.79,2.93],white)
  b.box([4.55,4.991,-.626],[.79,1.76,.064],metal)
  b.box([4.55,4.974,-.667],[.68,1.69,.03],seal)
  for(const z of [-.56,.81,2.19]){
    b.tri([3.83,5.14,z],[3.83,5.83,z],[2.84,5.83,z],pale)
    b.rod([3.83,5.14,z],[2.84,5.83,z],.048,white,6)
  }
  // Leave a notch on the outboard side for the last three stair treads.
  b.box([4.068,5.838,.733],[2.66,.117,3.949],white)
  b.box([3.546,5.838,-1.4895],[1.616,.117,.496],white)
  b.box([3.546,5.87,-1.779],[1.616,.052,.09],shade)
  for(const x of [2.81,3.57,4.382]){
    b.rod([x,5.83,-1.697],[x,6.872,-1.697],.026,white,6)
  }
  for(const x of [2.81,5.352])b.rod([x,5.83,-.58],[x,6.872,-.58],.026,white,6)
  for(const h of [6.388,6.872]){
    b.line([[4.382,h,-1.28],[4.382,h,-1.697],[2.81,h,-1.697],[2.81,h,-.58]],.027,white,6)
    b.rod([5.352,h,-1.28],[5.352,h,-.58],.027,white,6)
  }
}

function mast(b){
  const post=(x,z,y,h,r,c=white,r2=r)=>b.rod([x,y,z],[x,h,z],r,c,8,r2)
  // Tripod feet and tapered spar.
  post(0,.244,6.431,6.522,.305,shade)
  post(0,.244,6.522,9.244,.137,white,.056)
  for(const s of signs){
    b.rod([s*.786,6.421,1.184],[0,7.88,.244],.052,white,6)
    b.rod([s*.797,6.421,-.519],[0,7.518,.244],.038,pale,6)
    b.box([s*.783,6.459,1.184],[.203,.084,.219],shade)
    b.rod([0,7.953,.244],[s*.89,8.331,.244],.031,pale,6)
    b.line([[s*.743,6.434,-1.585],[s*.248,7.771,-.228],[0,8.949,.244]],.009,shade)
    post(s*.979,.244,8.338,8.426,.104,dark)
    post(s*.979,.244,8.426,8.539,.079,s>0?0xd7a437:0xe5e0cd)
    post(s*.979,.244,8.539,8.561,.083,dark)
    post(s*.97,1.369,6.409,6.593,.081,shade)
    post(s*.97,1.369,6.587,8.597+s*.361,.023,white,.009)
  }
  b.box([0,8.334,.244],[2.339,.084,.097],white)
  // Pedestal, reduction box and open radar array.
  b.box([0,7.356,-.386],[.367,.103,1.374],pale)
  b.rod([0,6.964,.244],[0,7.364,-.919],.039,shade)
  post(0,-.859,7.385,7.532,.203,white)
  post(0,-.859,7.532,7.601,.137,metal)
  b.box([0,7.63,-.859],[.566,.173,.29],white)
  b.box([0,7.701,-.859],[1.671,.126,.167],white,[0,.24,0])
  b.box([0,7.685,-.859],[1.679,.027,.173],blue,[0,.24,0])
  // Horn, all-round light, cup anemometer and radio whip.
  b.rod([0,8.137,.222],[0,8.137,-.354],.051,pale,10,.152)
  b.rod([0,8.137,-.352],[0,8.137,-.362],.133,dark,10)
  post(0,.244,9.244,9.324,.123,shade)
  post(0,.244,9.324,9.455,.093,0xf5edce)
  post(0,.244,9.455,9.477,.098,dark)
  b.box([0,9.028,.244],[1.12,.053,.065],white)
  post(-.51,.244,9.027,9.424,.021,metal)
  post(.51,.244,9.027,9.927,.019,white,.008)
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3,u=Math.sin(a)*.184,v=Math.cos(a)*.184+.244
    b.rod([-.51,9.403,.244],[u-.51,9.403,v],.011,dark,5)
    b.ball([u-.51,9.403,v],[.066,.066,.066],dark,7,4)
  }
}

function ensign(b){
  // Norwegian ensign with an off-centre cross and a little slack at the fly.
  b.rod([5.352,4.076,-3.42],[5.352,8.943,-3.42],.033,pale,8)
  b.rod([5.352,7.652,-3.444],[5.352,7.652,-3.514],.253,metal,16)
  b.rod([5.352,7.652,-3.512],[5.352,7.652,-3.529],.226,pale,16)
  const start=b.xyz.length
  const cols=[0,6,7,9,10,13,16,19,22], rows=[0,6,7,9,10,16]
  function fabric(col,row){
    const t=col/22,f=row/16
    return [5.352-.828*t+Math.sin(7.73*t+f*.78)*.107*t,8.876-.86*f-.162*t+.042*t*Math.cos(t*8-f),-3.42+t*.772]
  }
  for(let i=0;i<cols.length-1;i++) for(let j=0;j<rows.length-1;j++){
    const c=i===2||j===2?0x1a3355:i===1||i===3||j===1||j===3?white:0xb72c39
    b.quad(fabric(cols[i],rows[j]),fabric(cols[i+1],rows[j]),fabric(cols[i+1],rows[j+1]),fabric(cols[i],rows[j+1]),c)
  }
  b.cloth(start,2)
}

export function ferryhouse(b){
  saloon(b)
  b.at([-5.01,1.87,0],[0,0,0],()=>rescueBoat(b))
  bridge(b)
  ensign(b)
  b.at([4.058,1.82,.725],[0,Math.PI,0],()=>{
    wheelhouse(b)
    mast(b)
  })
}

// Rigid inflatable rescue craft in a transverse pair of bunks. The davit
// has captive pin joints and a permanent four-point lifting bridle.
function rescueBoat(b){
  for(const k of signs){
    const z=k*.795
    b.box([0,.087,z],[1.275,.17,.146],shade)
    for(const s of signs){
      b.box([s*.352,.228,z],[.549,.092,.123],metal,[0,0,s*.422])
      b.box([s*.335,.271,z],[.549,.03,.132],seal,[0,0,s*.422])
    }
  }
  // Chined shell. Stations are [offset, half-beam, chine y, keel y].
  const stations=[[-1.409,.065,.741,.662],[-1.19,.327,.629,.417],[-.83,.492,.565,.236],[-.382,.504,.538,.193],[.966,.504,.539,.216],[1.167,.471,.541,.259]]
  for(let i=1;i<stations.length;i++){
    const [z,w,h,y]=stations[i-1],[v,d,k,j]=stations[i]
    b.quad([-w,h,z],[w,h,z],[d,k,v],[-d,k,v],0x697376)
    for(const s of signs){
      const a=[s*w,h,z],f=[s*d,k,v]
      b.quad(a,[s*w*.76,h-.17,z],[s*d*.76,k-.17,v],f,white)
      b.quad([s*w*.76,h-.17,z],[0,y,z],[0,j,v],[s*d*.76,k-.17,v],pale)
    }
  }
  b.box([0,.55,1.135],[.87,.507,.067],shade)
  for(const s of signs){
    const u=s*.505
    const path=[[0,.792,-1.434],[s*.25,.774,-1.38],[s*.398,.727,-1.254],[s*.479,.689,-1.073],[u,.663,-.787],[u,.652,-.47],[u,.646,1.25]]
    b.line(path,.192,rescue,14)
    b.rod([u,.646,1.245],[u,.656,1.451],.192,0xbe4921,14,.091)
    b.rod([u,.656,1.449],[u,.656,1.469],.091,dark,14)
    b.line(path.map(([x,y,z],i)=>[x+s*.188*Math.min(i/3,1),y,z-.188*Math.max(0,1-i/3)]),.023,seal,6)
    for(const z of [-.562,.427,.969]){
      b.rod([u,.65,z-.027],[u,.65,z+.027],.198,0xb34221,14)
      b.box([s*.57,.838,z],[.081,.022,.153],pale,[0,0,-s*.36])
    }
    for(const z of [-.628,.812]){
      b.rod([s*.327,.524,z],[s*.327,.77,z],.031,metal)
      b.rod([s*.327,.769,z],[0,1.694,.073],.012,shade)
    }
    // Bight of floating grab line between each pair of patches.
    b.line([[-.963,.797],[-.634,.718],[-.278,.792],[.081,.71],[.407,.789],[.756,.704],[1.11,.791]]
      .map(([z,y])=>[s*(y<.74?.702:.627),y,z]),.011,0xe6c694)
  }
  for(const z of [-.343,.438]) b.box([0,.782,z],[.771,.044,.189],pale)
  // Outboard, protective band and tiller.
  b.box([0,.576,1.378],[.145,.821,.172],dark,[-.172,0,0])
  b.box([0,.928,1.343],[.295,.26,.41],seal,[-.112,0,0])
  b.ball([0,1.062,1.326],[.15,.079,.212],dark)
  b.box([0,.976,1.35],[.302,.024,.424],pale,[-.112,0,0])
  b.rod([-.139,.943,1.232],[-.217,.93,.794],.026,dark)
  b.box([0,.289,1.399],[.278,.025,.355],metal)
  // Deck socket, hydraulic cylinder, pivot and hoist head.
  b.rod([.241,0,-1.679],[.241,.177,-1.679],.18,shade,12)
  b.rod([.241,.176,-1.679],[.241,2.072,-1.679],.104,white,10,.082)
  b.rod([.241,2.072,-1.679],[0,2.172,.074],.109,white,8,.073)
  b.rod([.241,1.222,-1.679],[.162,1.769,-1.145],.072,blue,8)
  b.rod([.162,1.769,-1.145],[.111,2.118,-.803],.048,metal,8)
  b.rod([-.086,2.17,.072],[.086,2.17,.072],.098,shade,10)
  b.rod([0,2.164,.072],[0,1.718,.072],.013,dark,6)
  b.rod([-.084,1.698,.072],[.084,1.698,.072],.05,0xe2af4c,8)
}
