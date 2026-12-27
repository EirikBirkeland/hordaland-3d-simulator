import * as T from '../../vendor/three/three.module.js';

export const ids = ['plumose', 'dead-mans-fingers', 'reef-coral'];

const { sin, cos, PI } = Math;
const tau = 2 * PI;
const v = (x, y, z) => new T.Vector3(x, y, z);
const up = v(0, 1, 0);
const radial = a => v(cos(a), 0, -sin(a));
const shade = (hex, f = 1) => new T.Color(hex).multiplyScalar(f);
const mix = (a, b, t) => shade(a).lerp(shade(b), T.MathUtils.clamp(t, 0, 1));
const at = (p, axis, r) => p.clone().addScaledVector(axis, r);

function random(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}

// Local angles advance counterclockwise looking back toward the attachment.
function plane(axis) {
  const x = v().crossVectors(Math.abs(axis.z) < .9 ? v(0, 0, 1) : up, axis).normalize();
  const y = v().crossVectors(axis, x);
  return a => x.clone().multiplyScalar(cos(a)).addScaledVector(y, sin(a));
}

// Work in millimetres, sharing vertices across rings to keep the normals soft.
class Skin {
  points = [];
  colors = [];
  triangles = [];

  vertex(p, color) {
    this.colors.push(color.r, color.g, color.b);
    return this.points.push(p) - 1;
  }

  ring(n, last, sample) {
    const row = Array.from({length:n}, (_, i) => sample(tau * i / n, i));
    if (last) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.triangles.push(last[i], last[j], row[i], row[i], last[j], row[j]);
      }
    }
    return row;
  }

  cap(row, center, color, bottom = false) {
    const tip = this.vertex(center, color);
    for (let i = 0; i < row.length; i++) {
      const a = row[i], b = row[(i+1) % row.length];
      this.triangles.push(bottom ? b : a, bottom ? a : b, tip);
    }
  }

  mesh(roughness, master) {
    const g = new T.BufferGeometry();
    const coords = new Float32Array(this.points.length*3);
    this.points.forEach((p,i) => {
      coords[3*i] = p.x*.001;
      coords[3*i+1] = p.y*.001;
      coords[3*i+2] = p.z*.001;
    });
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    for (let i=0; i<this.colors.length; i++) {
      this.colors[i]=T.MathUtils.clamp(this.colors[i],0,1);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.triangles);
    g.computeVertexNormals();
    return new T.Mesh(g, new T.MeshStandardMaterial({
      vertexColors:true, roughness, side:master ? T.DoubleSide : T.FrontSide
    }));
  }
}

// A gently bent triangular filament. Each successive ring narrows.
function filament(s, origin, reach, bend, width, root, tip, steps) {
  const disc = plane(reach.clone().normalize());
  let last;
  for (let j = 0; j < steps; j++) {
    const t = j / steps;
    const center = at(at(origin, reach, t), bend, t*t);
    const c = root.clone().lerp(tip, Math.sqrt(t));
    last = s.ring(3, last, a => s.vertex(at(center, disc(a), width * (1 - .78*t)), c));
  }
  s.cap(last, origin.clone().add(reach).add(bend), tip);
}

// A ruff of rounded, folded lobes curls back down over the collar.
// Share the crown shape and attitude of the tentacles across levels.
const crownOrigin = v(20,148,-5);
function fold(a) {
  return sin(5*a+.82*sin(3*a))+.5*cos(8*a-.5)+.24*sin(13*a+.2);
}
function crown(a,t) {
  const wave = fold(a+.053*t);
  const r = (19+46*sin(t*1.75))*(1+t*(.12*wave+.071*sin(2*a))) + 1.1*t*sin(17*a+3*t);
  const y = -5+24*sin(PI*t)-12*t*t+10.4*t*wave+.08*r*cos(a)+.035*r*sin(a)
    + t*t*(1.4*sin(18*a+t)+.71*cos(37*a))+.24*cos(62*a+2*t);
  return at(at(crownOrigin,radial(a),r),up,y);
}
function plumeAxis(a,t,rng) {
  // The inner fringe curls across the mouth. At the margin the tips
  // diverge along each lobe, some pointing back down the column.
  const tilt = -.60+2.91*t+.81*(rng()-.5)+.21*sin(7*a+3*t);
  const side = a-.48*cos(5*a+.82*sin(3*a))+.25*sin(8*a)+.52*(rng()-.5);
  const axis = radial(side).multiplyScalar(sin(tilt));
  axis.y = cos(tilt);
  return axis;
}
function columnRadius(r,y,a) {
  // Fleshy, scalloped pedal lobes disappear rapidly up the shaft.
  const foot = Math.exp(-y/9);
  const lobe = Math.max(0,cos(8*a+.8*sin(5*a)))**3;
  return r*(1.23-.19*foot)+foot*(7*lobe+3*sin(3*a));
}

