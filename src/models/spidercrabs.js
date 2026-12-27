import * as T from '../../vendor/three/three.module.js';

export const ids = ['great-spider-crab', 'long-legged-spider-crab', 'toad-crab'];
const { sin, cos, exp, min, max, abs, PI } = Math;
const V = (x, y, z) => new T.Vector3(x,y,z);
const up = V(0,1,0);
const mix = (a,b,t) => a + t*(b-a);
const clamp = t => min(1,max(0,t));
const bell = t => exp(-t*t);
const between = (p,q,t) => p.clone().lerp(q,t);
const sides = [-1,1];
// Coherent pigment patches on the dorsal cuticle, independent of mesh density.
function patch(x,z) {
  const i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j;
  const hash=(u,v)=>{
    let n=Math.imul(u,17312829)^Math.imul(v,83613863);
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    return (n^(n>>>16))/2147483648;
  };
  const u=a*a*(3-2*a),v=b*b*(3-2*b);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}

// Length unit is the carapace including its paired rostral teeth.
// Stations progress from posterior margin to forehead. Each has an X,
// half breadth, dorsal height, ventral depth and rise of the rim.
const profiles = [
  [[-.5,0,0,0,.02],[-.473,.151,.076,.064,.02],[-.407,.28,.119,.083,.014],
   [-.29,.367,.172,.108,.01],[-.176,.393,.179,.12,0],[-.077,.376,.174,.12,0],
   [.021,.332,.166,.118,.003],[.12,.273,.153,.108,.008],[.186,.247,.13,.1,.01],
   [.25,.234,.114,.091,.014],[.273,.204,.098,.086,.016],[.307,.155,.08,.073,.018],
   [.348,.126,.07,.068,.021],[.388,.081,.048,.043,.023],[.412,0,0,0,.026]],
  [[-.5,0,0,0,.02],[-.46,.119,.073,.067,.018],[-.382,.197,.112,.092,.01],
   [-.26,.242,.134,.118,0],[-.13,.221,.149,.127,0],[-.01,.18,.142,.116,.01],
   [.097,.144,.134,.103,.016],[.166,.128,.112,.095,.018],[.21,.111,.094,.084,.022],
   [.292,.078,.061,.065,.029],[.326,.051,.035,.035,.045],[.347,0,0,0,.054]],
  [[-.5,0,0,0,.024],[-.47,.163,.073,.065,.021],[-.39,.294,.124,.087,.017],
   [-.295,.369,.148,.101,.008],[-.2,.392,.162,.117,0],[-.09,.379,.159,.118,0],
   [.006,.322,.149,.118,.003],[.095,.247,.135,.107,.005],[.133,.232,.123,.102,.009],
   [.163,.246,.114,.098,.012],[.212,.285,.104,.088,.016],[.231,.244,.094,.084,.017],
   [.25,.173,.081,.075,.019],[.314,.121,.066,.065,.018],[.347,.076,.044,.045,.021],
   [.368,0,0,0,.023]]
];

