// Reuse the water shader's mipmapped field. Oblique cuts through station
// space keep the patina continuous between plates, rails and fittings.
const finish=/* glsl */`
  vec3 q=rockLocal;
  vec2 plate=q.xy+vec2(.38,.87)*q.z;
  vec2 deck=q.xz+vec2(-.72,.59)*q.y;
  float stain=texture2D(field,.057*plate).r-.5;
  vec2 bloom=texture2D(field,.338*deck+vec2(.072,-.046)*stain).rb-.5;
  vec2 scale=texture2D(field,1.43*plate+.083*bloom.x).rb-.5;
  vec2 sand=texture2D(field,3.67*(q.yz+vec2(.88,-.61)*q.x)).rb-.5;
  vec2 run=vec2(q.x+.49*q.z+.045*stain,q.y);
  float streak=texture2D(field,run*vec2(2.84,.136)).r-.5;

  // Ragged boundaries between old paint and raised oxide. Dark pitting
  // interrupts the crust, leaving narrow, brighter exposed margins.
  float wall=1.-smoothstep(.28,.79,abs(n.y));
  float wash=wall*streak;
  float crust=stain+.78*bloom.x+.47*scale.x+.32*sand.x+.78*wash;
  float rust=smoothstep(.023,.146,crust);
  float rimOxide=1.-smoothstep(.012,.080,abs(crust-.078));
  float pit=smoothstep(.17,.31,-scale.y-.63*sand.y-.34*bloom.y);
  float fleck=smoothstep(.18,.36,bloom.y+.54*scale.y+.47*sand.y);
  float silt=smoothstep(.41,.95,n.y)*smoothstep(-.29,.24,bloom.x-.69*stain+.56*scale.x);
  // Contact darkening on decks just below the surviving equipment.
  // Use the same stations as the gear, so the pools of shadow follow
  // the list and trim of the wreck, including its high bridge deck.
  if(n.y>.25&&q.y>2.1&&q.y<4.49){
    float seat=2.;
    vec2 a=vec2(q.x,abs(q.z));
    if(q.x<14.8){
      vec2 h=vec2(min(abs(q.x-4.58),abs(q.x-10.73)),a.y);
      vec2 w=vec2(min(abs(q.x-2.24),abs(q.x-8.24)),a.y);
      seat=min(length(max(h-vec2(1.45,1.23),0.)),length(max(w-vec2(.46,.78),0.)));
      seat=max(seat,9.*max(0.,q.y-(3.45-.066*q.x)));
    }else if(q.x<18.29){
      seat=min(length(q.xz-vec2(16.23,0.))-.28,length(q.xz-vec2(15.93,-1.07))-.18);
      seat=min(seat,min(abs(q.x-15.35),abs(a.y-1.78))-.01);
      seat=max(seat,10.*abs(q.y-4.44));
    }else if(q.x<31.24){
      seat=min(length(q.xz-vec2(22.5,0.))-1.13, q.x-18.27);
      // Deckhouse sills and ventilator shoe on the raised afterdeck.
      vec2 sill=abs(q.xz-vec2(19.955,0.))-vec2(1.335,1.86);
      float sillEdge=length(max(sill,0.))+min(max(sill.x,sill.y),0.);
      seat=min(seat,abs(sillEdge)*1.68);
      seat=min(seat,length(q.xz-vec2(24.57,1.42))-.14);
      seat=min(seat,length(max(abs(q.xz-vec2(26.1,0.))-vec2(1.72,.92),0.)));
      seat=min(seat,length(max(abs(q.xz-vec2(28.6,0.))-vec2(.57,.31),0.)));
      seat=max(seat,10.*max(0.,q.y-3.75));
    }else{
      seat=length(max(abs(q.xz-vec2(33.85,0.))-vec2(.5,.72),0.));
      seat=max(seat,10.*max(0.,q.y-2.66));
    }
    ao*=1.-.64*(1.-smoothstep(-.08,.46,seat))*smoothstep(.25,.8,n.y);
  }
  float grime=1.-smoothstep(-2.87,-1.54,q.y+.58*crust);
  float value=dot(base,vec3(.27,.61,.12));
  float exposed=smoothstep(.01,.056,value)*(1.-.65*smoothstep(.22,.48,value));
  vec3 oxide=mix(vec3(.115,.047,.025),vec3(.282,.11,.038),smoothstep(.04,.44,crust));
  base=mix(base,oxide,.66*rust*exposed);
  base=mix(base,vec3(.324,.169,.068),exposed*(.27*rimOxide+.42*fleck));
  base=mix(base,vec3(.243,.205,.147),exposed*silt*(.48+.23*grime));
  base*=max(.29,1.+.62*stain+.52*scale.x+.54*sand.y+.71*wash-.23*grime);
  ao*=1.-.47*pit;
  // Slightly raised laps and staggered seams on surviving shell plates.
  if(wall>.5&&q.y<2.1&&q.y>-1.76&&q.x>0.&&q.x<35.&&abs(q.z)<3.12){
    float ring=q.y+.15-.00185*(q.x-22.)*(q.x-22.);
    vec2 cell=vec2(q.x+mod(floor(ring),2.)*1.85,ring);
    vec2 seam=abs(fract(cell/vec2(3.7,1.)+.5)-.5)*vec2(3.7,1.);
    float dJoint=min(seam.x,seam.y);
    float lap=1.-smoothstep(.002,.013,dJoint);
    float rim=1.-smoothstep(.001,.008,abs(dJoint-.014));
    ao*=1.-.4*wall*lap;
    base*=1.+.13*wall*rim;
  }
  shine=.036-.021*rust-.012*silt;

  // Derive the tangent slope of millimetre-scale pits and flakes in
  // world space, even on the backs of plates without a UV unwrap.
  float relief=(.0016*rust+.00068*rimOxide-.0013*pit+.0012*sand.x+.00039*sand.y)*(1.-.48*silt);
  vec3 dx=dFdx(P),dy=dFdy(P);
  vec3 u=cross(dy,n),v=cross(n,dx);
  float area=dot(dx,u);
  vec3 slope=(dFdx(relief)*u+dFdy(relief)*v)*sign(area)/max(abs(area),1e-12);
  n=normalize(n-slope*inversesqrt(1.+2.9*dot(slope,slope)));
`

export function weather(material){
 material.name='Masfjord · immersed steel and timber'
 material.customProgramCacheKey=()=>'masfjord-patina'
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('rockLocal=P;', 'rockLocal=position;')
  // Replace the generic grit in mode zero, keeping the shared lighting,
  // torch, beam extinction and weather uniforms unchanged.
  shader.fragmentShader=shader.fragmentShader.replace(/vec2 local=vec2\(P\.x[\s\S]*?shine=\.033;/,finish)
 }
 return material
}
