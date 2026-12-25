// Shared by the grain field and the light it casts. The same phase, seeds
// and projection preserve the surface when particles turn into solid light.
export const formUniforms = `
uniform vec2 crestFX; // impact age, strength
uniform vec4 act;       // outgoing form, new form, transition, phase
uniform vec4 touchFX;   // closure, release, signed bend, space
uniform vec4 dynamics;  // bass weight, high minus bass, transient, attack
float role(float k){
  return mix(1.-step(.5,abs(act.x-k)),1.-step(.5,abs(act.y-k)),act.z);
}
float stageSeed(){return dissolve<1. ? lastScore.y : score.y;}
float stageTime(){return act.w + stageSeed()*6.283185;}
vec2 silk(float x,float t){
  float body=sin(3.43*x-.68*t+.66*sin(t*.31+4.6*x));
  float y=.225*body+.137*cos(5.3*x+.49*t)+.15*touchFX.z*x;
  float twist=.16+.285*sin(3.71*x+.72*t)+.089*cos(7.2*x-t);
  return vec2(y,twist*(.88+.33*groove.w+.28*dynamics.w));
}
float seaLevel(float x,float t){
  return -.016+.046*cos(4.7*x+t*.38)+.035*sin(9.*x+t*.63)+.061*dynamics.z;
}
float petalCount(){return 5.+floor(stageSeed()*5.);}
`;

