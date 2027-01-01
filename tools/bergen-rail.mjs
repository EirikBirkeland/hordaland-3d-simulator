// Preserve the local Bybanen survey across imports of the upstream city.
// Bergen kommune Ortofoto 2022, compared with the September 2024 road
// panorama EV00039_S78D1_m00603 at Fjøsangerveien 24. Z is grid south in m.
// Stations, check rails and junctions retain their own surface rules.
export function railSurfaces(source){
 function change(from,to){
  const first=source.indexOf(from)
  if(first<0||first!==source.lastIndexOf(from))throw Error('Review Bergen track survey at '+from)
  source=source.replace(from,()=>to)
 }
 // Centre. Turf up to the zebra crossing, then buff paving across the bridge.
 change('line === 2 && Z2 > -368 || Z2 > 482 ? "ballast"','line === 2 && Z2 > -368 ? "ballast"')
 change('between3(Z2, 6, 205) || between3(Z2, 295, 356) ? "grass"','between3(Z2, 6, 236) ? "grass"')
 // Danmarks plass. Street setts lead to the platform. The surface past
 // the platforms is also paved, up to the adjoining Inndalsveien tile.
 change('isStop || bridge ? "slab" : line === 1 && between4(Z2, 675, 1428) ? "grass" : "ballast"',
        'isStop || bridge ? "slab" : line !== 1 ? "ballast" : Z2 < 934 ? "setts" : "slab"')
 change('const paved2 = line === 1 && kind === "grass" && between4(Z2, 1037, 1428);','const paved2 = kind === "slab" || kind === "setts";')
 change('kind: paved2 ? "slab" : kind,','kind,')
 change('r.embedded ? 0.017 : r.kind === "grass" ? 0.046 : 0.087','r.embedded ? 0.017 : 0.087')
 change('["slab", "junction", "grass", "ballast"]) {\n    const map = bedMap3(kind);\n    const bumpScale = { slab: 2e-3, junction: 8e-3, grass: 0.011, ballast: 0.026 }[kind];',
        '["slab", "junction", "setts", "ballast"]) {\n    const map = bedMap3(kind);\n    const bumpScale = { slab: 2e-3, junction: 8e-3, setts: 0.008, ballast: 0.026 }[kind];')
 const start=source.indexOf('} else if (kind === "grass")',source.indexOf('function bedMap3(kind)'))
 const end=source.indexOf('} else {',start)
 if(start<0||end-start>550||end<=start)throw Error('Review Bergen track texture')
 change(source.slice(start,end),`} else if (kind === "setts") {
      // Close courses of warm grey stone. Darker fines and rust collect beside each rail.
      const across = u * 35, row = Math.floor(across), along = v2 * 25 + (row % 2) * 0.5;
      const joint = Math.min(across%1,1-across%1,along%1,1-along%1)+grain5*0.018;
      const variation = Math.sin(row*41.39+Math.floor(along)*17.12);
      const rust = Math.exp(-Math.max(0,d-0.10)*5);
      const edge = joint < 0.043 ? -46 : joint < 0.088 ? 9 : 0;
      g = 148 + variation*14 + grain5*23 + edge;
      col = d<0.104 ? [59,51,45] : [g+14-rust*11,g-rust*25,g-17-rust*30];
    `)
 // Inndalsveien has continuous paving, unlike the grass reservation on Line 2.
 change('? "junction" : z < 1830 ? "ballast" : "grass",','? "junction" : "slab",')
 // Inndalsveien runs directly along a road mesh edge. Sampling only
 // at the steel misses the asphalt crown and its inset painted stripe.
 change('const count = Math.ceil(span / 3.35);',
        'const count = Math.ceil(span / (config.pavedMedian ? 1.25 : 3.35));')
 change('const one = {\n    kind: (x, z, road) => between(z, 2088, 2223)',
        'const one = {\n    pavedMedian: true,\n    kind: (x, z, road) => between(z, 2088, 2223)')
 change('if (config.profile) p.y = config.profile(p.x, p.z, p.y);',
        `if (config.pavedMedian && p.z > 1755 && p.z < 2645) {
      for (const offset of [-1.72, -1.58, -1.43, -1.28, 1.28, 1.43, 1.58, 1.72]) {
        const roadY = ctx.road(p.x + n.x * offset, p.z + n.z * offset);
        if (roadY != null) p.y = Math.max(p.y, roadY + 0.085);
      }
    }
    if (config.profile) p.y = config.profile(p.x, p.z, p.y);`)
 // Sletten to Slettebakken and the Fantoft curve have exposed sleepers.
 change('if (z < 3160 || z > 4027 || between2(z, 3746, 3806)) return "ballast";\n    return "grass";',
        'return z < 3160 || z > 3457 ? "ballast" : "slab";')
 change('z > 4312 ? "junction" : x > 118 ? "ballast" : "grass"','z > 4312 ? "junction" : "ballast"')
 return source
}
