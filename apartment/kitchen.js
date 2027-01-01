import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {bevel} from './furniture.js'

// All cabinetry, appliances and plumbing share the same rotated shop datum.
// X runs along the countertop. The edge at Z=.34 faces the coffee island.
export function kitchen(scene,maps){
 const run=new T.Group()
 run.name='Kitchen · gallery'
 run.position.set(4.52,0,1.06)
 run.rotation.y=.235
 scene.add(run)
 const pi=Math.PI
 const material=(name,color,metalness,roughness)=>new T.MeshStandardMaterial({name,color,metalness,roughness})
 const satin=material('Satin nickel',0xece6df,.76,.32)
 const bright=material('Polished fittings',0xfefdfc,.93,.127)
 const bronze=material('Aged brass',0xd7a66b,.69,.27)
 const enamel=material('Black enamel',0x232427,.41,.197)
 const iron=material('Cast iron',0x282522,.38,.62)
 const gasket=material('Reveals',0x141315,.1,.78)
 const oil=material('Olive glass',0x363712,.37,.18)
 const copper=material('Hammered copper',0xd38155,.75,.25)
 const ceramic=material('Glazed stoneware',0xeee8d9,.01,.27)
 const wood=maps.american_walnut_veneer.clone()
 wood.name='Walnut kitchen'
 wood.color.set(0xedc59d)
 const stone=maps.marble_01.clone()
 stone.name='Honed stone'
 stone.color.setRGB(1.8,2.17,3.15)
 stone.normalScale.setScalar(.42)
 stone.roughness=.61
 // Low-contrast directional brushing, elongated horizontally on door faces.
 let seed=131
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const grain=new Uint8Array(64*512*4)
 for(let y=0;y<512;y++){
  const light=218+18*random()
  for(let x=0;x<64;x++){
   const j=(64*y+x)*4
   grain[j]=grain[j+1]=grain[j+2]=light+17*random()
   grain[j+3]=255
  }
 }
 const grainMap=new T.DataTexture(grain,64,512)
 grainMap.needsUpdate=true
 grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping
 grainMap.repeat.set(1,3)
 grainMap.magFilter=T.LinearFilter
 grainMap.minFilter=T.LinearMipmapLinearFilter
 grainMap.generateMipmaps=true
 satin.map=grainMap
 const batches=new Map()
 function put(m,g,x=0,y=0,z=0){
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(g.translate(x,y,z))
  return g
 }
 function box(m,x,y,z,w,h,d,r=0,a=0){
  const g=r?bevel(w,h,d,r).clone():new T.BoxGeometry(w,h,d)
  if(m===wood){
   const {uv}=g.attributes
   for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-.5)*w+x,(uv.getY(i)-.5)*h+y)
  }
  return put(m,g.rotateY(a),x,y,z)
 }
 function cylinder(m,x,y,z,r,h,axis='y',n=24){
  const g=new T.CylinderGeometry(r,r,h,n)
  if(axis==='z')g.rotateX(pi/2)
  if(axis==='x')g.rotateZ(pi/2)
  return put(m,g,x,y,z)
 }
 function tube(m,points,r,n=16){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  put(m,new T.TubeGeometry(path,n,r,10))
 }
 function turned(m,x,y,z,profile,n=28){
  put(m,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n),x,y,z)
 }
 function pull(x,y,z,w,r=.009,m=bronze){
  for(const s of [-1,1]){
   cylinder(m,x+s*(w/2-.011),y,z+.018,r*.78,.042,'z',12)
   cylinder(m,x+s*(w/2-.011),y,z+.004,r*1.48,.007,'z',12)
  }
  cylinder(m,x,y,z+.039,r,w,'x',16)
 }

 // Flush integrated refrigerator. Partition gaskets and compressor louvers
 // sit behind the doors instead of being drawn on top of them.
 const f=-1.49
 box(wood,f,1.04,-.12,.798,2.08,.937,.005)
 box(gasket,f,1.056,.357,.743,1.99,.02)
 for(let i=0;i<8;i++)box(satin,f,.118+i*.013,.378,.714,.005,.028)
 for(const [x,y,w,h] of [[f,.406,.726,.369],[f,.739,.726,.28],[f-.184,1.412,.359,1.048],[f+.184,1.412,.359,1.048]]){
  box(satin,x,y,.392,w,h,.067,.007)
  if(y<1)pull(x,y+.075,.426,.476,.013,bright)
  else{
   const hand=x+(x<f?1:-1)*.135
   cylinder(bright,hand,1.368,.475,.013,.727)
   for(const k of [1.045,1.691])cylinder(satin,hand,k,.448,.014,.056,'z')
  }
 }
 for(let i=0;i<5;i++)box(satin,f,1.957+.016*i,.386,.72,.009,.05)
 box(wood,f,2.059,.391,.794,.039,.094,.004)
 box(enamel,f-.177,1.736,.427,.185,.037,.004)
 for(const dx of [-.061,-.05,.02,.032,.044])box(satin,f-.177+dx,1.736,.43,.005,.012,.002)

 // Inset toe kick, continuous concealed frame, varied leaf and drawer sizes.
 box(iron,0,.083,-.044,2.139,.164,.594)
 box(gasket,0,.406,-.037,2.135,.574,.624)
 box(gasket,-.414,.799,-.037,1.3,.21,.624)
 box(gasket,.651,.799,.268,.83,.21,.013)
 for(const [x,w] of [[-.21,.298],[.092,.297],[.455,.422],[.885,.431]]){
  for(const [y,h] of x<.2?[[.236,.228],[.488,.258],[.739,.229]]:[[.5,.756]]){
   box(wood,x,y,.297,w-.006,h,.044,.003)
   pull(x,y+h*.5-.055,.32,.151,.007)
  }
 }
 box(wood,1.073,.502,-.025,.028,.806,.69,.003)
 box(wood,-1.061,.505,-.031,.052,.796,.69)
 // Oven gasket, enamel glazing, rails seen through smoked glass and trim.
 const hob=-.701
 box(satin,hob,.512,.303,.662,.782,.045,.006)
 box(enamel,hob,.512,.33,.636,.754,.011)
 box(iron,hob,.417,.338,.568,.412,.008)
 for(const y of [.316,.421,.495])box(satin,hob,y,.343,.537,.004,.008)
 const smoked=material('Smoked glass',0x191616,.34,.141)
 smoked.transparent=true;smoked.opacity=.83;smoked.depthWrite=false
 box(smoked,hob,.417,.35,.586,.43,.006)
 pull(hob,.675,.339,.556,.015,satin)
 box(satin,hob,.813,.337,.628,.14,.011)
 box(gasket,hob,.811,.347,.28,.072,.009)
 for(const s of [-1,1]){
  const x=hob+s*.225
  cylinder(iron,x,.812,.35,.049,.009,'z')
  cylinder(bright,x,.812,.37,.041,.032,'z')
  cylinder(satin,x,.812,.387,.037,.008,'z')
  box(gasket,x,.838,.392,.003,.019,.002)
 }

 // One watertight slab cut to follow both exterior walls, with a bevelled
 // hole for the undermount basin. The basin extends 21 cm below the stone.
 const level=.942, sx=.632, sz=.043
 const slab=new T.Shape([[-1.09,-.34],[1.09,-.34],[1.09,.271],[.353,.805],[-1.09,.741]].map(v=>new T.Vector2(...v)))
 const cut=new T.Path(),rw=.284,rh=.204,cr=.033
 cut.moveTo(sx-rw+cr,-sz-rh)
 cut.lineTo(sx+rw-cr,-sz-rh)
 cut.absarc(sx+rw-cr,-sz-rh+cr,cr,-pi/2,0)
 cut.lineTo(sx+rw,-sz+rh-cr)
 cut.absarc(sx+rw-cr,-sz+rh-cr,cr,0,pi/2)
 cut.lineTo(sx-rw+cr,-sz+rh)
 cut.absarc(sx-rw+cr,-sz+rh-cr,cr,pi/2,pi)
 cut.lineTo(sx-rw,-sz-rh+cr)
 cut.absarc(sx-rw+cr,-sz-rh+cr,cr,pi,1.5*pi)
 slab.holes.push(cut)
 const countertop=new T.ExtrudeGeometry(slab,{depth:.036,bevelThickness:.003,bevelSize:.003,bevelSegments:3,curveSegments:5})
 put(stone,countertop.rotateX(-pi/2),0,level-.039,0)
 box(stone,-.372,1.011,-.801,1.443,.154,.035,.003,.102)
 const bowl=satin.clone()
 bowl.vertexColors=true
 bowl.name='Basin · satin'
 const verts=[],normUV=[],colors=[],inds=[]
 const profile=[[.307,.227,.049,-.039,.62],[.287,.207,.034,-.039,.83],[.281,.201,.033,-.044,.86],
  [.278,.198,.033,-.05,1],[.267,.187,.037,-.185,.63],[.265,.185,.04,-.197,.52],
  [.258,.178,.043,-.205,.5],[.247,.167,.046,-.209,.57],[.235,.155,.051,-.21,.71],[.043,.043,.042,-.217,.78]]
 const count=40
 profile.forEach(([w,h,r,dy,l],i)=>{
  for(let j=0;j<count;j++){
   const corner=Math.floor(j/10),a=pi*.5*(corner+(j%10)/9)
   const x=(corner===0||corner===3?1:-1)*(w-r)+r*Math.cos(a)
   const z=(corner<2?1:-1)*(h-r)+r*Math.sin(a)
   verts.push(x,dy,z);normUV.push(x*2,z*2+dy);colors.push(l,l,l)
   const u=i*count+j,v=i*count+(j+1)%count
   if(i)inds.push(u-count,u,v,v,v-count,u-count)
  }
 })
 const sink=new T.BufferGeometry()
 for(const [name,src,size] of [['position',verts,3],['uv',normUV,2],['color',colors,3]])sink.setAttribute(name,new T.Float32BufferAttribute(src,size))
 sink.setIndex(inds);sink.computeVertexNormals()
 put(bowl,sink,sx,level,sz)
 cylinder(bright,sx,.725,sz,.054,.004)
 cylinder(gasket,sx,.728,sz,.039,.002)
 cylinder(satin,sx,.73,sz,.032,.003)
 for(let i=0;i<12;i++)cylinder(iron,sx+.023*Math.cos(i*pi/6),.732,sz+.023*Math.sin(i*pi/6),.004,.001,'y',8)
 cylinder(bright,sx,.734,sz,.007,.005)
 // Swept goose neck, separate pull-down wand, sprung mixer and soap pump.
 const x=sx-.011,z=-.242
 turned(bright,x,level,z,[[.035,0],[.035,.006],[.024,.011],[.024,.139],[.019,.146],[.018,.234],[0,.234]])
 const bend=[]
 for(let i=0;i<=20;i++)bend.push([x,1.174+.13*Math.sin(i*pi/20),z-.13*Math.cos(i*pi/20)+.13])
 tube(bright,bend,.018,32)
 cylinder(satin,x,1.142,z+.26,.021,.079)
 cylinder(bright,x,1.107,z+.26,.022,.011)
 cylinder(iron,x,1.1,z+.26,.016,.005)
 cylinder(bright,x+.033,1.025,z,.024,.059,'x')
 cylinder(bright,x+.05,1.072,z,.006,.114)
 cylinder(satin,x+.19,.987,z,.019,.098)
 cylinder(bright,x+.19,1.047,z,.013,.034)
 cylinder(bright,x+.19,1.059,z+.032,.006,.071,'z')

 // Black-glass range, enamel wells, gas jets and cast iron support grids.
 box(satin,hob,.946,.005,.67,.012,.539,.004)
 box(enamel,hob,.956,.005,.664,.01,.533,.003)
 for(const s of [-1,1])for(const t of [-1,1]){
  const x=hob+.155*s,z=-.025+.115*t,r=s*t>0?.076:.058
  cylinder(iron,x,.967,z,r+.026,.012)
  cylinder(bronze,x,.978,z,r,.018)
  cylinder(iron,x,.991,z,r+.003,.011)
  for(let j=0;j<16;j++){
   const a=j*pi/8
   box(gasket,x+r*Math.cos(a),.981,z+r*Math.sin(a),.004,.009,.005,0,-a)
  }
  for(let j=0;j<4;j++){
   const a=pi*.5*j,dx=Math.cos(a),dz=Math.sin(a)
   const l=j%2?.071:.114
   box(iron,x+(.039+l/2)*dx,1.011,z+(.039+l/2)*dz,l,.017,.012,0,-a)
   box(iron,x+(.032+l)*dx,.987,z+(.032+l)*dz,.013,.047,.012)
  }
 }
 for(const x of [hob-.305,hob,hob+.305])box(iron,x,.987,-.025,.013,.028,.465)
 for(const z of [-.25,-.025,.2])box(iron,hob,.987,z,.623,.028,.014)
 for(let i=-1.5;i<=1.5;i++){
  cylinder(satin,hob+.099*i,.977,.245,.024,.036)
  box(iron,hob+.099*i,.997,.236,.002,.003,.018)
 }
 // A single copper saucepan with a rolled lip, tinned interior and rivets.
 const px=hob+.155,pz=-.14
 turned(copper,px,1.02,pz,[[0,0],[.084,0],[.092,.007],[.096,.086],[.097,.09],[.092,.092]],40)
 turned(satin,px,1.02,pz,[[.097,.09],[.097,.093],[.092,.093],[.09,.088],[.088,.017],[.083,.007],[0,.007]],40)
 tube(bronze,[[px+.089,1.081,pz],[px+.116,1.084,pz],[px+.148,1.099,pz],[px+.284,1.134,pz]],.011)
 for(const d of [-.02,.02])cylinder(bright,px+.091,1.078,pz+d,.007,.012,'x',12)
 // Chopping boards and cruets against the splashback leave clear prep space.
 box(wood,-.64,1.157,-.663,.32,.427,.029,.011,.1)
 cylinder(wood,-.64,1.345,-.663,.114,.027,'z',36)
 box(wood,-.38,1.116,-.562,.235,.341,.033,.012,.24)
 box(wood,-.386,1.319,-.561,.061,.092,.032,.012,.24)
 box(wood,-.041,.96,-.419,.316,.034,.237,.012,-.16)
 for(const [x,z,s,m] of [[-.111,-.465,1,oil],[.019,-.443,.78,copper]]){
  turned(m,x,.977,z,[[0,0],[.04,0],[.044,.005],[.044,.168*s],[.04,.186*s],[.017,.205*s],[.015,.261*s],[0,.262*s]])
  cylinder(bronze,x,.978+.263*s,z,.017,.035)
  cylinder(iron,x,.978+.29*s,z,.006,.022)
  cylinder(ceramic,x,.978+.096*s,z,.04455,.094*s,'y',28)
  cylinder(bronze,x,.978+.074*s,z,.045,.003,'y',28)
  cylinder(gasket,x,.978+.111*s,z+.044,.012,.002,'z')
 }
 for(const [x,z,r] of [[.113,-.14,.071],[.173,-.32,.055]]){
  turned(ceramic,x,level,z,[[0,0],[r*.59,0],[r*.94,.035],[r,.064],[r-.006,.064],[r*.8,.041],[0,.018]])
  cylinder(wood,x,1.01,z,r*.99,.01)
  cylinder(bronze,x,1.021,z,.014,.013)
 }
 // One draw per finish. The sink and every fitting remain true geometry.
 for(const [m,geometries] of batches){
  const merged=mergeGeometries(geometries.map(g=>g.index?g.toNonIndexed():g))
  const obj=new T.Mesh(merged,m)
  obj.name=m.name;obj.castShadow=!m.transparent;obj.receiveShadow=true
  run.add(obj)
 }
}
