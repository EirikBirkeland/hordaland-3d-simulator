import * as T from '../../../vendor/three/three.module.js'
import {strata,rockFaces} from './strata.js'
import {meadow,cliffFace} from './surfaceMaps.js'
import {woodland,woodlandWidth} from './woodland.js'

// Keep the colour, light, fog, clipping and shadow paths of Three's standard
// material. Only the surface finish is projected, so neighbouring meshes
// line up without a UV seam at the joins or stretched grain on a cliff.
const position = `
  vec4 bedPoint = vec4(transformed,1.0);
  #ifdef USE_BATCHING
    bedPoint = batchingMatrix * bedPoint;
  #endif
  #ifdef USE_INSTANCING
    bedPoint = instanceMatrix * bedPoint;
  #endif
  vBedPoint = (modelMatrix * bedPoint).xyz;
`

const finish = `
  // Match the strike and dip in palette.js and the submerged outcrops.
  const mat3 beds = mat3(.450,0.,.893, .405,.891,-.204, -.796,.454,.401);
  vec3 bedN = inverseTransformDirection(normal,viewMatrix);
  vec3 p = vBedPoint * beds;
  vec3 n = bedN * beds;
  vec3 w = pow2(pow2(n));
  w /= dot(w,vec3(1.));

  // The widest folds still read from across the fjord. Two oblique
  // sections resolve the bedding as either cut turns edge-on. Drainage
  // tracks gravity, crossing both sets of tilted strata.
  float land = smoothstep(0.,.68,vBedPoint.y);
  const mat2 wind = mat2(.8,.6,-.6,.8);
  vec2 turf = wind * vBedPoint.xz;
  vec2 joints = turf*vec2(.00276,.0021) + vBedPoint.y*vec2(.00008,.0019);
  vec4 ravine = texture2D(jointFace,joints,-.28) - .5;
  float drainage = texture2D(sward,turf/393.).a - .485;
  vec2 cutA = p.xy + p.z*vec2(.41,.22);
  vec2 cutB = p.zy - p.x*vec2(.41,.14);
  vec4 ridge = texture2D(stoneFaces,cutA/359. + drainage*vec2(.033,.012)) - .5;
  vec4 bench = texture2D(stoneFaces,cutB/98. + ridge.ar*vec2(.16,.046)) - .5;
  vec4 coarse = texture2D(stoneFaces,cutA/17.7 + land*bench.ar*vec2(.18,.054)) - .5;
  vec4 stain = texture2D(stoneFaces,cutB/8.3 + land*ridge.ra*vec2(.21,.14)) - .5;
  float along = smoothstep(.03,.50,abs(n.z-.41*n.x-.22*n.y));
  float across = smoothstep(.03,.50,abs(n.x+.41*n.z+.14*n.y));
  float shelf = land*(along*ridge.r + across*bench.r);
  float ledge = along*coarse.r + across*stain.r;
  vec3 grainP = p / 3.6 + vec3(coarse.a,stain.a,coarse.r) * vec3(.073,.025,.038);
  vec4 xFace = texture2D(map,grainP.zy) - .5;
  vec4 yFace = texture2D(map,grainP.xz + vec2(.23,.79)) - .5;
  vec4 zFace = texture2D(map,grainP.xy + vec2(.39,.16)) - .5;
  vec4 grain = xFace*w.x + yFace*w.y + zFace*w.z;

  // Tussocks and individual blades have their own colour and relief.
  // Use the green component relative to both red and blue so that the
  // transition survives baked shadows and patches of straw-coloured grass.
  vec4 clumps = texture2D(sward,turf/39.7 + vec2(drainage,ridge.a)*.099) - .5;
  vec4 blades = texture2D(sward,vBedPoint.xz/4.6 + clumps.ar*.063) - .5;
  float leaf = 1. - dot(diffuseColor.rb,vec2(.75,.25))/max(.01,diffuseColor.g);
  float soil = .76*clumps.a + .57*blades.a + .49*drainage - .36*shelf;
  float margin = smoothstep(.01,.16,leaf)*(.28*soil-.14*ledge);
  float saltLine = smoothstep(1.,2.8,vBedPoint.y);
  float heath = smoothstep(.058,.30,leaf+margin)*saltLine;
  float fringe = heath - smoothstep(.058,.30,leaf)*saltLine;
  float rock = 1. - heath;
  float bluff = rock * (1. - smoothstep(.32,.91,bedN.y));
  float chute = smoothstep(.16,.48,-drainage-.37*bench.a-.19*stain.a);
  float minerals = .62*grain.a + .41*coarse.a - .32*stain.a + .29*land*ridge.a;
  float scarp = land*(1.-smoothstep(.55,.95,bedN.y))*(.27+.73*smoothstep(3.,32.,vBedPoint.y));
  float stoneLight = 1.52*grain.r + 1.21*ledge + (.81+1.15*scarp)*shelf;
  stoneLight += scarp*(1.29*ravine.r+.48*ravine.a);
  float grassLight = 1.65*blades.r + .92*clumps.r + .64*soil + .39*shelf;
  float lightness = mix(stoneLight,grassLight,heath);
  diffuseColor.rgb *= clamp(1.+lightness,.24,1.87)*(1.-(.24+.34*land*chute)*bluff);
  diffuseColor.rgb *= 1. + vec3(.49,.07,-.35)*minerals*rock;
  diffuseColor.rgb *= 1. - vec3(.46,.15,.91)*fringe;
  // The driest, sunward clumps go to seed. A floor of cooler moss and
  // leaf litter remains under the trees when the 3D grasses recede.
  float straw = smoothstep(.18,.51,.64*clumps.a-.73*drainage+.49*blades.r+.14*bedN.z);
  diffuseColor.rgb *= 1. + vec3(.51,.04,.19)*heath*straw;
  float canopy = texture2D(woodland,vBedPoint.xz / ${woodlandWidth}.0 + .5).r;
  diffuseColor.rgb *= 1. - vec3(.82,.76,.55)*land*canopy;

  // Lichen freckles the open faces. Moss takes hold on the shelves and
  // down damp clefts above the salt line. Keep the baked crevice shadows.
  float growth = rock * smoothstep(1.05,2.15,vBedPoint.y+.58*stain.a);
  // Avoid thresholding individual lichen patches once several share a pixel.
  growth *= 1.-smoothstep(.15,1.75,length(fwidth(vBedPoint)));
  float patchiness = .74*coarse.a + .81*stain.a + .45*grain.a + .36*bench.a - .29*shelf;
  float moss = growth*smoothstep(.29,.48,patchiness+.23*bedN.y-.31*ledge);
  float lichen = growth*smoothstep(.30,.46,-patchiness+.63*grain.r);
  diffuseColor.rgb *= 1. + vec3(.58,.63,.47)*lichen;
  diffuseColor.rgb *= 1. - vec3(.54,.37,.81)*moss;

  // Wave splash leaves pale flecks just over the darker intertidal band.
  // Break up the transition at both the weathering and grain scales.
  float splash = vBedPoint.y - .45*coarse.a - .63*stain.r - .46*grain.r;
  float salt = 1. - smoothstep(.02,.20,abs(splash - .97));
  diffuseColor.rgb += vec3(.065,.062,.052)*salt*smoothstep(.07,.29,grain.a+.4*coarse.a);
  float damp = 1. - smoothstep(.51,1.02,splash);
  float shower = stoneRain * clamp(.61+.26*bedN.y-.48*minerals,.27,1.);
  float wet = max(damp,shower);
  diffuseColor.rgb *= 1. - vec3(.185,.145,.105)*wet - vec3(.10,.08,.14)*damp;
  float gloss = wet * (1. - .64*(heath+moss));
  roughnessFactor = clamp(roughnessFactor + .08*heath - .18*grain.r - .51*gloss,.24,1.);

  // GB store signed slopes in texture space. Blend the three surface
  // gradients after projecting them onto the actual terrain tangent plane.
  vec3 slope = vec3(0.,xFace.b,xFace.g)*w.x +
               vec3(yFace.g,0.,yFace.b)*w.y +
               vec3(zFace.g,zFace.b,0.)*w.z;
  vec2 aGrade = coarse.gb + land*ridge.gb*2.1;
  vec2 bGrade = stain.gb + land*bench.gb*1.92;
  slope += along*vec3(aGrade,dot(aGrade,vec2(.41,.22)))
         + across*vec3(-dot(bGrade,vec2(.41,.14)),bGrade.yx);
  vec2 tuft = .93*blades.gb + .74*(clumps.gb*wind);
  vec2 fault = (ravine.gb*vec2(.87,.66))*wind;
  vec3 detail = rock*scarp*vec3(fault.x,dot(ravine.gb,vec2(.026,.62)),fault.y);
  detail += heath*vec3(tuft.x,0.,tuft.y);
  detail -= bedN*dot(bedN,detail);
  slope -= n*dot(n,slope);
  detail += rock*(beds*slope);
  normal = transformDirection(bedN + detail*(1.33-.37*gloss),viewMatrix);
`

export function stoneMaterial(){
  const material = new T.MeshStandardMaterial({
    name: 'Duesund bedrock', vertexColors: true, roughness: .86, map: strata()
  })
  material.userData.rain = {value: 0}
  // The coast releases textures attached directly to the material.
  material.stoneFaces = rockFaces()
  material.sward = meadow()
  material.jointFace = cliffFace()
  material.woodland = woodland(material)
  material.customProgramCacheKey = () => 'duesund-bedrock'
  material.onBeforeCompile = shader => {
    shader.uniforms.stoneRain = material.userData.rain
    shader.uniforms.stoneFaces = {value:material.stoneFaces}
    shader.uniforms.sward = {value:material.sward}
    shader.uniforms.jointFace = {value:material.jointFace}
    shader.uniforms.woodland = {value:material.woodland}
    shader.vertexShader = 'varying vec3 vBedPoint;\n' + shader.vertexShader
      .replace('#include <project_vertex>', '#include <project_vertex>\n'+position)
    shader.fragmentShader = 'varying vec3 vBedPoint;\nuniform float stoneRain;\nuniform sampler2D stoneFaces,sward,woodland,jointFace;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', '')
      .replace('#include <normal_fragment_maps>', finish)
  }
  return material
}
