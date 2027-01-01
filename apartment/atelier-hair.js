// Chestnut waves. Guide curves and individual wisps share the same root frames.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
const {sin,cos,PI,max,min,pow}=Math, tau=2*PI
const smooth=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
export function coiffure(head,lower,{mat,ell,patch,strand,add,C,V}){
 let seed=184533
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const shell=mat(0x362b29,.88)
 shell.name='Shadow roots'
 // A dark nape behind the ear keeps the underlayers in shadow when the head turns.
 ell(head,shell,0,23,-53,109,134,111)
 ell(head,shell,0,-21,-86,105,113,78)
 ell(head,shell,-6,119,24,69,34,48)
 ell(head,shell,0,104,-18,84,55,85)
 const hair=mat(0xffffff,.78,{vertexColors:true})
 hair.name='Chestnut silk'
 hair.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 flow; varying vec3 hairFlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   hairFlow=flow;
   #include <begin_vertex>`)
  shader.fragmentShader='varying vec3 hairFlow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float t=hairFlow.y,phi=1.25;
   float u=hairFlow.x+.005*sin(14.*t+phi)+.003*sin(39.*t-phi);
   float xf=fwidth(u);
   float streak=sin(207.345*u+phi)+cos(314.159*u+sin(19.*t))+.76*sin(119.38*u-phi);
   float fine=sin(647.17*u+phi)+sin(1061.86*u+.45*cos(8.*t));
   float coarse=sin(50.265*u+phi)+.48*cos(81.68*u-t*12.);
   float fleck=streak*(1.-smoothstep(.005,.022,xf))+.82*fine*(1.-smoothstep(.001,.008,xf));

   vec3 l=normalize(vec3(-.51,.48,1.0));
   float a=hairFlow.z;
   float b=a+.22;
   float primary=exp(-25.*a*a)*max(0.,dot(normal,l));
   float secondary=exp(-18.*b*b)*max(0.,dot(normal,vec3(.4,.23,.86)));
   vec3 spec=vec3(.94,.83,.76)*(.044*primary+.019*secondary);
   outgoingLight=(outgoingLight+spec*(.48+.14*max(-1.,fleck)))*max(.36,1.+.087*fleck+.067*coarse);
   #include <opaque_fragment>`)
 }
 const detail=mat(0xffffff,.85,{vertexColors:true})
 detail.name='Groom | loose strands'
 const shades=[0x3e312c,0x4f3e39,0x5d4c45,0x66534a,0x604c43,0x6c5950,0x503f39,0x55423b].map(C)
 const verts=[],rgb=[],index=[]
 // Ultra-fine tapered ribbons. Follow the main guide, arching at different
 // rates so that the ends separate at silhouettes and catch the light.
 function filament(list,radius,tone,phase,back){
  let base=verts.length/3
  for(let j=0;j<list.length;j++){
   const v=j/(list.length-1),c=list[j],n=list[min(list.length-1,j+1)].clone().sub(list[max(j-1,0)]).normalize()
   const r=radius*pow(max(.0001,sin(PI*v)),.45)
   const a=V(0,0,back?-1:1).cross(n).normalize().multiplyScalar(r).applyAxisAngle(n,.52*sin(v*9+phase))
   const color=tone.clone().multiplyScalar((.47+.44*smooth(v*5))*(.95+.2*sin(v*16+phase)))
   verts.push(c.x-a.x,c.y-a.y,c.z-a.z,c.x+a.x,c.y+a.y,c.z+a.z)
   rgb.push(color.r,color.g,color.b,color.r,color.g,color.b)
   if(j){const i=base+2*j;index.push(i-2,i-1,i,i,i-1,i+1)}
  }
 }
 function wave(path,width,depth,tone,count,twist=.5,back=false,face=false){
  const guides=path.map(p=>V(...p))
  // Cubic B-spline control polygon smoothing. Keep the part and the fine tips fixed.
  for(let j=0;j<2;j++){
   const old=guides.slice()
   for(let i=2;i<old.length-1;i++){
    const f=i===2?.066:(back?.16:.139)
    guides[i]=old[i].clone().multiplyScalar(1-2*f).addScaledVector(old[i-1],f).addScaledVector(old[i+1],f)
   }
  }
  const curve=new T.CatmullRomCurve3(guides),n=back?14:width>13?19:width<4?7:14
  const segments=path.length*(face?8:back?4:6),phase=random()*tau,centers=curve.getSpacedPoints(segments)
  const tangent=centers.map((_,i)=>centers[min(i+1,segments)].clone().sub(centers[max(i-1,0)]).normalize())
  const axis=tangent.map((a,i)=>V(0,0,back?-1:1).cross(a).normalize().applyAxisAngle(a,twist*sin(i/segments*6+phase)))
  const normal=tangent.map((a,i)=>a.clone().cross(axis[i]).normalize())
  function sample(i,angle,lift){
   const t=i/segments
   const w=(.04+.96*smooth(t*(face?7:5)+.14))*(1-.999*pow(t,back?1.87:2.93))
   const r=w*(1+.013*sin(5*angle+7*t+phase)+.006*sin(8*angle+3*t+phase))
   return centers[i].clone().addScaledVector(axis[i],(width*r+lift)*cos(angle)).addScaledVector(normal[i],(depth*r+lift)*sin(angle))
  }
  const flow=[]
  const obj=patch(lower,hair,n,segments,(u,v)=>sample(Math.round(v*segments),tau*u,0).toArray(),(x,y,z,u,v)=>{
   const tan=tangent[Math.round(v*segments)]
   flow.push(u,v,-.47*tan.x+.52*tan.y+.715*tan.z)
   const f=(.51+.56*smooth(v*5.1))*(1+.09*sin(u*8*tau+phase)+.06*cos(u*7*tau-v*6+phase))
   return shades[tone].clone().multiplyScalar(f)
  })
  obj.geometry.setAttribute('flow',new T.Float32BufferAttribute(flow,3))
  for(let j=0;j<count;j++){
   const loose=j%6===0,a=random()*3.28-.065,s=random()*tau,h=random(),r=random()
   const tint=shades[tone].clone().multiplyScalar(r<.42?.56+.63*r:1.13+.67*h)
   const strand=[]
   for(let i=0;i<=segments;i++){
    const t=i/segments
    const angle=a+.10*sin(t*8+s)+.04*cos(t*19+s)
    const lift=(.32+random()*.09+pow(.5+.5*cos(t*11+s),2)*(loose?3+5*h:1.4*h))*sin(t*PI)
    strand.push(sample(i,angle,lift))
   }
   filament(strand,loose?.067+random()*.045:.071+random()*.08,tint,s,back)
  }
 }
 // The crown and nape fan out to either side of the part.
 for(const side of [-1,1]){
  const p=(x,y,z)=>[side*x-8+smooth((70-y)/155)*6,y,z]
  for(let j=0;j<=12;j++){
   const q=j/12,phase=side+j*.64,k=cos(q*PI/2),a=sin(q*PI/2)
   const rear=[p(1,138,-21),p(46*k,150,-28-35*a),p(96*k,94,-52-78*a),p(124*k,24,-55-117*a),p(118*k,-48,-68-111*a)]
   const length=379+48*cos(phase)
   for(let i=1;i<=9;i++){
    const t=i/9
    rear.push(p((121+48*t)*k+20*cos(phase+t*10),-48-t*length,-82-88*a-65*t+15*sin(phase+t*10)))
   }
   wave(rear,29,24,[2,1,0,2,1,4][j%6],4,.36,true)
  }
  // Long inner layers anchor the lower curls at the nape.
  for(let j=0;j<7;j++){
   const q=j/6,k=sin(j*1.1+side*.55)
   const path=[p(57*q,66,-113),p(59*q,-27,-142),p(86*q,-128,-168),
    p(111*q+11*k,-195,-181),p(129*q+23*k,-246,-190+8*k),p(137*q-13*k,-297,-179),
    p(147*q-17*k,-337,-169),p(155*q+19*k,-386,-176),p(167*q+37*k,-457+25*k,-165)]
   wave(path,21,19,[2,1,2,1,4,3,1][j],2,.25,true)
  }
  // Backing volume rolls toward the viewer at the temple, then slips behind
  // the collar. The larger windward sweep is over the wearer's right eye.
  for(let i=0;i<11;i++){
   const q=i/10,z=80-165*q,fr=sin(q*PI),phase=i*2.43+side*2.2,r=sin(phase),f=cos(phase),w=side<0?1:0
   const path=[p(-2,92+54*sin(q*2.6),z-28),p(21,115+35*sin(q*2.6),z+1),
    p(53,115+17*fr+12*r,z+2),p(90,83+12*fr+12*r,z-8),
    p(112+9*fr,39+14*r,z-19),p(116+11*fr+5*w,-13+18*f,z-36),
    p(116+12*fr+9*w+10*r,-65+14*r,z-49),p(119+11*fr+8*r,-120+18*f,z*.82-73),
    p(146+19*r,-175+17*r,z*.53-122),p(157+22*f,-215,z*.5-156),
    p(150+23*r,-266+13*r,z*.5-165),p(168+20*r,-317,z*.6-166),
    p(184+21*f,-365+10*r,z*.6-153),p(154+38*r,-401-30*f,z*.6-122)]
   wave(path,20+random()*4,17+random()*3,[1,2,4,3,6,1,2][i%7],i<5?11:4,.45)
  }

  // Parting follows a curved line towards the crown. The inner and outer
  // layers part at different heights and wave at slightly different rates.
  const wind=side<0?1:0
  const root=(k,j)=>p(-4+7*k,90+10*k+2*sin(j),61+5*k)
  const front=(k,j)=>{
   const r=sin(5*j+side),m=cos(3*j+side*1.7),h=sin(2*j+side*.7)
   return [root(k,j),p(3+7*k,97+12*k+2*r,80-3*k),
    p(31+6*k,100+15*k+3*h,85-5*k+3*m),p(55+10*k,90+14*k+6*r,84+4*m-7*k),
    p(76+19*k,66+14*k+7*h,77+6*r-3*k),p(90+24*k,26+26*k+10*m,70+8*h-6*k),
    p(98+33*k+10*wind,3+6*r+14*k,63+10*m-7*k),
    p(101+26*k+23*wind+13*r,-21+27*h,53+8*h-10*k),
    p(102+26*k+19*wind+19*r,-73+18*h,36+19*m-12*k),
    p(91+32*k+21*h,-130+26*m,24+24*r-15*k),
    p(125+33*k+22*m,-166+19*r,-33+12*h-17*k),
    p(156+27*k+19*h,-202+18*r,-112+19*m),
    p(151+18*k+17*r,-244+18*m,-147+12*h),
    p(135+14*k+16*m,-298+26*r,-153+10*h),p(148+16*k+18*r,-338+32*h,-149+14*r)]
  }
  for(let j=0;j<11;j++){
   const k=j/10
   wave(front(k,j),10+4*k,8+3*random(),[1,2,4,3,1,2,4,5,3,4,2][j],13,.36,false,true)
  }
  // Roots interlock in slightly staggered rows with a single crossing veil.
  for(let j=0;j<4;j++){
   const q=j/3,h=sin(j*3.6+side)
   wave([p(-5,95,57),p(3,100+4*q,78),p(11,106+4*h,87),p(25,111+3*q,91),
    p(54+q*6,94+5*h,87),p(81,64+6*h,77),p(103,34+4*h,53),p(119,-16,38)],
    5+2*q,4+q,1+j%3,4,.24,false,true)
  }
  if(side>0)wave([p(-8,91,63),p(1,97,79),p(11,109,88),p(26,113,92),p(52,100,89),p(78,85,77)],
    7,5,1,4,.13,false,true)
  // Smaller, interrupted curls on top of the core. Thin tapered tips
  // deliberately stop at different places between ear and shoulder.
  for(let j=0;j<16;j++){
   const k=(j+.5)/16,r=sin(1.59*j),h=cos(2.3*j),a=random()
   const path=front(k,j+1.4).slice(0,10+j%5).map(([x,y,z],i)=>{
    const t=smooth((i-1)/4)
    return [x+side*t*(7*sin(i*.7+r)+3*r),y+t*6*h,z+(5.5+6*a+4*cos(i*.8+h))*t]
   })
   wave(path,1.6+3*a,1.2+2.8*a,[1,4,2,3,6,2][j%6],4,.62,false,true)
  }
  for(let j=0;j<5;j++){
   const k=sin(j*1.57+side),d=cos(j*1.23)
   wave([p(81,40,-10),p(92,-21,-5),p(91+5*k,-62,-10),
    p(88+8*k,-100,2+11*j),p(87+9*k,-127,-8+8*j),p(103+12*d,-151,-30+8*j),
    p(136+11*k,-182,-65),p(138,-239,-131),p(126,-312,-142)],16,12,[1,0,1,6,1][j],4,.22,false,true)
  }
  // Face-framing hairs run inside the volume without crossing the eye.
  function silk(path,rad,col,sections=66){
   const points=new T.CatmullRomCurve3(path.map(p=>V(...p))).getSpacedPoints(sections)
   filament(points,rad,col,random()*tau,false)
  }
  for(let j=0;j<26;j++){
   const k=random(),r=random(),h=random(),m=sin(2*j),a=cos(j*7.4)
   const guide=[p(-4,89+12*k,62),p(13,98+5*h,82),p(46+4*r,89+9*k,90),
    p(72+9*k,67+9*a,86),p(84+12*k+2*a,28+5*m,79+3*m),
    p(93+19*r+4*m,-11+17*a,69),p(88+20*r+9*a,-56+17*m,56),
    p(83+19*h+7*m,-94+13*a,46),p(93+29*h,-143+18*m,30),p(142,-181,-39)]
   silk(guide.slice(0,7+j%4),.047+.059*h,shades[j%7],64)
  }
  // Separated flyaways at the outer silhouette, not a continuous halo.
  for(let j=0;j<44;j++){
   const r=random(),h=random(),m=sin(j*.21+side),w=cos(j*.4),c=sin(j*.56+1)
   const path=[p(5,103,77),p(38,107+h*13,85),p(78+11*r,84+13*w,79),
    p(108+16*r+13*m,42+20*w,64),p(119+17*wind+18*m,-5+34*w,52+18*c),
    p(128+15*wind+19*m,-60+35*w,39+14*w),p(112+21*m+12*r,-110+27*c,22),
    p(142+25*c,-158+17*w,-12),p(176+28*m,-190+21*c,-81)]
   silk(path,.045+r*.038,shades[j%7].clone().multiplyScalar(.78+.65*h))
  }
  // The skin-to-hair transition is made of overlapping tapered fibres.
  for(let j=0;j<240;j++){
   const q=random(),r=random(),k=random(),a=q*PI*.47
   const x=76*sin(a),y=87-43*(1-cos(a))+4*sin(q*5.5)+6*r,z=79-12*q*q
   const path=[p(x-4,y-5,z-7),p(x+1,y+2+6*k,z+2+2*r),p(x+17,y+10+6*k-9*q,z+7),p(x+39,y+14-21*q,z+7),p(x+60,y-7-26*q,z-4)]
   silk(path,.058+r*.071,shades[j%7],22)
  }
  // A tapered veil around the temples follows the jaw in a loose arc.
  for(let j=0;j<4;j++){
   const f=sin(4*j+side),k=cos(7*j+1),a=side>0?7:0
   wave([p(29,103,78),p(58,88,90),p(76+3*k,63+4*f,81),
     p(87+a+3*k,29+3*f,77),p(94+a+4*f,0,66),p(95+a+8*k,-43+7*f,61),
     p(88+a+8*f,-78+10*k,52),p(94+12*k,-105+18*f,42),
     p(108+13*f,-143+14*k,9),p(137,-180,-66)],1.2+.56*f,.78+.32*k,2+j%3,7,.34,false,true)
  }
  // Start thin scattered hairs at the parting, then sweep them
  // on top of the cover hair so the central dark seam is broken up.
  for(let i=0;i<148;i++){
   const q=i/148,r=random(),k=random(),j=random()
   const offset=side>0?-5:5
   const width=(.053+.073*r)
   const path=[
    p(offset-5*k,87+5*r,69),p(offset-2+4*j,94+7*r,82+6*r),
    p(offset+7+6*j,101+7*k,94+3*q),p(offset+23+8*j,107+8*k,96+3*k),
    p(offset+39+12*j,105+9*r,94),p(71,78+10*j,79)]
   silk(path,width,shades[i%7].clone().multiplyScalar(.48+.57*k),27)
  }
  // An uneven crossing at the part creates a small arch just below the frames.
  for(let j=0;j<130;j++){
   const h=random(),r=random(),k=random()
   silk([p(-4*h,90+7*r,63),p(2*k,94+8*h,76),p(8+4*r,97+12*h,87),
     p(26+7*h,100+11*k,90),p(44+9*r,95+4*k,88),p(71,78,80)],.091+.085*k,shades[j%7],27)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geometry.setIndex(index)
 geometry.computeVertexNormals()
 add(lower,geometry,detail).name='Groom | loose strands'
}
