// The same local Three.js distribution as the SWAY performance page.
import * as T from './assets/sway/live/vendor/three/three.module.min.js';

const TAU = 2 * Math.PI;
const globeVertex = `
  varying vec3 p, normalWorld, pos;
  void main(){
    p=position;
    normalWorld=normalize(mat3(modelMatrix)*normal);
    pos=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`;

// Each texel stores two adjacent Z slices. Hardware filtering interpolates X and Y.
function noiseTable(rand) {
  const data = new Uint8Array(256*256*4);
  for(let i=0;i<data.length;i+=4) data[i]=rand()*256;
  for(let i=0;i<65536;i++) data[i*4+1]=data[((i+37+17*256)&65535)*4];
  const texture=new T.DataTexture(data,256,256);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=texture.minFilter=T.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}
const noise = `
  uniform sampler2D field;
  uniform float t;
  float n(vec3 v){
    vec3 i=floor(v),f=fract(v);
    f=f*f*(3.-2.*f);
    vec2 u=i.xy+vec2(37.,17.)*i.z+f.xy;
    vec2 z=texture2D(field,(u+.5)/256.).rg;
    return mix(z.r,z.g,f.z);
  }
  float cloud(vec3 v){
    float a=n(v)*.5;
    v=2.04*v.yzx+31.; a+=n(v)*.25;
    v=2.09*v.yzx+18.; a+=n(v)*.125;
    v=2.13*v.yzx+47.; a+=n(v)*.063;
    v=2.03*v.yzx+16.; a+=n(v)*.032;
    return a+n(v*2.)*.016;
  }`;
const ground = noise + `
  varying vec3 p,normalWorld,pos;
  uniform vec3 low,mid,high,air;
  uniform float kind,emphasis;
  void main() {
    vec3 N=normalize(normalWorld), V=normalize(cameraPosition-pos), L=normalize(-pos);
    vec3 v=normalize(p);
    float warp=cloud(v*4.);
    float wind=cloud(v*vec3(9.,15.,9.)+warp*4.);
    float f=cloud(v*32.+vec3(warp*6.,wind,wind*4.));
    float grit=n(v*185.);
    float r=.46*warp+.36*wind+.18*f;
    float spec=.12;
    if(kind==0.){
      // Oceans, continents, polar ice and high drifting clouds.
      float h=warp*.72+wind*.2+f*.08;
      r=h<.5 ? .09+.46*h : .53+.41*smoothstep(.5,.74,h);
      spec=h<.5?.42:.02;
      float vapour=cloud(v*7.+wind*1.9+vec3(0.,8.,t*.012));
      r=mix(r,.98,smoothstep(.51,.69,vapour+.09*(f-.5)));
      r=mix(r,1.,smoothstep(.64,.92,abs(v.y)+.2*(wind-.5)));
    }else if(kind==1.){
      float lat=asin(v.y*.999)+.15*(warp-.5)+.058*(wind-.5)+.02*(f-.5);
      float band=lat*28.;
      r=.52+.155*sin(band)+.09*cos(2.7*band)+.045*sin(6.1*band)+.39*(wind-.5)+.21*(f-.5);
    }else if(kind==2.){
      r=.44+.19*sin(v.y*14.+warp*7.+wind*2.)+.68*(wind-.5)+.31*(f-.5);
      spec=.38;
    }else {
      r=.45+1.19*(warp-.5)+.61*(wind-.5)+.62*(f-.5)+.27*(grit-.5);
      spec=.01;
    }
    r=clamp(r+.063*(grit-.5),0.,1.);
    vec3 albedo=mix(low,mid,smoothstep(.05,.58,r));
    albedo=mix(albedo,high,smoothstep(.53,.92,r));
    float mu=clamp(dot(V,N),0.,1.), daylight=dot(N,L);
    float lit=smoothstep(-.28,.38,daylight+.09*(f-.5));
    float rim=pow(1.-mu,3.);
    vec3 color=albedo*(.19+.08*mu+.18*r+.62*lit+.35*max(daylight,0.));
    color+=vec3(.012,.019,.052)*(1.-lit)+vec3(1.,.86,.68)*spec*pow(max(0.,dot(normalize(V+L),N)),28.);
    if(kind==3.) color*=.78;
    color+=air*(.18+lit*.73+emphasis*.43)*rim
         +vec3(1.,.81,.55)*pow(1.-mu,7.)*smoothstep(-.32,.56,daylight);
    gl_FragColor=vec4(color,1.);
  }`;
