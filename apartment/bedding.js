import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {bevel} from './furniture.js'

const {sin,cos,abs,exp,min,max,sign,PI}=Math
const bell=x=>exp(-x*x)
const smooth=(x,l,h)=>T.MathUtils.smoothstep(x,l,h)

// A cut of cloth, parameterized in its flat pattern. The UVs follow the cloth
// around the return and down the sides, including the selvedge.
function panel(nx,nz,sample,reverse=false){
 const p=[],uv=[],rgb=[],idx=[]
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const [x,y,z,s,t,light]=sample(2*i/nx-1,j/nz)
  p.push(x,y,z);uv.push(s,t);rgb.push(light,light,light)
  const a=j*(nx+1)+i,b=a+nx+1
  if(i<nx&&j<nz){
   if(reverse)idx.push(a,a+1,b,b,a+1,b+1)
   else idx.push(a,b,a+1,b,b+1,a+1)
  }
 }
 // Filter sub-grid creases just above the sampling limit. This prevents
 // hard diagonal facet steps where lifted fabric crosses the pattern grid.
 if(nx>120){
  const source=p.slice(),row=3*(nx+1)
  for(let j=1;j<nz;j++)for(let i=1;i<nx;i++){
   const k=j*row+i*3+1
   p[k]=source[k]*.44+.14*(source[k-row]+source[k+row]+source[k-3]+source[k+3])
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

// Narrow folds with a deep valley, lifted lip and smooth tapered ends.
// Local coordinates are along and across the crease in metres.
function tucks(list){
 const cuts=list.map(([x,z,theta,l,w,h,bend])=>[x,z,cos(theta),sin(theta),1/l,1/(w*1.21),h,bend*.83])
 return (x,z)=>{
  let lift=0
  for(const a of cuts){
   const dx=x-a[0],dz=z-a[1]
   const u=(dx*a[2]+dz*a[3])*a[4]
   if(abs(u)>1.8)continue
   const v=(dz*a[2]-dx*a[3])*a[5]+a[7]*u*u
   if(abs(v)>5)continue
   lift+=a[6]*bell(u)*(.8*bell((v-1.45)*.83)-bell(v))
  }
  return lift
 }
}
function pillow(seed,width,length,loft){
 const folds=[]
 for(let n=0;n<19;n++){
  const q=seed*3+n*9.21
  const across=n%2,side=n%4<2?1:-1
  const x=across?.37*width*side:.44*width*sin(q*2)
  const z=across?.41*length*cos(q):.38*length*side
  folds.push([x,z,(across?0:PI*.5)+sin(q)*.52,.073+.053*abs(cos(q*6)),.009+.009*abs(sin(q)),.004+.004*abs(cos(q)),sin(q*3)*.5])
 }
 const wrinkle=tucks(folds)
 const sample=face=>(u,t)=>{
  const v=t*2-1,edge=max(abs(u),abs(v))
  const s=u*width*.5,r=v*length*.5
  const x=s*(1-.046*v**6+.014*sin(8*v+seed)*u*u)+.007*cos(4*v-seed)
  const z=r*(1-.058*u**6+.02*sin(7*u+seed)*v*v)+.007*sin(6*u+seed)
  const stuffing=max(0,(1-(abs(u)/.945)**2.35))*max(0,(1-(abs(v)/.925)**2.35))
  const roll=loft*stuffing**.45
  const tuck=wrinkle(s,r)+.004*sin(5*u+seed+v*3)*cos(5*v-seed)
  const crease=.009*sin(6*u+3*v+seed)+.0045*cos(12*v-7*u+seed*5)
  const corners=(abs(u*v)**4)*(.037+.014*cos(9*u+seed))
  const y=crease+corners+face*(roll+.0016+min(1,roll*25)*tuck)
  const shade=.93+.07*roll/loft+1.55*tuck-.16*bell((edge-.934)*80)-.16*smooth(v,.11,.91)
  return [x,y,z,s,r,shade*(face===1?1:.68)]
 }
 // The raised flange rolls around both skins, covering the cut edges.
 const edge=sample(0),hem=[]
 const path=[(r,s)=>edge(s,0),(r,s)=>edge(1,r),(r,s)=>edge(-s,1),(r,s)=>edge(-1,1-r)]
 for(let j=0;j<4;j++){
  const count=j%2?38:62
  for(let i=0;i<count;i++){
   const r=i/count,s=r*2-1
   const [x,y,z]=path[j](r,s)
   hem.push(new T.Vector3(x,y,z))
  }
 }
 const piping=new T.TubeGeometry(new T.CatmullRomCurve3(hem,true),220,.0028,5,true)
 const n=piping.attributes.position.count
 piping.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).fill(.8),3))
 return mergeGeometries([panel(62,38,sample(1)),panel(46,28,sample(-1),true),piping])
}

