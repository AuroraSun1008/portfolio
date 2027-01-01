// Software renderer. The controller projects and hit-tests the same bodies
// in both modes. All positions below are relative to the viewport centre.
const TAU = Math.PI * 2;
const clamp = v => Math.min(1, Math.max(0,v));

function circle(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x,y,r,0,TAU);
  g.fill();
}

export function createGalaxy(canvas,{planets,rocks,sun,rand,paint}) {
  const ctx = canvas.getContext("2d", {alpha:false});
  // planet-surface.js declares makePlanetSurface as a global lexical const.
  const surfaces = planets.map(b => makePlanetSurface(b.name,rand));
  const texture = solarTexture(rand);
  let width, height, time, bloom;
  function load(name) {
    const image = new Image();
    image.onload = paint;
    image.src = "./assets/cosmos/" + name + ".webp";
    return image;
  }
  const sky = load("galaxy-360");
  const sprites = ["rock-west","rock-east","belt","shard"].map(load);
  const belt = rocks.map(([x,y,z,size],i) => ({
    X:x,Y:y,Z:z,size,image:sprites[i%4],angle:rand()*TAU,
  }));

  // Equirectangular window. A second slice continues past the 180° seam.
  function background(cam,focal) {
    const w = sky.naturalWidth, h = sky.naturalHeight;
    if (!w) {
      ctx.fillStyle = "#05060e";
      ctx.fillRect(-width/2,-height/2,width,height);
      return;
    }
    const sw = w * Math.atan(width/(2*focal)) / Math.PI;
    const sh = h * cam.fov / 180;
    const x = w * (.5 + cam.yaw/TAU) - sw/2;
    const start = (x%w+w)%w;
    const span = Math.min(sw,w-start);
    const split = Math.round(width*span/sw);
    ctx.drawImage(sky,start,(h-sh)/2,span,sh,-width/2,-height/2,split,height);
    if (split < width) {
      ctx.drawImage(sky,0,(h-sh)/2,sw-span,sh,split-width/2,-height/2,width-split,height);
    }
  }

  function drawFlower(r, amount) {
    if (amount < .001) return;
    ctx.save();
    ctx.globalAlpha = amount;
    const shade = ctx.createLinearGradient(.62*r,0,1.85*r,0);
    shade.addColorStop(0,"#d46108");
    shade.addColorStop(.42,"#ffae0e");
    shade.addColorStop(.88,"#ffdc41");
    shade.addColorStop(1,"#ffed85");
    for (let i=0; i<46; i++) {
      const index = (i*2 + (i>=23 ? 1 : 0))%46;
      const a = index * TAU / 46 + time*.023;
      const unfolding = clamp(amount*1.24 - .12*(1+Math.sin(a*3)));
      const length = r * (.83 + (.84 + .09*Math.sin(i*35) + (i<23 ? .13 : 0))*unfolding);
      const half = r*(.05+.14*unfolding);
      const bend = r*.075*Math.sin(18*i+time*.7);
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i<23 ? "#ffae15" : shade;
      ctx.strokeStyle = "#9a410a";
      ctx.lineWidth = .65;
      ctx.beginPath();
      ctx.moveTo(r*.58,0);
      ctx.bezierCurveTo(r*.92,-half,length*.83,-half*1.32,length,bend);
      ctx.bezierCurveTo(length*.9,bend+half*.12,length*.79,half*1.58,r*.58,0);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#b6551088";
      ctx.beginPath(); ctx.moveTo(r*.72,0);
      ctx.bezierCurveTo(r*1.14,-half*.25,length*.86,0,length*.96,bend);
      ctx.moveTo(r*.8,half*.25);ctx.quadraticCurveTo(r*1.12,half*.59,length*.87,bend*.3);
      ctx.stroke();
      ctx.restore();
    }
    circle(ctx,0,0,r*.76,"#592c0c");
    for (let i=0; i<510; i++) {
      const a=i*2.39996323 - time*.06;
      const d=Math.sqrt(i/510)*r*.72;
      circle(ctx,d*Math.cos(a),d*Math.sin(a),r*.021, i%5 ? "#e89a24" : "#ffc134");
    }
    ctx.restore();
  }
  function drawStar() {
    const r=sun.r*(1 + .018*Math.sin(time*1.7));
    ctx.save();
    ctx.translate(sun.x,sun.y);
    ctx.globalAlpha=1-.73*bloom;
    const corona=ctx.createRadialGradient(0,0,r*.6,0,0,r*3.45);
    corona.addColorStop(0,"#ffa11eab");
    corona.addColorStop(.3,"#ff76164a");
    corona.addColorStop(1,"#ff661000");
    circle(ctx,0,0,r*3.45,corona);
    const halo = ctx.createRadialGradient(0,0,r*.78,0,0,r*1.72);
    halo.addColorStop(0,"#ff9800da"); halo.addColorStop(.34,"#ff87004a"); halo.addColorStop(1,"#ff9b0000");
    circle(ctx,0,0,r*1.72,halo);
    ctx.save();
    ctx.globalAlpha=1-bloom;
    ctx.rotate(time*.025);
    ctx.drawImage(texture,-r,-r,r*2,r*2);
    ctx.restore();
    ctx.lineWidth = 1;
    ctx.globalAlpha=1-bloom;
    for (let i=0; i<186; i++) {
      const a=i*TAU/186+time*.038;
      const scale = 1.016+.138*(.5+.5*Math.sin(i*20+time*1.4))**4;
      ctx.strokeStyle = i%4 ? "#ffbc206b":"#fff6a1";
      ctx.beginPath();ctx.moveTo(r*.98*Math.cos(a),r*.98*Math.sin(a));
      ctx.quadraticCurveTo(r*scale*Math.cos(a+.02),r*scale*Math.sin(a+.02),r*Math.cos(a+.071),r*Math.sin(a+.071));
      ctx.stroke();
    }
    drawFlower(r*.84,bloom);
    ctx.restore();
  }

  // A small strip of rays in the same direction as the WebGL lights.
  function aurora(cam,focal) {
    const turn=cam.yaw-TAU*Math.round((cam.yaw-1.07)/TAU);
    const span=Math.atan(width/(2*focal));
    if(turn+span<.34 || turn-span>1.8) return;
    const glow=ctx.createLinearGradient(0,0,0,-1);
    glow.addColorStop(0,"#43ffc300");
    glow.addColorStop(.12,"#43ffc338");
    glow.addColorStop(.52,"#4098df0f");
    glow.addColorStop(1,"#684fee00");
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    ctx.fillStyle=glow;
    for(let x=-width/2;x<width/2;x+=2){
      const theta=Math.atan(x/focal);
      const u=(theta+turn-.38)/1.39;
      if(u<=0 || u>=1) continue;
      const wave=14*u+time*.095+.55*Math.sin(23*u-time*.095);
      const scale=focal/Math.cos(theta)/(1+.16*Math.cos(wave));
      const y=-(.211+.041*Math.sin(u*7+1.4)+.026*Math.sin(wave))*scale;
      ctx.globalAlpha=Math.sin(Math.PI*u)**2*(.82+.15*Math.sin(wave*47));
      ctx.save();
      ctx.translate(x,y);
      ctx.transform(1,0,scale*.03,scale*.37,0,0);
      ctx.fillRect(0,-1,2,1);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPlanet(b,selected,cos,sin) {
    const i = planets.indexOf(b);
    const r = b.r * (i===selected ? 1.1 : 1);
    const light = ctx.createRadialGradient(b.x,b.y,r*.82,b.x,b.y,r*1.65);
    light.addColorStop(0,b.tint + (i===selected ? "cc" : "52"));
    light.addColorStop(1,b.tint + "00");
    circle(ctx,b.x,b.y,r*1.65,light);
    // The baked surface expects a direction relative to the sun, with
    // normalized depth. The projected sun may be behind the camera.
    const dx = b.X*cos + b.Z*sin;
    const dy = -b.Y;
    const dz = (b.Z*cos - b.X*sin) / (Math.hypot(b.X,b.Y,b.Z) || 1);
    ctx.save();
    ctx.translate(b.x-dx,b.y-dy);
    surfaces[i](ctx,dx,dy,r,dz);
    ctx.restore();
  }

  function drawRock(b) {
    if (!b.image.naturalWidth || b.r<1.8) {
      circle(ctx,b.x,b.y,b.r,"#c8a27c90");
      return;
    }
    ctx.save();
    ctx.translate(b.x,b.y);
    ctx.rotate(b.angle+time*.014);
    ctx.drawImage(b.image,-b.r,-b.r,b.r*2,b.r*2);
    ctx.restore();
  }

  return {
    resize(w,h,dpr) {
      width=w;
      height=h;
      canvas.width=Math.round(w*dpr);
      canvas.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,canvas.width/2,canvas.height/2);
    },
    render(cam,t,amount,selected) {
      time=t;
      bloom=amount;
      const focal = height/(2*Math.tan(cam.fov*Math.PI/360));
      const cos = Math.cos(cam.yaw), sin = Math.sin(cam.yaw);
      const c = Math.cos(t*.0015), s = Math.sin(t*.0015);
      background(cam,focal);
      aurora(cam,focal);
      const queue = planets.filter(b=>b.show);
      if (sun.show) queue.push(sun);
      for (const b of belt) {
        const x = c*b.X + s*b.Z - cam.x;
        const z = c*b.Z - s*b.X - cam.z;
        b.depth = sin*x - cos*z;
        if (b.depth <= .055) continue;
        const scale = focal/b.depth;
        b.r = b.size*scale;
        if (b.r<.35) continue;
        b.x = (cos*x + sin*z)*scale;
        b.y = (cam.y-b.Y)*scale;
        if (Math.abs(b.x)<width/2+b.r && Math.abs(b.y)<height/2+b.r) queue.push(b);
      }
      queue.sort((a,b)=>b.depth-a.depth);
      for (const b of queue) {
        if (b===sun) drawStar();
        else if (b.image) drawRock(b);
        else drawPlanet(b,selected,cos,sin);
      }
    }
  };
}