function plumose(s, lod) {
  const rng = random(1341);
  const n = [14,21,48][lod];
  const center = crownOrigin;
  let row;
  // Pedal disc, scapus, parapet and capitulum.
  const stalk = [
    [0,0,50,0x85451b,0],[1,6,51,0xffae32,1],
    [2,15,43,0xfdb953,0],[0,38,34,0xfec366,1],
    [-1,62,32,0xffcf75,0],[3,84,31,0xffc667,2],
    [9,103,30,0xf6a838,0],[12,109,31,0xffd17c,1],
    [14,112,27,0xcb681f,1],[17,119,27,0xf2912f,0],
    [18,127,31,0xffa945,1]
  ];
  for (const [x,y,r,tint,level] of stalk) {
    if (level > lod) continue;
    row = s.ring(n, row, a => {
      const f = .038*cos(4*a + y*.035) + .023*sin(9*a) + .018*sin(16*a);
      const scallop = f * (y < 20 ? 2 : .65);
      const p = at(v(x, y, -5*y/138), radial(a), columnRadius(r,y,a)*(1+scallop));
      p.y += Math.min(1, y/30) * (2.6*sin(3*a + .02*y) + 1.4*cos(5*a));
      return s.vertex(p, shade(tint, .95 + .055*sin(12*a) + f + .05*rng()));
    });
    if (y === 0) s.cap(row, v(0,0,0), shade(tint), true);
  }
  const disk = [];
  for (const [t, underside, tint, level] of [
    [.46,15,0xf7a13c,0],[.71,14,0xfcab4f,1],[1,0,0xffb450,0],
    [.83,0,0xffbd5f,2],[.65,0,0xffb94d,1],[.42,0,0xffa438,0],[.21,0,0xf59133,2],[0,0,0xe67a1a,0]
  ]) {
    if (level > lod) continue;
    row = s.ring(n, row, a => s.vertex(at(crown(a,t), up, -underside), shade(tint, .89 + .08*fold(a) + .04*rng())));
    if (!underside) disk.push({t,row});
  }
  for (const [r,h,tint] of [[13,1,0xf37612],[9,4,0xde5108],[8,0,0x9d2e01]]) {
    if (!lod && h===1) continue;
    row = s.ring(n, row, a => s.vertex(center.clone().add(v(r*cos(a), h + .7*cos(4*a), -.40*r*sin(a))), shade(tint)));
  }
  s.cap(row, at(center,up,-3), shade(0x763738));

  // Stagger the tentacles over the folds, turning from up to out at the margin.
  const count = [94,177,974][lod];
  for (let i=0;i<count;i++) {
    const a=(i*2.399963+.069*rng())%tau;
    const t=.025+.975*((i+rng())/count)**.67;
    const axis=plumeAxis(a,t,rng);
    // Anchor exactly to a triangular face, even for the coarse folded rim.
    const k = disk.findIndex(o => o.t<t);
    const outer = disk[k-1], inner = disk[k];
    const j = Math.floor(n*a/tau), next = (j+1)%n;
    const u = n*a/tau-j, w = (outer.t-t)/(outer.t-inner.t);
    const A = s.points[outer.row[j]], B = s.points[outer.row[next]];
    const C = s.points[inner.row[j]], D = s.points[inner.row[next]];
    const base = u+w<1
      ? A.clone().multiplyScalar(1-u-w).addScaledVector(B,u).addScaledVector(C,w)
      : D.clone().multiplyScalar(u+w-1).addScaledVector(C,1-u).addScaledVector(B,1-w);
    base.addScaledVector(axis,-1.6);
    const bend=v(.5+6*rng(),4-8*rng(),-1+8*(rng()-.5));
    const len=(17+11*rng())*(1-.21*t);
    const hue=mix(0xea741a,0xffb55b,rng());
    const steps=lod===2 ? (i%3 ? 2 : 3) : (lod && i%2 ? 2 : 1);
    filament(s,base,axis.multiplyScalar(len),bend,[5.8,4.5,2.74][lod]*(.74+.49*rng()),
      hue,mix(0xffce96,0xfffaf1,rng()),steps);
  }
  return .20;
}

// Contracted orange coenenchyme with extended, eight-rayed white polyps.
function softCoral(s, lod) {
  if (lod===2) return detailedSoftCoral(s,lod);
  // Start, top and radius of each fleshy lobe. Place the small buds off axis.
  const lobes = [
    [0,0,0, -4,69,-3,38], [-18,26,0, -81,94,7,16],
    [-12,30,-5, -49,144,-17,18], [7,25,-6, 17,170,-10,21],
    [19,25,0, 73,112,11,17], [19,31,-8, 56,74,-31,14],
    [-8,33,9, -14,106,39,15], [10,27,2, 31,79,34,12],
    [-38,61,1, -56,104,24,12]
  ];
  const n = [6,9][lod];
  for (let i=0; i<lobes.length; i++) {
    const [x,y,z, tx,ty,tz, r] = lobes[i];
    const rng = random(312 + i*135);
    const start = v(x,y,z), end = v(tx,ty,tz);
    const axis = end.clone().sub(start).normalize();
    const circle = i ? plane(axis) : radial;
    const arc = radial(i * 4.9).multiplyScalar(r * (i ? .43 : .06));
    const vel = end.distanceTo(start);
    let row;
    const samples = [];
    const outline = [
      [0,i ? .69 : .91,0], [.21,i ? 1 : .92,1], [.49,1,0],
      [.76,.94,1], [.84,.85,0], [.97,.43,0]
    ];
    for (const [t,width,level] of outline) {
      if (level > lod) continue;
      const c = start.clone().lerp(end,t).addScaledVector(arc,sin(t*PI));
      const prev = row;
      row = s.ring(n, prev, a => {
        const direction = circle(a);
        if (!i) direction.z *= .72;
        const w = 1 + .047*sin(3*a+4*t+i) + .038*sin(6*a-4*t) + .05*(rng()-.5);
        const p = at(c, direction, r*width*w);
        const tint = mix(0xb64217, 0xf9871d, (p.y-5)/66);
        tint.lerp(shade(0xffe4a4), .02 + .17*t + .47*rng()**5 + (lod===0 ? .12 : 0));
        const exposed = Math.max(-1, Math.min(1, (p.x*direction.x+p.z*direction.z)*.03));
        return s.vertex(p, tint.multiplyScalar(.8+.11*exposed+.22*rng()));
      });
      if (prev && t>.32) {
        for (let j=0; j<n; j++) {
          const k = (j+1)%n;
          samples.push([prev[j],prev[k],row[j]],[row[j],prev[k],row[k]]);
        }
      }
      if (!i && t===0) s.cap(row,start,shade(0x873721),true);
    }
    const tip = s.points.length;
    s.cap(row, end, shade(0xffbf60));
    if (!lod) continue;
    for (let j=0; j<n; j++) samples.push([row[j],row[(j+1)%n],tip]);
    const count = i ? Math.round(vel*r/100) : 8;
    for (let j=0; j<count; j++) {
      const k = Math.floor((j+rng()) * samples.length / count);
      const [a,b,c] = samples[k].map(idx => s.points[idx]);
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const p = a.clone().lerp(b, .15+.7*rng()).lerp(c,.1+.5*rng());
      if (p.y<(i ? 51 : 26) || (p.y<85 && p.x*normal.x+p.z*normal.z<0)) continue;
      const radius = 4.3*(.68+.52*rng());
      const dir = plane(normal);
      const disk = at(p,normal,radius*1.56);
      const root = s.vertex(at(p,normal,-.5), shade(0xd8712c));
      const lip = s.ring(4,null,a0=>s.vertex(at(disk,dir(a0),.63*radius),shade(0xffefd6)));
      s.cap(lip,disk,shade(0xffdab1));
      for(let m=0;m<4;m++) s.triangles.push(root,lip[(m+1)%4],lip[m]);
    }
  }
  return .18;
}