const plasma = noise + `
  varying vec3 p,normalWorld,pos;
  void main(){
    vec3 q=normalize(p);
    float a=cloud(q*5.+t*.034);
    float b=cloud(q*14.+a*4.+vec3(t*.033,1.,0.));
    float c=cloud(q*55.+b*4.+a*8.);
    float d=cloud(q*194.+b*10.+vec3(0.,t*.07,0.));
    float heat=1.03*a+.91*b+.62*c+.41*d-.953;
    float light=clamp(dot(normalize(cameraPosition-pos),normalize(normalWorld)),0.,1.);
    heat+=.2*light;
    vec3 col=mix(vec3(1.,.28,.02),vec3(1.,.65,.06),smoothstep(.08,.5,heat));
    col=mix(col,vec3(1.,.98,.64),smoothstep(.46,1.12,heat));
    col+=vec3(.0,.34,.23)*pow(1.-light,4.);
    gl_FragColor=vec4(col,1.);
  }`;

// A camera-facing halo with an occluded centre. Light travels behind nearer bodies.
function halo(color, radius, strength, uniforms, sun=false) {
  const plane = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
    uniforms:{...uniforms, tint:{value:new T.Color(color).convertLinearToSRGB()},energy:{value:strength}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v;
      void main(){
        v=position.xy;
        vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
        vec3 eye=normalize(-c.xyz);
        vec3 right=normalize(cross(vec3(0.,1.,0.),eye));
        vec3 up=cross(eye,right);
        c.xyz+=(position.x*right+position.y*up)*${radius.toFixed(3)};
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader:noise+`varying vec2 v;uniform vec3 tint;uniform float energy;
      void main(){
        float d=length(v);
        if(d>=1.)discard;
        float k;
        ${sun?`
          vec2 axis=v/max(.001,d);
          float rays=cloud(vec3(axis*15.,t*.14))+.35*n(vec3(axis*144.,t*.04));
          float e=max(0.,d-.197);
          float plume=cloud(vec3(v*32.+rays*.7,t*.19));
          k=.26*exp(-e*4.)+.44*exp(-e*13.)+(.56+rays)*exp(-e*52.);
          k+=pow(rays,3.)*.39*exp(-e*8.)+smoothstep(.52,.75,plume)*.48*exp(-e*26.);
        `:`k=.34*exp(-max(d-.591,0.)*10.)+.37*exp(-max(d-.591,0.)*48.);`}
        gl_FragColor=vec4(tint,k*energy*(1.-smoothstep(.78,1.,d)));
      }`
  }));
  plane.frustumCulled=false;
  return plane;
}