export function build(id,detail='high') {
  const species = ids.indexOf(id), long = species===1, toad = species===2;
  const size = [.083,.016,.049][species];
  const level = ['low','medium','high','master'].indexOf(detail);
  const master = level===3, high = level>=2, low = level===0;
  const lod = (l,m,h,f) => [l,m,h,f][level];
  const H = long ? .47 : toad ? .319 : .326;
  const [rust,shadow,orange,ochre,cream,horn] = [
    [0x78502c,0x301b14,0x945325,0xb68c51,0xede7cb,0x493520],
    [0x765131,0x351d17,0x94462b,0xba8854,0xedd9b9,0x594429],
    [0xc65e48,0x603931,0xdf7850,0xd09b78,0xf3e6d2,0x652e29]
  ][species];
  const silt = long?0xada07e:toad?0xb4afa1:0x999267;
  const weed = long?0x653128:toad?0x784336:0x545026;
  const P=[], C=[], I=[], palette=new Map();
  let state = 5837+81*species;
  const rand = () => (state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  function color(c) {
    if(c.isColor) return c;
    if(!palette.has(c)) palette.set(c,new T.Color(c));
    return palette.get(c);
  }
  const blend = (c,d,t) => color(c).clone().lerp(color(d),clamp(t));
  function put(p,c,k=1) {
    const {r,g,b}=color(c);
    C.push(min(1,k*r),min(1,k*g),min(1,k*b));
    P.push(p.x*size,p.y*size,p.z*size);
    return P.length/3-1;
  }
  function rings(n,count,first,last,emit) {
    const start=P.length/3;
    for(let j=0;j<count;j++) for(let i=0;i<n;i++) {
      emit(j,i*2*PI/n,i);
      const a=start+j*n+i,b=start+j*n+(i+1)%n;
      if(j) I.push(a-n,b-n,a, b-n,b,a);
      else if(first!=null) I.push(first,b,a);
      if(j===count-1 && last!=null) I.push(a,b,last);
    }
  }
  // Sweep flattened shell segments, keeping a continuous frame through flexures.
  // Each station consists of centre, radius and pigment.
  function tube(path,n,flat=1,u=up,grain=0) {
    const end=path.length-1, tip=path[end], seed=path[0][0].z*113;
    const count=tip[1] ? end+1 : end;
    let v;
    rings(n,count,low?null:put(path[0][0],path[0][2],.73),
      put(tip[0],tip[2]),(j,a,i)=>{
        if(!i) {
          const dir=V();
          if(j) dir.add(path[j][0].clone().sub(path[j-1][0]).normalize());
          if(j<end) dir.add(path[j+1][0].clone().sub(path[j][0]).normalize());
          dir.normalize();
          if(abs(dir.dot(u))>.993) u=abs(dir.x)<.8?V(1,0,0):V(0,0,1);
          v=dir.clone().cross(u).normalize();
          u=v.clone().cross(dir);
        }
        const [p,r,c]=path[j];
        const norm=u.clone().multiplyScalar(flat*cos(a)).addScaledVector(v,sin(a));
        const stipple=grain ? patch(j*1.71+seed+2*cos(a),9.67*sin(a)+3.97*cos(a)) : 0;
        const cloud=grain ? patch(j*.267+seed+cos(2*a),3*sin(a+seed)) : 0;
        const radius=r*(1+grain*(.057*stipple+.033*cos(4*a)+.029*cloud));
        const paint=grain?blend(c,stipple>.71?cream:cloud<0?shadow:silt,
          grain*(stipple>.71?.224:.52*abs(cloud))):c;
        put(p.clone().addScaledVector(norm,radius),paint,
          .86+.128*norm.y+grain*(.23*stipple+.104*cloud));
      });
  }
  function oval(p,rx,ry,rz,c,n=lod(4,5,7,12),eye=false) {
    const m=Math.floor(n/2)-1;
    rings(n,m,put(V(p.x-rx,p.y,p.z),c),put(V(p.x+rx,p.y,p.z),c),(j,a,i)=>{
      const b=PI*((j+1)/(m+1)-.5),x=sin(b),y=cos(a)*cos(b),z=sin(a)*cos(b);
      let paint=c;
      if(eye) {
        const f=.597*x+.75*y+.286*z*Math.sign(p.z);
        const flash=clamp((f-.97)/.03);
        const outer=.63*x+.24*y+.738*z*Math.sign(p.z);
        const facet=abs(sin(i*27+j*92));
        paint=blend(c,toad?0xac4434:0xb67c45,.18*facet+.17*clamp(.65-outer));
        paint=blend(paint,0x180f0b,clamp((outer-.86)*8)*.74);
        paint=blend(paint,cream,bell((outer-.08)/.126)*.47);
        if(high) paint=blend(paint,0xe5fbec,flash*flash*.87);
      }
      put(V(p.x+rx*x,p.y+ry*y,p.z+rz*z),paint,.92+.12*y);
    });
  }
  function point(p,q,r,c=rust,d=cream,n=lod(3,3,4,6)) {
    tube([[p,r,c],[q,0,d]],n);
  }
  function hook(p,dir,len,rad,tilt,c=ochre) {
    const q=p.clone().addScaledVector(dir,len);
    tube([[p,rad,c],[between(p,q,.67).addScaledVector(tilt,len*.13),rad*.62,c],
      [q.clone().addScaledVector(tilt,len*.4),rad*.36,cream],
      [between(p,q,.85).addScaledVector(tilt,len*.65),0,ochre]],3);
  }

  // Each clump has a common anchor, with very short diverging hairs and flecks
  // of sediment. The asymmetrical fringe breaks the silhouette in close views.
  function fouling(p,n,d,scale) {
    const edge=n.clone().cross(d).normalize();
    const ground=rand()<.44?weed:silt;
    const color=blend(ground,rand()<.54?shadow:ochre,rand()*.82);
    const length=scale*(.39+.87*rand());
    const q=p.clone().addScaledVector(n,length).addScaledVector(d,scale*(rand()-.4));
    const w=scale*(.11+.17*rand());
    point(p,q,w,color,rand()<.34?cream:ground,3);
    if(rand()<.72){
      const tip=q.clone().addScaledVector(n,scale*rand()).addScaledVector(edge,scale*(rand()-.5));
      point(between(p,q,.36),tip,w*.35,color,rand()<.64?ochre:cream,3);
    }
  }

  const profile=profiles[species];
  const final=profile.length-1;
  // Sculpt the cardiac and gastric areas, paired branchial lobes and grooves.
  function carapace(t,a,emit=false) {
    const j=min(final-1,Math.floor(t)),d=t-j, A=profile[j],B=profile[j+1];
    function section(k) {
      const prev=profile[max(0,j-1)][k], next=profile[min(final,j+2)][k];
      return mix(A[k],B[k],d*d*(3-2*d))+.5*d*(1-d)*((1-d)*(B[k]-prev)-d*(next-A[k]));
    }
    const x=section(0),w=section(1),cy=cos(a),sz=sin(a);
    let z=w*sz;
    const az=abs(z)*(long?1.35:toad?1.07:1), back=clamp(cy*3);
    const branch=bell((x+.184)/.158)*bell((az-.207)/.119);
    const centre=bell((x+.196)/.104)*bell(az/.083);
    const gastric=bell((x-.074)/.15)*bell((az-.044)/.117);
    const neck=bell((x+.049-.72*az)/.021)*bell(az/.197);
    const seam=bell((az-.101-.05*cos(8*x+1.5))/.019)*bell((x+.17)/.162);
    const groove=max(neck,seam);
    const flake=patch(43*x+.19*cos(41*z),48.42*z);
    const blot=patch(11.47*x+.35*cos(34*z),10.66*z+.37*sin(16*x));
    const dust=patch(93*x+36*z+.47*flake,84*z-51*x+.49*blot);
    const sculpt=(.038*branch+.034*centre+.029*gastric-.016*groove)*back;
    const texture=high?(.005*flake+.003*blot+(master?.0048*dust:0))*back:0;
    const edge=bell((cy-.096)/.093);
    z*=1+edge*.029+(high?.013*flake+.007*dust:0);
    const y=H+section(4)+cy*section(cy>0?2:3)+sculpt+texture;
    const p=V(x,y,z);
    if(emit) {
      const tint=blot+.61*flake+.23*patch(24*x,25*z);
      let c=blend(rust,tint>0?ochre:shadow,.63*abs(tint));
      const lichen=patch(6.72*x+22,7.68*z+.34*blot)+.33*flake;
      c=blend(c,weed,(lichen-.21)*(toad?.68:1.7));
      // Irregular deposited silt catches on the perimeter and posterior lobes.
      const deposit=clamp(.34-cy*.21-.28*x+.26*dust-.39*lichen);
      c=blend(c,silt,deposit*(toad?.79:.51));
      c=blend(c,cream,(dust-.47+.16*flake)*(master?.68:.28));
      c=blend(c,cream,clamp(-cy*1.6+.012)+.087*edge);
      put(p,c,(.93+.21*flake+.19*dust-.31*groove+.08*edge)*(.79+.21*back));
    }
    return p;
  }
  const steps=lod(8,14,39,146), perimeter=lod(7,13,32,124);
  rings(perimeter,steps-1,put(carapace(0,0),ochre),put(carapace(final,0),rust),
    (j,a,i)=>{
      // Break regular rows of highlights. Concentrate samples above the rim.
      const delta=high?.17*patch(1.97*j,i*2.23):0;
      const angle=high?a-.22*sin(a)+.76*patch(i*1.63,j*3.14)/perimeter:a;
      carapace((j+1+delta)*final/steps,angle,true);
    });

  // Low, calcified bosses, with minute scattered granules around the larger ones.
  function boss(p,r) {
    const c=blend(rust,ochre,.11+rand()*.53);
    if(master) {
      const dir=V(p.x*.68,1,p.z*2.3).normalize();
      const at=(t,w,d)=>[p.clone().addScaledVector(dir,t*r),r*w,d];
      tube([at(-.52,1.31,rust),at(.12,1,c),at(.53,.63,c),at(.71,.37,ochre),
        at(.78,0,blend(ochre,cream,.21))],10,1,V(1,0,0),.82);
    } else point(p.clone().addScaledVector(up,-r*.54),p.clone().addScaledVector(up,.88*r),1.23*r,rust,ochre,5);
  }
  if(high) {
    for(const [t,a,r] of [[.19,0,.025],[.297,0,.037],[.417,0,.021],
      [.22,.75,.021],[.305,.69,.033],[.362,1.16,.022],[.396,.59,.02],
      [.494,.28,.024],[.553,.97,.023],[.637,.38,.015],[.719,.86,.016]]) {
      for(const s of a?sides:[1]) boss(carapace(t*final,s*a),r*(long?.72:toad?.53:.62)*(.92+rand()*.17));
    }
    const fringe=master?[1030,462,877][species]:66;
    for(let i=0;i<fringe;i++) {
      const t=.058+rand()*.841, a=(rand()-.5)*3.36;
      const p=carapace(t*final,a);
      const n=V(p.x*.87,cos(a),sin(a)).normalize();
      const haze=patch(14*p.x,16*p.z);
      const scale=(long?.032:toad?.021:.024)*(.78+.49*haze);
      fouling(p.addScaledVector(n,master?-scale*.19:-.009),n,V(1,0,0),scale);
    }
    if(master) {
      // Small, flattened sand grains in patches among the setae. Each fleck
      // has its own normal and an embedded, darker edge.
      const anchors=long?109:223;
      for(let k=0;k<anchors;k++) {
        const t=.124+rand()*.654, a=(rand()-.5)*3.13;
        const coat=patch(7.2*t,3.66*a);
        const count=4+Math.round((1+coat)*3);
        for(let i=0;i<count;i++) {
          const theta=a+.21*(rand()-.5);
          const p=carapace(final*(t+.037*(rand()-.5)),theta);
          const n=V(p.x*.81,cos(theta),sin(theta)).normalize();
          const axis=n.clone().cross(V(1,0,0)).normalize();
          const d=axis.clone().cross(n), r=.003+.006*rand()**2;
          const c=blend(coat>.22?ochre:silt,rand()<.47?shadow:cream,rand()*.83);
          const q=p.clone().addScaledVector(n,.51*r);
          tube([[p.addScaledVector(n,-.71*r),r,blend(c,shadow,.35)],
            [q,r*.67,c],[q.clone().addScaledVector(n,r*.18).addScaledVector(d,r*.25),0,c]],4,
            .47+.42*rand(),axis);
        }
      }
      for(let i=0;i<399;i++) {
        const t=final*(.104+rand()*.736),a=rand()*2.98-1.49;
        const p=carapace(t,a);
        const normal=V(p.x,sin(PI/2-abs(a)),sin(a)).normalize();
        const r=.0026+.006*rand()**2;
        const base=p.clone().addScaledVector(normal,-r*.59);
        if(i%5===0) boss(p,r*1.32);
        else point(base,p.clone().addScaledVector(normal,r*.77),r*1.23,rust,ochre,5);
        if(long || i%4===0) hook(base,normal,(long?.033:.016)*(.56+rand()),
          long?.00175:.00136,V(-1,0,.34*sin(t*10)),i%3?ochre:shadow);
      }
      // Pale ventral sternites and the tucked, articulated abdominal flap.
      for(const s of sides) for(let i=0;i<5;i++) {
        const x=-.321+i*.111;
        oval(V(x,H-.086,s*(long?.112:.149)),.083,.044,long?.08:.096,
          blend(cream,ochre,.1+i*.051),16);
      }
      for(let i=0;i<7;i++) {
        const w=[.146,.135,.119,.108,.094,.086,.069][i]*(long?.77:1);
        const x=-.425+.092*i, y=H-.124+.045*bell(i/1.26);
        const p=V(x,y,0);
        oval(p,.067,.024,w,blend(cream,ochre,.21),18);
        tube([[-1,.33],[-.79,.81],[0,1],[.79,.81],[1,.33]].map(([z,r])=>
          [V(x+.043-.01*z*z,y-.016+.009*z*z,z*w),.004*r,ochre]),6);
      }
    }
  }

  // A spray of filamentous red algae on the longer Macropodia legs.
  // Paired branchlets thin out towards the kinked tips of the main axes.
  function spray(root,length,azimuth) {
    const base=rand()<.7?0x753128:0x78342f;
    const tip=rand()<.59?0xb26642:0xcc9770;
    const n=master?5:2;
    for(let i=0;i<n;i++) {
      const a=azimuth+(rand()-.5)*2.21;
      const outside=V(cos(a),rand()*.86-.29,sin(a)).normalize();
      const across=V(-sin(a),0,cos(a));
      const l=length*(.55+rand()*.68);
      const stem=t=>root.clone().addScaledVector(outside,l*t)
        .addScaledVector(up,l*t*(.49-.28*t+.18*sin(6*t+i)))
        .addScaledVector(across,l*t*.16*sin(10*t+2*i));
      const branches=master?8:3;
      tube(Array.from({length:branches+1},(_,j)=>{
        const t=j/branches;
        return [stem(t),l*(1-t)**.51*(master?.023:.037),blend(base,tip,t*.8)];
      }),3);
      for(let j=1;j<branches;j++){
        const t=j/branches,flip=j%2===0?1:-1;
        const p=stem(t), h=l*(1-t*.71)*(.31+.2*rand());
        const q=p.clone().addScaledVector(outside,h*.54)
          .addScaledVector(across,h*flip).addScaledVector(up,h*(rand()-.29));
        const r=between(p,q,.47).addScaledVector(up,h*.23);
        if(!master){
          point(p,q,l*.03,base,tip);
          continue;
        }
        tube([[p,l*.02,base],[r,l*.012,blend(base,tip,.56)],[q,0,tip]],3);
        for(const side of sides){
          const bud=between(r,q,rand()*.58);
          point(bud,bud.clone().addScaledVector(up,h*(.26+.12*rand())*side).addScaledVector(across,h*flip*.47),
            l*.012,base,tip,3);
        }
      }
    }
  }

  // Thin, branched pieces of olive algae on Hyas.
  function tuft(root,length,azimuth,red) {
    const green = red ? 0x842f32 : 0x504f1f;
    const tip = red ? 0xdf7650 : 0xab9d45;
    const count=master?6:2;
    for(let i=0;i<count;i++) {
      const a=azimuth+1.17*sin(i*11.74);
      const outward=V(cos(a),0,sin(a)), transverse=V(-sin(a),0,cos(a));
      const l=length*(1-.086*i);
      const stalk=t=>root.clone().addScaledVector(outward,l*t*(.29+.46*t))
        .addScaledVector(up,l*t*(.76+.29*sin(12*i)-t*.31))
        .addScaledVector(transverse,l*.081*sin(t*5.34+i)*t);
      if(!master) {
        tube([[root,l*.027,green],[stalk(.62),l*.061,green],[stalk(1),0,tip]],3,.31);
        continue;
      }
      const knots=Array.from({length:11},(_,j)=>[stalk(j/10),l*.017*(1-j*.096),blend(green,tip,j*.072)]);
      tube(knots,5);
      for(let j=1;j<=7;j++) {
        const t=.105*j+.11,side=j%2?1:-1,base=stalk(t);
        const leaf=(u,w,c)=>[base.clone().addScaledVector(transverse,l*(.32-t*.18)*u*side)
          .addScaledVector(outward,l*u*(.079+.17*t))
          .addScaledVector(up,l*u*(.36-.14*t-.23*u+.058*sin(a*27+j))),
            l*w,c];
        tube([leaf(0,.009,green),leaf(.36,.028,green),leaf(.71,.033,blend(green,tip,.31)),
          leaf(.92,.015,blend(green,tip,.63)),leaf(1,0,tip)],5,.238,
          V(cos(a),.27*sin(j*2),sin(a)));
      }
    }
  }
  if(high && long) {
    spray(carapace(.363*final,-.74),.19,-1.82);
    spray(carapace(.57*final,.39),.14,1.96);
  } else if(high && !toad) {
    tuft(carapace(.361*final,-.77),.147,-2.28,false);
    tuft(carapace(.57*final,.49),.113,1.961,true);
    if(master) {
      tuft(carapace(.305*final,-.81),.085,-1.8,false);
      tuft(carapace(.329*final,.768),.121,2.4,false);
    }
  }
  // Calcareous acorn barnacles on an older Hyas shell. Six irregular plates
  // narrow around a recessed, slit-like operculum.
  if(!long && !toad && high) {
    for(const [t,a,r] of [[.284,.24,.051],[.357,.188,.033],[.246,.42,.028],
      [.478,-.5,.03],[.513,-.49,.02],[.443,-.617,.015]]) {
      const p=carapace(t*final,a),dir=V(p.x*.74,1,p.z*2.3).normalize();
      const u=dir.clone().cross(V(1,0,0)).normalize(),v=dir.clone().cross(u);
      const profile=master?[[-.43,1.22,0x846452],[.07,1.06,0xbfa48a],
        [.17,1.03,0xccb797],[.45,.86,0xc8b39d],[.73,.66,0xe0c7a2],[.91,.59,0xf7eacc],
        [.9,.465,0xf9f5df],[.67,.46,0x785a48],[.61,.39,0x45332d],
        [.687,.35,0xb8a393],[.688,.21,0x917469]] :
        [[-.24,1.17,0x927460],[.88,.61,cream]];
      rings(master?36:7,profile.length,null,put(p.clone().addScaledVector(dir,r*.55),0x322322),(j,b,i)=>{
        const [h,w,c]=profile[j], wall=sin(b*6+.21), ridge=sin(b*13);
        const g=master && i%6===0;
        const x=p.clone().addScaledVector(dir,r*(h+.092*wall+.048*ridge))
          .addScaledVector(u,r*w*cos(b)*(j>7?.694:1))
          .addScaledVector(v,r*w*sin(b));
        put(x,c,(g?.64:1)*(.93+.093*ridge+.073*wall));
      });
    }
  }

  // Independent lamellae at the ends of each hard limb segment overlap
  // the more flexible, darker membranes around the joint.
  function segment(p,q,r,w,j) {
    const axis=q.clone().sub(p).normalize();
    const v=axis.clone().cross(abs(axis.y)>.91?V(1,0,0):up).normalize();
    const u=v.clone().cross(axis);
    const seed=43*p.x+63*q.z;
    const sample=t=>between(p,q,t).addScaledVector(u,.137*r*sin(PI*t));
    const limb=[];
    const m=j===0?9:j===2?21:35;
    for(let k=0;k<=m;k++) {
      const t=k/m;
      const lip=bell((t-.089)/.052)+bell((t-.912)/.04);
      const notch=bell((t-.157)/.032)+bell((t-.82)/.031);
      const radius=mix(r,w,t)*(.736+.26*sin(PI*t)**.48+.134*lip-.05*notch);
      const band=bell((t-.23+.03*cos(seed))/.069)+bell((t-.806+.046*sin(seed))/.076);
      let paint=blend(rust,orange,.43+.41*sin(7*t+seed));
      paint=blend(paint,weed,.31+.22*sin(t*12+seed));
      paint=blend(paint,silt,band*(long?.31:toad?.56:.197)+lip*.26);
      if(k===0 || k===m) paint=blend(shadow,rust,.33);
      limb.push([sample(t),radius,paint]);
    }
    tube(limb,j===0?12:18,j===1?1.148:1.022,u,1.09);
    const radius=w*.897;
    oval(q,radius,radius,radius,blend(rust,silt,.37),12);
    if(j===0) return;
    for(let i=0;i<(j===2?24:47);i++){
      const t=.06+.89*rand(),a=rand()*PI*2;
      const n=u.clone().multiplyScalar(cos(a)).addScaledVector(v,sin(a));
      const r0=mix(r,w,t);
      const base=sample(t).addScaledVector(n,r0*.79);
      fouling(base,n,axis,(long?.03:toad?.021:.026)*(.52+.91*rand()));
    }
    // Aligned rows of granules and setae along the dorsal and ventral edges.
    for(let i=0;i<(long?29:19);i++) {
      const t=.084+.826*rand(), x=sample(t), d=mix(r,w,t);
      const theta=rand()*.51+(i%3===0?PI:0)+(i%2?.48:-.47);
      const n=u.clone().multiplyScalar(cos(theta)).addScaledVector(v,sin(theta));
      const base=x.clone().addScaledVector(n,d*.767);
      if(i%3===1) {
        const length=d*(long?1.84:.74)*(.54+rand()*.8);
        hook(base,n,length,.052*d,axis,i%2?ochre:rust);
      } else {
        const length=d*(long?.72:.512);
        const tip=base.clone().addScaledVector(n,length).addScaledVector(axis,.72*length);
        point(base,tip,.139*d,ochre,cream,4);
      }
    }
  }
  // All four pairs have their own stance. The first two Macropodia legs
  // reach far out, while its shorter rear legs end in recurved hooks.
  function walk(s,j) {
    const sign=(j%2?-1:1)*s;
    const reach=(long?[1.56,1.34,1.16,1.07]:toad?[.87,.78,.69,.64]:[.636,.61,.58,.536])[j];
    const x0=[.103,-.032,-.184,-.302][j];
    const z0=(long?.621:1)*[.165,.226,.235,.205][j];
    const root=V(x0,H-.054,s*z0);
    const hip=V(x0+[.063,.028,-.072,-.128][j],H-.076,
      s*(long?.755:toad?.935:1)*[.391,.433,.422,.323][j]);
    // Merus, carpus, propodus and dactyl. Values are relative to the coxa.
    const [dx,dz,dh,cx,cz,ch,px,pz,ph,fx,fz] = [
      [.397,.599,.625, .654,.827,.49, 1.259,1.111,.296, 1.577,1.187],
      [.032,.719,.538, .087,1.035,.431, .211,1.571,.269, .312,1.79],
      [-.347,.607,.428, -.536,.841,.359, -.831,1.196,.226, -.938,1.265],
      [-.544,.325,.367, -.786,.406,.256, -1.186,.475,.184, -1.274,.46]
    ][j];
    // Separate the fan of the proximal articles from the direction of the
    // extended legs. The rearmost tips sweep inward under the hips.
    const angle=(long?[.141,.118,.203,.166]:toad?[.062,.012,.189,.093]:[.05,.059,.21,.212])[j]
      +sign*(long?.102:.074);
    const place=(x,z,y,k)=>{
      const a=angle*k;
      return V(hip.x+reach*(x*cos(a)-z*sin(a)),y,
        hip.z+s*reach*(z*cos(a)+x*sin(a)));
    };
    const lift=(long?.82:toad?.46:.49)*(1+.092*sign);
    const knee=place(dx,dz,H+dh*lift,-.58);
    const shin=place(cx,cz,H+ch*lift,-.31);
    const heel=place(px,pz,ph*(long?1:toad?.81:.734),.61);
    const toe=place(fx,fz,0,.87);
    const d=V(fx-dx,0,s*(fz-dz)).normalize();
    const curve=t=>between(heel,toe,t).addScaledVector(d,sin(PI*t)*reach*(long && j>=2?.079:.026));
    const r=(long?.022:toad?.036:.045)*(1-.056*j);
    if(master) {
      segment(root,hip,r*1.36,r*1.042,0);
      segment(hip,knee,r*1.174,r*.912,1);
      segment(knee,shin,r*.962,r*.841,2);
      segment(shin,heel,r*.835,r*.584,3);
      const claw=[];
      for(let k=0;k<=16;k++) {
        const t=k/16;
        const c=t<.65?blend(silt,toad?cream:ochre,.22+.59*t):blend(toad?cream:ochre,horn,(t-.65)*3.6);
        claw.push([curve(t),r*.64*(1-t)**.61,c]);
      }
      tube(claw,12,.86,d,.4);
      if(long && j>=2) for(let i=0;i<5;i++) {
        const t=.13+i*.095;
        point(curve(t),curve(t+.12).addScaledVector(d,-r*(1.25-.11*i)),r*.24,ochre,horn,5);
      }
    } else {
      const at=(p,k,c)=>[p,r*k,high&&(c===rust||c===orange)?
        blend(c,toad?silt:weed,.21+.12*sin(p.z*22+p.x*9)):c];
      const path=[at(root,1.23,shadow),at(hip,1.06,ochre)];
      if(high) path.push(at(between(hip,knee,.113),1.126,orange),
        at(between(hip,knee,.54),1.12,rust),at(between(hip,knee,.879),.984,orange),
        at(between(hip,knee,.946),.797,shadow));
      else if(!low) path.push(at(between(hip,knee,.524),1.13,orange));
      path.push(at(knee,1.056,ochre));
      if(high) path.push(at(between(knee,shin,.13),.928,shadow),at(between(knee,shin,.42),.983,orange),
        at(between(knee,shin,.92),.826,rust));
      path.push(at(shin,.894,ochre));
      if(high) path.push(at(between(shin,heel,.126),.83,orange),
        at(between(shin,heel,.544),.753,rust),at(between(shin,heel,.82),.643,orange));
      else if(!low) path.push(at(between(shin,heel,.43),.763,orange));
      path.push(at(heel,.64,silt));
      if(!low) path.push(at(curve(.467),.441,toad?cream:ochre));
      if(high) path.push(at(curve(.771),.283,horn));
      path.push(at(toe,0,horn));
      tube(path,lod(3,5,7,0),1.134,up,high?.93:0);
      if(high) {
        const axis=shin.clone().sub(hip).normalize();
        for (let i=0;i<6;i++) {
          const base=i<3?between(hip,knee,.19+.31*i):between(shin,heel,.19+.31*(i-3));
          const n=V(rand()-.5,.66,rand()-.5).normalize();
          const scale=r*(i<3?1:.745);
          point(base.clone().addScaledVector(n,.7*scale),base.clone().addScaledVector(n,1.63*scale)
            .addScaledVector(axis,.54*scale),.28*scale,weed,cream);
        }
      }
    }
    if(high && long) {
      const heading=Math.atan2(s*dz,dx);
      const sites=[
        [[.78,.27],[1.76,.42],[2.23,.31],[2.66,.44]],
        [[.59,.17],[1.12,.32],[2.37,.22]],
        [[.91,.23],[2.66,.17]],
        [[1.33,.21],[2.19,.24]]
      ][j];
      const leg=[hip,knee,shin,heel];
      for(const [t,len] of sites){
        const i=Math.floor(t);
        const base=between(leg[i],leg[i+1],t-i+.076*s);
        spray(base,len*(1+.13*sign),heading+Math.sin(t*15+s)*1.45);
      }
    }
  }

  function chela(s) {
    const root=V(.146,H-.064,s*(long?.073:.129));
    const hinge=V(long?.229:.291,H-.103,s*(long?.151:.247));
    const elbow=V((long?.382:toad?.723:.519)-.062*s,H-.019+s*.078,
      s*(long?.368:toad?.569:.482));
    const wrist=V((long?.563:toad?.938:.71)-.044*s,H-.066+.069*s,
      s*(long?.341:toad?.526:.466));
    const r=long?.029:toad?.079:.075;
    if(master) {
      segment(root,hinge,.79*r,.718*r,0);
      segment(hinge,elbow,.81*r,r*.663,1);
      segment(elbow,wrist,r*.822,r*.657,2);
    } else {
      const arm=[[root,r*.69,shadow],[hinge,r*.81,ochre]];
      if(!low) arm.push([between(hinge,elbow,.46),r*.853,rust],[between(hinge,elbow,.888),r*.627,orange]);
      arm.push([elbow,r*.751,ochre]);
      if(high) arm.push([between(elbow,wrist,.092),r*.643,shadow],
        [between(elbow,wrist,.49),r*.837,rust],[between(elbow,wrist,.864),r*.683,orange]);
      arm.push([wrist,.567*r,ochre]);
      tube(arm,lod(3,5,7,0),1.102,up,.44);
    }
    const end=V(wrist.x+(long?.291:toad?.493:.352),long?.237+.068*s:.105+.046*s,
      s*((long?.126:toad?.139:.107)+.027*s));
    const axis=end.clone().sub(wrist).normalize();
    const side=axis.clone().cross(V(-.043,1,s===1?-.78:.45)).normalize();
    const dorsal=side.clone().cross(axis);
    const node=(t,y,w,c)=>[between(wrist,end,t).addScaledVector(dorsal,y*r),w*r,c];
    const opening=(s===1?1.026:.742)*(long?.89:toad?.91:.842);
    const palmColor=long?rust:toad?0xd47051:0xe1d4af;
    const mid=long?ochre:toad?0xc86040:0xf0e4c4;
    const fingerRoot=long?ochre:toad?0x913e26:0xe3c285;
    const tipColor=toad?0xfffcf1:cream;
    const thick=long?.824:toad?1.084:.988;
    const palm=low?[
      [0,0,.56,ochre],[.33,0,1.15,palmColor],[.671,-.52,.39,mid],[1,-.085,0,tipColor]
    ]:[
      [0,0,.56,ochre],[.077,0,.737,palmColor],[.189,.036,.961*thick,palmColor],
      [.381,.047,1.038*thick,mid],[.512,-.034,.962*thick,palmColor],[.602,-.247,.744,mid],
      [.682,-.481,.427,fingerRoot],[.78,-.467,.331,fingerRoot],[.818,-.436,.297,tipColor],
      [.941,-.266,.174,tipColor],[1,-.082,0,tipColor]
    ];
    const thumb=low?[[.449,.54,.55,mid],[.728,opening,.31,fingerRoot],[.981,.206,0,tipColor]]:
      [[.481,.493,.396,shadow],[.564,.619,.461,mid],[.646,opening*.939,.38,palmColor],
       [.751,opening,.323,fingerRoot],[.802,opening*.925,.288,fingerRoot],
       [.833,opening*.826,.254,tipColor],[.951,opening*.425,.136,tipColor],[.991,.165,0,tipColor]];
    function fingerSection(path,j,u) {
      const [t,y,w,c]=path[j],[t1,y1,w1,c1]=path[j+1];
      const y0=path[max(0,j-1)][1], y2=path[min(path.length-1,j+2)][1];
      const dy=mix(y,y1,u*u*(3-2*u))+.5*u*(1-u)*((1-u)*(y1-y0)-u*(y2-y));
      return node(mix(t,t1,u),dy,mix(w,w1,u),blend(c,c1,u));
    }
    function fingerAt(path,t) {
      const j=path.findIndex(x=>x[0]>t)-1;
      return fingerSection(path,j,(t-path[j][0])/(path[j+1][0]-path[j][0]));
    }
    function finger(path,k) {
      const sections=[];
      for(let j=0;j<path.length-1;j++) {
        const count=master?5:1;
        for(let h=0;h<count;h++) sections.push(fingerSection(path,j,h/count));
      }
      sections.push(node(...path.at(-1)));
      tube(sections,lod(3,5,9,24),k,dorsal,master?(long?.82:toad?.594:.37):.28);
    }
    finger(palm,1.084);
    finger(thumb,.891);
    if(!high) return;
    const pivot=node(.547,.455)[0].addScaledVector(side,r*.55*s);
    oval(pivot,.244*r,.24*r,.239*r,ochre,master?15:6);
    // Blunted teeth along the opposed cutting edges.
    for(let j=0;j<(master?10:4);j++) {
      const f=j/(master?10:4),t=.647+.288*f;
      for(const m of sides) {
        const [core,radius]=fingerAt(m===1?palm:thumb,t+(m===1?0:.013));
        const surface=radius*(m===1?1.084:.891);
        const w=r*(master?.084:.123)*(1-.51*f);
        const height=r*(.157-.059*f)*(.951+.227*cos(j*2.3+s*m));
        const center=core.addScaledVector(dorsal,m*surface);
        const base=center.clone().addScaledVector(dorsal,-m*surface*.72);
        const tip=center.clone().addScaledVector(dorsal,m*height).addScaledVector(axis,.38*w);
        if(master) {
          tube([[base,w*1.16,ochre],[center,w,blend(ochre,cream,.74)],
            [between(center,tip,.73),w*.52,cream],[tip,0,cream]],7);
        } else point(base,tip,w,ochre,cream);
      }
    }
    if(master) {
      // The grasping tips stay bare. Minute grains and hairs accumulate at
      // the wrist, thinning along the upper and lower margins of the palm.
      for(let k=0;k<(long?42:104);k++) {
        const t=.042+.539*rand()**1.42, a=rand()*PI*2;
        const n=dorsal.clone().multiplyScalar(cos(a)).addScaledVector(side,sin(a));
        const [core,width]=fingerAt(palm,t);
        const base=core.addScaledVector(n,width*.885);
        const len=(long?.446:.326)*(.78+.61*rand()-.36*t);
        point(base,base.clone().addScaledVector(n,r*len).addScaledVector(axis,.129*r),
          (.046+.071*rand())*r,rand()<.41?silt:rust,rand()<.54?cream:ochre,4);
      }
      for(let i=0;i<17;i++) {
        const f=i/17,t=.619+f*.329;
        const [core,width]=fingerAt(palm,t);
        const p=core.addScaledVector(side,s*width*.79);
        point(p,p.clone().addScaledVector(axis,r*.21).addScaledVector(side,s*r*(.32-.15*f)),
          r*.013,ochre,cream,3);
      }
    }
  }

  function face(s) {
    const ex=toad?.306:long?.32:.355;
    const ez=long?.173:toad?.196:.201;
    const brow=V(ex-.085,H+.032,s*(long?.054:.096));
    const cornea=V(ex,H+(long?.108:.072),s*ez);
    const radius=long?.029:.024;
    const stalk=[[brow,radius*1.117,shadow]];
    if(!low) {
      stalk.push([between(brow,cornea,.319),radius*.906,orange],
        [between(brow,cornea,.613),radius*.699,ochre],
        [between(brow,cornea,.814),radius*.914,rust]);
    }
    stalk.push([cornea,radius*.729,ochre]);
    tube(stalk,lod(3,4,7,16),1,up,.33);
    oval(cornea,radius,radius*.964,radius,toad?0x7d251d:long?0x663b20:0x34231a,lod(4,6,10,32),true);

    // Connivent rostral teeth in H. araneus, longer separate ones in
    // H. coarctatus and a narrow, densely setose beak in Macropodia.
    const r=long?.024:.043;
    const root=V(toad?.273:long?.268:.314,H+(long?.055:.038),s*r*.883);
    const tip=V(.5,H+(long?.142:toad?.071:.063),s*(toad?.035:long?.009:.003));
    const rostral=t=>between(root,tip,t).add(V(0,-sin(PI*t)*.012,s*sin(PI*t)*r*(toad?.381:.297)));
    const tooth=[[root,r*1.16,rust]];
    if(!low) for(let j=1;j<=lod(0,2,4,12);j++) {
      const t=j/(lod(0,2,4,12)+1);
      tooth.push([rostral(t),r*1.14*(1-t)**.761,blend(rust,ochre,t)]);
    }
    tooth.push([tip,0,ochre]);
    tube(tooth,lod(3,4,7,16),.744,up,.69);
    if(!long) {
      const origin=V(ex-.137,H+.034,s*.118);
      const orbital=V(ex-.067,H+.054,s*(toad?.294:.253));
      const flange=[[origin,.074,rust]];
      if(high) flange.push([between(origin,orbital,.64),toad?.057:.045,blend(rust,ochre,.29)]);
      flange.push([orbital,0,ochre]);
      tube(flange,lod(3,4,7,14),.426,up,.53);
      if(high) {
        // The eyestalk emerges between overlapping edges of the orbit.
        const peak=V(ex-.004,H+.079,s*(toad?.174:.165));
        const arc=[
          [V(ex-.112,H+.069,s*.102),.037,rust],
          [V(ex-.066,H+.082,s*.132),.024,blend(silt,rust,.43)],
          [V(ex-.028,H+.085,s*.159),.015,ochre],
          [peak,0,ochre]
        ];
        tube(arc,master?13:6,.64,up,.76);
        const under=V(ex-.046,H+.012,s*.14);
        tube([[under,.029,shadow],[between(under,cornea,.56),.022,ochre],
          [cornea.clone().add(V(.003,-.022,-s*.008)),0,cream]],master?10:5,.59,up,.7);
        if(master) for(let i=0;i<24;i++) {
          const t=.34+.64*rand(), j=Math.floor(t*3);
          const p=between(arc[j][0],arc[j+1][0],t*3-j);
          const n=V(.57,1,s*(rand()-.21)).normalize();
          fouling(p,n,V(1,0,0),.026*(1.21-t*.54));
        }
      }
    }
    if(low) return;
    if(master) {
      for(let i=0;i<(long?44:16);i++) {
        const t=rand()*.89+.052, a=rand()*PI/2;
        const n=V(.17,cos(a),s*sin(a)).normalize();
        hook(rostral(t).addScaledVector(n,r*.66*(1-t)**.76),n,(long?.048:.025)*(.47+rand()),
          long?.00175:.00123,V(-1,0,.2*s),i%4?ochre:rust);
      }
    }
    // Rigid basal articles give way to the flexible antenna flagellum.
    const p=V(ex-.076,H-.013,s*.059);
    const q=V(.445,H+.011,s*(long?.093:.107));
    const end=V(long?.741:.612,H+.072+s*.042,s*(long?.208:.166));
    const feeler=[[p,.018,shadow],[between(p,q,.641),.013,ochre],[q,.007,weed]];
    if(master) {
      for(let j=1;j<25;j++) {
        const t=j/25;
        feeler.push([between(q,end,t).add(V(0,sin(t*PI)*.023,s*.012*sin(t*PI*1.4))),
          .00641*(1-.811*t)*(j%2?.974:1.033),j%2?ochre:cream]);
      }
    }
    feeler.push([end,0,cream]);
    tube(feeler,lod(3,3,5,8));
    if(!high) return;
    // Third maxillipeds folded over the mouth, flanking a fan of palps.
    const mouth=V(ex-.203,H-.092,s*.046);
    const jaw=V(ex+.014,H-.073,s*.039);
    const palp=V(ex+.038,H-.031,s*.023);
    tube([[mouth,.056,ochre],[between(mouth,jaw,.53),.049,cream],
      [between(mouth,jaw,.812),.046,blend(cream,ochre,.41)],[jaw,.034,ochre],
      [palp,.018,cream]],master?14:6,.818,up,.61);
    if(master) {
      const outer=V(ex-.057,H-.068,s*.095);
      const fold=V(ex+.018,H-.066,s*.067);
      tube([[mouth,.021,ochre],[outer,.018,blend(cream,orange,.21)],
        [fold,.013,ochre],[palp,.007,cream]],10,1,up,.45);
      for(let j=0;j<25;j++) {
        const f=(j+.4*rand())/25;
        const base=between(jaw,palp,f).add(V(.012,-.007,s*.012));
        const top=base.clone().add(V(.035+.014*cos(f*PI)+.013*rand(),
          -.034+.039*f+.011*rand(),-s*(.014+.016*rand())));
        tube([[base,.0017,ochre],[between(base,top,.55).add(V(.004,-.008,0)),.0011,cream],
          [top,0,blend(cream,ochre,rand()*.67)]],3);
      }
      const bend=V(.404,H-.019,s*.037);
      const fork=V(.472,H+.007,s*.053);
      tube([[p,.014,ochre],[bend,.009,cream],[fork,.005,rust]],9);
      for(let j=0;j<7;j++) {
        const a=j*.281;
        const target=fork.clone().add(V(.031+.025*cos(a),.033*sin(a),s*(.014+j*.002)));
        point(fork,target,.00156,ochre,cream,4);
      }
    }
  }

  for(const s of sides) {
    for(let j=0;j<4;j++) walk(s,j);
    chela(s);
    face(s);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(P,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(C,3));
  geometry.setIndex(I);
  geometry.computeVertexNormals();
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,side:T.DoubleSide});
  const group=new T.Group();
  group.name=id;
  group.userData.size=size;
  group.add(new T.Mesh(geometry,material));
  return group;
}
