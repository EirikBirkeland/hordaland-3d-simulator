import * as T from '../../vendor/three/three.module.js';

export const ids = ['brown-shrimp', 'striped-shrimp', 'rockpool-prawn'];
const V = (x,y,z) => new T.Vector3(x,y,z);
const {PI, sin, cos, abs, exp, max, min, pow} = Math;
const clamp = t => max(0,min(1,t));
const mix = (a,b,t) => a+(b-a)*t;
const bell = x => exp(-x*x);
const blend = (a,b,t) => a.clone().lerp(b,clamp(t));
const sequence = (n,f) => Array.from({length:n+1},(_,i)=>f(i/n,i));
const sides = [-1,1];

// Local units are thousandths of the nominal length from telson to rostrum.
// A separate set of stations for each animal sets its natural resting arch.
// Each station is [x, height, half depth, half breadth], from aft to fore.
const stations = [
  [[-335,48,25,29],[-209,67,38,37],[-122,77,43,50],[-42,89,50,61],
    [36,91,54,66],[127,89,52,69],[205,90,51,71],[471,92,44,59]],
  [[-369,60,20,17],[-263,91,27,25],[-191,134,36,32],[-146,172,47,41],
    [-82,182,57,44],[-16,163,60,45],[41,155,64,47],[262,161,47,38]],
  [[-361,69,23,22],[-234,97,33,29],[-159,128,46,37],[-99,148,55,46],
    [-31,154,66,53],[38,148,70,52],[111,146,67,51],[355,152,51,41]]
];
const spline = (a,b,c,d,t) => b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));