const palette={
  plantpal:    [0,0x002449,0x32a984,0xf7ffcf,0x68f2da,-.28],
  skillswap:   [1,0x311555,0xa689ec,0xffdde4,0xad92ff,.30],
  kohler:      [2,0x04235d,0x009cdf,0xb9ffff,0x48c7ff,-.31],
  nightshift:  [3,0x161939,0x5968b3,0xd0e1ff,0x95abff,-.14],
  peloton:     [3,0x521628,0xe25127,0xffc588,0xff6d38,.23],
  deafconnect: [2,0x004249,0x43c8c5,0xf2ffda,0x40dddf,-.47],
  sway:        [1,0x0d0c43,0x3755e8,0x93cfff,0x677eff,-.49],
  fleura:      [2,0x991938,0xfa637c,0xffeab0,0xfa617f,.52]
};
function buildPlanet(b,uniforms,sphere) {
  const [kind,...colors]=palette[b.name];
  const values=colors.slice(0,4).map(c=>({value:new T.Color(c).convertLinearToSRGB()}));
  const [low,mid,high,air]=values;
  const active={value:0};
  const group=new T.Group();
  const globe=new T.Mesh(sphere,new T.ShaderMaterial({
    vertexShader:globeVertex,fragmentShader:ground,
    uniforms:{...uniforms,low,mid,high,air,kind:{value:kind},emphasis:active}
  }));
  globe.scale.setScalar(b.size);
  const axis=new T.Group();
  axis.rotation.z=-colors[4];
  axis.rotation.x=.26;
  group.add(axis);
  axis.add(globe);
  const glow=halo(colors[3],b.size*1.68,.48,uniforms);
  group.add(glow);
  if(kind===1) {
    const ring = new T.Mesh(new T.RingGeometry(1.19,2.05,180),new T.ShaderMaterial({
      vertexShader:globeVertex,
      fragmentShader:`varying vec3 p,pos;uniform vec3 tint; uniform float radius;
        void main(){
          float r=length(p);
          vec3 L=normalize(-pos);
          float shadow=smoothstep(.91,1.04,length(p.xy-L.xy*min(dot(p.xy,L.xy),0.)));
          float bands=.64+.16*sin(64.*r)+.12*cos(139.*r)+.14*sin(247.*r);
          float a=(1.-smoothstep(1.9,2.05,r))*smoothstep(1.19,1.29,r);
          a*=.18+.82*smoothstep(.018,.026,abs(r-1.72));
          a*=.51+.49*smoothstep(.008,.014,abs(r-1.86));
          gl_FragColor=vec4(tint*(.54+.45*shadow)*(.55+.51*bands),.83*a*bands);
        }`,
      uniforms:{tint:{value:new T.Color(b.name==='sway'?0xfeb894:0xefd9ff).convertLinearToSRGB()},radius:{value:b.size}},
      transparent:true,depthWrite:false,side:T.DoubleSide
    }));
    ring.rotation.x=-Math.PI/2;
    ring.scale.setScalar(b.size);
    axis.add(ring);
  }
  return {group,globe,active,glow};
}

