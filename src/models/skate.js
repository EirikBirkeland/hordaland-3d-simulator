import * as T from '../../vendor/three/three.module.js';

export const ids = ['thornback-ray','arctic-skate'];

const { abs, sin, cos, exp, sqrt, min, max, PI } = Math;
const mix = (a,b,t) => a+(b-a)*t;
const clamp = x => max(0,min(x,1));
const sq = x => x*x;
const bell = x => exp(-x*x);
const col = c => c.isColor ? c.clone() : new T.Color(c);
const blend = (a,b,t) => col(a).lerp(col(b),clamp(t));
const noise = (x,z) => {
  const f = sin(x*317.9+z*723.1)*4155.6;
  return f-Math.floor(f);
};

// Horizontal cuts across the disc, in fractions of total length.
// Each gives distance off axis, trailing edge X and leading edge X.
// Rounded hind corners, tapering to a sharp flexing tip. The shoulder
// of the female Arctic skate is much more convex than the thornback's.
const plan=[
  [0,.008,.500],[.012,.013,.495],[.023,.019,.487],
  [.033,.017,.479],[.046,.003,.468],[.061,-.009,.455],
  [.078,-.014,.441],[.096,-.012,.428],[.115,-.005,.416],
  [.137,.006,.401],[.158,.021,.388],[.179,.037,.376],
  [.201,.056,.362],[.222,.077,.346],[.243,.100,.329],
  [.263,.123,.311],[.281,.146,.293],[.297,.165,.275],
  [.310,.182,.260],[.321,.196,.246],[.330,.208,.233],
  [.335,.215,.224],[.337,.220,.220]
];
const polarPlan=[
  [0,.004,.500],[.012,.021,.494],[.023,.040,.485],
  [.033,.048,.478],[.046,.053,.468],[.061,.060,.457],
  [.078,.060,.445],[.096,.057,.429],[.115,.069,.405],
  [.137,.085,.373],[.158,.102,.353],[.179,.121,.340],
  [.201,.136,.331],[.222,.148,.323],[.243,.161,.317],
  [.263,.171,.309],[.281,.179,.298],[.297,.187,.284],
  [.310,.191,.271],[.321,.195,.254],[.330,.200,.238],
  [.335,.205,.224],[.337,.213,.213]
];
// The high-detail Arctic profile recognises these dark bases and pale
// tips when it shapes the fluted feet of each thorn.
const polarColors=new Map([
  [0x896843,0x51403e],[0x70543a,0x403032],[0xcb994c,0x95845c],
  [0x73573c,0x494343],[0xbf9d6f,0x7f736c],[0x392920,0x252127],
  [0xd3af7c,0x857b73],[0x805c39,0x403a3a],[0x553a29,0x262426],
  [0x452f21,0x242123],[0xe8d5ae,0xd8c4af]
]);

function smoothContour(data,sub) {
  const count=data.length, out=[];
  const at=i=>data[max(0,min(count-1,i))];
  for(let i=0;i<count-1;i++) {
    const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);
    for(let j=0;j<sub;j++){
      const t=j/sub, u=1-t;
      out.push(b.map((p,k)=>mix(p,c[k],t*t*(3-2*t))+.5*t*u*((c[k]-a[k])*u-(d[k]-p)*t)));
    }
  }
  out.push(data.at(-1));
  return out;
}

// Darker paired patches on the belly, broken into small islands across
// the wings. The pale midline between them continues onto the pelvic girdle.
function polarBelly(x,z,edge) {
  const u=x+.005*sin(z*110+cos(x*76))+.0019*sin(333*x+101*z);
  const v=abs(z)+.005*sin(x*133+cos(155*z))+.002*sin(322*z-239*x);
  const abdominalEdge=.007*sin(u*64+v*113)+.005*sin(u*23+v*62);
  const belly=bell((u-.160)/.088)*bell((v-.071+abdominalEdge)/.050);
  const stripe=bell((u-.035)/.13)*bell((v-.042)/.014);
  const cheek=bell((u-.30)/.035)*bell((v-.056)/.028);
  const [r,k]=pigment(u,v,.029);
  const islands=clamp(2.8-8.4*r)*clamp(7*k-2.7)*clamp((v-.045)*18);
  const [small,q]=pigment(x,v,.014);
  const satellites=clamp(1.9-7.8*small)*clamp(6*q-2.5)*bell((v-.127)/.062);
  const rim=clamp((edge+.051*sin(u*128+v*116)+.04*sin(z*315)-.79)*6);
  const fleck=sin(190*u+87*v)*cos(98*u-222*v);
  const pigmentMask=clamp(max(5.3*belly-1.5,2.9*stripe-1,2.8*cheek-1,
    islands,satellites,rim*(.36+2.8*v))+.17*fleck+.16*(noise(x,z)-.5));
  const pale=blend(0xf8ece2,0xc7a69f,.18+.33*edge+.29*cheek);
  return pale.lerp(blend(0x47302b,0x9b7964,.34+.19*fleck+.25*noise(z,x)),pigmentMask);
}

