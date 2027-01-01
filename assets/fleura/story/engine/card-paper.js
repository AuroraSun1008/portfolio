// The screen proof and the downloadable postcard use the same paper, ink and layout.
window.cardPaper=(()=>{
  'use strict';
  const stocks=[
    {id:'linen',name:'亚麻',colors:['#fffef8','#e9e0d2']},
    {id:'blush',name:'浅粉',colors:['#fff5f2','#e6bcc2']},
    {id:'sage',name:'青苔',colors:['#f7f8ed','#c4cebc']},
    {id:'sky',name:'晴空',colors:['#fafbff','#c1d1e6']},
    {id:'apricot',name:'杏子',colors:['#fffcf1','#f0c397']},
    {id:'snow',name:'素白',colors:['#ffffff','#f8f8f8']}
  ];
  // Keep the first four indices stable for cards already sent.
  const papers=[
    ['#285150','#102f34','#dec190','#f8efdf','#853e3d'],
    ['#984959','#552633','#efd59f','#faefdf','#863948'],
    ['#f5d9cb','#dca998','#89594c','#fff4e6','#894238'],
    ['#d8dcc1','#a2b29b','#455b49','#f9f3e3','#4c685a'],
    ...stocks.map(({colors},i)=>[...colors,['#916d49','#9d5861','#596d4b','#506482','#9f5c39','#887965'][i],'#fcf5e7','#854637'])
  ];
  const themeFor=id=>4+Math.max(0,stocks.findIndex(stock=>stock.id===id));
  function palette(theme,tint){
    if(!/^#[a-f0-9]{6}$/i.test(tint))return papers[theme];
    const rgb=[1,3,5].map(i=>parseInt(tint.slice(i,i+2),16));
    const dark=rgb[0]*.3+rgb[1]*.59+rgb[2]*.11<145;
    const edge='rgb('+rgb.map(n=>Math.round(.92*n)).join(',')+')';
    return [tint,edge,dark?'#f8e4b9':'#5f4636','#fcf5e7','#854637'];
  }
  function layout(mobile){
    const w=mobile?500:1040, h=mobile?906:608;
    const fw=mobile?500:514,fh=mobile?406:h;
    const x=mobile?0:fw,y=mobile?fh:0, nh=h-y, nw=w-x;
    const left=x+nw*.106,right=w-nw*.105;
    const first=y+nh*.356, last=y+nh*.855;
    const art=mobile?[36,36,428,344]:[8,79,fw-16,481];
    return {w,h,fw,fh,x,y,nw,nh,left,right,first,last,art,
      to:[left+66,first-41,right-left-66,46],
      from:[left+66,last-41,right-left-66,46],
      message:[left,first+16,right-left,last-first-80]};
  }
  const tau=Math.PI*2;
  function dot(c,x,y,r){
    c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function path(c,d){c.stroke(new Path2D(d))}
  function lettering(c,text,x,y,tracking,center=false){
    let width=-tracking;
    for(const char of text)width+=c.measureText(char).width+tracking;
    if(center)x-=width/2;
    for(const char of text){c.fillText(char,x,y);x+=c.measureText(char).width+tracking}
  }
  // A fine pen drawing in opposite corners of the coloured cover.
  function sprig(c,x,y,dir,scale){
    c.save();c.translate(x,y);c.scale(scale*dir,scale);
    c.lineWidth=1.12;
    path(c,'M-8 58 Q14 6 53 -28 Q110 -77 100 -173 M36 -10 Q82 -25 125 -54 M75 -55 Q66 -98 36 -125');
    for(const [i,j,angle,s] of [[31,-3,-.82,.87],[52,-28,-.35,1],[77,-52,1.03,1.3],[87,-76,1.23,.83],[98,-111,.72,1.17],[101,-136,-.26,.74],[65,-86,-1.08,.92],[102,-39,1.41,1.3],[121,-52,.78,1],[98,-116,-.78,.66]]){
      c.save();c.translate(i,j);c.rotate(angle);c.scale(s,s);
      path(c,'M0 0 C-18 -29 -4 -39 3 -60 Q23 -19 0 0 Q5 -25 3 -59 M2 -11 L-7 -33 M3 -18 L10 -37 M3 -27 L-2 -44 M4 -33 L8 -46');
      c.restore();
    }
    c.translate(35,-123);
    for(let k=0;k<5;k++){
      c.rotate(tau/5);
      path(c,'M0 -5 C-9 -6 -23 -21 -12 -26 Q-10 -32 -4 -29 Q2 -34 6 -29 C22 -34 19 -11 3 -5 M1 -10 L6 -19 M-2 -10 L-7 -22');
    }
    dot(c,0,0,4);c.restore();
  }
  function cover(c,d,colors,photo){
    const {fw:w,fh:h}=d,[light,deep]=colors;
    let foil=colors[2];
    c.save();c.beginPath();c.rect(11,11,w-22,h-22);c.clip();
    const glow=c.createRadialGradient(.49*w,.44*h,0,.46*w,.43*h,.72*h);
    glow.addColorStop(0,light);glow.addColorStop(1,deep);
    c.fillStyle=glow;c.fillRect(0,0,w,h);
    if(photo){
      const scale=Math.max(w/photo.naturalWidth,h/photo.naturalHeight);
      const iw=photo.naturalWidth*scale,ih=photo.naturalHeight*scale;
      c.drawImage(photo,(w-iw)/2,(h-ih)/2,iw,ih);
      c.fillStyle='#fbecd61f';c.fillRect(0,0,w,h);
      const [r,g,b]=c.getImageData(h<500?166:w,110,1,1).data;
      foil=r*.3+g*.59+b*.11<145?'#fff5d8':'#493426';
    }
    c.strokeStyle=c.fillStyle=foil;c.globalAlpha=photo ? .2 : .44;
    sprig(c,-8,h-8,1,.92);sprig(c,w+8,h-28,-1,.67);
    c.globalAlpha=.68;c.lineWidth=.95;
    const m=22;
    c.strokeRect(m-4,m-4,w-2*m+8,h-2*m+8);
    c.lineWidth=1.25;
    c.strokeRect(m,m,w-2*m,h-2*m);
    for(const i of [1,-1])for(const j of [1,-1]){
      c.save();c.translate(i>0?m:w-m,j>0?m:h-m);c.scale(i,j);
      path(c,'M0 26 Q20 20 26 0 M0 15 Q10 10 15 0 M0 36 L0 46 M36 0 H46');
      dot(c,10,10,2);c.restore();
    }
    c.globalAlpha=1;
    const mark=document.querySelectorAll('#fleura-logo path');
    c.save();
    const mw=h<500?73:95;
    c.translate(h<500?47:(w-mw)/2+7,h<500?65:72);
    if(photo){c.shadowColor=foil==='#fff5d8'?'#2c1310':'#fffcf6';c.shadowBlur=5}
    c.scale(mw/2003,mw/2003);
    mark.forEach((p,i)=>{c.fillStyle=foil;c.fill(new Path2D(p.getAttribute('d')))});
    c.restore();
    if(h>500){
      c.save();c.translate(w/2,h-48);c.globalAlpha=.84;
      path(c,'M-78 0H-21 M21 0H78');
      for(let i=0;i<6;i++){c.rotate(tau/6);c.beginPath();c.ellipse(0,7,2.5,5,0,0,tau);c.stroke()}
      c.restore();
    }
    c.restore();
  }
  function stamp(c,x,y,flower,ink){
    c.save();c.translate(x,y);c.rotate(.075);
    // Scalloped gum edge, a botanical vignette and a double cancellation ring.
    c.save();c.shadowColor='#57341e40';c.shadowOffsetY=1.3;c.shadowBlur=3;
    c.beginPath();c.moveTo(-39,-47);
    for(let i=-35;i<=35;i+=7)c.arc(i,-47,2.3,Math.PI,0,true);
    c.lineTo(39,-47);
    for(let i=-42;i<=42;i+=7)c.arc(39,i,2.3,-Math.PI/2,Math.PI/2,true);
    c.lineTo(39,47);
    for(let i=35;i>=-35;i-=7)c.arc(i,47,2.3,0,Math.PI,true);
    c.lineTo(-39,47);
    for(let i=42;i>=-42;i-=7)c.arc(-39,i,2.3,Math.PI/2,-Math.PI/2,true);
    c.closePath();c.fillStyle='#fff9e7';c.fill();c.restore();
    c.fillStyle=ink;c.fillRect(-33,-41,66,82);
    c.strokeStyle='#f4dbb7';c.lineWidth=.8;c.strokeRect(-30,-38,60,76);
    c.fillStyle='#e7cda8';c.fillRect(-27,-35,54,55);
    if(flower?.naturalWidth)c.drawImage(flower,-25,-32,50,50);
    c.fillStyle='#ffecc6';c.font='500 9px DM';lettering(c,'FLEURA',0,32,1.45,true);
    c.rotate(-.27);c.translate(-65,11);c.lineWidth=1.45;
    c.strokeStyle=c.fillStyle='#594339';c.globalAlpha=.67;
    for(let y=-10;y<=20;y+=10){
      c.beginPath();c.moveTo(-105,y);c.bezierCurveTo(-82,y-14,-65,y+11,-44,y);c.stroke();
    }
    for(const r of [40,36.8,24]){
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    }
    c.font='600 9px DM';c.textAlign='center';
    for(const [label,side] of [['F L E U R A',0],['B Y  A I R',Math.PI]]){
      [...label].forEach((ch,i)=>{
        c.save();c.rotate(side+(i-(label.length-1)/2)*.206);c.fillText(ch,0,-27);c.restore();
      });
    }
    dot(c,30,0,1.8);dot(c,-30,0,1.8);
    path(c,'M-4 17 Q-5 8 3 -4 C-10 -7 -11 -15 -11 -15 Q0 -15 3 -6 Q8 -14 13 -12 Q13 -4 3 -4 M-3 10 Q3 2 14 3 Q8 11 -3 10 M-1 5 Q-14 4 -15 -3 Q-6 -4 -1 5');
    c.restore();
  }
  function paper(canvas,d,theme,zh,flower,grain,{tint,photo}={}){
    canvas.width=d.w*2;canvas.height=d.h*2;
    const c=canvas.getContext('2d'), colors=palette(theme,tint), [,,,cream,ink]=colors;
    const {x,y,w,h,nw,nh,first,last,left,right}=d;
    c.scale(2,2);
    c.fillStyle=cream;c.fillRect(0,0,w,h);
    cover(c,d,colors,photo);
    c.save();
    c.strokeStyle=ink;c.lineWidth=.8;c.globalAlpha=.48;
    c.strokeRect(5,5,w-10,h-10);
    if(x)path(c,'M'+x+' 34 V'+(h-34));
    else path(c,'M34 '+y+'H'+(w-34));
    c.restore();
    c.fillStyle=c.strokeStyle=ink;
    const cy=y+nh*.16;
    c.font='500 22px Cormorant,"Songti SC",Georgia,serif';
    lettering(c,zh?'花束明信片':'CARTE POSTALE',left,cy,zh?5:1.65);
    c.save();c.translate(left+72,cy+18);c.globalAlpha=.72;c.lineWidth=.9;
    path(c,'M-72 0H-10 M10 0H72 M-5 0Q0 -2 0 -5Q0 -2 5 0Q0 2 0 5Q0 2 -5 0Z');
    c.restore();
    stamp(c,right-32,y+nh*.155,flower,ink);
    for(const [yy,name] of [[first,zh?'致':'TO'],[last,zh?'署名':'FROM']]){
      c.font='500 14px DM, sans-serif';c.fillStyle=ink;
      lettering(c,name,left,yy-11,zh?3:1.8);
      c.lineWidth=.9;c.strokeStyle='#886b535e';
      path(c,'M'+left+' '+yy+'H'+right);
    }
    c.save();
    if(grain?.naturalWidth){
      c.globalAlpha=.105;c.globalCompositeOperation='overlay';
      c.scale(.48,.48);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,w/.48,h/.48);
      c.globalCompositeOperation='multiply';c.globalAlpha=.071;c.fillRect(0,0,w/.48,h/.48);
    }
    c.restore();
  }
  return {layout,paper,papers,stocks,themeFor};
})();
