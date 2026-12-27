// Both lighting spaces use +Y for overhead light. The caller applies
// cavity shading and illumination along with the platelet response.
export const wetGLSL=`
vec3 wetReflection(Finish f,vec3 n,vec3 v,vec3 key){
 // Keep the cornea's existing catchlight and the dark pupil beneath it.
 float clearFilm=(1.-smoothstep(.43,.9,f.wet))*(1.-smoothstep(.19,.55,f.rough));
 vec3 ray=reflect(-v,n);
 // The sky seen through the water occupies a cone about the vertical.
 // Rough surfaces broaden its boundary and reflect less of its radiance.
 float blur=.04+.72*f.rough;
 float sky=smoothstep(.66-blur,.66+blur,ray.y);
 float edge=1.-clamp(dot(n,v),0.,1.);
 float edge2=edge*edge;
 float film=.006+.005*f.silk+.145*edge2*edge2*edge;
 // Stretch the reflected light along the animal's longitudinal axis on
 // silvery scales. Leave the central glint to the direct lighting pass.
 float along=dot(ray-key,skinX);
 float alignment=dot(ray,key);
 float band=smoothstep(.72,.98,alignment+.33*f.silk*along*along);
 band*=1.-smoothstep(.91,1.,alignment);
 vec3 windowLight=vec3(.51,.79,.92)*film+vec3(.74,.95,1.)*(.034*f.silk*band);
 return windowLight*(sky*clearFilm);
}
`

// Insert after the triplanar lookup and tissue masks in textureSkin.
export const wetBody=`
 // The high edges of scales catch a narrower highlight than the grooves.
 // Keep this modulation off the smooth lenses and transparent fin webs.
 float relief=clamp(6.*(texel.g-.5),-1.,1.)*tissueMix.x*(1.-f.wet);
 float filmRough=max(.137,f.rough-.042*relief);
 // Broaden the highlight as normal variation becomes too fine to resolve.
 vec3 filmSlope=fwidth(n);
 f.rough=sqrt(filmRough*filmRough+min(.044,.10*dot(filmSlope,filmSlope)));
 f.rough=min(1.,f.rough);
 f.silk=min(1.,f.silk*(1.+.22*relief));
`
