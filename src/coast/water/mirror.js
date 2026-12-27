// Leave a margin for waves that bend the reflected ray outside the frame.
const overscan=1.24

export function mirrorCamera(source,destination,vp){
 source.updateWorldMatrix(true,false)
 const {position,quaternion:q,scale,projectionMatrix:projection}=destination
 source.matrixWorld.decompose(position,q,scale)
 scale.set(1,1,1)
 // Reflect both the world Y axis and the camera's local Y axis to preserve
 // handedness, including when the viewer rolls or looks straight down.
 position.y=-Math.max(.02,position.y)
 q.set(-q.x,q.y,-q.z,q.w)
 destination.layers.mask=source.layers.mask
 destination.near=source.near
 destination.far=source.far
 destination.aspect=source.aspect
 destination.zoom=source.zoom/overscan
 destination.fov=source.fov
 destination.updateMatrixWorld()
 destination.updateProjectionMatrix()

 // World height in eye coordinates is the second row of camera-to-world.
 // Map height zero to the near plane (clip.z + clip.w == 0). The highest
 // far corner limits the scale so the whole air side survives clipping.
 const m=destination.matrixWorld.elements,p=projection.elements
 const top=Math.abs(m[1])/p[0]+Math.abs(m[5])/p[5]-m[9]+m[13]/destination.far
 // A view entirely above the water has no corresponding reflected rays.
 // Keep the projection invertible there and at the waterline.
 const factor=2/Math.max(.1,top)
 p[2]=factor*m[1]
 p[6]=factor*m[5]
 p[10]=factor*m[9]+1
 p[14]=factor*m[13]
 destination.projectionMatrixInverse.copy(projection).invert()
 vp.multiplyMatrices(projection,destination.matrixWorldInverse)
}

export const mirrorGLSL=`
vec3 coastMirror(vec3 hit,vec3 d,vec3 n,float width,float bottom,float gust,float air){
 vec3 flatRay=vec3(d.x,abs(d.y),d.z);
 vec3 bend=reflect(d,n)-flatRay;
 // Allow nearby crests a little vertical parallax. At grazing incidence
 // steep downward reflections would run into the next wave. Compress
 // their angular spread so they still read from above the horizon.
 bend.y+=2.*hit.y/(8.+length(hit-cameraPosition));
 // At a low angle the visible facets face the viewer. Let those show
 // more sky, while the opposite facets stay above the next wave.
 float grazing=1.-smoothstep(.06,.43,flatRay.y);
 float spread=.78*flatRay.y+.12*smoothstep(0.,.073,bend.y);
 bend*=spread*inversesqrt(max(1e-8,spread*spread+dot(bend,bend)));
 float rough=gust*grazing;
 bend.y+=.018*rough*smoothstep(.12,2.6,width);
 // A reflected hull or rock only a few centimetres from the ray's
 // crossing cannot move far in the mirror. Pin its wet edge in place.
 float freeWater=smoothstep(.014,.35,bottom);
 bend*=.11+.89*freeWater;
 vec4 ray=mirrorVP*vec4(flatRay+bend,0.);
 vec2 uv=.5+.5*ray.xy/max(.001,ray.w);
 // Only the largest excursions can exhaust the margin. Ease those rays
 // back towards the undisturbed reflection to avoid edge streaks.
 vec2 base=.5+(uvView-.5+.5*projectionShift)*vec2(1.,-1.)/${overscan};
 vec2 edge=abs(uv-.5);
 float valid=smoothstep(.001,.08,ray.w)*(1.-smoothstep(.45,.5,max(edge.x,edge.y)));
 uv=mix(base,uv,valid);
 float lod=min(4.1,log2(1.+width*6.)+.52*weatherWind+.36*gust);
 vec3 reflection=textureLod(mirror,uv,lod).rgb;
 // The angular spread below one pixel scatters the sky into the dark
 // reflection of the hills. The moving wind lanes control its strength.
 vec3 sky=mix(coastZenith,coastHaze,.11);
 float scatter=freeWater*air*(.085*gust+.24*rough);
 reflection=mix(reflection,sky,scatter);
 float clear=(1.-weatherCover)*air;
 return reflection*mix(vec3(1.),vec3(.76,.90,1.),clear)*(.64+.36*freeWater);
}
`