// Grain positions in projected stage space. Each new pose reuses the
// particle addresses of the previous one. Do not spawn a second cloud.
export const formVertex = `
vec2 newPosition(float id, vec2 nativePoint, inout float hue, inout float energy,
                 out float weight, out float radius, out float blur) {
  weight=1.; radius=1.; blur=0.;
  if(id<.5) return nativePoint;
  float u=seed.x, v=seed.y, w=seed.z;
  float t=stageTime();
  float fit=min(aspect,1.);
  float kick=dynamics.w;
  float airBurst=dynamics.z;
  float noiseSize=pow(seed.w,5.);
  vec2 q;
  if(id<1.5){
    // Silk. Parallel filaments roll over one another, separating at
    // antinodes and converging at a bright travelling seam.
    float x=2.*u-1.;
    float layer=floor(v*76.)/75.;
    float n=mix(v,layer,.91)-.5;
    float z=sin(n*4.4+1.4*x+.51*t);
    vec2 lift=silk(x,t);
    energy=energyAt(.5+.48*x);
    float y=lift.x+lift.y*sin(3.14*n)+.065*sin(7.8*x-2.9*n+t);
    y+=sin(n*14.+8.*x+t)*(.017+.052*energy)*cos(n*PI);
    y+=.12*kick*cos(x*8.+t)*z;
    q=vec2(x*aspect*1.06, y*(1.+.30*touchFX.w));
    q.y+=n*.042+position.y*(.002+noiseSize*(.03+.064*air));
    q.x+=.055*n*z+.007*position.x;
    weight=(.38+.60*z*z)*(.82+.55*energy);
    radius=.98+.27*z;
    hue=.5+.51*sin(n*4.2+.64*t+x*3.2);
  }else if(id<2.5){
    // Spiral transit. Sparse lanes run continuously from a pupil to the
    // viewer. Separate rows into beads, almost solid at the vanishing point.
    float depth=fract(u+.126*t);
    float trailClass=step(.72,w);
    float strip=floor(54.*v);
    float lane=strip/54.;
    float rad=.124+.064*kick+2.15*pow(depth,2.12);
    float a=lane*TAU+.24*t+.85*log(rad+.08)+.19*sin(t*.5+lane*TAU*4.+rad);
    float b=fract(v*54.)-.5;
    float tail=fract(depth*36.)-.5;
    float drift=.083*cos(t*.45+rad*1.6);
    float curve=.82+.24*sin(a*3.+t*.46)+.095*sin(a*7.-t*.28);
    energy=energyAt(.5+.5*cos(TAU*lane));
    float d=(rad-.086*tail*depth*(1.-trailClass))*(curve+.17*energy);
    q=unit(a+.039*b*(.48+sin(rad*11.+t)*.45)+.006*position.x)*d;
    q+=vec2(drift,.056*sin(.72*t+rad*1.21))*(1.-depth);
    q.x*=mix(fit,1.,depth);
    q+=position.xy*noiseSize*(.018+.041*airBurst);
    weight=(.21+1.42*depth)*(.77+.52*cos(strip*6.))*(.63+.76*energy);
    weight*=1.-smoothstep(.89,1.,depth);
    radius=.77+1.28*depth+.59*kick;
    blur=depth*depth*.26;
    hue=.5+.51*cos(3.*a+.5*t+rad*2.);
  }else if(id<3.5){
    // Iris. Segments overlap in depth like unfurling pleats. Their
    // outer edges bunch into iridescent crests as the bass opens the fan.
    float count=petalCount();
    float sector=floor(u*count);
    float petal=fract(u*count);
    float rib=floor(v*61.)/60.;
    float wing=sin(PI*petal);
    float bloom=.5+.5*sin(.73*t+stageSeed()*TAU);
    float width=.27+.47*bloom+.13*kick;
    float a=TAU*(sector+petal)/count-.25*t;
    float along=mix(v,rib,.89);
    energy=energyAt((sector+.5)/count);
    float fold=pow(max(0.,wing),.71)*(.50+.24*energy+.11*kick+.075*sin(t+sector*3.));
    float dist=(.16+fold)*(.27+.81*along);
    float curl=.14*sin(3.*petal+6.*along-t*.42);
    a+=width*along+curl+.58*petal*(1.-bloom);
    q=unit(a)*dist*(.85+.32*bloom+.18*airBurst+.12*groove.w);
    q*=fit*vec2(1.+.14*sin(t*.5),.93+.09*cos(.74*t));
    q+=position.xy*(.002+noiseSize*(.021+.049*air));
    weight=(.28+1.1*along*along)*(.55+.76*wing);
    radius=.77+.48*along;
    hue=.52+.57*sin(4.*petal+along*3.+sector*.6+t*.72);
  }else{
    // Night tide. Ridges approach the viewer, splitting the reflection
    // under an eclipse. Each point's height comes from a local spectrum bin.
    float x=2.*u-1.;
    float row=floor(v*85.)/85.;
    float z=fract(row+.054*t);
    float amp=z*z;
    float sun=.24*sin(t*.38);
    float d=x-sun;
    float roll=sin(8.*x+16.*z-t+.85*cos(5.*x+2.*t));
    energy=energyAt(.5+.42*x);
    float crest=.27*roll+.11*sin(25.*x-33.*z+t)+.11*cos(4.*x+31.*z+t*.67);
    crest+=.14*sin(10.*x+t-7.*z+energy)*energy+.17*kick;
    float y=seaLevel(x,t)-1.36*amp+z*crest;
    y+=.14*abs(x)*sin(3.*z)+.15*abs(x)*abs(x);
    q=vec2(x*aspect*1.07,y);
    q+=position.xy*vec2(.002,.002+.005*z+noiseSize*.053);
    weight=(.24+1.38*z)*(.6+.53*roll+.9*exp(-d*d*35.));
    weight*=1.-smoothstep(.91,1.,z);
    radius=.74+1.53*amp;
    hue=.15+.72*exp(-d*d*9.)+.18*crest;
    blur=.44*amp;
  }
  return q;
}
`;