// Distance to the nearest irregularly scattered pigment focus. Distorting
// the domain keeps ring outlines from following the wing's triangulation.
function pigment(x,z,pitch) {
  const u=x/pitch,v=z/pitch,i=Math.floor(u),j=Math.floor(v);
  let d=2,key=0;
  for(let a=i-1;a<=i+1;a++) for(let b=j-1;b<=j+1;b++) {
    const r=sq(u-a-.08-.84*noise(a,b))+sq(v-b-.08-.84*noise(b+9,a+31));
    if(r<d) {d=r;key=noise(a+51,b-22);}
  }
  return [sqrt(d),key];
}
// Large diffuse markings sit under much finer pigment. Keep the small
// spots off the outer rim, where the translucent fin rays show through.
function mantle(x,z,polar,margin=.09,mark) {
  const s=abs(z), grit=noise(x,z);
  const u=x+.0025*sin(z*176+cos(134*x))+.001*sin(389*x+101*z);
  const v=z+.0016*sin(x*173+cos(111*z))+.0008*sin(287*z);
  const cloud=sin(u*57+.8*sin(v*131))*cos(v*61+sin(117*u));
  const lace=sin(u*157+sin(107*v))*cos(v*162+cos(83*u));
  const fine=sin(455*u+331*v)*cos(510*v-241*u);
  const head=bell((x-.437)/.064)*bell(z/.095);
  const girdle=bell((s-.105+.022*cos(23*x))/.013)*bell((x-.205)/.183);
  const tone=.45+.18*cloud+.12*lace+.09*fine+.22*(grit-.5);
  const [r,k]=pigment(u,v,.016);
  if(polar) {
    const [d,p]=pigment(u,v,.045);
    const fleck=bell(r/(.1+.14*k));
    const c=blend(0x37272a,0x917063,tone-.21*girdle-.10*head);
    // Diffuse, roughly paired clouds on the wings, with a smaller
    // set of pale marks and subtle cool flashes along the fin rays.
    const [dist,key]=pigment(u+.007*sin(19*v),abs(v),.076);
    const freckle=clamp((s-.067)*15)*bell(dist/(.169+.12*key));
    c.lerp(col(key>.76?0xbba48f:0x29191d),freckle*(key>.76 ? .39:.72));
    c.lerp(col(p>.46?0xb7a999:0x3c3032),.44*bell(d/(.097+.115*p)));
    c.lerp(col(k>.66?0xbda383:0x211a1b),.44*fleck);
    const glint=clamp((s-.152)*7.5)*sq(sin(55*Math.atan2(u-.22,.07+s)+.7*lace));
    c.lerp(col(0xb29372),glint*(.16+.17*grit));
    return c.lerp(col(0x3b302e),.53*exp(-margin/.009));
  }
  // Cream streaks and speckled fields fan out from the shoulders. Mid-disc
  // spots are darkest. The leading edge and the wingtips are smoky grey.
  const penumbra=clamp(1-margin*14+.19*lace+.14*cloud);
  const wing=clamp((s-.082)*9);
  const zone=clamp(1-.91*penumbra-.63*head-.37*girdle);
  const c=blend(0x392f30,0xc5b6a1,tone+.079*zone-.17*girdle-.065*head);
  const [basin]=pigment(u,abs(v),.077);
  const blotch=bell(basin/.26);
  c.lerp(col(0x342a29),blotch*(.37+.19*wing));
  const stream=sin(116*Math.atan2(u-.21,.096+abs(v))+.9*sin(74*v));
  const [d,p]=pigment(u,v,.038);
  const dash=clamp(.15+.94*stream+.53*lace)*wing;
  const cream=clamp(max(1.45-6*d,dash)*(.65+.52*p));
  c.lerp(col(0xf4e7ca),cream*(.21+.46*zone));
  const shoulderSpot=bell((x-.253+.006*lace)/.015)*bell((s-.066+.002*cloud)/.006);
  const canalSpot=bell((x-.31+.003*fine)/.011)*bell((s-.052+.002*lace)/.006);
  const paleShoulder=max(shoulderSpot,canalSpot);
  c.lerp(col(0xf8ebd2),clamp(1.43*paleShoulder));
  const dot=clamp(1.76-5.7*r/(.77+.54*k))*zone*(1-clamp(paleShoulder*2));
  if(mark) mark.dot=dot;
  else c.lerp(col(0x221919),dot*.94);
  const [grain,key]=pigment(x,z,.0074);
  c.lerp(col(key>.61?0xfff4cf:0x1f1915),(mark ? .21:.66)*zone*bell(grain/.19));
  const border=clamp(penumbra+.77*head+.16*lace-.55*cream);
  const smoke=blend(0x383537,0x8c837b,.28+.22*cloud+.15*lace+.17*grit);
  c.lerp(smoke,border*.94);
  // Broken cream bands cross the blunt rostrum and branch toward
  // the leading margin. Smaller beads run toward the tail stock.
  const blaze=clamp(.24+.95*cos((u-.46+.66*abs(v))*173)+.48*lace+.19*fine);
  c.lerp(col(0xcfc8b8),.42*blaze*head);
  const bead=clamp(.44+.74*sin(u*189+.53*lace+21*v)+.17*fine);
  const dashLine=bell((s-.026-.133*u+.003*lace)/.0055)+bell((s-.014-.077*u+.002*lace)/.0041);
  c.lerp(col(0xeee1c8),.79*clamp(dashLine*bead)*bell((x-.05)/.126));
  return c;
}

