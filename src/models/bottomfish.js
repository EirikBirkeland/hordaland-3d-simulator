import {buildAnglerfish} from './specimens/piscatorius.js'
import * as T from '../../vendor/three/three.module.js';

export const ids = ['plaice', 'halibut', 'anglerfish', 'dab', 'flounder'];

// Stations in fractions of total length, from tailstock to nose.
// Each gives X, half breadth, back depth, belly depth and a lateral offset.
// The right-eyed flatfish carry the dorsal edge toward -Z.
const stations = {
  plaice: [
    [-.38,.023,.011,.011,0],[-.326,.027,.013,.012,0],
    [-.275,.057,.019,.017,-.002],[-.19,.107,.028,.023,-.003],
    [-.066,.156,.041,.029,-.002],[.045,.173,.047,.032,.001],
    [.15,.17,.045,.031,.007],[.235,.148,.039,.03,.009],
    [.321,.115,.037,.029,.006],[.393,.084,.034,.026,.001],
    [.431,.058,.03,.024,.01],[.461,.04,.023,.02,.014],
    [.49,.023,.017,.015,.017],[.5,.006,.006,.006,.019]
  ],
  dab: [
    [-.37,.023,.012,.01,0],[-.313,.027,.014,.011,0],
    [-.239,.076,.024,.016,-.002],[-.119,.136,.036,.023,-.002],
    [.009,.173,.041,.027,.003],[.122,.171,.043,.028,.008],
    [.225,.149,.041,.027,.01],[.317,.119,.038,.026,.007],
    [.397,.078,.033,.022,-.002],[.45,.044,.024,.017,.008],
    [.487,.022,.016,.012,.012],[.5,.004,.004,.004,.017]
  ],
  flounder: [
    [-.375,.029,.014,.011,0],[-.293,.032,.017,.015,0],
    [-.24,.061,.022,.019,0],[-.13,.104,.033,.023,-.003],
    [.02,.146,.042,.028,-.001],[.126,.153,.044,.03,.003],
    [.209,.144,.044,.031,.005],[.311,.118,.041,.029,.006],
    [.389,.09,.037,.028,.002],[.456,.053,.029,.022,.006],
    [.487,.028,.021,.017,.012],[.5,.005,.006,.005,.015]
  ],
  halibut: [
    [-.369,.022,.016,.014,0],[-.297,.026,.018,.015,0],
    [-.213,.06,.027,.023,0],[-.07,.108,.043,.033,-.003],
    [.073,.125,.054,.039,0],[.169,.12,.053,.039,.004],
    [.278,.1,.047,.035,.006],[.382,.079,.042,.032,.004],
    [.44,.057,.034,.028,.008],[.481,.034,.027,.021,.014],
    [.495,.018,.017,.014,.017],[.5,.005,.006,.005,.02]
  ],
  anglerfish: [
    [-.362,.024,.017,.017,0],[-.289,.027,.023,.022,0],
    [-.185,.043,.035,.03,0],[-.05,.077,.05,.04,0],
    [.035,.113,.059,.046,0],[.138,.17,.073,.055,0],
    [.244,.203,.079,.059,0],[.328,.209,.067,.055,0],
    [.394,.199,.045,.046,0],[.444,.181,.01,.035,0]
  ]
};

// The intermediate values in the edge tables describe the free span of
// the median fins, measured from where the fin rays join the trunk.
const edgeSpan = {
  plaice: [
    [-.33,0],[-.298,.039],[-.207,.066],[-.08,.067],[.06,.054],
    [.228,.039],[.34,.032],[.402,.02],[.456,0]
  ],
  dab: [
    [-.312,0],[-.281,.04],[-.194,.079],[-.098,.085],[.055,.067],
    [.214,.047],[.344,.03],[.389,.024],[.455,0]
  ],
  flounder: [
    [-.29,0],[-.26,.027],[-.19,.061],[-.096,.078],[.077,.053],
    [.213,.039],[.325,.033],[.393,.021],[.445,0]
  ],
  halibut: [
    [-.297,0],[-.253,.022],[-.186,.041],[-.092,.067],
    [-.052,.079],[.06,.049],[.236,.033],[.388,.019],[.452,0]
  ]
};
const lengthM = {plaice:.41,halibut:1.32,anglerfish:.93,dab:.27,flounder:.34};
const floorOffset = {plaice:.033,halibut:.04,anglerfish:.06,dab:.029,flounder:.032};

const { PI, sin, cos, abs, max, min, sqrt } = Math;
const vec = (x,y,z) => new T.Vector3(x,y,z);
const mix = (a,b,t) => a+(b-a)*t;
const clamp = v => min(1,max(0,v));
const tint = c => c.isColor ? c.clone() : new T.Color(c);
const blend = (a,b,t) => tint(a).lerp(tint(b),clamp(t));
const shade = (a,v) => tint(a).multiplyScalar(v);

function sample(table,x,smooth=false) {
  let i = 1;
  while (i < table.length-1 && x > table[i][0]) ++i;
  const a = table[i-1], b = table[i], t = clamp((x-a[0])/(b[0]-a[0]));
  if (smooth) {
    // Tangents are limited at the extrema so the caudal peduncle stays narrow.
    const p=table[max(0,i-2)], q=table[min(i+1,table.length-1)];
    const span=b[0]-a[0];
    return a.slice(1).map((v,j)=>{
      const k=j+1, step=b[k]-v;
      const l=(v-p[k])*step < 0 ? 0 : span*(b[k]-p[k])/(b[0]-p[0]);
      const r=(q[k]-b[k])*step < 0 ? 0 : span*(q[k]-v)/(q[0]-a[0]);
      return v+step*t*t*(3-2*t)+t*(1-t)*(l*(1-t)-r*t);
    });
  }
  return a.slice(1).map((v,j) => mix(v,b[j+1],t));
}

const fract = x => x-Math.floor(x);
const hash = (x,y=0) => fract(sin(x*154.71+y*127.37)*41387.1357);
const bell = x => Math.exp(-x*x);
const smoothstep = t => { t=clamp(t); return t*t*(3-2*t); };
function noise(x,z) {
  const i=Math.floor(x), j=Math.floor(z), u=smoothstep(x-i), v=smoothstep(z-j);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}

function palette(id,x,z) {
  // Mottling at two scales, fixed to the skin in all levels of detail.
  const a = x*36, b = z*47;
  const m = .45*sin(a+.92*sin(2*b))*cos(b+sin(1.3*a))
          + .25*cos(1.7*a-1.3*b+.7*sin(b+a))
          + .19*sin(4.6*b+3.4*a)*sin(2.7*a-3.2*b);
  const fleck = sin(a*12.74+b*6.25)*cos(b*10.13-a*5.19);
  let c;
  if (id === 'plaice') c = blend(0x51482f,0xc4bfa9,.4+.66*m+.16*fleck);
  else if (id === 'dab') c = blend(0x57442f,0xc7b89b,.55+.63*m+.22*fleck);
  else if (id === 'flounder') {
    const patch=.52*sin(24*x-9*z+sin(32*z))*cos(27*z+.3);
    c = blend(0x23211f,0x87826c,.29+patch+.67*m+.16*fleck);
  }
  else if (id === 'halibut') c = blend(0x26272a,0x8e8c76,.36+.59*m+.15*fleck);
  else c = blend(0x352920,0xa68e5b,.32+.78*m+.19*fleck);
  if (fleck > .82) c.lerp(tint(0xe6c894),(fleck-.82)*1.1);
  return c;
}