// Place daughter buds on the actual curved axis of the living branch.
// A short flare around the junction merges into the neck of the new cup.
function corallite(p,d,length,radius,seed,terminal,base=false,parent=null) {
  const side=plane(d);
  const bow=side(seed).multiplyScalar(1.16+.29*cos(seed)).addScaledVector(up,1.04).projectOnPlane(d);
  const offset=side(seed).multiplyScalar(terminal ? .11*radius : .96*radius);
  if (base) {
    bow.set(0,0,0);
    offset.set(0,0,0);
  }
  // Carry some of the parent tangent into the daughter at the junction.
  // The cubic contribution and its derivative vanish at the calice.
  const heel=parent ? parent.clone().projectOnPlane(d).multiplyScalar(.77) : v(0,0,0);
  const center=u=>at(at(p,d,u*length),bow,4*u*(u-1))
    .addScaledVector(offset,u**3).addScaledVector(heel,length*u*(1-u)**2);
  const direction=u=>at(d,bow,4*(2*u-1)/length).addScaledVector(offset,3*u*u/length)
    .addScaledVector(heel,(1-u)*(1-3*u)).normalize();
  return {center,direction,side};
}

function reefCoral(s,lod) {
  const structure=random(485);
  const n=[3,4,7][lod];
  function cup(p,d,length,radius,seed,terminal,parent=null,base=false) {
    const sweep=corallite(p,d,length,radius,seed,terminal,base,parent);
    if (lod===3) {
      detailedCup(s,p,d,length,radius,seed,terminal,base,sweep);
      return sweep;
    }
    const rng=random(seed);
    const disc=sweep.side;
    const q=sweep.center(1);
    const warmth=rng();
    const tipAxis=sweep.direction(1);
    const tipPlane = plane(tipAxis);
    const age = Math.min(1, p.y / 112);
    const tint = mix(0x996737,0xffeed2,Math.min(1,.26+age));
    const live = mix(0xffdeac,0xfff4d8,warmth);
    const r = radius;
    let row;
    const rings = [
      [0,base ? 1.55 : .62, tint.clone().multiplyScalar(.83),0],
      [.21,.86,mix(tint,live,.16),2],[.47,.73,mix(tint,live,.42),2],[.76,.82,mix(tint,live,.68),1],
      [1,1.04,mix(0xffeed7,0xffffff,age),0],
      [.918,.66,live,2]
    ];
    for (const [u,f,color,level] of rings) {
      if (level > lod) continue;
      const axis=sweep.direction(u);
      const rot = new T.Quaternion().setFromUnitVectors(d,axis);
      const center=sweep.center(u);
      row = s.ring(n,row,(a,i) => {
        const offset = u>.76 ? .58*sin(2*a+seed) + (i%2)*.54 : 0;
        const pt = at(at(center,axis,offset),disc(a).applyQuaternion(rot),r*f*(1+.085*sin(3*a+seed)));
        return s.vertex(pt,color.clone().multiplyScalar(i%2 ? .89 : 1));
      });
      if (u===0 && base) s.cap(row,p,tint,true);
    }
    s.cap(row, at(q,tipAxis,-r*.42), mix(0x996132,0xca9462,warmth));
    if (lod===2 && terminal && warmth>.07) {
      for (let i=0; i<14; i++) {
        const side = tipPlane(tau*i/14 + rng()*.16);
        const origin = at(at(q,tipAxis,-.24*r),side,r*.51);
        const reach = tipAxis.clone().multiplyScalar(r*(.8+1.14*rng())).addScaledVector(side,r*(.42+.79*rng()));
        filament(s,origin,reach, v(.9,-.4,-.2),1.52,live,shade(0xeee6d6),2);
      }
    }
    return sweep;
  }
  cup(v(0,0,0),up,20,13,5,false,null,true);
  for (let b=0; b<6; b++) {
    const angle = b * 2.399963 + .3*structure();
    const steps = [7,7,6,6,6,6][b];
    let p=v(0,8+5*structure(),0), tangent=up;
    const slope = [.47,.99,.93,1.29,1.08,1.26][b];
    for (let j=0; j<steps; j++) {
      const t = j/(steps-1);
      const tilt = slope*(1-.59*t) + .29*sin(j*2.9+b+.9);
      const axis = radial(angle+.62*cos(j*2.64+b)).multiplyScalar(sin(tilt));
      axis.y = cos(tilt);
      const len = 24 + 10*structure();
      const end = j===steps-1;
      const seed = b*831+j*113+371;
      const stem=cup(p,axis,len,(8.2 - 2.4*t) * (.91 + .16*structure()),seed,end,tangent);
      const side = angle+((b+j)%2 ? 1 : -1)*(1.08+1.3*structure());
      const bud = radial(side).multiplyScalar(1.08).addScaledVector(axis,.59).addScaledVector(up,.21+.58*structure()).normalize();
      const node=stem.center(.57);
      const large = !end && (j%2===1 || j===steps-2);
      if (lod>=2 && b===0 && j===3) {
        // A younger tier of branching buds rising behind the main stem.
        let start=node, parent=stem.direction(.57);
        for (let k=0;k<4;k++) {
          const growth=v(-1.14+.33*k,.58+.33*k,-.48+.14*k).normalize();
          const twig=cup(start,growth,24,6.3-.38*k,1441+512*k,k===3,parent);
          const next=twig.center(.71);
          parent=twig.direction(.71);
          const lateral=v(-.9+.4*k,.62,k%2 ? .82 : -.53).normalize();
          cup(next,lateral,18+4*cos(k),4.51+.33*sin(k),485+312*k,true,parent);
          start=next;
        }
      }
      if (large || (lod && j>0) || end) {
        const lateral=cup(node,bud,23.6+3.4*sin(seed),5.9,seed+82,!large,stem.direction(.57));
        if (large) {
          const fork=lateral.center(.66);
          const out = bud.clone().addScaledVector(up,1.2).normalize();
          const crown=cup(fork,out,25.4+4.6*cos(seed),5.5,seed+112,true,lateral.direction(.66));
          if (lod>=2 && j>2) {
            const spur=out.clone().addScaledVector(radial(side-.88),1.52).normalize();
            cup(crown.center(.48),spur,18.2+2.5*sin(seed),4.9,seed+31,true,crown.direction(.48));
          }
          if (lod) {
            const axis2 = bud.clone().addScaledVector(radial(side+1.71),1.36).normalize();
            cup(fork,axis2,22,5.4,seed+24,true,lateral.direction(.66));
          }
        }
      }
      p=stem.center(.74);
      tangent=stem.direction(.74);
    }
  }
  return .21;
}

