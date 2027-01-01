// Spherical albedo maps are baked once. The terminator and speculars follow the Sun.
const makePlanetSurface = (() => {
  const materials = {
    plantpal:    ["land",  -.38, ["082d50","0c8692","42a15f","a1cd68","e6f7c9"]],
    skillswap:   ["gas",    .29, ["442a96","9055dc","c297ff","f2d8ff","ffeedd"], 1.86],
    kohler:      ["ocean", -.26, ["00365e","007abc","3cd1e8","9becfa","ebffff"]],
    nightshift:  ["moon",  -.15, ["222758","4f62ae","8197de","bfccff","e3edff"]],
    peloton:     ["rock",   .21, ["661c20","c83819","ff712f","ff9e61","ffdcac"]],
    deafconnect: ["ice",   -.52, ["137974","1abaa7","5eead6","a7f5dc","f1fff7"]],
    sway:        ["gas",   -.43, ["191047","2621a2","4661f5","729cff","d4efff"], 1.98],
    fleura:      ["cloud",  .45, ["ae285e","fc597e","ff97a7","ffd0b5","ffeada"]],
  };
  const side = 144;
  function ramp(stops, t, out, at) {
    const v = Math.max(0, Math.min(3.999, 4*t)), k = v|0;
    for (let j=0;j<3;j++) out[at+j]=stops[k][j]+(stops[k+1][j]-stops[k][j])*(v-k);
  }
  function terrain(random) {
    const grain = Float32Array.from({length:65536}, random);
    return function noise(x,y) {
      const u=Math.floor(x), v=Math.floor(y);
      let a=x-u, b=y-v;
      a*=a*(3-2*a); b*=b*(3-2*b);
      const i=u&255, j=(u+1)&255, t=(v&255)<<8, s=((v+1)&255)<<8;
      return (grain[t+i]*(1-a)+grain[t+j]*a)*(1-b)+(grain[s+i]*(1-a)+grain[s+j]*a)*b;
    };
  }

  return function makePlanetSurface(name, random) {
    const [kind,tilt,palette,rings] = materials[name];
    const colors = palette.map(c=>c.match(/../g).map(n=>parseInt(n,16)));
    const noise = terrain(random);
    const disc = document.createElement("canvas");
    disc.width=disc.height=side;
    const g = disc.getContext("2d");
    const image = g.createImageData(side,side);
    const albedo = new Uint8ClampedArray(image.data.length);
    const normals = new Float32Array(image.data.length);
    const craters = kind==="moon" ? Array.from({length:44},()=>[random()*2-1,random()*2-1,.02+random()**3*.14]) : [];
    for (let y=0;y<side;y++) for (let x=0;x<side;x++) {
      const i=(y*side+x)*4;
      const X=(x+.5)*2/side-1,Y=(y+.5)*2/side-1, d=X*X+Y*Y;
      if (d>=1) continue;
      const Z=Math.sqrt(1-d);
      const u = X*Math.cos(tilt)+Y*Math.sin(tilt), v=Y*Math.cos(tilt)-X*Math.sin(tilt);
      const a = u*4+Z, b=v*4-Z*.6;
      const warp=noise(a,b)*.55+noise(3*a,3*b)*.25+noise(10*a,10*b)*.14+random()*.06;
      const haze=noise(2*a+3*warp,b*2+warp)*.6+noise(5*a+warp*5,b*4)*.4;
      const latitude = Math.asin(v*.96-Z*.16) + .17*(warp-.5) + .032*(haze-.5);
      let t=warp;
      if (kind==="gas" || kind==="ice") {
        const band=latitude*(kind==="ice"? 12:22);
        t=.51+.16*Math.sin(band)+.11*Math.sin(band*2.2)+.055*Math.sin(band*5)+.31*(haze-.5);
      } else if (kind==="land") {
        t=warp<.49? warp*.54 : warp*.97+.06;
        t+=.45*Math.max(0,(haze-.61)*3)+.26*Math.abs(v)**6;
      } else if (kind==="ocean" || kind==="cloud") {
        const wind=noise(a+warp*3,b*2.3+2*haze);
        t=.07+.32*wind+.32*warp+.18*Math.cos(latitude*9+wind*3+haze)+.16*haze;
      } else {
        t=.44+1.1*(warp-.5)+.48*(haze-.5);
        for (const [cx,cy,r] of craters) {
          const distance=((u-cx)**2+(v-cy)**2)/(r*r);
          if (distance<1.1) t+=distance<.78 ? -.17+(v-cy)/r*.14 : .18;
        }
      }
      ramp(colors,t,albedo,i);
      image.data[i+3]=255*Math.min(1,(1-d)*side*.34);
      normals[i]=X; normals[i+1]=Y; normals[i+2]=Z;
      normals[i+3]=(1-Z)**3;
    }
    let angleBefore = Infinity;
    // Only update the lighting when it has changed by a visible amount.
    function illuminate(angle,depth) {
      if (Math.abs(angle-angleBefore)<.024) return;
      angleBefore=angle;
      const lz=.27-.68*depth, lxy=Math.sqrt(1-lz*lz);
      const lx=Math.cos(angle)*lxy, ly=Math.sin(angle)*lxy;
      const data=image.data;
      for (let p=0;p<data.length;p+=4) {
        if (!data[p+3]) continue;
        const dot=normals[p]*lx+normals[p+1]*ly+normals[p+2]*lz;
        const day=Math.min(1,Math.max(0,dot*3.3+.52));
        const intensity=.24+.16*normals[p+2]+day*(.40+.39*dot);
        const edge=normals[p+3]*(38+day*102);
        const light=edge+Math.max(0,dot)*day*24;
        data[p]=albedo[p]*intensity+light;
        data[p+1]=albedo[p+1]*intensity+light*.87;
        data[p+2]=albedo[p+2]*intensity+edge*.9+10;
      }
      g.putImageData(image,0,0);
    }
    const bands = rings && Array.from({length:28},(_,i)=>({
      r:1.16+(rings-1.16)*i/27,
      color: i===19 || i===20 ? "transparent" :
        "rgba("+(name==="sway" ? (i<6 ? "255,132,61" : "146,178,255") : "248,216,255") + ","+(.23+random()*.63)+")"
    }));
    function ringHalf(ctx, r, from) {
      ctx.save();
      ctx.rotate(tilt);
      ctx.scale(1,.27);
      ctx.lineWidth=r*.033;
      for (const band of bands) {
        ctx.strokeStyle=band.color;
        ctx.beginPath();
        ctx.arc(0,0,band.r*r,from,from+Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    }
    return (ctx,x,y,r,depth) => {
      illuminate(Math.atan2(-y,-x),depth);
      ctx.save();
      ctx.translate(x,y);
      if (rings) ringHalf(ctx,r,Math.PI);
      ctx.drawImage(disc,-r,-r,2*r,2*r);
      if (rings) ringHalf(ctx,r,0);
      ctx.restore();
    };
  };
})();

// A small procedural solar texture: layered, warped noise with limb darkening.
function solarTexture(rand) {
  const size = 420;
  const disc = document.createElement("canvas");
  disc.width = disc.height = size;
  const g = disc.getContext("2d");
  const image = g.createImageData(size, size);
  const data = image.data;
  const field = Float32Array.from({length: 65536}, rand);
  function noise(x, y) {
    const u = Math.floor(x), v = Math.floor(y);
    const i = (v & 255) << 8, j = ((v + 1) & 255) << 8;
    const left = u & 255, right = (u + 1) & 255;
    const a = x - u, b = y - v;
    return (field[i+left]*(1-a) + field[i+right]*a)*(1-b) + (field[j+left]*(1-a) + field[j+right]*a)*b;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x / size * 2 - 1, dy = y / size * 2 - 1;
    const r = Math.hypot(dx, dy);
    if (r > 1) continue;
    const k = (y * size + x) * 4;
    const z = Math.sqrt(1 - r*r);
    const u = 12 * dx / (1 + z) + 2 * noise(dx*5,dy*5);
    const v = 12 * dy / (1 + z) + 2 * noise(dx*6,dy*6);
    const gas = noise(u,v)*.33 + noise(u*3,v*3)*.23 + noise(u*8,v*8)*.22 + noise(u*20,v*20)*.22;
    const heat = gas - dy*.13 - dx*.07 + z*.14 + rand()*.15;
    data[k] = 255;
    data[k+1] = 48 + 197*heat;
    data[k+2] = 12 + 310*Math.max(0,heat-.64);
    data[k+3] = 255 * Math.min(1,(1-r)*size/2);
  }
  g.putImageData(image,0,0);
  return disc;
}