export function build(id,detail='high') {
  if(id==='anglerfish')return buildAnglerfish(detail)
  const plaice = id === 'plaice', monk = id === 'anglerfish';
  const dab = id === 'dab', flounder = id === 'flounder', halibut = id === 'halibut';
  const master=detail==='master';
  const high = detail === 'high' || master, low = detail === 'low';
  const lod = (h,m,l,close=h) => master ? close : high ? h : low ? l : m;
  const size = lengthM[id];
  const group = new T.Group();
  group.name = id;
  group.userData.size = size;
  group.userData.clearance = size*floorOffset[id];
  group.scale.setScalar(size);

  const points=[], colors=[], faces=[];
  function add(p,c) {
    const k = points.length;
    points.push(p);
    colors.push(tint(c));
    return k;
  }
  function tri(a,b,c,flip=false) {
    if (flip) faces.push(a,c,b);
    else faces.push(a,b,c);
  }
  function grid(nx,nv,at,flip=false,face=tri) {
    const rows=[];
    for (let i=0; i<=nx; ++i) {
      const row = [];
      for (let j=0; j<=nv; ++j) row.push(at(i/nx,j/nv,i,j));
      rows.push(row);
    }
    for (let i=0; i<nx; ++i) {
      for (let j=0; j<nv; ++j) {
        const a=rows[i][j], b=rows[i][j+1], c=rows[i+1][j], d=rows[i+1][j+1];
        // Run the diagonal through a spot so its rim has eight sides.
        let diagonal = (i+j)%2;
        if (face===backFace && plaice) {
          if (spots.has(a)||spots.has(d)) diagonal=true;
          if (spots.has(b)||spots.has(c)) diagonal=false;
        }
        if (diagonal) { face(a,b,d,flip); face(a,d,c,flip); }
        else { face(a,b,c,flip); face(b,d,c,flip); }
      }
    }
    return rows;
  }
  // Sweep a tapering tube around an open polyline. Also used for fine
  // anatomical folds, the rod and the individual teeth.
  function sweep(path,radii,c,n=lod(5,4,3,9)) {
    let prev,axis;
    for (let i=0; i<path.length; ++i) {
      const p=path[i], t=path[min(i+1,path.length-1)].clone()
        .sub(path[max(i-1,0)]).normalize();
      if (!axis) axis = abs(t.y)<.9 ? vec(0,1,0) : vec(0,0,1);
      const v = t.clone().cross(axis).normalize();
      axis = v.clone().cross(t).normalize();
      const r = Array.isArray(radii) ? radii[i] : radii;
      const row = [];
      for (let j=0; j<n; ++j) {
        const a=j*2*PI/n;
        row.push(add(p.clone().addScaledVector(axis,cos(a)*r)
          .addScaledVector(v,sin(a)*r),typeof c==='function' ? c(i,a) : c));
      }
      if (prev) for (let j=0; j<n; ++j) {
        const k=(j+1)%n;
        tri(prev[j],prev[k],row[j]);
        tri(row[j],prev[k],row[k]);
      }
      prev=row;
    }
  }
  function oval(p,rx,ry,rz,c,n=lod(9,7,5,18),m=lod(5,4,3,10)) {
    // A closed ellipsoid, with only one vertex at each pole.
    let prev;
    for (let i=0; i<=m; ++i) {
      const u = PI*i/m;
      const row = [];
      for (let j=0; j<n; ++j) {
        const a = 2*PI*j/n;
        const q=vec(rx*sin(u)*cos(a),ry*cos(u),rz*sin(u)*sin(a)).add(p);
        row.push((!i || i===m) && j ? row[0] : add(q,typeof c==='function'? c(a,u) : c));
      }
      if (prev) for (let j=0; j<n; ++j) {
        const k=(j+1)%n;
        if (i>1) tri(prev[j],prev[k],row[j]);
        if (i<m) tri(row[j],prev[k],row[k]);
      }
      prev = row;
    }
  }

  const profile = stations[id];
  const x0 = profile[0][0], x1 = profile.at(-1)[0];
  const progress = u => mix(x0,x1,u + .11*sin(PI*u));
  const breadth = t => high ? .43*(2*t-1)-.57*cos(t*PI) : 2*t-1;
  const upperEyeZ = halibut ? -.035 : dab ? -.046 : -.038;
  const upperEyeX = halibut ? .379 : dab ? .396 : flounder ? .409 : .39;
  const lowerEyeX = halibut ? .404 : dab ? .414 : .423;
  const lowerEyeZ = halibut ? -.002 : .008;
  const eyeRadius = dab ? .018 : plaice ? .016 : halibut ? .012 : .0165;
  const pectoralRise = dab ? .066 : halibut ? .051 : flounder ? .008 : .012;
  const lateralLine = x=>{
    const u=(x-.214)/(dab ? .072 : halibut ? .093 : .077);
    const arc=dab ? 1/(1+u**4) : bell(u);
    return -.002-pectoralRise*arc;
  };
  const gillX=t=>(halibut ? .337 : flounder ? .319 : .349)
    -(halibut ? .082 : flounder ? .066 : .056)*sin(PI*t)**.79+.009*sin(t*2*PI);
  const finAnchor=gillX(.55)-.007;

  function relief(x,z,v) {
    // Fleshy ridges and sunken portions of the skull share one continuous
    // surface with the trunk, including where the skin meets the eye sockets.
    const f=abs(z), a=abs(v);
    const grain=noise(117*x,117*z)-.5;
    if (monk) {
      const d=Math.hypot((x-.308)/.05,(f-.073)/.043);
      const brow=bell((d-.89)*3.4)*(.009+.011*clamp((f-.07)*36));
      const cheek=.011*bell((x-.225)/.095)*bell((f-.116-.08*(x-.27))/.031);
      const snout=.007*bell((f-.052)/.019)*bell((x-.39)/.042);
      const neck=.006*bell((x-.104)/.11)*cos(f*82)*bell(f/.12);
      const creases=.0023*sin(249*f+sin(x*155)+sin(f*116))*bell((x-.413)/.039);
      return brow+cheek+snout+neck+creases+.004*(noise(31*x,32*z)-.5)+.0021*grain;
    }
    const furrow=.0012*bell((z-lateralLine(x))/.004);
    const gill=gillX(clamp((v+.59)/1.47));
    const fold=gill+.048+.007*sin(v*5);
    const ridge=.0042*bell((x-gill-.013)/.019)-.0019*bell((x-gill)/.0048)
      +(.0021*bell((x-fold-.009)/.016)-.0013*bell((x-fold)/.005))*bell((v-.24)/.56);
    const eye1=bell((x-upperEyeX)/.029)*bell((z-upperEyeZ)/.026);
    const eye2=bell((x-lowerEyeX)/.029)*bell((z-lowerEyeZ)/.026);
    const cheek=bell((x-.373)/.06)*bell((v-.43)/.24);
    const jaw=bell((x-(halibut ? .434 : .466))/.036)*bell((v-.52)/.21);
    const nasal=bell((x-.46)/.021)*bell((v+.19)/.24);
    const rays=bell((a-.876)/.092)*bell((x+.002)/.33);
    const segment=.0007*cos(257*x+20*a-4*sin(a*4))*bell((x+.024)/.28);
    return (halibut ? .006 : .009)*(eye1+eye2)+.004*cheek+.0045*jaw
      +.004*nasal+ridge+segment-furrow+.0007*grain
      +rays*(.0014*cos(551*x+33*a)-.003);
  }
  function skin(x,v,top=true) {
    const [w,h,d,offset] = sample(profile,x,high);
    const z = offset+w*v;
    const edge = sqrt(max(0,1-v*v));
    let y = top ? h*edge : -d*edge**.72;
    if (high && top) y+=edge*relief(x,z,v)*smoothstep((x-x0)*27)*smoothstep((x1-x)*65);
    if (master && !top) {
      const a=abs(v);
      const gular=monk ? x-.055*v*v : x-.029*v;
      const fold=bell((gular-.346)/.082)*(.00094*sin(205*gular)+.0005*sin(327*gular));
      const flank=.00042*bell((x+.083)/.22)*sin(x*174+6*a-1.3*cos(7*a));
      const muscle=monk ? .0015*bell((x-.262)/.086)*cos(9*a) :
                          .0012*bell((x-.314)/.062)*cos(7*a);
      y+=edge*(fold+flank+muscle)*smoothstep((x1-x)*28);
    }
    if (monk) {
      // Bow the stations across the very wide crescent of the jaw.
      const f=clamp((x-.124)/.32);
      x -= .088*f*f*v*v;
      y += edge*f*.0035*cos(47*z);
      if (master) y+=f**4*((top ? .016 : 0)*edge-.011*v*v);
    } else if (top) {
      y *= 1-.125*v*v;
    }
    return vec(x,y,z);
  }
  function back(x,z) {
    const [w,,,shift] = sample(profile,x,high);
    return skin(x,(z-shift)/w);
  }

  // Inset red-orange ocelli into the triangles themselves. Each adjacent
  // pair of faces shares the same rim, even on a strongly curved surface.
  const nx = monk ? lod(34,18,10,221) : lod(68,22,11,230);
  const nv = monk ? lod(24,12,6,112) : lod(30,12,6,104);
  const spots = new Map(), rims = new Map(), ocelli=[];
  if (plaice) {
    const pattern = [
      [.24,-.48,.021],[-.04,.44,.023],[.095,-.19,.023],[-.192,-.18,.018],
      [.18,.52,.019],[-.065,-.6,.016],[.33,.33,.014],[-.245,.39,.013],
      [.01,.16,.011],[.029,.702,.014],[.121,-.68,.015],[-.14,.28,.012],
      [.285,-.28,.016],[.03,-.396,.015],[-.166,-.69,.013],[.228,.125,.011],
      [-.032,-.222,.011],[.148,.27,.01],[-.083,.78,.01],[.368,.57,.009],
      [.33,-.68,.01],[.211,-.795,.01],[-.22,-.42,.012],[.016,-.81,.008],
      [.305,.69,.01],[.399,.54,.009],[.364,-.19,.009],[.396,-.05,.007],
      [-.27,-.25,.012],[.259,.62,.008],[.123,-.47,.009],[.05,.36,.008],
      [-.084,.069,.011],[-.188,.64,.009],[.215,-.54,.008],[.429,.49,.006]
    ];
    for (const [x,v,r] of pattern.slice(0,lod(26,16,7,36))) {
      if (high) {
        ocelli.push([x,skin(x,v).z,r*.76]);
        continue;
      }
      let i=1;
      while (i<nx-1 && progress((i+.5)/nx)<x) ++i;
      let j=min(nv-1,max(1,Math.round((v+1)*nv/2)));
      if ([...spots.values()].some(s => abs(s.i-i)<2 && abs(s.j-j)<2)) continue;
      spots.set(i*(nv+1)+j,{i,j,r:r*lod(.79,1.05,1.14)});
    }
  }
  // Dark pigment centres are individually spaced and broken at the edge.
  // Sampling in body lengths keeps them fixed to the turning fish.
  function blotches(x,z,scale,seed) {
    const a=x*scale+seed, b=z*scale;
    const i=Math.floor(a), j=Math.floor(b);
    const r=hash(i,j+3);
    const dx=fract(a)-.23-.54*hash(i,j);
    const dz=fract(b)-.21-.58*hash(i+19,j);
    const d=(dx*dx+dz*dz)/(.016+.065*r);
    return Math.exp(-d)*(.28+.72*hash(i+27,j-5));
  }
  function pigment(x,z,v=0,spotted=true) {
    // Drift lighter patches away from the dark reticulations. The smaller
    // chromatophore clusters continue across the ridges of the head.
    const a=x+.018*(noise(x*25,z*23)-.5);
    const b=z+.022*(noise(x*17+6,z*19)-.5);
    const fine=master ? noise(x*127,z*131) : .31+.38*noise(64*x,66*z);
    const dust=master ? hash(x*441,z*355) : .48;
    const field=noise(12*a,17*b)*.56+noise(37*a,34*b)*.31+fine*.13;
    const large=smoothstep((field-.22)/.57);
    const network=bell((field-.40)*18);
    const fleck=smoothstep((noise(a*61,b*53)-.69)*5);
    let c;
    if (monk) {
      c=blend(0x32251b,0xa8935e,large);
      c.lerp(tint(0xc9b079),network*.42);
      const islands=smoothstep((noise(41*x+1.1*field,44*z+field)-.59)*3.9);
      c.lerp(tint(0x4c3723),islands*.58);
      c.multiplyScalar(.69+.38*noise(17*a+31,28*b)+.23*fleck);
      c.lerp(tint(0xddbf82),.44*smoothstep((fine-.67)*4.1));
      const eyes=Math.hypot((x-.302)/.033,(abs(z)-.073)/.031);
      c.multiplyScalar(1-.49*bell(eyes*.94));
    } else if (dab) {
      // Small soot-brown points in scattered rust halos on a sandy ground.
      const cloud=blotches(a,b,17.6,5.36)+.48*blotches(b,a,23.1,.12);
      const halo=smoothstep((cloud+.19*fine-.19)*2.8);
      c=blend(0x736043,0xcac1a9,.38+.55*large);
      c.lerp(tint(0x8d5b2e),halo*(.62+.34*noise(42*x,37*z)));
      c.lerp(tint(0x30291e),smoothstep((cloud+.21*fine-(master ? .455 : .35))*2.94));
      c.multiplyScalar(.57+.69*fine+.17*dust-.37*fleck);
    } else if (flounder) {
      const marbling=.51*noise(a*28,b*26)+.31*noise(a*58,b*51)+.18*fine;
      const patches=smoothstep((.23*field+.77*marbling-.445)*4.8);
      c=blend(0x282824,0x827f6e,patches);
      c.lerp(tint(0xb2ad8e),.32*fleck);
      c.multiplyScalar(.74+.29*large+.19*fine-.26*bell((x-.024)*6));
    } else if (halibut) {
      const cloud=blotches(a,b,23.2,.24)+.71*blotches(b,a,27.7,.41);
      const shade=clamp(.27+.28*large+.34*noise(30*a,32*b)-.63*cloud);
      c=blend(0x222426,0x93907d,smoothstep((shade-.13)*1.44));
      c.lerp(tint(0xb4a383),.11*fleck+.25*bell((v-.73)*6)*bell((x-.39)*7));
      c.multiplyScalar(1-.28*bell((v+.28)*2));
    } else {
      const pearl=smoothstep((.48*field+.33*noise(a*24,b*24)+.19*fine-.42)*(master ? 5 : 4.2));
      c=blend(0x574b2f,0xbeb9a0,clamp(.68*pearl+.19*large));
      c.lerp(tint(0xe2e1d9),.41*pearl**3+.09*fleck);
      if (spotted) for (const [ox,oz,r] of ocelli) {
        if (abs(x-ox)>1.7*r || abs(z-oz)>1.7*r) continue;
        const d=Math.hypot(.93*(x-ox)+.24*(z-oz),1.1*(z-oz))/r
          +(fine-.5)*.27+(noise(x*87,z*91)-.5)*.17;
        c.multiplyScalar(1-.51*bell((d-1.07)*5));
        const vermilion=blend(0xab3e07,0xfd8c0d,.29+.42*fine+.22*(1-d));
        c.lerp(vermilion,smoothstep((1.1-d)*5));
      }
    }
    if (!monk && v!==0) {
      const line=bell((z-lateralLine(x))/.0043)*smoothstep((.29-x)*25);
      const gill=gillX(clamp((v+.59)/1.47));
      const fold=gill+.048+.007*sin(v*5);
      const contour=.48*bell((x-gill)/.0057)+.37*bell((x-fold)/.005)*bell((v-.24)/.56);
      const socket=Math.min(Math.hypot(x-upperEyeX,z-upperEyeZ),Math.hypot(x-lowerEyeX,z-lowerEyeZ));
      c.multiplyScalar((1-.39*bell(socket/(eyeRadius*1.82))-.27*line)*(1-contour));
      const base=bell((x-finAnchor+.01)/.021)*bell((z-.026)/.018);
      c.multiplyScalar(1-.53*base);
      const chin=smoothstep((x-.431)*18)*smoothstep((v-.23)*2.7);
      c.lerp(tint(halibut ? 0xc5aea0 : 0xdcd3bb),.52*chin);
      const pale=smoothstep((v-.76)*4.3)*smoothstep((x-.214)*8);
      c.lerp(tint(0xe4ddcc),pale*(.74+.18*fine));
    }
    const seed=clamp((fine-.78)*4.5);
    c.lerp(tint(0xe3cd99),.4*seed+.23*clamp((dust-.965)*30));
    return c.multiplyScalar((.78+fine*.31+.14*dust)*(1-.22*abs(v)**3));
  }
  function rim(a,b) {
    const key = a+','+b;
    if (rims.has(key)) return rims.get(key);
    const radius = spots.get(a).r * (.93 + .08*sin(a*4.321+b*1.56));
    const f = min(.88,radius / points[a].distanceTo(points[b]));
    const p = points[a].clone().lerp(points[b],f);
    const edge = [add(p,0xcd481a),add(p,shade(colors[b],.65))];
    rims.set(key,edge);
    return edge;
  }
  // Small high-detail freckles. Inset into selected faces so their
  // edges stay flush with the fish even at grazing angles.
  function freckle(a,b,c,seed) {
    const mid=points[a].clone().add(points[b]).add(points[c]).multiplyScalar(1/3);
    const tone=colors[a].clone().add(colors[b]).add(colors[c]).multiplyScalar(1/3);
    const pale=sin(358*seed)>.12;
    const outer=[], corners=[a,b,c];
    const amount=.14+.2*abs(cos(511*seed));
    for (const k of corners) {
      const p=mid.clone().lerp(points[k],amount);
      outer.push(add(p,tone.clone().lerp(colors[k],amount)));
    }
    const center=add(mid,pale ? 0xd1b77c : 0x201713);
    for(let k=0;k<3;++k) {
      const j=(k+1)%3;
      tri(corners[k],corners[j],outer[j]);
      tri(corners[k],outer[j],outer[k]);
      tri(outer[k],outer[j],center);
    }
  }
  function backFace(a,b,c) {
    if (spots.has(b)) [a,b,c]=[b,c,a];
    if (spots.has(c)) [a,b,c]=[c,a,b];
    if (!spots.has(a)) {
      const seed=sin(a*.127+b*.216+c*3.18)*7145.288;
      if (high && seed-Math.floor(seed)<(monk ? .078 : dab ? .072 : .045)) {
        return freckle(a,b,c,seed);
      }
      return tri(a,b,c);
    }
    const [e,f] = rim(a,b), [g,h] = rim(a,c);
    tri(a,e,g); tri(f,b,c); tri(f,c,h);
  }
  const top = grid(nx,nv,(u,t,i,j) => {
    // Stagger adjacent skin samples to keep the mottling irregular.
    const interior = j>0 && j<nv && i>0 && i<nx && !low;
    if (high) {
      const x=progress(u+(interior ? .17*sin(2*i+j*5.2)/nx : 0));
      const v=breadth(t+(interior ? .17*cos(7.9*i-j*2)/nv : 0));
      const p=skin(x,v);
      return add(p,spots.has(i*(nv+1)+j) ? 0xfa8516 : pigment(p.x,p.z,v));
    }
    const shift = interior ? (plaice ? .095 : .24) : 0;
    const v=t*2-1 + shift*2*sin(2.4*i+8.8*j)/nv;
    const p=skin(progress(u + shift*cos(i*3.13-j*5.5)/nx),v);
    let c=palette(id,p.x,p.z);
    c.multiplyScalar(.96+.09*cos(v*PI));
    if (spots.has(i*(nv+1)+j)) c = 0xff882c;
    return add(p,c);
  }, false, master || (plaice && high) ? tri : backFace);

  if (plaice && high && !master) {
    // The red patches are wider than a single cell at this LOD. Sample the
    // same irregular contours as the master, refining only nearby edges.
    // Both triangles sharing a marked edge reuse a single skin sample.
    for (const margin of [.012,.0058]) {
      const previous=faces.splice(0);
      const midpoints=new Map();
      function midpoint(i,j) {
        const key=min(i,j)*65536+max(i,j);
        if (midpoints.has(key)) return midpoints.get(key);
        const x=.5*(points[i].x+points[j].x),z=.5*(points[i].z+points[j].z);
        let m=-1;
        for(const [a,b,r] of ocelli) {
          if ((x-a)**2+(z-b)**2>(r+margin)**2) continue;
          const [w,,,offset]=sample(profile,x,true);
          const v=(z-offset)/w;
          m=add(skin(x,v),pigment(x,z,v));
          break;
        }
        midpoints.set(key,m);
        return m;
      }
      for(let i=0;i<previous.length;i+=3) {
        let a=previous[i],b=previous[i+1],c=previous[i+2];
        let u=midpoint(a,b),v=midpoint(b,c),w=midpoint(c,a);
        if(u<0 && v<0 && w<0) { tri(a,b,c); continue; }
        if(min(u,v,w)>=0) { tri(a,u,w); tri(b,v,u); tri(c,w,v); tri(u,v,w); continue; }
        while(u<0 || w>=0) {
          [a,b,c]=[b,c,a];
          [u,v,w]=[v,w,u];
        }
        tri(a,u,c);
        if(v<0) tri(u,b,c);
        else { tri(u,b,v); tri(u,v,c); }
      }
    }
  }

  const belly = grid(nx,lod(monk ? 6 : 8,4,2,monk ? 28 : 30),(u,t) => {
    const p=skin(progress(u),breadth(t),false);
    if (master) {
      const a=abs(2*t-1);
      const c=blend(0xe9e8e3,monk ? 0x655139 : 0xb7ad9c,a**2.6+.05*sin(p.z*43+p.x*16));
      const shadow=.13*bell((a-.77)*24)*bell((p.x-.26)*6);
      const fold=bell((p.x-.3)/.09);
      const freckle=smoothstep((noise(51*p.x,56*p.z)-.69)*4.2);
      c.lerp(tint(0xbc7961),fold*.19*noise(38*p.x,29*p.z));
      c.lerp(tint(0x87684b),.24*freckle*a);
      return add(p,shade(c,.92+.13*noise(86*p.x,73*p.z)-shadow));
    }
    return add(p,blend(0xe3e0d8,monk ? 0x71614a : 0xb7ad9c,abs(2*t-1)**3));
  },true);

  // The rays divide into paired branches toward the edge. A corrugated
  // membrane runs continuously between them, even at the fork.
  function web(count,steps,point,flip,kind) {
    const edge=kind==='edge', hand=kind==='hand';
    grid(count*(edge ? 6 : 8),steps,(u,r)=>{
      const phase=u*count;
      const split=smoothstep((r-.51)*3.6);
      const shaft=clamp(cos(2*PI*phase))**3;
      const pair=clamp(cos(4*PI*phase))**2;
      const vein=mix(shaft,pair,split*.73);
      const p=point(u,r,shaft,vein);
      const stripe=noise(phase*.18,5.2*r), fleck=noise(phase*1.86,r*13.2);
      const base=pigment(p.x,p.z,0,false);
      const border=bell((r-.927)*26);
      const rays=blend(dab ? 0xd3bd9e : plaice ? 0xbbb49c : 0x95917e,
        flounder ? 0x3b3934 : halibut ? 0x454745 : 0x776850,stripe);
      let c=base.lerp(rays,.14+.52*vein);
      if (monk) {
        c.lerp(tint(0x211e16),.8*bell((r-.83)*9)*(.4+.6*stripe));
        if (hand) c.multiplyScalar(.44+.61*smoothstep(u*6));
      }
      if (flounder) c.multiplyScalar(.54+.62*noise(phase*.48,2.4*r));
      if (kind==='tail') {
        c.multiplyScalar((halibut ? .65 : flounder ? .73 : .9)+.16*stripe);
        c.lerp(tint(0x393933),.48*bell((r-.4)*4.3)*smoothstep((stripe-.54)*3.4));
      }
      if (kind==='pectoral') {
        const tone=dab ? 0xb97d43 : halibut ? 0x4a514f : flounder ? 0x494535 : 0x898777;
        c.lerp(tint(tone),.82-.25*vein);
        c.multiplyScalar(.62+.31*vein+.38*r);
      }
      if (edge) {
        const band=noise(phase*.19,3.72*r);
        c.lerp(tint(halibut ? 0x111820 : 0x262523),
          (dab ? .79 : .51)*smoothstep((band-.52)*3.2)*bell((r-.43)*3.1));
        c.multiplyScalar(1-.23*bell((r-.075)*10));
      }
      if (plaice && (edge || kind==='tail')) {
        const row=edge ? 13.8 : 7.7;
        const offset=hash(Math.floor(phase/row),p.z>0 ? 3 : 7)-.5;
        const d=Math.hypot((fract(phase/row)-.5-.32*offset)*12.1,
           (r-.54-.21*offset)*(edge ? 6.9 : 11.4));
        c.lerp(tint(0xef780c),smoothstep((1.12-d)*3.7));
      }
      c.multiplyScalar(.58+.25*fleck+.27*stripe+.34*vein-.19*border);
      c.lerp(tint(0xdad8cd),(edge ? .55 : .22)*smoothstep((r-.953)*22));
      if (kind==='ventral' || kind==='pelvic') {
        c.lerp(tint(0xb49b76),kind==='ventral' ? .74 : .5);
        c.multiplyScalar(.81+.36*vein+.09*stripe);
      }
      return add(p,c);
    },flip);
  }

  if (master) {
    // The paired arcs under the throat tuck under the base of the fins.
    for(const side of [-1,1]) {
      const line=[], radii=[];
      for(let k=0;k<=48;++k) {
        const t=k/48;
        const x=monk ? .161+.21*t*t : .279+.069*t*t;
        const p=skin(x,side*(.87-.79*t),false);
        p.y+=.00019;
        line.push(p);
        radii.push(.0001+.0018*sin(t*PI));
      }
      sweep(line,radii,(k,a)=>blend(0x96714f,0xd7bc9b,.49+.39*cos(a)),7);
    }
  }

  // Draw the caudal fin broadside, with a slightly scalloped rim and
  // alternating pale rays. Halibut have a distinctly concave trailing edge.
  function caudalPoint(x,y,z,r) {
    // The anglerfish carries its caudal fin upright at every detail level.
    return monk ? vec(x,.003*r-z*.89,y+.006*r*r) : vec(x,y,z);
  }
  // The outer principal rays round off distinctly on the dab. The central
  // rays fall short of both scythe-like tips in the halibut.
  function caudalEnd(v) {
    if (halibut) return -.5+.037*(1-v*v)+.004*(1-v**4);
    if (dab) return -.5+.012*v*v+.025*v**8;
    if (plaice) return -.5+.02*v*v+.011*v**6;
    return -.5+.007*v*v; // The flounder profile straightens this rim.
  }
  const tailBreadth=plaice ? .093 : dab ? .094 : halibut ? .098 : .084;
  if (master) {
    web(monk ? 12 : 18,21,(u,r,shaft,vein)=>{
      const v=u*2-1;
      const end=monk ? -.5+.028*v*v : caudalEnd(v);
      const x=mix(x0+.019,end,r)+.0028*(1-shaft)*r**4;
      const z=mix(.019,monk ? .068 : tailBreadth,r**(halibut ? 1.21 : .91))*v;
      const y=.007*sin(r*PI+.8*v)+.0029*r*cos(9*v)+.0022*(vein-.5);
      return caudalPoint(x,y,z,r);
    },false,'tail');
  } else grid(lod(3,3,1),lod(24,14,6),(r,t,i,j) => {
    const v=t*2-1, pale=j%2===0;
    const end = monk ? -.5+.028*v*v : caudalEnd(v);
    const x = mix(x0+(monk ? .019 : .027),end,r)+(!pale && !low ? .003*r : 0);
    const w = mix(monk ? .017 : .021,monk ? .068 : tailBreadth,r**(halibut ? 1.21 : .91));
    const z=w*v;
    const c=blend(high ? pigment(x,z) : palette(id,x,z),
      halibut ? 0x626561 : flounder ? 0x675f50 : 0xa4987c,r*.44);
    if (flounder && i%3===0) c.multiplyScalar(.66);
    if (plaice && i===2 && (j===6 || j===15)) c.setHex(0xf36522);
    const y=monk ? .007*sin(r*PI+.8*v)+.0029*r*cos(9*v) : .004*sin(r*PI+.8*v);
    return add(caudalPoint(x,y,z,r),shade(c,pale ? 1.06 : .63));
  },true);

  // The cut end at the caudal peduncle. The two membranes meet at its midline.
  function closeRings(i,flip) {
    const p = skin(progress(i/nx),0);
    p.y=0;
    const center=add(p,0x6a583c);
    for (const row of [top[i],belly[i]]) {
      for(let k=1;k<row.length;++k) tri(center,row[k-1],row[k],row===top[i] ? flip : !flip);
    }
  }
  closeRings(0,true);
  if (!monk) closeRings(nx,false);

  function eye(x,z,r,look) {
    const p=back(x,z);
    p.y += (high && !monk ? (flounder ? .43 : dab ? .27 : .18) : -.15)*r;
    const normal=vec(monk ? .29 : look>0 ? .81 : .56,1,look).normalize();
    const U=vec(0,0,1).cross(normal).normalize();
    const V=normal.clone().cross(U);
    function at(u,v,h) {
      return p.clone().addScaledVector(U,u*r).addScaledVector(V,v*r).addScaledVector(normal,h*r);
    }
    if (master || high && !monk) {
      // Radius, depth and colour from the folded orbital skin through
      // the limbus and radial iris to the wet, slightly oval pupil.
      const bands=[
        [1.62,1.62,-.57,0x3e3323],[1.42,1.42,.08,0x755c39],
        [1.29,1.29,.32,0x9e8758],[1.19,1.19,.39,0x6a5431],
        [1.14,1.14,.37,0x332419],[1.09,1.09,.44,0x8b7046],
        [1.035,1.035,.5,0xab8f54],[.996,.996,.465,0x271d14],
        [.96,.96,.51,0x181a13],[.914,.914,.57,0x45351e],
        [.865,.865,.619,0x886631],[.794,.788,.696,0x9d813d],
        [.744,.708,.748,0x6b5228],[.677,.598,.81,0xbf9946],
        [.626,.504,.853,0x86672a],[.6,.438,.876,0xe5ba67],
        [.568,.408,.894,0x392914],[.557,.397,.901,0x090e0f],
        [.489,.357,.936,0x0d1314],[.347,.237,.974,0x080b0c],
        [.168,.129,.996,0x0b1010]
      ];
      const n=master ? 84 : 20;
      let prev;
      for (let j=0; j<bands.length; ++j) {
        const [rx,rz,h,tone]=bands[j], row=[];
        for(let k=0;k<n;++k) {
          const a=k*2*PI/n, ripple=cos(7*a+.1)+.68*sin(15*a-.42);
          const lid=j<8, pupil=j>16;
          const u=rx*cos(a), v=rz*sin(a);
          const wet=bell((u+.32)/.24)*bell((v-.25)/.13);
          const wobble=lid ? (j<4 ? .044 : .021)*ripple : j<17 ? .009*ripple : 0;
          const limbus=smoothstep((j-4)/4), aperture=smoothstep((j-12)/4);
          const width=1-.15*limbus+.34*aperture;
          const height=1-.22*limbus+.31*aperture;
          const q=at(u*width+wobble*cos(a),v*height+wobble*sin(a),h+wobble);
          if (lid) {
            // A low skirt of mottled skin blends into the skull on all sides,
            // even where the raised eyes face in opposite directions.
            const t=j/7, dir=at(cos(a),sin(a),0).sub(p);
            const extent=r*(1.47+.052*ripple)/Math.hypot(dir.x,dir.z);
            const ax=x+dir.x*extent, [w,,,off]=sample(profile,ax,high);
            const base=back(ax,max(off-w*.965,z+dir.z*extent));
            base.y-=r*.32;
            const blend=smoothstep(t*1.13);
            q.x=mix(base.x,q.x,blend);
            q.z=mix(base.z,q.z,blend);
            q.y=mix(base.y,q.y,t**.45)+r*.23*sin(PI*t);
          }
          const c=tint(tone);
          if (lid) {
            c.lerp(pigment(q.x,q.z),j<3 ? .85 : .61);
            c.multiplyScalar(.67+.34*noise(46*u,39*v)+.055*ripple);
          } else if (!pupil) {
            const spokes=hash(k,44)+.36*sin(23*a+.1*j);
            const iris=halibut ? 0x78877d : flounder ? 0x4c544e : plaice ? 0x997e38 : 0x8a754f;
            c.lerp(tint(iris),j<14 ? .69 : .31);
            c.multiplyScalar((.61+.74*spokes)*(.8+.24*sin(a+4)));
          } else {
            c.lerp(tint(0x456060),.25*bell((v+.28)/.082));
          }
          if (!lid) c.lerp(tint(0x8da4ad),.47*wet);
          row.push(add(q,c));
        }
        if (prev) for(let k=0;k<n;++k) {
          const l=(k+1)%n;
          tri(prev[k],prev[l],row[k]);
          tri(row[k],prev[l],row[l]);
        }
        prev=row;
      }
      const center=add(at(0,0,1.008),0x0c1214);
      for(let i=0;i<n;++i) tri(prev[i],prev[(i+1)%n],center);
      oval(at(-.29,.218,.969),.069*r,.046*r,.064*r,0xcbd9d3,master ? 12 : 6,master ? 6 : 3);
      if(master) oval(at(-.153,.216,.987),.031*r,.022*r,.026*r,0xb7cdcf,9,5);
      return;
    }
    // Raised bony socket, black limbus, gold iris and horizontal pupil.
    const bands = low ? [
      [1.27,1.23,-.23,0x695331],[.8,.76,.79,0xd0a052],[.68,.42,.9,0x100e09]
    ] : [
      [1.42,1.38,-.3,0x453b25],[1.16,1.12,.32,0x897544],
      [.94,.94,.56,0x231c10],[.84,.84,.62,0x9f6727],
      [.69,.62,.82,0xf7c666],[.65,.44,.87,0x110e0b],
      [.53,.36,.94,0x0c0d0e]
    ];
    const n=lod(12,9,5), center=add(at(0,0,1),0x06090a);
    let last;
    for (const [a,b,y,c] of bands) {
      const row=[];
      for (let k=0; k<n; ++k) {
        const q=k*2*PI/n;
        row.push(add(at(a*cos(q),b*sin(q),y),shade(c,1+.16*cos(3*q))));
      }
      if (last) for (let k=0; k<n; ++k) {
        const next=(k+1)%n;
        tri(last[k],last[next],row[k]);
        tri(row[k],last[next],row[next]);
      }
      last=row;
    }
    for (let k=0; k<n; ++k) tri(last[k],last[(k+1)%n],center);
    if (!low) {
      const glint=at(-.28,.17,.967);
      oval(glint,r*.135,r*.078,r*.104,0xe2ecd8,5,3);
    }
  }

  function scales() {
    // Only the exposed crescent of each overlapping scale is visible.
    // The comb-like tips on a dab are more pronounced than on a plaice.
    const step=halibut ? .0067 : dab ? .0082 : .0077;
    const height=dab ? .00101 : halibut ? .00035 : .00054;
    for(let i=0; i*step<.633; ++i) {
      const x=-.349+i*step;
      const [w]=sample(profile,x,true);
      const count=Math.floor(w*1.7/step);
      for(let j=0;j<count;++j) {
        const v=(j+.26+.47*(i%2))/count*1.69-.845;
        const a=x+.0016*cos(9*abs(v)+.4*x)+.00065*sin(i*21+j*4);
        const p=skin(a,v);
        const tone=pigment(p.x,p.z,v);
        const gleam=(.82+.25*hash(i,j));
        const scale=step*(.77+.26*hash(i+3,j));
        let prev;
        for (let k=0;k<=3;++k) {
          const t=(k/3-.5)*2;
          const z=v+scale*.42*t/w;
          const y=height*(.76+.21*cos(k*PI)+.2*hash(j*21+k,i));
          const q=skin(a+scale*.31*t*t,z);
          q.y+=y*.42;
          const s=skin(a+scale*(.23+.19*t*t),z);
          s.y+=y;
          const l=add(q,shade(tone,(dab ? .56 : .8)*gleam));
          const r=add(s,shade(tone,gleam*((dab ? 1.53 : 1.31)-.16*abs(t))));
          if (prev) { tri(prev[0],l,prev[1]); tri(prev[1],l,r); }
          prev=[l,r];
        }
      }
    }
  }

  function nostril(p,side,r) {
    if (!monk) {
      // A small recessed naris with a fleshy half hood, flush posteriorly.
      const skinTone=pigment(p.x,p.z);
      oval(p,r*1.14,r*.64,r*.91,0x322e27,14,5);
      const hood=[],width=[];
      for(let i=0;i<=13;i++) {
        const t=i/13, a=PI*(t*1.45-.71);
        const x=p.x+r*1.17*cos(a),z=p.z+r*side*sin(a);
        const q=back(x,z);
        q.y+=r*(.24+.45*sin(PI*t));
        hood.push(q);
        width.push(r*(.05+.38*sin(PI*t)));
      }
      sweep(hood,width,(i,a)=>shade(skinTone,.81+.16*cos(a)+.11*hash(i)),7);
      return;
    }
    const path=[];
    for(let i=0;i<=6;i++) {
      const t=i/6;
      path.push(p.clone().add(vec(.76*r*t*t,r*(2.16*t-.26),.56*side*r*t)));
    }
    sweep(path,[1.36,1.14,.86,.71,.71,.88,.98].map(a=>r*a),
      i=>blend(0x54402a,0xb29b69,i/6),12);
    const q=path.at(-1);
    oval(q,r*.72,r*.62,r*.73,0x2c2319,12,6);
    const flap=q.clone().add(vec(-.26*r,.66*r,-side*r*.79));
    sweep([q,flap,flap.clone().add(vec(-.97*r,.7*r,-side*.34*r))],
      [.57*r,.41*r,.07*r],0x967c45,9);
  }

  if (!monk) {
    if (master) scales();
    // Back and anal fins lie roughly parallel to the bottom. Dorsal
    // rays run almost up to the snout, anal rays finish behind the gill.
    for (const side of [-1,1]) {
      const start=edgeSpan[id][0][0]+.002;
      const stop = side<0 ? edgeSpan[id].at(-1)[0]-.005 : (halibut ? .263 : dab ? .294 : .283);
      const rays = lod(side<0 ? 116 : 80,32,10);
      function freeSpan(x) {
        const [span]=sample(edgeSpan[id],x,high);
        const flare=(halibut ? .014 : flounder ? .01 : .003)*bell((x+.062)/.028);
        return (span+flare)*smoothstep((stop-x)*(side<0 ? 18 : 21));
      }
      if (master) {
        const count=side<0 ? (halibut ? 98 : flounder ? 56 : 72)
                           : (halibut ? 73 : flounder ? 39 : 52);
        web(count,12,(u,t,shaft,vein)=>{
          const x=mix(start,stop,u);
          const [w,,,z]=sample(profile,x,true);
          const length=freeSpan(x);
          const edge=length*t;
          const a=x-edge*(.2+.66*sin(PI*u))-.005*sin(t*PI)-.001*t;
          const b=z+side*(w-.006*(1-t)+edge+.0021*shaft*t**3);
          const y=.0006+edge*(.079*sin(30*x+side)-.115)+.0019*(vein-.35)
            +.0016*cos(63*u+side)*t+.001*sin(8*t+12*u);
          return vec(a,y,b);
        },side<0,'edge');
      } else grid(rays,lod(3,2,1),(u,t,i,j) => {
        const x=mix(start,stop,u);
        const [w,,,z]=sample(profile,x,high);
        const ray = i%2===0, peak = t===1 && ray && !low;
        const length=freeSpan(x);
        const edge=length*t+(peak ? .002 : 0);
        const a=x-edge*(.2+.66*sin(PI*u))-.002*t;
        const b=z+side*(w-.011*(1-t)+edge);
        const y=.0015+edge*(.07*sin(30*x+side)-.12) + (ray ? .0015*t : 0);
        let c=blend(high ? pigment(a,b) : palette(id,a,b),0x9e9785,t*.31);
        if (dab) c.lerp(tint(0xd6c695),t*.12);
        if (flounder) c.multiplyScalar(.83+.35*cos(u*PI*16));
        const mark = high ? i%23===10 || i%23===11 : i%12===6 || i%12===7;
        if (plaice && !low && mark && j===lod(2,1,1)) c.setHex(0xe76524);
        return add(vec(a,y,b),shade(c,(ray ? 1.17 : .64)*(1-.31*t**6)));
      },side<0);
      if (flounder && !low) {
        // The lines of rough bony scales stand proud of the fin bases.
        const n=lod(31,13,0,103);
        for(let k=0;k<n;k++) {
          const x=mix(start+.036,stop-.056,(k+.42*hash(k,side))/n);
          const s=skin(x,side*(.856+.039*hash(k,32)));
          const r=.0034+.0016*sin(11.76*k);
          if (master) {
            const base=pigment(s.x,s.z);
            oval(s,.0024,.45*r,.00155,(a,u)=>blend(base,0xb5a787,.27+.18*cos(u)),7,4);
            continue;
          }
          const tip=add(s.clone().add(vec(.001,r*.93,side*.001)),0xbbaa70);
          const a=add(s.clone().add(vec(-r,-.003,-r)),0x463d26);
          const b=add(s.clone().add(vec(r,-.003,-r)),0x584c29);
          const c=add(s.clone().add(vec(.001,-.004,r)),0x403a21);
          tri(a,tip,b); tri(b,tip,c); tri(c,tip,a);
        }
      }
    }
    // The curved lateral line passes above the upper pectoral fin.
    if (!low) {
      const path=[];
      const n=lod(42,15,0,183);
      let junction=gillX(.39);
      for(let i=0;i<4;i++) {
        const [w,,,off]=sample(profile,junction,high);
        const v=(lateralLine(junction)-off)/w;
        junction=gillX(clamp((v+.59)/1.47));
      }
      for (let k=0;k<=n;++k) {
        const x=mix(-.35,junction,k/n);
        const p=back(x,lateralLine(x));
        p.y+=master ? .00045 : .0007;
        path.push(p);
      }
      const radius = flounder ? path.map((_,k)=>k%2 ? .003 : .0014)
        : plaice ? .0013 : .0018;
      const colour = flounder ? k=>k%2 ? 0xac945c : 0x74643d :
        plaice ? 0xad9158 : dab ? 0xf0d79c : 0xc1b392;
      if (master) {
        sweep(path,flounder ? .00115 : .00084,(k,a)=>{
          const m=cos(PI*k);
          return blend(flounder ? 0x3d3930 : 0x5d5543,dab ? 0xe9d099 : 0xc4b994,
            (flounder ? .29 : .55)+.18*m+.23*cos(a));
        },6);
        for(let k=3;k<n-1;k+=2) {
          const q=path[k].clone(); q.y+=.00074;
          if (flounder) {
            const r=.0011+.0012*hash(k);
            q.z+=.002*(hash(k,23)-.5);
            oval(q,r*1.23,r*.81,r*.94,(a,u)=>blend(0x433d2c,0xc0b790,.45+.37*cos(u)),7,4);
          } else oval(q,.00122,.00065,.00072,0x735b35,6,3);
        }
      } else sweep(path,radius,colour,3);
      // Gill cover folds against the head. Follow the dome at each sample.
      const gill=[], lip=[];
      for (let k=0; k<=lod(14,8,1,49); ++k) {
        const t=k/lod(14,8,1,49);
        const a=skin(gillX(t),mix(-.59,.88,t));
        a.y+=.0006;
        gill.push(a);
        lip.push(a.clone().add(vec(.004,.0012,0)));
      }
      if (master) {
        const taper=gill.map((p,i)=>.03+sin(PI*i/(gill.length-1))**.53);
        sweep(gill,taper.map(t=>.00156*t),0x241e1d,8);
        sweep(lip,taper.map(t=>.00216*t),k=>{
          const p=lip[k];
          return pigment(p.x,p.z).lerp(tint(0xb4a58b),.22);
        },8);
        const crease=[], edge=[];
        for(let i=0;i<=32;i++) {
          const t=i/32,v=mix(-.24,.73,t);
          const x=gillX((v+.59)/1.47)+.048+.007*sin(v*5);
          const p=skin(x,v);
          p.y+=.00026;
          crease.push(p);
          edge.push(.00008+.00112*sin(t*PI));
        }
        sweep(crease,edge,(i,a)=>shade(pigment(crease[i].x,crease[i].z),.41+.21*cos(a)),6);
      } else {
        sweep(gill,.0026,0x372919,3);
        if (high) sweep(lip,.0022,0x998155,3);
      }
    }
    // The ocular-side fin hinges immediately behind the operculum. The
    // plaice and flounder hold the fan higher off the seabed than the dab.
    function pectoral(u,t,shaft,vein) {
      const root=skin(gillX(.49+.12*u)-.007,.09+.17*u);
      const span=halibut ? .14 : plaice ? .067 : flounder ? .083 : .112;
      const height=plaice ? .069 : flounder ? .049 : halibut ? .015 : .023;
      const reach=t*(.82+.18*sin(PI*(u+.09)));
      const x=root.x-span*reach-.0027*shaft*t**3;
      const z=root.z+t*((halibut ? -.015 : -.01)+(plaice ? .042 : .049)*u)
        +.004*sin(t*PI);
      const p=back(x,z);
      p.y+=-.00054+height*reach+.008*sin(PI*t)+.0015*vein*t;
      return p;
    }
    if(high) {
      const fold=[],radii=[];
      const n=master ? 24 : 8;
      for(let i=0;i<=n;i++){
        const u=i/n;
        const p=pectoral(u,0,1,1);
        p.y+=.00064;
        p.x-=.00091;
        fold.push(p);
        radii.push(.00016+.00364*sin(PI*u)**.63);
      }
      sweep(fold,radii,(i,a)=>{
        const p=fold[i];
        const tone=pigment(p.x,p.z,0,false);
        return shade(tone,.68+.36*cos(a)+.19*sin(11*PI*i/n));
      },master ? 10 : 5);
    }
    if (master) {
      web(11,21,pectoral,false,'pectoral');
      // Low underside fin, closely folded against the unpigmented side.
      web(8,12,(u,t,shaft,vein)=>{
        const p=skin(.268-.021*u-(.075+.021*sin(PI*u))*t,.23+.3*t*u,false);
        p.y-=.0007+t*.0017+.0006*vein;
        return p;
      },true,'ventral');
      web(5,11,(u,t,shaft,vein)=>{
        const p=skin(.331-.011*u-(.06+.012*sin(PI*u))*t,.722+.22*t*u,false);
        p.y-=.0004+.003*t+.00085*vein;
        return p;
      },true,'pelvic');
    } else grid(lod(5,3,1),lod(22,8,4),(t,u,i,j) => {
      const p=pectoral(u,t,j%2===0 ? 1 : 0,j%2===0 ? 1 : 0);
      const c=blend(dab ? 0x815530 : 0x3d3930,dab ? 0xc79b66 : 0xaba792,t*.64);
      return add(p,shade(c,j%2===0 ? 1.28 : .82));
    },true);

    // The upper eye lies behind the lower one, on the dorsal side.
    eye(upperEyeX,upperEyeZ,eyeRadius,flounder ? -1.38 : -1.06);
    eye(lowerEyeX,lowerEyeZ,eyeRadius,flounder ? 1.19 : .89);
    if (!low) {
      const jaw=[], cheek=[];
      for (let i=0;i<=lod(14,6,1,36);++i) {
        const t=i/lod(14,6,1,36);
        const corner=halibut ? .373 : plaice ? .448 : dab ? .455 : .442;
        const x=mix(corner,.499,t);
        const v=(halibut ? .52 : .59)-.46*t**2+.09*sin(PI*t);
        const p=skin(x,v);
        p.y+=.00046+.0019*sin(PI*t);
        jaw.push(p);
        cheek.push(p.clone().add(vec(0,-.0015,.0041)));
      }
      if (high) {
        // The short, pale rolled lips converge at the tip. In halibut the
        // seam reaches much farther behind the eye and the chin projects.
        const thickness=halibut ? .0048 : plaice ? .0054 : dab ? .0034 : .0049;
        const roll=jaw.map((p,i)=>{
          const t=i/(jaw.length-1);
          const taper=smoothstep(t*5)*smoothstep((1-t)*8);
          return thickness*(.043+taper*(.55+.47*bell((t-.78)/.32)+.06*hash(i)));
        });
        const rim=jaw.map((p,i)=>{
          const q=p.clone();
          q.y+=.3*roll[i]; q.z-=.8*roll[i]; return q;
        });
        const mandible=cheek.map((p,i)=>{
          const q=jaw[i].clone();
          q.x+=(halibut ? .91 : .38)*roll[i];
          q.y-=.48*roll[i]; q.z+=1.17*roll[i]; return q;
        });
        const slit=jaw.map((p,i)=>{
          const q=p.clone().lerp(mandible[i],.54);
          q.z-=.52*roll[i]; q.y+=.19*roll[i]; return q;
        });
        sweep(slit,roll.map(r=>.59*r),0x412627,master ? 10 : 5);
        sweep(mandible,roll,(i,a)=>{
          const p=mandible[i];
          const t=i/(jaw.length-1);
          const pale=plaice ? .61 : flounder ? .18 : halibut ? .39 : .41;
          return pigment(p.x,p.z).lerp(tint(0xe4d7c9),pale*t+.09-.07*cos(a));
        },master ? 14 : 6);
        sweep(rim,roll.map(r=>.85*r),(i,a)=>{
          const p=rim[i];
          const pale=plaice ? .77 : flounder ? .13 : .36;
          const t=i/(jaw.length-1);
          const c=pigment(p.x,p.z).lerp(tint(0xe9ddcb),pale*bell((t-.76)/.39));
          return shade(c,.78+.12*sin(3*a)+.18*hash(i));
        },master ? 13 : 6);
        if (master) {
          nostril(back(.448,-.009),-1,.00278);
          nostril(back(.454,.012),1,.00226);
        } else oval(back(.45,-.007),.0035,.0023,.003,0x2d2517,6,3);
        // The dab species refiner recognizes and removes its four original
        // terminal ovals. Keep that contract and the plaice's six bosses.
        const n=plaice ? 6 : dab && master ? 4 : 0;
        for (let i=0;i<n;i++) {
          const p=plaice ? back(.362-.0091*i,-.036+.0054*i) : back(.344-.007*i,-.045+.004*i);
          const r=(plaice ? .005 : .0035)*(.62+.44*hash(i));
          const tone=pigment(p.x,p.z);
          oval(p,r*1.28,r*.69,r*1.08,(a,u)=>blend(tone,0xbdaf8d,.31+.26*cos(u)),master ? 10 : 6,master ? 5 : 3);
        }
      } else {
        sweep(jaw,halibut ? .0038 : .0027,0x291d16);
        sweep(cheek,halibut ? .0049 : .0035,0xad8c59);
        const opening = back(.451,-.007);
        oval(opening,.005,.0036,.004,0x2d2517,6,3);
      }
    }
  } else {
    // A flat, frilled piece of skin with a curled and partly forked edge.
    // These occur in several sizes around the jaw and on the free spines.
    function frond(p,dir,width,seed,colour,branches=0,vertical=false) {
      const cross=vec(dir.z,0,-dir.x).normalize();
      if (vertical) cross.set(0,0,1);
      const n=cross.clone().cross(dir).normalize();
      const len=dir.length();
      const sway=len*.35*(hash(seed,3)-.5);
      function center(t) {
        return p.clone().addScaledVector(dir,t)
          .addScaledVector(cross,sway*sin(t*5.7)+t*t*.19*len*cos(seed))
          .addScaledVector(n,len*.14*sin(t*4.6+seed)*t);
      }
      grid(branches ? 9 : 6,2,(t,u)=>{
        const f=(u*2-1);
        const w=width*(.14+.88*sin(PI*t))*(.87+.21*cos(14*t+seed+f));
        const q=center(t).addScaledVector(cross,f*w)
            .addScaledVector(n,w*(.34*abs(f)+.55*f*sin(3*t+seed)));
        const c=shade(colour,.6+.31*t+.35*hash(seed,16*t)+.12*(1-abs(f)));
        return add(q,c);
      });
      for(let j=0;j<branches;++j) {
        const t=(j+1)/(branches+1)*.66+.19;
        const twig=dir.clone().multiplyScalar(.25+.21*hash(j,seed))
          .addScaledVector(cross,len*(j%2 ? -.19 : .2))
          .addScaledVector(n,len*.19*(hash(seed+j)-.49));
        frond(center(t),twig,width*.54,seed+1.62+j,shade(colour,1.17),0,vertical);
      }
    }

    // The underhung jaw projects past the roof of the mouth. Carry the
    // last trunk station into the mouth lining, then around the chin.
    function jawPoint(v,j) {
      const f=1-v*v, e=sqrt(f), z=.181*v;
      if (j===0) return skin(x1,v);
      if (master) {
        if (j===1) return vec(.356+.036*f,-.011-.001*e,z);
        if (j===2) return vec(.356+.136*f,-.011-.008*e+.0016*e*cos(26*v),z);
        if (j===3) return vec(.356+.117*f,-.011-.033*e,z);
        return skin(x1,v,false);
      }
      if (j===1) return vec(.356+.055*f,-.018*e,z);
      if (j===2) return vec(.356+.136*f,-.014*e+.006*v*v*e,z);
      if (j===3) return vec(.356+.121*f,-.037*e,z);
      // Match the fewer stations on the underside, including between vertices.
      const line=belly[nx], t=(v+1)*.5*(line.length-1);
      return points[line[Math.floor(t)]].clone().lerp(points[line[Math.ceil(t)]],t%1);
    }
    const teethCount=lod(22,11,4);
    const lipSteps=nv;
    const upper=[], lower=[];
    if (master) {
      // A ridged palate and a recessed floor behind the mandibular arch.
      // The last lip section shares the exact contour of the belly.
      const palate=[
        [0,0x7e4b39],[.15,0x935f50],[.28,0x4c2526],[.5,0x2b1518],
        [.71,0x190f12],[.95,0x100b0d],[1.22,0x201014],[1.49,0x321a1c],
        [1.71,0x49282a],[1.86,0x96584e],[1.97,0xc48973],[2.0,0x956746],
        [2.18,0xb89968],[2.49,0x867052],[2.81,0x8b7255],[3,0x927959],
        [3.26,0x9b866a],[3.57,0xa89170],[3.82,0xbdaa88],[4,0xc9b798]
      ];
      grid(palate.length-1,nv,(u,t,i,j)=>{
        const [d,c]=palate[i], v=breadth(t), e=1-v*v;
        const a=Math.floor(d), f=d-a;
        if (i===0) {
          upper.push(jawPoint(v,0)); lower.push(jawPoint(v,2));
        }
        if (!j || j===nv) return top[nx][j];
        const p=jawPoint(v,a).lerp(jawPoint(v,min(4,a+1)),f);
        const colour=tint(c);
        if (d<2) {
          const ridge=cos(v*41+1.7*sin(v*19)+d*4);
          p.y+=e*(.0016*ridge-.0035*sin(d*PI))*sin(d*PI*.5);
          colour.multiplyScalar(.78+.19*ridge+.26*hash(i,j));
        } else {
          p.x+=.005*e*sin(PI*f);
          colour.lerp(pigment(p.x,p.z),.49*bell((d-2.7)*2.1));
          if (d>3) {
            const row=belly[nx], a=t*(row.length-1), k=Math.floor(a);
            const q=points[row[k]].clone().lerp(points[row[Math.ceil(a)]],a-k);
            p.lerp(q,(d-3)**4);
          }
        }
        return add(p,colour);
      },false,(a,b,c)=>{ if (a!==b && b!==c && a!==c) tri(a,b,c); });
      for (const row of [0,2]) {
        const line=row ? lower : upper;
        const diam=line.map((p,i)=>{
          const q=i/nv;
          return (row ? .009 : .0075)*(.58+.44*sin(q*PI)**.36)
            *(.94+.087*sin(q*47)+.078*hash(i));
        });
        sweep(line,diam,(i,a)=>{
          const p=line[i];
          const field=pigment(p.x,p.z);
          const tone=row ? 0xd4ae7d : 0xb7935e;
          const fold=cos(3*a+.65*sin(i*1.8));
          const c=field.lerp(tint(tone),.32+.31*noise(i*.43,cos(a)*3));
          return shade(c,.79+.16*fold+.19*hash(i,a));
        },14);
        // The pale hinged teeth hook into the mouth in two uneven files.
        for (const inner of [false,true]) {
          const count=inner ? 19 : (row ? 31 : 28);
          for(let i=0;i<count;++i) {
            const seed=4.67*i+row+Number(inner)*13;
            const v=mix(-.93,.93,(i+.45+.24*(hash(seed)-.5))/count);
            const root=jawPoint(v,row);
            const sign=row ? 1 : -1;
            const h=(inner ? .022 : .031)*(1-.52*v*v)*(.56+.71*hash(seed+3));
            const w=(inner ? .0027 : .0042)*(1-.32*v*v)*(.84+.21*hash(seed));
            root.x+=inner ? -.011 : -.001;
            root.y+=sign*(inner ? .002 : .0036);
            const path=[],radius=[];
            for(let k=0;k<=7;k++) {
              const t=k/7;
              const bend=.11*t+.48*t*t*t;
              const p=root.clone().add(vec(-h*bend,sign*h*(t-.2*t*t*t),
                -.27*v*h*t*t+.0029*sin(seed)*t));
              path.push(p);
              radius.push(w*(.021+.98*(1-t)**.74));
            }
            sweep(path,radius,(k,a)=>{
              const c=blend(0xa67955,0xf3e4c2,smoothstep(k/4));
              return shade(c,.94+.09*cos(2*a));
            },7);
            if (!inner) oval(root,w*1.37,w*1.23,w*1.6,0xad7c64,7,4);
          }
        }
      }
    } else {
      grid(4,lipSteps,(u,t,i,j) => {
        const v=t*2-1, p=jawPoint(v,i);
        if (i===0) upper.push(p);
        if (i===2) lower.push(p);
        if (j===0 || j===lipSteps) return top[nx][j];
        return add(p,[0x301b17,0x1d1110,0x674338,0x95805c,0xb8a88b][i]);
      },false,(a,b,c) => {
        if (points[a].distanceToSquared(points[b])>1e-12 &&
            points[b].distanceToSquared(points[c])>1e-12 &&
            points[a].distanceToSquared(points[c])>1e-12) tri(a,b,c);
      });
      const upperColor=k=>blend(0xae905f,0x5c4224,.55+.4*sin(k*2.4));
      const lowerColor=k=>blend(0xdfcca0,0x876942,.52+.32*cos(k*1.85));
      sweep(upper,.0065,upperColor,lod(5,3,3));
      sweep(lower,.0085,lowerColor,lod(5,3,3));
      for (const row of [0,2]) {
        const n=teethCount+(row?1:0);
        for(let i=0;i<n;++i) {
          const v=mix(-.91,.91,(i+.5)/n), q=jawPoint(v,row);
          q.x+=.001;
          const h=(1-.62*v*v)*(.015+.007*((i+1)%2)+.003*cos(8.2*i));
          const tip=q.clone().add(vec(-h*.53,row ? h : -h*.83,-.004*v));
          const mid=q.clone().lerp(tip,.55);
          mid.x+=.003;
          const r=lod(.0033,.004,.005);
          const t = add(tip,0xfff3cc);
          const base=high ? mid : q;
          const nSides=high ? 4 : 3;
          const ring=[];
          for (let j=0;j<nSides;++j) {
            const a=j*2*PI/nSides;
            ring.push(add(base.clone().add(vec(r*cos(a),0,r*sin(a))),0xe5cf9d));
          }
          for (let j=0;j<nSides;++j) {
            tri(ring[j],ring[(j+1)%nSides],t,!!row);
          }
          if (high) sweep([q,mid],[.004,r],0xc5ac83,4);
        }
      }
    }

    for (const side of [-1,1]) {
      eye(.308,.073*side,.022,.49*side);
      if (master) {
        // The bony shelf around each orbit ends in a row of small spines.
        const arc=[], widths=[];
        for(let i=0;i<=39;i++) {
          const t=i/39;
          const a=.06+3.64*t;
          const p=back(.308+.042*cos(a),side*(.073+.037*sin(a)));
          p.y+=.0022*sin(t*PI);
          arc.push(p);
          widths.push(.0016+.0058*sin(PI*t)*(.88+.2*sin(t*19)));
          if (i===12 || i===18 || i===22) {
            const h=i===18 ? .019 : .011;
            const q=p.clone().add(vec(-.004,h,side*.005));
            const tip=p.clone().add(vec(-.013,h*1.41,side*.009));
            sweep([p,q,tip],[.008,.0039,.00032],k=>[0x715430,0x8e774a,0xbf9b66][k],9);
          }
        }
        sweep(arc,widths,(i,a)=>shade(pigment(arc[i].x,arc[i].z),.9+.43*cos(a)),10);
        nostril(back(.387,side*.042),side,.0056);
        // Low sensory warts in irregular rows, interspersed with pits.
        for (let j=0;j<3;j++) {
          const count=[47,23,19][j];
          for(let k=0;k<count;k++) {
            const t=(k+.26*hash(k,side))/count;
            const x=j===0 ? mix(-.29,.305,t) : j===1 ? mix(.12,.394,t) : mix(.293,.411,t);
            const v=j===0 ? .61+.057*sin(9*t) : j===1 ? .88-.17*t : .18+.31*t;
            const p=skin(x,(v+.046*hash(k+2,j))*side);
            const r=(j===0 ? .002 : .003)*(.62+.73*hash(k+side,j));
            const base=pigment(p.x,p.z);
            oval(p,r*1.44,r*.87,r,(a,u)=>{
              return shade(base,(u<.14 ? .27 : 1)+.31*cos(u)+.14*sin(a));
            },7,4);
          }
        }
        // Low backward-facing spurs along the sides of the bony head.
        for (const [x,v,h] of [[.28,.67,.014],[.214,.77,.012],[.183,.83,.009]]) {
          const p=skin(x,v*side), c=pigment(p.x,p.z);
          const path=[], r=[];
          for(let i=0;i<=8;++i) {
            const t=i/8;
            path.push(p.clone().add(vec(-h*(t+.47*t*t),h*(t-.2),side*h*t*.78)));
            r.push(h*(.91*(1-t)**1.3+.036));
          }
          sweep(path,r,i=>shade(c,.87+.47*i/8),11);
        }
      } else if (!low) {
        const brow=[],radii=[];
        for(let k=0;k<=8;++k) {
          const a=mix(.16,3.78,k/8);
          const p=back(.308+.045*cos(a),side*(.073+.037*sin(a)));
          p.y+=.003+.018*(sin(k*PI/8)**2);
          brow.push(p);
          radii.push(.004+.009*sin(k*PI/8));
        }
        sweep(brow,radii,0x755b35);
        const snout=back(.385,side*.045);
        const nose=snout.clone().add(vec(.002,.012,.003*side));
        sweep([snout,nose],[.007,.004],0x836838,5);
        oval(nose,.0045,.003,.005,0x2d2114,5,3);
      }
      // Strong, arm-like pectoral base and a spreading scalloped hand.
      const elbow=vec(.017,-.009,.143*side);
      const wrist=vec(-.019,-.022,.195*side);
      if (master) {
        const arm=[],radii=[];
        for(let k=0;k<=18;++k) {
          const t=k/18;
          const q=vec(.073,-.003,.084*side);
          q.lerp(elbow,t);
          q.lerp(elbow.clone().lerp(wrist,t),t);
          arm.push(q);
          radii.push(.002+.039*(1-t**1.8)+.0021*sin(10*t));
        }
        sweep(arm,radii,(i,a)=>{
          const q=arm[i];
          const c=pigment(q.x+.028*sin(a),q.z);
          return shade(c,.95+.22*cos(7*a)+.16*noise(i,cos(a)*10));
        },24);
        web(22,21,(u,t,shaft,vein)=>{
          const x=mix(mix(-.008,.113,u),mix(-.141,.108,u),t)-.026*sin(PI*t)
                 +.0019*cos(u*35)*t**3;
          const scallop=.0038*shaft*t**4+.004*sin(13.6*u)*t**2;
          const z=mix(.084+.029*u,.188+.076*sin(u*PI*.91)+.013*u,t)+scallop;
          const y=-.009-.038*t*t-.006*cos(u*PI*3)*t+.003*sin(t*PI)
            +.0046*t*sin(11*u+3*t)+.0025*(vein-.5);
          return vec(x,y,z*side);
        },side<0,'hand');
        // Short pelvic fins on the ventral side act as paired supports.
        web(5,15,(u,t,shaft,vein)=>{
          const x=mix(.184+.02*u,.077+.058*u,t);
          const z=side*(.059+.012*u+t*(.028+.048*u+.003*shaft*t));
          return vec(x,-.039-.017*t-.002*vein,z);
        },side<0,'pelvic');
      } else if (!low) {
        sweep([vec(.073,-.003,.084*side),elbow,wrist],[.041,.032,.003],
          i=>[0x4b3d28,0x775d32,0x897047][i],lod(10,6,3));
      }
      if (!master) grid(lod(5,2,1),lod(24,13,6),(t,u,i,j) => {
        const ray=j%2===0;
        const x=mix(mix(-.008,.113,u),mix(-.141,.108,u),t)-.026*sin(PI*t);
        const z=mix(.084+.029*u,.188+.076*sin(u*PI*.91)+.013*u,t)+(ray ? .004*t : 0);
        const y=-.009-.039*t*t-.006*cos(u*PI*3)*t+.003*sin(t*PI);
        const c=blend(palette(id,x,z*side),0xc7a76b,.3*t);
        return add(vec(x,y,z*side),shade(c,(ray ? 1.24 : .71)*(u<.19 ? .58 : 1)));
      },side>0);

      // Leaf-shaped tags along the jaw and body help break up the outline.
      if (master) {
        for (let i=0;i<22;++i) {
          const t=(i+.38*hash(i,side))/22;
          const x=mix(-.248,.042,t);
          const p=skin(x,side*.987);
          p.y*=.15;
          const length=.007+.018*hash(i+3,side);
          const dir=vec(-.85,.21*sin(i),side*(.39+.4*t)).multiplyScalar(length);
          frond(p,dir,.0014+.0016*t,2.93*i+side,pigment(x,p.z),i%3===1 ? 1 : 0);
        }
      }
      const tags=lod(32,18,7,66);
      for (let k=0;k<tags;++k) {
        if (master) {
          const seed=k*3.734+side*4.56;
          const u=(k+.08+.8*hash(seed,1))/tags, chin=u>.54;
          const v=chin ? mix(.99,.002,(u-.54)/.46) : .993;
          const x=mix(.025,.437,u/.54);
          const p=chin ? jawPoint(v*side,2) : skin(x,side*v);
          if (chin) p.y-=.004+.004*hash(seed,4);
          else {
            p.y=skin(x,side).y-.002+.004*hash(seed);
            p.z*=.996;
          }
          const dz=chin ? .63*v+.2*(hash(seed,5)-.5) : 1;
          const dx=chin ? .71 : mix(-.76,.4,u/.54);
          const dir=vec(dx+.29*sin(seed),-.13-.49*hash(seed,8),dz*side).normalize();
          const length=(.009+.034*hash(seed,3))*(chin ? .83 : 1.1);
          dir.multiplyScalar(length);
          const c=blend(0x54422a,0xab996a,hash(seed,6));
          const width=.0013+.004*hash(seed,2);
          frond(p,dir,width,seed,c,length>.026 ? 3 : k%2);
          if (k%3===1) {
            const twig=dir.clone().multiplyScalar(.51);
            twig.y+=.006;
            twig.x-=.008;
            frond(p,twig,.0028,seed+18,shade(c,.68));
          }
          continue;
        }
        const u=(k+.5)/tags;
        const p=u<.5 ? skin(mix(.062,.428,u*2),side*.99)
                     : jawPoint(mix(.99,.02,(u-.5)*2)*side,2);
        p.y=u<.5 ? 0 : p.y-.004;
        if (u<.5) p.z*=.97;
        const f=.5+.5*cos(k*9.71+side);
        const dir=vec(mix(-.74,.75,u),-.23-.29*f,side*(1-.89*u*u)).normalize();
        const cross=vec(dir.z,.03,-dir.x).normalize();
        const length=.015+.026*f;
        const width=lod(.004,.0055,.008);
        const q=p.clone().addScaledVector(dir,length*.58);
        const end=q.clone().addScaledVector(dir,.45*length)
          .addScaledVector(cross,.009*sin(5*k));
        const c=blend(0x53412a,0xa08855,.65+.38*cos(4*k));
        const a=add(p,c), b=add(q.clone().addScaledVector(cross,width),c);
        const d=add(q.clone().addScaledVector(cross,-width),c);
        const e=add(end,blend(c,0xd5b677,.3));
        tri(a,b,d); tri(d,b,e);
        if (high && k%3) {
          const l=add(end.clone().addScaledVector(cross,-.013),0x876a3f);
          tri(a,d,l);
        }
      }
      if (master) {
        // Deep gill cleft immediately behind each pectoral base.
        const slit=[],fold=[],radii=[];
        for (let k=0;k<=28;++k) {
          const t=k/28;
          const p=skin(mix(.004,.119,t),side*(.918+.056*sin(PI*t)));
          p.y-=.00065;
          slit.push(p);
          fold.push(p.clone().add(vec(.003,.004,-side*.002)));
          radii.push(.0009+.0032*sin(PI*t));
        }
        sweep(slit,radii,0x281e15,8);
        sweep(fold,radii,k=>pigment(fold[k].x,fold[k].z),8);
      } else if (high) {
        const gill=[];
        for (let k=0;k<=7;++k) {
          const u=k/7;
          const p=skin(mix(.14,.218,u),side*(.89-.09*sin(PI*u)));
          p.y+=.002;
          gill.push(p);
        }
        sweep(gill,.0035,0x49331f,4);
      }
    }

    // The soft dorsal fin and shorter anal fin taper toward the caudal base.
    for (const side of [-1,1]) {
      if (master) {
        web(side>0 ? 11 : 9,18,(u,t,shaft,vein)=>{
          const x=mix(-.30,side>0 ? -.053 : -.12,u);
          const p=skin(x,0,side>0);
          const h=(side>0 ? .055 : .022)*(.51+.51*sin(u*PI))*(.93+.07*shaft)
             *min(1,.08+6*u,.08+12*(1-u));
          p.y+=side*(h*t-.004*(1-t));
          p.x-=t*(.032+.03*u)+.004*sin(PI*t);
          p.z+=t*.006*sin(u*PI*2)+.002*(vein-.42);
          return p;
        },side>0,'dorsal');
      } else grid(lod(24,14,6),lod(3,2,1),(u,t,i) => {
        const x=mix(-.30,side>0 ? -.053 : -.12,u);
        const p=skin(x,0,side>0);
        const ray=i%2===0;
        const h=(side>0 ? .055 : .022)*(.45+.55*sin(u*PI))
              *(ray ? 1 : .87)*min(1,9*u,12*(1-u));
        p.y+=side*(h*t-.004*(1-t));
        p.x-=t*(.032+.03*u);
        p.z+=.006*t*sin(u*PI*2);
        const c=blend(0x4b3920,0xba965b,t*.58);
        return add(p,shade(c,ray ? 1.14 : .76));
      },side>0);
    }
    // First free dorsal spine (illicium) arches above the mouth, ending
    // in a pale fleshy flag. The shorter spines behind it are separate.
    if (master) {
      const lure=[],radii=[];
      for(let k=0;k<=57;++k) {
        const t=k/57;
        const a=.816*PI*t;
        const p=vec(.339+.127*t*t-.009*sin(t*2*PI),.056+.169*sin(a),
          .018*sin(t*PI)+.006*sin(t*PI*2.6)-.023*t**3);
        lure.push(p);
        radii.push(.0022+.0025*(1-t)**2+.005*bell(t/.081));
      }
      sweep(lure,radii,(k,a)=>{
        const c=blend(0x574329,0xbaa278,.48+.31*cos(k*.83)+.18*sin(a*4));
        return shade(c,.86+.23*cos(a));
      },14);
      const bait=lure.at(-1);
      oval(bait,.009,.013,.007,(a,u)=>blend(0xae875a,0xf1e1b5,.55+.31*sin(4*a-u)+.14*cos(7*u)),21,14);
      for (let i=0;i<9;i++) {
        const a=i*2*PI/9;
        const p=bait.clone().add(vec(.003*cos(a),-.006,.004*sin(a)));
        const dir=vec(.011+.017*cos(a),-.018-.014*hash(i),.016*sin(a));
        const c=blend(0xae895f,0xf3e4bd,hash(i+77));
        frond(p,dir,.003+.003*hash(i,2),i*3.21,c,i%3===0 ? 3 : 1);
      }
      // Flexible head spines and the more recumbent spines on the nape.
      const crests=[[.269,.1,-.025],[.193,.084,-.057],[.087,.068,-.058],
                    [.038,.053,-.056],[-.011,.04,-.043]];
      for (const [j,[x,h,dx]] of crests.entries()) {
        const base=back(x,0), shaft=[],width=[];
        for (let i=0;i<=19;++i) {
          const t=i/19;
          const p=base.clone().add(vec(t*dx*(.51+.49*t),h*(sin(t*1.36)-.011),
              .008*sin(j*6.7+4.4*t)*t));
          shaft.push(p);
          width.push(.0012+.0072*(1-t)**1.4+.0021*bell(t/.12));
        }
        sweep(shaft,width,(i,a)=>{
          const c=blend(0x4a3922,0xad915c,.43+.29*cos(i*1.36)+.17*sin(a*2));
          return shade(c,1+.17*cos(a));
        },11);
        const q=shaft.at(-1);
        frond(q,vec(-.015,-.014,.003),.0037,j*26.5,0xb29b6c,3,true);
        frond(shaft[14],vec(-.013,.005,.002),.003,12+j,0x76603c,1,true);
        if (j>1) frond(shaft[7],vec(-.011,.006,.009),.002,31+j,0x705136,1);
      }
    } else {
      const lure=[],diam=[];
      for (let k=0; k<=lod(14,8,5); ++k) {
        const t=k/lod(14,8,5);
        lure.push(vec(.339+.121*t*t,.056+.175*sin(PI*.79*t),.013*sin(t*PI)));
        diam.push(mix(.0049,.0024,t)*(low?1.4:1));
      }
      sweep(lure,diam,0x96805a);
      const bait=lure.at(-1);
      oval(bait,.013,.018,.011,0xe4cea0,lod(8,6,4),lod(5,4,3));
      if (!low) {
        for (const s of [-1,1]) {
          const p=bait.clone().add(vec(.009,-.013,.006*s));
          const q=bait.clone().add(vec(.012,-.029,.019*s));
          sweep([bait,p,q],[.005,.006,.0014],0xc3ac7b,4);
        }
        for (const [x,h,dx] of [[.267,.104,-.028],[.184,.083,-.07],[.057,.059,-.064]]) {
          const p=back(x,0);
          const a=p.clone().add(vec(.22*dx,h*.48,.003));
          const b=p.clone().add(vec(dx,h,0));
          sweep([p,a,b],[.009,.005,.0017],0x7c673e);
          if (high) {
            const end=b.clone().add(vec(-.016,-.013,.001));
            sweep([b,end],[.006,.001],0x9b8046,4);
          }
        }
      }
    }
  }

  const geometry=new T.BufferGeometry();
  const positions=new Float32Array(points.length*3), pigments=new Float32Array(colors.length*3);
  for (let i=0;i<points.length;++i) {
    points[i].toArray(positions,i*3);
    colors[i].toArray(pigments,i*3);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(pigments,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  if (high && !monk) {
    // The ocular and blind sides have different sampling densities, but
    // meet at identical stations. Round their shared outline at the chin.
    const {normal,color}=geometry.attributes;
    const n=vec(0,0,0),m=vec(0,0,0);
    for (let i=1;i<nx;i++) {
      const factor=smoothstep((progress(i/nx)-.224)/.1);
      if(!factor) continue;
      for(const end of [0,-1]) {
        const a=top[i].at(end), b=belly[i].at(end);
        n.fromBufferAttribute(normal,a);
        m.fromBufferAttribute(normal,b);
        const average=n.clone().add(m).normalize();
        if (average.lengthSq()<.5) continue;
        n.lerp(average,factor).normalize();
        m.lerp(average,factor).normalize();
        normal.setXYZ(a,n.x,n.y,n.z);
        normal.setXYZ(b,m.x,m.y,m.z);
        const pearl=tint(halibut ? 0xe9e9e3 : 0xd9d5c9);
        const seam=colors[a].clone().lerp(pearl,end===0 ? .4 : .87);
        for(const j of [a,b]) {
          const c=colors[j].clone().lerp(seam,factor);
          color.setXYZ(j,c.r,c.g,c.b);
        }
      }
    }
  }
  if (master) {
    geometry.computeBoundingBox();
    group.userData.clearance=max(group.userData.clearance,size*(.00055-geometry.boundingBox.min.y));
  }
  const skinMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79});
  const mesh = new T.Mesh(geometry,skinMaterial);
  mesh.name=id+' surface';
  group.add(mesh);
  return group;
}