export function build(id,detail='high') {
  const master = detail==='master';
  const lod = detail==='low' ? 0 : detail==='medium' ? 1 : master ? 3 : 2;
  const skin = new Skin();
  const group = new T.Group();
  const models = master ? [detailedPlumose,detailedSoftCoral,reefCoral] : [plumose,softCoral,reefCoral];
  const model = models[ids.indexOf(id)];
  if (!model) throw new RangeError(`Unknown reef model: ${id}`);
  group.name = id;
  group.userData.size = model(skin,lod);
  group.add(skin.mesh(id==='reef-coral' ? .79 : .57, master));
  return group;
}

// The inspector uses full sweeps, including the bend at the end of each
// tentacle. Transporting the frame along the curve keeps the folds untwisted.
function tentacle(s, path, widths, colors, sides, flecks=null) {
  const last = path.length - 1;
  let row, right = plane(path[1].clone().sub(path[0]).normalize())(0);
  for (let i=0; i<last; i++) {
    const axis = path[i+1].clone().sub(path[Math.max(0,i-1)]).normalize();
    right.projectOnPlane(axis).normalize();
    const front = axis.clone().cross(right);
    row = s.ring(sides,row,a=>{
      const p = at(at(path[i],right,widths[i]*cos(a)),front,widths[i]*sin(a));
      if (!flecks || i<2) return s.vertex(p,colors[i]);
      const spot=flecks();
      const pigment=colors[i].clone().lerp(shade(0xfffaf0),spot>.8 ? .91 : .11*spot);
      if (spot>.8) p.addScaledVector(right,.043*cos(a)).addScaledVector(front,.043*sin(a));
      return s.vertex(p,pigment);
    });
    if (!i) s.cap(row,at(path[i],axis,-.31*widths[i]),colors[i],true);
  }
  s.cap(row,path[last],colors[last]);
}

// Cubic interpolation of one component along an irregularly spaced profile.
function profile(knots, k, t, channel) {
  const a = knots[Math.max(0,k-1)][channel], b = knots[k][channel];
  const c = knots[k+1][channel], d = knots[Math.min(knots.length-1,k+2)][channel];
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}

