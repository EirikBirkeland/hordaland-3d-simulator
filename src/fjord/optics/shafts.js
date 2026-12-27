// Integrate light along the line of sight. Project each sample back through
// the waves, accounting for nearby occluders in the sunlight depth atlas.
export const shaftsGLSL=`
uniform float rayGain;
float shafts(vec3 dir,float endM){
 // Day falls to .24 at about 55 m. Skip even the wave taps below that.
 float light=rayGain*weatherDirect*(1.-smoothstep(.92,1.,clarity))*smoothstep(.24,.43,day);
 float depth=max(.01,-cameraPosition.y);
 float reach=min(endM,min(19.,depth/max(dir.y,.001)));
 if(reach<=.18||light<=0.)return 0.;
 float mu=clamp(dot(dir,sun),0.,1.);
 float strength=.37*light*day*day;
 float shaftTime=clock*.5;
 vec2 slope=sunSlope();
 vec2 base=swellUV(waveBasis*(cameraPosition.xz+depth*slope),shaftTime);
 vec2 across=waveBasis*(dir.xz-dir.y*slope);

 // The long, nearly parallel bundles subtend a small angle. Keep their
 // contrast even where the wave texture blurs over a long sightline.
 // Fade the angular sample smoothly at the sun and the waterline.
 float separation=length(across);
 vec2 ring=base+.714*across/max(.001,separation);
 vec2 gate=textureLod(field,ring,1.45).rg;
 vec2 caul=textureLod(field,ring*2.17+vec2(.021,-.009)*shaftTime,1.35).ra;
 float sheet=.65*smoothstep(.34,.72,gate.x*.7+caul.x*.43)+.39*gate.y+.42*caul.y;
 sheet*=smoothstep(.02,.19,separation)*smoothstep(1.,9.,reach)*(1.-.62*smoothstep(.30,.89,dir.y));
 if(fullPass<.5)return sheet*(.08+.22*mu)*strength;

 // A single filtered wave sample per step carries both the broad swell
 // and its focused highlights. Shadow comparisons follow the same path.
 const int count=8;
 vec2 delta=across*reach*swellScale;
 float lod=clamp(log2(1.+length(delta)*19.),1.85,3.65);
 vec3 eye=.5+.5*(solar*vec4(cameraPosition,1.)).xyz;
 vec3 path=.5*mat3(solar)*dir*reach;
 float sum=0.;
 for(int i=0;i<count;i++){
  float f=(float(i)+.5)/float(count);
  vec4 wave=textureLod(field,base+f*delta,lod);
  float hot=smoothstep(.464,.668,wave.r)*(.34+1.35*wave.a+1.15*wave.g)+.24*wave.g;
  if(shadowTexel>0.){
   vec3 q=eye+f*path;
   float fade=smoothstep(.4,.49,max(abs(q.x-.5),abs(q.y-.5)));
   hot*=mix(texture(penumbra,q),1.,fade);
  }
  sum+=hot*(1.18-.36*f);
 }
 float phase=.15+.36*smoothstep(-.42,.44,dir.y)+mu*mu*(.57+mu*mu);
 float scatter=sum/float(count)*(.55+1.25*sheet)+.24*sheet*mix(.38,1.,mu);
 float pathWeight=smoothstep(.18,1.5,reach)*reach/(reach+5.5);
 return scatter*strength*phase*pathWeight*(.65+.45*clarity);
}
`
