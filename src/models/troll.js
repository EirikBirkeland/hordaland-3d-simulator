import * as T from '../../vendor/three/three.module.js';

export const ids = ['troll-crab', 'hermit-crab', 'prideaux-hermit-crab'];
const V = (x,y,z) => new T.Vector3(x,y,z);
const tau = Math.PI * 2;
const { cos, sin, exp, abs } = Math;
const sides = [-1, 1];
const cream = 0xfde6b8, horn = 0x411f23, eye = 0x171819;
const mix = (a,b,t) => a+(b-a)*t;
const clamp = a => Math.max(0,Math.min(1,a));
const grain = (i,j) => sin(i*84.3+j*46.7+13*sin(i+j*17));

export function build(id, detail = 'high') {
  const prideaux = id === 'prideaux-hermit-crab', hermit = prideaux || id === 'hermit-crab';
  const size = prideaux ? .041 : hermit ? .078 : .11; // occupied shell length or stone crab carapace width
  const master = detail === 'master', high = detail === 'high' || master, low = detail === 'low';
  const lod = (a,b,c,d=a) => master ? d : high ? a : low ? c : b;
  const common = hermit && !prideaux;
  const coral = prideaux ? 0xc36539 : common ? 0xb36a30 : 0xc55837;
  const umber = prideaux ? 0x7a3423 : common ? 0x65351c : 0x803126;
  const gold = prideaux ? 0xd78956 : common ? 0xbe8037 : 0xe78954;
  const peach = prideaux ? 0xf0bf87 : common ? 0xe6ae71 : 0xf2a579;
  const xyz = [], rgb = [], triangles = [], colors = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c,new T.Color(c));
    return colors.get(c);
  }
  function vertex(pt,c,level=1,d=c,t=0) {
    const a = color(c), b = color(d);
    xyz.push(pt.x*size,pt.y*size,pt.z*size);
    for (const k of ['r','g','b']) rgb.push(clamp(level*mix(a[k],b[k],t)));
    return xyz.length/3-1;
  }
  function strip(n,rows,start,end,emit) {
    const offset = xyz.length/3;
    for (let j=0;j<rows;j++) {
      for (let i=0;i<n;i++) {
        emit(j,tau*i/n,i);
        const a = offset+j*n+i, b = offset+j*n+(i+1)%n;
        if (j) triangles.push(a-n,b-n,a,b-n,b,a);
        else if (start != null) triangles.push(start,b,a);
        if (j===rows-1 && end != null) triangles.push(a,b,end);
      }
    }
  }
  // Hermite interpolation for the curved profiles of shields and soft tissue.
  function profile(stations,t) {
    const end=stations.length-1, j=Math.min(end-1,Math.floor(t));
    const a=stations[Math.max(0,j-1)], b=stations[j], c=stations[j+1], d=stations[Math.min(end,j+2)];
    const f=t-j;
    return b.map((v,k)=>mix(v,c[k],f*f*(3-2*f))+
      .5*f*(1-f)*((1-f)*(c[k]-a[k])-f*(d[k]-v)));
  }
  // Ring stations are [x,y,z,radius,pigment]. Keep the broad axis of the
  // appendage aligned from joint to joint, even across the folded carpus.
  function limb(path,n=lod(7,4,3,16),depth=1,u=V(0,1,0),speckle=false) {
    const armoured=master && speckle;
    const details=[];
    if (armoured) {
      // Closely spaced sections resolve pigment patches and the hard lip
      // around each joint. Preserve local width extrema at the joints.
      const stations=[];
      for (let i=0;i<path.length-1;i++) {
        const a=path[i], b=path[i+1];
        const chord=V(...a).distanceTo(V(...b)), width=(a[3]+b[3])*.5;
        const divisions=Math.min(12,Math.ceil(chord/(width*.316)));
        for (let j=0;j<divisions;j++) {
          const t=j/divisions, s=t*t*(3-2*t);
          const r=mix(a[3],b[3],b[3] ? mix(t,s,.44) : t);
          stations.push([mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t),
            r,color(a[4]).clone().lerp(color(b[4]),s)]);
        }
      }
      path=[...stations,path[path.length-1]];
    }
    const p = path.map(q=>V(...q));
    const last = p.length-1;
    const start = low ? null : vertex(p[0],path[0][4],.73);
    const end = vertex(p[last],path[last][4]);
    let v;
    strip(n,last+(path[last][3] ? 1 : 0),start,end,(j,a,i)=>{
      if (!i) {
        const t = V(0,0,0);
        if (j) t.add(p[j].clone().sub(p[j-1]).normalize());
        if (j<last) t.add(p[j+1].clone().sub(p[j]).normalize());
        t.normalize();
        if (abs(t.dot(u))>.995) u = abs(t.x)<.86 ? V(1,0,0) : V(0,0,1);
        v = t.clone().cross(u).normalize();
        u = v.clone().cross(t);
      }
      const [, , , r,c] = path[j];
      const noise = grain(i,j);
      const q = u.clone().multiplyScalar(cos(a)*depth).addScaledVector(v,sin(a));
      if (armoured) {
        const t=j/last, palm=speckle==='palm', toe=speckle==='toe';
        const exposed=palm ? t<.59 : !toe;
        const blotch=cos(6*a+.77*sin(.43*j)+.17*j)*sin(.88*j+2*cos(3*a));
        const pigment=sin(3*a+sin(.4*j))+cos(.88*j-1.82*sin(2*a));
        const fleck=exposed && noise>(common?.988:.973);
        const stria=cos(6*a+.8*sin(.18*j));
        const bumps=(exposed ? .032*noise+.021*blotch : .005*noise)*(prideaux?.54:1);
        const point=p[j].clone().addScaledVector(q,r*(1+bumps+.02*stria));
        const light=.949+.09*q.y+.065*noise+.115*blotch;
        const tint=fleck ? cream : pigment<0 ? umber : gold;
        const surface=color(c).clone().lerp(color(tint),fleck ? (prideaux?.27:.59) :
          exposed ? .14*abs(pigment) : .018);
        if (prideaux) {
          // Golden midline, pale lateral streak and rusty pinpricks along
          // the two edges of each flattened walking leg.
          const stripe=exp(-11*(cos(a)+.16+.058*blotch)**2);
          const dot=abs(cos(a))>.5 && noise>.94;
          surface.lerp(color(cream),(.06+.52*stripe)*(toe?1.3:palm?.66:.9));
          if(dot) surface.lerp(color(0x722516),.83);
        } else if (common) {
          const dorsal=clamp(.35+.7*cos(a)+.23*blotch);
          const white=clamp(.59+.19*pigment+.32*blotch);
          const wash=palm?.068:toe?.168:speckle==='trunk'?.24:.53;
          surface.lerp(color(0xf0e7c8),wash*white*dorsal);
          if(noise>.81 && !toe) surface.lerp(color(0x653219),.79);
          if(palm && exposed) surface.lerp(color(0x6f4119),.29+.17*blotch);
        } else if (!toe) {
          // Mineral-white flecks collect on the exposed faces of the
          // stone crab's articles. Keep the inner sides pale at the roots.
          const ivory=clamp((.95-abs(point.z))*.94)*clamp(1.2-point.x);
          surface.lerp(color(0xf4e3cf),clamp(.77*ivory+.06*blotch));
        }
        vertex(point,surface,light);
        const seed=grain(i+113,j+9);
        const exposedClaw=palm && t<.53 && q.y>-.63;
        if (j>1 && t<.91 && point.y>.03 && ((exposedClaw && seed>(common?.65:.925)) ||
          (!palm && seed>.974 && (q.y>.25 || hermit)))) {
          const norm=q.clone().normalize();
          const scale=prideaux ? .052 : common && palm ? .081 : .09;
          const base=point.clone().addScaledVector(norm,-r*scale*.83);
          const dir=p[j+1].clone().sub(p[j]).normalize();
          const l=r*(prideaux ? .045 : common && palm ? .099 : palm||hermit ? .138 : .184);
          const tip=point.clone().addScaledVector(norm,l).addScaledVector(dir,l*.57);
          if (!toe) details.push([base.toArray(),tip.toArray(),r*scale*(1+.3*noise),surface,
            prideaux ? peach : cream]);
          if (common && (!palm || seed>.992)) {
            const length=.014+.008*noise;
            const end=point.clone().addScaledVector(norm,length).addScaledVector(dir,length*.84);
            end.y=Math.max(.001,end.y);
            details.push([base.toArray(),end.toArray(),.00135,peach,cream]);
          }
        }
        return;
      }
      const fleck = high && speckle && noise>.84;
      const stripe = high && prideaux && speckle && abs(cos(a))<.32;
      if (high && common && speckle==='palm' && j>0 && j<last*.62 && q.y>-.65) {
        const start=p[j].clone().addScaledVector(q,r*.925);
        const end=p[j].clone().addScaledVector(q,r*(1.12+.04*noise));
        details.push([start.toArray(),end.toArray(),r*.094,coral,cream]);
      }
      vertex(p[j].clone().addScaledVector(q,r),c,.91+.12*q.y+.065*noise,
          stripe || fleck ? cream : umber, stripe ? .46 : fleck ? (common?.64:.32) : speckle ? .15*(1-noise) : 0);
    });
    for (const part of details) thorn(...part);
  }
  function thorn(base,tip,r,c=coral,d=cream) {
    const p = V(...base), t = V(...tip).sub(p).normalize();
    const u = t.clone().cross(abs(t.y)<.93 ? V(0,1,0) : V(1,0,0)).normalize();
    const v = t.clone().cross(u);
    if (master && r>.003) {
      const small=r<.011;
      const rings=small ? [[0,1,0],[.56,.546,.47]] :
        [[0,1.16,0],[.18,.826,.06],[.36,.576,.16],[.72,.28,.54],[.91,.119,.86]];
      const length=p.distanceTo(V(...tip));
      strip(small ? 5 : 10,rings.length,null,vertex(V(...tip),d),(j,a)=>{
        const [h,w,b]=rings[j], curve=r*h*(1-h)*.37;
        const radius=w*r*(1+.056*sin(a*4));
        vertex(p.clone().addScaledVector(t,h*length).addScaledVector(u,radius*cos(a)+curve)
          .addScaledVector(v,radius*sin(a)),c,.83+.16*h+.053*cos(3*a),d,b);
      });
    } else strip(lod(5,4,3),1,null,vertex(V(...tip),d),(j,a)=>
        vertex(p.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a)),c));
  }
  function globe(x,y,z,rx,ry,rz,c) {
    const cornea=c===eye, side=Math.sign(z);
    const rows=lod(cornea?8:4,2,1,cornea?23:7);
    const pole=cornea && common ? 0xb5ae58 : c;
    strip(lod(cornea?15:8,5,4,cornea?42:14),rows,vertex(V(x-rx,y,z),pole),vertex(V(x+rx,y,z),pole),(j,a,i)=>{
      const h = Math.PI*((j+1)/(rows+1)-.5);
      const normal=V(sin(h),cos(a)*cos(h),sin(a)*cos(h));
      const p=V(x+rx*normal.x,y+ry*normal.y,z+rz*normal.z);
      if (cornea && common) {
        // The yellow-green compound eye is elongated and tilts outwards.
        // Fine vertical striations cross the reflective field below a
        // narrow dark patch near the upper outer surface.
        const up=.897*normal.y+.442*side*normal.z;
        const across=.897*side*normal.z-.442*normal.y;
        p.y+=.52*ry*up;
        p.z+=.254*side*rz*up;
        const facing=.71*normal.x+.68*up+.18*across;
        const band=cos(18*across+.26*sin(5*up)+.28*grain(i,j));
        const dark=clamp((facing-(master?.933:.878))*(master?33:14));
        const jade=color(0xd4d482).clone().lerp(color(0x595828),
          clamp(.21+.21*band+.15*grain(i,j)+.39*up)).lerp(color(0x191812),dark);
        vertex(p,jade,.96+.12*normal.x,cream,clamp((.834*normal.x+.54*up-.962)*24)*.44);
      } else if (high && cornea) {
        const facing=normal.dot(V(.59,.71,.38*side).normalize());
        const facet=((i+j)%2)*.26+.091*grain(i,j);
        const edge=clamp(.41-.95*normal.x-.31*normal.y);
        const glint=clamp((facing-.958)/.042);
        vertex(p,prideaux ? 0x211411 : 0x453429,.75+facet+.35*normal.y,glint ? 0xd6f3ed : prideaux ? 0x982415 : 0xc6aa84,
          glint ? glint**3*.84 : edge*(.33+.049*grain(i,j)));
      } else vertex(p,c,
             .91+.12*cos(a),cream,high && c===eye && i===0 && j===2 ? .34 : 0);
    });
  }

  function stoneShield() {
    const rows = high ? [[.48,.263],[.72,.289],[.895,.348],[.978,.404],[1,.452],
      [.967,.489],[.914,.521],[.84,.559],[.756,.598],[.652,.632],[.546,.65],
      [.44,.678],[.32,.685],[.214,.692],[.103,.694]] :
      low ? [[.731,.29],[1,.452],[.64,.626]] :
      [[.638,.277],[.948,.388],[1,.452],[.908,.521],[.711,.608],[.455,.675],[.245,.685]];
    function outline(a,r) {
      const f = cos(a);
      const notch=exp(-19*(f-.51)**2);
      const tail=exp(-75*(f+1)**2);
      return [(.51*f-.049+.019*tail)*r, -r*.497*sin(a)*(1-.187*f-.114*f*f-.054*notch)];
    }
    const countRows=master ? 84 : rows.length;
    const tubercles=[], shellSamples=[];
    const circumference=lod(48,24,12,174);
    strip(circumference,countRows,
      vertex(V(0,.26,0),peach,.8),vertex(V(0,.698,0),coral),(j,a,i)=>{
        const [r,h]=master ? profile(rows,j*(rows.length-1)/(countRows-1)) : rows[j], [x,z]=outline(a,r);
        const furrow=exp(-((abs(z)-.132-.29*x)**2)*1450-x*x*24);
        const lobes=exp(-((x+.115)**2+(abs(z)-.236)**2)*75);
        const speck=sin(351*i+111*j+23*sin(8*i+5*j));
        const mottling=sin(x*35+cos(z*45))*cos(45*z+3*sin(16*x));
        const y=h+(h>.46 ? .039*lobes-.032*furrow+(master?.003:high?.008:0)*speck : 0);
        const back=h>.45;
        if (master) {
          const scar=exp(-((x+.086-.22*abs(z))**2)*1157-z*z*14);
          const fold=exp(-((h-.435)**2)*15843);
          const plate=exp(-((h-.455)**2)*11134);
          const pock=grain(i+112,j+17), light=.912+.097*speck-.28*furrow-.21*scar-.21*fold;
          const relief=1-.014*fold+.018*plate+.003*pock;
          const up=back ? .004*mottling-.018*scar+.002*pock : 0;
          const pos=V(x*relief,y+up,z*relief);
          shellSamples.push(pos);
          const spot=pock>.955 && speck>.23;
          const tint=spot ? 0xffdbb1 : mottling<0 ? 0x852b25 : 0xe98958;
          vertex(pos,back ? 0xbd5432 : 0xf4b497,light,back ? tint : umber,
            back ? spot ? .69 : .22+.43*abs(mottling) : .26+.45*fold);
          if (back && spot && r>.15) {
            const d=.0061+.0032*speck;
            const dir=V(x,1-r*.68,z).normalize();
            tubercles.push([pos,dir,d,grain(i+1,j-2)]);
          }
          return;
        }
        const spot=high && speck>.958;
        const tint=spot ? cream : mottling<0 ? umber : gold;
        vertex(V(x,y,z),back ? 0xbd5432 : peach,.943+.09*speck-.28*furrow,
          back ? tint : umber,back ? spot?.49:.08+.27*abs(mottling) : .34);
      });
    // Low porcelain-tipped knobs between the long spines. Two rings of
    // unequal diameter give the tips a blunt cap in grazing light.
    for (const [p,d,r,seed] of tubercles) {
      const u=d.clone().cross(V(1,0,0)).normalize(), v=d.clone().cross(u);
      const height=r*(.94+.23*seed);
      strip(6,2,null,vertex(p.clone().addScaledVector(d,height),cream),(j,a)=>{
        const w=r*(j?.65:1.09)*(1+.074*sin(3*a+seed));
        vertex(p.clone().addScaledVector(d,j?.64*height:-.54*r)
          .addScaledVector(u,w*cos(a)).addScaledVector(v,w*sin(a)),j ? 0xffdcaa : coral);
      });
    }
    if (master) {
      // A few pale encrusting tubes follow the uneven surface of the
      // posterior lobes, attached to the sampled shell at each bend.
      function sample(row,col) {
        const j=Math.floor(row), i=Math.floor(col);
        const at=k=>shellSamples[k*circumference+i].clone().lerp(
          shellSamples[k*circumference+i+1],col-i);
        return at(j).lerp(at(j+1),row-j);
      }
      for (const [row,col,length,phase] of [[52,77,12,4.2],[67,98,8,2.1],[48,116,9,5.4]]) {
        const path=[];
        for(let j=0;j<=32;j++) {
          const t=j/32, bend=t*10+phase;
          const p=sample(row+length*t+1.08*sin(1.41*bend),col+2.1*sin(bend)+1.93*t);
          const radius=.0057*(.56+.44*t+.24*cos(j*2.6));
          p.y+=.003+.007*t**12;
          path.push([...p.toArray(),radius,j===32?0x9c7650:0xecdabb]);
        }
        limb(path,7);
      }
    }
    // Strong lateral teeth, with shorter denticles in the intervening gaps.
    const count=lod(28,18,12);
    for (let i=0;i<count;i++) {
      const a=tau*(i+.5)/count;
      if (cos(a)>.968) continue;
      const [x,z]=outline(a,low?.863:.945);
      const len=((high && i%2 ? .093 : .152)+.023*cos(a*7))*(1+.45*sin(a)**4);
      thorn([x,.466,z],[x+len*cos(a),.473+len*.57,z-len*sin(a)],len*.214,coral,peach);
    }
    // The spines stand in pairs over the gastric and branchial lobes.
    for (const s of sides) {
      const studs = [[.26,.103,.596,.093],[-.075,.236,.65,.118],[-.298,.094,.601,.096],
        [.068,.063,.67,.084],[-.378,.18,.543,.119],[.151,.294,.566,.169],
        [-.183,.34,.554,.154],[.318,.19,.528,.133],[-.147,.059,.637,.076],
        [-.043,.404,.54,.213],[.058,.231,.609,.088],[-.224,.207,.61,.093]];
      for (const [x,z,y,l] of studs.slice(0,lod(12,8,4))) {
        const tip=[x+x*l*.94,y+l,s*z*(1+l*(1.43+1.02*clamp((z-.2)*6)))];
        if (master) {
          const p=V(x,y-.031,s*z), q=V(...tip);
          const path=[[0,.052,umber],[.19,.043,0xb83a1c],[.31,.033,coral],
            [.53,.021,coral],[.747,.011,gold],[.928,.004,peach],[1,0,cream]];
          limb(path.map(([f,r,c])=>[...p.clone().lerp(q,f).toArray(),r,c]),15);
        } else if (high) {
          limb([[x,y-.022,s*z,.047,0xb83c1c],[x+x*l*.24,y+l*.31,s*z*(1+l*.35),.028,coral],
            [x+x*l*.61,y+l*.69,s*z*(1+l*.86),.013,gold],[...tip,0,cream]],6);
        } else thorn([x,y-.019,s*z],tip,.048);
      }
      if (high) for(let j=0;j<44;j++) {
        const a=(j+.41)*2.4, idx=6+j%8;
        const [r,h]=rows[idx], [x,z]=outline(a,r);
        const l=.028+.017*(1+sin(14*j));
        thorn([x,h-.034,abs(z)*s],[x+1.3*x*l,h+l*.67,abs(z)*s*(1+l*1.7)],.018,coral,peach);
      }
    }
    // Long forked rostrum above the eye stalks.
    limb([[.287,.527,0,.059,umber],[.45,.538,0,.046,coral],[.576,.599,0,.031,coral],
      [.642,.631,0,.022,peach]]);
    for (const s of sides) {
      thorn([.617,.621,0],[.83,.711,s*.067],.023,coral,peach);
      if (!low) thorn([.376,.514,.179*s],[.528,.614,.226*s],.031);
      if (high) thorn([.447,.542,.023*s],[.596,.612,.096*s],.021,coral,peach);
    }
    if (master) {
      // Curled abdomen, its successive ventral plates and combed edges.
      for (let k=0;k<6;k++) {
        const x=-.397+.104*k, z=.242-.019*k;
        const y=.241+.066*exp(-k*1.25);
        const sections=[[-.104,.68,umber],[-.058,.938,peach],[-.022,1,0xe49867],
          [.031,.994,0xd28055],[.061,.975,cream],[.075,.868,0xa95f39]];
        limb(sections.map(([dx,w,c])=>[x+dx,y+.015*(dx/.104)**2,0,w*z,c]),28,.189);
        for (const s of sides) for(let j=0;j<8;j++) {
          const dz=s*z*(.942+.05*sin(j*.37));
          thorn([x-.046+.013*j,y,dz],[x-.052+.013*j,y-.017,dz*1.08],.0024,gold,cream);
        }
      }
      for (const s of sides) {
        for (let k=0;k<6;k++) {
          const x=.411+.025*k, y=.54+.008*k;
          thorn([x,y,s*.019],[x+.018,y+.041+.012*sin(4*k),s*.039],.01,coral,peach);
        }
        for (let j=0;j<38;j++) {
          const a=s*(.38+j*.072), [x,z]=outline(a,.982);
          thorn([x,.442,z],[x+.028*cos(a),.475+.015*sin(j*4),z-.032*sin(a)],.011,coral,peach);
        }
      }
    }
  }

  // A continuous growing aperture swept from spire to lip. The helix
  // contracts both in pitch and diameter, so each whorl overlaps the next.
  function whelk() {
    const axis=V(-.643,.057,-.765).normalize();
    const forward=V(.763,-.034,-.644).normalize();
    const radial=axis.clone().cross(forward).normalize();
    const origin=V(-.034,.265,-.007).addScaledVector(radial,-.199);
    const spire=origin.clone().addScaledVector(axis,.642);
    const steps=lod(106,39,17,347), turns=lod(4.4,3.65,2.95,5.55);
    const lip=low ? [[0,.83,.85],[-.047,.57,.16]] :
      [[.012,1.017,1],[.019,.978,1],[.015,.896,.77],[-.023,.817,.36],[-.113,.62,.09]];
    const n=lod(24,10,6,104), growth=[];
    strip(n,steps+1+lip.length,vertex(spire,0x89735c),
      vertex(V(-.174,.32,.063),0x221713),(j,a,i)=>{
        const turn=turns*((steps-Math.min(j,steps))/steps)**1.65;
        const angle=turn*tau, r=.548**turn;
        const axial=cos(a), out=-sin(a);
        const [dx,w,shade]=j<=steps ? [0,1,1] : lip[j-steps-1];
        const rib=sin(angle*11.6+.77*sin(2*a)+.27*cos(3*angle));
        const striae=sin(27*a+1.3*sin(3*a)+.21*cos(angle));
        const cord=sin(11*a+.73*cos(3*a)+.26*sin(7*angle));
        const ridge=master ? .032*rib+.027*cord+.016*striae+.014*grain(i,j)
          : high ? .041*rib+.024*cord : .022*rib;
        const width=.199+.227*out*w*(1+ridge);
        const taper=axial<0 ? .26*axial*(1+.22*axial**6) : .233*axial;
        const p=origin.clone().addScaledVector(axis,.672*(1-r)+w*r*taper)
          .addScaledVector(radial,r*width*cos(angle))
          .addScaledVector(forward,dx-r*width*sin(angle));
        // The outer lip projects over the eyes, swept back below the legs.
        const canopy=exp(-1.65*angle*angle)*clamp(.5-.58*out);
        p.x+=.173*canopy-.173*clamp(-axial)*exp(-.32*angle*angle);
        p.y+=.018*canopy;
        const streak=.5+.5*sin(17.3*angle+3*sin(a+angle*2)+.6*sin(29*j+11*i));
        const band=.5+.5*cos((low?3:6)*a+.3*sin(angle));
        const patina=sin(4*angle+.78*sin(3*a))+cos(7*a+.12*sin(6*angle));
        const c=j>=steps ? 0xdecfbb : patina>1.21 ? 0x706947 : band>.85 ? 0x9c7454 : 0xbaa68d;
        const dirt=.055+.39*streak+.37*band+.15*turn/turns;
        if (master && j<steps) {
          const erosion=sin(27*a-5*angle+sin(2*angle))*cos(8*angle+15*sin(6*a));
          const algae=clamp(.63*patina+.27*erosion+.25*grain(i,j)+.18);
          const fossil=clamp(.53*striae+.39*streak+.28*grain(i,j)-.57);
          const ivory=color(0xc2a786).clone().lerp(color(0x695e46),algae).lerp(color(0xebdfd0),fossil);
          const tint=band>.83 ? 0x643d28 : 0x3f2d25;
          const light=.74+.105*rib+.08*cord+.126*out+.121*striae+.126*erosion+.11*grain(i,j);
          vertex(p,ivory,light,tint,clamp(dirt*.72+.094*erosion));
        } else vertex(p,c,shade*(.81+rib*.196+.15*out),j>=steps ? 0x522e20 : 0x432712,
           j>=steps ? 1-shade : dirt);
        const coarse=high && !master && ((j===89 && i===11) || (j===90 && i===12) || (j===92 && i===11) ||
                     (j===76 && i===13) || (j===77 && i===12));
        const colony=master && ((j===293 && i===56) || (j===295 && i===59) || (j===299 && i===58) ||
            (j===291 && i===53) || (j===296 && i===55) || (j===261 && i===61) || (j===259 && i===65) ||
            (j===320 && i===64) || (j===318 && i===60));
        if (coarse || colony) {
          const normal=axis.clone().multiplyScalar(axial).addScaledVector(radial,out*cos(angle))
            .addScaledVector(forward,-out*sin(angle));
          growth.push([p,normal,(master?.026:.032)+.011*sin(24*j)]);
        }
      });
    // A few settled acorn barnacles, each with a dark recessed opening.
    for (const [p,t,r] of growth) {
      const u=t.clone().cross(axis).normalize(), v=t.clone().cross(u);
      const rings=master ? [[-.66,1.11,0x786346],[.011,1.095,0xa48864],[.18,1.02,0xecd9b2],
        [.56,.738,0xdcc497],[.74,.648,0xffefda],[.78,.497,0xf1dab4],[.62,.438,0x625042],
        [.571,.306,0x33291e]] :
        [[-.6,1.16,0x756048],[.16,.98,0xb9a884],[.74,.617,0xffebc7],[.68,.432,0x856748]];
      strip(master?24:10,rings.length,null,vertex(p.clone().addScaledVector(t,r*.48),0x3e2916),(j,a,i)=>{
        const [h,w,c]=rings[j], d=w*r*(i%2 ? .945 : 1.044)*(master ? 1+.092*sin(6*a) : 1);
        vertex(p.clone().addScaledVector(t,h*r).addScaledVector(u,d*cos(a)).addScaledVector(v,d*sin(a)),
          c,i%2 ? .83 : 1);
      });
    }
  }

  // Calliactis palliata envelops the borrowed shell, leaving the crab's
  // cephalothorax exposed. Its feeding disc hangs below the aperture.
  function cloak() {
    const mantle=[[-.675,.357,.015,.101,.098],[-.642,.381,.027,.181,.18],
      [-.59,.395,.042,.239,.248],[-.49,.39,.033,.288,.314],
      [-.363,.375,.009,.301,.332],[-.21,.353,-.01,.301,.332],
      [-.086,.33,-.014,.287,.309],[-.022,.31,.003,.249,.271],
      [.024,.305,.007,.219,.223],[.034,.305,.006,.202,.209],
      [.027,.304,.007,.19,.196],[-.035,.304,.01,.172,.189],[-.146,.32,.03,.134,.161]];
    const magenta=0xbe285c, pearl=0xeed7ad;
    const n=lod(66,22,14,176), rows=lod(37,15,9,88);
    // Pigment is strongest on the paler apron. The sparse flecks toward
    // the apex are much less conspicuous beneath the adherent sediment.
    const spots=[];
    for (let k=0;high && k<6;k++) {
      const count=7+2*k;
      for (let i=0;i<count;i++) {
        const f=2.1+1.09*k+.24*grain(k,i), a=tau*(i+.26*grain(k+438,i)+.56*k)/count;
        const radius=.014+.0024*k+.005*grain(i,143+k);
        spots.push([f,a,radius,.22+.155*k]);
      }
    }
    let nearby=[];
    strip(n,rows,vertex(V(-.69,.35,.019),0x825343),
      vertex(V(-.161,.312,.041),0x402125),(j,a,i)=>{
        const f=j*(mantle.length-1)/(rows-1);
        const [x,y,z,h,w]=profile(mantle,f);
        const groove=2*sin((a+.36+.23*sin(f*.868))*.5);
        const seam=exp(-29*groove**2);
        const lobe=exp(-8*(abs(groove)-.39)**2);
        const lined=cos(54*a+2*sin(f)+.46*sin(11*a));
        const crinkle=sin(18*a+.57*sin(4*f))+sin(7*a+f)+.57*cos(a*11+.7*f);
        const grainy=master ? .006*lined+.009*grain(i,j) : 0;
        const r=1+.012*crinkle-.21*seam+.071*lobe+.066*cos(2*a+.66*f)+grainy;
        const p=V(x+.031*cos(a)*sin(f*.67)+.007*sin(4*a)+.074*lobe*clamp((f-3)*.32),
          y+h*r*cos(a),z+w*r*sin(a)+.038*sin(.66*f));
        p.x-=.02*clamp(.83-.91*cos(a));
        const edge=exp(-((f-8.54)**2)*7);
        let spot=0;
        if (high) {
          if (!i) nearby=spots.filter(([s])=>abs(f-s)<=1);
          for (const [s,b,rad,strength] of nearby) {
            const d=Math.hypot(1.71*w*sin(.5*(a-b)),(f-s)*.104);
            spot=Math.max(spot,strength*clamp((master?.51:.72)+(rad-d)*(master?82:42)));
          }
        } else {
          // Stagger single-vertex spots so distant markings remain separate.
          const row=j%2===1;
          const phase=i+(j>>1);
          if (row && phase%3===0 && i<n-1 && f<8 && f>3.5) spot=.935;
        }
        if (f>9.4) vertex(p,0x85433a,.83-.21*(f-9.4),0x321414,(f-9.4)*.27);
        else {
          const worn=cos(7*a+2*sin(.72*f))+sin(2.63*f+.76*sin(12*a));
          const chestnut=clamp((7.1-f)*.228+.93*seam+.08*crinkle+.16*worn+.17*cos(a));
          const amber=color(0xbe8145).clone().lerp(color(0x58422d),
            clamp(.34+.29*worn+.18*lined+.7*seam));
          const base=color(pearl).clone().lerp(amber,chestnut);
          const sand=master ? clamp(.61*grain(i,j)+.13*worn+.12*chestnut-.61) : 0;
          base.lerp(color(0xf8e4c6),sand).lerp(color(0xecaa88),.53*edge);
          vertex(p,base,.88+.051*crinkle-.31*seam+.064*lined+.068*grain(i,j),magenta,spot);
        }
      });
    // Oral disc tilts towards the claws. Two interleaved crowns of
    // curved, tapering tentacles extend forward and out under the rim.
    const core=V(-.095,.113,.014), normal=V(.417,-.909,0).normalize();
    const u=V(.909,.417,0).normalize(), v=normal.clone().cross(u);
    const ring=(a,r,d)=>core.clone().addScaledVector(u,r*.72*cos(a))
      .addScaledVector(v,r*sin(a)).addScaledVector(normal,d);
    const plate=high ? [[-.096,.133],[-.033,.184],[-.009,.198],[.014,.188],
      [.022,.135],[.012,.092],[.02,.048],[.021,.031],[.005,.023]] :
      [[-.074,.164],[0,.19],[.019,.075]];
    strip(lod(25,12,7,116),plate.length,null,vertex(ring(0,0,-.014),0x6b283a),(j,a)=>{
      const [d,r]=plate[j], line=.5+.5*sin(42*a+.51*j);
      vertex(ring(a,r,d+.004*line),j===1 ? magenta : pearl,.87+.11*line,
        0xb35c78,j>6?.63:.245*line);
    });
    const count=lod(36,17,11,92);
    for (let i=0;i<count;i++) {
      const a=i*tau/count+.021*sin(46*i), inner=i%2;
      const r=.179-inner*.036, length=.086+.021*sin(713*i)-inner*.027;
      const segs=lod(4,2,1,11), path=[];
      for(let j=0;j<=segs;j++) {
        const t=j/segs;
        const ph=a+.087*t*sin(12*i)+.039*sin(t*4+i);
        const p=ring(ph,r+length*t,.009+.061*t+.018*sin(t*6+i)*t+.018*sin(t*Math.PI));
        p.x+=.029*t*t+.014*sin(6*t+i)*t;
        p.y=Math.max(.013,p.y+.013*t*t+.019*t*sin(i*7.5+.17*t));
        p.z+=.023*t*sin(i*91+t*5);
        path.push([...p.toArray(),(.0083+.0016*sin(55*i))*(1-t)**.62,
          t<.18 ? 0xa77c5c : t<.69 ? 0xc5b29d : 0xeedeca]);
      }
      limb(path,lod(4,3,3,8));
    }
  }

  function hermitBody() {
    const thorax=[[-.192,.318,.071,.105,0x442520],[-.061,.286,.02,.145,umber],
      [.101,.276,0,.149,0xb75735],[.203,.278,0,.123,peach],[.261,.268,0,.064,coral]];
    if (high) {
      thorax.splice(3,0,[.136,.277,0,.144,0xe78c4b],[.158,.278,0,.132,umber],
        [.169,.278,0,.136,0xcd6133]);
      thorax.splice(2,0,[.016,.279,0,.15,coral],[.031,.277,0,.141,0x963e29],
        [.042,.277,0,.145,peach],[.073,.277,0,.151,0xd86a3f]);
    }
    limb(thorax,lod(20,8,5,44),.832,V(0,1,0),'trunk');
    if (!low) thorn([.214,.317,0],[.285,.345,0],.027,coral,peach);
    if (master) for (const s of sides) {
      // Paired branchiostegites and small supporting legs under the lip.
      limb([[.007,.276,.088*s,.049,umber],[.066,.285,.114*s,.044,peach],
        [.119,.283,.119*s,.034,coral],[.19,.274,.086*s,.026,peach],
        [.203,.254,.078*s,.012,umber]],17,1.69,V(0,1,0),'trunk');
      limb([[.058,.221,.049*s,.028,coral],[-.01,.166,.141*s,.024,peach],
        [-.047,.193,.173*s,.02,coral],[-.075,.27,.182*s,.015,cream],
        [-.063,.293,.176*s,.004,umber]],11);
      for(let j=0;j<4;j++){
        const p=V(.072+.031*j,.342-.004*j,s*(.083-.004*j));
        thorn(p.toArray(),[p.x+.04,p.y+.035,p.z+s*.011],.01,coral,peach);
      }
    }
  }

  // Independent rigid articles meet around a recessed flexible joint.
  // The longest article carries two staggered rows of defensive spines.
  function legArmour(pts,s,r) {
    const joints=pts.map(([x,y,z])=>V(x,y,z*s));
    const widths=[1,1.12,.91,.815,.59];
    const cuff=prideaux ? 0xf2cc9c : common ? 0xeccea2 : peach;
    for (let k=0;k<5;k++) {
      const a=joints[k], b=joints[k+1], radius=r*widths[k];
      const tangent=b.clone().sub(a).normalize();
      const lateral=tangent.clone().cross(V(0,1,0)).normalize();
      const dorsal=lateral.clone().cross(tangent);
      const bend=k===4 ? (hermit?.88:1.13) : k===1 ? -.183 : .126;
      const point=t=>t===1 ? b.clone() : a.clone().lerp(b,t).addScaledVector(dorsal,radius*bend*sin(Math.PI*t));
      const rounded=(k===1 ? 1.087 : 1);
      const tipColor=prideaux ? 0xddaf70 : common ? 0xaa6c28 : 0xba551f;
      const rings=k===4 ? [[0,.78,umber],[.062,1.05,peach],[.144,.92,coral],[.411,.788,coral],
        [.549,.68,hermit ? peach : coral],[.66,.549,tipColor],[.801,.31,tipColor],[.938,.134,umber],[1,0,horn]] :
        [[.012,.616,umber],[.048,.868,cuff],[.098,.944,coral],[.199,.923,coral],
          [.417,rounded,coral],[.687,1,coral],[.833,.944,coral],[.91,.933,coral],
          [.947,.99,cuff],[.956,.867,peach],[.99,.58,umber]];
      const path=rings.map(([t,w,c])=>{
        const pale=(k<2 && t<.29 && !hermit) || (common && k===2 && t<.26);
        return [...point(t).toArray(),w*radius,pale ? 0xeacfa8 : c];
      });
      const height=k===4 ? 1.06 : prideaux ? 1.46 : common ? 1.24 : 1.31;
      limb(path,hermit ? 16 : 18,height,dorsal,k===4?'toe':'leg');
      const joint=radius*(k===0?.963:.92);
      globe(...a.toArray(),joint,joint*1.08,joint,k===0?coral:prideaux?0xc97a45:common?0xa66033:0xa34f33);
      if (k===0 || k===4 || prideaux) continue;
      const count=hermit ? (k===1?6:9) : [0,7,5,6][k];
      for (let i=0;i<count;i++) {
        const t=.126+.782*(i+.26*grain(i,k))/(count-1);
        const p=point(t);
        for (const side of sides) {
          const dir=dorsal.clone().addScaledVector(lateral,side*(.49+.29*sin(i*2))).normalize();
          const start=p.clone().addScaledVector(dir,.691*radius);
          const l=radius*(hermit ? 1.38+.097*grain(i,k) :
            1.97+.49*grain(i,k)+.56*(k===1 && side===s));
          const q=p.clone().addScaledVector(dir,l).addScaledVector(tangent,l*.312);
          thorn(start.toArray(),q.toArray(),radius*(hermit?.171:.306),
            coral,hermit ? cream : peach);
          if (hermit) {
            for (let f=0;f<2;f++) {
              const end=q.clone().addScaledVector(tangent,.012*f)
                .addScaledVector(lateral,side*(.012+.009*grain(i,f)));
              thorn(start.toArray(),end.toArray(),.00142,0xe9ab65,cream);
            }
          }
        }
      }
      if (!hermit) {
        for(let j=0;j<3;j++) {
          const angle=tau*j/3;
          const dir=dorsal.clone().multiplyScalar(cos(angle)).addScaledVector(lateral,sin(angle));
          const p=point(.879);
          thorn(p.clone().addScaledVector(dir,radius*.691).toArray(),
            p.addScaledVector(dir,radius*2.343).addScaledVector(tangent,radius*.892).toArray(),
            radius*.352,coral,peach);
        }
      }
    }
  }

  // Each walking leg travels through a broad merus, a high flexed knee
  // and a narrow, hooked dactyl planted on the substrate.
  function walk(s,k) {
    const h=hermit, r=h ? (prideaux?.026:.031)-.002*k : .062-.003*k;
    const pace=s*(k%2 ? -.049 : .032);
    const points=prideaux ? [
      [.126-.106*k,.225,.079],
      [.151-.074*k,.212,.185],
      [.225-.219*k,.322-k*.023,.302+.071*k],
      [.365-.559*k,.236,.335+.12*k],
      [.416-.637*k,.109,.468+.117*k],
      [.49-.605*k+pace,0,.517+.129*k]
    ] : h ? [
      [.131-.114*k,.224,.078],
      [.154-.06*k,.202,.164],
      [.272-.126*k,.343-k*.032,.235+.064*k],
      [.375-.197*k,.269,.294+.088*k],
      [.438-.302*k,.128,.348+.124*k],
      [.54-.449*k+pace,0,.389+.153*k]
    ] : [
      [.148-.196*k,.346,.249],
      [.165-.238*k,.362,.527],
      [[.452,-.102,-.753][k],.862-.057*k+s*.064,[1.135,1.276,1.004][k]],
      [[.617,-.04,-.954][k],.677-.076*k+s*.039,[1.516,1.635,1.258][k]],
      [[.84,-.174,-1.214][k],.269,[1.824,1.959,1.609][k]],
      [[.912,-.196,-1.326][k]+pace,0,[1.904,2.056,1.715][k]]
    ];
    if (master) {
      legArmour(points,s,r);
      return;
    }
    const at=(i,t,w,c)=>{
      const p=V(...points[i]).lerp(V(...points[i+1]),t);
      return [p.x,p.y,p.z*s,r*w,c];
    };
    const root=at(0,0,.87,umber), knee=at(2,0,.94,coral);
    const ankle=at(4,0,.57,peach), nail=at(4,1,0,horn);
    const joint=h ? cream : peach;
    const path=low ? [root,at(1,0,1,coral),knee,ankle,nail] : [
      root,at(1,0,.96,joint),at(1,.38,1.14,coral),knee,
      at(2,.62,.98,coral),at(3,0,.805,joint),at(3,.64,.69,coral),ankle,
      at(4,.55,.41,h ? gold : coral),nail
    ];
    if (high) {
      path.splice(9,0,at(4,.8,.221,h ? gold : umber));
      path.splice(7,0,at(3,.92,.594,coral));
      path.splice(6,0,at(3,.12,.84,coral));
      path.splice(5,0,at(2,.874,.816,umber));
      path.splice(4,0,at(2,.156,.81,joint),at(2,.308,.96,coral));
      path.splice(3,0,at(1,.80,1,coral),at(1,.926,.792,umber));
      path.splice(2,0,at(1,.108,.93,coral));
      path.splice(1,0,at(0,.688,1,coral));
    }
    limb(path,lod(7,4,3),h?1.25:1.17,V(0,1,0),true);
    if (!low && !h) {
      for (let j=0;j<(high ? 13 : 4);j++) {
        const seg=j<2?1:j<4?2:1+j%3;
        const t=j<4?[.544,.96,.277,.804][j]:.084+(j-4)*.087;
        const p=at(seg,t,0,coral);
        const dir=j<4 ? 0 : j%2 ? 1 : -1;
        const len=r*(j<4?2.82:1.85);
        thorn([p[0]+dir*r*.535,p[1]+r*.48,p[2]],
              [p[0]+dir*len*.86,p[1]+len*(dir?.484:1),p[2]+s*len*.31],r*.443,coral,peach);
      }
    }
    if (common && high) for(let j=0;j<12;j++) {
      const p=at(3+j%2,.072*j,0,gold);
      const sign=j%3===0 ? 1 : -1;
      thorn([p[0],p[1],p[2]+s*r*.08],
            [p[0]+sign*.018,p[1]+.012,p[2]+s*r*(1.089+.57*sin(j))],.0025,peach,cream);
    }
  }

  function claw(s) {
    const right=s>0, h=hermit;
    const wrist=prideaux ? [.346,.171+s*.019,.15*s] :
      common ? [.37,.185+s*.017,.154*s] : [.884,.304+s*.043,.504*s];
    const r=prideaux ? (right?.061:.039) : common ? (right?.089:.046) : (right?.135:.09);
    const path=h ? [[.136,.224,.067*s,.039,umber],[.247,.209,.147*s,right?.049:.036,coral],
      [...wrist,r*.56,peach]] : [[.27,.378,.139*s,.069,umber],[.679,.403,.587*s,.088,coral],
      [...wrist,r*.563,peach]];
    if (!low) {
      path.splice(2,0,h ? [.294,.201,.157*s,r*.689,coral] : [.802,.369,.587*s,r*.828,coral]);
      path.splice(1,0,h ? [.181,.178,.121*s,.048,peach] : [.442,.301,.397*s,.071,peach]);
    }
    if (high && !prideaux) {
      const p=path[2], q=path[3];
      for (let i=0;i<5;i++) {
        const a=V(...p).lerp(V(...q),i*.225);
        const reach=(h?.88:1.26)+.19*grain(i,4);
        thorn([a.x,a.y+.36*r,a.z],[a.x+.18*r,a.y+reach*r,a.z+s*(.56+.31*grain(3,i))*r],r*(h?.149:.209),coral,peach);
      }
    }
    if (master) {
      const [x,y,z,w]=path[2];
      globe(x,y,z,w,w*.968,w,umber);
      const a=V(...path[1]), b=V(...path[2]), c=V(...path[3]);
      path.splice(3,0,[...b.clone().lerp(c,.115).toArray(),w*.72,umber],
        [...b.clone().lerp(c,.211).toArray(),w*.95,peach]);
      path.splice(2,0,[...a.clone().lerp(b,.604).toArray(),w*1.11,coral],
        [...a.clone().lerp(b,.825).toArray(),w*1.09,peach],
        [...a.clone().lerp(b,.894).toArray(),w*.887,umber]);
    }
    limb(path,lod(8,4,3,22),1.11,V(0,1,0),'arm');
    const dx=prideaux ? right?.33:.269 : common ? right?.205:.158 : right?.423:.432;
    const dz=prideaux ? right?.063:.072 : common ? right?.105:.086 : right?.188:.121;
    const dy=prideaux ? -.102 : common ? -.125 : -.172;
    const u=h ? V(-.12,.688,-.725*s) : V(.04,.581,-.813*s);
    const p=(t,b,w,c)=>[wrist[0]+t*dx+b*r*u.x,wrist[1]+t*dy+b*r*u.y,
        wrist[2]-s*dz*t+b*r*u.z,w*r,c];
    const nail=common?0xd7ae73:prideaux?0xf8d9a8:0xf9c487;
    const base=p(0,0,.51,coral), palm=p(.343,0,1,common ? 0x965626 : coral);
    const tip=p(1,.025,0,nail), thumb=p(.398,.47,.45,peach);
    const opening=prideaux?.611:common?(right?.474:.698):.756;
    const fixed=low ? [base,palm,p(.746,-.471,.318,peach),tip] :
      [base,p(.134,0,.825,peach),palm,p(.505,-.161,.803,coral),
       p(.658,-.453,.43,peach),p(.812,-.388,.27,nail),p(.946,-.19,.129,nail),tip];
    const moving=low ? [thumb,p(.687,opening,.314,coral),p(.938,.197,0,nail)] :
      [thumb,p(.57,.659,.443,coral),p(.735,opening,.284,peach),
       p(.862,.372,.207,nail),p(.955,.119,0,nail)];
    if (high) {
      moving.splice(2,0,p(.644,.676,.376,coral));
      fixed.splice(3,0,p(.417,-.066,.953,coral));
      for (let i=0;!prideaux && i<7;i++) {
        const t=.155+i*.056, a=p(t,.59,0,coral);
        const height=h?1.02:1.39;
        thorn(a,p(t+.052,height+.096*sin(i),0,cream),r*.117,peach,cream);
      }
      for (let i=0;i<4;i++) {
        const t=.65+i*.062;
        thorn(p(t,-.421,0,nail),p(t+.018,.044,0,nail),r*.084,nail,cream);
      }
    }
    if (master) {
      const thumbBase=p(.502,.514,.351,umber);
      globe(...thumbBase.slice(0,3),r*.378,r*.388,r*.391,umber);
      fixed.splice(2,0,p(.228,.041,.964,coral));
      fixed.splice(6,0,p(.599,-.384,.569,peach));
      moving.splice(1,0,p(.514,.59,.48,coral));
      for(let j=0;j<6;j++) {
        const t=.663+j*.042;
        const height=t<.735 ? mix(.676,opening,(t-.644)/.091) : mix(opening,.372,(t-.735)/.127);
        thorn(p(t,height,0,nail),p(t+.019,height-.346,0,cream),r*(.076+.014*sin(18*j)),nail,peach);
      }
      for (const sign of sides) {
        if (prideaux) continue;
        for (let j=0;j<15;j++) {
          const t=.13+.029*j;
          const b=V(...p(t,.012,0,coral)), spread=r*(.87+.1*sin(t*6));
          b.z+=sign*r*.31;
          const end=b.clone().add(V(r*.21,r*(.34+.24*grain(j,s)),sign*spread*(.75+.21*grain(s,j))));
          thorn(b.toArray(),end.toArray(),r*.069,coral,cream);
        }
      }
    }
    limb(fixed,lod(9,5,3,32),prideaux?1.23:common?.997:1.19,u,'palm');
    limb(moving,lod(7,4,3,21),1.06,u,'palm');
  }

  function feedingAppendages(s,x,y,z) {
    const scale=hermit ? 1 : 1.43;
    const p=(dx,dy,dz,w,c)=>[x+dx*scale,y+dy*scale,dz*scale*s,w*scale,c];
    // Setae on overlapping maxillipeds and the slender palp in front.
    for (let i=0;i<3;i++) {
      const h=.011*i, wide=.048+i*.017;
      const path=[p(-.153,-.153,wide,.031,umber),p(-.089,-.171-h,wide+.021,.032,coral),
        p(-.045,-.179-h,wide,.028,peach),p(-.018,-.166-h,.02+i*.013,.019,coral),
        p(-.011,-.14-h,.021+i*.012,.013,peach),p(-.016,-.108-h,.027+i*.009,.006,gold)];
      limb(path,10,1.24,V(0,0,1));
      const start=V(...path[3]), end=V(...path[5]);
      for(let j=0;j<10;j++) {
        const a=start.clone().lerp(end,j/10);
        const tip=a.clone().add(V(.02+.006*sin(j),.011,-s*.014).multiplyScalar(scale));
        thorn(a.toArray(),tip.toArray(),.00154*scale,peach,cream);
      }
    }
    const palp=[p(-.092,-.149,.062,.013,umber),p(-.014,-.158,.091,.013,coral),
      p(.029,-.139,.089,.009,peach),p(.041,-.116,.073,.006,coral),
      p(.039,-.098,.052,.004,gold),p(.026,-.088,.039,0,cream)];
    limb(palp,9);
    // Second flagellum of each antennule with a comb of chemosensory hairs.
    const root=V(x+.071,y-.015,z*.368), end=V(x+.152,y+.012,z*.779);
    limb([[...root.toArray(),.005,gold],[x+.095,y-.004,z*.467,.0058,coral],
      [...end.toArray(),.0038,peach],[x+.187,y-.014,z*.906,0,cream]],8);
    for(let j=0;j<21;j++) {
      const a=root.clone().lerp(end,j/21), b=a.clone().add(V(.01,.027+.005*sin(j),.012*s));
      thorn(a.toArray(),b.toArray(),.00092,coral,cream);
    }
  }

  function longAntenna(feeler,s) {
    const rings=[];
    for(let i=0;i<feeler.length-1;i++) {
      const a=feeler[i], b=feeler[i+1], start=V(...a), end=V(...b);
      const count=i<2 ? 3 : 18;
      for(let j=0;j<count;j++) {
        const f=j/count;
        const at=start.clone().lerp(end,f);
        const bow=sin(Math.PI*f);
        at.z+=s*bow*(i<2?.002:.006);
        at.y+=bow*(i<2?.002:.009);
        const r=mix(a[3],b[3],f);
        const edge=j===0 || (i>1 && j%4===0);
        const tint=prideaux ? 0xdebd90 : common ? 0x956223 : i%2 ? coral : gold;
        rings.push([...at.toArray(),r*(edge?.901:1.06),edge ? peach : tint]);
        if (i<2 && j===1) {
          const tip=at.clone().add(V(.046,.012,s*.045));
          thorn(at.toArray(),tip.toArray(),r*.537,coral,cream);
        }
      }
    }
    rings.push(feeler[feeler.length-1]);
    limb(rings,9);
  }

  function face(s) {
    const h=hermit;
    const x=prideaux?.277:h?.3:.497, y=prideaux?.363:h?.38:.514, z=s*(prideaux?.073:h?.096:.137);
    const root=h?[.175,.297,.039*s,.03,umber]:[.328,.45,.096*s,.045,umber];
    const r=prideaux?.021:common?.0225:.028;
    const stalk=[root,[x,y,z,r*.74,h?cream:peach]];
    if (!low) stalk.splice(1,0,h?[prideaux?.24:.261,.337,.067*s,.019,0xeec5ac]:[.429,.477,.116*s,.033,coral]);
    if (master) {
      const a=V(...stalk[0]), b=V(...stalk[1]), c=V(...stalk[2]);
      stalk.splice(2,0,[...b.clone().lerp(c,.334).toArray(),r*.71,h?cream:peach],
        [...b.clone().lerp(c,.504).toArray(),r*.82,h ? 0xe1aba3 : gold],
        [...b.clone().lerp(c,.636).toArray(),r*.916,h ? 0xf4dec5 : coral]);
      stalk.splice(1,0,[...a.clone().lerp(b,.565).toArray(),r*1.126,coral],
        [...a.clone().lerp(b,.727).toArray(),r*.716,umber]);
      thorn(a.clone().lerp(b,.61).toArray(),[x-.037,y+.004,z*.78],r*.513,coral,peach);
      feedingAppendages(s,x,y,z);
    }
    limb(stalk,lod(7,4,3,17));
    globe(x,y,z,r,r*.916,r,eye);
    const base=h?[.191,.265,.078*s,.022,coral]:[.339,.413,.188*s,.022,umber];
    const fork=h?[.328,.326,.181*s,.007,gold]:[.514,.449,.25*s,.014,peach];
    const tip=h?[.753,.287+.081*s,.58*s,0,peach]:[.97,.575+.03*s,.443*s,0,coral];
    const feeler=[base,fork,tip];
    if (!low) {
      feeler.splice(2,0,h?[.485,.359+.037*s,.349*s,.0034,coral]:[.746,.499,.35*s,.007,coral]);
      limb([root,[x,y-.084,z*.32,.011,peach],
        [x+.136,y+.049,z*.408,.006,gold],[x+.193,y+.071,z*.622,0,coral]],lod(5,3,3,10));
      limb([h?[.157,.213,.063*s,.042,umber]:[.276,.34,.106*s,.077,umber],
          [x-.019,y-.161,.039*s,h?.026:.051,peach],
          [x-.004,y-.087,.024*s,h?.013:.026,coral]],lod(6,4,3,13));
    }
    if (high) {
      feeler.splice(1,0,h?[.291,.301,.134*s,.019,cream]:[.466,.429,.212*s,.017,gold]);
      for (let i=0;i<3;i++) {
        const a=x+.136+.0171*i;
        thorn([a,y+.049+i*.0066,z*(.408+.0642*i)],[a+.034,y+.085+i*.009,z*.663],.0045,gold,cream);
      }
    }
    if(master) longAntenna(feeler,s);
    else limb(feeler,lod(5,3,3));
  }

  if (hermit) {
    if (prideaux) cloak();
    else whelk();
    hermitBody();
  } else stoneShield();
  for (const s of sides) {
    for (let k=0;k<(hermit?2:3);k++) walk(s,k);
    claw(s);
    face(s);
  }

  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  mesh.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  mesh.setIndex(triangles);
  mesh.computeVertexNormals();
  const group = new T.Group();
  group.name=id;
  group.userData.size=size;
  group.add(new T.Mesh(mesh,new T.MeshStandardMaterial({vertexColors:true,roughness:.59,side:T.DoubleSide})));
  return group;
}