function detailedPlumose(s) {
  const rng = random(919);
  const n = 192;
  const origin=crownOrigin;
  const face=crown;

  // The raised parapet folds back on itself at the top of the scapus.
  // Columns are lateral displacement, height, width and tissue colour.
  const outline = [
    [0,0,48,0x814214],[.4,1.6,51,0xc97320],[1,4.6,51.6,0xf29e26],
    [1,7,49,0xffb83d],[1,11,45,0xe39332],[2,17,41,0xf3ae43],
    [1,28,36.8,0xfdbe53],[0,38,34,0xfcc265],[-1,62,32,0xffce72],
    [3,83,31,0xffc868],[7,99,30,0xf4ae48],[9,103,30,0xf6a638],
    [11,106,30.8,0xf6ae40],[12,108,31.4,0xffc468],[13,109.7,31,0xffdb8a],
    [13.3,110.5,30.2,0xf9b854],[13.6,109.6,28,0xcf721a],[14,110.4,27,0xb65813],
    [15,114,26.5,0xe58529],[17,119,27,0xf79633],[18,127,31,0xffa945]
  ];
  let row;
  for (let j=0; j<outline.length-1; j++) {
    const sub = Math.max(3, Math.ceil(.45*(outline[j+1][1]-outline[j][1])));
    for (let i=0; i<sub; i++) {
      const t=i/sub;
      const [x,y,r] = [0,1,2].map(k=>profile(outline,j,t,k));
      const tint = mix(outline[j][3],outline[j+1][3],t);
      const flare = Math.exp(-y/16);
      row = s.ring(n,row,a=>{
        const pleat = .038*cos(4*a+.035*y)+.023*sin(9*a)+.018*sin(16*a);
        const strand = 41*a + 1.1*sin(6*a+.024*y) + .3*sin(y*.059);
        const crease = Math.cos(strand);
        const basal = flare*(1.35*sin(8*a)+1.1*sin(21*a)+.45*sin(30*a));
        const tuck = .13*sin(1.15*y+.94*cos(5*a))*Math.exp(-(((y-108)/9)**2));
        const wrinkles=sin(.96*y+.74*cos(11*a)+1.75*sin(4*a));
        const radius=columnRadius(r,y,a)*(1+(.56+1.13*flare)*pleat)
          +basal+(.08+.28*flare)*crease+tuck+.83*flare*wrinkles;
        const p = at(v(x,y,-5*y/138),radial(a),radius);
        p.y += Math.min(1, y/30)*(2.6*sin(3*a+.02*y)+1.4*cos(5*a)+.34*sin(14*a));
        const fleck=.5+.5*sin(.23*p.x+.18*y+.23*p.z)*cos(.38*y+17*a);
        const streak=.046*sin(13*a+.012*y)+.04*crease+.012*cos(2*strand);
        const flesh=tint.clone().lerp(shade(0xffe8a6),.09*fleck+.25*flare*rng()**4);
        flesh.multiplyScalar(.91+streak+.59*pleat+.052*rng()+flare*(.115*wrinkles+.17*fleck));
        return s.vertex(p,flesh);
      });
      if (!i && !j) s.cap(row,v(0,0,0),shade(0x813414),true);
    }
  }

  // Underside of the lobed oral disc, then the fluted upper surface.
  const throat=row;
  for (let i=1;i<=17;i++) {
    const t = i/17;
    row = s.ring(n,row,(a,j)=>{
      const start=s.points[throat[j]];
      const edge=face(a,1);
      const shoulder=at(at(start,up,2),radial(a),8);
      const roll=at(at(edge,up,-8),radial(a),-5);
      const point = start.clone().multiplyScalar((1-t)**3)
        .addScaledVector(shoulder,3*t*(1-t)**2).addScaledVector(roll,3*t*t*(1-t))
        .addScaledVector(edge,t**3);
      const rib = cos(46*a+1.81*t);
      const color = mix(0xed9332,0xffbc62,t).multiplyScalar(.94+.04*rib+.04*fold(a));
      return s.vertex(at(point,up,.34*sin(PI*t)*rib),color);
    });
  }
  for (let i=1;i<=18;i++) {
    const t = 1-i/18;
    row = s.ring(n,row,a=>{
      const ridge = cos(62*a+2*t);
      const c = mix(0xe46e11,0xffc765,.14+.72*t+.13*fold(a));
      return s.vertex(face(a,t), c.multiplyScalar(.77+.046*ridge+.085*t+.055*rng()));
    });
  }

  // Corrugated, protruding lips surrounding the narrow pharynx.
  const lips = [
    [18,15,-4,0xf7982f],[15,12,-1,0xec7f25],[14,10,1.3,0xe96816],
    [12,8,2,0xe2640f],[11.6,6.3,3.6,0xe55a06],[10.4,4.9,4.1,0xff8920],
    [9.6,3.1,3.4,0xe14e09],[9.1,2.3,1.6,0xa53503],[8,1.7,-2,0x862900],[7,.6,-5,0x701c00]
  ];
  for (const [rx,rz,h,c] of lips) {
    row = s.ring(n,row,a=>{
      const rib = 1.35*cos(16*a+.19*sin(8*a))+.28*sin(31*a);
      const p = origin.clone().add(v(rx*cos(a),h+.58*rib+.57*cos(4*a),-rz*sin(a)+.65*cos(3*a)));
      return s.vertex(p,shade(c,.93+.084*rib+.04*rng()));
    });
  }
  s.cap(row,at(origin,up,-6),shade(0x632b32));

  // Closely staggered rows of feeding tentacles share a slight current.
  const count=2750;
  const samples=[0,.12,.28,.44,.59,.72,.82,.9,.957,.985,1];
  for (let i=0;i<count;i++) {
    const a=(i*2.399963+.035*rng())%tau;
    const t=.017+.983*((i+rng())/count)**.67;
    const start=face(a,t);
    const axis=plumeAxis(a,t,rng);
    const outward=face(a,t+.001).sub(face(a,t-.001));
    const across=face(a+.001,t).sub(face(a-.001,t));
    const normal=outward.cross(across).normalize();
    axis.lerp(normal,.16).normalize();
    const width=(1.27+.69*rng())*(1-.24*t);
    const len=(17+12*rng())*(1-.23*t);
    const drift=v(1.3+4*rng(),1-4*rng(),-.7+5*(rng()-.5));
    const ripple=radial(a+PI/2).multiplyScalar(6.1*(rng()-.5));
    const curl=radial(a).multiplyScalar(9*rng()-4.5).addScaledVector(up,3.8-7*t);
    const phase=tau*rng();
    const tint=mix(0xe87210,0xffbe67,rng());
    const pearl=mix(0xffd3ac,0xfbfaff,.25+.75*rng());
    const light=.86+.046*fold(a)+.13*rng();
    const path=[],widths=[],colors=[];
    for (const u of samples) {
      const p=at(start,axis,u*len).addScaledVector(normal,-1.1);
      p.addScaledVector(drift,u*u).addScaledVector(ripple,sin(6*u+phase)*u);
      p.addScaledVector(curl,u**4);
      path.push(p);
      widths.push(width*((1-u)**1.22+.092+.063*sin(tau*u+phase)*sin(PI*u)));
      const c=tint.clone().lerp(pearl,u**1.63);
      colors.push(c.multiplyScalar((.69+.31*Math.sqrt(u))*light));
    }
    tentacle(s,path,widths,colors,6);
  }
  return .20;
}

// A smooth union of tapering, bent axes gives the whole colony a continuous
// surface, including the deep folds between the fingers.
function colonyField() {
  const axes = [
    [[0,5,0,36],[-4,25,-2,37],[-2,39,-3,32]],
    [[-19,27,0,18],[-48,55,6,19],[-70,78,8,14]],
    [[-12,28,-5,19],[-28,80,-15,19],[-39,117,-17,16],[-46,127,-16,15]],
    [[7,25,-6,23],[2,90,-9,20],[8,126,-12,18],[16,151,-9,19]],
    [[17,24,0,19],[34,73,6,18],[54,88,9,16],[60,101,10,15]],
    [[19,31,-8,15],[46,62,-26,14]],
    [[-8,33,9,18],[-17,59,24,17],[-13,90,36,14]],
    [[10,27,2,14],[26,67,29,12]],
    [[-38,61,1,13],[-47,92,23,12]]
  ];
  const spans = [];
  for (const chain of axes) {
    for (let j=1; j<chain.length; j++) {
      const [x,y,z,r] = chain[j-1];
      const [ax,ay,az,ar] = chain[j];
      const dx=ax-x,dy=ay-y,dz=az-z;
      spans.push({x,y,z,r,dx,dy,dz,dr:ar-r,scale:1/(dx*dx+dy*dy+dz*dz),flat:chain===axes[0]});
    }
  }
  return (x,y,z) => {
    const floor = -y;
    x+=.72*sin(.11*y+.13*z)+.32*cos(.27*x+.16*z-.09*y);
    z+=.62*cos(.19*y-.08*x)+.37*sin(.21*z+.2*x-.17*y);
    y+=.56*cos(.17*z+.092*x)+.28*sin(.34*x+.17*z);
    let dist = 1e3;
    for (const b of spans) {
      const u=x-b.x,w=y-b.y,q=z-b.z;
      const t=Math.max(0,Math.min(1,(u*b.dx+w*b.dy+q*b.dz)*b.scale));
      const dx=u-b.dx*t,dy=w-b.dy*t,dz=(q-b.dz*t)*(b.flat ? 1.42 : 1);
      const incoming=Math.sqrt(dx*dx+dy*dy+dz*dz)-b.r-t*b.dr;
      const overlap=Math.max(0,8-Math.abs(incoming-dist));
      dist=Math.min(dist,incoming)-overlap*overlap/32;
    }
    return Math.max(dist,floor);
  };
}

