// The boots, satchel, coat and flight scarf are articulated around the hips.
export function traveller(c,x,y,size,side,phase,run,wind,angle){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(side*size/100,size/100)
 function path(fill,d,stroke='#34263a',width=1.3){
  const p=new Path2D(d);c.fillStyle=fill;c.fill(p);c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)
 }
 function ellipse(x,y,w,h,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()}
 ellipse(0,1,22,3,'#050f2877')
 c.translate(0,-Math.abs(Math.cos(phase))*run*4)
 for(const leg of [-1,1]){
  c.save();c.translate(leg*5,-26);c.rotate(leg*Math.sin(phase)*run*.68)
  path('#30344d','M-4 0 L5 0 4 23 -3 23Z')
  path('#8e4028','M-5 15L4 15 5 19Q14 20 11 25L-5 25Z')
  c.restore()
 }
 c.rotate(run*.13)
 path('#8e3f22','M-14 -56 Q-28 -58 -25 -36L-14 -32Z')
 path('#eda42d','M-11 -60 Q-11 -48 -23 -23Q0 -17 17 -23L10 -56Z')
 path('#ffcf51','M-8 -51L-14 -26 9 -24 5 -54Z','#e59930')
 c.save();c.translate(0,-49);c.rotate(-Math.sin(phase)*run*.88)
 ellipse(0,15,4,5,'#ea9972')
 path('#de7c25','M-6 0 Q-2 -7 4 0L5 12 -4 13Z')
 c.restore()
 let scarf='M-3 -58'
 for(let i=1;i<=48;i++)scarf+=' L'+(-i-4)+' '+(-59+Math.sin(wind*5-i*.13)*i*.096+i*(.16-run*.26))
 for(let i=48;i>=0;i--)scarf+=' L'+(-i-4)+' '+(-52+Math.sin(wind*5-i*.13)*i*.096+i*(.16-run*.26))
 path('#fa573b',scarf+'Z','#a5372b',.7)
 ellipse(0,-57,15,5,'#e04228')
 c.translate(0,Math.sin(wind*3)*1.3)
 ellipse(0,-72,18,16,'#432e31')
 ellipse(6,-72,14,14,'#ffd3a0')
 ellipse(17,-70,4,3,'#ffd3a0')
 ellipse(7,-68,4,2.5,'#f59b73')
 ellipse(12,-74,1.7,Math.sin(wind*2)>.996?.3:2.4,'#33273a')
 path('#553433','M-17 -77Q-21 -54 -3 -61L-5 -70 1 -68 2 -75 8 -72 8 -82Z')
 path('#317e89','M-20 -80 Q-18 -102 -3 -101 Q11 -101 18 -83Z')
 path('#56b1ae','M-21 -84Q0 -91 20 -83L19 -77Q-1 -83 -21 -76Z')
 ellipse(-7,-101,6.3,6.3,'#ffcb53')
 c.restore()
}