// Broad areas of continuous light, not another pass of floating particles.
export const formLight = `
vec3 silhouette(vec2 p, float t){
  float thread=role(1.), hole=role(2.), iris=role(3.), sea=role(4.);
  vec3 a=lamp(beam),b=lamp(trail),c=lamp(spark);
  float x=p.x/aspect;
  float k=dynamics.w, sw=dynamics.z;
  vec3 light=vec3(0.);
  if(thread>.001){
    vec2 curve=silk(x,t);
    float halfWidth=abs(curve.y)+.013;
    float dy=p.y-curve.x;
    float edge=abs(abs(dy)-halfWidth);
    float n=clamp(dy/halfWidth,-1.,1.);
    float inside=1.-smoothstep(halfWidth-.012,halfWidth+.006,abs(dy));
    vec3 ink=mix(a,b,.5+.47*sin(.64*t+x*3.2+1.9*n));
    float vein=.5+.5*cos(41.*n+sin(x*5.+t)*4.);
    float bevel=.066+.064*vein+.22*pow(abs(n),4.);
    float glare=exp(-edge*145.)+.23*exp(-edge*18.);
    light+=thread*(ink*(inside*bevel+glare*.56)+c*glare*.15);
  }
  if(hole>.001){
    vec2 q=p-vec2(.083*cos(t*.45),.056*sin(.72*t));
    q.x/=min(aspect,1.);
    float r=length(q), aa=atan(q.y,q.x+.00001);
    float a0=aa*3.+1.2*log(r+.01)-.6*t;
    float eddy=.5+.5*sin(a0);
    float glow=exp(-6.*r);
    float rim=exp(-105.*abs(r-.105-.072*k));
    float map=smoothstep(.05,.19,r);
    // Long, curved threads pick up speed as they pass the lens.
    float twist=aa-.22*t-.82*log(r+.075)+.09*sin(5.*aa+r+.57*t);
    float streak=twist*54.;
    float seam=exp(-6.*abs(sin(.5*streak)));
    float spun=.5+.5*cos(11.*twist+3.3*r-.76*t);
    float speed=pow(.5+.5*cos(27.*log(r+.16)-4.7*t+23.*twist),5.);
    float threads=seam*spun*spun*(.23+.77*speed)*smoothstep(.12,.43,r);
    light+=hole*(mix(b,a,eddy)*((.027+.22*glow+.025*k)*map+.21*rim)
      +mix(a,c,.43)*threads*(.49+.44*k+.32*sw));

  }
  if(iris>.001){
    vec2 q=p/min(aspect,1.);
    float r=length(q);
    // An iridescent folded membrane under the grain crests. Broad faces
    // and hairline specular ridges turn at different rates.
    float angle=atan(q.y,q.x+.00001)+.25*t;
    float opening=.5+.5*sin(.73*t+stageSeed()*TAU);
    float z=petalCount()*(angle-r*(.35+.47*opening)-.16*sin(6.*r-.42*t));
    float pleat=max(0.,.5-.5*cos(z+.87*sin(4.*r+.36*t)));
    float falloff=.22+.56*pow(pleat,.54)+.09*k+.03*sw;
    float dist=falloff-r;
    float veil=smoothstep(-.002,.003,dist)*smoothstep(.055,.14,r);
    float fold=cos(4.*z+8.*r-.91*t)+.37*sin(z*3.-8.*r+t*.51);
    float shimmer=pow(.5+.5*cos(14.*z+24.*r-t),9.);
    float ridge=exp(-28.*abs(dist-.04))+.7*exp(-82.*abs(dist));
    vec3 face=mix(a,b,.52+.46*sin(z+2.*r));
    vec3 pearl=mix(face,c,.28+.47*pleat);
    light+=iris*(veil*(.095*face+.145*pearl*pleat+.29*pearl*exp(-4.*abs(fold))+
                  .06*shimmer*c)+.55*ridge*pearl+.41*c*exp(-14.*r));
  }
  if(sea>.001){
    float horizon=seaLevel(x,t);
    vec2 pos=vec2(.24*aspect*sin(t*.38),.16+.028*sin(.7*t)+.055*sw);
    vec2 rel=p-pos;
    float r=length(rel);
    float size=min(1.,aspect)*(.29+.112*k+.043*groove.w);
    float e=r-size;
    float mask=smoothstep(-.012,.012,p.y-horizon);
    float halo=exp(-8.*abs(e));
    float line=exp(-420.*abs(e))+.36*exp(-95.*abs(e));
    float dusk=exp(-5.*abs(p.y-horizon));
    vec3 sky=mix(b,a,smoothstep(-.3,.3,rel.y));
    vec3 eclipse=sky*(.36*halo+.21*dusk+.09*sw);
    eclipse*=mix(.104,1.,smoothstep(-.002,.002,e));
    eclipse+=(c*.6+sky*.8)*line;
    eclipse+=a*exp(-46.*abs(p.y-horizon))*(.29+.095*k);
    light+=sea*(eclipse*mask+b*(1.-mask)*.13*dusk);
  }
  return light;
}
`;