// Cross-section runs from beneath the foot, along the top, curls back
// at the shoulders and ends with a rolled, turned-down cuff.
function duvet(){
 const section=[
  [1.193,.23,.42],[1.212,.246,.68],[1.204,.34,.78],[1.186,.49,.85],
  [1.152,.623,.94],[1.103,.675,.97],[.973,.697,1],[.64,.704,1],
  [.28,.715,1],[-.05,.694,.96],[-.22,.703,.93],[-.335,.705,.6],
  [-.414,.69,.56],[-.513,.693,.83],[-.565,.74,.91],[-.555,.803,.99],
  [-.503,.839,1],[-.438,.847,1],[-.331,.832,1],[-.242,.811,.92],
  [-.207,.78,.92],[-.211,.737,.63],[-.25,.704,.42]
 ]
 const curve=new T.CatmullRomCurve3(section.map(q=>new T.Vector3(...q)),false,'catmullrom',.45)
 const wrinkles=tucks([
  [-.62,.56,-.61,.29,.035,.026,.5],[-.66,.44,-.69,.21,.023,.016,.6],
  [-.54,1,.97,.23,.021,.021,-.65],[-.32,.88,1.05,.31,.034,.021,-.54],
  [-.22,.22,-.69,.34,.035,.018,.66],[.31,.51,.78,.33,.04,.019,-.86],
  [.52,.30,.49,.33,.024,.027,-.62],[.58,.388,.48,.26,.018,.018,-.74],
  [.63,.96,-.72,.24,.025,.026,.25],[.49,1.084,-.84,.26,.03,.023,.27],
  [.03,-.25,-1.11,.24,.022,.017,.31],[-.63,-.24,-1.63,.19,.029,.021,.3],
  [.32,-.38,-1.31,.2,.02,.02,.55],[-.4,-.42,1.36,.12,.018,.016,.74],
  [.21,.86,1.37,.25,.023,.015,.38],[-.32,.53,.16,.22,.025,.009,-.69]
 ])
 const nx=181,nz=190
 // Approximate arc length so the long, flatter spans have enough vertices.
 const rows=Array.from({length:nz+1},(_,j)=>{
  const t=1-curve.getUtoTmapping(1-j/nz)
  return [curve.getPoint(1-t),t]
 })
 return panel(nx,nz,(u,v)=>{
  const [profile,t]=rows[Math.round(v*nz)]
  const s=u*1.18,r=profile.x
  const over=max(0,abs(s)-.711),theta=min(PI*.5,over/.181)
  const drop=.18*(1-cos(theta))+max(0,over-.181*PI*.5)
  const drape=smooth(over,0,.41)
  const cuff=smooth(t,0,.55)
  const folds=wrinkles(s,r)
  const wave=.01*sin(11*s+3*r+.6*sin(15*r))+.012*sin(12*r+3*s)+.006*cos(19*s+13*r)
   +.003*cos(27*s-14*r+sin(r*4)*2)+.002*sin(14*s+24*r+3*cos(s*8))
  const crumple=sin(8*r+4*s+2*cos(9*s))
  const pleat=.021*sin(14*r+2*sin(s*2)+s*2)+.012*sin(31*r-7*s)+.004*sin(56*r+6*s)
  const foot=smooth(r,.83,1.18)
  const tail=.058*foot*smooth(abs(s),.65,1.01)
  const x=sign(s)*(abs(s)-over+.181*sin(theta)+(.009+pleat)*drape+tail)
  const z=r+(.024*sin(7*s+.9)+.018*s+.055*sin(3*s))*(1-cuff)+foot*(.012*sin(11*s)+.021*cos(26*s)-tail*.65)
  const y=profile.y-drop*(1-foot*.89)+folds+wave+.018*crumple*drape-tail-.021*bell((t-.073)/.054)
  const contact=.33*bell((t-.545)/.036)+.11*bell((t-.058)/.004)
  const shade=profile.z*(.99+folds*1.6+wave*1.1-.1*drape+.95*drape*pleat-.09*bell((abs(u)-.976)*90)-contact)
  // Draw in the left overhang where it meets the long nightstand.
  const tailX=x+.004*sin(11*r+s)
  const tuck=smooth(.65-y,0,.10)*(1-smooth(z,.95,1.1))
  const sewnX=tailX+max(0,-.89-tailX)*tuck
  return [sewnX,y,z,s+.008*sin(6*r+s*3)+.006*sin(8*s+7*r),v*2.65,shade]
 })
}


