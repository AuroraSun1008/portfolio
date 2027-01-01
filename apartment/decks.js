import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {bevel} from './furniture.js'

const {PI:pi,sin,cos}=Math
const turn=2*pi
const deckW=.565,depth=.45,mixerW=.376
const channels=[-.125,-.075,.075,.125]

// Print the equipment legends in millimetres in the operator's coordinate
// system. The indicators, controls, bearings and faders are separate geometry.
function panel(texture,mixer){
 const width=mixer?mixerW:deckW
 return texture(mixer?768:1024,832,(g,w,h)=>{
  g.fillStyle=mixer?'#27272a':'#979795';g.fillRect(0,0,w,h)
  g.translate(w/2,h/2);g.scale(w/(width*1000),h/(depth*1000))
  const ink=mixer?'#efede5':'#141419'
  function text(s,x,z,n=6,align='center'){
   g.fillStyle=ink;g.textAlign=align;g.font='bold '+n+'px Helvetica,Arial,sans-serif';g.fillText(s,x,z)
  }
  function bar(x,y,w,h,c=ink){g.fillStyle=c;g.fillRect(x-w/2,y-h/2,w,h)}
  if(!mixer){
   text('SWAY',-258,-189,18,'left')
   text('DIRECT DRIVE   /   S-1200',-258,-176,6,'left')
   text('QUARTZ LOCK',227,-13,7)
   text('PITCH ADJ.',227,1)
   text('START · STOP',-233,166,5.5)
   text('33',-181,168);text('45',-151,168)
   text('POWER',-252,113,6)
   for(let i=-8;i<=8;i++){
    const y=108+i*10
    bar(217,y,i%2?5:11,.86)
    if(i%2===0)text((i>0?'+':'')+i,202,y,6)
   }
   bar(231,108,4,168)
   for(let i=0;i<2;i++)bar(-181+i*30,190,26,15)
   return
  }
  text('SWAY',-150,-191,15)
  text('MX-4     ROTARY MIXER',94,-193,7)
  bar(0,-180,337,.8)
  for(const side of [-1,1]){
   bar(side*41,0,.6,335,'#747477')
   bar(side*150,0,.6,335,'#747477')
   text(side===1?'CUE':'MIC',side*166,-159)
  }
  text('MASTER',0,-160,7)
  text('L      dB      R',0,-71)
  text('MONITOR',0,70)
  text('CROSS FADER',0,162)
  text('A',-93,192,8);text('B',93,192,8)
  for(let j=-6;j<=6;j++)bar(j*12,173,1,j%3?4:8)
  for(const [i,c] of channels.entries()){
   const x=c*1000
   text('CH   0'+(i+1),x,-161,9)
   for(let j=0;j<4;j++){
    const z=-129+j*46
    text(['GAIN','HIGH','MID','LOW'][j],x,z-17)
    for(let k=-5;k<=5;k++){
     const a=k*.453
     bar(x+16*sin(a),z-16*cos(a),1.35,1.35)
    }
   }
   text('CUE',x,52)
   for(let i=0;i<11;i++){
    bar(x-9,74+i*7,i%2?5:9,.75)
    if(!(i%2))text(10-i,x-18,76+i*7,5)
   }
   bar(x,109,5,78,'#080809')
  }
  for(let k=0;k<15;k++)if(k%2===0)text([10,6,3,0,-3,-6,-12,-18][k/2],0,-51+k*7,5)
 })
}