// Surface nets. Each crossing cell contributes a single vertex to the skin.
// The signed field also supplies an outward direction for the polyps.
function colonySkin(s, field, rng, preview) {
  const step=preview ? 5.5 : 1.5;
  const nx=Math.ceil(190/step)+1,ny=nx,nz=Math.ceil(122/step)+1;
  const strides=[1,nx,nx*ny];
  const count=nx*ny*nz, values=new Float32Array(count);
  const vertex=new Int32Array(count);
  const sites=[];
  const corners=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1];
  const connections=[];
  for (let i=0; i<8; i++) for (let j=0; j<3; j++) {
    if (!(i & (1<<j))) connections.push([i,i+(1<<j),j]);
  }
  const d = new Float32Array(8);
  const origin = v(-95.25,-.5*step,-60.75);
  let index=0;
  for (let z=0;z<nz;z++) for (let y=0;y<ny;y++) for (let x=0;x<nx;x++) {
    values[index++]=field(origin.x+step*x,origin.y+step*y,origin.z+step*z);
  }
  for (let z=0;z<nz-1;z++) for (let y=0;y<ny-1;y++) for (let x=0;x<nx-1;x++) {
    const i = x+nx*y+nx*ny*z;
    let mask=0;
    for (let k=0;k<8;k++) {
      d[k]=values[i+corners[k]];
      if (d[k]<0) mask|=1<<k;
    }
    if (!mask || mask===255) continue;
    const local=v(0,0,0);
    let hits=0;
    for (const [a,b,axis] of connections) {
      if ((d[a]<0)===(d[b]<0)) continue;
      const frac=d[a]/(d[a]-d[b]);
      local.x+=axis===0 ? frac : a&1;
      local.y+=axis===1 ? frac : (a>>1)&1;
      local.z+=axis===2 ? frac : (a>>2)&1;
      hits++;
    }
    const p=origin.clone().addScaledVector(v(x,y,z),step).addScaledVector(local,step/hits);
    const normal=v(
      d[1]+d[3]+d[5]+d[7]-d[0]-d[2]-d[4]-d[6],
      d[2]+d[3]+d[6]+d[7]-d[0]-d[1]-d[4]-d[5],
      d[4]+d[5]+d[6]+d[7]-d[0]-d[1]-d[2]-d[3]
    ).normalize();
    const high = Math.min(1,p.y/53);
    const freckles = rng();
    const blotch = .43*sin(.135*p.y+.11*p.x)+.22*cos(.21*p.z-.23*p.x)+.35*sin(.24*p.z+.098*p.y);
    const probe = at(p,normal,15);
    const exposed = T.MathUtils.clamp(field(probe.x,probe.y,probe.z)/15,0,1);
    const light = (.84+.1*normal.y+.071*blotch+.12*rng())*(.61+.39*exposed);
    const tint = mix(0xac551a,0xffab25,high);
    tint.lerp(shade(0xffda8c),.12+.26*freckles**5+.076*blotch+.092*normal.y);
    if (p.y>1) p.addScaledVector(normal,.23*(freckles-.5));
    const a = vertex[i] = s.vertex(p,tint.multiplyScalar(light));
    if (p.y>11+10*rng() && normal.y>-.53) sites.push({p,normal});
    for (let axis=0;axis<3;axis++) {
      if ((d[0]<0)===(d[1<<axis]<0)) continue;
      const u=strides[(axis+1)%3], w=strides[(axis+2)%3];
      const b=vertex[i-u], c=vertex[i-u-w], e=vertex[i-w];
      if (d[0]<0) s.triangles.push(a,b,c, a,c,e);
      else s.triangles.push(a,e,c, a,c,b);
    }
  }
  return sites;
}

// Long anthocodia form a loose veil over the ochre colony. Narrow ribs
// catch the light. Cooler alternating faces suggest the clear, thin walls.
function octocoralPolyp(s,p,normal,scale,rng,open,preview) {
  const frame=plane(normal);
  const phase=tau*rng();
  const lean=v(1.18,.38,-.33).projectOnPlane(normal)
    .addScaledVector(frame(phase),rng()).multiplyScalar(open ? .74+1.6*rng() : .12*rng());
  const ivory=mix(0xe4dacf,0xfff8dc,rng());
  const bloom=mix(0xe9b665,0xffe5ae,rng());
  const height=open ? 5.3+5.4*rng() : .72;
  const center=h=>at(at(p,normal,h*scale),lean,scale*(h/height)**2);
  let row;
  if (preview) {
    if (!open) return;
    // A tapered column and a few radiating strokes survive at scene scale.
    const root=s.ring(3,null,a=>s.vertex(at(p,frame(a),scale*1.4),bloom));
    const disk=center(height);
    row=s.ring(3,root,a=>s.vertex(at(disk,frame(a),scale*.74),ivory));
    s.cap(row,at(disk,normal,.22),bloom);
    for (let i=0;i<6;i++) {
      const j=i>>1, a=j*tau/3+(i%2 ? .53 : -.53), spread=3.8+1.3*rng();
      const tip=at(at(disk,frame(a+PI/3),spread*scale),normal,scale*(.9+1.9*rng()));
      s.triangles.push(row[j],s.vertex(tip,ivory),row[(j+1)%3]);
    }
    return;
  }
  const sections=open ? [
    [-.46,1.13,0xed9428],[.45,.79,0xffc465],[height*.34,.57,bloom],
    [height*.71,.52,0xd6c6b1],[height*.91,.51,0xf8e9c9],
    [height,.76,ivory],[height+.12,.46,0xfff9e8],[height,.21,0xaf8150]
  ] : [
    [-.55,1.46,0xe98d26],[.22,1.2,0xffbc52],[.62,.76,0xffce72],[.35,.35,0xd0741f]
  ];
  for (const [h,r,c] of sections) {
    const o=center(h);
    row=s.ring(open ? 8 : 16,row,(a,j)=>{
      const fold=(open ? .046 : .12)*cos((open ? 4 : 8)*a);
      const pt=at(o,frame(a+phase),r*scale*(.98+.04*rng()+fold));
      return s.vertex(pt,shade(c,j%2 ? .64 : 1));
    });
  }
  s.cap(row,center(height-.24),shade(0x9c522c));
  if (!open) return;

  // Eight fine, comb-like arms. Each paired pinnule is attached at its
  // base to a tapered, twisted blade and swept toward the distal end.
  for (let j=0;j<8;j++) {
    const a=phase+tau*j/8+.19*(rng()-.5);
    const out=frame(a),side=frame(a+PI/2);
    const stretch=(.76+rng()*.49)*scale;
    const droop=1.18+3.7*rng(),sweep=2.3*(rng()-.5);
    const start=center(height);
    const twist=.6*(rng()-.5);
    let left,right;
    for (let k=0;k<=7;k++) {
      const t=k/7;
      const point=at(start,out,scale*.49+stretch*(4.1*t+.47*t*t));
      point.addScaledVector(normal,stretch*(4.4*t-droop*t*t));
      point.addScaledVector(side,stretch*sweep*t*t);
      const width=scale*(.19-.149*t);
      const edge=at(side,normal,twist+sin(t*PI)*sweep*.56);
      const c=ivory.clone().lerp(shade(0xc5c4c5),.36+.5*t);
      const l=s.vertex(at(point,edge,-width),c);
      const r=s.vertex(at(point,edge,width),c);
      if (k) {
        s.triangles.push(left,l,right,right,l,r);
        for (const sign of [-1,1]) {
          const ref=sign<0 ? left : right;
          const limit=sign<0 ? l : r;
          const foot=s.vertex(s.points[ref].clone().lerp(s.points[limit],.47),c);
          const twig=at(point,edge,sign*scale*(.41+.54*sin(PI*t)));
          twig.addScaledVector(out,.19*stretch).addScaledVector(normal,(.16+twist)*stretch);
          const tip=s.vertex(twig,ivory);
          if (sign<0) s.triangles.push(ref,tip,foot);
          else s.triangles.push(ref,foot,tip);
        }
      }
      left=l;
      right=r;
    }
  }
}