// Two fine woven stripes at a 55 mm repeat. Use a mipmapped repeat instead
// of drawing geometry for every thread, keeping distant orbit views stable.
function ticking(){
 const w=256,pixels=new Uint8Array(w*4)
 for(let i=0;i<w;i++){
  const shade=1-.87*bell((i-109)/6)-.58*bell((i-126)/2.4)
  pixels.set([255*shade,255*shade,255*shade,255],i*4)
 }
 const t=new T.DataTexture(pixels,w,1)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(18,1)
 t.anisotropy=8;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}
export function bedding(scene,maps){
 const group=new T.Group()
 group.name='Suite • washed percale'
 group.position.set(2.59,0,6.89);scene.add(group)
 const add=(geo,mat,x=0,y=0,z=0)=>{
  const o=new T.Mesh(geo,mat)
  o.castShadow=o.receiveShadow=true;o.position.set(x,y,z);group.add(o)
  return o
 }
 function textile(color,factor=1){
  const m=new T.MeshStandardMaterial({color,normalMap:maps.rough_linen.normalMap,
    roughnessMap:maps.rough_linen.roughnessMap,roughness:1})
  m.normalScale.setScalar(factor)
  return m
 }
 const frame=textile(0x9e7e68,.92),cream=textile(0xfff6ea,.32)
 const covers=textile(0xfff8f1,.4)
 covers.vertexColors=true;covers.side=T.DoubleSide
 const stripes=covers.clone();stripes.map=ticking();stripes.color.set(0xfff9ee)
 add(bevel(1.47,.13,2.01,.039),maps.american_walnut_veneer,0,.104,0)
 add(bevel(1.678,.247,2.175,.054),frame,0,.267,0)
 add(bevel(1.68,.026,2.176,.012),frame,0,.349,0)
 add(bevel(1.638,.24,2.138,.073),cream,0,.488,0)
 add(bevel(1.647,.07,2.143,.034),cream,0,.576,0)
 for(const side of [-1,1]){
  add(bevel(.834,.94,.116,.056),frame,side*.418,.603,-1.091)
  add(pillow(side*4.65,.806,.476,.108),covers,side*.401,.843,-.835)
    .rotation.set(.878,.052*side,.025*side,'YXZ')
  add(pillow(side*2.46,.76,.443,.099),stripes,side*.395,.766,-.575+.015*side)
    .rotation.set(.407,-.086*side,.051*side,'YXZ')
 }
 add(duvet(),stripes)
 return group
}

