// Reuse the two filtered samples of the water noise map. Its red channel
// carries broad colour variation (mean .47), blue carries the fine grain.
export const pigmentGLSL=`
vec3 plantPigment(vec3 base,vec3 coord,vec3 blade,vec4 bands,vec4 pore){
 // Fade in from the parent's colour where a finger joins the palm.
 float mapped=smoothstep(.03,.125,blade.y)*smoothstep(.001,.08,blade.z);
 float seed=mix(.55,blade.z,mapped);
 float age=mix(clamp(coord.z,0.,1.),blade.y,mapped);
 float margin=mapped*smoothstep(.69,.99,abs(blade.x));
 float distal=smoothstep(.04,.75,coord.z);
 float cloud=.76*(bands.r-.47)+.46*(pore.r-.47);
 float grain=pore.b-.5;

 // Vary the existing species colours between warmer and more olive
 // blades. Keep the holdfast dark and the thin margins translucent.
 float olive=(seed-.55)*1.95+cloud;
 vec3 tissue=base*(vec3(1.)+vec3(-.16,.29,.11)*olive);
 tissue*=max(.57,.78+.34*distal+.78*cloud+.23*grain+.075*margin);

 // A broken straw-coloured fringe extends farther down older blades.
 float worn=smoothstep(.9,1.04,age+.11*margin+.52*cloud-.14*(seed-.55));
 float wear=worn*(.75-.52*seed);
 tissue=mix(tissue,.64*tissue+vec3(.139,.086,.032),wear);

 // Small islands of lost pigment with russet centres. The mipmaps
 // average the spot signal below threshold when the blade recedes.
 float spot=pore.r+.32*(bands.b-.5)+.36*(bands.r-.47);
 float mature=smoothstep(.26,.9,age)*(.52+.34*margin+.14*worn);
 float rim=smoothstep(.64,.70,spot);
 float core=smoothstep(.69,.77,spot);
 tissue+=vec3(.089,.067,.029)*mature*(rim-core);
 return mix(tissue,tissue*vec3(.61,.38,.42)+vec3(.012,.004,.002),core*mature);
}
`
