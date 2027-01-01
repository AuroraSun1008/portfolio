// The solar garden. All positions below use the flower's radius as the unit.
function createSolarGarden(stage, wake) {
  const TAU = 2 * Math.PI, { sin, cos, sqrt, abs, pow, min, max, PI } = Math;
  const clamp = x => min(1,max(0,x));
  let seed = 9799;
  const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const [sky,g,front] = Array.from(stage.querySelectorAll("canvas"), c=>c.getContext("2d"));
  const disc = stage.querySelector(".record"), label = disc.querySelector("img");
  let w, h, cx, cy, radius, ratio, mobile, spokes, dust, sun, rim;
  let mx=0, my=0, focus=0;
  const flowers = ["red-anemone","cosmos","pink-rose","peony","red-ranunculus","ranunculus","poppy","blush-dahlia"].map(name=>{
    const img = new Image();
    img.onload = wake;
    img.src = "./assets/fleura/blooms/"+name+".webp";
    return img;
  });
  const surface=solarTexture(random);

  // Distribute flower heads around a sphere. Only the near hemisphere is visible.
  const heads = Array.from({length:92}, (_,i)=>{
    const y = 2*(i+.5)/92-1, r = sqrt(1-y*y);
    return {y,r,longitude:i*2.39996323,roll:random()*TAU,kind:[0,4,3,2,0,1,7,6,2,4,5][i%11],scale:.86+.29*random()};
  });
  const stars = Array.from({length:90},()=>[random(),random(),random()*TAU]);
  const tracks = [
    [1.21,.76,-.48], [1.36,.82,-.48], [1.51,.89,-.48], [1.74,1.03,-.48],
  ];

  function halo(c,x,y,r,colors) {
    const paint = c.createRadialGradient(x,y,0,x,y,r);
    colors.forEach(([t,color])=>paint.addColorStop(t,color));
    c.fillStyle = paint;
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  function spark(c,x,y,r) {
    c.fillStyle="#fff9d1";
    c.beginPath();
    c.moveTo(x-r,y);
    c.quadraticCurveTo(x,y,x,y-r*1.45);
    c.quadraticCurveTo(x,y,x+r,y);
    c.quadraticCurveTo(x,y,x,y+r*1.45);
    c.quadraticCurveTo(x,y,x-r,y);
    c.fill();
  }
  function texture(size,paint) {
    const el=document.createElement("canvas");
    el.width=el.height=size;
    const ctx=el.getContext("2d");
    ctx.translate(size/2,size/2);
    ctx.scale(size/2,size/2);
    paint(ctx);
    return el;
  }
  function starscape(){
    sky.setTransform(ratio,0,0,ratio,0,0);
    sky.clearRect(0,0,w,h);
    seed=6722;
    for(let i=0;i<w*h/306;i++){
      const x=random()*w, y=random()*h, star=.33+pow(random(),6)*1.32;
      sky.fillStyle="rgba(252,242,211,"+(.13+random()*.65)*(mobile||x>w*.4?1:.64)+")";
      sky.fillRect(x,y,star,star);
      if(star>1.61) spark(sky,x,y,star*1.9);
    }
    sky.translate(cx,cy);
    sky.rotate(tracks[0][2]);
    for(const [rx,ry] of tracks){
      sky.strokeStyle="#d9d5bd34";
      sky.lineWidth=.78;
      sky.beginPath();
      sky.ellipse(0,0,rx*radius,ry*radius,0,0,TAU);
      sky.stroke();
    }
    for(let i=0;i<radius*5;i++){
      const a=random()*TAU, spread=(random()+random()+random()-1.5)*.054;
      const scale=random()**4*1.55+.24;
      sky.fillStyle=i%6?"#ffdfa455":"#ffefd587";
      sky.fillRect(cos(a)*(1.44+spread)*radius,sin(a)*(.85+spread)*radius,scale,scale);
    }
  }
  function resize(){
    if(w===stage.clientWidth && h===stage.clientHeight && ratio===min(devicePixelRatio,2,2400/w,2100/h))return;
    const css=getComputedStyle(stage);
    w=stage.clientWidth; h=stage.clientHeight;
    cx=parseFloat(css.getPropertyValue("--cx"))*w/100;
    cy=parseFloat(css.getPropertyValue("--cy"))*h/100;
    mobile=cx<w*.55;
    radius=mobile?min(w*.426,h*.207):min(w*.263,h*(h<480 ? .36 : .382));
    ratio=min(devicePixelRatio,2,2400/w,2100/h);
    for(const c of [sky,g,front]){
      c.canvas.width=Math.round(w*ratio);
      c.canvas.height=Math.round(h*ratio);
    }
    disc.style.width=radius+"px";
    starscape();
    // Bent rays in two alternating rows, with independent lengths and phases.
    spokes = Array.from({length:54},(_,i)=>({
      a:i*TAU/54, length:.9+random()*.125-(i%2)*.123,
      curve:random()*.105-.04, depth:random()*.13, phase:random()*TAU
    }));
    dust = Array.from({length:Math.round(min(2450, radius*7))},()=>({
      a:random()*TAU, t:random(), size:random()**4, u:random(), speed:.07+random()*.14
    }));
    sun=texture(480,c=>halo(c,0,0,1,[[0,"#fffde3"],[.16,"#ffeb9e"],[.24,"#ffad22"],[.26,"#ff8909ad"],[.51,"#ee620533"],[1,"#ffa61500"]]));
    rim=texture(980,c=>halo(c,0,0,1,[[0,"#0000"],[.39,"#ff770025"],[.495,"#ffb20ab8"],[.51,"#ff8f0733"],[.78,"#e0710015"],[1,"#c5680000"]]));

  }

  // Each set of longitudinal filaments lies on a cupped petal. The outer edge
  // leads the fold, so the tips spiral into the centre as the record turns.
  const steps=24, ribbon=new Float32Array((steps+1)*6);
  function petals(t,spread,turn,tiltX,tiltY,floral){
    const fold=1-spread;
    g.save();
    g.globalCompositeOperation="lighter";
    const count=mobile?12:18;
    const scale=radius*(.2+.8*spread);
    const color=g.createRadialGradient(0,0,.34*scale,0,0,1.1*scale);
    const stops=floral?["#ff924c","#ffc172","#f9664c","#ff9881","#ffcef2"]:["#ff7d0a","#ffce46","#e97806","#ffb51c","#fff6b9"];
    stops.forEach((c,i)=>color.addColorStop([0,.23,.47,.75,1][i],c));
    g.strokeStyle=color;
    const hx=mx*1.2, hy=my*1.2;
    for(const [i,p] of spokes.entries()){
      const a=p.a+turn, dx=cos(a), dy=sin(a);
      const beat=.5+.5*sin(6*p.a-3.6*t+.52*sin(p.phase+t*2));
      const contact=focus*clamp((hx*dx+hy*dy-.28)*1.8);
      const curve=.13+p.curve+.041*sin(4*p.a-t*1.28);
      const length=p.length+.073*beat+.066*contact+.027*sin(t*2+p.phase);
      const reach=spread*spread;
      const width=(floral ? .153 : .115)*(.92+.13*cos(p.phase+t*1.4))*(1+contact*.22);
      for(let k=0;k<=steps;k++){
        const s=k/steps, o=k*6;
        const arch=sin(PI*s);
        const rad=.388+(length-.388)*s;
        const phi=a+curve*(s*s-.18*arch)+fold*(1.8*s*s-.6)+.03*arch*sin(p.phase+3*t);
        const cs=cos(phi), sn=sin(phi);
        const lateral=width*pow(arch,.8)*(1.21-s*.52)*(.43+.57*spread);
        const loft=arch*(.08+p.depth)+(p.depth*1.9-.095+.065*sin(t*2.65+p.phase))*s*s
          +.024*sin(2*s*PI+t*2+p.phase)+contact*.2*s;
        const z=loft*reach+.13*fold;
        const f=scale*(1+z*.24);
        ribbon[o]   = f*(rad*cs-z*tiltX);
        ribbon[o+1] = f*(rad*sn-z*tiltY);
        ribbon[o+2] = f*lateral*(-sn+cs*.095);
        ribbon[o+3] = f*lateral*(cs+sn*.095);
        ribbon[o+4] = f*lateral*(tiltX*.48+cs*.24);
        ribbon[o+5] = f*lateral*(tiltY*.48+sn*.24);
      }
      const light=(i%2 ? .67 : 1)*(.86+beat*.29+contact*.58)*(1-fold*.51);
      for(let j=0;j<2;j++){
        g.beginPath();
        for(let l=0;l<=count;l++){
          if(j!==+(l===0||l===count||l===count*.5))continue;
          const v=2*l/count-1;
          g.moveTo(ribbon[0],ribbon[1]);
          for(let k=6;k<ribbon.length;k+=6){
            g.lineTo(ribbon[k]+v*ribbon[k+2]+v*v*ribbon[k+4],ribbon[k+1]+v*ribbon[k+3]+v*v*ribbon[k+5]);
          }
        }
        g.globalAlpha=min(1,light*(j ? .68 : .26));
        g.lineWidth=(j ? .94 : .62)*max(.71,min(1.2,radius/315));
        g.stroke();
      }
    }
    g.restore();
  }

  function pollen(t,spread,turn,floral) {
    g.save();
    g.globalCompositeOperation="lighter";
    const fold=1-spread;
    for(const p of dust) {
      const u=(p.t+t*p.speed)%1;
      const orbit=.47+pow(u,1.5)*(.34+p.u*.64);
      const r=(orbit*spread+fold*(.15+.79*p.u*p.u))*radius;
      const a=turn+p.a+u*u*.21+fold*(3*p.u+u*2);
      const x=cos(a)*r,y=sin(a)*r;
      const s=.47+p.size*(mobile?1.5:2.1);
      g.globalAlpha=clamp(sin(u*PI)*(.42+p.size*.5+fold));
      g.fillStyle=p.u<.33?"#fff3c0":floral?"#ff8f7e":"#ffb629";
      if(fold>.07 && p.size>.15){
        const arc=.33*fold*p.u;
        g.globalAlpha*=.52*fold;
        g.strokeStyle=g.fillStyle;
        g.lineWidth=.25+p.size*.9;
        g.beginPath();
        g.moveTo(x,y);
        g.quadraticCurveTo(x-y*arc*.55,y+x*arc*.55,cos(a+arc)*r*1.12,sin(a+arc)*r*1.12);
        g.stroke();
        g.globalAlpha=clamp(sin(u*PI)*(.42+p.size*.5+fold));
      }
      if(p.size>.987) spark(g,x,y,s*1.8);
      else g.fillRect(x,y,s,s);
    }
    g.restore();
  }
  function bouquet(t,spread,turn) {
    const path = .33*turn + t*.22 + mx*.36;
    const growth = clamp((spread-.13)*1.24);
    if(growth<=0)return;
    for(const f of heads){
      const a=f.longitude+path;
      const z=f.r*cos(a), y=f.y;
      const tilt=.23*sin(.45*t)+my*.38;
      f.z=z*cos(tilt)-y*sin(tilt);
      f.x=f.r*sin(a);
      f.y2=y*cos(tilt)+z*sin(tilt);
    }
    const scale=radius*.46;
    g.save();
    g.rotate(turn*.32);
    const sorted=heads.slice().sort((a,b)=>a.z-b.z);
    for(const f of sorted){
      if(f.z<-.25)continue;
      const img=flowers[f.kind];
      if(!img.naturalWidth)continue;
      const progress=clamp((growth-.2*(1-f.z))/.8);
      const w=scale*(.59+.13*f.z)*f.scale*progress;
      const dist=scale*growth*(1+.043*sin(t*1.9+f.roll)+.06*f.z);
      const angle=Math.atan2(f.y2,f.x);
      g.save();
      g.translate(f.x*dist,f.y2*dist);
      g.rotate(angle);
      g.scale(.57+.49*f.z,1);
      g.rotate(f.roll+.12*sin(t*2+f.roll));
      g.globalAlpha=clamp((f.z+.25)*5);
      g.drawImage(img,-w/2,-w/2,w,w);
      g.restore();
    }
    const shade=g.createRadialGradient(-scale*.28,-scale*.33,scale*.34,0,0,scale*1.27);
    shade.addColorStop(0,"#40100400");
    shade.addColorStop(.65,"#3705130d");
    shade.addColorStop(.88,"#23021472");
    shade.addColorStop(1,"#28051500");
    g.globalAlpha=growth;
    g.fillStyle=shade;
    g.fillRect(-scale*1.3,-scale*1.3,scale*2.6,scale*2.6);
    g.restore();
  }
  function orbit(t,floral,spread) {
    for(const [i,[rx,ry,angle]] of tracks.entries()){
      const s=t*(.44-i*.06)+i*2.58;
      const x=radius*rx*cos(s),y=radius*ry*sin(s);
      const distance=abs(cy+x*sin(angle)+y*cos(angle)-h*(mobile ? .538 : .93));
      const fade=clamp((distance-8)/34 + (abs(x*cos(angle)-y*sin(angle))-110)/200);
      const c=sin(s)>0?front:g;
      c.save();
      c.globalAlpha=fade;
      c.rotate(angle);
      halo(c,x,y,12,[[0,"#fff6a9"],[.15,"#ffde81"],[.24,"#ffbb4c7a"],[1,"#ffbf3900"]]);
      c.restore();
    }
    if(!floral)return;
    for(let i=0;i<12;i++){
      const q=t*(.25+i%3*.046)+i*2.39996;
      const d=radius*(.83+(i%5)*.105);
      const x=cos(q)*d,y=sin(q)*d*.69;
      const c=sin(q)>0?front:g;
      const img=flowers[(i+4)%flowers.length];
      if(!img.naturalWidth)continue;
      const size=radius*(.13+.045*cos(i*4))*(1+.31*sin(q))*spread;
      c.save();
      c.rotate(-.48); c.translate(x,y);
      c.rotate(q*2+i);
      c.scale(.74+.25*cos(q*4),1);
      c.drawImage(img,-size/2,-size/2,size,size);
      c.restore();
    }
  }

  function render({time,open,twist,art,cover,aimX,aimY,over}) {
    mx=aimX; my=aimY; focus=over;
    const t=time, floral=art==="flowers";
    const tiltX=.26+mx*.25+.05*sin(t*.83), tiltY=.2+my*.22+.057*cos(t*.73);
    const turn=.113*t+twist+mx*.08;
    const x=cx+radius*.021*mx, y=cy+radius*(.011*sin(.92*t)+.017*my);
    for(const c of [g,front]){
      c.setTransform(ratio,0,0,ratio,0,0);
      c.clearRect(0,0,w,h);
      c.translate(x,y);
    }
    for(const [u,v,a] of stars){
      g.globalAlpha=.4+.38*cos(t*1.64+a);
      spark(g,u*w-x,v*h-y,1.1+u*1.45);
    }
    g.globalAlpha=1;
    orbit(t,floral,open);
    const s=radius*(.2+.80*open);
    g.drawImage(rim,-s,-s,s*2,s*2);
    petals(t,open,turn,tiltX,tiltY,floral);
    pollen(t,open,turn,floral);
    if(open<.95){
      const heat=radius*(1.035+.045*sin(t*4));
      g.globalAlpha=clamp(1.45-open*1.53);
      g.drawImage(sun,-heat,-heat,heat*2,heat*2);
      g.save();
      g.rotate(turn*.5);
      const core=heat*.264;
      g.drawImage(surface,-core,-core,core*2,core*2);
      g.restore();
      g.globalAlpha=1;
    }
    disc.hidden=art!=="vinyl"||open<.055;
    if(cover){
      cover.style.width=radius+"px";
      cover.style.transform="translate("+x+"px,"+y+"px) translate(-50%,-50%) rotate("+(.075*sin(t)+mx*.14)+"rad) scale("+open+")";
    }
    if(!disc.hidden){
      const amount=clamp((open-.055)/.945);
      const k=amount*(1+.026*sin(PI*amount))*(1+.02*focus);
      const angleX=tiltY*.84,angleY=-tiltX*.92;
      disc.style.transform='translate3d('+(x-radius*.5)+'px,'+(y-radius*.5)+'px,0) rotateX('+angleX+'rad) rotateY('+angleY+'rad) scale('+k+')';
      label.style.transform='rotate('+(t*.54+twist*1.4-.35)+'rad)';
    } else if(floral) bouquet(t,open,turn);
  }
  return {resize,render};
}