// Sparse distant suns and a much closer volume of illuminated mineral dust.
// A short auroral curtain in the east, fixed to a bearing in the sky.
// The folds have real depth and travel slowly along the curve.
function aurora(scene,uniforms) {
  const curtain=new T.Mesh(new T.PlaneGeometry(1,1,240,1),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,forceSinglePass:true,
    vertexShader:`
      uniform float t;
      varying vec2 sheet;
      void main(){
        sheet=uv;
        float u=uv.x, a=t*.095;
        float roll=u*14.+a+.55*sin(u*23.-a);
        float fold=sin(roll)+.19*sin(u*36.+a);
        float angle=.38+1.39*u+.021*fold-.044*uv.y;
        float dist=440.+69.*cos(roll)+19.*cos(u*31.+a);
        float base=.211+.041*sin(u*7.+1.4)+.026*fold;
        vec3 world=vec3(sin(angle)*dist,(base+uv.y*.37)*440.,-cos(angle)*dist);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:noise+`
      varying vec2 sheet;
      void main(){
        float u=sheet.x;
        float x=u*32.+t*.08;
        float w=n(vec3(x,t*.087,4.));
        float beam=n(vec3(x*4.,t*.19,6.))*.67+n(vec3(x*13.,t*.23,3.))*.33;
        float h=sheet.y-.095+.023*(w-.5);
        float envelope=smoothstep(0.,.33,u)*(1.-smoothstep(.62,1.,u));
        float ray=exp(-max(h,0.)*(5.2-2.2*w))*(.29+.86*beam+.21*w);
        float edge=exp(-abs(h)*20.);
        vec3 hue=mix(vec3(.18,1.,.76),vec3(.38,.26,.9),smoothstep(.04,.59,h));
        float a=envelope*(.36*edge+ray*smoothstep(-.05,.064,h))*(1.-smoothstep(.62,.9,h));
        gl_FragColor=vec4(hue,.256*a);
      }`
  }));
  curtain.frustumCulled=false;
  scene.add(curtain);
}

function scatter(scene,rand,uniforms,far) {
  const pts=[],sizes=[],colors=[];
  const count=far?8700:2800;
  for(let i=0;i<count;i++){
    const a=rand()*TAU, y=2*rand()-1, d=far?940+rand()*490:15+rand()*72;
    const r=d*Math.sqrt(1-y*y);
    pts.push(Math.sin(a)*r,y*d,Math.cos(a)*r);
    sizes.push(.3+Math.pow(rand(),7)*(far?2.7:2.2));
    const c=rand();
    colors.push(...(c<.23?[1,.73,.43]:c<.52?[.65,.82,1]:[1,.96,.86]));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  g.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
  g.setAttribute('tint',new T.Float32BufferAttribute(colors,3));
  const m=new T.ShaderMaterial({
    uniforms,
    vertexShader:`attribute float size;attribute vec3 tint;
      varying vec3 c; varying float alpha;
      uniform float t, pixel;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        float z=max(1.,-p.z);
        c=tint;
        float s=${far?'size':'size*clamp(28./z,.34,20.)'};
        alpha=(.72+.28*sin(position.y*35.+t*1.27))*min(1.,s*.94)*smoothstep(1.,6.,z);
        gl_PointSize=min(64.,max(1.,s*pixel*3.6));
      }`,
    fragmentShader:`varying vec3 c; varying float alpha;
      void main(){
        vec2 q=gl_PointCoord-.5;
        float r=length(q);
        float a=exp(-r*r*44.)+.18*exp(-r*8.)+.28*exp(-abs(q.x*q.y)*610.-r*7.);
        gl_FragColor=vec4(c,alpha*a*(1.-smoothstep(.3,.5,r)));
      }`,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  });
  const system=new T.Points(g,m);
  scene.add(system);
  return system;
}

function rubble(scene,rocks,rand,uniforms) {
  // Three different irregular silhouettes share one pass each for the whole belt.
  const mat=new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec3 p,pos,N;
    void main(){
      p=position;
      N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
      vec4 v=modelMatrix*instanceMatrix*vec4(position,1.);
      pos=v.xyz;
      gl_Position=projectionMatrix*viewMatrix*v;
    }`,
    fragmentShader:noise+`
      varying vec3 p,pos,N;
      void main(){
        vec3 V=normalize(cameraPosition-pos), L=normalize(-pos);
        vec3 grain=vec3(n(p*10.),n(p*13.+5.),n(p*24.))-.5;
        float relief=cloud(p*4.+grain*.28);
        vec3 normal=normalize(N+grain*.64);
        float lambert=max(0.,dot(normal,L));
        vec3 c=mix(vec3(.058,.062,.1),vec3(.24,.185,.16),relief)
          +vec3(.61,.4,.23)*lambert+vec3(.175,.195,.25)*max(dot(normal,normalize(vec3(-1.,2.,-.3))),0.);
        c*=relief*1.18+.17*n(p*81.);
        c+=vec3(.38,.25,.14)*pow(1.-max(0.,dot(normal,V)),4.)*lambert;
        gl_FragColor=vec4(c,1.);
      }`
  });
  const debris=new T.Group(), m=new T.Object3D();
  for(let j=0;j<3;j++){
    const geom=new T.IcosahedronGeometry(1,j===0?5:2);
    const positions=geom.attributes.position;
    for(let i=0;i<positions.count;i++){
      const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
      const t=1+.16*Math.cos(4*x+3*y)*Math.sin(4*z)+.085*Math.sin(8*y+7*z+x)+.061*Math.cos(20*z+13*x+7*y);
      positions.setXYZ(i,x*t,y*t*.78,z*t*.84);
    }
    geom.computeVertexNormals();
    const pieces=rocks.filter((_,i)=>i%3===j);
    const lumps=new T.InstancedMesh(geom,mat,pieces.length);
    pieces.forEach(([x,y,z,r],i)=>{
      m.position.set(x,y,z);
      m.scale.setScalar(r);
      m.rotation.set(rand()*6,rand()*6,rand()*6);
      m.updateMatrix();
      lumps.setMatrixAt(i,m.matrix);
    });
    debris.add(lumps);
  }
  scene.add(debris);
  return debris;
}

