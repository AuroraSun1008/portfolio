import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {bevel} from './furniture.js'

// Coordinates in metres. Open at the crown so the garments read from above.
// Build the entire fitted wardrobe in five batches, including the hardware.
export function wardrobe(scene,maps){
 const {sin,cos,PI,exp,abs}=Math
 const wood=maps.american_walnut_veneer.clone()
 wood.color.set(0xecc6a8)
 const cloth=new T.MeshPhysicalMaterial({
  roughness:.91,normalMap:maps.rough_linen.normalMap,normalScale:new T.Vector2(.52,.52),
  sheen:.32,sheenColor:0x908070,sheenRoughness:.82,side:T.DoubleSide
 })
 const gold=new T.MeshStandardMaterial({metalness:.76,roughness:.29})
 const hide=new T.MeshStandardMaterial({roughness:.51,normalMap:maps.rough_linen.normalMap,normalScale:new T.Vector2(.16,.16)})
 // A woven glen check on two pieces. The normal map remains shared
 // with the plain poplin, while this albedo tiles every 7.2 cm.
 const checked=cloth.clone(),motif=new Uint8Array(128*128*4)
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const warp=x%64,weft=y%64
  const light=(warp<23&&warp%6<3?1:0)+(weft<23&&weft%6<3?1:0)
  const stripe=x<3||y<3
  const byte=250-43*light-(stripe?56:0)-((x+y)%3)*4
  motif.set([byte,byte-(stripe?40:0),byte-(stripe?55:0),255],4*(y*128+x))
 }
 const check=new T.DataTexture(motif,128,128)
 check.colorSpace=T.SRGBColorSpace;check.wrapS=check.wrapT=T.RepeatWrapping
 check.generateMipmaps=true;check.minFilter=T.LinearMipmapLinearFilter
 check.magFilter=T.LinearFilter;check.anisotropy=4;check.repeat.setScalar(1/.072);check.needsUpdate=true
 checked.map=check
 const bins=new Map([[wood,[]],[cloth,[]],[gold,[]],[hide,[]],[checked,[]]])
 let fabric=cloth
 const brass=0xd5af7a, copper=0x855232, cream=0xffeed5
 function add(m,g,color,shade){
  const pos=g.attributes.position,c=new T.Color(color)
  const rgb=new Float32Array(3*pos.count)
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   const depth=T.MathUtils.clamp((z-4.77)/.51,0,1)
   const f=(.36+.64*depth)*(shade?shade(x,y,z,i):1)
   rgb[3*i]=f*c.r;rgb[3*i+1]=f*c.g;rgb[3*i+2]=f*c.b
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  bins.get(m).push(g)
 }
 function panel(m,x,y,z,w,h,d,color=0xffffff,r=.003,turn=0,shade){
  const g=bevel(w,h,d,Math.min(r,.46*Math.min(w,h,d))).clone()
  if(m===wood){
   const uv=g.attributes.uv,ns=g.attributes.normal
   for(let j=0;j<uv.count;j++){
    const u=uv.getX(j)*(abs(ns.getX(j))>.7?d:w),v=uv.getY(j)*(abs(ns.getY(j))>.7?d:h)
    if(h>w)uv.setXY(j,u+.67*x,v*.43+z)
    else uv.setXY(j,v*1.7+y,u*.55+.32*x)
   }
  }
  add(m,g.rotateY(turn).translate(x,y,z),color,shade)
 }
 function tube(m,points,r,color,n=10){
  const line=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
  add(m,new T.TubeGeometry(line,n,r,7),color)
 }
 function rod(x,X,y,z,r,color){
  add(gold,new T.CylinderGeometry(r,r,X-x,20).rotateZ(PI/2).translate((x+X)/2,y,z),color)
 }
 // Centre reveal, dark recessed toe kick, lipped drawer faces and trim.
 panel(wood,2.08,.04,4.995,1.964,.08,.452,0x543f39)
 panel(wood,2.08,1.167,4.735,1.984,2.31,.044,0xb0876d)
 for(const x of [1.1,2.08,3.06]){
  panel(wood,x,1.194,5.005,.036,2.272,.562)
  panel(gold,x,1.194,5.286,.003,2.267,.0017,brass)
 }
 for(const x of [1.59,2.57]){
  for(const y of [.092,.372,.716]){
   panel(wood,x,y,5.02,.945,.031,.527)
   panel(gold,x,y+.006,5.284,.939,.003,.002,brass)
  }
  panel(wood,x,.229,5,.94,.264,.46,0x7e5344)
  panel(wood,x,.23,5.257,.932,.251,.038)
  for(const dx of [-.077,.077])panel(gold,x+dx,.282,5.29,.012,.016,.039,brass)
  rod(x-.084,x+.084,.282,5.309,.0065,brass)
  rod(x-.472,x+.472,2.203,5.025,.014,brass)
  for(const s of [-1,1])rod(x+s*.453-.02,x+s*.453+.02,2.203,5.025,.025,copper)
 }
 // Draped stacks of folded knitwear have
 // slightly unequal plies and a darker compression band along the bottom.
 function stack(x,z,w,hues){
  let y=.3875
  for(const [i,color] of hues.entries()){
   const h=.066+.012*cos(i*5+x),d=w*1.098
   const g=bevel(w,h,d,.028).clone(),p=g.attributes.position
   for(let j=0;j<p.count;j++){
    const u=p.getX(j),v=p.getY(j),s=p.getZ(j)
    p.setXYZ(j,u+.004*sin(s*31+i),v+.004*sin(36*u-9*s+x+i),s+.003*cos(u*23+i))
   }
   g.computeVertexNormals()
   add(cloth,g.rotateY(.089*sin(i*4+x)).translate(x+.012*cos(5*i),y+h/2,z),color,
     (X,Y)=>.46+.8*sin(PI*T.MathUtils.clamp((Y-y)/h,0,1)))
   // Soft doubled leading edge and the small return tucked into its hem.
   const angle=.089*sin(i*4+x),ax=x+.012*cos(5*i)
   for(const side of [-1,1]){
    const fold=[-.45,-.26,0,.26,.45].map(k=>{
     const forward=d*.5-.004-.01*Math.pow(k*2,6)
     return [ax+w*k*cos(angle)+forward*sin(angle),y+h*(.5+.14*side)+.003*cos(k*11+i),z-w*k*sin(angle)+forward*cos(angle)]
    })
    tube(cloth,fold,.009,color,11)
   }
   y+=h-.003
  }
 }
 stack(1.37,5.056,.353,[0x3e4750,0x938374,0xfdf0db,0xb7ada1])
 stack(1.795,5.065,.329,[0xa79279,cream,0xfaf4ec])
 stack(2.797,5.056,.328,[0x614b3c,0x3e3735,0xbb9279])
 // Small leather top-handle bag on the middle shelf.
 const ox=2.355
 panel(hide,ox,.49,5.147,.332,.201,.139,0x6e2e1d,.032)
 panel(hide,ox,.528,5.206,.314,.101,.035,0x903f28,.017)
 for(const z of [5.115,5.183]){
  tube(hide,[[ox-.087,.572,z],[ox-.061,.661,z],[ox,.676,z],[ox+.061,.661,z],[ox+.087,.572,z]],.007,0x52271c,17)
  for(const dx of [-.087,.087])panel(gold,ox+dx,.588,z,.023,.013,.019,brass)
 }
 panel(gold,ox,.502,5.23,.046,.028,.017,brass)
 panel(hide,ox,.503,5.241,.013,.007,.006,0x362019)

 // A sewn panel is parameterised around a closed cross-section. Separate
 // centre lines for each sleeve let the cuffs hang clear of the jacket.
 function drape(N,M,point,at,color){
  const g=new T.BufferGeometry(),p=[],uv=[],idx=[],occlusion=[]
  for(let j=0;j<=M;j++){
   const t=j/M
   for(let i=0;i<N;i++){
    const a=i*2*PI/N,[x,y,z,ao]=point(a,t)
    p.push(...at(x,y,z));uv.push(z+.24*x,y)
    occlusion.push(ao)
    if(j===M)continue
    const k=j*N+i,l=j*N+(i+1)%N
    idx.push(k,l,k+N,l,l+N,k+N)
   }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  add(fabric,g,color,(x,y,z,i)=>occlusion[i])
 }
 function garment(x,angle,length,color,seed,shirt=false){
  const A=cos(angle),B=sin(angle),at=(u,v,w)=>[x+A*u+B*w,2.068+v,5.025-B*u+A*w]
  fabric=(color===0xc59978||color===0x8998a4)?checked:cloth
  const chest=shirt ? .036:.042,drop=(shirt ? .626:.699)+.027*cos(seed)
  // Hooks contact the top of the 28 mm rail. Natural wood yokes lie inside
  // the sloping shoulders, visible only through the opening in the collar.
  tube(gold,[[x,2.035,5.025],[x,2.125,5.025],[x,2.177,4.992],[x,2.21,5],[x,2.22,5.025],[x,2.209,5.05],[x,2.174,5.05]],.0036,brass,18)
  tube(hide,[-1,-.78,-.25,0,.25,.78,1].map(s=>at(0,-.029-.117*abs(s),.185*s)),.012,0xa7693e,16)
  const ease=T.MathUtils.smoothstep
  function body(a,t){
   const u=cos(a),v=sin(a),open=ease(t,0,.082),hem=ease(t,.73,1)
   const arc=a*9+.83*sin(3*a+seed)+t*2.3+1.62*sin(t*4+seed)
   const fold=.008*sin(arc)+.003*sin(17*a-3*t+seed)+.004*cos(7*a+9*t)
   const base=chest+.011*sin(t*4.2)+hem*.01
   const width=.058+open*(.145+.006*sin(seed))+.018*hem+.005*cos(11*t+seed)
   const placket=exp(-440*v*v)*Math.max(0,u)
   return [u*(base+open*fold+.005*placket)+.009*sin(6*t+seed)*t,
     -t*length-.041*Math.max(0,u)**4*(1-open)+hem*(.012*sin(4*a+seed)+.009*cos(6*a)),
     v*width+.006*sin(6*t+seed)*open+open*fold*v,
     (.51+.44*abs(v)+.13*fold/.008)*(.6+.4*open)]
  }
  drape(40,26,body,at,color)
  // Rolled collar with a lower front and lifted back.
  drape(24,5,(a,t)=>{
   const u=cos(a),v=sin(a),b=1+.12*sin(t*PI)+.13*t
   return [u*chest*b,(shirt ? .034:.052)-.036*Math.max(0,u)-(shirt ? .055:.073)*t-.021*u,v*.062*b,.87+.16*t]
  },at,color)
  for(const side of [-1,1]){
   // Fold the shirt collar down in two pointed panels against the chest.
   const lapel=new T.PlaneGeometry(1,1,6,8),q=lapel.attributes.position
   for(let k=0;k<q.count;k++){
    const u=.5+q.getX(k),t=.5-q.getY(k)
    const depth=.012+u*.062+t*(.025-.036*u)
    const y=.018-.015*(1-u)-t*((shirt ? .065:.116)-.026*u)
    const bow=.009*sin(u*PI)*sin(t*PI)
    const x=chest*(1-.55*u*u)*(1-t)+(.041+.018*u)*t+bow
    q.setXYZ(k,...at(x,y,side*depth))
   }
   lapel.computeVertexNormals()
   add(cloth,lapel,color)
   function sleeve(a,t){
    const u=cos(a),v=sin(a),cap=ease(t,0,.113)**.5
    const taper=.085+.915*cap
    const elbow=exp(-((t-.58)**2)*46),wrinkle=elbow*sin(43*t+3*u+seed)+.32*sin(23*t+5*u+seed)
    const r=(.065-.023*t+.0095*wrinkle+.0025*sin(a*6+5*t+seed))*taper
     +.0028*sin(a*5+t*5+seed)*cap
    const path=.148+.062*cap+.018*sin(5*t+seed)*t
    return [u*(r*.64+.003*sin(7*a+4*t+seed))+.019*t+.012*sin(t*6+seed),
      -.064-t*drop+.004*wrinkle+.008*u*t,
      side*path+v*(r+.002*sin(8*a+seed+t*5))+.006*wrinkle,
      (.45+.52*cap+.14*wrinkle+.13*cos(5*a+seed))*(.83+.18*v*side)]
   }
   drape(20,24,sleeve,at,color)
   drape(20,4,(a,t)=>{
    const [u,v,w,f]=sleeve(a,.916+.087*t)
    return [u+.002*cos(a),v,w+.002*sin(a),(.68+.37*sin(t*PI))*f]
   },at,color)
   const [u,v,w]=sleeve(0,.952)
   add(gold,new T.SphereGeometry(.0055,7,5).translate(...at(u+.002,v,w)),shirt?0xf8e9cd:0x644a3c)
  }
  for(let j=0;j<(shirt ? 5 : 3);j++){
   const [u,v,w]=body(0,(.216+.115*j)/length)
   add(gold,new T.SphereGeometry(shirt ? .005:.0075,8,5).translate(...at(u+.002,v,w)),shirt?0xe7d9c6:0x60432b)
  }
 }
 // Slight yaw variations make the asymmetric cuffs and collars legible from
 // the diagonal entry, while keeping the hangers spaced along each rail.
 const garments=[
  [1.24,-.23,1.11,0x292738],[1.374,-.26,.86,0xd3b095],
  [1.51,-.31,.756,0xfffaf1,true],[1.644,-.29,.798,0xc6c9ce,true],
  [1.79,-.27,1.16,0x64382c],[1.916,-.33,.97,0xb69a76],
  [2.213,-.25,1.032,0x45403c],[2.343,-.22,.864,0x8998a4,true],
  [2.454,-.27,.802,0xffefd1,true],[2.596,-.34,.936,0x353945],
  [2.785,-.32,1.18,0xc59978],[2.912,-.31,.897,0xfff8e9]
 ]
 garments.forEach(([x,a,h,c,shirt],i)=>garment(x,a,h,c,i*2.73,shirt))
 const group=new T.Group();group.name='Walnut dressing room'
 for(const [m,batch] of bins){
  m.vertexColors=true
  const mesh=new T.Mesh(mergeGeometries(batch),m)
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
 }
 scene.add(group)
}