export function build(id,detail='high') {
  const master=detail==='master', high=master||detail==='high', low=detail==='low';
  const polar=id==='arctic-skate';
  const dorsalColor=(x,z,margin)=>mantle(x,z,polar,margin);
  const lod=(h,m,l)=>high?h:low?l:m;
  const group=new T.Group();
  group.name=id;
  const size=polar ? .90:.82;
  group.userData.size=size;
  group.scale.setScalar(size);

  const xyz=[], colors=[], faces=[];
  function point(x,y,z,c) {
    const index=xyz.length/3;
    xyz.push(x,y,z);
    col(polar?(polarColors.get(c)??c):c).toArray(colors,index*3);
    return index;
  }
  function tri(a,b,c,reverse=false) {
    if (reverse) faces.push(a,c,b);
    else faces.push(a,b,c);
  }
  // Connect rings ordered from base to tip with the same winding.
  function join(a,b) {
    for(let i=0;i<a.length;++i){
      const j=(i+1)%a.length;
      tri(a[i],b[i],a[j]);
      tri(b[i],b[j],a[j]);
    }
  }
  // A compact relief profile for spines, spiracles and the compound
  // curves of each eye. The ring centre can move as the radius shrinks.
  function relief(x,z,rx,rz,base,profile,n) {
    let prev;
    for (const [r,h,c,dx=0,dz=0,ratio=1] of profile) {
      const ring=[];
      for(let j=0;j<(r?n:1);j++) {
        const a=j*2*PI/n, px=x+dx+r*rx*cos(a), pz=z+dz+r*rz*ratio*sin(a);
        ring.push(point(px,base(px,pz)+h,pz,c));
      }
      if (prev) {
        if (!r) for (let i=0;i<n;i++) tri(prev[i],ring[0],prev[(i+1)%n]);
        else join(prev,ring);
      }
      prev=ring;
    }
  }

  const eyeX=polar ? .389:.376, eyeZ=polar ? .046:.033;
  const outline=polar?polarPlan:plan;
  const sections=high?smoothContour(outline,master?8:2):
    (low?[0,3,6,10,14,18,22]:[0,2,4,6,8,10,12,14,16,18,20,22]).map(i=>outline[i]);
  const dorsal=[], ventral=[];
  const stipple=!polar && detail==='high';
  const marks=new Map();
  // Vary chord resolution with span so the tips don't accumulate tiny
  // triangles. Keep identical border vertices on both sides of the disc.
  function section(k,top) {
    const [span,a,b]=sections[abs(k)], z=k<0?-span:span;
    const density=master?(top?510:211):top?lod(135,42,13):lod(36,19,9);
    const n=a===b?0:max(2,Math.round((b-a)*density));
    const row=[];
    for(let i=0;i<=n;i++) {
      const t=n?i/n:.5;
      const x=mix(a,b,t), margin=max(0,min(x-a,b-x));
      const s=span/.337;
      // Central muscle tapers to thin flexible fin margins. A slight
      // curl at the nose and wing tips lifts them clear of the seabed.
      const trunk=bell(z/((polar ? .058:.046)+.042*bell((x-.24)/.16)));
      const keel=trunk*(.52+.48*bell((x-.235)/.18));
      const curl=(polar ? .019:.043)*s**4+.009*bell((x-.5)/.039);
      const wave=.006*sin(x*21+z*6)*s+.004*cos(48*x-5*z)*s*s;
      const rim=.0075+curl+wave;
      const falloff=high?sqrt(1-exp(-margin/.022)):sqrt(clamp(margin/.056));
      const under=.0033+curl+wave+.005*(1-trunk);
      const joint=bell((x-.048)/.061)*bell(z/.043);
      const thickness=top ? .006+.049*keel+.008*sin(PI*t)*(1-s)+.004*joint : 0;
      let y=mix(rim,under+thickness,falloff);
      const ice=top?null:polar?polarBelly(x,z,max(s,1-margin*14)):
        blend(0xf8f0e7,0xb2a79e,.14+.53*s+.09*cos(x*95)*sin(z*75));
      const mark=stipple&&top?{}:null;
      const c=top?mantle(x,z,polar,margin,mark):ice;
      if(high) {
        // Shallow radial pectoral rays fade under the central muscle.
        const ray=Math.atan2(x-.21,.082+span)*89+sin(x*17+z*7)*1.4;
        const ridge=(.69*sin(ray)+.31*cos(ray*2))*(1-trunk)*(master?1:.17);
        const lip=exp(-margin/.0036);
        const orbital=bell((x-eyeX)/.053)*bell((span-eyeZ)/.023);
        const cheek=bell((x-.335)/.064)*bell((span-.063)/.03);
        const shoulder=bell((x-.22)/.109);
        const muscle=bell((span-.057+.016*cos(x*23))/.031)*shoulder;
        const canal=bell((span-.097+.022*cos(x*23))/.009)*bell((x-.23)/.142);
        const furrow=bell((span-.017)/.008)*bell((x-.132)/.15);
        const rostrum=bell(z/.009)*bell((x-.444)/.046);
        const lowerJaw=bell(z/.078)*bell((x-.346)/.11);
        const skin=top&&master ? .00042*(noise(x,z)-.5):0;
        const strut=bell((span-.085+.031*cos(11*x+1.2))/.012)*shoulder;
        y+=falloff*((top ? .00072:-.00031)*ridge+skin+
          (top ? .0089*orbital+.0048*cheek+(polar ? .012:.007)*muscle+.003*strut
              -.0031*canal-.0026*furrow+.0035*rostrum:.0031*lowerJaw-.0016*muscle));
        c.multiplyScalar(1+(top ? .126:.065)*ridge-.24*canal-.19*furrow+.064*sin(x*226)*muscle);
        c.lerp(col(polar?0x4b3832:0xe2d9c3),lip*(top ? .62:.12));
      }
      else if(!i||i===n) c.lerp(col(polar?0x82796e:0xe0b486),top ? .46 : .18);
      else if(low && top && span>.045) c.multiplyScalar(.61+noise(z,x));
      const index=point(x,y,z,c);
      row.push(index);
      if(mark&&mark.dot>.43)marks.set(index,mark.dot);
    }
    return row;
  }
  for(const top of [true,false]){
    const triangles=top?dorsal:ventral;
    let prev;
    for(let k=1-sections.length;k<sections.length;k++){
      const row=section(k,top);
      if(prev) {
        let i=0,j=0;
        while(i<prev.length-1 || j<row.length-1) {
          const u=(i+.5)/(prev.length-1), v=(j+.5)/(row.length-1);
          const face=u<v?[prev[i],row[j],prev[++i]]:[prev[i],row[j],row[++j]];
          triangles.push(face);
        }
      }
      prev=row;
    }
  }
  // In the high mesh most spots are smaller than a triangle. Confine
  // them to the inner portion of each edge that meets a dark centre.
  // Neighbours reuse the exact same vertices, even at a sloping crease.
  if(stipple){
    const joins=new Map();
    function edge(a,b) {
      const key=a+':'+b;
      if(joins.has(key))return joins.get(key);
      const i=3*a,j=3*b,dx=xyz[j]-xyz[i],dy=xyz[j+1]-xyz[i+1],dz=xyz[j+2]-xyz[i+2];
      const t=min(.82,(.0031+.0028*marks.get(a))/sqrt(dx*dx+dy*dy+dz*dz));
      const c=new T.Color().fromArray(colors,i).lerp(new T.Color().fromArray(colors,j),t);
      const idx=point(xyz[i]+t*dx,xyz[i+1]+t*dy,xyz[i+2]+t*dz,c);
      joins.set(key,idx);
      return idx;
    }
    for(const face of dorsal) {
      let first;
      for(const i of face)if(marks.has(i)){
        if(first==null)first=i;
        else if(marks.get(first)>=marks.get(i))marks.delete(i);
        else {marks.delete(first);first=i;}
      }
    }
    for(let [a,b,c] of dorsal){
      if(marks.has(b))[a,b,c]=[b,c,a];
      if(marks.has(c))[a,b,c]=[c,a,b];
      if(!marks.has(a)){tri(a,b,c);continue;}
      const u=edge(a,b),v=edge(a,c);
      tri(a,u,v);tri(u,b,c);tri(u,c,v);
    }
    for(const [i,p] of marks)new T.Color().fromArray(colors,3*i)
      .lerp(col(0x201719),.72+.28*p).toArray(colors,3*i);
  } else for(const [a,b,c] of dorsal) tri(a,b,c);
  for(const [a,b,c] of ventral) tri(a,c,b);

  // Keep local triangle lists for sampling the dense skin under each
  // denticle and orbital fold. The runtime meshes need no spatial index.
  const grid=new Map();
  const cell=x=>Math.floor(x*80);
  if(high) for(const skin of [dorsal,ventral]) {
    const bins=new Map();
    grid.set(skin,bins);
    for(const face of skin) {
      const a=3*face[0], b=3*face[1], c=3*face[2];
      const x0=cell(min(xyz[a],xyz[b],xyz[c])),x1=cell(max(xyz[a],xyz[b],xyz[c]));
      const z0=cell(min(xyz[a+2],xyz[b+2],xyz[c+2])),z1=cell(max(xyz[a+2],xyz[b+2],xyz[c+2]));
      for(let x=x0;x<=x1;x++) for(let z=z0;z<=z1;z++){
        const key=x+100*z;
        if(!bins.has(key)) bins.set(key,[]);
        bins.get(key).push(face);
      }
    }
  }
  // Place small features on the actual triangles, including on coarse LOD.
  function surface(x,z,mesh=dorsal) {
    const local=high?grid.get(mesh).get(cell(x)+100*cell(z))??[]:mesh;
    for(const face of local){
      const a=face[0]*3,b=face[1]*3,c=face[2]*3;
      const u=xyz[b]-xyz[a],v=xyz[b+2]-xyz[a+2],p=xyz[c]-xyz[a],q=xyz[c+2]-xyz[a+2];
      const dx=x-xyz[a],dz=z-xyz[a+2],det=u*q-v*p;
      const s=(q*dx-p*dz)/det, t=(u*dz-v*dx)/det;
      if(s>=-1e-6 && t>=-1e-6 && s+t<=1.000001) return xyz[a+1]*(1-s-t)+xyz[b+1]*s+xyz[c+1]*t;
    }
    return .0075;
  }
  // The crown of a skate's iris hangs over the pupil as a branching
  // fringe. Successive rings wrap the orbit, lid, iris and dark lens.
  function orbit(sign) {
    const x=eyeX,z=sign*eyeZ, size=polar ? .65:1;
    const stops=[
      [1.69,-.00045],[1.48,.0007],[1.28,.0028],[1.07,.0061],[.89,.0105],
      [.79,.0125],[.73,.013],[.70,.0124],[.66,.0121],[.615,.0129],
      [.57,.0137],[.525,.0144],[.49,.0149],[.45,.0154],[.415,.0159],
      [.39,.0162],[.36,.0166],[.29,.0169],[.17,.0172],[0,.01735]
    ];
    const count=master?112:22;
    let prev;
    for(let i=0;i<stops.length;i++){
      if(!master && ![0,2,4,5,7,9,12,15,16,19].includes(i)) continue;
      const [r,h]=stops[i],ring=[];
      for(let j=0;j<(r?count:1);j++) {
        const a=2*PI*j/count, u=cos(a),v=sin(a),inside=max(0,-v*sign);
        const radial=.52+.20*sin(17*a)+.13*sin(37*a+.4)+.12*sin(53*a);
        const lappet=inside*(.27+.40*sq(sin(a*8+.32*sin(a*4)))+.08*cos(33*a));
        const fringe=i<12?0:i<16?(i-12)/4:1;
        const aperture=(1-fringe*(lappet+.045*abs(v)))*(1+.26*fringe);
        const lens=clamp((i-3)/6);
        const px=x+size*(.019*r*u*aperture+.0006*lens-.0019*r*v*sign);
        const pz=z+size*(.015*r*v*aperture*(1-(polar ? .46:.12)*lens)+sign*.0037*lens);
        let c;
        if(i<=5) {
          c=dorsalColor(px,pz);
          const crease=clamp((i-1)*.28);
          c.multiplyScalar(.96+.19*radial-.24*inside);
          c.lerp(col(polar?0x422c29:0x56362e),.59*crease);
          c.lerp(col(polar?0xafa097:0xf5e0c8),crease*max(0,v*sign)*.81);
        } else if(i===6) c=blend(0x3f2926,0xf3d7b7,clamp(.44+.42*v*sign));
        else if(i<=8) c=col(i===7?0x332721:0x130e0b);
        else if(i<16) {
          const lit=clamp(.54*radial+.31*v*sign+.21*sin((i-9)*.55));
          c=blend(polar?0x271f1b:0x381915,polar?0x948272:0xeaaa68,lit);
          if(i===15) c.multiplyScalar(.58);
        } else c=blend(0x050706,0x172023,.31+.25*v);
        const spec=bell(((px-x)/size-.0033)/.00145)*bell(((pz-z)/size-sign*.0037)/.00077);
        // The cornea faces outward under a low inner brow. The lower
        // lid catches more light than the fold next to the forehead.
        const fold=i<6 ? .00087*(radial-.4)*v:0;
        const crown=.79*h-.0019*r*v*sign*clamp((1.66-r)*1.35);
        c.lerp(col(0xeafbf1),.95*spec);
        ring.push(point(px,surface(px,pz)+size*(crown+fold),pz,c));
      }
      if(prev){
        if(r) join(prev,ring);
        else for(let j=0;j<count;j++) tri(prev[j],ring[0],prev[(j+1)%count]);
      }
      prev=ring;
    }
    for(const [dx,dz,r,h] of [[.0033,.0037,.00094,.01364],[-.0032,.0054,.00045,.01324]]){
      relief(x+dx*size,z+dz*size*sign,r*size,r*.72*size,surface,
        [[1,(h-.0004)*size,0x304950],[.72,h*size,0x809d9e],[0,(h+.0003)*size,0xe6fff8]],10);
    }
    // Crescent-shaped inlet with a raised rim, an inner valve and folds.
    const sx=x-.038*size,sz=z+.005*sign, inlet=master?64:14;
    const rings=[[1.22,-.0004],[1.1,.001],[.98,.0034],[.88,.0052],
      [.78,.0058],[.71,.005],[.67,.0041],[.62,.0025],[.53,.0015],[.37,.0009],[0,.00042]];
    prev=null;
    for(let i=0;i<rings.length;i++) {
      if(!master&&i%2===1) continue;
      const [r,h]=rings[i],row=[];
      for(let j=0;j<(r?inlet:1);j++) {
        const a=j*2*PI/inlet, u=cos(a), v=sin(a), valve=clamp((u+.2)*2);
        const pz=sz+size*r*(.015*v+.0018*u*sign);
        const px=sx+size*(r*.012*u-.005*(1-r*r*v*v)-.006*r*v*sign);
        const fold=valve*max(0,sin(23*a+.3))**2;
        const c=i<3?dorsalColor(px,pz):i<6?blend(0x321e21,0xe8c9ab,(polar ? .14:.34)-.28*u+.09*fold):
          blend(0x130f10,0x6a4232,clamp((9-i)*.15+.65*fold));
        row.push(point(px,surface(px,pz)+h*size*(1-.29*u+.21*fold),pz,c));
      }
      if(prev){
        if(r) join(prev,row);
        else for(let j=0;j<inlet;j++) tri(prev[j],row[0],prev[(j+1)%inlet]);
      }
      prev=row;
    }
  }
  for(const sign of [-1,1]){
    if(high) { orbit(sign); continue; }
    const size=polar ? .65:1;
    const eye=[[1,-.001,0x896843],[.62,.009*size,0x70543a],
      [.51,.011*size,0xcb994c,0,.002*size*sign],[.39,.012*size,0x161515,0,.003*size*sign,.71],
      [0,.013*size,0x12161a,0,.003*size*sign]];
    relief(eyeX,eyeZ*sign,.023*size,.016*size,surface,low?[eye[0],eye[1],eye[4]]:eye,low?5:8);
    if (!low) {
      relief(eyeX-.039*size,(eyeZ+.005)*sign,.014*size,.014*size,surface,
        [[1,-.001,0x73573c],[.79,.004*size,0xbf9d6f],[.58,.0026*size,0x392920],[0,.0007,0x151412]],6);
    }
  }

  // The tail tapers from the pelvic girdle, with a free sweeping tip.
  const tail=x=>{
    const t=clamp((.078-x)/.578), tip=clamp((x+.5)/.068);
    // Let the pelvic end disappear inside the back without an exposed
    // cut across the thicker Arctic tail.
    const seat=sq(clamp((x+.008)/.086));
    const w=(.0046+.011*(1-t)+.024*(1-t)**6)*(.16+.84*sqrt(tip))*
      (polar?1.24:1)*(1-.53*seat);
    const h=w*(.68-.18*(1-t)**3);
    const swing=polar ? .020:.048;
    return {z:swing*t*t*sin(4.7*t-1.1), y:.004+h+.014*t*t+.004*seat, w,h};
  };
  const nx=master?196:lod(53,21,9), sides=master?36:lod(12,7,4);
  let prev;
  for(let i=0;i<=nx;i++){
    const x=mix(.078,-.50,i/nx), {z,y,w,h}=tail(x);
    const ring=[];
    for(let j=0;j<sides;j++){
      const a=2*PI*j/sides;
      const pz=z+w*sin(a);
      // Cream saddles break against the lateral keel, with small
      // offset marks in the dark interspaces. Arctic tails are unbarred.
      const keel=high?bell(cos(a)/.18)*clamp((.01-x)/.15):0;
      const back=dorsalColor(x,pz);
      const phase=(low?49:137)*x+.48*sin(51*x)+.65*sin(3*a+28*x)+.25*sin(5*a-486*x);
      const band=clamp(.06+1.2*cos(phase)+.27*sin(3*a)+.4*noise(x,a));
      const c=polar?back:blend(0x332926,0xefdfbc,band).lerp(back,.17+.83*clamp((x+.09)/.12));
      c.multiplyScalar(.84+.24*noise(x,a)+.22*keel);
      if(polar) c.lerp(col(0x40312a),clamp(.12-1.4*cos(a))*.48);
      else c.lerp(col(0xece3d1),clamp(.09-1.65*cos(a)));
      ring.push(point(x,y+h*cos(a),pz+w*.27*keel*sin(a),c));
    }
    if(prev) join(prev,ring);
    else for(let j=1;j<sides-1;j++) tri(ring[0],ring[j],ring[j+1]);
    prev=ring;
  }
  for(let i=1;i<sides-1;i++) tri(prev[0],prev[i+1],prev[i]);

  // The broad pelvic lobe and smaller outer finger share a buried root.
  // Each cross section records X, inner span, outer span and half depth.
  // The anterior finger stands clear of the rounded posterior fan.
  const fan=polar?[
    [.091,.008,.057,.008],[.068,.005,.088,.012],[.042,.005,.098,.013],
    [.006,.006,.100,.014],[-.032,.009,.091,.012],[-.068,.010,.076,.009],
    [-.088,.015,.060,.006],[-.100,.026,.049,.004],[-.104,.036,.039,.0008]
  ]:[
    [.071,.008,.058,.007],[.055,.005,.079,.010],[.034,.005,.092,.010],
    [.011,.006,.095,.011],[-.017,.007,.094,.010],[-.051,.011,.081,.009],
    [-.073,.017,.063,.006],[-.082,.028,.049,.004],[-.085,.037,.040,.0008]
  ];
  const finger=polar?[
    [.089,.029,.061,.005],[.065,.052,.095,.0065],[.043,.083,.121,.006],
    [.018,.109,.137,.004],[.002,.131,.142,.0023],[-.002,.139,.141,.001]
  ]:[
    [.05,.035,.081,.005],[.031,.056,.101,.0065],[.009,.078,.112,.005],
    [-.012,.092,.118,.004],[-.024,.108,.118,.002],[-.027,.113,.115,.001]
  ];
  for(const sign of [-1,1]) for(const rail of low?[fan]:[fan,finger]){
    const isFan=rail===fan;
    const steps=master?4:high&&isFan?2:1;
    const stations=low?[fan[0],fan[3],fan[6],fan[8]]:smoothContour(rail,steps);
    const n=master?(isFan?44:20):lod(isFan?16:8,6,4);
    let prev;
    for(let i=0;i<stations.length;i++){
      const [x,inner,outer,h]=stations[i], t=i/(stations.length-1), ring=[];
      for(let j=0;j<n;j++){
        const a=2*PI*j/n, side=(1+sin(a))/2;
        const span=mix(inner,outer,side), z=sign*span;
        const ray=master?sin(78*side+3*t)*sin(PI*t):0;
        const rim=max(t**4,1-abs(cos(a)));
        const y=.0135+.0021*sin(36*x)+.002*side+h*cos(a)*(.82+.062*ray);
        let c;
        if(cos(a)>-.01) {
          c=dorsalColor(x,z,.056*(1-rim));
          const curl=bell((side-.49-.24*sin(4.2*t))/.104)*(.13+.87*t);
          if(!polar) c.lerp(col(0xeadebf),.74*curl+.12*rim);
          c.multiplyScalar(.86+.12*ray+.11*noise(x,z));
        } else c=polar?polarBelly(x,z,rim):blend(0xe7dbd1,0x8f8272,rim);
        ring.push(point(x,y,z,c));
      }
      if(sign<0)ring.reverse();
      if(prev)join(prev,ring);
      else for(let j=1;j<n-1;j++)tri(ring[0],ring[j],ring[j+1]);
      prev=ring;
    }
    for(let j=1;j<n-1;j++)tri(prev[0],prev[j+1],prev[j]);
  }

  for(const x of [-.341,-.410,-.472]){
    const f=x<-.45 ? (polar ? .32:.39) : polar ? .83:1;
    const contour=[[.030,-.004],[.020,.011],[.007,.021],[-.008,.025],
      [-.016,.024],[-.022,.018],[-.024,.009],[-.029,.003],[-.032,-.004]];
    if(master){
      // Two separate dorsal sails, followed by the lower caudal fold.
      // Sample a fan of fin rays between the embedded root and free edge.
      const edge=smoothContour(contour,10);
      for(const sign of [-1,1]) {
        let prev;
        for(let i=0;i<edge.length;i++){
          const p=i/(edge.length-1), [dx,dy]=edge[i],row=[];
          for(let j=0;j<=12;j++){
            const u=j/12;
            const px=x+f*mix(.026-.054*p,dx,u);
            const t=tail(px),w=sin(p*PI)*(1-u*u);
            const rib=.5+.5*cos(p*90+.5*sin(u*3));
            const y=t.y+t.h+mix(-.0058,dy,u)*f;
            const z=t.z+f*(sign*(.0037*w*(.85+.18*rib))+.002*u*u);
            const c=blend(polar?0x302627:0x332a27,polar?0x87706b:0xd6c9ad,
              .07+.25*u+.09*rib+.11*noise(px,y)+.45*u**8);
            row.push(point(px,y,z,c));
          }
          if(prev) for(let k=1;k<row.length;k++) {
            tri(prev[k-1],prev[k],row[k-1],sign<0);
            tri(row[k-1],prev[k],row[k],sign<0);
          }
          prev=row;
        }
      }
      continue;
    }
    const outline=contour.map(([dx,dy])=>{
      const px=x+f*dx,{z,y,h}=tail(px);
      return point(px,y+h+dy*f,z,dy>.019?0xd3af7c:0x805c39);
    });
    const t=tail(x);
    for(const sign of [-1,1]){
      const center=point(x,t.y+t.h+f*.008,t.z+sign*.0035*f,0x553a29);
      for(let i=0;i<outline.length;i++) tri(center,outline[i],outline[(i+1)%outline.length],sign<0);
    }
  }

  function spine(x,z,r,base){
    if(master){
      // Enamelled, recurved point with fluted basal shield. The Arctic
      // species has pronounced star-shaped feet on the main thorn row.
      const phase=2*PI*noise(x,z), flutes=polar?10:14;
      const n=(r>.005?4:2)*flutes;
      const profile=[
        [1.25,-.13,0,0x443529],[1.13,.025,0,polar?0x65594c:0x7b5b39],
        [.90,.14,.02,polar?0xb6a598:0xc5a56c],[.62,.32,.025,0xa58c6c],
        [.49,.59,.07,0xbb9b6f],[.37,.89,.21,0xcbb089],
        [.23,1.11,.45,0xd7bf98],[.125,1.30,.72,0xe7d2ac],[0,1.44,1.08,0xe9dabb]
      ];
      const y=base(x,z);
      const skin=dorsalColor(x,z);
      const stature=(polar ? .70:.86)*(.81+.34*noise(x+1,z));
      let prev;
      for(const [rad,h,bend,tint] of profile) {
        const row=[];
        for(let j=0;j<(rad?n:1);j++){
          const a=2*PI*j/n, flute=cos(flutes*a+phase);
          const relief=rad*rad*((polar ? .17:.042)*flute+.037*sin(3*a+phase));
          const px=x+r*((rad+relief)*cos(a)-bend);
          const pz=z+r*((rad+relief)*sin(a)*.83+.08*bend*sin(phase));
          const py=mix(base(px,pz),y,clamp(1-rad))+r*h*stature;
          // Soft pigmented bases, with just the exposed enamel catching light.
          const c=col(tint).lerp(skin,clamp((polar ? .64:.32)+.39*rad-.21*h));
          c.multiplyScalar(.84+.09*sin(a+phase)+.15*flute*rad);
          row.push(point(px,py,pz,c));
        }
        if(prev) {
          if(rad) join(prev,row);
          else for(let j=0;j<n;j++) tri(prev[j],row[0],prev[(j+1)%n]);
        }
        prev=row;
      }
      return;
    }
    const profile=[[1,-.0011,0x452f21],[.58,r*.4,polar?0x705449:0x92816a,-r*.09],
      [0,r*(polar?1.03:1.26),0xe8d5ae,-r*.98]];
    relief(x,z,r,r*.83,base,high?profile:[profile[0],profile[2]],polar?lod(10,6,3):lod(5,4,3));
  }
  const n=polar?lod(29,29,13):lod(39,23,13);
  function tailBack(x,z){
    const t=tail(x);
    return t.y+t.h*sqrt(clamp(1-sq((z-t.z)/t.w)));
  }
  for(let i=0;i<n;i++){
    const x=mix(.31,-.305,i/(n-1))+.0038*(noise(i,88)-.5);
    const r=(polar ? .0042+.0027*bell((x+.017)/.145):.0039+.00145*bell(x/.155))*
      (high ? .81+.33*noise(i,2):1);
    if(x>.006 && x<.078) {
      spine(x,.0013*(noise(x,i)-.5),r,(px,pz)=>max(surface(px,pz),tailBack(px,pz)));
    }
    else if(x>.022) spine(x,.0013*(noise(x,i)-.5),r,surface);
    else{
      const t=tail(x);
      spine(x,t.z,r,high?tailBack:()=>t.y+t.h);
    }
  }
  if(high) for(const sign of [-1,1]) {
    const shoulders=polar?[[.274,.065,.0051],[.266,.079,.0057],[.246,.071,.0043]]:
      [[.28,.06,.006],[.25,.077,.007],[.217,.065,.005],[.19,.083,.006],[.15,.064,.005],[.08,.042,.005]];
    for(const [x,z,r] of shoulders) {
      spine(x+.005*(noise(x,sign)-.5),z*sign,r*(.87+.19*noise(z,sign)),surface);
    }
    const orbitScale=polar ? .65:1;
    for(const [x,z,r] of [[.034,-.002,.0038],[.003,-.024,.0031],[-.063,.009,.0035]]) {
      spine(eyeX+x*orbitScale,(eyeZ+z*orbitScale)*sign,r*orbitScale,surface);
    }
    if(!polar) for(let i=0;i<13;i++){
      const x=-.015-i*.021,t=tail(x);
      spine(x,t.z+.68*t.w*sign,.0036,master?tailBack:()=>t.y+.69*t.h);
    }
  }
  if(master) {
    if(polar) spine(-.375,tail(-.375).z,.0031,tailBack);
    // Fine placoid scales scattered over the disc and snout. Only a
    // fraction of the scales stand high enough to break the silhouette.
    for(let k=1;k<sections.length-5;k++) {
      const [span,a,b]=sections[k];
      if(span<.012) continue;
      for(let i=0;i<(polar?9:7);i++) for(const side of [-1,1]){
        const x=mix(a,b,.055+.89*noise(k*side,i)),z=span*side;
        if((x>.303&&x<.424&&span<.070)||b-a<.044) continue;
        const r=(.00057+.00092*sq(noise(z,x)))*(polar ? .89:1);
        const c=dorsalColor(x,z);
        relief(x,z,r,r*.78,surface,[[1,-r*.23,c],[.69,r*.26,c.clone().multiplyScalar(1.12)],
          [0,r*.87,polar?0x9b8984:0xd5c6af,-r*.88]],4);
      }
    }
  }

  if(master) {
    // Pinpoint cutaneous pores fan from the tip toward the outer
    // orbital folds, without crossing the eyes or breaking the rim.
    for(const sign of [-1,1]) for(let band=0;band<3;band++){
      for(let i=0;i<23;i++){
        const u=i/22, key=noise(19*i+band,sign);
        const x=.468-.012*band-.064*u+.003*key;
        const z=sign*(.011+.007*band+(.055+.005*band)*u+.003*noise(x,band));
        const size=(.00039+.00034*key)*(polar ? .93:1);
        relief(x,z,size,size*.84,surface,
          [[1,-.000035,dorsalColor(x,z)],[.61,.00008,polar?0x7e6258:0xad9c88],
          [0,.000038,0x322322]],6);
      }
    }
    const underside=(x,z)=>surface(x,z,ventral);
    const pale=polar?0xecd9ce:0xeee1d6;
    // Two curled lips flank the opening. The negative outside height
    // buries the ends of each fold in the pale skin of the abdomen.
    const folds=[
      [-1,-.19,pale],[-.87,.10,pale],[-.64,.38,0xcaa087],
      [-.47,.54,0xd8b59b],[-.36,.52,0xc99a80],[-.28,.39,0x85504a],
      [-.19,.14,0x402127],[0,.09,0x231520],[.15,.13,0x382126],
      [.24,.39,0x7f4743],[.35,.78,0xcd987c],[.45,.86,0xebc5a4],
      [.62,.63,0xd1a58d],[.82,.25,pale],[1,-.24,pale]
    ];
    function ventralFold(x,z,length,width,depth,bow,slant,count,jaw=false){
      let prev;
      for(let j=0;j<=count;j++){
        const p=2*j/count-1, arc=sqrt(clamp(1-p*p));
        const pz=z+length*.5*p;
        const px=x+bow*p*p+slant*p+(jaw ? .0009*cos(3*PI*p):0);
        const row=[];
        for(const [u,h,tint] of folds){
          const xx=px+width*u*(.08+.92*arc);
          const ripple=.94+.06*cos(37*p+u);
          const relief=depth*h*(.08+.92*arc)*ripple;
          const fade=clamp(.68*abs(p)**3+.63*abs(u)+.09);
          const color=blend(tint,pale,jaw?fade:clamp(.16+.83*fade));
          if(polar&&!jaw&&x<.34)color.lerp(polarBelly(xx,pz,0),.21+.78*fade);
          row.push(point(xx,underside(xx,pz)-relief,pz,color));
        }
        if(prev) for(let k=1;k<row.length;k++){
          tri(prev[k-1],prev[k],row[k]);
          tri(prev[k-1],row[k],row[k-1]);
        }
        prev=row;
      }
    }
    ventralFold(.349,0,polar ? .112:.088,.0083,.0027,polar ? .008:.006,0,64,true);
    for(const sign of [-1,1]){
      for(let j=0;j<5;j++){
        ventralFold(.313-.014*j,sign*(.059-.0028*j),.029-.0016*j,.0049-.00023*j,
          .00161-.00008*j,-.0026,-(.0026-.0004*j)*sign,24);
      }
      ventralFold(.379,sign*.032,.018,.0066,.0023,-.004,.0045*sign,32);
    }
    // Nasal curtain between the nostrils, with a fine scalloped fringe.
    let previous;
    for(let j=0;j<=56;j++){
      const t=2*j/56-1,z=t*.029, curl=.0006*cos(48*t+.6*sin(t*6));
      const row=[];
      for(let i=0;i<=13;i++){
        const s=i/13,x=mix(.354+.004*t*t+curl,.391-.012*t*t,s);
        const h=.0022*(.51+.49*sin(PI*(.33+s)))*(1-t*t)+curl*exp(-9*s)*.45;
        const c=blend(0xb88270,pale,.35+.64*(1-exp(-s*9)));
        row.push(point(x,underside(x,z)-h+.0005*s,z,c));
      }
      if(previous) for(let i=1;i<row.length;i++){
        tri(previous[i-1],previous[i],row[i-1]);
        tri(previous[i],row[i],row[i-1]);
      }
      previous=row;
    }
    // Openings of the electrosensory canals fan out from both sides of
    // the snout. Follow the real ventral triangles even at the margins.
    for(const sign of [-1,1]) for(let band=0;band<4;band++) {
      for(let i=0;i<19;i++){
        const t=i/18, u=noise(i,band*sign);
        const x=.395+.011*band+.040*t-.028*sq(1-t)+.003*u;
        const z=sign*(.052+.007*band-(.043+.006*band)*t+.004*noise(x,t));
        const r=.00036+.00036*u;
        const center=point(x,underside(x,z)-.00021,z,0x714e44), ring=[];
        for(let j=0;j<6;j++){
          const a=j*PI/3,px=x+cos(a)*r,pz=z+sin(a)*r;
          ring.push(point(px,underside(px,pz)-.00005,pz,0xc8ab91));
        }
        for(let j=0;j<6;j++) tri(center,ring[j],ring[(j+1)%6]);
      }
    }
  } else if(!low){
    // Five paired gill slits, nostrils and curved mouth on the pale belly.
    function slit(x,z,width,length,bow,n){
      let prev;
      for(let i=0;i<=n;i++){
        const u=i/n, pz=z+length*(u-.5), px=x+bow*sq(u*2-1);
        const row=[];
        for(const side of [-1,1]){
          const xx=px+side*width*(.12+.88*sin(PI*u));
          row.push(point(xx,surface(xx,pz,ventral)-.00065,pz,side<0?0x5e4035:0xb7846a));
        }
        if(prev){tri(prev[0],prev[1],row[1]);tri(prev[0],row[1],row[0]);}
        prev=row;
      }
    }
    slit(.35,0,.0024,.083,.007,high?12:6);
    for(const s of [-1,1]){
      slit(.373,.031*s,.0028,.018,s*.004,high?5:3);
      for(let i=0;i<5;i++) slit(.313-.014*i,s*(.056-.0025*i),.0019,.028-.0015*i,-.004,high?5:2);
    }
  }

  if(polar) for(let i=0;i<xyz.length;i+=3){
    const x=xyz[i];
    xyz[i]=x-.099*(1-4*x*x);
    xyz[i+1]=.002+(xyz[i+1]-.002)*(1.12+.21*bell((x-.21)/.13));
    xyz[i+2]*=1.17;
  }
  for(let i=0;i<colors.length;i++)colors[i]=clamp(colors[i]);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(faces);
  geometry.translate(0,-.002,0);
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide}));
  mesh.name=polar?'Amblyraja hyperborea':'Raja clavata';
  group.add(mesh);
  return group;
}