function detailedSoftCoral(s,lod) {
  const preview=lod===2;
  const rng=random(13291);
  const field=colonyField();
  const sites=colonySkin(s,field,rng,preview);
  const cells=new Map();
  const cell=(x,y,z)=>x+128*y+16384*z;
  // A minimum distance on the curved surface prevents neighbouring polyps
  // from growing through each other. Leave some colonies partly withdrawn.
  for (let i=sites.length-1;i>=0;i--) {
    const j=Math.floor(rng()*(i+1));
    const {p,normal}=sites[j];
    sites[j]=sites[i];
    const dist=preview ? 5.2 : 4.1;
    const x=Math.floor(p.x/dist),y=Math.floor(p.y/dist),z=Math.floor(p.z/dist);
    let free=true;
    for (let u=x-1;u<=x+1 && free;u++) for (let w=y-1;w<=y+1 && free;w++) {
      for (let q=z-1;q<=z+1;q++) {
        const existing=cells.get(cell(u,w,q));
        if (existing && existing.some(other=>other.distanceToSquared(p)<dist*dist)) {
          free=false;
          break;
        }
      }
    }
    if (!free) continue;
    const check=at(p,normal,9);
    if (field(check.x,check.y,check.z)<4.1) continue;
    const key=cell(x,y,z);
    if (!cells.has(key)) cells.set(key,[]);
    cells.get(key).push(p);
    const spread=.955+.076*cos(p.x*.1+p.z*.07)+.093*sin(p.y*.12);
    const open=rng()<spread*Math.min(1,p.y/47);
    octocoralPolyp(s,p,normal,.78+.33*rng(),rng,open,preview);
  }
  return .18;
}

// The basal skeleton spreads out over the rock in uneven buttresses.
function attachedSkeleton(s) {
  const rng=random(5291);
  let row;
  for (const [h,r,tint] of [
    [0,20,0x6b4825],[.7,21,0x865024],[1.45,21.3,0xb1793a],
    [2.3,20,0xb08143],[3.6,18.8,0xab7035],[5,17.2,0xb89761],
    [7,16.5,0xc79e67],[9,15.4,0xd5b47e],[11,14.3,0xe4c497],
    [13,13.1,0xe7cda8],[16,12.2,0xecd8b3],[18,10.6,0xefddb5]
  ]) {
    row=s.ring(96,row,a=>{
      const spur=.22*cos(6*a+.12*h)+.083*sin(13*a)+.037*sin(24*a+.18*h);
      const pt=radial(a).multiplyScalar(r*(1+spur+.027*(rng()-.5)));
      pt.y=h+Math.min(h*.16,1.03)*(.81*cos(7*a)+.24*sin(16*a)+.38*rng());
      const c=shade(tint,.73+.38*rng()+.42*spur);
      return s.vertex(pt,c);
    });
    if (!h) s.cap(row,v(0,0,0),shade(0x704522),true);
  }
  s.cap(row,v(0,19,0),shade(0x986636));
  for (let j=0;j<4;j++) {
    const a=.17+j*1.64;
    const p=at(v(0,6.3,0),radial(a),11.6);
    const d=at(radial(a),up,.64+.7*rng()).normalize();
    detailedCup(s,p,d,10+4*rng(),4.2+.8*rng(),621+j*31,false);
  }
}