export function build(id, detail='high') {
  const species = ids.indexOf(id);
  const brown = species===0, pink = species===1, rock = species===2;
  const size = [.058,.062,.049][species];
  const master = detail==='master', high = detail==='high', low = detail==='low';
  const count = (a,b,c,d) => master?a:high?b:low?d:c;
  const body = stations[species];
  const [nose,headY,depth,width] = body[7];
  const [shell,belly,shade,band,accent,pearl,membrane,eye] = [
    [0x91877e,0xb7aa8e,0x513a2a,0x201917,0x9d622f,0xfff6e7,0x999da0,0x191819],
    [0xb3888d,0xd4b6ab,0x8c3731,0xa51b11,0xe25927,0xfff7e3,0x9da2b2,0x211217],
    [0x938581,0xbfa697,0x5d3535,0x4a1d15,0xf7b82d,0xffedd6,0x788496,0x0b0a1d]
  ][species].map(c=>new T.Color(c));
  const joint = new T.Color(rock?0x3c4e8a:pink?0xbc7868:0x79634b);
  const liver = new T.Color(rock?0x77501e:0xb13232);
  const gill = new T.Color(rock?0x70606c:0xb86d6a);
  const eyeRim = new T.Color(brown?0xd0dfff:pink?0xe7cb89:0x768dd3);
  const sheen = new T.Color(rock?0x81bfff:0xc1d9eb);
  const positions=[], indices=[], colors=[];
  let seed = 723801+species;
  const random = () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const write = (p,c) => {
    positions.push(p.x*size*.001,p.y*size*.001,p.z*size*.001);
    colors.push(clamp(c.r),clamp(c.g),clamp(c.b));
    return positions.length/3-1;
  };
  // Sections progress along the tangent. Surface normals point outwards.
  function wrap(n,rows,start,end,fn) {
    const i0 = positions.length/3;
    for(let r=0;r<rows;r++) for(let j=0;j<n;j++){
      fn(r,j*2*PI/n,j);
      const a = i0+r*n+j, b = i0+r*n+(j+1)%n;
      if(r===0) indices.push(start,b,a);
      else indices.push(a-n,b-n,a,b-n,b,a);
      if(r===rows-1) indices.push(end,a,b);
    }
  }
  const node = (p,r,c,h=r) => ({p,r,c,h});
  // Cross section h is measured in the transported normal direction.
  function tube(path,n=count(10,5,3,3),axis=V(0,1,0),clear=false){
    const end = path.length-1;
    let u=axis,v;
    wrap(n,end+(path[end].r?1:0),write(path[0].p,path[0].c),
      write(path[end].p,path[end].c),(k,a,i)=>{
        const {p,r,c,h} = path[k];
        if(i===0){
          const tangent = (m,l)=>path[m].p.clone().sub(path[l].p).normalize();
          const t = k===0?tangent(1,0):k===end?tangent(k,k-1):tangent(k+1,k).add(tangent(k,k-1)).normalize();
          if(abs(t.dot(u))>.996) u=abs(t.x)<.9?V(1,0,0):V(0,0,1);
          v = t.clone().cross(u).normalize();
          u = v.clone().cross(t);
        }
        const off = u.clone().multiplyScalar(cos(a)*h).addScaledVector(v,sin(a)*r);
        const tint=blend(c,pearl,.052*max(0,cos(a))**6);
        if(clear){
          // Longitudinal filaments and the two bright edges of a glassy limb.
          tint.lerp(shade,.23*bell((cos(a)-.28)/.24));
          tint.lerp(sheen,.29*bell((cos(a)+.69)/.19));
          tint.lerp(pearl,.32*bell((cos(a)-.79)/.15));
        }
        write(p.clone().add(off),tint.multiplyScalar(.93+.13*off.y/max(h,r)));
      });
  }
  function oval(p,rx,ry,rz,c,facets=false){
    const n = facets?count(54,15,6,4):count(12,6,4,4);
    const rows = facets?count(29,8,3,2):count(6,2,1,1);
    const glint=V(.38,.68,.62*Math.sign(p.z)).normalize();
    // A dark pseudopupil, coloured reflections and a paler peripheral ring.
    // Crangon's corneas look up from the sand on very short stalks.
    const gaze=V(.39,brown?.87:.15,(brown?.31:.93)*Math.sign(p.z)).normalize();
    wrap(n,rows,write(V(p.x-rx,p.y,p.z),c),write(V(p.x+rx,p.y,p.z),c),(k,a,i)=>{
      const b=PI*((k+1)/(rows+1)-.5);
      const d=V(sin(b),cos(a)*cos(b),sin(a)*cos(b));
      let tint = c.clone().multiplyScalar(.9+.12*d.y);
      if(facets){
        const bright=max(0,glint.dot(d)),rim=max(0,-d.x);
        const face=gaze.dot(d)+.026*sin(4*a+2*b)*sin(7*b+.31);
        const facet=random()**2;
        const corrugation=sin(13*a+(k%2)*PI)*cos(2.1*k);
        const iris=clamp(((master?.934:.89)-face)*14)*clamp((face+.32)*2.1);
        const flash=bell((d.y-(brown?.64:-.14)+.14*d.x)/.24);
        tint.lerp(eyeRim,iris*(.068+.18*facet+.05*corrugation+.31*flash));
        tint.lerp(sheen,.14*bell((face-.91)/.034));
        const glimmer=bell((d.y+.24*d.x-(brown?.68:.03))/.062);
        tint.lerp(pearl,(.31+.36*facet)*glimmer*clamp(face+.11));
        if(master&&face>.68&&face<.95)tint.lerp(eye,.54*max(0,corrugation));
        tint.lerp(shell,.49*rim**6);
        tint.lerp(pearl,.27*bell((face-.22)/.059)+.083*bright**9+
          (master?.76:.35)*bright**(master?185:32));
      }
      write(V(p.x+rx*d.x,p.y+ry*d.y,p.z+rz*d.z),tint);
    });
  }
  function spine(p,q,r,c,tip=pearl,n=5){
    const path = [node(p,r,c)];
    if(master&&r>.75) path.push(node(p.clone().lerp(q,.55).add(V(0,r*.25,0)),.53*r,blend(c,tip,.31)));
    path.push(node(q,0,tip));
    tube(path,master?n:3);
  }

  function section(k,t) {
    const head=k===6;
    const [x,y,h,w]=body[k].map((b,i)=>{
      const c = body[k+1][i];
      if(head) return mix(b,c,t);
      return spline(body[max(0,k-1)][i],b,c,body[min(6,k+2)][i],t);
    });
    return [x,y,h+(head?(brown?8:12)*sin(t*PI):0),w+(head?(brown?12:7)*sin(t*PI):0)];
  }
  // Discrete flecks sit in a coarser field of chromatophore patches.
  function pigment(k,t,a,x,y,z) {
    const ca=cos(a), angle=Math.acos(ca);
    const head=k===6, grain=random(), dots=random();
    const cloud = sin(.041*x+1.3*sin(.08*y+.04*z))*sin(.079*z+.063*y+.5*cos(.07*x));
    const chip = cos(x*.27+cos(.3*z))*sin(.18*z+.2*y);
    let c=blend(shell,belly,.82*clamp(-ca+.1));
    if(brown){
      // The carapace is warmer and darker than the smoky flanks. The
      // irregular dark saddle crosses the back just before the tail shaft.
      c.lerp(membrane,.52*bell((ca-.07)/.42));
      c.lerp(accent,(.55+.21*chip)*bell((t-.5)/.34)*bell(angle/.86)*(head?1:.19));
      c.lerp(shade,clamp(.21+.39*cloud+.26*chip+.36*(grain-.5)+.17*ca));
      if(head) {
        c.lerp(band,.41*bell((angle-.81+.35*t)/.14));
        c.lerp(pearl,.21*bell((angle-1.47-.18*t)/.061)*bell((t-.43)/.34));
      }else{
        const saddle=bell((t-.125-.043*cloud)/.171)*bell(angle/1.13);
        c.lerp(band,(k===1?.97:k===5?.58:.29)*saddle);
        c.lerp(pearl,.31*bell((t-.25)/.067)*bell((angle-.81)/.18));
      }
      if(dots<.11)c.lerp(band,.63);
      if(dots>.964)c.lerp(pearl,.31);
    }else{
      c.lerp(membrane,clamp(.41+.08*chip+.18*cloud+.16*grain));
      // Model the depth visible inside the shell with a muted core, an
      // iridescent longitudinal edge and fibres visible through each plate.
      if(head) {
        const patch=bell((t-.54-.068*cloud)/.24)*bell((angle-.89)/.59);
        const striae=sin(83*t-4*angle+cos(4*angle)+.32*chip);
        const zone=bell((t-.38)/.29)*bell((angle-1.73)/.46);
        c.lerp(liver,.96*patch);
        c.lerp(gill,(.55+.39*striae)*zone);
        c.lerp(pearl,.17*zone*max(0,-striae));
        c.lerp(sheen,.33*bell((angle-1.32+.26*t)/.051));
      }else{
        const arc=angle+1.07*(t-.63)**2+.024*chip;
        c.lerp(gill,.51*bell((arc-1.72)/.38));
        c.lerp(belly,.23*bell((arc-1.57)/.083));
        c.lerp(shade,.44*bell(angle/.21));
        const flash=bell((angle-1.27+.09*sin(x*.018)-.023*chip)/.12);
        c.lerp(sheen,(rock?.61:.37)*flash);
        c.lerp(pearl,flash*.31*bell((t-.33)/.16));
      }
      const ripple=.013*cloud+.009*chip;
      if(pink){
        if(head){
          // A bowed red loop under the eye widens over the gill cover.
          const dy=(angle-1.24)/1.22;
          const dx=(t-.56-.062*ca+ripple*.36)/.327;
          const loop=Math.sqrt(dx*dx+dy*dy)-1;
          const border=bell((loop/count(.078,.15,.21,.32))**2);
          c.lerp(band,(.93+.07*grain)*border);
          c.lerp(accent,.55*bell((angle-.54+.3*t)/.084));
          const clusters=bell((dx+.14)/.29)*bell((dy-.31)/.29)+bell((t-.099)/.077)*bell((angle-1.15)/.64);
          if(dots<.46*clusters)c.lerp(band,.77);
        }else{
          // Staggered diagonal streaks, interrupted around the hump.
          const line=angle+.13*sin(.016*x+.19)+.27*(.47-t)+ripple;
          const width=count(.063,.129,.176,.23);
          let ink=0;
          for(const stripe of [.44,1.10,1.72,2.33]){
            const gap=bell((t-.18-.12*sin(4*k+stripe))/.13);
            ink=max(ink,bell((line-stripe)/width)*(1-.68*gap));
          }
          c.lerp(blend(band,accent,.2+.26*cloud),clamp(1.28*ink)*(.94+.06*grain));
        }
      }else{
        // Palaemon has two fine lines on most abdominal plates. The lines
        // above the legs break up and turn back towards the eyes.
        if(head){
          const curve=angle+.51*(t-.35)+.19*sin(5*t+.48)+ripple;
          const w=count(.047,.14,.19,.23);
          for(const stripe of [.39,.98,1.59,2.04,2.53]){
            const d=curve-stripe+.061*sin(stripe*9+8*t);
            c.lerp(band,(.82+.17*grain)*bell(d/w));
          }
          const spur=t-(.22+.075*sin(5*angle)+.18*ca);
          c.lerp(band,.79*bell(spur/.014)*bell((angle-1.49)/.81));
        }else{
          const bend=.057*cos(2*angle+.49*k)+.026*sin(angle*4)+ripple;
          const w=count(k===0?.024:.036,.09,.15,.24);
          const line=t-.19-bend;
          const fork=t-.68+.68*bend-.071*ca;
          c.lerp(band,.98*bell((line/w)**2));
          c.lerp(band,.95*bell((fork/w)**2)*clamp((2.15+.31*sin(3*k)-angle)*2.2));
          c.lerp(shade,.71*bell((angle-.83+.076*sin(.013*x))/.072));
          c.lerp(pearl,.24*bell((line-.064)/.024));
        }
      }
      if(dots<.029) c.lerp(band,.54);
      if(dots>.98) c.lerp(pearl,.42);
    }
    c.lerp(pearl,.13*bell((t-.061)/.023));
    return c.multiplyScalar((.91+.14*ca+.12*grain)*(1-.23*bell(t/.036)-.14*bell((1-t)/.06)));
  }

  // Tiny radial pigment cells just under the surface of the shell. Build
  // flattened irregular stars in the local tangent plane at selected vertices.
  function freckles(start,n,rows,head){
    const read=i=>V(...positions.slice(i*3,i*3+3)).multiplyScalar(1000/size);
    for(let row=2;row<rows-2;row++) for(let j=0;j<n;j++){
      const d=cos(2*PI*j/n);
      if(random()>(brown?.061:pink?.021:.008)*(.76+.52*d))continue;
      const id=start+row*n+j;
      const p=read(id);
      const u=read(id+n).sub(read(id-n)).normalize();
      const normal=read(id+(j===n-1?1-n:1)).sub(p).cross(u).normalize();
      const v=normal.clone().cross(u);
      const white=random()<(brown?.11:pink?.53:.22);
      const c=white?pearl:random()<.22?accent:band;
      const sizeCell=(brown?3.37:2.38)*(.47+.91*random()**1.5)*(head?.94:1);
      const middle=write(p.clone().addScaledVector(normal,.39),c);
      const base=write(p.clone().addScaledVector(normal,-.91),c);
      const count=white?6:random()>.5?8:10;
      const phase=random()*PI;
      const edge=blend(c,shell,white?.32:.035+.25*random());
      for(let i=0;i<count;i++){
        const a=phase+(i+.5*random())*2*PI/count;
        const r=sizeCell*(white?.7:i%2?.59:.96)*(.49+.88*random());
        write(p.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a))
          .addScaledVector(normal,.23),edge);
        const current=base+1+i,next=base+1+(i+1)%count;
        indices.push(middle,current,next,base,next,current);
      }
    }
  }

  // Six separately rimmed pleonites. The broad second pleuron reaches
  // both forward and back over its neighbours on the underside of the arch.
  const tilt=[0,8,9,8,-5,-5,-5];
  function plate(k){
    const head=k===6;
    const n=count(116,24,10,6);
    const rows=head?count(100,16,7,3):count(k===0?38:27,7,4,2);
    const cap=(t)=>{
      const [x,y]=section(k,t);
      return write(V(x+(head&&t===1?9:0),y,0),shade);
    };
    const first=positions.length/3+2;
    wrap(n,rows,cap(0),cap(1),(j,a)=>{
      const jitter=master&&j>0&&j<rows-1;
      if(jitter) a+=(random()-.5)*.028;
      const t=rows===4&&j===1?.218:(j+(jitter?.37*(random()-.5):0))/(rows-1);
      const s=sin(a), d=cos(a), edge=abs(2*t-1);
      let [x,y,h,w]=section(k,t);
      const gill = bell((d+.43)/.48);
      const flap = k===4?1:k===0?.25:.54;
      const roll = low?1:1-.047*pow(edge,master?19:5);
      if(!head){
        // Scalloped side skirt, shallow thickening along the shell lip.
        const rim=bell((d+.59+.16*sin(PI*t))/.085);
        w+=1.71*rim+.83*bell((t-.078)/.038);
        h+=1.34*bell((t-.071)/.036);
        x-= (k===4?0:7)*gill;
        x+=gill*flap*(k===4?17:9)*(2*t-1);
        x+=mix(tilt[k],tilt[k+1],t)*(d-.42);
        y-= gill*(4+14*flap)*sin(PI*t)**.7;
        w+= gill*(5+flap*5)*(k===4?1.3:.81);
        w+= (k===4?2:0);
        if(k===3&&pink) h+=9*sin(t*PI)*max(0,d);
        if(rock&&k>1)y-=7*gill*sin(PI*t);
      }else{
        x+=(-14*gill-5*(d-.42))*(1-t)**3+(9*gill-9*d-9*s*s)*t**4;
        const groove=bell((t-.56-.21*d)/.032)*bell((d-.21)/.68);
        w-=2.8*groove;
        // Fold around branchial chamber and paired dorsal furrows.
        w+=3.2*bell((d+.28)/.45)*bell((t-.33)/.26);
        h-=(brown?3.5:1.9)*bell((abs(s)-.41+.23*t)/.065)*max(0,d);
        if(brown)w+=6*t*t;
        h+=2.8*bell(s/.11)*max(0,d);
        w+=1.9*bell((d+.62)/.055);
        // Recess the orbital edge and roll the anteroventral corners under.
        const socket=bell((d-.52)/.35)*t**5;
        x-=11*socket;
        w-=6*socket;
        h*=1-.19*t**11;
        w*=1-.27*t**10;
      }
      y+=d*h*roll;
      const z=s*w*roll*(head&&brown?1-.12*d:1);
      write(V(x,y,z),pigment(k,t,a,x,y,z));
    });
    if(master)freckles(first,n,rows,head);
  }
  for(let k=0;k<7;k++) plate(k);
  // Concealed muscle core also closes the flexion gaps under the pleura.
  if(!low) {
    const tint=blend(belly,shade,.68);
    wrap(count(24,8,5,3),8,write(V(body[0][0]+18,body[0][1],0),tint),
      write(V(nose-52,headY,0),tint),(k,a)=>{
        const [x,y,h,w]=body[k];
        write(V(x+(k===7?-52:k===0?18:0),y+h*.73*cos(a),w*.77*sin(a)),tint);
      });
  }

  // Tail fan with independent cambers, a thickened outer rib, diagonal
  // suture and marginal bristles on each of the paired swimming blades.
  function fan(s,outer){
    const centre = s===0;
    const [baseX,baseY]=body[0];
    const spread=brown?.79:pink?.89:1;
    const root=V(baseX+10,baseY+(centre?6:outer?-4:1),s*(outer?15:9));
    const tip=V(centre?-500:outer?-479:-492,centre?22:outer?19:13,s*(outer?69:34)*spread);
    const forward=tip.clone().sub(root).normalize();
    const across=forward.clone().cross(V(0,1,0)).normalize();
    const up=across.clone().cross(forward);
    function blade(t,u,v){
      const width=spread*(centre?(19-15*t):(outer?21:18)*(.47+.63*sin(t*PI*.79)))*(1-.83*t**13);
      const height=centre?15-12*t:7-5*t;
      const rib=(centre?1.8:2.3)*bell((v-(centre?0:-s*.68))/.104);
      const p=root.clone().lerp(tip,t);
      p.y+=((outer?5:7)*sin(t*PI)+1.8*v*v)*(1-t**9);
      p.addScaledVector(across,width*v).addScaledVector(up,(height+rib)*u);
      return p;
    }
    const rows=count(36,7,4,2);
    wrap(count(18,6,4,3),rows,write(root,shade),write(tip,pearl),(j,a)=>{
      const t=j/rows,u=cos(a),v=sin(a);
      const p=blade(t,u,v);
      const rib=bell((v-(centre?0:-s*.68))/.18);
      const seam=outer?bell((t-.72-.10*s*v)/.031):0;
      let c=blend(membrane,shell,.28+.23*u+.38*rib);
      const oblique = t+.082*v*s+.014*sin(v*11);
      if(brown){
        c.lerp(band,(.5+.25*random())*clamp((t-.35)*3));
        c.lerp(sheen,.8*bell((abs(v)-.88)/.14));
        c.lerp(pearl,.76*bell((abs(v)-.81)/.17)*max(0,cos(82*t)));
      } else c.lerp(band,(pink?.74:.66)*bell((oblique-.76)/count(.062,.12,.16,.24)));
      c.lerp(shade,.33*seam);
      if(pink||rock) c.lerp(pink?band:accent,.78*rib);
      if(t>.89)c.lerp(pearl,.53);
      if(random()<(brown?.155:.038))c.lerp(shade,.79);
      write(p,c);
    });
    if(!centre&&(master||high)){
      // Fluted blade, strengthened along the outside edge.
      for(const f of (master?[-.74,-.34,.06,.48]:[-.74])){
        tube(sequence(master?17:4,t=>{
          const v=(f+.071*sin(t*PI))*s;
          const p=blade(.075+.88*t,Math.sqrt(1-v*v),v);
          const c=blend(f<-.5?pearl:shade,membrane,.36+.31*sin(t*31));
          return node(p,t===1?0:f<-.5?1.27:.57,c);
        }),master?5:3);
      }
    }
    if(!master)return;
    for(const side of sides) {
      if(centre){
        for(const t of [.36,.65,.9,.96]){
          const p=blade(t,.44,side*.89);
          spine(p,p.clone().add(V(-12+4*t,-2,-side*2)),1.4,band);
        }
      }else{
        for(let i=0;i<35;i++){
          const t=.31+.68*(i+random()*.46)/35;
          const p=blade(t,.10,side*.97);
          const q=p.clone().addScaledVector(forward,6+random()*7).addScaledVector(across,side*(3+random()*3));
          spine(p,q,.32,membrane,pearl,3);
        }
        if(s===side){
          const p=blade(.74,.21,-s*.95);
          spine(p,p.clone().addScaledVector(forward,18).add(V(0,.3,s*4)),1.85,shade);
        }
      }
    }
  }
  fan(0,false);
  for(const s of sides){
    fan(s,true);
    fan(s,false);
  }

  // The rostral teeth follow the blade, including the series posterior
  // to the orbit. Crangon has a blunt, unarmed projection between its eyes.
  function rostrum(){
    const start=nose-(brown?49:pink?80:76);
    const len=500-start;
    function crest(t) {
      const f=clamp((t*len-(nose-start))/(500-nose));
      const y=headY+depth+(brown?-9:rock?-8:-5)+
        (pink?56*f*f-6*f:rock?8*f-5*sin(f*PI):0)+
        (brown?0:9)*clamp(1-t*len/(nose-start));
      const r=(brown?13:8)*(1-t)**.8+.28;
      const h=(brown?10:pink?8:13)*(1-.85*t**2)+.7;
      return [V(start+t*len,y,0),r,h];
    }
    const blade=sequence(count(38,8,5,3),t=>{
      const [p,r,h]=crest(t);
      return node(p,t===1?0:r,blend(shell,band,(pink?.58:rock?.40:.03)+.22*sin(t*14)**2),h);
    });
    tube(blade,count(14,6,4,3));
    if(low)return;
    if(brown){
      const [x,y,h]=section(6,.72);
      spine(V(x,y+h-4,0),V(x+25,y+h+13,0),8,shell);
      return;
    }
    if(master||high) {
      const keel=sequence(master?34:6,t=>{
        const [p,r,h]=crest(t);
        p.z+=r*.84;
        return node(p,t===1?0:1.62*(1-.62*t),band,2.1);
      });
      tube(keel,master?6:3);
      tube(keel.map(({p,r,c,h})=>node(V(p.x,p.y,-p.z),r,c,h)),master?6:3);
    }
    for(const side of sides){
      const total=side>0?(pink?11:8):(pink?6:3);
      for(let i=0;i<total;i++){
        const t=side>0?(pink?.06+i*.046:.077+i*.117):(pink?.39+i*.107:.53+i*.143);
        const [p,r,h]=crest(t);
        const base=p.clone().add(V(0,side*(h-3.4),0));
        const point=p.clone().add(V(pink?10:13,side*((side===1?8:6)+h-4*t),0));
        const w=side>0?3.9:3.1;
        if(master){
          tube([node(base,w,band,2.1),node(base.clone().lerp(point,.37),w*.77,membrane,1.52),
            node(base.clone().lerp(point,.76),w*.30,belly,.74),node(point,0,pearl)],9,V(0,0,1));
        }else if(high || i%2===0)spine(base,point,w,band);
      }
    }
    if(pink) {
      const [base]=crest(.949);
      spine(base,V(498,base.y+15,0),2.8,accent);
    }
  }
  rostrum();

  function face(s){
    const er=brown?15:pink?21:18;
    const eyePos=V(nose+(brown?7:24),headY+(brown?50:31),s*(brown?26:width*1.17+7));
    const base=V(nose-(brown?24:46),headY+(brown?25:12),s*width*.41);
    const stalk=sequence(count(13,3,1,1),t=>{
      const r=er*(.43+.24*sin(PI*t)+.24*t**4+.15*bell((t-.76)/.091));
      const c=blend(shell,band,.11+.62*bell((t-.61)/.09));
      c.lerp(pearl,.48*bell((t-.71)/.052));
      return node(base.clone().lerp(eyePos,t),r,c);
    });
    tube(stalk,count(16,6,4,3));
    oval(eyePos,er,er*(brown?.82:.96),er*.98,eye,true);
    if(!master&&!high)return;
    for(const [t,d,a,b] of [[.86,.02,32,5],[.89,-.56,30,-4],[.66,.31,17,4]]){
      const [x,y,h,w]=section(6,t);
      const p=V(x,y+d*h,s*(w*Math.sqrt(1-d*d)-4));
      spine(p,p.clone().add(V(a,b,10*s)),6.7,blend(shell,shade,.31),pearl,9);
    }
  }

  function antennae(s){
    const base=V(nose-37,headY-14,s*width*.53);
    const socket=V(nose+56,headY-7,s*(width+(brown?-5:20)));
    const length=brown?883:pink?1260:1130;
    function whip(t){
      const p=socket.clone();
      p.x+=length*(t-.19*t**2+.02*s*t);
      p.y+=(brown?45:pink?188:154)*sin(t*PI*.93)+(s>0?101:35)*t*t;
      p.z+=s*length*((.46+.046*s)*t-.16*t*t+.065*sin(t*PI*1.4));
      return p;
    }
    const path=[node(base,12,shade)];
    if(!low){
      path.push(node(base.clone().lerp(socket,.39),12,shell),node(base.clone().lerp(socket,.80),8,band));
      if(master) {
        oval(socket,6.6,6.4,6.7,blend(shell,band,.45));
        oval(base.clone().lerp(socket,.52),12,13,11,membrane);
      }
    }
    const segments=count(42,6,4,2);
    const marks=master?[0,.065,.5,.565]:[0];
    for(let i=0;i<segments;i++) for(const delta of marks) {
      const t=(i+delta)/segments;
      const colored=master?delta<.5:i%2===0;
      const c=colored?(pink?band:shade):(pink?pearl:rock?blend(shell,band,.57):membrane);
      const radius=count(2.5,3.2,3.7,5)*(1-.84*t**.53)*(master&&delta===0?.84:1);
      path.push(node(whip(t),radius,c));
    }
    path.push(node(whip(1),0,pearl));
    tube(path,count(8,4,3,3));
    if(low)return;
    // Dorsoventrally flattened antennal scale outside the antennular peduncle.
    const tip=V(nose+(brown?124:pink?132:111),headY+5,s*(width+(brown?-9:17)));
    const scale=sequence(count(20,4,2,2),t=>{
      const p=base.clone().lerp(tip,t);
      p.y+=12*sin(t*PI);
      p.z+=10*s*sin(t*PI);
      const r=(7+(brown?13:9)*sin(.86*t*PI))*(1-.94*t**12);
      return node(p,t===1?0:r,blend(membrane,band,t**3*.43+(brown?.48*sin(26*t)**4:0)),4.3-2*t);
    });
    const first=positions.length/3+2;
    const facets=count(16,5,3,3);
    tube(scale,facets,V(0,1,0),true);
    if(master){
      if(brown)freckles(first,facets,scale.length-1,false);
      const ridge=scale.map(({p,r,h},i)=>{
        const q=p.clone().add(V(0,h*.91,s*.42*r));
        return node(q,i===scale.length-1?0:1.1,blend(pearl,brown?shade:band,.57+.27*sin(i)));
      });
      tube(ridge,6);
      const edge=scale.map(({p,r,c},i)=>node(p.clone().add(V(0,0,s*r*.86)),1.6,blend(c,shade,.35)));
      edge[edge.length-1]=node(tip.clone().add(V(7,2,9*s)),0,pearl);
      tube(edge,6);
      for(let i=0;i<22;i++){
        const {p,r}=scale[6+Math.floor(i*.62)];
        const q=p.clone().add(V(random()*6,0,-s*r*.85));
        spine(q,q.clone().add(V(random()*6+7,2,-s*(4+4*random()))),.40,belly,pearl,3);
      }
    }
    const stem=V(nose+93,headY+9,s*(brown?15:22));
    const start=V(nose-13,headY+2,s*12);
    tube(sequence(count(12,3,1,1),(t,i)=>{
      const p=start.clone().lerp(stem,t);
      p.y-=5*sin(t*PI);
      return node(p,9-4*t,i%4===0?shade:shell);
    }),count(9,5,3,3));
    const branches=master&&rock?3:high||master?2:1;
    for(let k=0;k<branches;k++){
      const len=(brown?.77:pink?1.23:1)*[338,244,118][k];
      tube(sequence(count(38,5,3,2),(t,i)=>{
        const p=stem.clone().add(V(t*len,t*[pink?153:brown?104:91,-21,15][k]+sin(t*PI)*[9,29,-23][k],s*t*[33,99,44][k]));
        const r=(master?2.4:3.6)*(1-.9*t);
        const c=blend(membrane,band,i%4===0?.69:.19);
        if(master&&k===0&&t<.68) {
          const comb=pink?6:2;
          for(let j=0;j<comb;j++){
            const end=1-clamp((t-.41)*3.6);
            const start=p.clone().add(V(len*j/(38*comb),j/comb*3,s*j/comb));
            const length=(pink?27:12)*(.71+.29*random())*end;
            spine(start,start.clone().add(V(-.35*length,-.42*length,s*(3+length))),.35,membrane,pearl,3);
          }
        }
        return node(p,t===1?0:r,c);
      }),count(7,4,3,3));
    }
  }

  function claw(s,k,wrist){
    const large=brown && k===0;
    const l=large?84:rock&&k===1?49:pink?27:34;
    const r=large?15:rock&&k===1?5.4:3.85;
    const point=(t,d,z=0)=>wrist.clone().add(V(l*t,-t*(large?14:8)+d*r,s*(l*t*.047+z*r)));
    if(large){
      // Crangon closes a translucent sickle against the oblique face of
      // the palm. The short opposing spine is on the inner edge.
      const palm=sequence(master?25:6,t=>{
        const p=point(t,0,.02+.78*t**6);
        const radius=r*(.45+.53*sin(t*PI*.82)-.69*t**7);
        const c=blend(membrane,belly,.41+.36*cos(6*t));
        c.lerp(band,.45*bell((t-.12)/.045)+.44*bell((t-.77)/.042));
        return node(p,radius,c,radius*.78);
      });
      tube(palm,master?16:6);
      const hinge=point(.966,0,.76);
      oval(hinge,4.9,6,5,pearl);
      const claw=sequence(master?15:5,t=>{
        const p=point(.966+.061*sin(PI*t)-.27*t**1.65,.04*sin(PI*t),.76-2.01*t);
        return node(p,t===1?0:4.6*(1-.85*t),blend(pearl,accent,t**2),4.7-3.3*t);
      });
      tube(claw,master?9:4);
      spine(point(.62,0,-.79),point(.78,.05,-1.49),3.7,belly,accent,6);
      if(master){
        for(let j=0;j<12;j++){
          const t=.18+.041*j;
          spine(point(t,-.43,-.73),point(t+.061,-.55,-1.09-random()*.27),.49,belly,pearl,3);
        }
      }
      return;
    }
    const palm=[node(point(0,0),r*.49,joint),
      node(point(.39,0),r,rock?accent:membrane,r*1.18),
      node(point(.61,0),r*.72,shell,r*.89)];
    if(master){
      palm.splice(1,0,node(point(.079,0),.66*r,accent),
        node(point(.23,0),.88*r,joint,1.06*r));
      palm.splice(4,0,node(point(.50,.04),.93*r,shell,1.15*r));
      for(let i=0;i<13;i++){
        const t=.2+random()*.28;
        const p=point(t,-.78,random()-.5);
        spine(p,p.clone().add(V(5,-4-5*random(),s*2)),.29,membrane,pearl,3);
      }
    }
    tube(palm,master?12:4);
    for(const d of sides){
      const finger=[node(point(.53,.39*d),r*.41,accent),
        node(point(.83,.58*d),r*.24,membrane),node(point(1,.24*d),0,pearl)];
      if(master) {
        finger.splice(1,0,node(point(.68,.58*d),.33*r,joint));
        finger.splice(3,0,node(point(.94,.41*d),.15*r,belly));
        for(let i=0;i<5;i++) {
          const t=.68+i*.054;
          spine(point(t,d*.37),point(t+.013,d*.14),r*.098,shade,pearl,4);
        }
      }
      tube(finger,master?8:3);
    }
  }

  function leg(s,k) {
    const arm=k<2, large=brown&&k===0;
    const t=.77-.158*k;
    const [x,y,h,w]=section(6,t);
    const hip=V(x,y-h*.61,s*w*.38);
    const base=V(x-9,y-h*(brown?1.09:1.18),s*w*.84);
    const spread=(brown?.64:pink?1.07:.97);
    const reach=arm?(k===0?large?104:145:brown?113:pink&&s===-1?322:231):
      [0,0,124,-23,-152][k];
    const peak=arm?(brown?43:k===0?68:61):brown?58:pink?118:102;
    const knee=V(x+reach*(arm?.33:.43),peak,s*[68,91,131,143,125][k]*spread);
    const elbow=V(x+reach*.69,peak*(large?1.19:arm?.78:.59),s*[77,112,179,194,170][k]*spread);
    const foot=V(x+reach+s*(k%2?6:-4),arm?(large?45:k===0?43:28):17,s*[87,115,211,220,202][k]*spread);
    const toe=V(foot.x+(k===4?-17:17),0,foot.z+s*10);
    // Natural, staggered stance. Keep each walking dactyl on the seabed.
    const advance=[14,-12,24,28,-19][k]*s;
    knee.x+=advance*.43;
    elbow.x+=advance*.86;
    foot.x+=advance;
    toe.x+=advance+(k===3?-12:0);
    knee.y+=s*(arm?6:9);
    elbow.y-=s*(arm?3:5);
    if(arm) foot.y+=s*(k===1?5:-7);
    const r=(large?8.4:brown&&k===1?3.9:4.95)*(master?.87:high?1.09:1.33);
    if(low){
      tube([node(hip,r,shade),node(knee,r,shell),node(arm?elbow:foot,r*.7,accent),
        node(arm?foot:toe,0,pearl)]);
      return;
    }
    const hingecolor=rock?accent:pink?belly:joint;
    const pts=[hip,base,knee,elbow,foot];
    const widths=[1.51,1.04,.88,.69,arm?.65:.42];
    const path=[];
    for(let j=0;j<4;j++){
      const src=pts[j], dst=pts[j+1];
      const pos=f=>{
        const p=src.clone().lerp(dst,f);
        p.y+=(arm?1.9:3.3)*sin(PI*f);
        p.z+=s*1.45*sin(PI*f);
        return p;
      };
      const radius=f=>r*mix(widths[j],widths[j+1],f);
      if(master) {
        const b=radius(0);
        oval(src,b*1.03,b*.94,b*.95,rock?accent:membrane);
        if(pink&&k===1&&j===2){
          const articles=s===-1?53:21;
          for(let a=0;a<articles;a++){
            const t=a/articles;
            path.push(node(pos(t),radius(t)*.87,shade),node(pos(t+.42/articles),radius(t),bell(7*t-1)>.42?accent:membrane));
          }
          continue;
        }
        for(const f of [0,.074,.117,.22,.49,.67,.80,.835,.939,.981]){
          const swelling=.82+.224*sin(PI*f)+.14*bell((f-.15)/.12);
          const c=f<.113?joint:f<.20||f>.80&&f<.93?hingecolor:f>.938?rock?band:shade:f<.54?membrane:shell;
          const tint=blend(c,belly,random()*.08);
          if(pink)tint.lerp(membrane,.5);
          if(rock&&f===.22)tint.lerp(band,.83);
          path.push(node(pos(f),radius(f)*swelling,tint,radius(f)*swelling*1.16));
        }
        if(j>0) {
          for(let i=0;i<(arm?11:6);i++) {
            const t=.22+random()*.66;
            const p=pos(t).add(V(0,-radius(t)*.69,s*radius(t)*.40));
            const q=p.clone().add(V((k===4?-1:1)*4,-4-3*random(),s*(3+3*random())));
            spine(p,q,(pink&&!arm?.96:.44),belly,pearl,4);
          }
        }
      }else{
        path.push(node(src,radius(0),j===0?shade:hingecolor));
        if(high&&j>0){
          path.push(node(pos(.17),radius(.17),joint),
            node(pos(.68),radius(.68),membrane));
        }
      }
    }
    path.push(node(foot,r*widths[4],arm?joint:accent));
    if(!arm) {
      if(master||high){
        const bend=foot.clone().lerp(toe,.52).add(V(2,2,0));
        path.push(node(bend,r*.29,shade));
        if(master)for(let i=0;i<4;i++) {
          const p=foot.clone().lerp(bend,i*.21);
          spine(p,p.clone().add(V(-3,-4,s*2)),.61,band,pearl,4);
        }
      }
      path.push(node(toe,0,shade));
    } else if(master||high) claw(s,k,foot);
    else path.push(node(foot.clone().add(V(large?83:39,-6,0)),0,membrane));
    tube(path,count(10,4,3,3),V(0,1,0),master);
  }

  function feeding(s){
    if(!master&&!high)return;
    // Paired cheeks framing the median lip below the antennules.
    if(master){
      const lip=V(nose+13,headY-depth*.49,5*s);
      const base=V(nose-17,headY-depth*.25,11*s);
      const cheek=sequence(11,t=>{
        const p=base.clone().lerp(lip,t);
        p.z+=s*3*sin(t*PI);
        p.y-=7*t*t;
        const c=blend(shell,shade,.12+.6*bell((t-.73)/.18));
        return node(p,11*(1-t**5)+1,c,18*(1-t**4)+3);
      });
      tube(cheek,14);
      const jaw=V(nose+7,headY-depth*.81,10*s);
      oval(jaw,14,11,9,blend(band,membrane,.39));
      for(let f=0;f<7;f++) {
        const root=jaw.clone().add(V(7,f*1.68-6,-s*4));
        spine(root,root.clone().add(V(7,1,-5*s)),1.34,shade,belly);
      }
      const palp=[node(jaw,5,shade),node(jaw.clone().add(V(9,6,s*11)),4.5,shell),
        node(jaw.clone().add(V(23,7,s*11)),3.3,accent),node(jaw.clone().add(V(27,12,s*6)),0,pearl)];
      tube(palp,8);
    }
    for(let j=0;j<(master?3:2);j++) {
      const z=s*(11+j*9), p=V(nose-57,headY-depth*.52,z);
      const q=V(nose-7-j*6,headY-depth-10-j*4,z+s*5);
      const m=V(nose+15+16*j,headY-depth-16-j*6,z+s*8);
      const tip=V(nose+33+21*j,headY-depth-3-j*5,z);
      const path=[node(p,9,shade),node(q,6,shell),node(m,4,membrane),node(tip,0,band)];
      if(master){
        oval(p.clone().lerp(q,.51),19,18,9,shell);
        path.splice(1,0,node(p.clone().lerp(q,.75),7,shell));
        path.splice(3,0,node(q.clone().lerp(m,.78),5.6,belly));
        path.splice(5,0,node(m.clone().lerp(tip,.68),3.4,shell));
        for(let i=0;i<21;i++){
          const base=m.clone().lerp(tip,(i+.4)/22);
          spine(base,base.clone().add(V(7+6*random(),4+4*random(),-s*7)),.54,membrane,pearl,3);
        }
      }
      tube(path,master?12:4);
    }
  }

  function swimmeret(s,k) {
    const [x,y,h,w]=section(k,.52);
    const start=V(x,y-h*.59,s*w*.38);
    const extent=brown?.34:pink?.98:.78;
    const phase=sin(1.7*k+.45*s);
    const bend=V(x-14+phase*9,y-h-(14+4*phase)*extent,s*w*.59);
    const dist=extent*(.70+.053*k);
    const tip=V(x-(56+8*phase)*dist,bend.y-(29-6*phase)*dist,s*w*.84);
    if(low) {
      spine(start.clone().lerp(bend,.26),tip,13,shell);
      return;
    }
    if(!master){
      tube([node(start,10,shade),node(bend,7,shell),node(tip,0,membrane)],high?5:3);
      if(high) spine(bend,tip.clone().add(V(brown?7:16,-4,-s*7)),5,shell);
      return;
    }
    tube(sequence(8,t=>{
      const p=start.clone().lerp(bend,t);
      p.x+=5*sin(t*PI);
      return node(p,9-5*t,blend(shell,shade,.5*bell((t-.87)/.12)),8+3*sin(t*PI)-3*t);
    }),10);
    oval(bend,5.3,4.3,4.2,blend(shell,band,.16));
    for(const side of sides){
      const end=tip.clone().add(V(side<0?(brown?5:16):0,side<0?-4:0,side*s*8));
      const outline=sequence(14,t=>{
        const p=bend.clone().lerp(end,t);
        p.x+=4*sin(PI*t);
        p.y-=3*sin(PI*t);
        const c=blend(shell,membrane,t);
        c.lerp(shade,.38*bell((t-.21)/.071));
        return node(p,t===1?0:1.7+3.2*sin(t*PI),c,2.2-t);
      });
      tube(outline,8,V(0,0,1));
      for(let i=0;i<23;i++){
        const p=outline[1+Math.floor(i*13/23)].p;
        const f=side>0?-1:1;
        const q=p.clone().add(V(f*(8+7*random()),-(brown?4:7)-6*random(),s*4));
        q.y=max(q.y,1);
        spine(p,q,.42,membrane,pearl,3);
      }
    }
  }
  for(const s of sides){
    face(s);
    antennae(s);
    feeding(s);
    for(let i=0;i<5;i++){
      leg(s,i);
      swimmeret(s,i+1);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material=new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:brown?.48:.31
  });
  const group=new T.Group();
  group.name=id;
  group.userData.size=size;
  group.add(new T.Mesh(geometry,material));
  return group;
}
