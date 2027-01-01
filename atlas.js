// Project the actual links, their paper and the plotted guide marks from one camera.
function createAtlas(run,chapters,zh){
  const hud=run.querySelector('.run-hud'), actions=run.querySelector('.run-actions');
  const canvas=document.createElement('canvas'), pen=canvas.getContext('2d');
  hud.append(canvas);
  const orbit=document.createElement('a');
  orbit.href='#home-title';
  orbit.className='atlas-orbit';
  orbit.textContent=zh?'返回宇宙 ↑':'Back to orbit ↑';
  actions.append(orbit);
  const webkit=CSS.supports('-webkit-touch-callout','none')||(/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium/.test(navigator.userAgent));
  run.classList.toggle('atlas-affine',webkit);
  const editions=chapters.map(ch=>projectEdition(ch,actions,zh));
  const closePreview=()=>run.querySelector('.bot-item [aria-expanded=true]')?.setAttribute('aria-expanded','false');
  addEventListener('scroll',()=>{
    const open=run.querySelector('.bot-item [aria-expanded=true]');
    if(open&&Math.abs(scrollY-Number(open.dataset.anchor))>6)closePreview();
  },{passive:true});
  actions.querySelector('.camera').addEventListener('click',closePreview);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closePreview()});
  // Track the corner of a moving panel until its hinge settles.
  let tracking=0;
  run.addEventListener('transitionrun',e=>{
    if(e.propertyName!=='transform'||!e.target.matches('.bot-item'))return;
    cancelAnimationFrame(tracking);
    const start=performance.now();
    function follow(now){
      redraw?.();
      if(now-start<620)tracking=requestAnimationFrame(follow);
    }
    tracking=requestAnimationFrame(follow);
  });
  let redraw;
  const drawings=new Image();
  drawings.onload=()=>redraw?.();
  drawings.src='./assets/plantpal-current/botanical-cad.png';
  const colors=chapters.map(el=>getComputedStyle(el).getPropertyValue('--paint').trim());
  let zoom=1;
  const api={editions,onRedraw(fn){redraw=fn},setZoom(v){zoom=v},paint:draw};
  function draw(enabled,eye,centers,h,length){
    // The sticky HUD travels with the final half viewport at the end of the strip.
    if(eye>length+h||eye< -h){
      const film=chapters[0].querySelector('video');
      if(film&&!film.paused)film.pause();
      return;
    }
    eye=Math.min(eye,length-h/2);
    const current=chapters.findIndex((ch,i)=>eye<centers[i]+ch.offsetHeight/2);
    const index=current<0?chapters.length-1:current;
    const edition=editions[index];

    document.body.style.setProperty('--plant-header','color-mix(in srgb,#080a10 '+(enabled?zoom*100:0)+'%,'+colors[index]+')');
    if(!enabled){
      editions.forEach(ed=>ed.paint(false,eye-ed.ch.offsetTop,h));
      chapters.forEach(ch=>{ch.style.removeProperty('--projection');ch.style.visibility=''});
      return;
    }
    const w=run.clientWidth, paper=chapters[0].offsetWidth, mobile=w<=720;
    const ratio=Math.min(devicePixelRatio,1.45);
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    }
    pen.globalAlpha=1;pen.setTransform(ratio,0,0,ratio,0,0);
    pen.fillStyle='#080a10';pen.fillRect(0,0,w,h);
    const arrival=Math.max(0,Math.min(1,(eye/h+.48)*1.42));
    const tilt=(mobile ? .82 : 1.04)*arrival*zoom;
    const spread=1+(w/paper-1)*(1-zoom);
    // At zero pitch the projected type and row spacing match the reading layout.
    const flatWidth=mobile?w*.97*.89:Math.min(w*.75,1260);
    const magnify=1+(flatWidth/edition.rows[0].offsetWidth-1)*(1-zoom);
    const d=h*(mobile?1.69:1.05),sin=Math.sin(tilt),cos=Math.cos(tilt);
    // Arc-length coordinates: the near plane, a cylindrical bend and
    // a vertical run. Position and tangent agree at both joins.
    const bend=-.08*h, radius=h*(mobile?.69:.66), arc=radius*tilt;
    function surface(s){
      if(s>=bend || !tilt)return [s*cos,s*sin];
      const u=bend-s, angle=Math.max(0,tilt-u/radius);
      return [bend*cos-radius*(sin-Math.sin(angle))-Math.max(0,u-arc),
              bend*sin-radius*(Math.cos(angle)-cos)];
    }
    const project=(x,s)=>{
      const [y,z]=surface(s), k=d/(d-z);
      return [w/2+x*k,h/2+y*k];
    };
    function line(a,b){pen.moveTo(...a);pen.lineTo(...b)}
    function meridian(x,reverse=false){
      const points=[project(x,.68*h),project(x,bend)];
      for(let j=1;j<=36;j++)points.push(project(x,bend-arc*j/36));
      points.push(project(x,-2*h));
      return reverse?points.reverse():points;
    }
    function trace(points,join=false){
      if(!join)pen.moveTo(...points[0]);
      for(let i=join?0:1;i<points.length;i++)pen.lineTo(...points[i]);
    }
    pen.lineWidth=.6;pen.strokeStyle='#a1b8dc32';pen.beginPath();
    for(let i=-24;i<=24;i++)trace(meridian(i*w/24));
    const cell=h/24;
    for(let y=-1.6*h-eye%cell;y<h*.65;y+=cell)line(project(-2*w,y),project(2*w,y));
    pen.stroke();
    pen.strokeStyle='#d5dcea60';pen.lineWidth=1;pen.beginPath();
    for(const side of [-1,1])for(const pos of [.38,.46,.59,.72])trace(meridian(w*pos*side));
    pen.stroke();
    // Anchor drawings to the corresponding sections on both sides of each band.
    if(zoom>0)for(const ed of editions){
      const localEye=eye-ed.ch.offsetTop;
      if(localEye < -2*h||localEye>ed.ch.offsetHeight+2*h)continue;
      if(ed.lines){
        for(let j=0;j<ed.rows.length;j++){
          const depth=(ed.rows[j].offsetTop-localEye)/h;
          if(depth< -1.25||depth>1.1)continue;
          const side=j%2?1:-1, y=h*(.4+depth*.62);
          const size=Math.min(w*.148,h*.23)*(1+depth*.28);
          const x=w*(.5+side*(mobile?.448:Math.min(.44,.35+depth*.14)));
          pen.save();pen.translate(x,y);pen.scale(size/160,size/160);
          pen.globalAlpha=zoom*(side<0&&y>h*.37?.38:.74);
          pen.lineWidth=.85;pen.strokeStyle='#ebf6ff';
          pen.transform(1,.09*side,-.07*side,1,-80,-70);
          pen.stroke(ed.lines[j%2]);
          pen.globalAlpha*=.48;pen.translate(5,-5);pen.stroke(ed.lines[j%2]);
          pen.beginPath();line([0,136],[160,136]);line([0,130],[0,141]);line([160,130],[160,141]);pen.stroke();
          pen.font='10px monospace';pen.fillStyle='white';pen.fillText('FIG. 0'+(j+1),2,128);pen.restore();
        }
      }
    }
    if( drawings.naturalWidth && zoom>0){
      const sw=drawings.naturalWidth/2,sh=drawings.naturalHeight/2;
      pen.save();pen.globalCompositeOperation='screen';
      const rows=editions[0].rows;
      const parts=[[0,1,-1],[1,1,1],[1,4,-1],[0,4,1],[2,5,-1],[3,mobile?6:5,1],[0,rows.length-2,-1]];
      for(const [n,index,side] of parts){
        const row=rows[index];
        const depth=(row.offsetTop+row.offsetHeight*.36-eye)/h;
        if(depth< -1.6||depth>.98)continue;
        const y=h*(.32+depth*.64), size=Math.min(w*(mobile?.135:.13),h*.21)*(1+depth*.23);
        const x=w*(.5+side*Math.min(.447,(mobile?.44:.354)+depth*.135));
        const underIndex=side<0&&!mobile&&x<w*.13&&y>h*.32&&y<h*.83;
        pen.globalAlpha=zoom*(underIndex?.19:.95)*Math.min(1,Math.max(0,(y/h+.12)*5));
        pen.drawImage(drawings,n%2*sw,Math.floor(n/2)*sh,sw,sh,x-size/2,y-size/2,size,size);
      }
      pen.restore();
    }
    // Plot each band directly on the same grid. Shared boundaries avoid
    // subpixel gaps between separate composited CSS surfaces.
    const right=meridian(paper*spread/2),left=meridian(-paper*spread/2,true);
    pen.save();pen.beginPath();trace(right);trace(left,true);pen.closePath();pen.clip();
    const boundary=i=>project(0,Math.min(.67*h,(centers[i]-chapters[i].offsetHeight/2-eye)*magnify))[1];
    for(let i=0;i<chapters.length;i++){
      const top=i?Math.max(0,boundary(i)):0, bottom=i===chapters.length-1?h:Math.min(h,boundary(i+1));
      if(bottom<=top)continue;
      pen.fillStyle=colors[i];pen.fillRect(0,top,w,bottom-top+1);
    }
    const shade=pen.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#00071735');
    shade.addColorStop(.19,'#00051a22');
    shade.addColorStop(.39,'#ddfffa0d');
    shade.addColorStop(.55,'#ffffff00');
    pen.globalAlpha=zoom;pen.fillStyle=shade;pen.fillRect(0,0,w,h);
    pen.restore();
    pen.globalAlpha=zoom;pen.strokeStyle='#ffffff72';pen.lineWidth=.8;pen.beginPath();
    trace(right);trace(left);
    for(let sign of [-1,1]){
      for(let i=-90;i<=42;i++){
        let y=i*h/60-eye%(h/6);
        line(project(sign*paper*spread*.49,y),project(sign*paper*spread*(i%5?.486:.477),y));
      }
    }
    pen.stroke();
    // Field marks at the head of the sheet, tied to its vanishing point.
    if(eye<h*1.65 && zoom>0){
      pen.save();pen.globalAlpha=zoom;pen.lineWidth=.7;
      pen.strokeStyle='#b5fce16e';pen.fillStyle='#cdffde';
      const plantPoint=(x,y)=>project(paper*spread*x,h*y-eye);
      for(let j=0;j<3;j++){
        const base=plantPoint(0,.04);
        const point=u=>plantPoint((j-1)*.29*u+.03*Math.sin(u*Math.PI),.04-u*(j===1?1.18:.77));
        pen.beginPath();pen.moveTo(...base);
        for(let n=1;n<=22;n++)pen.lineTo(...point(n/22));
        pen.stroke();
        for(let n=1;n<19;n++){
          const f=n/20, a=point(f), b=point(f+.12);
          const r=.072*paper*Math.sin(Math.PI*f);
          for(let sign of [-1,1]){
            pen.beginPath();pen.moveTo(...a);
            pen.quadraticCurveTo(b[0]+sign*r*.68,a[1],b[0]+sign*r,b[1]);pen.stroke();
            if(n%6===0)pen.fillRect(b[0]+sign*r-1,b[1]-1,3,3);
          }
        }
      }
      pen.restore();
    }
    function projectRow(ch,y){
      const height=ch.offsetHeight;
      const scale=magnify,vertical=magnify;
      const local=y;
      y*=vertical;
      // Fit each live text/video row through its two edges on the curl.
      // The projected seam is shared with both adjacent rows.
      const half=height*vertical/2,top=y-half,bottom=y+half;
      const visible=bottom>-1.55*h && top<h*.64;
      ch.style.visibility=visible?'visible':'hidden';
      if(!visible)return;
      // WebKit can displace nested 3D planes. Fit both projected edges in
      // screen coordinates, retaining the hinge's bottom anchor.
      if(webkit){
        const a=project(0,top)[1],b=project(0,Math.min(.74*h,bottom))[1];
        const size=Math.min(w*.94/ch.offsetWidth,scale*d/(d-surface(Math.min(.49*h,y))[1]));
        const sy=(b-a)/height;
        ch.style.setProperty('--unfold',Math.max(1,size/sy));
        ch.style.setProperty('--projection','translateY('+((a+b-h)/2-local)+'px) scale('+size+','+sy+')');
        return;
      }
      const [y0,z0]=surface(top),[y1,z1]=surface(bottom);
      const angle=Math.atan2(z1-z0,y1-y0);
      ch.style.setProperty('--hinge',-angle+'rad');
      const sy=Math.hypot(y1-y0,z1-z0)/height;
      ch.style.setProperty('--projection',
        'translateY('+(-local)+'px) perspective('+d+'px) translate3d(0,'+
        ((y0+y1)/2)+'px,'+((z0+z1)/2)+'px) rotateX('+angle+'rad) scale('+scale+','+sy+')');
    }
    for(const ed of editions)ed.paint(true,eye-ed.ch.offsetTop,h,project,paper,magnify,zoom,projectRow);
    const pointer=run.querySelector('.waypoints [aria-current]');
    if(pointer&&!mobile){
      pen.globalAlpha=zoom;

      const a=pointer.getBoundingClientRect(),b=canvas.getBoundingClientRect();
      const ox=a.right,oy=a.top+a.height/2-b.top;
      pen.strokeStyle='#e3fff999';
        for(const row of edition.rows){
          const ry=(edition.ch.offsetTop+row.offsetTop-eye)*magnify;
          if(ry< -1.6*h||ry>.46*h)continue;
          const [ex,ey]=project(-paper*.41*magnify,ry);
          pen.beginPath();pen.moveTo(ox,oy);pen.bezierCurveTo(ox+55,oy,ex-55,ey,ex,ey);pen.stroke();
          pen.fillStyle='#fff';pen.fillRect(ex-2,ey-2,4,4);
        }
    }

  }
  return api;
}
