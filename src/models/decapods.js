import {buildCrab} from './specimens/pagurus.js'
import {buildLobster} from './specimens/homarus.js'
import * as T from '../../vendor/three/three.module.js';

export const ids = ['shore-crab', 'edible-crab', 'lobster', 'langoustine', 'northern-shrimp'];
const adult = [0.075, 0.18, 0.32, 0.19, 0.12]; // carapace width or rostrum-to-telson length
const V = (x, y, z) => new T.Vector3(x, y, z);
const tau = Math.PI * 2;
const sides = [-1, 1];
const sat = x => Math.min(1, Math.max(0, x));
const eye = 0x120f12;
// Carcinus has a short, nearly transverse posterior border and three
// blunt frontal lobes separated from the first lateral tooth by the orbit.
function crabOutline(f, arc) {
  const front = arc < .32 ? .016*Math.cos(arc*32)*Math.cos(arc*4.88) : 0;
  const notch = .036*Math.exp(-(((arc-.365)/.065)**2));
  const x = .39*f-.031*Math.max(0,f)**6;
  const rear = -.342+.008*(f+1);
  return .5*(x+rear+Math.hypot(x-rear,.031))+front-notch;
}
const shoreReach = [.995,1.077,.964,.667];
const shoreFan = [.311,.066,-.209,-.559];
const shrimpFan = [-.114,.047,.216,.306,.219];
const shrimpSpan = [.268,.305,.292,.151,.121];
const shrimpDrop = [.25,.246,.217,.172,.126];
const colors = {
  'shore-crab': [0x786630, 0x332b1e, 0xb49b42, 0x8b4b28, 0xf6d091, 0xc99a67],
  'edible-crab': [0xa05a34, 0x683426, 0xc17a47, 0xca9561, 0xecca92, 0x241c20],
  lobster: [0x254765, 0x142034, 0x386587, 0xc55d26, 0xe9c785, 0x974028],
  langoustine: [0xed7922, 0x853527, 0xffb964, 0xc84516, 0xf8e9cd, 0xfff5eb],
  'northern-shrimp': [0xd6775d, 0x933638, 0xf4ad90, 0xcf3b29, 0xffd4be, 0xf19082]
};

