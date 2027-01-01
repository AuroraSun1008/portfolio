// Aurora's studio portrait. Tailoring and eyewear are authored in sculpt space.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
const {PI,sin,cos,abs,round}=Math,tau=PI*2
const C=x=>new T.Color(x)
const curve=pts=>new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'catmullrom',.43)
export function dressAurora(body,head,{patch,strand,mat,metal,ell}){
 const ox=0x451624,flap=0x531d28
 const smoothHide=mat(0xffffff,.43,{vertexColors:true})
 smoothHide.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 R=reflect(normalize(-vViewPosition),normal);
   float rim=pow(1.-abs(normal.z),3.);
   float studio=pow(abs(dot(R,normalize(vec3(-.6,.55,.4)))),18.);
   float strip=smoothstep(.28,.35,R.x)*(1.-smoothstep(.39,.55,R.x));
   float grain=fract(sin(dot(floor(vViewPosition*1.5),vec3(42.982,39.81,6.3)))*23172.);
   // Roll off the grazing highlights along the folded collar.
   outgoingLight=outgoingLight/(1.+outgoingLight*vec3(2.6,5.2,4.6));
   outgoingLight+=vec3(1.,.929,.87)*(.045*studio+.047*rim+.031*strip*smoothstep(-.52,.82,R.y));
   outgoingLight*=.88+.17*grain;
   #include <opaque_fragment>`)
 }
 const acetate=mat(0x210f12,.25),glass=mat(0x291a1c,.21,{metalness:.46})
 glass.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 optical;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   optical=position;
   #include <begin_vertex>`)
  shader.fragmentShader='varying vec3 optical;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float y=optical.y+.15*abs(optical.x);
   float u=optical.x+.47*optical.y;
   vec3 window=vec3(.093,.098,.122)*smoothstep(123.,180.,y);
   window*=.52+.43*smoothstep(0.,18.,abs(mod(u+50.,86.)-45.));
   outgoingLight=outgoingLight*.34+vec3(.014,.009,.011)+window;
   #include <opaque_fragment>`)
 }
 // Carved upswept acetate frame. The curved temples go behind the side part.
 for(const s of [-1,1]){
  const outline=new T.CatmullRomCurve3([[0,-23],[33,-20],[48,-6],[55,23],[37,25],[-9,22],[-39,16],[-47,7],[-37,-16],[-20,-22]].map(([x,y])=>new T.Vector3(x,y,0)),true,'catmullrom',.58)
  function point(u,k,d){
   const p=outline.getPoint(u)
   const x=(59+p.x*k)*s
   const y=137+p.y*k+(abs(x)-59)*.035+.024*x
   return [x,y,129-.0036*x*x+.46*(144-y)+d]
  }
  patch(head,glass,88,12,(u,v)=>point(u,v*.98,3*(1-v*v)))
  patch(head,acetate,88,14,(u,v)=>{
   const c=tau*v
   return point(u,1+.14*cos(c),4.35*sin(c))
  })
  strand(head,[[s*112,153,77],[s*115,125,63],[s*114,89,43],[s*115,58,27],[s*109,21,1]],4.2,acetate,1.44,36,10)
  for(const u of [.28,.30]){
   const p=point(u,1,4.55)
   ell(head,metal,...p,1.57,1.57,1.02)
  }
 }
 strand(head,[[-18,142,130],[-9,145,131],[1,145,132],[11,144,131],[19,142,130]],4.86,acetate,1.06,24,12)
 // Loft the pattern pieces through section curves. UVs follow the cut,
 // keeping the weave on the garment as the camera moves.
 function piece(material,rows,tone,shading=()=>1){
  const m=44,n=52,rails=rows.map(curve)
  const cols=Array.from({length:m+1},(_,j)=>curve(rails.map(r=>r.getPoint(j/m).toArray())))
  const sample=(u,v)=>cols[round(v*m)].getPoint(u).toArray()
  const paint=tone?(x,y,z,u,v)=>C(tone).multiplyScalar(shading(u,v)):undefined
  const panel=patch(body,material,n,m,sample,paint)
  if(!tone){
   const uv=[]
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)uv.push(i/n,j/m)
   panel.geometry.setAttribute('cutUV',new T.Float32BufferAttribute(uv,2))
  }
  return sample
 }
 const cotton=mat(0xd1e4f3,.86),tie=mat(0x17151d,.64)
 cotton.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 cutUV; varying vec2 stripe;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    stripe=cutUV;
    #include <begin_vertex>`)
  shader.fragmentShader='varying vec2 stripe;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float f=stripe.y*8.;
   float printWidth=max(.033,fwidth(f)*.65);
   float pattern=1.-smoothstep(.042,.042+printWidth,abs(fract(f)-.5));
   outgoingLight*=mix(vec3(1.),vec3(.13,.31,.51),pattern);
   #include <opaque_fragment>`)
 }
 tie.onBeforeCompile=shader=>{
  shader.vertexShader='varying float repp;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   repp=(.57*position.x-position.y)/42.;
   #include <begin_vertex>`)
  shader.fragmentShader='varying float repp;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float t=fract(repp);
   float band=smoothstep(.2,.24,t)*(1.-smoothstep(.34,.38,t));
   float line=smoothstep(.51,.54,t)*(1.-smoothstep(.56,.6,t));
   outgoingLight+=vec3(.23,.036,.029)*band+vec3(.42,.39,.32)*line;
   #include <opaque_fragment>`)
 }
 const tape=mat(0xa9c4df,.76)
 const edging=mat(0x2b0f14,.64),stitch=mat(0x92565a,.77)
 function edge(panel,along,side,thread,width,lift=0){
  const pts=Array.from({length:45},(_,i)=>{
   const p=along?panel(i/44,side):panel(side,i/44)
   p[2]+=lift
   return p
  })
  strand(body,pts,width,thread,1,65,7)
 }
 for(const s of [-1,1]){
  const mirror=rows=>rows.map(row=>row.map(([x,y,z])=>[x*s,y,z]))
  // A crisp cotton shirt with a loose placket and exaggerated spear collar.
  piece(cotton,mirror([
   [[22,-192,64],[39,-176,44],[48,-159,6],[34,-163,-26]],
   [[0,-256,108],[64,-224,93],[79,-223,71],[81,-228,-48]],
   [[0,-334,135],[65,-320,111],[125,-303,72],[189,-297,19]],
   [[0,-472,143],[69,-470,124],[143,-464,86],[205,-466,39]]
  ]))
  // Oversized leather shell
  const coat=piece(smoothHide,mirror([
   [[61,-184,31],[116,-198,18],[203,-200,10],[231,-197,-22],[222,-216,-66]],
   [[61,-225,79],[116,-211,68],[196,-215,61],[242,-209,35],[249,-240,-32]],
   [[47,-294,133],[133,-278,103],[213,-264,91],[252,-260,47],[261,-291,13]],
   [[35,-371,151],[124,-358,134],[205,-347,97],[252,-365,79],[264,-363,24]],
   [[24,-472,154],[106,-465,145],[207,-472,87],[245,-469,98],[275,-474,18]]
  ]),ox,(u,v)=>.93+.21*sin(13*v+u*2))
  edge(coat,true,.56,edging,1.25,1)
  edge(coat,true,.58,stitch,.46,1)
  // Collar wing and rolled storm lapel
  const lapel=piece(smoothHide,mirror([
   [[91,-214,78],[113,-213,82],[138,-211,83],[167,-199,73]],
   [[74,-263,115],[103,-239,123],[145,-222,99],[198,-213,91]],
   [[52,-293,144],[87,-272,150],[119,-257,135],[158,-246,119]],
   [[45,-343,163],[67,-323,172],[125,-292,161],[207,-264,130]],
   [[32,-394,176],[60,-362,183],[93,-338,171],[146,-319,146]],
   [[24,-465,177],[39,-448,190],[55,-424,180],[86,-391,166]]
  ]),flap,(u,v)=>.81+.17*cos(7*v)+.15*sin(20*u))
  edge(lapel,true,1,edging,1.5)
  edge(lapel,true,.96,stitch,.56,1.3)
  edge(lapel,true,0,edging,1.1)
  const [x,y,z]=lapel(.60,.77)
  ell(body,edging,x,y,z+1,10,10,4)
  ell(body,metal,x,y,z+5,8.3,8.3,3)
  ell(body,edging,x,y,z+7,5,5,1.9)
  const shrug=s===1?35:0
  const collar=piece(smoothHide,mirror([
   [[48,-162,11],[73,-158,-2],[100,-143-shrug*.06,-18],[128,-138+shrug,-39]],
   [[61,-202,61],[93,-187,53],[122,-172+shrug*.45,23],[153,-144+shrug,0]],
   [[72,-236,98],[99,-214,88],[149,-190+shrug*.45,65],[174,-166+shrug,39]],
   [[80,-258,139],[95,-242,145],[141,-224,122],[189,-200+shrug*.4,108]],
   [[86,-270,148],[110,-251,156],[149,-242,142],[158,-244,129]]
  ]),flap,(u,v)=>.72+.26*v+.22*sin(7*u))
  edge(collar,true,1,edging,1.7)
  edge(collar,true,.95,stitch,.67,1)
  edge(collar,false,1,edging,1.6)
  // The far collar folds inside, while the near point crosses the leather.
  if(s>0){
   const point=piece(cotton,[
    [[42,-156,5],[47,-158,0],[51,-160,-9],[56,-166,-19]],
    [[41,-176,43],[56,-175,63],[68,-180,73],[74,-188,76]],
    [[28,-200,100],[52,-203,117],[75,-208,134],[90,-217,141]],
    [[19,-238,131],[48,-245,156],[82,-256,169],[104,-267,179]],
    [[68,-297,177],[83,-301,181],[101,-302,181],[119,-305,178]],
    [[130,-349,178],[130.5,-349,178],[131,-349,178],[131.5,-349,178]]
   ])
   edge(point,true,1,tape,1.13)
   edge(point,true,0,tape,1.18)
  }else{
   piece(cotton,mirror([
    [[40,-160,8],[46,-160,6],[50,-164,-4],[56,-173,-9]],
    [[33,-194,56],[50,-184,52],[66,-180,39],[75,-188,26]],
    [[9,-229,111],[39,-222,116],[61,-224,117],[84,-218,101]],
    [[25,-259,131],[54,-264,130],[79,-271,131],[103,-268,115]],
    [[67,-322,128],[68,-322,126],[70,-322,124],[72,-323,125]]
   ]))
  }
 }
 // Narrow repp tie. The loose loop is visible above the slipped knot.
 piece(tie,[
  [[-40,-191,48],[-38,-195,52],[-31,-196,61]],
  [[-30,-219,95],[-20,-222,104],[-14,-228,107]],
  [[-6,-252,117],[7,-260,126],[19,-253,132]],
  [[22,-230,94],[34,-220,93],[45,-216,88]],
  [[37,-180,57],[48,-176,42],[54,-170,37]]
 ])
 piece(tie,[
  [[-8,-263,138],[6,-258,144],[17,-264,141]],
  [[-11,-309,155],[3,-305,162],[18,-308,155]],
  [[-28,-382,172],[-6,-386,178],[12,-392,171]],
  [[-64,-465,191],[-40,-479,195],[-14,-483,186]]
 ])
 piece(tie,[
  [[-18,-235,113],[6,-232,128],[29,-247,128]],
  [[-20,-246,124],[3,-254,147],[27,-259,139]],
  [[-9,-274,145],[3,-278,151],[16,-274,145]]
 ])
}
