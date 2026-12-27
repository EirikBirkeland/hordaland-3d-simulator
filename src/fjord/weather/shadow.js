import {cloudMapGLSL} from './clouds.js'

// p is the sunlight ray's intersection with the surface in world XZ metres.
export const shadowGLSL=`
${cloudMapGLSL}
float cloudShadow(vec2 p,float t,float cover,float occlusion){
 // The forecast already attenuates direct light. Only broken cover
 // produces extra contrast between adjacent patches of seabed.
 float contrast=cover*(1.-cover)*(1.-.65*occlusion);
 if(contrast<=0.)return 1.;

 // Undo refraction before projecting the ray onto the 680 m cloud layer.
 vec2 horizontal=1.333*sun.xz;
 float height=sqrt(max(.001,1.-dot(horizontal,horizontal)));
 vec3 source=normalize(vec3(horizontal.x,height,horizontal.y));
 vec2 uv=cloudUV(source,t)+p*cloudMetre;
 float mask=cloudOpacity(cloudBase(uv,2.),cover);
 return 1.-contrast*mask;
}
`