// A fluted calcareous wall, small growth ridges and septa surround each
// soft polyp. Older cups remain part of the branch as new cups bud off it.
function detailedCup(s,p,d,length,r,seed,terminal,base,sweep=corallite(p,d,length,r,seed,terminal)) {
  if (base) return attachedSkeleton(s);
  const rng=random(seed);
  const {side,direction}=sweep;
  const warmth=rng();
  const tipAxis=direction(1);
  const q=sweep.center(1);
  const age=Math.min(1,p.y/100);
  const young=terminal || age>.85;
  const tone=mix(0xb27a40,0xffebcb,Math.min(1,.16+age));
  const skeleton=mix(0xffe7bf,0xfffbef,.36+.62*age);
  const rose=mix(0xffcd87,0xffefcb,warmth);
  const lip=skeleton.clone().lerp(rose,young ? .24 : .09);
  const open=(terminal && warmth>.065) || (age>.28 && warmth>.61);
  const root=tone.clone().multiplyScalar(.83);
  const pallor=tone.clone().lerp(skeleton,.42);
  const flush=pallor.clone().lerp(rose,young ? .21 : .11);
  const chalk=pallor.clone().lerp(skeleton,.37);
  const thickness=.9+.18*rng();
  const line=side(seed+1.7);
  const n=48;
  let row;
  const profile = [
    [0,.49,root],[.09,.775,tone],[.17,.87,pallor],[.24,.83,pallor],
    [.34,.76,pallor],[.45,.69,flush],[.52,.7,flush],
    [.54,.728,chalk],[.59,.718,pallor],[.71,.76,flush],
    [.79,.87,flush],[.87,.98,flush],[.93,1.031,lip],
    [.973,1.022,skeleton],[.999,1,lip],[1,.938,skeleton]
  ];
  for (const [u,width,color] of profile) {
    const axis=direction(u);
    const rot=new T.Quaternion().setFromUnitVectors(d,axis);
    const center=sweep.center(u);
    row=s.ring(n,row,(a,i)=>{
      const ray=side(a).applyQuaternion(rot);
      const costa=(i%2 ? -.52 : 1)*(i%8===0 ? 1.4 : 1);
      const flute=.062*sin(3*a+seed+.62*u)+.032*cos(5*a-seed)+.018*sin(9*a+u);
      const height=.48*sin(2*a+seed)+.21*cos(5*a)+.25*costa;
      const growth=.033*sin(25*u+2.5*sin(a+seed))+.019*cos(13*a+seed+.63*u);
      const bulge=(.13*sin(seed+3*u+a)+growth)*sin(PI*u);
      const radius=r*width*thickness*(1+flute+bulge+costa*(.009+.018*u*u));
      const pt=at(at(center,axis,height*Math.min(1,1.3*u)),ray,radius);
      const fleck=.41+.33*sin(14*a+4*u+seed)+.26*cos(8*a-13*u);
      const shadeFactor=.88+.066*costa*u+.069*ray.dot(line)+.087*rng()-.17*fleck*(1-age);
      const pigment=.07+.075*cos(2*a+u*6+seed)+.03*sin(7*a+u);
      const marble=color.clone().lerp(rose,Math.max(0,pigment)*u);
      return s.vertex(pt,marble.multiplyScalar(shadeFactor));
    });
    if (!u) s.cap(row,p,root,true);
  }

  // The major partitions extend farther into the cup, with smaller ones
  // alternating in between. Their top edges remain visible when retracted.
  const tipRotation=new T.Quaternion().setFromUnitVectors(d,tipAxis);
  const radialAtTip=a=>side(a).applyQuaternion(tipRotation);
  const interior=rose.clone().lerp(skeleton,open ? .19 : .36);
  for (const [depth,width,contrast,color] of [
    [-.061,.87,.07,skeleton],[-.16,.8,.16,lip],[-.28,.71,.22,interior],
    [-.43,.62,.21,rose],[-.53,.33,.13,rose]
  ]) {
    row=s.ring(n,row,(a,i)=>{
      const major=i%8===0;
      const ridge=i%2===0;
      const rib=ridge ? (major ? 1.08 : .65) : 0;
      const height=.4*sin(2*a+seed)+.18*cos(5*a)+.18*rib;
      const radius=r*thickness*(width-rib*contrast+.031*sin(3*a+seed+.62));
      const pt=at(at(q,tipAxis,depth*r+height),radialAtTip(a),radius);
      const tint=color.clone().multiplyScalar(ridge ? .89+.07*rib : .71+.15*rng());
      return s.vertex(pt,tint);
    });
  }
  s.cap(row,at(q,tipAxis,-.64*r),shade(0xa54935));
  if (!open) return;

  // A low fleshy oral disc, a central slit and two staggered whorls.
  const expansion=(terminal ? .74 : .46)+.41*rng();
  const oral=at(q,tipAxis,r*(.56*expansion-.22));
  const coral=mix(0xffdb9c,0xfff8df,rng());
  let lipRow;
  for (const [h,x,y,color] of [
    [-.83,.37,.37,rose],[-.4,.72,.72,coral],[-.11,.81,.81,interior],
    [.04,.54,.54,coral],[.05,.3,.2,interior],[.13,.22,.13,rose],
    [.06,.16,.05,0xc18043]
  ]) {
    lipRow=s.ring(24,lipRow,(a,i)=>{
      const pt=at(oral,tipAxis,r*h+.043*cos(6*a));
      pt.addScaledVector(radialAtTip(0),r*x*cos(a));
      pt.addScaledVector(radialAtTip(PI/2),r*y*sin(a));
      return s.vertex(pt,shade(color,i%2 ? .84 : 1));
    });
  }
  s.cap(lipRow,at(oral,tipAxis,-r*.06),shade(0x714523));

  const rays=terminal ? 30 : 18;
  for (let i=0;i<rays;i++) {
    const a=tau*i/rays+.045*(rng()-.5);
    const outer=i%2===0;
    const shoot=radialAtTip(a);
    const cross=radialAtTip(a+PI/2);
    const origin=at(at(oral,shoot,r*(outer ? .68 : .41)),tipAxis,-.13*r);
    const height=r*expansion*(.86+.96*rng())*(outer ? .78 : 1.11);
    const spread=r*(.48+.65*rng())*(outer ? 1.2 : .71);
    const curl=2.46*(rng()-.5);
    const width=(.78+.36*rng())*(r/5.6);
    const tip=mix(0xc2ac91,0xe7dfd2,rng());
    const path=[],widths=[],colors=[];
    for (const u of [0,.17,.35,.51,.66,.8,.91,.97,1]) {
      const p=at(origin,tipAxis,height*(u+.14*sin(PI*u)));
      p.addScaledVector(shoot,spread*(u*u+.18*sin(PI*u)));
      p.addScaledVector(cross,curl*sin(4.3*u)*u);
      p.x+=.76*u*u;
      const c=coral.clone().lerp(tip,Math.sqrt(u));
      path.push(p);
      widths.push(width*(1-.48*u)*(u===.97 ? .78 : 1));
      colors.push(c.multiplyScalar(.83+.17*u));
    }
    tentacle(s,path,widths,colors,6,rng);
  }
}