// Alternating blank lead-ins, track bands and microgrooves. The same texture
// modulates lacquer roughness so highlights move with the room probe.
function pressing(texture,side){
 return texture(768,768,(g,w)=>{
  g.translate(w/2,w/2)
  g.fillStyle='#16161a';g.fillRect(-384,-384,768,768)
  for(let r=124;r<380;r+=1.35){
   const y=22+6*cos(r*2.3)+4*cos(r*.4)+(r%56<4?31:0)
   g.beginPath();g.arc(0,0,r,0,turn);g.lineWidth=.82
   g.strokeStyle='rgb('+y+','+y+','+(y+4)+')';g.stroke()
  }
  const glow=g.createConicGradient(side?.28:.71,0,0)
  for(let i=0;i<=40;i++)glow.addColorStop(i/40,'rgba(167,180,204,'+(.22*Math.pow(Math.cos(i*pi/20),10))+')')
  g.fillStyle=glow;g.fillRect(-384,-384,768,768)
  g.beginPath();g.arc(0,0,119,0,turn);g.fillStyle=side?'#ed542b':'#ffa55d';g.fill()
  g.rotate(side?.27:-.32)
  g.fillStyle='#1c191a';g.textAlign='center';g.font='900 49px Helvetica,Arial,sans-serif';g.fillText('SWAY',0,-36)
  g.font='bold 13px Helvetica,Arial,sans-serif';g.fillText(side?'SIDE  B':'SIDE  A',0,59)
  g.font='11px Helvetica,Arial,sans-serif';g.fillText('STEREO    •    33 ⅓ RPM',0,79)
  g.fillRect(-90,23,180,2)
 })
}