// NightShift is registered by the host as its own movable project. Keep the
// lamp and all its fittings within the nightstand footprint at default scale.
export function bedsideLamp(scene){
 const origin=new T.Vector3(1.42,.55,6.32)
 const pieces=[]
 const add=(geo,mat)=>{
  const mesh=new T.Mesh(geo,mat)
  mesh.castShadow=mesh.receiveShadow=true
  pieces.push(mesh)
  return mesh
 }
 const turn=(profile,mat,slices=64)=>{
  const geo=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),slices)
  return add(geo,mat)
 }
 const amber=new T.MeshPhysicalMaterial({color:0xff710e,roughness:.175,clearcoat:.92,
   clearcoatRoughness:.115,ior:1.47,emissive:0xee4b06,emissiveIntensity:.16,vertexColors:true})
 const opal=new T.MeshPhysicalMaterial({color:0xfff5e2,roughness:.23,clearcoat:.52,
   emissive:0xffdfbd,emissiveIntensity:.24})
 const diffuser=new T.MeshStandardMaterial({color:0xffecd3,roughness:.45,
   emissive:0xffdaa4,emissiveIntensity:1.1,side:T.DoubleSide})
 const brass=new T.MeshStandardMaterial({color:0xdcb078,roughness:.24,metalness:.94})
 const felt=new T.MeshStandardMaterial({color:0x302826,roughness:.86})
 // Felt pad, rolled brass band, blown opal glass stem and socket.
 turn([[0,.001],[.088,.001],[.09,.004],[.09,.009],[0,.009]],felt,48)
 turn([[.085,.006],[.095,.006],[.098,.008],[.098,.013],[.095,.016],[.085,.016]],brass)
 turn([[0,.014],[.093,.014],[.096,.016],[.096,.021],[.092,.028],
  [.078,.037],[.066,.046],[.054,.059],[.044,.074],[.035,.095],[.03,.119],
  [.028,.143],[.028,.172],[.03,.2],[.035,.222],[.041,.237],[.043,.246],[0,.246]],opal)
 turn([[.034,.234],[.044,.236],[.045,.24],[.043,.247],[.041,.248],
  [.041,.259],[.045,.267],[.045,.272],[0,.272]],brass)
 // A recessed frosted under-dome sits behind the burnt-orange rolled lip.
 turn([[.041,.268],[.056,.252],[.077,.243],[.103,.243],[.14,.252],[.176,.269],
  [.19,.277],[.19,.296],[0,.296]],diffuser)
 const shade=turn([[.19,.283],[.19,.253],[.194,.242],[.198,.239],[.203,.24],
   [.206,.245],[.206,.255],[.205,.273],[.201,.29],[.195,.303],[.187,.317],
   [.176,.33],[.164,.341],[.148,.352],[.126,.362],[.099,.371],[.068,.378],
   [.037,.382],[.012,.383],[0,.383]],amber,88)
 const p=shade.geometry.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
   const y=p.getY(i),lit=bell((y-.255)/.065)
   colors.push(.89+.11*lit,.53+.85*lit,.42+.35*lit)
 }
 shade.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 turn([[0,.382],[.018,.382],[.018,.384],[.015,.386],[.006,.387],[0,.387]],brass,40)
 const slot=add(bevel(.014,.0018,.002,.0007),felt)
 slot.position.y=.3865;slot.rotation.y=.7
 // Mushroom push button at the foot of the glass stem.
 const stem=turn([[0,0],[.01,0],[.01,.014],[.012,.015],[.012,.018],[.01,.02],[0,.02]],brass,32)
 stem.position.set(.043,.044,.045);stem.rotation.set(.89,.75,0,'YXZ')
 // Register direct children so room.js can resolve their project on picking.
 for(const piece of pieces){
  piece.position.add(origin)
  scene.add(piece)
 }
 return pieces
}