// Three ranks of ray florets, each folded along a fluted, twisting spine.
// Seed and petal coordinates below are in units of the sun's radius.
function sunflower(uniforms) {
  const head=new T.Group(), opening={value:0};
  const rays=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,22,30));
  const count=72;
  rays.instanceCount=count;
  rays.setAttribute('id',new T.InstancedBufferAttribute(Float32Array.from({length:count},(_,i)=>i),1));
  const petals=new T.Mesh(rays,new T.ShaderMaterial({
    uniforms:{...uniforms,opening},side:T.DoubleSide,
    vertexShader:`
      uniform float opening,t;
      attribute float id;
      varying vec3 uvw,P;
      void main(){
        float x=uv.x*2.-1., y=uv.y;
        float row=floor(id/24.), seed=id*47.9;
        float a=id*.2617994+row*.091+.025*sin(seed);
        float spread=smoothstep(.05+.075*row+.04*sin(seed),.78+.098*row,opening);
        float arc=sin(3.14159*y);
        float w=pow(max(arc,0.),.58)*(.18+.05*sin(seed+21.)+.045*arc)*(1.2-.42*y);
        float rib=.016*cos(x*10.+y*1.7)+.007*sin(x*22.+y*3.);
        float side=w*x + y*y*(.12*sin(seed+4.)+.045*sin(y*5.+seed))+.119*y;
        float height=y*(1.32-.103*row+.12*sin(seed+2.3));
        float z=.12*arc+.084*arc*x*x+rib*arc+.08*w*x*sin(y*9.+seed)
                +.083*x*arc+.16*y*y*sin(seed+5.3)+.049*sin(t*.81+seed)*y;
        float hinge=(1.-spread)*1.36-.19+.15*row+.12*cos(seed);
        float rad=.54+height*cos(hinge)-z*sin(hinge);
        z=.092*row-.117+height*sin(hinge)+z*cos(hinge);
        P=vec3(rad*cos(a)-side*sin(a),rad*sin(a)+side*cos(a),z);
        uvw=vec3(x,y,id);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
      }`,
    fragmentShader:noise+`
      varying vec3 uvw,P;
      void main(){
        float x=uvw.x,y=uvw.y,seed=uvw.z;
        float row=floor(seed/24.);
        vec3 normal=normalize(cross(dFdx(P),dFdy(P)));
        float vein=x*1.1+.049*sin(y*5.+x*3.+seed);
        float grain=n(vec3(vein*96.,y*13.,seed));
        float hair=n(vec3(vein*41.,y*4.,seed));
        float ridge=sin(vein*26.+hair*.57);
        normal=normalize(normal+vec3(.108*ridge+.17*(grain-.5),.08*(hair-.5),0.));
        vec3 L=normalize(vec3(-.49,.76,.62));
        float light=max(0.,dot(normal,L));
        float glitter=pow(max(0.,dot(normal,normalize(L+vec3(0.,0.,1.)))),26.);
        float v=y+.026*ridge+.11*(hair-.5)+.1*(grain-.5)+.12*light+.069*sin(seed*27.);
        vec3 pigment=mix(vec3(.50,.097,.008),vec3(1.,.47,.019),smoothstep(.065,.48,v));
        pigment=mix(pigment,vec3(1.,.866,.194),smoothstep(.37,1.06,v));
        float cover=.61+.14*row+.26*smoothstep(.35,1.,y);
        float rim=pow(abs(x),12.);
        vec3 c=pigment*cover*(.77+.43*light+.26*(grain-.5)+.22*(hair-.5));
        c+=vec3(1.,.71,.27)*(.21*rim+.31*glitter+.071*ridge+.21*pow(y,6.));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  petals.frustumCulled=false;
  const center=new T.Mesh(new T.SphereGeometry(.702,72,40),new T.ShaderMaterial({
    vertexShader:globeVertex,
    fragmentShader:`varying vec3 p;
      void main(){
        float energy=(1.-smoothstep(2.5,6.6,length(cameraPosition)))*exp(-length(p.xy)*11.);
        gl_FragColor=vec4(vec3(.16,.042,.01)+vec3(2.19,1.19,.18)*energy,1.);
      }`
  }));
  center.scale.z=.38;
  // Golden-angle packing. Domed seeds carry a five-point pollen crown.
  const seeds=new T.InstancedMesh(new T.SphereGeometry(1,15,8).rotateX(Math.PI/2),new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec3 q,N,info;
      void main(){
        q=position;
        vec3 p=instanceMatrix[3].xyz;
        float r=length(p.xy)/.714;
        float a=atan(q.y,q.x+.00001);
        float lace=cos(5.*a);
        float phase=sin(739.*p.x+121.*p.y);
        vec3 form=q;
        float flare=smoothstep(.15,.86,q.z);
        form.xy*=1.+(.34+.15*lace)*flare;
        form.z+=flare*(.084*lace-.45*pow(q.z,8.));
        N=normalize(mat3(instanceMatrix)*q);
        info=vec3(r,phase,lace);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(form,1.);
      }`,
    fragmentShader:noise+`
      varying vec3 q,N,info;
      void main(){
        float r=info.x,seed=info.y;
        float grain=.48*n(q*33.+seed*31.)+.52*n(q*9.+seed*31.);
        float edge=smoothstep(.75,1.,r+.045*seed);
        float gold=.13+.58*r*r+.19*seed+.15*grain;
        vec3 L=normalize(vec3(-.5,.7,.48));
        float l=max(0.,dot(normalize(N),L));
        vec3 body=mix(vec3(.07,.021,.018),vec3(.67,.248,.034),clamp(gold,0.,1.));
        vec3 c=body*(.38+.61*l+.31*q.z+.32*grain);
        float ring=1.-smoothstep(.07,.24,abs(q.z-.78+.048*info.z));
        float pollen=(.34+.5*edge+.14*seed)*ring;
        c*=1.-.67*smoothstep(.77,.96,q.z);
        float star=cos(5.*atan(q.y,q.x+.0001));
        float heart=1.-smoothstep(.05,.18,abs(q.z-.82+.067*star));
        c+=vec3(.51,.27,.05)*heart*(.29+.44*grain+.17*seed);
        float approach=1.-smoothstep(2.5,6.6,length(cameraPosition));
        float kernel=length(vec2(r,.025*seed));
        c+=approach*vec3(1.,.62,.14)*(.63*exp(-kernel*4.)+1.52*exp(-kernel*17.))*(.65+.58*grain+.33*ring);
        float glint=pow(max(dot(normalize(N),normalize(L+vec3(0.,0.,1.))),0.),24.);
        c+=vec3(1.,.73,.23)*(pollen*(.24+.62*grain+.34*info.z)+glint*.38+edge*.36);
        gl_FragColor=vec4(c,1.);
      }`
  }),1830);
  const m=new T.Object3D();
  for(let i=0;i<seeds.count;i++) {
    const a=i*2.39996323, r=Math.sqrt((i+.5)/seeds.count);
    const w=.0158*(1+.081*Math.sin(i*31));
    m.position.set(.71*r*Math.cos(a),.71*r*Math.sin(a),.283-.153*r*r-.036*r**8);
    m.rotation.order='ZXY';
    m.rotation.z=a;
    m.rotation.y=.47*r+.1*Math.sin(i*7);
    m.scale.set(w*(1+.5*r**10),w,.024+.014*r**9+.003*Math.sin(i*43));
    m.updateMatrix();
    seeds.setMatrixAt(i,m.matrix);
  }
  const flecks=new T.BufferGeometry();
  flecks.setAttribute('position',new T.Float32BufferAttribute(
    Array.from({length:330},(_,i)=>[i*2.4,.75+1.5*(.5+.5*Math.sin(i*23.)),.6+.4*Math.cos(i*76.)]).flat(),3));
  const pollen=new T.Points(flecks,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float pixel,t;
      varying float shine;
      void main(){
        float a=position.x+t*.045;
        float r=position.y+.144*sin(a*10.+t*.7);
        shine=pow(.5+.5*sin(t*2.+position.x*16.),3.)*position.z;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(r*cos(a),r*sin(a),.45+.15*sin(a),1.);
        gl_PointSize=pixel*(2.+shine*6.);
      }`,
    fragmentShader:`
      varying float shine;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.75,.32,shine*(exp(-14.*r)+exp(-60.*r*r)));
      }`
  }));
  head.add(petals,center,seeds,pollen);
  return {head,open(camera,t,bloom,r){
    head.visible=bloom>.002;
    if(!head.visible)return;
    opening.value=bloom;
    head.quaternion.copy(camera.quaternion);
    head.rotateZ(t*.023-.46*(1-bloom));
    head.rotateX(.093+.043*Math.sin(t*.49));
    head.rotateY(-.078+.037*Math.sin(t*.33));
    head.scale.setScalar(r*bloom);
  }};
}

export function createGalaxy(canvas,{planets,rocks,sun,rand,paint}) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0x05060e,0);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.055,2500);
  const uniforms={field:{value:noiseTable(rand)},t:{value:0},pixel:{value:1}};
  const panorama = new T.TextureLoader().load('./assets/cosmos/galaxy-360.webp',paint);
  panorama.colorSpace=T.SRGBColorSpace;
  panorama.wrapS=T.RepeatWrapping;
  const sky=new T.Mesh(new T.SphereGeometry(1800,72,40).scale(-1,1,1),
    new T.MeshBasicMaterial({map:panorama,depthWrite:false}));
  sky.rotation.y=-Math.PI/2;
  sky.renderOrder=-1;
  scene.add(sky);
  aurora(scene,uniforms);
  scatter(scene,rand,uniforms,true);
  const dust=scatter(scene,rand,uniforms,false);
  const belt=rubble(scene,rocks,rand,uniforms);
  const sphere=new T.SphereGeometry(1,80,56);
  const star=new T.Mesh(sphere,new T.ShaderMaterial({uniforms,vertexShader:globeVertex,fragmentShader:plasma}));
  const corona=halo(0xff8b27,sun.size*5,1,uniforms,true);
  const flower=sunflower(uniforms);
  scene.add(star,corona,flower.head);
  const models=planets.map(b=>{
    const obj=buildPlanet(b,uniforms,sphere);
    scene.add(obj.group);
    return obj;
  });
  canvas.addEventListener('webglcontextrestored',paint);
  return {
    resize(w,h,dpr) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w,h,false);
      uniforms.pixel.value=dpr;
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    },
    render(cam,t,bloom,selected) {
      camera.position.set(cam.x,cam.y,cam.z);
      camera.rotation.y=-cam.yaw;
      if (camera.fov!==cam.fov) {
        camera.fov=cam.fov;
        camera.updateProjectionMatrix();
      }
      sky.visible=!!panorama.image;
      sky.position.copy(camera.position);
      uniforms.t.value=t;
      dust.rotation.y=t*.0023;
      belt.rotation.y=t*.0015;
      star.rotation.y=t*.044;
      star.scale.setScalar(sun.size*(1-.88*T.MathUtils.smoothstep(bloom,.23,.9)));
      star.visible=bloom<.99;
      corona.material.uniforms.energy.value=1-bloom*.73;
      flower.open(camera,t,bloom,sun.size);
      models.forEach(({group,globe,active,glow},i)=>{
        const b=planets[i];
        group.position.set(b.X,b.Y,b.Z);
        globe.rotation.y=t*(.052+.009*i);
        active.value=selected===i?1:0;
        glow.material.uniforms.energy.value=active.value?1.35:.47;
      });
      renderer.render(scene,camera);
    }
  };
}