export function decks(scene,steel,texture){
 const batches=new Map()
 const metal=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const grey=metal(0xbfbfbf,.61,.33)
 const silver=steel.clone()
 silver.color.set(0xf9fafb);silver.roughness=.17
 const rubber=metal(0x101014,.06,.64),shell=metal(0x292a30,.48,.34)
 const ivory=metal(0xf0ebdb,.21,.35),red=metal(0xb82f18,.13,.3)
 const led=[0xff401b,0x8affbe,0xffbb42].map(color=>new T.MeshBasicMaterial({color,toneMapped:false}))
 const face=new T.MeshStandardMaterial({map:panel(texture,false),metalness:.47,roughness:.36})
 const mix=new T.MeshStandardMaterial({map:panel(texture,true),metalness:.27,roughness:.43})
 const rimMap=texture(768,60,(g,w,h)=>{
  g.fillStyle='#292a2e';g.fillRect(0,0,w,h)
  for(let i=0;i<96;i++)for(let j=0;j<4;j++){
   g.fillStyle=j===2?'#ffffff':'#bbbcca';g.beginPath()
   g.ellipse(i*8+4,7+j*15,j===2?3.6:3,j===2?6:4,0,0,turn);g.fill()
  }
 })
 const rim=new T.MeshStandardMaterial({map:rimMap,roughness:.31,metalness:.51})
 function put(mat,g,x=0,y=0,z=0){
  if(!batches.has(mat))batches.set(mat,[])
  batches.get(mat).push(g.translate(x,y,z))
 }
 function box(m,x,y,z,w,h,d,r=0,a=0){
  const g=r?bevel(w,h,d,r).clone():new T.BoxGeometry(w,h,d)
  put(m,g.rotateY(a),x,y,z)
 }
 function disk(m,x,y,z,r,h,n=18){
  put(m,new T.CylinderGeometry(r,r,h,n),x,y,z)
 }
 function tube(mat,p,q,r,n=12){
  const a=new T.Vector3(...p),b=new T.Vector3(...q)
  const g=new T.CylinderGeometry(r,r,a.distanceTo(b),n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize()))
  put(mat,g,...a.lerp(b,.5).toArray())
 }
 function light(x,y,z,w,d,l){box(led[l],x,y,z,w,.001,d)}
 function chassis(x,w,m){
  for(const u of [-1,1])for(const v of [-1,1]){
   const px=x+u*(w/2-.049),pz=v*.177
   disk(rubber,px,.012,pz,.031,.024)
   disk(grey,px,.018,pz,.032,.007)
   disk(shell,px,.027,pz,.028,.012)
   const sx=x+u*(w/2-.015),sz=v*.21
   disk(rubber,sx,.1188,sz,.0046,.0012,10)
   box(grey,sx,.1196,sz,.006,.0007,.0011,0,.62*u)
   box(grey,sx,.1196,sz,.006,.0007,.0011,0,.62*u+pi/2)
  }
  box(rubber,x,.061,0,w-.012,.062,depth-.013,.009)
  box(shell,x,.085,0,w-.002,.023,depth-.003,.006)
  box(m===mix?shell:grey,x,.106,0,w,.024,depth,.006)
  // Isolated rubber skirt, anodised bevel and recessed headphone sockets.
  box(grey,x,.0948,.224,w-.023,.0013,.001)
  if(m===mix){
   for(const [sx,r] of [[-.136,.011],[-.109,.008]]){
    put(grey,new T.CylinderGeometry(r,r,.004,12).rotateX(pi/2),sx,.062,.22)
    put(rubber,new T.CylinderGeometry(r*.63,r*.63,.005,14).rotateX(pi/2),sx,.062,.221)
   }
   for(let j=0;j<14;j++)box(shell,.034+j*.009,.064,.219,.003,.027,.001)
  }
  put(m,new T.PlaneGeometry(w-.011,depth-.011).rotateX(-pi/2),x,.11814,0)
 }
 for(const side of [0,1]){
  const x=side?.481:-.481
  chassis(x,deckW,face)
  const spindle=x-.039
  disk(rubber,spindle,.12,0,.207,.004,88)
  disk(silver,spindle,.125,0,.205,.008,88)
  put(rim,new T.CylinderGeometry(.201,.205,.023,96,1,true),spindle,.14,0)
  disk(grey,spindle,.152,0,.201,.003,96)
  disk(rubber,spindle,.156,0,.197,.006,96)
  const vinyl=new T.MeshPhysicalMaterial({map:pressing(texture,side),roughness:1,clearcoat:.49,clearcoatRoughness:.22})
  vinyl.roughnessMap=vinyl.map
  vinyl.name='Side '+(side?'B':'A')+' · vinyl'
  put(vinyl,new T.CircleGeometry(.192,112).rotateX(-pi/2),spindle,.1592,0)
  disk(silver,spindle,.165,0,.0047,.012)
  disk(grey,spindle,.1712,0,.0042,.0015)
  // Gimbal, mass ring, height collar, cue lever and counterweight.
  const px=x+.198,pz=-.127
  disk(rubber,px,.127,pz,.068,.017,48)
  disk(grey,px,.139,pz,.061,.009,48)
  disk(shell,px,.148,pz,.052,.014,40)
  for(let j=0;j<18;j++){
   const a=turn*j/18
   box(ivory,px+.056*sin(a),.144,pz+.056*cos(a),.0009,.0017,.005,0,-a)
  }
  disk(silver,px,.158,pz,.024,.012)
  disk(shell,px,.176,pz,.018,.027)
  tube(silver,[px-.032,.183,pz],[px+.032,.183,pz],.008)
  for(const s of [-1,1])disk(grey,px+.025*s,.173,pz,.009,.043)
  tube(shell,[px,.18,pz],[px+.019,.182,pz-.078],.006)
  tube(grey,[px+.011,.181,pz-.044],[px+.018,.182,pz-.076],.021,24)
  tube(rubber,[px+.011,.181,pz-.042],[px+.012,.181,pz-.049],.022,24)
  disk(shell,px+.04,.154,pz+.047,.012,.043)
  tube(silver,[px+.04,.171,pz+.046],[px+.044,.191,pz+.079],.002)
  const hx=spindle+(side?.112:.14),hz=side?.073:.105
  const path=new T.CatmullRomCurve3([[px,.183,pz],[px-.023,.187,pz+.082],[hx+.042,.184,hz-.071],[hx+.016,.185,hz-.03],[hx,.184,hz]].map(p=>new T.Vector3(...p)))
  put(silver,new T.TubeGeometry(path,30,.0051,10))
  tube(shell,[hx+.017,.185,hz-.031],[hx+.006,.185,hz-.011],.0075)
  box(rubber,hx,.182,hz,.021,.008,.041,0,-.52)
  box(red,hx-.005,.173,hz+.009,.015,.011,.019,0,-.52)
  tube(silver,[hx-.005,.169,hz+.009],[hx-.009,.159,hz+.013],.0013,6)
  tube(silver,[hx,.185,hz],[hx+.026,.194,hz+.013],.002)
  // Pitch trim, cue controls, power and start switch.
  box(shell,x+.231,.119,.108,.006,.002,.17)
  const pitch=side?.091:.117
  box(rubber,x+.231,.125,pitch,.035,.013,.017)
  box(silver,x+.231,.132,pitch,.03,.003,.003)
  light(x+.206,.119,.014,.011,.005,1)
  disk(shell,x-.252,.132,.135,.018,.028)
  disk(silver,x-.252,.15,.135,.017,.01)
  light(x-.252,.156,.135,.011,.003,0)
  box(shell,x-.233,.12,.189,.06,.005,.036)
  box(grey,x-.233,.126,.189,.055,.009,.031)
  for(let j=0;j<2;j++){
   box(grey,x-.181+j*.03,.122,.19,.024,.007,.014)
   if(j===0)light(x-.181,.127,.189,.013,.002,0)
  }
 }
 chassis(0,mixerW,mix)
 function knob(x,z,r,a,m){
  disk(rubber,x,.122,z,r*1.23,.006,16)
  disk(m,x,.137,z,r,.025,16)
  disk(shell,x,.15,z,r*.82,.002,16)
  box(ivory,x+r*.5*sin(a),.152,z-r*.5*cos(a),.0018,.0018,r,0,-a)
 }
 for(const [i,x] of channels.entries()){
  for(let j=0;j<4;j++)knob(x,-.129+j*.046,.0114,sin(i*7+j)*.67,j?rubber:grey)
  box(shell,x,.121,.031,.03,.006,.018)
  box(i%3?ivory:led[2],x,.126,.031,.026,.006,.014)
  box(rubber,x,.12,.109,.004,.003,.077)
  const f=.081+[.004,.044,.015,.032][i]
  box(rubber,x,.13,f,.035,.018,.015)
  box(ivory,x,.14,f,.032,.002,.0021)
 }
 for(const s of [-1,1]){
  for(let j=0;j<4;j++)knob(s*.166,-.127+.065*j,.01,sin(j*13+s)*1.2,j===3?red:rubber)
  for(let j=0;j<15;j++){
   const z=-.053+.007*j
   box(rubber,s*.015,.119,z,.014,.0017,.005)
   if(j>(s===1?2:4))light(s*.015,.1205,z,.012,.004,j>7?1:j>4?2:0)
  }
 }
 knob(0,-.117,.023,.57,grey)
 knob(0,.103,.018,-.21,grey)
 box(rubber,0,.12,.188,.157,.004,.007)
 box(grey,-.017,.133,.188,.021,.022,.036)
 box(rubber,-.017,.145,.188,.003,.003,.035)
 // A single merged mesh per finish, in world coordinates for item() to
 // rebase just once. The pads touch the actual cabinet at y=.69.
 const names=['rubber','chassis','satin nickel','polished steel','ivory','trim','cue','meter','peak','turntables','mixer','strobes']
 const labels=[rubber,shell,grey,silver,ivory,red,...led,face,mix,rim]
 for(const [mat,geos] of batches){
  const data=mergeGeometries(geos.map(g=>g.index?g.toNonIndexed():g))
  data.rotateY(pi)
  const obj=new T.Mesh(data,mat)
  obj.castShadow=obj.receiveShadow=true
  obj.position.set(9.49,.69,6.716)
  obj.name='SWAY · '+(names[labels.indexOf(mat)]||mat.name)
  scene.add(obj)
 }
}