export function build(id, detail = 'high') {
  if (id==='lobster') return buildLobster(detail)
  if (id==='edible-crab') return buildCrab(detail)
  if (detail === 'master') return specimen(id);
  const size = adult[ids.indexOf(id)];
  const [shell, shade, light, red, ivory, tip] = colors[id];
  const high = detail === 'high', low = detail === 'low';
  const res = (a, b, c) => high ? a : low ? c : b;
  const lobster = id === 'lobster', norway = id === 'langoustine';
  const shrimp = id === 'northern-shrimp', brown = id === 'edible-crab';
  const crab = brown || id === 'shore-crab';
  const xyz = [], rgb = [], faces = [];
  const swatches = new Map();
  function paint(c) {
    if (!swatches.has(c)) swatches.set(c, new T.Color(c));
    return swatches.get(c);
  }
  function vertex(p, c, brightness = 1, blend = c, mix = 0) {
    const a = paint(c), b = paint(blend);
    const t = brightness * (1 - mix), u = brightness * mix;
    xyz.push(p.x * size, p.y * size, p.z * size);
    rgb.push(sat(a.r*t+b.r*u), sat(a.g*t+b.g*u), sat(a.b*t+b.b*u));
    return xyz.length / 3 - 1;
  }
  // Successive sections are wound around the direction of travel.
  function loft(n, rows, rowVertex, start, end) {
    const base = xyz.length / 3;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < n; i++) {
        rowVertex(j, i * tau / n, i);
        const a = base + j*n + i, b = base + j*n + (i+1)%n;
        if (j > 0) faces.push(a-n, b-n, a, b-n, b, a);
        else if (start != null) faces.push(start, b, a);
        if (j === rows-1 && end != null) faces.push(end, a, b);
      }
    }
  }
  // Each path node is [x,y,z,radius,colour]. Transport a local frame round
  // bends to keep the flattened cross-sections from twisting at the knees.
  function limb(path, n = res(6, 4, 3), flat = 1, initial = V(0, 1, 0)) {
    const pts = path.map(p => V(...p));
    let u = initial.clone(), v;
    const last = path.length - 1;
    const firstCap = n === 3 ? null : vertex(pts[0], path[0][4], .76);
    const cap = n === 3 && path[last][3] > 0 ? null : vertex(pts[last], path[last][4], .91);
    if (firstCap === null) {
      const first = xyz.length/3;
      faces.push(first, first+2, first+1);
    }
    loft(n, last + (path[last][3] > 0 ? 1 : 0), (j, a, i) => {
      if (!i) {
        const dir = (k, l) => pts[k].clone().sub(pts[l]).normalize();
        const t = j === 0 ? dir(1, 0) : j === last ? dir(j, j-1) : dir(j, j-1).add(dir(j+1, j)).normalize();
        if (Math.abs(u.dot(t)) > .997) u = Math.abs(t.x) < .9 ? V(1, 0, 0) : V(0, 0, 1);
        v = t.clone().cross(u).normalize();
        u = v.clone().cross(t);
      }
      const [, , , r, col] = path[j];
      const off = u.clone().multiplyScalar(flat * Math.cos(a)).addScaledVector(v, Math.sin(a));
      vertex(pts[j].clone().addScaledVector(off, r), col, .92+.16*off.y,
             ivory, norway && off.y<-.27 ? .73 : high && i === 0 && n > 4 ? .07 : 0);
    }, firstCap, cap);
    if (cap === null) {
      const end = xyz.length/3;
      faces.push(end-3, end-2, end-1);
    }
  }
  function bead(x, y, z, rx, ry, rz, c) {
    const rows = res(4, 2, 1), n = res(8, 5, 4);
    loft(n, rows, (j, a, i) => {
      const b = Math.PI * ((j+1)/(rows+1) - .5);
      const h = Math.cos(b)*Math.cos(a);
      vertex(V(x+rx*Math.sin(b), y+ry*h, z+rz*Math.cos(b)*Math.sin(a)),
        c, .88+.18*h, ivory, high && !i && j === 2 && c === eye ? .36 : 0);
    }, vertex(V(x-rx, y, z), c), vertex(V(x+rx, y, z), c));
  }
  function thorn(a, b, r, c = light, end = ivory) {
    limb([[...a, r, c], [...b, 0, end]], 4);
  }
  // Inset the pigment into selected faces. A single pale vertex on a large
  // polygon would smear across the entire plate. Keep the new surface flush.
  function speckle(first, density) {
    if (!high) return;
    const last = faces.length;
    let seed = 2537 + first;
    const random = () => (seed = Math.imul(seed, 1664525)+1013904223 >>> 0)/4294967296;
    for (let j=first;j<last;j+=3) {
      if (random() > density) continue;
      const ids = faces.slice(j, j+3);
      const pts = ids.map(i => V(...xyz.slice(i*3, i*3+3)).divideScalar(size));
      const normal = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));
      if (normal.y < 0 || normal.lengthSq() < (crab ? 2e-7 : 1.5e-8)) continue;
      const center = pts[0].clone().add(pts[1]).add(pts[2]).divideScalar(3);
      const ring = xyz.length/3;
      const accent = random() < (crab ? .09 : .49) ? ivory : shade;
      const base = [0, 0, 0];
      for (let k=0;k<3;k++) {
        for (let i=0;i<3;i++) base[k]+=rgb[ids[i]*3+k]/3;
      }
      // A six-point ring with each odd vertex aimed at an edge midpoint.
      // Clamp to the inscribed radius so even long triangles get round spots.
      const longest = Math.max(...pts.map((p, i)=>p.distanceTo(pts[(i+1)%3])));
      const radius = (.57+.421*random())*normal.length()/(3*longest);
      for (let i=0;i<3;i++) {
        const k = (i+1)%3;
        for (const frac of [0, .5]) {
          const target = pts[i].clone().lerp(pts[k], frac);
          const scale = radius/target.distanceTo(center);
          const p = center.clone().lerp(target, scale).multiplyScalar(size);
          xyz.push(p.x, p.y, p.z);
          for (let c=0;c<3;c++) {
            const edge = rgb[ids[i]*3+c]*(1-frac)+frac*rgb[ids[k]*3+c];
            rgb.push(sat(base[c]*(1-scale)+scale*edge));
          }
        }
      }
      const spot = vertex(center, accent, .56+random()*.41);
      for (let i=0;i<3;i++) {
        const k = (i+1)%3, a = ring+2*i, b = ring+2*k;
        faces.push(ids[i], ids[k], a+1, ids[i], a+1, a, ids[k], b, a+1, a+1, b, spot);
        if (i) faces.push(a, a+1, spot);
        else { faces[j]=ring; faces[j+1]=ring+1; faces[j+2]=spot; }
      }
    }
  }

  // The raised rim has five sharp forward teeth on each side of a green
  // crab and a series of round scallops on a brown crab.
  function shield() {
    const rings = high ? [
      [.59, .134], [.82, .17], [.93, .222], [.978, .248], [1, .259], [.97, .273],
      [.93, .293], [.85, .317], [.74, .344], [.60, .366], [.48, .378], [.34, .388], [.19, .395], [.076, .397]
    ] : low ? [[.72, .147], [1, .259], [.61, .365]]
 : [[.72, .145], [.94, .226], [1, .26], [.918, .30], [.71, .347], [.42, .383]];
    const n = res(brown ? 96: 80, 32, 12);
    loft(n, rings.length, (j, a, i) => {
      const [r, h] = rings[j], f = Math.cos(a), s = Math.sin(a);
      const arc = Math.acos(f);
      const edge = Math.max(0, (r - .86)/.14);
      const freq = brown ? 9 : 5;
      const phase = brown ? (arc-.3927)*48/(3*Math.PI) : (arc-.462)*40/(4*Math.PI);
      const tooth = phase > 0 && phase < freq ? (brown ? Math.sin(phase*Math.PI)**2 : 
        Math.pow(1-phase%1, 2)) : 0;
      const lobes = edge * tooth * (brown ? .049 : .109);
      const x = (r+lobes)*crabOutline(f,arc);
      const z = -(r+lobes)*s*(.49 + f*(brown ? .013 : .132) - (brown ? .005 : .049)*f*f);
      // Shallow, paired indentations either side of the gastric region.
      const groove = Math.exp(-((Math.abs(z) - .116 - .38*x)**2)*1030 - x*x*38);
      const pit = Math.exp(-((x+.087)**2 + z*z)*610);
      const noise = r*Math.sin(39*i+15*j+12*Math.cos(13*i+17*j));
      const y = h - (.021*groove+.014*pit)*(1-edge) + .123*lobes + (high ? .0015: 0)*noise;
      const back = h > .258;
      const rim = h > .235 && h <= .26;
      const mottle = Math.sin(34*x+1.4*Math.sin(23*z)) * Math.cos(32*z+Math.sin(18*x));
      const c = rim ? red : back ? (x<-.13 ? light : shell) : ivory;
      vertex(V(x, y, z), c, back ? 1-.34*groove+.07*noise+.06*mottle : .86,
        back && mottle > 0 && x>=-.13 ? light : shade,
        back ? Math.abs(mottle)*(brown ? .25: .56) : rim ? .17 : .31);
    }, vertex(V(0, .122, 0), ivory, .56), vertex(V(0, .396, 0), shell));
    speckle(0, .071);
  }

  function crabLeg(s, k) {
    const x = [.19, .075, -.072, -.188][k];
    const fan = shoreFan[k];
    const reach = shoreReach[k];
    const r = (brown ? .052: .045)*(1-.058*k);
    const peak = [.244, .303, .275, .217][k];
    const point = (t, y, w, c, d=0) => {
      const bend = [-.058, -.071, -.055, .004][k]*Math.max(0, 1-Math.abs(t-.68)*3);
      return [x+fan*t+d+bend, y, s*(.295+(reach-.295)*t), w*r, c];
    };
    const root = point(0, .185, .75, shade);
    const joint = point(.30, .185, .81, red);
    const knee = point(.622, peak, .82, light);
    const ankle = point(.87, .122, .54, shell);
    const foot = point(1, 0, 0, tip, k===3 ? -.048 : .029);
    if (low) return limb([root, knee, ankle, foot], 3, 1.15);
    const path = [root, joint, point(.431, .172+(.47*(peak-.17)), 1.05, shell), knee,
      point(.766, peak*.78, .75, shell), ankle, point(.927, .077, .42, red), foot];
    if (high) {
      path.splice(6, 0, point(.881, .11, .45, ivory));
      path.splice(4, 0, point(.65, peak-.01, .66, red), point(.70, peak*.94, .84, light));
      path.splice(3, 0, point(.577, peak-.012, .87, light));
      path.splice(1, 0, point(.236, .175, .89, shell));
    }
    limb(path, res(7, 4, 3), 1.20);
    if (high && !brown) {
      const p = point(.58, peak+.019, 0, light);
      thorn(p.slice(0, 3), [p[0]+.022, p[1]+.041, p[2]+s*.019], .018);
    }
  }

  function pincer(s) {
    const heavy = s > 0;
    let wrist, length, width, ux, uz;
    if (crab) {
      wrist = [.466, .196, s*.454];
      const r = brown ? .078 : .064;
      const arm = [[.183, .187, s*.241, .069, shade], [.309, .175, s*.55, r, shell], [...wrist, r*.78, light]];
      if (!low) arm.splice(1, 0, [.244, .154, s*.418, r*1.13, shell]);
      if (high) {
        arm.splice(2, 0, [.277, .167, s*.502, r*.93, red]);
        arm.splice(4, 0, [.369, .203, s*.546, r*1.12, light], [.424, .2, s*.498, r*.92, shell]);
        thorn([.316, .222, s*.576], [.331, .281, s*.613], r*.34);
      }
      limb(arm, res(8, 5, 3));
      length = heavy ? .466 : .435;
      width = (brown ? .111: .085)*(heavy ? 1 : .86);
      ux = heavy ? .546 : .636;
      uz = -Math.sqrt(1-ux*ux);
    } else {
      wrist = norway ? [.497, .118, s*.223] : [.484, .113, s*.232];
      const r = norway ? .026 : .037;
      const arm = [[.226, .092, s*.065, r, shade], [.313, .087, s*.209, r, shell], [...wrist, r, light]];
      if (!low) arm.splice(2, 0, [.413, .132, s*.215, r*1.27, shell]);
      if (high) {
        arm.splice(1, 0, [.254, .083, s*.153, r*1.2, light]);
        arm.splice(3, 0, [.34, .102, s*.21, r*.85, red]);
        arm.splice(5, 0, [.463, .12, s*.221, r*.87, red]);
        for (let j=0;j<4;j++) {
          const x = .332+j*.036, y = .106 + Math.sin(j)*.024;
          thorn([x, y, s*.219], [x+.022, y+.023, s*.268], r*.42, shell, red);
        }
      }
      limb(arm, res(7, 4, 3));
      length = norway ? .545 : heavy ? .415 : .449;
      width = norway ? .044 : heavy ? .102 : .07;
      uz = heavy ? -.107 : -.211;
      ux = Math.sqrt(1-uz*uz);
    }
    // The closing plane is upright in crabs and almost level in lobsters.
    const u = crab ? V(0, 1, 0) : V(uz, 0, -ux*s);
    const at = (t, d) => [wrist[0]+length*ux*t+width*d*u.x, wrist[1]+width*d*u.y,
      wrist[2]+length*uz*t*s+width*d*u.z];
    const p = (t, d, r, c) => [...at(t, d), width*r, c];
    const hard = crab ? ivory : norway ? shell : light;
    const base = p(-.024, 0, .55, shell), palm = p(.312, 0, 1.03, crab ? ivory : shell);
    const root = p(.516, -.30, .67, crab ? ivory : light);
    const index = p(.75, -.545, .282, hard);
    const end = p(1.03, -.136, 0, tip);
    const thumb = low ? p(.38, .28, .499, light) : p(.42, .43, .499, light);
    const gape = norway ? (heavy ? .18 : .39) : heavy ? .408 : .671;
    const curve = p(.749, gape+.21, .305, hard);
    const nail = p(.975, .018, 0, tip);
    const fixed = low ? [base, palm, index, end] : [
      base, p(.17, 0, .845, light), palm, root, p(.635, -.516, .37, hard), index,
      p(.91, -.419, .185, hard), end];
    const moving = low ? [thumb, curve, nail] : [thumb, p(.569, .59, .431, shell), curve,
      p(.9, gape*.523+.128, .209, hard), nail];
    if (high) {
      fixed.splice(3, 0, p(.42, -.04, 1.02, shell));
      moving.splice(2, 0, p(.64, .548+gape*.466, .387, hard));
      if (!crab) {
        for (let j = 0; j < 6; j++) {
          const t = .17+j*.065;
          thorn(at(t, -.59), at(t+.037, -1.27), width*.167, light, ivory);
          for (const side of sides) {
            const root=at(t,side*.53), end=at(t+.019,side*.84);
            root[1]+=width*.48;
            end[1]+=width*1.02;
            thorn(root,end,width*.167,light,ivory);
          }
        }
      }
      for (let i = 0; i < 4; i++) {
        const t = .63 + .074*i;
        const r = width*(heavy ? .115: .085);
        // The broad palms conceal the innermost tooth.
        if (i || !(brown || (lobster && heavy))) {
          thorn(at(t, -.399), at(t+.012, -.012), r, hard, brown ? tip: ivory);
        }
        thorn(at(t, gape*.82+.079), at(t-.024, gape*.82-.228), r, hard, brown ? tip: ivory);
      }
    }
    const first = faces.length;
    limb(fixed, res(10, 6, 3), 1.22, u);
    limb(moving, res(7, 5, 3), 1.1, u);
    speckle(first, lobster ? .115 : .04);
  }

  function crabHead(s) {
    if (!low) {
      limb([[.248, .244, s*.158, .044, shade], [.346, .299, s*.202, .021, light]], res(6, 4, 3));
      // Pale paired maxillipeds and feelers.
      limb([[.23, .172, s*.104, .051, shade], [.346, .169, s*.056, .049, ivory],
        [.36, .246, s*.04, .021, red]], res(6, 4, 3), .81);
      if (high) {
        limb([[.29, .217, s*.093, .009, shell], [.376, .266, s*.11, .005, red],
          [.414, .32, s*.086, 0, ivory]], 4);
        limb([[.276, .248, s*.203, .008, red], [.358, .29, s*.28, .005, shell],
          [.442, .306, s*.332, 0, ivory]], 4);
        thorn([.30, .263, s*.021], [.364, .281, s*.031], .026, shell, light);
      }
    }
    bead(low ? (brown ? .295 : .337) : .349, low ? .279 : .299, s*.202, .029, .026, .029, eye);
  }

  // Rostrum, cephalothorax and overlapping abdominal plates.
  const height = shrimp ? 0 : .166;
  const depth = shrimp ? .087 : .093;
  const breadth = shrimp ? .062 : .094;
  const rear = shrimp ? .033 : -.043, nose = shrimp ? .292 : .386;
  const joint = -.342;
  const keel = (t) => height + (shrimp ? .036*Math.sin(4.65*t)-.056*t*t : 
    .014*Math.sin(Math.PI*t)-.089*t*t);
  function trunk() {
    const first = faces.length;
    const sections = high ? [[0, .915], [.026, 1], [.059, .966], [.137, .991],
      [.212, 1.035], [.326, 1.056], [.41, 1.034], [.50, 1], [.573, .931], [.605, .975],
      [.651, .99], [.733, .976], [.814, .932], [.89, .864], [.95, .808], [1, .635]]
 : low ? [[0, .987], [.34, 1.03], [.837, .962], [1, .654]]
 : [[0, .908], [.05, 1], [.378, 1.049], [.61, .948], [.822, .943], [1, .647]];
    const stride = nose-rear;
    loft(res(24, 11, 6), sections.length, (j, a, i) => {
      const [t, r] = sections[j], c = Math.cos(a), s = Math.sin(a);
      const seam = .586+.085*Math.abs(s);
      const groove = Math.exp(-((t-seam)**2)*730);
      const ridge = norway ? Math.max(0, Math.cos(a*8))**3 : 0;
      const x = rear + t*stride + .012*Math.sin(Math.PI*t)*s*s
        +(shrimp ? .022*sat(-c)*Math.exp(-((t/.25)**2)) : 0);
      const y = height + c*r*depth + depth*(.037 - .115*t*t + ridge*.046);
      const z = s*r*breadth*(1-.095*c+.063*ridge);
      const noise = Math.sin(28*i + 82*j + Math.sin(53*j+48*i)*4);
      const rim = j===0 || j===sections.length-1;
      const color = c < (norway ? -.21 : -.59) ? (shrimp ? red : ivory) : rim ? light : shell;
      const organ = shrimp && c>.74 && t>.211 && t<.814;
      const accent = organ ? 0xadc2a6 : shrimp && c<.63 ? red : norway || noise>.36 ? light : shade;
      vertex(V(x, y, z), color, .98+.094*noise-.23*groove,
        accent, organ ? .79 : rim ? .25 : norway ? .59*ridge : .18+.14*noise);
    }, vertex(V(rear-.012, height, 0), shade), vertex(V(nose+.022, height-.008, 0), red));
    speckle(first, lobster ? .132 : .047);
    const h = height + depth*.615;
    const ridge = [[nose-.098, h+.019, 0, shrimp ? .012 : .022, shell],
      [nose+.016, h, 0, shrimp ? .009 : .016, shrimp ? red : light],
      [shrimp ? .532 : .5, h+(shrimp ? .069: .012), 0, 0, red]];
    if (!low) ridge.splice(2, 0, [(nose+.54)*.5, h+(shrimp ? .017: -.003), 0, .009, red]);
    limb(ridge, res(7, 5, 3), shrimp ? 1.68: 1.14);
    if (high) {
      const count = shrimp ? 10 : 5;
      for (let i=0;i<count;i++) {
        const t = i/count;
        const x = nose-.025 + ((shrimp ? .531 : .495)-nose)*t;
        const y = h + (shrimp ? .068*t*t : .01*t);
        thorn([x, y, 0], [x+.024, y+.029-.014*t, 0], .009-.005*t, light, red);
      }
    }
  }

  function abdomen() {
    const first = faces.length;
    // Broad dorsal plates and a narrower underside with hanging side flaps.
    const cuts = [0, .141, .292, .44, .6, .764, 1];
    const panel = (t) => V(rear + t*(joint-rear), keel(t), 0);
    function section(t, r, a, col, band, k=-1, u=0) {
      const c = Math.cos(a), s = Math.sin(a);
      const p = panel(t), taper = 1-(shrimp ? .595: .422)*t;
      const skirt = Math.exp(-((c+.51)**2)*21);
      p.y += depth*r*taper*(c-.24*skirt*band) + .004;
      p.z += breadth*r*taper*s*(1-.099*c);
      p.x -= skirt*band*.018;
      if (shrimp && high) {
        if(k===0) p.x+=.025*sat(-c)*sat(1-u);
        const crest = k===2 && c>.91 && u>.73 ? .78 : 0;
        p.y+=.009*crest;
        p.x-=.015*crest;
        if(k===1) {p.x-=.019*(u-.5)*skirt; p.z+=.009*s*skirt;}
      }
      vertex(p, c < -.514 ? ivory : col, .96+.115*c, red,
        c<-.505 ? .39: shrimp ? .13: .012);
    }
    if (low) {
      loft(5, 4, (j, a)=>section(1-j/3, .93, a, shell, .4),
        vertex(panel(1), red), vertex(panel(0), shade));
    } else {
      for (let k=0;k<6;k++) {
        const back = cuts[k+1], front = cuts[k];
        const parts = high ? [[1.05, .876, light, .29], [.968, .964, shrimp ? red: light, .78],
          [.838, .96, shell, 1], [.546, .946, shell, .85], [.133, .883, shell, .31], [-.045, .849, shade, 0]]
 : [[1.032, .886, light, .75], [.798, .97, shell, .77], [-.04, .874, shade, .18]];
        loft(res(16, 8, 6), parts.length, (j, a) => {
          const [u, r, c, f] = parts[j];
          section(front+(back-front)*u, r, a, c, f, k, u);
        }, vertex(panel(back+.007), shade), vertex(panel(front-.007), shade));
      }
    }
    speckle(first, lobster ? .051 : .013);
    // Five flattened blades, the centre one longer and overlying its neighbours.
    for (let i=-2;i<=2;i++) {
      const a = Math.abs(i), w = shrimp ? .023: .039;
      const x = -.506+(shrimp ? .009 : .017)*a, z = i*w*(shrimp ? 1.09 : 1.33);
      const row = (t, r, c) => [joint+.035+(x-joint-.035)*t,
        keel(1)+(shrimp ? -.062: -.039)*t+.012*(1-a)-.012*Math.sin(t*Math.PI),
        z*(.116+.884*t), w*r, c];
      const path = [row(0, .39, red), row(.73, 1, shell), row(1, 0, ivory)];
      if (!low) path.splice(2, 0, row(.934, .8, red));
      if (high) path.splice(1, 0, row(.39, .784, shell), row(.621, .923, light));
      limb(path, res(8, 4, 3), .219);
    }
  }

  function walkingLeg(s, k) {
    const x = rear+.059+k*(shrimp ? .042: .056);
    const dx = shrimp ? shrimpFan[k] : [-.187, -.049, .036, .143][k];
    const reach = shrimp ? shrimpSpan[k] : .364*[1.076,1.122,1.042,.975][k];
    const r = (shrimp ? .0039 : .0141)*(1+.061*k);
    const base = height-depth*.506, peak = shrimp ? -.08 : .166-.013*k;
    const y = shrimp ? -shrimpDrop[k] : 0;
    const p = (t, h, w, c, f=0) => {
      const bend = (shrimp ? -.067 : [.039, -.027, -.034, -.049][k])*Math.max(0, 1-Math.abs(t-.653)*3);
      if (norway && c!==red) c=ivory;
      return [x+t*dx+f+bend, h, s*(.036+(reach-.036)*t), w*r, c];
    };
    const root = p(0, base, .85, shade), knee = p(.643, peak, .86, light);
    const bend = p(.91, peak*.48+y*.52, .62, shell);
    const toe = p(1, y, 0, red, shrimp ? .034: .009*k-.019);
    const path = low ? [root, knee, bend, toe] : 
      [root, p(.323, base-.028, 1.039, red), knee, p(.805, peak*.761+y*.239, .845, shell),
        bend, p(.939, y*.783+peak*.217, .504, red), toe];
    if (high) {
      path.splice(4, 0, p(.841, peak*.666+y*.334, .656, ivory));
      path.splice(2, 0, p(.478, (base-.02+peak)*.5, 1.1, shell), p(.59, peak-.009, .913, shell));
      path.splice(5, 0, p(.688, peak-(peak-y)*.046, .683, red));
      path.splice(1, 0, p(.239, base-.023, .866, light));
    }
    limb(path, res(6, 4, 3), 1.12);
    if (high && k>1 && !shrimp) {
      const a = p(.94, y*.783+peak*.217, 0, red);
      thorn(a.slice(0, 3), [toe[0]-.018, toe[1]+.003, toe[2]], .0064, red, ivory);
    }
  }
  function swimmerets(s) {
    for (let k=0;k<5;k++) {
      const t = .099+k*.148, x = rear+(joint-rear)*t;
      const y = keel(t)-depth*(1-.48*t)*.754, z=s*breadth*.371;
      const d = shrimp ? .068 : .037;
      const tipY = y-d;
      limb([[x, y+.021, z*.78, .012, red], [x+.005, y-d*.44, z*1.23, .013, light],
        [x-.053, tipY, z*1.5, 0, red]], res(5, 3, 3), .72);
      if (high) limb([[x, y-.023, z, .008, red], [x-.011, y-d*.581, z*1.31, .009, ivory],
        [x-.012, tipY, z*1.49, 0, light]], 4, .66);
    }
  }

  function antennae(s) {
    const z = breadth*(shrimp ? 1.023 : .677)*s, y = height+depth*.09;
    const er = lobster ? .023: norway ? .029: .024;
    if (!low) limb([[nose-.036, y, z*.6, .025, shade],
      [nose+.021, y+.022, z, er*.71, red]], res(7, 4, 3));
    bead(nose+(low ? .003: .022), y+.026, z, er, er*(norway ? 1.33 : 1.042), er, eye);
    const f = lobster ? .801: norway ? .983: 1.37;
    const p = (t, h, d, r, c) => [nose+f*t, h+y, s*d, shrimp ? r*.622 : r, c];
    const a = p(-.045, -.048, .042, .021, shade);
    const b = p(.082, -.015, .096, .012, red);
    const c = p(.371, .068, .194, .006, red);
    const end = p(s>0 ? 1: .943, .195+.063*s, .354+.055*s, 0, ivory);
    const feeler = low ? [a, b, c, end] : 
      [a, p(.023, -.033, .081, .02, shell), b, p(.209, .028, .154, .008, light),
      c, p(.624, .132+.021*s, .257+.016*s, .0038, red), end];
    if (high) {
      feeler.splice(2, 0, p(.059, -.019, .093, .018, light));
      feeler.splice(4, 0, p(.104, -.006, .107, .009, shade));
      feeler.splice(8, 0, p(.828, .176+.038*s, .312+.046*s, .0024, ivory));
    }
    limb(feeler, res(6, 4, 3), shrimp ? .685: 1);
    if (low) return;
    if (shrimp && high) limb([[nose-.031,y-.011,.031*s,.009,red],
      [nose+.063,y-.007,.049*s,.021,light],[nose+.169,y+.013,.064*s,0,ivory]],6,.26);
    const base = [nose-.016, y, .013*s, .016, red];
    const fork = [nose+.112, y+.01, s*.039, .006, light];
    limb([base, [nose+.034, y-.008, .029*s, .011, ivory], fork,
      [nose+.293, y+.049, s*.072, 0, red]], res(5, 3, 3));
    if (high) {
      limb([fork, [nose+.181, y+.019, s*.076, .003, red], [nose+.288, y-.029, s*.102, 0, ivory]], 4);
      for (let i=0;i<3;i++) {
        const x = nose-i*.027;
        limb([[x-.061, y-.077, .031*s, .014, shell], [x+.047, y-.091, .041*s, .009, ivory],
          [x+.106, y-.052+i*.012, s*.029, 0, red]], 5);
      }
      for (let i=0;i<(norway ? 9: 3);i++) {
        const x = nose-.033-i*.039;
        const r = Math.min(1, .73+i*.09);
        thorn([x, height+depth*.59*r, s*breadth*.618*r],
          [x+.038, height+depth*.821*r, s*breadth*.766*r], .012, shell, red);
      }
    }
  }

  if (crab) {
    shield();
    for (const s of sides) {
      for (let k=0;k<4;k++) crabLeg(s, k);
      pincer(s);
      crabHead(s);
    }
  } else {
    trunk();
    abdomen();
    for (const s of sides) {
      for (let k=0;k<(shrimp ? 5 : 4);k++) walkingLeg(s, k);
      if (!shrimp) pincer(s);
      if (high || (shrimp && !low)) swimmerets(s);
      antennae(s);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const group = new T.Group();
  group.name = id;
  group.userData.size = size;
  group.add(new T.Mesh(geometry, new T.MeshStandardMaterial({
    vertexColors: true, roughness: shrimp ? .39: crab ? .635: .462
  })));
  return group;
}

// Inspection model. All dimensions below are expressed in carapace widths
// (crabs) or lengths from the rostrum to the tip of the telson.
function specimen(id) {
  const size = adult[ids.indexOf(id)];
  const lobster = id === 'lobster', norway = id === 'langoustine';
  const shrimp = id === 'northern-shrimp', brown = id === 'edible-crab';
  const crab = brown || id === 'shore-crab';
  const [shell, dark, sun, joint, pearl, nail] = {
    'shore-crab': [0x776330, 0x302b1e, 0xc2a845, 0x99532d, 0xf7d299, 0xb77d54],
    'edible-crab': [0x9f4b2d, 0x57281f, 0xd98750, 0xca6b3d, 0xffdfa5, 0x1a1417],
    lobster: [0x15334f, 0x0d1225, 0x356891, 0xc14a19, 0xffdb93, 0x97391d],
    langoustine: [0xf68126, 0x8c3923, 0xffb460, 0xd14a15, 0xffefd8, 0xfffaf2],
    'northern-shrimp': [0xd27053, 0x883738, 0xf9aa86, 0xc52f24, 0xffdecb, 0xea7860]
  }[id].map(hex => new T.Color(hex));
  const ink = new T.Color(0x0a0a0f);
  const silver = new T.Color(0xbad5db);
  const gland = new T.Color(0x9eaf99);
  const vert = [], col = [], idx = [];
  const mix = (a, b, t) => a + (b-a)*t;
  const bell = x => Math.exp(-x*x);
  function ramp(a, b, x) {
    const t = sat((x-a)/(b-a));
    return t*t*(3-2*t);
  }
  let seed = 7182931 + ids.indexOf(id);
  const rand = () => (seed = Math.imul(seed, 1664525)+1013904223 >>> 0)/4294967296;
  function hash(k) {
    k = Math.imul(k ^ (k >>> 16), 0x7feb352d);
    k = Math.imul(k ^ (k >>> 15), 0x846ca68b);
    return ((k ^ (k >>> 16)) >>> 0)/4294967296;
  }
  function noise(p, scale) {
    const x = p.x*scale, y = p.y*scale, z = p.z*scale;
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const u = ramp(0, 1, x-ix), v = ramp(0, 1, y-iy), w = ramp(0, 1, z-iz);
    const k = ix + iy*371 + iz*108967;
    const bilinear = i => mix(mix(hash(i), hash(i+1), u), mix(hash(i+371), hash(i+372), u), v);
    return mix(bilinear(k), bilinear(k+108967), w);
  }
  function pigment(p, base, amount=1, spots=1) {
    const scale = crab ? 1 : 2;
    const patch = noise(p, 12*scale), fleck = noise(p, 47*scale);
    const grain = noise(p, 152*scale);
    const marbling = (patch-.5)*1.48 + (fleck-.5)*.86 + (grain-.5)*.53;
    const c = base.clone().lerp(marbling<0 ? dark : sun,
      amount*sat(Math.abs(marbling))*(brown ? .55 : .76));
    const spot = ramp(lobster ? .764 : .822, .94, noise(p, (lobster ? 46 : 73)*scale));
    c.lerp(pearl, spots*spot*(lobster ? .96 : .54));
    return c.multiplyScalar(.88 + .26*grain + .059*(rand()-.5));
  }
  function emit(p, c) {
    if (!shrimp && Math.abs(p.y)<1e-12) p.y=0;
    vert.push(p.x*size, p.y*size, p.z*size);
    col.push(sat(c.r), sat(c.g), sat(c.b));
    return vert.length/3-1;
  }
  // Each wrapped section starts and ends on one cap vertex. A cap can be
  // beyond its adjacent row to form a point, as on each spine and seta.
  function surface(n, rows, first, last, point) {
    const base = vert.length/3;
    for (let j=0;j<rows;j++) {
      for (let i=0;i<n;i++) {
        point(j/(rows-1), tau*i/n, i, j);
        const a = base+j*n+i, b = base+j*n+(i+1)%n;
        if (j) idx.push(a-n, b-n, a, b-n, b, a);
        else idx.push(first, b, a);
        if (j===rows-1) idx.push(last, a, b);
      }
    }
  }
  function oval(p, r, color, n=16, rows=9, paint=null) {
    surface(n, rows, emit(V(p.x-r.x,p.y,p.z),color), emit(V(p.x+r.x,p.y,p.z),color), (_,a,i,j) => {
      const t = Math.PI*((j+1)/(rows+1)-.5);
      const dir = V(Math.sin(t), Math.cos(t)*Math.cos(a), Math.cos(t)*Math.sin(a));
      const pos = dir.clone().multiply(r).add(p);
      emit(pos, paint ? paint(pos,dir,i,j) : color.clone().multiplyScalar(.87+.13*dir.y));
    });
  }
  // Parallel transport avoids twists in the cross sections at sharp elbows.
  // The two radii control the shape independently of the curvature.
  const node = (p, width, height, c) => ({p,width,height,c});
  const up = V(0,1,0);
  function tube(path, n, steps, axis=up, paint=null, fixedDirection=null) {
    const end = path.length-1, count = end*steps;
    const rings = [];
    let u = axis.clone();
    const spline = (a,b,c,d,t) => b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d)));
    for (let k=0;k<=count;k++) {
      const j = Math.min(end-1,Math.floor(k/steps)), f = (k-j*steps)/steps;
      const a=path[Math.max(0,j-1)], b=path[j], c=path[j+1], d=path[Math.min(end,j+2)];
      const p = V(...['x','y','z'].map(key => spline(a.p[key],b.p[key],c.p[key],d.p[key],f)));
      rings.push({p, w: mix(b.width,c.width,f), h: mix(b.height,c.height,f),
        color: b.c.clone().lerp(c.c,ramp(0,1,f))});
    }
    const last = rings[count];
    const rows = count + (last.w>0 ? 1 : 0);
    let v;
    surface(n,rows,emit(rings[0].p,rings[0].color),emit(last.p,last.color),(_,a,i,j)=>{
      const r = rings[j];
      if (!i) {
        const t = fixedDirection || rings[Math.min(j+1,count)].p.clone().sub(rings[Math.max(j-1,0)].p).normalize();
        if (Math.abs(u.dot(t))>.997) u = Math.abs(t.x)<.9 ? V(1,0,0) : V(0,0,1);
        v = t.clone().cross(u).normalize();
        u = v.clone().cross(t);
      }
      const offset = u.clone().multiplyScalar(r.h*Math.cos(a)).addScaledVector(v,r.w*Math.sin(a));
      const p = r.p.clone().add(offset);
      const c = paint ? paint(p,offset,a,j/count,r.color) : r.color;
      emit(p,c);
    });
  }
  function spine(p, q, r, base=shell, end=pearl, curved=false) {
    const m = p.clone().lerp(q,.52);
    if (curved) m.y += r*.55;
    tube([node(p,r,r,base),node(m,r*.55,r*.59,base.clone().lerp(end,.36)),
      node(q,0,0,end)],7,2);
  }
  function hair(p,q,r,c) {
    const mid = p.clone().lerp(q,.55);
    mid.y += .084*p.distanceTo(q);
    tube([node(p,r,r,c),node(mid,r*.60,r*.60,c),
      node(q,0,0,c.clone().lerp(pearl,.32))],4,1);
  }
  function cornea(p,r) {
    const glow = V(.49,.81,.32*Math.sign(p.z)).normalize();
    oval(p,V(r,norway ? 1.33*r : 1.04*r,norway ? .91*r : r),ink,58,30,(pos,dir,i,j)=>{
      if (norway) {
        // Paired lobes have an indentation at the stalk and a convex outer edge.
        const notch=.37*bell((dir.y-.046)/.36)*ramp(-.18,-.93,dir.z*Math.sign(p.z));
        pos.z += Math.sign(p.z)*r*(.26*dir.y-.46*dir.y**2+notch);
        pos.x += r*(.15-.31*dir.y**2+.41*bell((dir.y+.07)/.29)*ramp(.08,-.74,dir.x));
      }
      const facets = ((i+j%2)%3===0 ? .045 : .013) + rand()*.027;
      const rim = ramp(.07,-.40,dir.y);
      const glint = Math.max(0,glow.dot(dir));
      const color = ink.clone().lerp(dark,facets+.16*rim);
      if (shrimp) {
        const reflection=ramp(.24,-.49,dir.y+.19*dir.x+.14*Math.sign(p.z)*dir.z);
        color.lerp(silver,.018+.73*reflection*(.31+rand()*.69));
      }
      return color.lerp(pearl,.058*glint**11+.76*glint**198);
    });
  }

  function crabShield() {
    const n=344, rows=137;
    // Anterior scallops emerge from the shell and turn under the lip.
    surface(n,rows,emit(V(0,.119,0),pearl),emit(V(0,.397,0),shell),(t,a,i,j)=>{
      const arc = Math.acos(Math.cos(a)), f = Math.cos(a), s = Math.sin(a);
      const b = j<39 ? -Math.PI/2*(39-j)/40 : Math.PI/2*(j-39)/(rows-39);
      const r = Math.cos(b), top = b>=0;
      const edge = bell(b/.228);
      const phase = (arc-.435)*(brown ? 9/1.68 : 5/1.248);
      const lobe = phase-Math.floor(phase);
      const count = brown ? 9 : 5;
      const tooth = phase>=0 && phase<count ?
        (brown ? Math.pow(Math.sin(Math.PI*lobe),.53) :
          ramp(0,.182,lobe)*Math.pow(1-lobe,.97)) : 0;
      const notch = phase>0 && phase<count ? bell(Math.min(lobe,1-lobe)/.067) : 0;
      const lip = edge*(tooth*.121-.017*notch);
      const x = (r+lip)*crabOutline(f,arc) + .19*lip;
      const z = -(r+lip)*s*((brown ? .482 : .479)+f*(brown ? .018 : .133)-.034*f*f);
      let y = .253 + Math.sin(b)*(top ? .144 : .134);
      const here = V(x,y,z);
      const local = noise(here,112), fleck = noise(here,37);
      const granular = (local-.5)*.004+(fleck-.5)*.003;
      const az = Math.abs(z);
      const dorsal = ramp(-.012,.24,b)*ramp(.01,.14,r);
      const lateral = (.131+.065*Math.sin((x-.10)*13)+.22*x);
      const groove = bell((az-lateral)/.021)*bell((x-.019)/.191);
      const cleft = bell((x+.134-.175*Math.cos(az*7))/.024)*bell((az-.207)/.114);
      const orbit = bell((x-.268)/.033)*bell((az-.189)/.094);
      const gut = bell((x+.086)/.023)*bell(az/.107);
      const raised = bell((x-.056)/.105)*bell(az/.062);
      const branchial = bell((x+.033)/.161)*bell((az-.296)/.099);
      const hind = bell((x+.281+.028*Math.cos(az*16))/.016)*bell(az/.182);
      const eyeRidge = bell((x-.292)/.032)*bell((az-.193)/.076);
      const lobule = bell((x-.143)/.084)*bell((az-.106)/.061);
      const sutures = groove+.67*cleft+.75*orbit+.71*gut+.55*hind;
      y += dorsal*(.011*eyeRidge+.014*lobule+.006*bell((x+.19)/.061)*bell(az/.12));
      y += dorsal*(.011*raised+.013*branchial-(brown ? .010 : .018)*sutures);
      y += (granular+.004*bell((b-.073)/.042))*ramp(0,.08,r) + .14*lip;
      here.set(x,y,z);
      const under = ramp(-.063,-.496,b);
      const basal = ramp(.036,-.26,x)*(.45+.55*noise(here,26));
      const patina = ramp(.295,.67,noise(here,8)+.24*(fleck-.5));
      const base = shell.clone().lerp(sun,.84*basal)
        .lerp(dark,.61*patina*(1-basal)).lerp(joint,.38*edge).lerp(pearl,under);
      if (!brown) base.lerp(sun,.38*bell((b-.141)/.175));
      const color = pigment(here,base,.82-.55*under,.31);
      const stipple = ramp(.633,.843,noise(here,62)+.153*(local-.5));
      color.lerp(dark,.82*stipple).lerp(pearl,.21*edge*tooth);
      // Thin yellow border on the folded lip and a fine granular crust.
      color.lerp(sun,.60*bell((b+.065)/.024));
      here.y += (.0023*stipple+.0025*(patina-.5))*dorsal;
      const shade = 1-.27*under-.28*dorsal*sutures-.28*notch*edge;
      color.multiplyScalar(shade*(.89+.22*local));
      color.lerp(dark, .34*bell((b+.122)/.027));
      emit(here,color);
    });
    // Abdomen folded against the sternum, with overlapping plates.
    oval(V(.246,.176,0),V(.094,.068,.164),dark,26,15,(p,d)=>
      pigment(p,pearl.clone().lerp(joint,.46),.44,.18).multiplyScalar(.62+.24*d.x));
    for(let j=0;j<7;j++) {
      const t=j/6, x=-.23+t*.43;
      const y=.112+.039*(x/.255)**2;
      const width = (.166+.031*Math.sin(t*3.5))*(1-.54*t**2);
      oval(V(x,y,0),V(.063,.027,width),pearl,26,13,(p,d)=>{
        const c = pearl.clone().lerp(joint,.20+Math.abs(d.z)*.26);
        return pigment(p,c,.18,0).multiplyScalar(.8-.31*ramp(.45,.91,d.x));
      });
    }
  }

  function crabFace(s) {
    const center=V(.345,.298,s*.197);
    tube([node(V(.241,.239,s*.158),.058,.049,dark),node(V(.301,.278,s*.18),.038,.046,shell),
      node(V(.316,.287,s*.192),.026,.028,joint),node(center,.024,.022,dark)],
      26,7,up,(p,off,a,t,c)=>pigment(p,c,.51,.26));
    oval(center,V(.024,.029,.022),pearl,48,26,(p,d)=>{
      const band = ramp(-.08,.28,d.y+.29*d.x+.25*s*d.z);
      return pearl.clone().lerp(shell,.41*noise(p,175))
        .lerp(ink,.98*band).lerp(pearl,.56*bell((d.y-.71)/.126)*bell((d.x-.55)/.14)*ramp(.15,.42,s*d.z));
    });
    const mouth = [node(V(.213,.156,.096*s),.058,.061,dark),node(V(.297,.156,.074*s),.055,.054,joint),
      node(V(.342,.183,.053*s),.053,.048,sun),node(V(.355,.21,.044*s),.034,.041,pearl),
      node(V(.347,.248,.044*s),.025,.017,joint)];
    tube(mouth,25,6,V(0,0,1),(p,off,a,t,c)=>pigment(p,c,.43,.21));
    tube([node(V(.249,.193,s*.148),.042,.031,joint),node(V(.343,.175,s*.111),.031,.024,sun),
      node(V(.371,.207,s*.074),.021,.016,dark),node(V(.384,.239,s*.019),.011,.012,joint)],
      16,6,up,(p,o,a,t,c)=>pigment(p,c,.61,.26));
    oval(V(.337,.221,.017*s),V(.039,.023,.017),dark,20,11);
    for(let k=0;k<22;k++) {
      const t=k/22;
      hair(V(.345,.17+.065*t,s*.053),V(.41+.014*rand(),.195+.061*t,s*(.041+.026*rand())),
        .0017,pearl.clone().lerp(joint,.58));
    }
    for (let j=0;j<2;j++) {
      const p=V(.292,.229,s*(j ? .22 : .089));
      const m=V(.362,.28,s*(j ? .267 : .103));
      const end=V(j ? .476 : .418,j ? .329 : .325,s*(j ? .352 : .071));
      tube([node(p,.014,.013,shell),node(m,.007,.008,joint),node(end,0,0,pearl)],10,25,
        up,(p,d,a,t,c)=>c.clone().multiplyScalar(.86+.14*Math.cos(t*91)));
      if(!j) spine(m,V(.436,.31,s*.122),.004,joint,pearl);
    }
  }

  const h = shrimp ? 0 : .166;
  const depth = shrimp ? .087 : .095;
  const breadth = shrimp ? .062 : .098;
  const rear = shrimp ? .033 : -.043, nose = shrimp ? .292 : .386;
  const tail = -.342;
  const line = (t) => h + (shrimp ? .036*Math.sin(4.65*t)-.056*t*t :
    .014*Math.sin(Math.PI*t)-.089*t*t);

  function thorax() {
    const point = (t,a) => {
      const c=Math.cos(a), s=Math.sin(a);
      const seam=.503+.173*Math.abs(s)-.035*c;
      const groove=bell((t-seam)/.016);
      const gill=bell((c-.272-.248*Math.cos(4*t))/.067)*bell((t-.241)/.31);
      const lobe=.056*Math.sin(4.18*t)-.272*t**6;
      const spineLine = norway ? Math.max(0,Math.cos(8*a))**9 : bell((Math.abs(s)-.546)/.067);
      const ridge = spineLine*(norway ? .067 : .027)*ramp(-.236,.459,c);
      const rim = bell((t-.022)/.017)+.66*bell((t-.958)/.027);
      const r = .99+lobe-.041*groove-.026*gill+.039*rim+ridge
        -(shrimp ? .107*bell(t/.24)*ramp(.61,-.625,c) : 0);
      const x=rear+t*(nose-rear)+.013*Math.sin(t*Math.PI)*s*s
        +(shrimp ? .022*ramp(.19,-.87,c)*bell(t/.236) : 0);
      const y=h+depth*(r*c+.029-.137*t*t);
      const z=breadth*r*s*(1-.083*c-.061*t);
      return {pos: V(x,y,z),ridge,gill,groove,rim};
    };
    surface(182,164,emit(V(rear-.012,h,0),dark),emit(V(nose+.031,h-.012,0),dark),(_,a,i,j)=>{
      const t=Math.min(1,j/144), end=Math.max(0,(j-144)/20);
      const {pos,ridge,gill,groove,rim}=point(t,a);
      if (end) {
        pos.x+=.031*Math.sin(end*Math.PI/2);
        pos.y=mix(h-.012,pos.y,Math.cos(end*Math.PI/2));
        pos.z*=Math.cos(end*Math.PI/2);
      }
      const c=Math.cos(a);
      const granule = ((noise(pos,197)-.5)*.00196+(noise(pos,78)-.5)*.0011)*(shrimp ? .38 : 1);
      pos.y+=granule*c;
      pos.z+=granule*Math.sin(a);
      const belly = ramp(norway ? .19 : -.413,-.86,c);
      const base=shell.clone().lerp(sun,sat(7*ridge+.26*rim)).lerp(pearl,belly*.89);
      if (shrimp) {
        const hue = noise(pos,48);
        const stripe = bell((t-.528)/.31)*bell((c-.17-.18*t)/.35);
        const organ = bell((t-.542)/.277)*bell((c-.976)/.166);
        const tissue = ramp(.61,.81,noise(pos,84));
        base.lerp(silver,.14+.24*bell((c+.13)/.351))
          .lerp(dark,.65*stripe).lerp(joint,.59*stripe+.28*tissue)
          .lerp(joint,.42*bell((c+.439)/.278))
          .lerp(gland,ramp(.12,.67,organ+.11*(hue-.5)))
          .lerp(pearl,.33*bell((c-.692)/.081));
      }
      const color = pigment(pos,base,shrimp ? .264 : 1-.46*belly,shrimp ? .26 : 1);
      color.lerp(dark,.743*end);
      color.multiplyScalar(1-.39*groove-.29*gill-.21*belly);
      color.lerp(joint,.57*bell((c+.54)/.047)+.36*bell((t-.01)/.013));
      emit(pos,color);
    });
    if (!shrimp) for (const s of sides) {
      const lines = norway ? [.035,.776,1.486] : [.555,1.101];
      for(const a of lines) {
        if (a<.05 && s<0) continue;
        const count=norway ? 11 : a<1 ? 6 : 4;
        for(let i=0;i<count;i++) {
          const t=.949-(norway ? .083 : .055)*i;
          const {pos}=point(t,a*s);
          const normal=V(0,Math.cos(a),s*Math.sin(a));
          const r=(norway ? .0067 : .009)*(.33+.82*t)*(.79+.36*rand());
          const root=pos.clone().addScaledVector(normal,-.47*r);
          const tip=pos.clone().addScaledVector(normal,1.58*r);
          tip.x+=2.23*r;
          spine(root,tip,r,sun,norway ? nail : joint,true);
        }
      }
    }
    // Lateral and dorsal teeth on the rigid projection above the eyes.
    const y0=h+depth*.635;
    const rostrum = t => V(nose-.067+((shrimp ? .599 : .567)-nose)*t,
      y0+.018*(1-t)**2-.031*bell(t/.147)+(shrimp ? .065 : .016)*t**3,0);
    const base = shrimp ? .0087 : .029;
    tube([0,.13,.32,.56,.76,.93,1].map(t=>node(rostrum(t),base*(1-t),
      base*(shrimp ? 1.48 : .724)*(1-t),shrimp || t>.7 ? joint : shell)),18,8,
      up,(p,d,a,t,c)=>pigment(p,c,.83,.92),V(1,0,0));
    if (shrimp) {
      for (let i=0;i<12;i++) {
        const t=.171+.065*i, p=rostrum(t);
        spine(p,p.clone().add(V(.018,.032-.017*t,0)),.0058-.0031*t,joint,sun);
        if (i>5) spine(p,p.clone().add(V(.018,-.015,0)),.003,joint,pearl);
      }
    } else for(const s of sides) {
      for(let i=0;i<5;i++) {
        const t=.241+.132*i, p=rostrum(t);
        p.z=s*base*(1-t)*.64;
        spine(p,p.clone().add(V(.029,.008,s*(.021-.009*t))),.008-.003*t,shell,joint,true);
      }
    }
  }

  // Each podomere has its own flared ends, dark hinge membrane, bands
  // and a pair of side ridges. The joints meet at a common pivot.
  function segment(start, end, r, taper, flat=1, toe=false, arm=false) {
    const dir=end.clone().sub(start), len=dir.length();
    dir.normalize();
    const radial = Math.abs(dir.y)>.92 ? V(1,0,0) : up.clone();
    const lateral = dir.clone().cross(radial).normalize();
    const normal = lateral.clone().cross(dir);
    const center = t => start.clone().lerp(end,t).addScaledVector(normal,
      r*(toe ? .21 : .119)*Math.sin(Math.PI*t));
    const profile = toe ?
      [[0,.61,dark],[.069,.79,pearl],[.215,.717,joint],[.49,.532,joint],[.82,.241,nail],[1,0,nail]] :
      [[0,.61,dark],[.061,.81,joint],[.107,.92,sun],[.196,.94,shell],
       [.439,1,shell],[.767,.91,shell],[.864,.92,sun],[.912,.897,pearl],[.96,.74,joint],[1,.56,dark]];
    const path = profile.map(([t,w,c])=>{
      const radius=r*w*mix(1,taper,t);
      return node(center(t),radius,radius*flat,c);
    });
    tube(path,arm ? 32 : 20,arm ? 6 : 3,normal,(p,d,a,t,c)=>{
      const ridge = Math.pow(Math.max(0,Math.cos(a*4)),7);
      const grains=noise(p,143);
      p.addScaledVector(d,.047*ridge+.045*(grains-.5));
      const underside=ramp(.11,-.83,d.y/(r+.0001));
      const base=c.clone().lerp(pearl,(toe ? .04 : .18)*underside);
      if (shrimp) {
        base.lerp(pearl,.45+.31*ridge).lerp(joint,.42*bell(Math.sin(a)/.32));
      }
      if (norway) {
        const stripe = bell((Math.sin(a)-.61)/.18);
        base.lerp(pearl,arm ? .89*ramp(.29,-.68,d.y/r) : .67-.39*ramp(.29,.82,d.y/r)+.15*stripe)
          .lerp(nail,.33*ridge);
        if (!arm) base.lerp(shell,.34*ramp(.41,.85,d.y/r));
      }
      if (crab) {
        const margin = Math.max(0,Math.cos(4*a))**10;
        base.lerp(sun,.36+.13*d.y/r).lerp(dark,.55*margin+.22*noise(p,74));
        base.lerp(dark,.75*ramp(.723,.92,noise(p,94))).lerp(nail,toe ? .41 : 0);
      }
      const color=pigment(p,base,toe ? .23 : .68,toe ? 0 : .66);
      return color.multiplyScalar((.87+.19*ridge+.11*grains)*(1-.19*underside));
    },arm ? dir : null);
    if (!toe) {
      const radius=r*taper*.735;
      oval(end,V(radius,radius*flat,radius),joint,12,7,(p,d)=>{
        const c=dark.clone().lerp(joint,.67+.21*d.y);
        return c.multiplyScalar(.86);
      });
    }
    if (arm) {
      if (crab) {
        const root=center(.831).addScaledVector(normal,.54*r);
        spine(root,root.clone().addScaledVector(normal,.83*r).addScaledVector(dir,.56*r),r*.32,shell,sun);
        return;
      }
      for(let i=0;i<7;i++){
        const t=(i+1)/8;
        const u=normal.clone().multiplyScalar(.681).addScaledVector(lateral,.73*Math.sign(start.z));
        const root=center(t).addScaledVector(u,r*.605);
        const tip=center(t).addScaledVector(u,r*(1.14+.25*rand())).addScaledVector(dir,len*.095);
        spine(root,tip,r*.198,sun,nail);
      }
      return;
    }
    const hairs = Math.floor((brown ? 277 : shrimp ? 105 : 144)*len);
    for(const side of sides) {
      for(let i=0;i<hairs;i++){
        const t=.132+.735*rand();
        const w=r*mix(1,taper,t)*(toe ? .91*(1-t) : .91);
        const out=lateral.clone().multiplyScalar(side).addScaledVector(normal,rand()-.28).normalize();
        const base=center(t).addScaledVector(out,w*.57);
        const q=center(t).addScaledVector(out,w*(1.16+rand()*.506)).addScaledVector(dir,w*(.31+rand()));
        if (!shrimp) q.y=Math.max(.001,q.y);
        hair(base,q,w*(.026+.018*rand()),brown ? joint.clone().lerp(pearl,.35*rand()) : sun);
      }
    }
  }
  function walking(s,k) {
    let points, radius;
    if (crab) {
      const x=[.19,.073,-.067,-.182][k], dx=shoreFan[k];
      const reach=shoreReach[k];
      const peak=[.249,.298,.272,.218][k];
      const p = (t,y,d=0)=>V(x+dx*t+d+.037*s*Math.sin(k+t*2.9)*t,y,s*mix(.301,reach,t));
      const bend=[-.102,-.074,-.044,-.081][k];
      points=[p(0,.185),p(.281,.166),p(.637,peak,bend),p(.795,peak*.762,bend*.62),
        p(.916,.094),p(1,0,k===3 ? -.048 : .029)];
      radius=(brown ? .052 : .044)*(1-.052*k);
    } else {
      const x=rear+.052+k*(shrimp ? .042 : .056);
      const dx=shrimp ? shrimpFan[k] : [-.182,-.051,.033,.135][k];
      const reach=shrimp ? shrimpSpan[k] : .365*[1.08,1.119,1.04,.975][k];
      const base=h-depth*.48, peak=shrimp ? -.087+.005*k : .168-.013*k, floor=shrimp ? -shrimpDrop[k] : 0;
      const p=(t,y,d=0)=>V(x+dx*t+d+.023*s*Math.sin(k+t*4)*t,y,s*mix(.032,reach,t));
      const bend=shrimp ? -.065+.019*s : [.067,-.026,-.044,-.073][k];
      points=[p(0,base),p(.303,base-.033),p(.637,peak,bend),p(.816,mix(peak,floor,.268),bend*.54),
        p(.935,mix(peak,floor,.691)),p(1,floor,shrimp ? .033 : .009*k-.019)];
      radius=(norway ? .0141 : .0039)*(1+.051*k);
      if (shrimp) {
        const offset=.03*s*Math.sin(k*1.61+.56);
        points=[p(0,base),p(.227,base-.036),p(.682,peak,bend),
          p(.824,mix(peak,floor,.339),-.024),p(.958,mix(peak,floor,.871),offset),
          p(1,floor,offset+.024)];
        if (k===3) segment(points[4],points[5].clone().add(V(.004,.012,-.004*s)),radius*.52,.66,.89,true);
      }
      if (!shrimp && k>=2) {
        const q=points[5].clone().add(V(-.014,.006,0));
        segment(points[4],q,radius*.42,.77,.93,true);
      }
    }
    const widths=[.91,1.055,.883,.736,.564];
    for(let i=0;i<5;i++){
      segment(points[i],points[i+1],radius*widths[i],i===3 ? .685 : .924,crab ? 1.19 : 1.06,i===4);
    }
  }

  function claw(s) {
    const crusher=s>0;
    const width=crab ? .083*(crusher ? 1 : .858) : .043*(crusher ? 1 : .897);
    const len=crab ? (crusher ? .467 : .436) : norway ? .541 : crusher ? .421 : .448;
    const wrist=crab ? V(.465,crusher ? .173 : .224,s*.461) : V(.497,crusher ? .13 : .161,s*.237);
    const bend=crab ? V(.306,.176,s*.551) : V(.309,.093,s*.201);
    const shoulder=crab ? V(.168,.184,s*.234) : V(.216,.093,s*.054);
    const arm=crab ? (brown ? .081 : .067) : norway ? .027 : .036;
    segment(shoulder,bend,arm,.956,1.103,false,true);
    segment(bend,wrist,arm*1.119,.821,1.04,false,true);
    const angle=crab ? (crusher ? .989 : .824) : crusher ? .083 : .168;
    const dir=V(Math.cos(angle),crab ? (crusher ? -.056 : .058) : -.078,-s*Math.sin(angle)).normalize();
    const plane=crab ? up.clone().addScaledVector(dir,-dir.y).normalize() : V(-Math.sin(angle),0,-s*Math.cos(angle));
    plane.applyAxisAngle(dir,crab ? -.16*s : .22*s);
    const side=dir.clone().cross(plane);
    const at=(t,d,z=0)=>wrist.clone().addScaledVector(dir,t*len).addScaledVector(plane,width*d)
      .addScaledVector(side,width*z);
    const dentin=crab ? nail : norway ? nail : joint;
    const gap=norway ? (crusher ? .18 : .39) : crusher ? .408 : .671;
    // Fixed finger grows continuously out of the palm. The second piece
    // seats in the socket and turns back in towards the fixed fingertip.
    const fixed=[[-.042,0,.53,.49,joint],[.031,0,.629,.658,dark],[.067,0,.69,.749,sun],
      [.171,0,.868,.978,shell],[.3,.033,.941,1.118,shell],[.38,.056,.939,1.133,shell],
      [.464,-.048,.846,1.032,shell],[.514,-.258,.707,.778,sun],
      [.551,-.411,.478,.564,shell],[.592,-.501,.415,.396,shell],
      [.641,-.539,.352,.327,crab ? nail : shell],[.727,-.553,.278,.267,crab ? nail : shell],
      [.84,-.51,.22,.204,crab ? nail : sun],[.925,-.395,.159,.132,dentin],
      [.987,-.208,.096,.085,dentin],[1.02,-.069,0,0,dentin]];
    const moving=[[.374,.464,.441,.461,dark],[.462,.542,.523,.52,dark],
      [.501,.592,.505,.505,sun],[.568,.667,.416,.424,shell],
      [.622,.512+gap*.53,.365,.368,crab ? nail : shell],
      [.716,.241+gap,.307,.312,crab ? nail : shell],[.825,.139+gap*.84,.23,.239,crab ? nail : shell],
      [.917,.087+gap*.52,.171,.172,dentin],[.972,.094,.084,.087,dentin],
      [.997,.025,0,0,dentin]];
    function finger(data) {
      const path=data.map(([t,d,w,h,c])=>node(at(t,d),w*width,h*width,c));
      tube(path,58,8,plane,(p,off,a,t,c)=>{
        const grain=noise(p,crab ? 86 : 143);
        const ridge = Math.max(0,Math.cos(a*(norway ? 6 : 4)))**7;
        p.addScaledVector(off,(norway ? .062 : .032)*ridge+.033*(grain-.5));
        const distal=dir.dot(p.clone().sub(wrist))/len;
        const hard=ramp(.562,.663,distal);
        const base=c.clone();
        if (crab) {
          const dorsal = ramp(.11,.84,off.y/width);
          const tawny = pearl.clone().lerp(nail,.25).lerp(shell,.81*dorsal*(1-hard));
          const strip = bell((Math.sin(3*a)+.06)/.316)*hard;
          const pore = ramp(.752,.91,noise(p,74));
          base.lerp(tawny,.86).lerp(dark,.61*strip+.12*hard);
          base.lerp(dark,.94*pore);
          p.addScaledVector(off,.062*strip-.049*pore);
        }
        if (norway) base.lerp(joint,.42*ramp(.413,.76,distal));
        const ventral=ramp(.09,-.66,off.y/width);
        if (norway) {
          const top = off.y/width;
          const flange = Math.max(0,Math.cos(4*a))**8;
          const channel = bell((a-1.571)/.35)+bell((a-4.712)/.35);
          const chalk = ramp(.27,-.50,top);
          p.addScaledVector(off,.094*flange-.13*channel);
          base.lerp(dark,.51*channel*(1-hard)).lerp(pearl,.93*chalk);
          base.lerp(nail,.94*ramp(.891,.981,distal));
        }
        base.lerp(pearl,ventral*.21*(1-hard));
        const coloration=pigment(p,base,(1-hard*.876)*(crab ? .37 : .51),(1-hard)*.315);
        return coloration.multiplyScalar(.864+.17*grain+.111*ridge);
      },dir);
    }
    finger(fixed);
    finger(moving);
    // Interleaving molars on the crushing side and finer serrations
    // on the slender side. Each starts inside the cutting edge.
    const n=norway ? 17 : crusher ? 7 : 11;
    function contour(data,t) {
      const k=data.findIndex(row=>row[0]>=t), a=data[k-1], b=data[k];
      const f=(t-a[0])/(b[0]-a[0]);
      return [mix(a[1],b[1],f),mix(a[3],b[3],f)];
    }
    for(let j=0;j<n;j++) for(const sign of sides){
      const t=.618+.318*(j+(sign>0 ? .5 : 0))/n;
      const [d,r]=contour(sign>0 ? fixed : moving,t);
      const mid=d+sign*r*.671;
      const height=sign*r*(.54+rand()*.39)*(crab && crusher && j===2 ? 1.56 : 1);
      const root=at(t,mid), end=at(t-sign*.006,mid+height);
      const radius=Math.min(.015,.156*width,.184*len/n)*(crab ? .66+.60*rand() : 1);
      const bone=crab ? pearl : pearl.clone().lerp(joint,.27*rand());
      const color=crab ? nail : sun;
      if (crusher && !norway) {
        tube([node(root,radius,radius,color),node(root.clone().lerp(end,.642),radius*.82,radius*.93,bone),
          node(end,radius*.384,radius*.391,bone)],13,4,dir);
      } else spine(root,end,radius,color,bone);
    }
    if (norway) {
      for (const row of [-1,0,1]) {
        const count = row===0 ? 11 : 14;
        for(let i=0;i<count;i++) {
          const t=.083+(.506+.069*row)*i/count;
          const [d,r]=contour(fixed,t);
          const strength=.18+.14*rand();
          const v=row===0 ? -.81 : row*.61, z=row===0 ? -.39 : .76;
          const root=at(t,d+r*v*.78,s*r*z*.78);
          const point=at(t+.008+.008*rand(),d+(r+strength)*v,s*(r+strength)*z);
          spine(root,point,width*(.102+.078*rand()),sun,nail);
        }
      }
      // Pale paired hinge shields over the wrist membrane.
      for (const sign of sides) {
        const c=at(.019,.018,sign*.521);
        oval(c,V(.022,.006,.022),pearl,22,11,(p,d)=>pearl.clone().lerp(dark,
          .53*bell(d.x/.82)*bell(d.z/.88)));
      }
    }
    for(let i=0;i<28;i++) {
      const t=.61+.32*rand();
      const [d,r]=contour(fixed,t);
      const sideOffset=(rand()-.5)*.56*r;
      hair(at(t,d+.67*r,sideOffset),at(t+.023,d+r*1.32,sideOffset*2),width*.012,sun);
    }
  }

  function abdomen() {
    const cuts=[0,.141,.292,.44,.6,.764,1];
    const point = t=>V(mix(rear,tail,t),line(t)+.004,0);
    for(let k=0;k<6;k++) {
      const a=cuts[k], b=cuts[k+1];
      surface(116,34,emit(point(b+.01),dark),emit(point(a-.014),dark),(u,angle)=>{
        const c=Math.cos(angle), s=Math.sin(angle);
        const t=mix(b+.011,a-.014,u);
        const taper=1-(shrimp ? .604 : .423)*t;
        const r=.847+.099*ramp(0,.12,u)-.129*ramp(.61,1,u)+.029*bell((u-.172)/.063);
        const skirt=bell((c+.493)/.253)*Math.sin(Math.PI*u)**.72;
        const plate=bell((c-.092)/.062);
        const line=bell((u-.221)/.041);
        const p=point(t);
        if (shrimp) {
          const crest = k===2 ? bell((c-1)/.088)*bell((u-.126)/.174) : 0;
          // Pleura overlap in both directions from the second segment.
          const pleuron = bell((c+.43)/.414);
          const wing = k===1 ? .026*(1-2*u) : .008*(1-u);
          p.x-=.016*crest+wing*pleuron;
          if (k===0) p.x+=.029*ramp(.23,-.51,c)*ramp(.40,.99,u);
          p.y+=.009*crest;
          p.z+=s*pleuron*(k===1 ? .009 : .0025);
        }
        p.x-=.014*skirt+.008*plate;
        p.y+=depth*taper*r*(c-.316*skirt);
        p.z+=breadth*taper*r*s*(1-.082*c+.063*plate);
        const grain=noise(p,158)-.5;
        p.z+=.00116*s*grain;
        p.y+=.00116*c*grain;
        const belly=ramp(-.508,-.849,c);
        const c0=shell.clone().lerp(dark,(shrimp ? .23 : .75)*ramp(.66,.987,u));
        c0.lerp(sun,.61*bell((u-.14)/.061)+.21*plate);
        c0.lerp(pearl,.58*belly);
        c0.lerp(joint,.75*bell((u-.053)/.04)+.22*skirt);
        if (shrimp) {
          const transparent = .37*bell((c-.391)/.29)*bell((u-.589)/.355);
          c0.lerp(pearl,transparent+.11).lerp(joint,.36*bell((c-.97)/.17));
          c0.lerp(dark,.66*bell((u-.134)/.083)*bell((c-.825)/.078));
          c0.lerp(pearl,.62*bell((u-.017)/.028));
        }
        const color=pigment(p,c0,shrimp ? .29 : .81,shrimp ? .23 : .94);
        color.multiplyScalar(.97-.22*line-.23*belly+.13*grain);
        emit(p,color);
      });
    }
    for (let i=-2;i<=2;i++) {
      const a=Math.abs(i), w=shrimp ? .023 : .042;
      const x=-.506+(shrimp ? .009 : .016)*a, z=i*w*(shrimp ? 1.09 : 1.325);
      function position(t,d,vertical=0) {
        const shape=(.41+.628*Math.sin(t*Math.PI*.779))*Math.sqrt(1-ramp(.826,1,t));
        const y=line(1)+(shrimp ? -.062 : -.039)*t+.013*(1-a)-.012*Math.sin(t*Math.PI);
        const rib=Math.max(0,Math.cos(d*19))**5;
        return V(mix(tail+.035,x,t)+d*w*.247*i*shape,
          y+w*shape*(vertical*(.17+.045*rib)+.081*(1-d*d)),
          z*(.116+.884*t)+d*w*shape);
      }
      const base=position(0,0);
      base.y-=w*.41*.081;
      base.x+=.005;
      surface(52,41,emit(base,joint),emit(position(1,0),pearl),(f,angle)=>{
        const t=f*.989, d=-Math.sin(angle);
        const p=position(t,d,Math.cos(angle));
        const stripe=Math.max(0,Math.cos(d*19))**5;
        const c=shell.clone().lerp(sun,stripe*.43).lerp(joint,.91*ramp(.591,.94,t));
        c.lerp(pearl,.49*ramp(.932,.99,t)+.29*ramp(.94,1,Math.abs(d)));
        if (shrimp) {
          c.lerp(joint,.84*bell(d/.46)).lerp(pearl,.67*ramp(.43,.97,Math.abs(d)));
          c.lerp(pearl,.42*ramp(.79,.98,t));
        }
        const color=pigment(p,c,.45,.39);
        if (a===2) color.multiplyScalar(1-.32*bell((t-.651)/.023));
        emit(p,color);
      });
      for(let j=0;j<72;j++){
        const arc=(j+.33)/72*Math.PI;
        const t=.82+.174*Math.sin(arc), d=.956*Math.cos(arc);
        const start=position(t,d);
        const end=start.clone().add(V(-.007-.008*rand(),-.002,.008*(d+.26*i)));
        hair(start,end,.00076,pearl.clone().lerp(joint,.65*rand()));
      }
    }
  }
  function paddles(s) {
    for (let k=0;k<5;k++) {
      const t=.092+k*.149, x=rear+(tail-rear)*t;
      const y=line(t)-depth*(1-.49*t)*.697, z=s*breadth*.32;
      const d=shrimp ? .07 : .034;
      const root=V(x,y+.018,z*.632), bend=V(x+(shrimp ? -.016 : .003),y-d*.412,z*1.293);
      const base=root.clone().lerp(bend,.58);
      const stalk=shrimp ? .67 : 1;
      tube([node(root,.015*stalk,.012*stalk,shell),node(base,.012*stalk,.009*stalk,sun),
          node(bend,.008*stalk,.006*stalk,joint)],
        14,8,up,(p,d,a,t,c)=>pigment(p,c,.41,.28));
      for (const l of sides) {
        const q=V(x-(shrimp ? .069 : .035)+l*.021,y-d,z*(1.48+.183*l));
        tube([node(bend,.008*stalk,.008*stalk,joint),
          node(bend.clone().lerp(q,.461),.011*stalk,.005*stalk,sun),node(q,0,0,pearl)],11,8);
        for(let j=0;j<11;j++) {
          const base=bend.clone().lerp(q,(j+.73)/12);
          const end=base.clone().add(V(-.018,-.004,.011*l));
          hair(base,end,shrimp ? .0006 : .00092,sun);
        }
      }
    }
  }

  function head(s) {
    const center=V(nose+.023,h+depth*.117+.025,breadth*(shrimp ? 1.023 : .677)*s);
    const radius=norway ? .028 : .022;
    tube([node(V(nose-.036,h+.024,s*.024),radius*1.2,radius,shell),
      node(center.clone().add(V(-.016,-.009,-s*.006)),radius*.889,radius*.938,joint),
      node(center,radius*.82,radius*.734,dark)],24,8,up,(p,d,a,t,c)=>pigment(p,c,.52,.38));
    cornea(center,radius);
    // Broad peduncle, then many fine rings along the flagellum.
    const len=lobster ? .815 : norway ? .986 : 1.365;
    const wh=shrimp ? .415 : .734;
    const feeler=t=>V(nose+len*t,h+depth*.094-.043+.432*t-.271*t*t+.065*s*t**3,
      s*(.071+.351*t-.052*t*t+.084*s*t*t+.012*Math.sin(t*4)));
    const base=V(nose-.083,h-.036,s*.044);
    const elbow=feeler(.085);
    const baseColor=shrimp ? joint : shell;
    const w=shrimp ? .63 : 1;
    tube([node(base,.019*w,.023*w,baseColor),node(feeler(0),.021*w,.022*w,shrimp ? joint : sun),
      node(feeler(.041),.016*w,.017*w,joint),node(elbow,.009*w,.009*w,dark)],18,8,
      up,(p,o,a,t,c)=>pigment(p,c,.72,.211));
    const whip=[.061,.139,.296,.513,.749,.859,.969,1].map(t=>{
      const r=wh*(.0055*(1-t)**1.352+.00081);
      return node(feeler(t),r,r,t>.67 ? sun : joint);
    });
    tube(whip,10,68,up,(p,o,a,t,c)=>{
      const seam=.5+.5*Math.cos(109*t*tau);
      p.addScaledVector(o,.063*seam);
      return c.clone().lerp(dark,.29*(1-seam)**3).lerp(pearl,.098*seam);
    });
    if (shrimp) {
      // Paired blade-like antennal scales with a reinforced outer margin.
      const x=nose-.029;
      const scale=t=>V(x+.197*t,h-.006+.017*t,s*(.032+.035*t));
      const path=[0,.19,.41,.69,.87,.95,1].map(t=>{
        const w=.021*(.52+.48*Math.sin(t*Math.PI))*(1-ramp(.88,1,t));
        return node(scale(t),w,.254*w,t<.22 ? joint : sun);
      });
      tube(path,16,5,up,(p,o,a,t,c)=>{
        const keel = bell((s*Math.sin(a)-.79)/.22);
        p.y+=.0021*keel;
        return c.clone().lerp(pearl,.47+.21*Math.cos(7*a)).lerp(joint,keel);
      });
      for(let i=0;i<18;i++){
        const t=.22+.036*i;
        const base=scale(t).add(V(0,0,-s*.012));
        hair(base,base.clone().add(V(.016,.001,-s*.019)),.00063,pearl);
      }
    }
    const fork=V(nose+.111,h+.021,s*.052);
    tube([node(V(nose-.041,h+.009,s*.013),.016,.014,shell),
      node(V(nose+.046,h+.008,s*.031),.012,.009,sun),node(fork,.005,.006,joint)],14,12);
    for(const l of sides) {
      tube([node(fork,.005,.006,sun),node(V(nose+.184,h+.036+l*.017,s*(.07+.021*l)),.003,.003,joint),
        node(V(nose+.309,h+.041+l*.059,s*(.113+.057*l)),0,0,pearl)],8,36,up,
        (p,o,a,t,c)=>c.clone().multiplyScalar(.82+.16*Math.sin(t*99)));
    }
    // Three overlapping pairs of mouthparts with an inward-facing fringe.
    for(let i=0;i<3;i++) {
      const x=nose-.022*i;
      const base=V(x-.071,h-.053,s*.036);
      const bend=V(x+.028,h-.082,s*(.042+.009*i));
      const tip=V(x+.108,h-.049+.011*i,s*.027);
      tube([node(base,.016,.015,shell),node(bend,.013,.009,pearl),
        node(bend.clone().lerp(tip,.591),.007,.005,joint),node(tip,0,0,pearl)],12,7);
      for(let j=0;j<13;j++) {
        const a=bend.clone().lerp(tip,(j+.49)/14);
        hair(a,a.clone().add(V(.015,.014+rand()*.006,-s*.018)),.001,pearl);
      }
    }
  }
  if(crab) {
    crabShield();
    for (const s of sides) {
      crabFace(s);
      claw(s);
      for(let k=0;k<4;k++) walking(s,k);
    }
  } else {
    thorax();
    abdomen();
    for (const s of sides) {
      paddles(s);
      head(s);
      if (!shrimp) claw(s);
      for(let k=0;k<(shrimp ? 5 : 4);k++) walking(s,k);
    }
  }
  // specimen assembly
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vert,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  const group = new T.Group();
  group.name = id;
  group.userData.size = size;
  group.add(new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true, side:T.DoubleSide, roughness: crab ? .504 : shrimp ? .341 : .395
  })));
  return group;
}
