import {sandFlatGLSL} from '../terrain/grunnevika.js'

// The opaque pass already includes the diver's haze on the seabed, but
// the wet parts of boats and the intertidal rock use air-side materials.
export const refractGLSL=`
${sandFlatGLSL}
vec3 beneath(vec3 hit,vec3 d,vec3 n,float bottom,float dist,vec3 direct){
 // A little suspended sediment shifts scattered light towards green.
 // Fade out the captured seabed before reaching the dive renderer's limit.
 vec3 deep=tint*weatherAmbient()*mix(vec3(.74,.32,.31),vec3(.18,.114,.23),clarity);
 deep*=.89+.11*weatherDirect+.13*(1.+d.y);
 if(bottom>=clip.y)return deep;
 // Classify the bed, not the moving patch of surface in front of it.
 float cove=grunnevika(hit.xz+d.xz*bottom);
 float depth=bottom*max(0.,-d.y);
 // Photo mode extends geometry, not visibility through the sea. Only
 // Grunnevika's pale flat returns strong bottom light from a distance.
 float reach=mix(1.-smoothstep(43.,96.,dist+bottom),1.-smoothstep(43.,96.,bottom),cove);
 if(reach<=0.)return deep;

 // Infer a local horizontal bed from the undistorted depth. Project the
 // intersection of that plane and the ray bent at the moving interface.
 vec3 ray=refract(d,n,1./1.333);
 float drop=max(.24,-ray.y);
 float path=depth/drop;
 vec3 view=mat3(viewMatrix)*(dist*d+path*ray);
 vec2 shift=.5+.5*(view.xy/(metres*max(.001,-view.z))-projectionShift)-uvView;
 // Bound the angular displacement where the bed estimate is unreliable.
 vec2 uv=uvView+shift/(1.+9.*length(shift*metres));
 vec2 edge=min(uv,1.-uv);
 // At the moving waterline ease out of the displaced sample as the
 // submerged path vanishes. Reuse the colour already read in main.
 float trust=smoothstep(.001,.025,min(edge.x,edge.y))*smoothstep(.005,.055,depth);
 vec3 bed=direct;
 if(trust>0.){
  float z=depthM(uv);
  vec3 probe=cameraPosition+z*viewRay(uv);
  // Reject dry foreground silhouettes, sky and unrelated depth layers.
  // At a discontinuity keep the direct sample instead of smearing the bank.
  float wet=hit.y-probe.y;
  trust*=smoothstep(.005,.055,min(0.,hit.y)-probe.y);
  trust*=1.-smoothstep(.22,.92,abs(wet-depth)/(.18+depth));
  trust*=1.-smoothstep(75.,105.,z);
  bed=mix(direct,textureLod(rendered,uv,0.).rgb,trust);
  path=mix(path,wet/drop,trust);
 }

 // The interface contributes only the path below the waves. Retain the
 // clear end stop of the visibility slider and the colour of wet rock.
 float haze=mix(.28,.067,clarity)*(1.-smoothstep(.95,1.,clarity))/weatherVisibility;
 vec3 transmission=exp(-path*haze*vec3(1.97,1.,1.14));
 // Suspended fines in Grunnevika. Ease through the green shallows
 // into a deeper blue where the floor falls away at the two mouths.
 // A clearer water setting lengthens this transition up to full visibility.
 float fines=1.-smoothstep(.72,1.,clarity);
 float tintWeight=cove*fines;
 // Dark intertidal stone is visible right at the edge. Its contrast
 // falls off quickly below the lip, even looking straight down.
 transmission*=exp(-(1.-cove)*fines*path*mix(1.35,.48,clarity));
 float veil=smoothstep(.43,2.2,depth*mix(1.27,.69,clarity));
 vec3 green=bed*vec3(.195,.56,.51)+day*vec3(.015,.074,.061);
 green=mix(green,day*vec3(.079,.26,.207),.24*smoothstep(18.,100.,dist));
 bed=mix(bed,green,tintWeight);
 transmission*=exp(-tintWeight*(.23*depth+1.4*veil+.80*max(0.,depth-2.)));
 float contact=1.-smoothstep(.008,.16,bottom);
 return mix(deep,bed,reach*transmission)*(1.-.22*contact);
}
`
