// Botanical meshes for Fleura. All dimensions below are in flower radii except the cut stems.
(() => {
  'use strict';
  const T = window.THREE;
  const items = [
    ['poppy',         '虞美人', '#e3452b', 73, '主花'],
    ['peony',         '芍药',   '#ed9aa8', 90, '主花'],
    ['cosmos',        '波斯菊', '#ffeeda', 55, '配花'],
    ['calla',         '马蹄莲', '#f4ebd1', 67, '主花'],
    ['tulip',         '郁金香', '#fa7b69', 52, '主花'],
    ['ranunculus',    '洋牡丹', '#f89b5e', 63, '主花'],
    ['gypsophila',    '满天星', '#f6f0de', 91, '配花'],
    ['eucalyptus',    '尤加利', '#92ab96', 78, '枝叶'],
    ['delphinium',    '飞燕草', '#9aa1df', 83, '配花'],
    ['grass',         '蒲苇',   '#e0bb87', 90, '枝叶'],
    ['rose',          '玫瑰',   '#bd183e', 65, '主花'],
    ['sunflower',     '向日葵', '#f3ae22', 87, '主花'],
    ['daisy',         '雏菊',   '#fff5ed', 43, '配花'],
    ['hydrangea',     '绣球',   '#7caff1', 94, '主花'],
    ['lily',          '百合',   '#f88aa7', 88, '主花'],
    ['anemone',       '银莲花', '#f5eeef', 59, '配花'],
    ['carnation',     '康乃馨', '#eb6480', 61, '主花'],
    ['dahlia',        '大丽花', '#db3976', 82, '主花'],
    ['lavender',      '薰衣草', '#9173cb', 75, '配花'],
    ['orchid',        '蝴蝶兰', '#dfa2da', 69, '主花'],
    ['iris',          '鸢尾',   '#7259bc', 74, '主花'],
    ['chrysanthemum', '菊花',   '#f5b24e', 66, '配花'],
    ['olive',         '橄榄枝', '#71875a', 83, '枝叶'],
    ['fern',          '肾蕨',   '#699552', 89, '枝叶'],
    ['tiger-lily',    '柠檬虎皮', '#ffcd38', 84, '主花'],
    ['red-lily',      '红百合', '#ca2231', 86, '主花'],
    ['berries',       '红果枝', '#b31d24', 85, '配花'],
    ['white-rose',    '白玫瑰', '#f2e4cc', 66, '主花'],
    ['mint-rose',     '薄荷玫瑰', '#c2dca3', 64, '主花'],
    ['mauve-rose',    '藕紫玫瑰', '#b77699', 67, '主花'],
    ['white-tulip',   '白郁金香', '#f9f5dc', 53, '主花'],
    ['purple-lily',   '紫百合', '#984b9d', 86, '主花'],
    ['cream-lily',    '奶油百合', '#fff1bc', 90, '主花'],
    ['pink-nerine',   '粉钻石百合', '#f8b3c8', 83, '配花'],
    ['white-nerine',  '白钻石百合', '#fffaf1', 82, '配花'],
    ['white-gerbera', '白色非洲菊', '#fff9ea', 65, '主花'],
    ['silver-leaf',   '银叶菊', '#aabbad', 84, '枝叶'],
    ['double-lily',   '白重瓣百合', '#fff8e9', 91, '主花'],
    ['white-orchid',  '白蝴蝶兰', '#fff9ee', 68, '主花'],
    ['white-hydrangea','白绣球', '#edf2df', 94, '主花'],
    ['blue-rose',     '蓝玫瑰', '#749ddb', 66, '主花'],
    ['purple-calla',  '紫马蹄莲', '#6a2f65', 65, '主花'],
    ['purple-tulip',  '紫郁金香', '#ae609e', 53, '主花'],
    ['purple-carnation','紫康乃馨', '#9967a5', 61, '主花'],
    ['white-ranunculus','白洋牡丹', '#fff4df', 61, '主花'],
    ['green-spider',  '绿蜘蛛菊', '#b5ce59', 72, '配花'],
    ['pine',          '松枝', '#425c39', 84, '枝叶'],
    ['lisianthus',    '粉洋桔梗', '#f1afc7', 57, '配花'],
    ['gladiolus',     '白剑兰', '#fff9e9', 96, '配花'],
    ['orange-cosmos', '橙色波斯菊', '#f58923', 54, '配花'],
    ['pink-mum',      '粉色大菊', '#f4aec0', 93, '主花'],
    ['purple-mum',    '紫色大菊', '#b8499e', 94, '主花'],
    ['gold-fern',     '金色羽蕨', '#e6b664', 91, '枝叶'],
    ['red-ranunculus','绯红洋牡丹', '#bc101c', 65, '主花'],
    ['red-anemone',   '红银莲花', '#b90925', 61, '配花'],
    ['blush-dahlia',  '粉色大丽花', '#f5bdaf', 87, '主花'],
    ['pink-rose',     '粉玫瑰', '#f0aaa3', 56, '主花'],
    ['orange-poppy',  '橙虞美人', '#ff720d', 73, '主花'],
    ['yellow-poppy',  '黄虞美人', '#ffdf57', 73, '主花'],
    ['craspedia',     '黄金球', '#e6aa13', 27, '配花'],
    ['indigo-hydrangea','靛蓝绣球', '#465fc6', 94, '主花'],
    ['lilac-hydrangea','丁香绣球', '#c4a2d9', 94, '主花'],
    ['white-lisianthus','白洋桔梗', '#fff9ed', 57, '配花'],
    ['sweet-pea',     '香豌豆', '#e62269', 57, '主花'],
    ['lilac-pea',     '紫香豌豆', '#ce9dda', 57, '主花'],
    ['blush-pea',     '粉香豌豆', '#f68aaf', 57, '主花'],
    ['scabiosa',      '松虫草', '#ab80cc', 57, '配花'],
    ['white-scabiosa','白松虫草', '#fff1dc', 57, '配花'],
    ['pink-scabiosa', '红松虫草', '#c12061', 57, '配花'],
    ['jasmine',       '素馨', '#fff9ef', 28, '配花'],
    ['white-stock',   '白紫罗兰', '#fff9ec', 98, '配花'],
    ['white-feather', '白羽毛', '#f9f8f4', 90, '枝叶'],
    ['white-mist',    '雪雾枝', '#f5f2e7', 91, '枝叶'],
    ['open-tulip',    '翻瓣白郁金香', '#fff7de', 64, '主花'],
    ['bougainvillea', '三角梅', '#d82a74', 98, '配花'],
    ['wisteria',      '紫藤', '#aa86e3', 107, '配花'],
    ['daffodil',      '水仙', '#ffdf48', 60, '主花'],
    ['lemon',         '柠檬枝', '#f5d132', 102, '枝叶'],
    ['orange',        '橘子枝', '#ef8320', 98, '枝叶'],
    ['magnolia',      '白玉兰', '#fffbeb', 99, '主花'],
    ['garden-rose',   '花园玫瑰', '#ecae45', 73, '主花'],
    ['pink-hydrangea','粉绣球', '#ed95b4', 94, '主花'],
    ['red-peony',     '红芍药', '#c11631', 90, '主花'],
    ['king-protea',   '帝王花', '#df758b', 97, '主花'],
    ['anthurium',     '红掌', '#d31e30', 78, '主花'],
    ['fritillaria',   '棋盘贝母', '#994b84', 81, '主花'],
    ['scabiosa-black','黑松虫草', '#601631', 62, '主花'],
    ['cornflower',    '矢车菊', '#476fee', 53, '配花'],
    ['chamomile',     '洋甘菊', '#fffdf5', 88, '配花'],
    ['mimosa',        '金合欢', '#f7ca32', 102, '配花'],
    ['lily-valley',   '铃兰', '#faf9e8', 98, '配花'],
    ['astilbe',       '落新妇', '#ec92ae', 99, '配花'],
    ['eryngium',      '蓝刺芹', '#5076ad', 65, '配花'],
    ['lunaria',       '银扇草', '#e3e0ce', 99, '枝叶'],
    ['amaranth',      '垂穗苋', '#a31e44', 114, '配花']
  ].map(([id, name, color, r, kind]) => ({id, name, color, r, kind}));
  const catalog = new Map(items.map(it => [it.id, it]));
  const { sin, cos, PI, abs, pow, sqrt } = Math, TAU = 2 * PI, golden = PI * (3 - sqrt(5));
  const v = (x=0, y=0, z=0) => new T.Vector3(x, y, z);
  const polar = (a, d, z=0) => v(d*cos(a), d*sin(a), z);
  const color = hex => new T.Color(hex);
  const up = v(0,1,0), front = v(0,0,1), right = v(1,0,0);
  const clamp = n => Math.max(0, Math.min(1,n));
  const ease = n => clamp(n)**2 * (3 - 2*clamp(n));
  const mix = (a,b,t) => a + (b-a) * t;
  const lerp = (a,b,t) => a.clone().lerp(b,clamp(t));
  function hash(seed) {
    let h = 5381;
    for (const c of String(seed)) h = Math.imul(h,33) ^ c.charCodeAt(0);
    return h >>> 0;
  }

  // Build each flower directly into a single indexed mesh. Local frames let the
  // same petal construction follow an inflorescence in any direction.
  class Plant {
    constructor(seed) {
      this.vertices = []; this.colors = []; this.indices = [];
      this.s = hash(seed) || 8;
      this.frame = new T.Matrix4();
      this.pieces = [];
      this.pieceLimit=Infinity;
      this.pigmentRanges = [];
    }
    rand(lo=0, hi=1) {
      let x = this.s;
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      this.s = x >>> 0;
      return mix(lo, hi, this.s/4294967296);
    }
    local(center, normal, scale, roll, build) {
      const z = normal.clone().normalize();
      const x = v().crossVectors(Math.abs(z.y) > .999 ? front : up, z).normalize();
      if (roll) x.applyAxisAngle(z, roll);
      const matrix = new T.Matrix4().makeBasis(x, v().crossVectors(z, x), z);
      const saved = this.frame;
      this.frame = saved.clone().multiply(matrix.scale(v(scale,scale,scale)).setPosition(center));
      build();
      this.frame = saved;
    }
    vertex(p,c,shade=1) {
      p.applyMatrix4(this.frame);
      this.vertices.push(p.x,p.y,p.z);
      this.colors.push(c.r*shade, c.g*shade, c.b*shade);
    }
    // Record the first few complete, detachable blades while merging the
    // head. The cut includes any relief such as pollen spots on a lily.
    startPiece() {
      if (!this.record || this.pieces.length>=Math.min(6,this.pieceLimit)) return null;
      return { vertex:this.vertices.length/3, index:this.indices.length };
    }
    endPiece(part,rows,cols,wrapped=false) {
      if(!part) return;
      const slot=this.pieces.length;
      if (this.crystals===2 || (this.crystals===1 && (slot===0 || slot===4)))
        jewel(this,part.vertex,rows,cols,slot);
      this.pieces.push({
        ...part, rows, cols, stride:wrapped ? cols : cols+1,
        vertexEnd:this.vertices.length/3, indexEnd:this.indices.length
      });
    }
    grid(rows, cols, sample, wrap=false, dyeable=this.petals&&!wrap, blade=!wrap) {
      // A swipe can request one loose petal before a model has been displayed.
      // In this path, stop tessellating once its last marked triangle is in.
      if (this.pieces.length>=this.pieceLimit) return;
      const offset = this.vertices.length/3, stride = cols + (wrap ? 0 : 1);
      for (let j=0; j<=rows; j++) {
        for (let i=0; i<stride; i++) {
          sample(j/rows, i/cols);
          if (j===0 || i===cols) continue;
          const a = offset+(j-1)*stride+i, b = i===stride-1 ? a-i : a+1;
          this.indices.push(a,b,a+stride, b,b+stride,a+stride);
        }
      }
      if(dyeable){
        // Consecutive tufts share one dye mask range. Only blades need individual UVs.
        const last=this.pigmentRanges[this.pigmentRanges.length-1];
        if(!blade&&last&&!last[4]&&last[1]===offset)last[1]=this.vertices.length/3;
        else this.pigmentRanges.push([offset,this.vertices.length/3,rows,cols,blade]);
      }
    }
    ball(center, rx, ry, rz, lower, upper=lower, n=8, axis=null, dyeable=false) {
      const a = color(lower), b = color(upper);
      const q = axis && new T.Quaternion().setFromUnitVectors(front,axis.clone().normalize());
      this.grid(Math.max(3,Math.round(n*.6)), n, (t,u) => {
        const d=sin(t*PI), theta=TAU*u;
        const p = v(rx*d*cos(theta), ry*d*sin(theta), -rz*cos(t*PI));
        if (q) p.applyQuaternion(q);
        this.vertex(p.add(center),lerp(a,b,t));
      },true,dyeable);
    }
    bud(center,rx,ry,rz,lower,upper,n,axis) {
      this.ball(center,rx,ry,rz,lower,upper,n,axis,true);
    }
    // Radius and colour vary along a quadratic curve. Transport the normal
    // with the tangent rather than picking a new axis at each ring.
    tube(start, control, end, r0, r1, base, tip, steps=7, sides=6) {
      const path = new T.QuadraticBezierCurve3(start,control,end);
      let tangent=path.getTangent(0), x=v().crossVectors(tangent,abs(tangent.y)>.9 ? right : up).normalize();
      const a=color(base), b=color(tip), y=v(), p=v();
      this.grid(steps,sides,(t,w) => {
        if (w===0) {
          path.getPoint(t,p);
          tangent=path.getTangent(t);
          y.crossVectors(tangent,x).normalize();
          x.crossVectors(y,tangent).normalize();
        }
        const d=mix(r0,r1,t), angle=w*TAU;
        this.vertex(p.clone().addScaledVector(x,d*cos(angle)).addScaledVector(y,d*sin(angle)),
          lerp(a,b,t), .92+.08*cos(angle*3));
      },true);
      return path;
    }
    geometry(size) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.vertices,3));
      g.setAttribute('color', new T.Float32BufferAttribute(this.colors,3));
      if(this.pigmentRanges.length){
        const mask=new Uint8Array(this.vertices.length/3);
        // The print renderer follows a blade's natural edge and centre line.
        // Leave closed buds unmarked and share this compact map across stems.
        const uv=new Uint8Array(mask.length*2);
        for(const [start,end,rows,cols,blade] of this.pigmentRanges){
          mask.fill(1,start,end);
          if(!blade)continue;
          const stride=cols+1;
          for(let i=start;i<end;i++){
            uv[i*2]=Math.round(255*((i-start)%stride)/cols);
            uv[i*2+1]=Math.round(255*Math.floor((i-start)/stride)/rows);
          }
        }
        g.setAttribute('dyeMask',new T.BufferAttribute(mask,1));
        // THREE already declares uv. Alias the same buffer so the editor
        // shader can also be wrapped by the print shader without redeclaration.
        const surface=new T.BufferAttribute(uv,2,true);
        g.setAttribute('petalUV',surface);
        g.setAttribute('uv',surface);
      }
      g.setIndex(this.indices);
      if (size!==1) g.scale(size,size,size);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      if (this.pieces.length) g.userData.pieces=this.pieces;
      return g;
    }
  }

  // Each blade is a curved sheet. Its centre line can bend back inwards;
  // rotating the side edges around that line produces a cup or a rolled lip.
  function petal(m, angle, o) {
    const piece=m.startPiece();
    const {len=1, width=.3, root=.06, base=-.1, height=.4, arch=0,
      power=.65, taper=.25, curl=.09, fold=.05, round=.12, wrap=0, twist=0,
      waves=.012, teeth=0, grooves=4, notch=0, edge=0, rows=10, cols=10, lip=0,
      tint, rim=tint, bottom, vein=0, veinColor=bottom, flecks=0, stroke=0, fan=0} = o;
    const low=color(bottom), mid=color(tint), high=color(rim), stripe=color(veinColor);
    const phase=m.rand(0,TAU), intensity=m.rand(.88,1.07);
    const central = m.rand(.94,1.06), slant = m.rand(-.07,.07)*width;
    const C=cos(angle), S=sin(angle);
    function sample(t,s) {
      const u=s*2-1, k=abs(u);
      const ridges = sin(u*PI*grooves+phase+2*t);
      const frill = sin(u*PI*(grooves*.7)+1.4*phase+.8*t);
      const tip = t**4;
      const span = width*(.008+mix(pow(Math.max(0,sin(t*PI)),power),ease(t),fan)*(1+taper*(2*t-1)));
      const r=root+(len-root)*t - curl*t**3 + arch*sin(t*PI)
        - round*k*k*span*span*t/width + (teeth*frill-notch*(1-k)**4)*tip;
      const side = u*span + slant*t*t;
      const a = wrap*side;
      // A turned margin bends back over itself at the edge. Vary it
      // along a single blade, retaining the same seed in every opening pose.
      const turn=lip ? lip*(.69+.31*sin(phase+u*3+t*7))*(k**5*t*t+.69*tip) : 0;
      const radial = r - (wrap ? (1-cos(a))/wrap : 0)+turn;
      const lateral = wrap ? sin(a)/wrap : side;
      const h = base + central*height*t + stroke*sin(PI*t)
        + fold*u*u*span + twist*u*span*t - turn*.58
        + waves*(.25*ridges*t + frill*t*t + .42*sin(13*t+phase+u*4)*k*t);
      return v(C*radial-S*lateral,S*radial+C*lateral,h);
    }
    m.grid(rows,cols,(row,s) => {
      const t=(1-cos(PI*row))*.5;
      const u=2*s-1, k=abs(u);
      const c=lerp(low,mid,ease((t+.03)*1.7));
      c.lerp(high,clamp(t**2*.72 + edge*k**2 + t**9*.22));
      if (vein) c.lerp(stripe, clamp(vein*(1-k)**3*(1-t**2)));
      const rib = .045*sin(u*PI*grooves+phase+2*t);
      m.vertex(sample(t,s),c,intensity*(.66+.3*ease(t*2)+.06*k+rib));
    });
    for(let i=0;i<flecks;i++) {
      const p = sample(m.rand(.17,.65),m.rand(.18,.82));
      m.ball(p,.011,.011,.011,0x7e1230,0xa02d56,5);
    }
    m.endPiece(piece,rows,cols);
  }
  function wheel(m,n,phase,opts,variation=.045) {
    for(let i=0;i<n;i++){
      const a=phase+TAU*(i+m.rand(-.055,.055))/n;
      const o = typeof opts==='function' ? opts(i,a) : opts;
      petal(m,a,{...o,
        len:(o.len ?? 1)*m.rand(1-variation,1+variation),
        height:(o.height ?? .4)+m.rand(-variation,variation),
        width:(o.width ?? .3)*m.rand(.94,1.07)
      });
    }
  }
  function pollen(m,d,z,count,fill,cap,bead=.1,height=.45) {
    m.ball(v(0,0,z),d,d,d*height,fill,cap,17);
    for(let i=0;i<count;i++){
      const k=sqrt((i+.5)/count), a=i*golden, r=m.rand(.77,1.17)*bead*d;
      const p=polar(a,d*k,z+height*d*sqrt(1-k*k));
      m.ball(p,r,r,r*1.28,fill,m.rand()>.18 ? cap : fill,5);
    }
  }
  function stamens(m,n,r,z,h,thread,tip,thickness=.006) {
    for(let i=0;i<n;i++) {
      const a=i*golden, d=r*m.rand(.67,1.05);
      const p=polar(a,d,z+h*m.rand(.6,1.25));
      m.tube(polar(a,d*.55,z),polar(a-.09,d*.77,z+h*.75),p,
        thickness,thickness*.6,thread,thread,3,4);
      m.ball(p,thickness*2.6,thickness*2.7,thickness*4,thread,tip,6,polar(a,.4,1));
    }
  }

  function poppy(m,id){
    const papery={fan: .56,bottom:0x610c23,tint:0xf33518,rim:0xff7643,waves: .047,teeth: .019,notch: .026,
      cols:36,rows:18,grooves:8,lip:.031,power: .48,width: .705,fold: .18,twist: .09,round: .32};
    if(id==='orange-poppy') Object.assign(papery,{bottom:0xb73904,tint:0xff6904,rim:0xffad33});
    if(id==='yellow-poppy') Object.assign(papery,{bottom:0xd59518,tint:0xffde58,rim:0xfff4b7});
    wheel(m,4,.45,{...papery,len:1.02,height: .36,curl: .005,stroke:-.08});
    wheel(m,3,1.48,{...papery,len:1.04,height: .57,curl: .17,stroke:-.11,fold: .23,tint:id==='poppy'?0xe8280e:papery.tint});
    stamens(m,64,.29,.018,.2,id==='poppy'?0x67242b:0xd1830a,0xffcd3d,.008);
    m.ball(v(0,0,.145),.13,.13,.143,0x627137,0xb2b355,14);
    for(let i=0;i<10;i++) {
      const a=i*TAU/10;
      m.tube(v(0,0,.292),polar(a,.066,.286),polar(a,.114,.226),.006,.012,0x33192d,0x662732,3,4);
    }
  }

  // Guard petals bend backwards one row at a time. All four states have the
  // same vertex/index order so an opening can also be interpolated on screen.
  const roseTones={
    rose:[0x440012,0xa30725,0xe23a4c],
    'garden-rose':[0x9b4510,0xf9ae31,0xffedab],
    'white-rose':[0x9b6c37,0xf1ddba,0xfffff8],
    'pink-rose':[0x9c3b37,0xfba79b,0xffe2d2],
    'mint-rose':[0x799044,0xc2dca3,0xf3f9d8],
    'blue-rose':[0x203c7a,0x597fc7,0xa4ceff],
    'mauve-rose':[0x5e2754,0xac678e,0xf2bcd9]
  };
  function gardenRose(m,id,opening) {
    const [bottom,tint,rim]=roseTones[id];
    const phase=m.rand(0,TAU), flat=opening===3;
    const layers=id==='garden-rose'?[7,8,8,7,6,5,4]:id==='mint-rose'?[7,7,7,6,5,4]:id==='mauve-rose'?[5,6,6,5,5,4]:[6,6,5,5,4,3];
    m.bud(v(0,0,-.022),.199,.199,.179,bottom,tint,14);
    layers.forEach((count,i)=>{
      const t=i/layers.length, k=1-t;
      const turned=flat||i<opening;
      const reach=k**1.1;
      const width=(.175+.82*k)*.524*(id==='mint-rose' ? .91 : 1);
      const shape=turned ? {
        // A lifted fold close to the base and a low rim form the rolled lip.
        len:reach*(flat?1.39:opening===1?1.126:1.27), curl:reach*.071, arch:reach*.047,
        height:flat ? .048+.075*t : (opening===1 ? -.041 : -.22+1.99*t),
        stroke:flat ? .072 : .387+.21*t, twist:flat ? .09 : .285,
        fold:flat ? .026 : -.36, wrap:.76, fan:.26
      } : {
        len:reach*1.039, curl:reach*(.23+.18*t), arch:reach*.257,
        height:.394+.423*t, stroke:.061-.036*t, twist:.365, fold:-.32,
        wrap:1.52/(.24+.76*k), fan:.378
      };
      wheel(m,count,phase+i*golden,{
        bottom,tint,rim, ...shape,
        width:width*(turned?1.16:1.185), root:.018+.09*k, base:-.213+.264*t,
        power:.47, round:.39, taper:.24, edge:.085, lip:.073*k,
        rows:i<3?18:14, cols:i<3?20:16,
        notch:i<2 ? .025:0, waves:(id==='garden-rose' ? .052:id==='mauve-rose' ? .032:.036)*(.37+.63*k)
      },.037);
    });
    const throat=color(bottom), body=color(tint), edge=color(rim);
    m.grid(89,8,(t,u)=>{
      const a=phase+TAU*t*3.23, d=(.169-.152*t)*(.51+.48*u)+.012*u*u+.006*sin(2*a+1.7*u);
      const z=flat ? .021+.153*u : .09+u*(.592+.064*t+.023*sin(2.3*a)+.008*sin(4.7*a));
      const c=lerp(throat,body,u**4);
      m.vertex(polar(a,d,z),c.lerp(edge,u**9*.32));
    });
  }

  // The remaining double flowers form successively smaller petal whorls.
  function doubleFlower(m,id){
    const petals={
      peony: [0x92173e,0xe87590,0xffcddc, [7,8,9,9,9,9,8,7,6,4], .084,.362,.29],
      'red-peony':[0x59051b,0xc10b24,0xf3605a,[7,8,8,9,10,9,8,8,5,5],.091,.365,.284],
      'white-ranunculus':[0xb0a460,0xfceac7,0xfffdfa,[10,9,9,9,8,8,7,6,5,4],.018,.243,.437],
      'red-ranunculus':[0x50020a,0xae0311,0xe72226,[10,10,9,9,9,8,7,6,5,4],.019,.252,.437],
      'blush-dahlia':[0xa24b40,0xf3a79f,0xffd1da,[15,14,13,12,11,10,9,8,7,6],.018,.172,.114],
      'purple-carnation':[0x571357,0x8a4399,0xd2a3df,[9,10,9,9,8,8,5],.073,.255,.233],
      ranunculus:[0xab441c,0xf58142,0xffbe80, [9,10,9,9,9,8,7,6,5,4],.014,.25,.42],
      carnation:[0x850634,0xee264f,0xff8e97, [9,10,9,9,8,8,5],.076,.246,.217],
      dahlia:[0x5c072f,0xd8135c,0xff9bac, [18,17,16,15,13,12,11,9,8,6],.012,.14,.11],
      chrysanthemum:[0xba4b09,0xf49819,0xffeb8e, [27,26,25,23,21,18,16,12,9],.012,.083,.24]
    };
    const [bottom,tint,rim,loops,waves,w,curl]=petals[id];
    if(id.endsWith('ranunculus'))return ranunculus(m,loops,bottom,tint,rim);
    const peony=id.endsWith('peony'), frill=id.endsWith('carnation');
    const pointed=id.endsWith('dahlia'), narrow=id==='chrysanthemum', angular=pointed||narrow;
    const phase=m.rand(0,TAU);
    m.bud(v(0,0,.009),.172,.172,.205,bottom,bottom,14);
    loops.forEach((n,i) => {
      const t=i/loops.length, k=1-t;
      const inner = mix(.1,.47,t);
      const width=w*(.2+.86*k)*(peony?1.13:frill?1.31:1.14);
      const arc=angular ? .164 : .07;
      const r=k**(angular ? .92: .91);
      const fold = pointed ? .77:narrow ? .86:frill ? .29: .15;
      wheel(m,n,phase+golden*i, {
        bottom,tint,rim, width, waves:waves*(1-.67*t),
        base:-.22+.25*t, root: .015+.093*k, height:inner+(frill ? .32:angular ? .295: .265),
        len:r*(1+curl*.68), curl:r*curl*(.6+t), arch:r*(angular ? .06: .075),
        stroke:-(1-t)*arc, fold,
        wrap: (angular ? .3:1.15)/(.24+.76*k),
        twist:frill ? .32:peony ? .27: .09,
        fan:frill ? .74:peony ? .38:narrow ? .43: .04,
        teeth: (frill ? .049:peony ? .023: .002)*(.4+k*.6),
        power:pointed?1.03:narrow ? .56:frill ? .39: .51,
        round:pointed ? .19:frill ? .081: .225,
        taper:pointed?-.17:frill ? .36:peony ? .24: .32, notch:peony ? .012:0,
        lip:peony?.035*k:0, cols:frill?22:angular?6:peony&&i<4?24:18, rows:angular?10:14, edge:frill ? .28: .085
      },frill ? .074:angular ? .023:peony ? .089: .046);
    });
    if (peony || frill) {
      for(let i=0;i<12;i++) {
        petal(m,i*golden,{width: .08,len:m.rand(.042,.171),root: .024,base: .411,height:m.rand(.28,.45),
          bottom,tint,rim,fan: .76,twist: .41,teeth: .021,waves: .043,arch: .043,cols:10,rows:7});
      }
    } else {
      const d=angular ? .046: .067;
      m.bud(v(0,0,.53),d,d,.115,bottom,tint,10);
      wheel(m,8,0,{bottom,tint,rim,width: .042,len: .107,curl: .042,base: .482,height: .216,arch: .033,cols:6,rows:6});
      pollen(m,.041,.659,21,bottom,tint,.174,.75);
    }
  }

  function meadow(m,id){
    const white={bottom:0x94845a,tint:0xfff5ec,rim:0xfffcf4};
    if(id==='orange-cosmos') {
      const amber={bottom:0xc9520b,tint:0xff8d0c,rim:0xffac23,root:.058,base:-.108,
        height:.339,width:.306,curl:.024,fan:.562,stroke:-.058,twist:.17,grooves:4,
        waves:.029,teeth:.047,notch:.043,cols:14,power:.38,taper:.518};
      wheel(m,8,.352,amber);
      wheel(m,5,.714,{...amber,len:.651,height:.353,width:.215});
      pollen(m,.219,.147,78,0x99470c,0xffc12a,.092,.564);
    } else if(id==='cosmos') {
      wheel(m,8,.29,{...white,bottom:0xe39392,root: .065,height: .28,width: .34,curl:0,fan: .61,
        stroke:-.069,twist: .17,grooves:5,waves: .026,teeth: .042,notch: .041,cols:17,power: .42,taper: .57});
      pollen(m,.234,.078,95,0xc76b02,0xffea42,.086,.57);
    } else if (id==='sunflower') {
      const goldenRays={bottom:0xb53b05,tint:0xffae05,rim:0xffe531,root: .27,height: .18,
        power: .83,width: .112,taper:-.12,curl:0,twist: .36,fold: .48,rows:9,cols:7};
      wheel(m,25,0,{...goldenRays,base:-.17,stroke: .05});
      wheel(m,22,.12,{...goldenRays,len: .91,base:-.12,height: .32,stroke:-.07});
      pollen(m,.468,.015,230,0x451b0a,0x90521c,.057,.38);
      for(let i=0;i<104;i++) {
        const d=m.rand(.392,.475), p=polar(golden*i,d,.042+(.47-d)*.8);
        m.ball(p,.021,.021,.039,0x592201,0xff9e05,5);
      }
    } else if (id==='daisy') {
      const rays={...white,bottom:0xeda7ae,root: .15,height: .17,width: .117,power: .52,
        taper: .46,curl: .01,stroke: .105,fold: .25,rows:8,cols:6};
      wheel(m,19,0,{...rays,height: .09});
      wheel(m,17,.13,{...rays,len: .91,height: .27});
      pollen(m,.295,.088,108,0xc97000,0xffcf1d,.084,.58);
    } else {
      const linen={...white,bottom:0xb4a9be,width: .425,round: .235,fan: .29,height: .425,curl: .01,
        stroke:-.086,waves: .024,twist: .16,power: .52,fold: .35,cols:13};
      if(id==='red-anemone')Object.assign(linen,{bottom:0x46071b,tint:0xaf001a,rim:0xef1531});
      wheel(m,6,.76,linen);
      wheel(m,5,.19,{...linen,height: .63,len: .91,curl: .108});
      stamens(m,58,.36,.05,.213,0x211937,0x53426d,.01);
      pollen(m,.22,.12,65,0x181229,0x342551,.09,.77);
    }
  }

  function gerbera(m) {
    const rays={bottom:0xaf7948,tint:0xfff3d9,rim:0xfffffb,root:.129,base:-.106,
      width:.082,stroke:.086,twist:.19,power:.48,fan:.11,taper:.24,
      curl:.01,fold:.36,rows:12,cols:6,notch:.019,teeth:.012};
    wheel(m,29,.11,{...rays,len:1.013,height:.062});
    wheel(m,27,.19,{...rays,len:.936,height:.18,taper:.34});
    wheel(m,24,.33,{...rays,len:.807,height:.251,taper:.18});
    wheel(m,30,.44,{...rays,base:.01,len:.423,height:.204,width:.036,
      tint:0xf2bf61,rim:0xffefaa,rows:6,cols:4,stroke:.035});
    pollen(m,.218,.127,96,0x322318,0x694528,.085,.395);
    stamens(m,54,.262,.064,.105,0xb46f26,0xffdf63,.006);
  }

  // An umbel of reflexed, rippled flowers with long projecting anthers.
  function nerine(m,white) {
    const root=v(0,-.649,0);
    const heads=[
      [-.46,-.119,.072,.531], [.427,-.09,-.074,.594],
      [.019,.517,-.183,.539], [.004,.123,.381,.588]
    ];
    const shell=white ? 0xfffdf6 : 0xf6a9bd, rim=white ? 0xfffff7 : 0xffdae8;
    const throat=white ? 0xbda56a : 0xba4163;
    for(const [x,y,z,size] of heads) {
      const p=v(x,y,z), n=v(1.38*x,y+.06,z+.635).normalize();
      m.tube(root,lerp(root,p,.72).add(v(-x*.18,.075,-.14)),p,.021,.011,0x6e8942,0xa6a057);
      m.ball(p,.046,.048,.07,0x78973d,0xb6af72,8,n);
      m.local(p,n,size,m.rand(0,TAU),()=>{
        for(let i=0;i<6;i++) {
          const angle=TAU*i/6+m.rand(-.121,.121);
          const wave=m.rand(0,TAU), twist=m.rand(-.188,.206), bend=m.rand(.64,.92);
          const width=m.rand(.102,.15), length=m.rand(.945,1.052);
          const piece=m.startPiece();
          m.grid(27,6,(t,w)=>{
            const u=w*2-1, k=abs(u), span=width*pow(Math.max(0,sin(PI*t)),.672);
            const r=(1.56*t-bend*t**3)*length;
            const side=span*(u+.12*sin(10*PI*t+wave))+twist*t*t;
            const z=.962*t-1.28*t**3+.038*k*k*sin(PI*11*t+wave)
              +.029*sin(t*PI*5+wave)+span*u*sin(t*5+wave)*.491;
            const pos=polar(angle,r,z).addScaledVector(polar(angle+PI/2,1),side);
            const c=lerp(color(throat),color(shell),ease(t*1.95));
            c.lerp(color(rim),.56*k*k+.33*t);
            m.vertex(pos,c,.77+.217*ease(t*3)+.038*cos(u*PI*3));
          });
          m.endPiece(piece,27,6);
          const end=polar(angle,.421,m.rand(.785,1.037));
          m.tube(v(),polar(angle,.178,.718),end,.012,.008,throat,rim,8,5);
          m.ball(end,.022,.023,.076,0x732b27,0xb65f36,7,polar(angle+PI/2,1,.083));
        }
      });
    }
    for(const sign of [-1,1]) {
      const bud=v(sign*.425,.557,-.28), n=v(sign*.66,.841,-.16).normalize();
      m.tube(root,v(.24*sign,.13,-.055),bud,.017,.011,0x8a9243,0x9eaf73);
      m.bud(bud,.056,.054,.169,0x9eaf73,shell,9,n);
    }
  }

  // Finely lobed, silver-grey dusty miller. Lobes are part of each leaf,
  // so a detached leaf keeps its silhouette from every angle.
  function dustyMiller(m) {
    const stem=m.tube(v(0,-.87,0),v(-.138,.165,.124),v(.046,.716,-.024),
      .033,.011,0x7b8669,0xbeccad,12,8);
    for(let i=0;i<10;i++) {
      const t=i/10, p=stem.getPoint(.051+.91*t);
      const axis=v((i%2?1:-1)*(.966-t*.472),.412+.614*t,sin(i*golden)*.398).normalize();
      const size=.848-.419*t;
      const end=p.clone().addScaledVector(axis,size);
      leaves(m,p,end,.221*size,.129*size,0x6c8273,0xa8b7aa,0xe4e6dc,
        {turn:m.rand(-.784,.82),cols:8,rows:60,lobes:m.rand(4.5,5.4),
         fold:.324,power:.61,taper:.168,twist:.493});
    }
  }

  function tulip(m,id) {
    const white=id==='white-tulip', purple=id==='purple-tulip';
    const colors=white ? {bottom:0x89a24f,tint:0xf7f4dd,rim:0xfffffe} :
      {bottom:0x92a246,tint:0xf25450,rim:0xffc498};
    if(purple) Object.assign(colors,{tint:0x983386,rim:0xe7a5ce});
    const shell={...colors,len: .58,root: .082,base:-.91,height:1.67,curl: .27,arch: .22,width: .498,
      rows:26,cols:24,power: .445,wrap:1.75,fold: .06,round: .09,twist: .13,waves: .016,edge: .33};
    stamens(m,6,.153,-.74,.85,0xf8db74,0x524948,.018);
    m.ball(v(0,0,-.437),.123,.126,.489,0x8e923e,0xffde61,12);
    wheel(m,3,.78,{...shell,len:white ? .764 : .69,curl: .205,arch: .242,taper: .16});
    wheel(m,3,1.82,{...shell,tint:white?0xfffce8:purple?0x922978:0xe83730,arch: .131,power: .64,height:white?1.79:1.731});
  }

  function calla(m,purple) {
    // Rolled spathe around a tapering, pollen-covered spadix.
    const green=color(0x79963e), ivory=color(purple?0x4b103d:0xfff3cf), edge=color(purple?0x99487f:0xfffff8);
    const piece=m.startPiece();
    m.grid(25,46,(t,u) => {
      const s=u*2-1, a=1.89+s*mix(PI*1.34,2.48,t)+t*.69;
      const peak=Math.exp(-15*s*s);
      const d=.092+.56*t*t +.105*sin(t*PI)+.11*s*t+.12*peak*t**5;
      const z=-.96+t*(1.35+(.65*peak-.25*abs(s))*t)-.22*peak*t**9;
      const c=lerp(green,ivory,ease((t-.05)*1.9));
      c.lerp(edge,t*t);
      m.vertex(polar(a,d,z),c,.8+.19*t+.05*sin(a*13));
    });
    m.endPiece(piece,25,46);
    m.tube(v(0,0,-.69),v(.035,.04,.08),v(-.08,0,.666),.088,.048,0xdc8a02,0xffd52a,12,12);
    for (let i=0;i<161;i++) {
      const t=i/161;
      const p=polar(golden*i,.071-.024*t,-.29+.946*t).add(v(-.074*t*t,.019,0));
      m.ball(p,.016,.016,.024,0xc17708,0xffd64c,5);
    }
  }

  const crystalLevel=(id,n)=>id.endsWith('lily') ? Math.max(0,Math.min(2,Math.round(n)||0)) : 0;

  // Derive each jewel's seat and normal directly from its petal grid. Facets
  // use independent vertices to keep their cut edges at small display sizes.
  function jewel(m,first,rows,cols,slot) {
    const row=Math.round(rows*(.697+.042*sin(slot*5))), col=Math.round(cols*.5);
    const point=(y,x)=>v().fromArray(m.vertices,3*(first+(row+y)*(cols+1)+col+x));
    const origin=point(0,0), along=point(1,0).sub(point(-1,0));
    const across=point(0,1).sub(point(0,-1));
    const n=along.cross(across).normalize();
    const frame=m.frame;
    m.frame=new T.Matrix4();
    m.local(origin,n,.067,.37*slot,()=>{
      const face=(a,b,c,hex,gain=1)=>{
        const offset=m.vertices.length/3, hue=color(hex);
        m.vertex(a,hue,gain); m.vertex(b,hue,gain); m.vertex(c,hue,gain);
        m.indices.push(offset,offset+1,offset+2);
      };
      const tone=[0x5d7182,0xd5e7f0,0x81929f,0xffffff,0xa2b1be,0x65799c,0xeef7ff,0x9bafbb];
      for(let j=0;j<8;j++) {
        const a=TAU*j/8, b=a+PI/4;
        const edge=angle=>polar(angle,1,.21);
        face(v(0,0,-.49),edge(a),edge(b),0x647587);
        face(edge(a),edge(b),polar(a+PI/8,.54,.74),tone[j]);
        face(polar(a-PI/8,.54,.74),edge(a),polar(a+PI/8,.54,.74),tone[(j+3)%8],1.37);
        face(polar(a-PI/8,.54,.74),polar(a+PI/8,.54,.74),v(0,0,.82),0xd8eafa,1.38);
      }
      for(let j=0;j<4;j++) {
        const a=PI*j/2+.19;
        face(polar(a+PI/2,.164,.87),polar(a-PI/2,.164,.87),
          polar(a,j%2?1.982:1.394,.89),0xffffff,2.3);
      }
    });
    m.frame=frame;
  }

  function doubleLily(m) {
    // Petaloid stamens in the centre replace the anthers of a single lily.
    const cream={bottom:0xa6a742,tint:0xfff2d3,rim:0xfffffd,root:.024,
      vein:.66,veinColor:0xf8d766,width:.298,base:-.121,len:1.127,curl:.126,
      arch:.115,stroke:.222,taper:.046,fold:.41,power:.82,waves:.028,
      edge:.63,twist:.168,rows:18,cols:14};
    wheel(m,6,.16,{...cream,height:.208});
    wheel(m,6,.67,{...cream,len:1.01,width:.31,height:.424});
    wheel(m,5,.34,{...cream,len:.812,width:.263,height:.618,arch:.074});
    wheel(m,5,.94,{...cream,len:.579,width:.181,height:.866,stroke:.041,fold:.68});
    wheel(m,5,.52,{...cream,len:.263,width:.123,height:.764,stroke:.072,arch:.094});
    m.ball(v(0,0,.212),.105,.114,.349,0xa19236,0xffedaf,9);
  }

  function lily(m,id){
    const blade={bottom:0xaf9f41,tint:0xf790ae,rim:0xfffcf7,width: .27,height: .49,
      len:1.086,curl: .11,stroke: .282,power: .92,taper: .07,arch: .13,fold: .53,
      waves: .027,edge:1.15,vein: .94,veinColor:0xb7154a,cols:18,rows:17,flecks:22};
    const cream=id==='cream-lily', purple=id==='purple-lily';
    if(cream) Object.assign(blade,{bottom:0xc69d26,tint:0xffedaf,rim:0xfffef1,
      veinColor:0xffd643,vein:.81,width:.301,stroke:.369,height:.561,waves:.021,flecks:0});
    if(purple) Object.assign(blade,{bottom:0x5d143d,tint:0x982e8f,rim:0xe5a3cf,veinColor:0x671559,
      vein:.84,width:.283,stroke:.26,curl:.166,waves:.035,edge:.56,flecks:17});
    m.ball(v(0,0,-.019),.13,.13,.078,0x8d8032,cream?0xffcd36:0xe2c466,10);
    wheel(m,3,.49,{...blade,height:cream ? .437 : .255,width:cream ? .265 : .224,twist:.24});
    wheel(m,3,1.54,blade);
    for(let i=0;i<6;i++){
      const a=i*TAU/6+.4,tip=polar(a,.437,m.rand(.62,.92));
      m.tube(v(0,0,-.11),polar(a,.18,.747),tip,.014,.009,0x9f9b33,0xfff3b9,8);
      m.ball(tip,.026,.028,.104,0x701a08,0xce4a13,8,polar(a+1.2,1,.17));
    }
    m.tube(v(0,0,-.16),v(.066,.05,.6),v(.08,.22,1.07),.024,.015,0x6b8a45,0xe8e893);
    m.ball(v(.08,.22,1.07),.054,.054,.035,0x668543,0x936441);
  }
  // Back-swept tepals of the tiger lily fold towards the stalk at the tip.
  // The spots are tiny raised meshes sampled from the blade, never flat decals.
  function recurvedLily(m, tiger) {
    const A=color(tiger?0x9e7423:0x6e0e20), B=color(tiger?0xffca20:0xd60c20);
    const C=color(tiger?0xffeb75:0xff5937);
    m.ball(v(0,0,-.018),.115,.113,.078,tiger?0x918236:0x981426,tiger?0xe8c134:0xde6f27,10);
    for (let i=0;i<6;i++) {
      const a=i*PI/3+.25+m.rand(-.064,.064);
      const outer=i%2===0, length=m.rand(.95,1.035);
      const bend=outer ? .05: .165, span=outer ? .188: .251;
      const delta=m.rand(-.28,.28), wobble=m.rand(0,TAU);
      function blade(t,u) {
        const k=abs(u), w=span*pow(Math.max(0,sin(t*PI)),.88)*(.88+.14*t);
        const d=.016+length*(tiger?1.86*t-1.25*t**4:1.22*t-.172*t**4);
        const z=-.052+(tiger ? .94:1.08)*t + bend*sin(PI*t)-(tiger?1.32: .85)*t**3
          + (k*k*.44+delta*u*t)*w + .019*sin(t*39+wobble)*k*k - .039*(1-k)**5;
        return polar(a,d,z).addScaledVector(polar(a+PI/2,1),w*u);
      }
      const piece=m.startPiece();
      m.grid(23,14,(t,s)=>{
        const u=s*2-1;
        const c=lerp(A,B,ease((t+.08)*2.1));
        c.lerp(C,clamp(.55*t*t+.26*u*u+.27*(1-abs(u))**7));
        m.vertex(blade(t,u),c,(outer ? .866: .988)+.069*cos(u*PI*4));
      });
      for(let j=0;j<(tiger?31:12);j++){
        const t=m.rand(.136,.715), u=m.rand(.12,.87)*(j%2?-1:1);
        const r=m.rand(.006,.017);
        const p=blade(t,u);
        const axis=blade(t+.023,u).sub(p).normalize();
        m.ball(p,r,r,r*1.65,tiger?0x321310:0x510512,tiger?0x59202a:0x710918,5,axis);
      }
      m.endPiece(piece,23,14);
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3+.74;
      const p=polar(a,m.rand(.38,.53),m.rand(.71,.91));
      p.y-=tiger ? .25: .065;
      m.tube(v(0,0,-.089),polar(a,.24,.58),p,.015,.009,tiger?0xdba226:0xeece79,0xffefb4,10);
      m.ball(p,.031,.032,.107,0x501515,tiger?0x9d3718:0xffb43d,10,polar(a+1.24,1,m.rand(-.48,.57)));
    }
    const pistil=v(.032,tiger?-.18: .12,1.07);
    m.tube(v(0,0,-.122),v(.02,0,.644),pistil,.023,.015,0x668931,0xdfcd66);
    for(let j=0;j<3;j++) m.ball(pistil.clone().add(polar(j*TAU/3,.026)),.026,.026,.028,0x91822a,0x713423,7);
  }

  function berries(m) {
    const axis=m.tube(v(0,-.87,0),v(-.195,.26,-.081),v(.146,.84,0),.034,.009,0x49341c,0x866043,12,7);
    for (let i=0;i<9;i++){
      const t=i/9, base=axis.getPoint(.087+t*.91);
      const a=golden*i+.49;
      const len=(.88-.46*t)*m.rand(.65,1.02);
      const tip=base.clone().add(v(cos(a)*len,.42-t*.2,sin(a)*len));
      const control=lerp(base,tip,.71).add(v(m.rand(-.116,.133),-.069,.05));
      const branch=m.tube(base,control,tip,.017,.007,0x563923,0x9a5437,5,5);
      const count=i%3===1?6:4;
      for(let j=0;j<count;j++) {
        const root=branch.getPoint(.38+.62*j/count);
        const k=j*golden+.41*i;
        const point=root.clone().add(v(cos(k)*.124,m.rand(.022,.149),sin(k)*.129));
        const r=m.rand(.058,.102);
        m.tube(root,lerp(root,point,.72),point,.009,.005,0x723923,0xaf6835,3,4);
        const n=point.clone().sub(root).normalize();
        const piece=m.startPiece();
        m.bud(point,r,r,r*.94,0x670715, j%3?0xe62113:0xb50d20,10,n);
        const scar=point.clone().addScaledVector(n,.93*r);
        m.ball(scar,r*.183,r*.17,r*.098,0x401811,0x442018,5,n);
        m.endPiece(piece,6,10,true);
      }
    }
  }

  function orchid(m,white){
    const blush={bottom:0x9b2655,tint:0xe78fcc,rim:0xffdbf2,edge: .37,
      root: .025,height: .24,curl: .14,fold: .22,power: .66,cols:17,stroke:-.05};
    if(white) Object.assign(blush,{bottom:0xa9a175,tint:0xfff7ee,rim:0xffffff});
    wheel(m,3,PI/2,{...blush,len:1.01,width:.3,vein:.7,veinColor:white?0xe8dcb6:0xa53487});
    for(const a of [.237,PI-.237])
      petal(m,a,{...blush,len:1.14,width: .499,height: .4,twist: .16,waves: .02,taper: .05});
    petal(m,-PI/2,{...blush,len: .8,width: .21,height: .73,bottom:0xe3881c,stroke: .28,
      tint:white?0xffbc44:0xc51b5d,rim:white?0xfffaeb:0xf7849c,power: .28,vein: .85,veinColor:0xffed4a,fold: .44,waves: .038,flecks:16});
    for (const a of [-.76,-PI+.76])
      petal(m,a,{...blush,base: .19,height: .52,len: .432,width: .162,arch: .11,tint:white?0xf8ba41:0xad2242});
    m.ball(v(0,.04,.27),.125,.122,.195,0xb5245d,0xfffbeb,11);
  }
  function iris(m) {
    const violet={bottom:0x443161,tint:0x6445bc,rim:0xa598e3,root: .06,cols:18,
      width: .372,stroke: .36,twist: .16,power: .59,arch: .12,waves: .051,edge: .32,fold: .25};
    wheel(m,3,-PI/2,{...violet,base:-.44,len:1.15,curl: .18,height: .18,stroke: .475,
      vein:1,veinColor:0xffead2,taper: .35});
    wheel(m,3,-PI/2,{...violet,base:-.37,len: .547,width: .036,height: .09,stroke: .43,
      tint:0xffd92b,rim:0xffb52b,waves: .017,taper:0,curl: .013});
    wheel(m,3,-PI/2+PI/3,{...violet,base:-.4,len: .439,curl: .29,arch: .31,
      height:1.392,tint:0x9186db,rim:0xdbcdf9,width: .31,stroke: .031});
  }

  function leaves(m,origin,end,width,bend,base,mid,pale,options={}) {
    const axis=end.clone().sub(origin).normalize();
    const normal=options.normal || front;
    const lateral=v().crossVectors(normal,axis);
    if(lateral.lengthSq()<.001) lateral.crossVectors(up,axis);
    lateral.normalize().applyAxisAngle(axis,options.turn||0);
    const n=v().crossVectors(axis,lateral).normalize();
    const a=color(base), b=color(mid), c=color(pale);
    const {taper=0, power=.74, fold=.22, twist=.13, rows=10, cols=6} = options;
    const piece=m.startPiece();
    m.grid(rows,cols,(t,w) => {
      const s=w*2-1;
      let ripple=options.serrated ? .95+.054*cos(PI*rows*t) : 1;
      if (options.lobes) {
        const phase=t*TAU*options.lobes+.58*s;
        ripple=(.30+.71*pow(.5-.5*cos(phase),.516))*(.88+.12*cos(phase*3));
      }
      const d=sin(PI*t);
      const r=width*pow(Math.max(0,d),power)*(1+taper*(t*2-1)) * ripple;
      const p=lerp(origin,end,t).addScaledVector(lateral,s*r);
      p.addScaledVector(n,bend*d+r*(s*s*fold+twist*s*t-.06*(1-abs(s))**6));
      const l=lerp(a,b,ease(t*1.55));
      l.lerp(c,clamp(.34*(1-abs(s))**7+.24*t*t+.18*abs(s)));
      m.vertex(p,l,.88+.12*sin(PI*t)+.053*sin(t*9*PI-abs(s)*PI));
    },false,m.foliage);
    m.endPiece(piece,rows,cols);
  }
  function spray(m,id){
    const white=id==='white-hydrangea', pink=id==='pink-hydrangea', blue=id.endsWith('hydrangea');
    const count=blue ? 68 : 49;
    const a=m.rand(-.2,.2);
    for(let i=0;i<count;i++) {
      let n,p;
      if(blue) {
        const z=1-1.57*(i+.5)/count;
        n=polar(i*golden,sqrt(1-z*z),z);
        p=n.clone().multiplyScalar(m.rand(.694,.784)); p.z-=.132;
        m.tube(v(0,0,-.3),p.clone().multiplyScalar(.57),p,.023,.011,0x657854,0x9ca86e,3,4);
      } else {
        const j=i%9, theta=(j/8-.5)*2.25+a;
        const node=v(.46*sin(theta),-.235+.18*cos(theta),.21*sin(j*5));
        if(i<9) m.tube(v(0,-.69,0),v(.36*node.x,-.331,0),node,.01,.006,0x768842,0x959e57,4,5);
        const d=golden*i;
        p=v(.74*sin(theta)+.202*cos(d),-.18+.761*cos(theta)+.282*sin(d),node.z+m.rand(-.24,.23));
        n=v(sin(theta),m.rand(.03,.88),m.rand(.2,1)).normalize();
        m.tube(node,lerp(node,p,.55).add(v(.065,.012,.03)),p,.006,.003,0x7f904a,0x9ba966,3,4);
      }
      const hues=white?[0xfffefa,0xdfe4c2,0xf8f9ea,0xf3f2d9]
        :pink?[0xf792af,0xdb6589,0xffafbc,0xed87a2,0xf1b3cf]
        :id==='indigo-hydrangea'?[0x4956c2,0x284fbc,0x556bcc,0x505fcc]
        :id==='lilac-hydrangea'?[0xb696c6,0xd6aadf,0xc5a3de,0xca9ed3]
        :[0x739fe3,0x5c86d2,0x8a8fdd,0x9abcdc,0x95adf7];
      const hue=hues[Math.floor(m.rand(0,hues.length))];
      m.local(p,n,blue?m.rand(.208,.279):m.rand(.046,.096),i*1.74,()=>{
        wheel(m,blue?4:5,0,{root:0,len:1.04,width:blue ? .419: .45,base:-.06,height:blue ? .44: .56,
          bottom:white?0x97a157:pink?0xa32d5c:blue?0x373f8b:0xc9b393,tint:blue?hue:0xfffcf3,rim:pink?0xffe2db:id==='indigo-hydrangea'?0x7f94ea:blue&&!white?0xd2ddff:0xfffcf8,
          power: .62,waves: .024,stroke:-.06,fold: .36,twist: .24,cols:4,rows:5});
        m.ball(v(0,0,.111),.16,.16,.151,blue&&!white?0x545096:0xb8ad52,0xffefa6,6);
      });
    }
  }
  function raceme(m,id){
    const violet=id==='lavender';
    const end=v(.11,1,0);
    const stalk=m.tube(v(0,-.92,0),v(-.093,.21,0),end,.021,.008,0x677c43,0x9aa56a,12,7);
    const count=violet?46:15;
    for(let i=0;i<count;i++){
      const t=i/count, s=violet ? .12+.84*t: .11+.85*t;
      const a=golden*i+.525, root=stalk.getPoint(s);
      const n=v(sin(a),.38+.55*t,cos(a)+.34).normalize();
      const p=root.clone().addScaledVector(n,(1-.74*t)*(violet ? .11: .29));
      m.tube(root,lerp(root,p,.48),p,.012,.006,0x6f7e49,0x94a15b,3,4);
      if (violet || t>.77) {
        const r=violet ? .054: .097;
        m.bud(p,r,r,r*1.9,0x59548b,violet?0x8460af:0xbcb5ef,7,n);
        if(violet && t<.86) {
          m.local(p.clone().addScaledVector(n,r*1.37),n,.075,a,()=>{
            wheel(m,4,0,{width: .375,height: .724,bottom:0x634194,tint:0x8a65cb,rim:0xcab6fd,rows:4,cols:4});
          });
        }
      } else {
        m.local(p,n,.308-.12*t,a,()=>{
          const blue={width: .494,root: .012,height: .479,waves: .05,cols:7,rows:7,
            bottom:0x353578,tint:0x6f71ce,rim:0xbcc6ff,stroke:-.109,fold: .42};
          wheel(m,5,0,blue);
          wheel(m,4,.6,{...blue,width: .222,height: .467,len: .45,tint:0xb9a6ef,rim:0xfbf6ed});
          m.ball(v(0,0,.254),.132,.125,.213,0x332663,0xfff8e8,8);
        });
      }
    }
  }

  function daffodil(m) {
    const gold={bottom:0xd1770d,tint:0xffdd29,rim:0xffef89,power:.83,fold:.27,
      width:.32,taper:-.17,root:.04,len:1.035,curl:.025,stroke:.075,twist:.14,
      waves:.009,rows:14,cols:14,vein:.36,veinColor:0xffab1d};
    wheel(m,3,PI/2,{...gold,height:.14});
    wheel(m,3,-PI/2,{...gold,width:.298,height:.235,stroke:.09});
    // An open, ruffled trumpet, with the stamens recessed inside the cup.
    const base=color(0xc45a05),lip=color(0xffb316);
    m.grid(14,72,(t,u)=>{
      const a=TAU*u,frill=sin(12*a+.6*sin(5*a))+.54*cos(17*a);
      const r=.163+.137*t+.115*t**6+.021*frill*t**3+.013*sin(a*6);
      const z=-.082+.596*t+(.029*frill+.031*sin(6*a))*t**5;
      m.vertex(polar(a,r,z),lerp(base,lip,t),.91+.09*sin(12*a+2*t));
    },true,true);
    m.ball(v(),.19,.19,.093,0xd8730b,0xe89305,12);
    stamens(m,6,.146,.05,.28,0xffb422,0xfff4a0,.019);
  }

  function magnolia(m) {
    const twig=m.tube(v(0,-.87),v(-.32,-.51,-.08),v(-.16,-.07),.044,.032,0x503523,0x80603d);
    const bud=v(.52,.44,-.08);
    const spur=m.tube(twig.getPoint(.33),v(.38,-.35,-.23),bud,.031,.021,0x493026,0x93663e);
    const n=v(.12,.91,.38);
    m.ball(bud,.107,.105,.162,0x644227,0xa99c70,12,n);
    m.local(bud,n,1,.3,()=>{
      wheel(m,4,0,{bottom:0xad7b70,tint:0xffefdc,rim:0xfffbee,width:.116,
        len:.18,curl:.177,arch:.09,wrap:7.5,fold:.12,height:.536,base:.06,rows:12});
    });
    m.local(twig.getPoint(1),v(-.21,.84,.51),.81,.53,()=>{
      const ivory={bottom:0xb67d79,tint:0xfff5df,rim:0xfffdfb,width:.336,
        power:.74,taper:.16,waves:.016,fold:.19,arch:.127,twist:.17,wrap:1.63,rows:16,cols:12};
      wheel(m,3,0,{...ivory,height:.49,stroke:-.15});
      wheel(m,3,1.03,{...ivory,len:.834,height:.9,stroke:-.18});
      wheel(m,3,.38,{...ivory,len:.55,height:1.05,arch:.127,wrap:2.48,width:.235});
      m.ball(v(0,0,.178),.122,.122,.244,0x8b4429,0xadb14e,18);
      stamens(m,27,.179,0,.21,0xa1363b,0xffd381,.011);
    });
    leaves(m,spur.getPoint(.52),v(.88,.19,-.12),.108,.08,0x333d13,0x71943f,0xc4c383,{turn:.51});
  }

  function bougainvillea(m) {
    const branch=m.tube(v(0,-.87),v(-.23,-.16,-.17),v(.13,.82),.03,.009,0x58311b,0x7a7838);
    const pinks=[0xe9196b,0xcc0868,0xf23b86];
    for(let i=0;i<10;i++){
      const t=i/9,a=i*golden+.28,base=branch.getPoint(.19+.81*t);
      const radial=v(cos(a),.5,.72*sin(a)+.38);
      const tip=base.clone().addScaledVector(radial,.48*(1-t*t));
      if(t<1)m.tube(base,lerp(base,tip,.7).add(v(0,-.13,.02)),tip,.014,.008,0x664324,0x93a034);
      const n=radial.clone().add(v(0,.28*t,1.24)).normalize();
      // Three creased, papery bracts enclose the small white tubular flowers.
      m.local(tip,n,m.rand(.278,.371),a,()=>{
        wheel(m,3,0,{bottom:0x901052,tint:pinks[i%3],rim:0xff95c3,len:.95,width:.473,
          root:.012,height:.7,stroke:-.087,fold:.52,twist:.37,taper:-.47,power:.856,
          vein:.55,veinColor:0x8d113e,waves:.032,cols:8,rows:9},.09);
        for(let j=0;j<3;j++){
          const point=polar(TAU*j/3,.127,m.rand(.39,.57));
          m.tube(v(),point.clone().multiplyScalar(.44),point,.026,.037,0xb2176a,0xffe8aa,3,5);
          m.ball(point,.068,.068,.041,0xffe8a7,0xfffff6,7);
        }
      });
      if(t<.8){
        const leaf=base.clone().add(v(.66*cos(a+.62),.23,-.44+.26*sin(a)));
        leaves(m,base,leaf,.157,.074,0x314927,0x547031,0x9baf5c,
          {turn:m.rand(-.76,.76),taper:-.36,twist:.51});
      }
    }
  }

  function wisteria(m) {
    // The vine arches up behind the flowers. The raceme hangs from its tip.
    const hook=m.tube(v(0,-.87),v(-.97,.94,-.38),v(.21,.812),.035,.016,0x543729,0x816a3c,17);
    const axis=m.tube(hook.getPoint(1),v(.09,.21,.21),v(.226,-.977,.29),.018,.004,0x657836,0x907695,13);
    for(let i=0;i<37;i++){
      const t=i/36,a=i*golden,root=axis.getPoint(.045+.955*t);
      const n=v(cos(a),-.47-t,sin(a)+.19).normalize(),size=.251-.138*t;
      const p=root.clone().addScaledVector(n,(1-t)*.289);
      if(t>.81){
        m.bud(p,.072,.066,.123,0x695092,0xbba5ec,9,n);
        continue;
      }
      m.tube(root,lerp(root,p,.59),p,.012,.008,0x718045,0x9382b9,3,4);
      m.local(p,n,size,m.rand(-.43,.43),()=>{
        const purple={bottom:0x492071,tint:i%3?0x9270d9:0xab89e5,rim:0xe5d0ff,
          fold:.27,root:.022,power:.61,cols:7,rows:7,waves:.041};
        petal(m,PI/2,{...purple,height:.42,width:.81,notch:.129,fan:.21,stroke:.165,
          vein:.93,veinColor:0xfff4d9});
        for(const a of [-.72,.72-PI])petal(m,a,{...purple,width:.43,len:.688,height:.92,arch:.109,wrap:2.13});
        m.bud(v(0,-.24,.58),.268,.216,.44,0x482386,0xc199ed,8);
      });
    }
    for(let i=0;i<6;i++){
      const p=hook.getPoint(.51+i*.078),s=i%2?-1:1;
      leaves(m,p,p.clone().add(v(s*.39,.275,s*.16)),.112,.067,0x294224,0x698332,0xb0af62,
        {turn:m.rand(-.61,.68),taper:-.26});
    }
  }

  function citrus(m,lemon) {
    const twig=m.tube(v(0,-.87),v(-.12,.03,-.16),v(.15,.7),.035,.019,0x513520,0x728439);
    const fruits=lemon?[[-.4,-.03,.16],[.302,.394,.23]]:[[-.465,.05,.11],[.047,-.046,.31],[.45,.34,.17]];
    const low=color(lemon?0xc98005:0xb43e04),high=color(lemon?0xffe330:0xff9619);
    for(const [x,y,z] of fruits){
      const base=twig.getPoint(.56+y*.86),tip=v(x,y,z);
      const spur=m.tube(base,lerp(base,tip,.69).add(v(0,.21)),tip,.02,.013,0x654925,0x647222);
      const n=spur.getTangent(1);
      m.local(tip,n,m.rand(.92,1.053),0,()=>{
        m.ball(v(),.074,.071,.048,0x45491a,0x899530,9);
        m.grid(20,24,(t,u)=>{
          const a=TAU*u,k=-cos(PI*t);
          const radius=sin(PI*t)*(lemon?.249:.237)*(1+.008*cos(a*9));
          const h=lemon?.343*(1+k)+.067*t**24:.207*(1+k)-.017*k**13;
          m.vertex(polar(a,radius,h),lerp(low,high,ease(1-t)),m.rand(.95,1.05));
        },true,true);
      });
    }
    // Dye the fruit skins; keep the twig and foliage green.
    m.foliage=false;
    for(let i=0;i<11;i++){
      const p=twig.getPoint(.19+.081*i),a=i*golden;
      const end=p.clone().add(v(.68*cos(a),m.rand(-.08,.435),.49*sin(a)-.17));
      leaves(m,p,end,.144,m.rand(.05,.14),0x1e3c1c,0x517428,0xb5bc63,
        {turn:m.rand(-.91,.91),twist:.51,taper:-.17,serrated:lemon,rows:16});
    }
  }

  function sprig(m,id){
    const isFern=id==='fern', round=id==='eucalyptus';
    const branch=m.tube(v(0,-.87,0),v(-.119,.252,.11),v(.163,.95,0),isFern ? .022: .029,
      .006,round?0x65502d:0x6b723b,0x95a864,15,8);
    const count=isFern?36:round?12:17;
    for(let i=0;i<count;i++){
      const t=i/count, a=i%2 ? PI : 0;
      const p=branch.getPoint(.06+.89*t);
      const q=(.94-.49*t*t);
      const n=v(cos(a)*q,(.25+t*.62)*m.rand(.57,1.15),sin(i*golden)*.6).normalize();
      const len=(isFern ? .582:round ? .589: .639)*(1-.49*t*t)*m.rand(.83,1.11);
      const base=p.clone().addScaledVector(n,isFern ? .024: .092);
      m.tube(p,lerp(p,base,.6),base,.014,.009,0x747947,0x859355,2,5);
      const end=base.clone().addScaledVector(n,len);
      if (round){
        leaves(m,base,end,len*.411,len*.147,0x3e6049,0x769980,0xb8c6b4,{
          power: .47,taper: .25,turn:m.rand(-1.12,1.12),twist: .27,rows:14,cols:8
        });
      } else if (isFern){
        leaves(m,base,end,len*.092,len*.146,0x26482a,0x557d32,0x9aaf60,
          {turn:m.rand(-.55,.5),taper:-.28,rows:14,cols:4,serrated:true});
      } else {
        leaves(m,base,end,len*.163,len*.132,0x293a26,0x64784b,0xb6bf84,
          {turn:m.rand(-1.09,1.09),twist: .74,cols:6});
        if(i%5===1) {
          const berry=p.clone().add(v(cos(a)*.07,-.125,.064));
          m.tube(p,p,berry,.012,.006,0x695431,0x696642,3,5);
          m.ball(berry,.066,.11,.065,0x282034,0x676841,10);
        }
      }
    }
  }
  function plume(m) {
    const center=m.tube(v(0,-.94,0),v(-.086,.18,0),v(.141,.85,0),.015,.005,0x937435,0xe4bf87,9,6);
    for(let i=0;i<64;i++){
      const a=golden*i, t=i/64;
      const root=center.getPoint(.11+t*.84);
      const length=(1-t*.77)*m.rand(.4,.81);
      const B=v(cos(a)*length,.27+length*.38,sin(a)*length*.74);
      const end=root.clone().add(B);
      const ctrl=lerp(root,end,.62).add(v(-.011,.19*length,0));
      const twig=m.tube(root,ctrl,end,.006,.001,0xa37b49,0xe6c594,5,4);
      for(let j=0;j<10;j++) {
        const s=j/11, p=twig.getPoint(s);
        const q=twig.getPoint(Math.min(s+.46,1)).add(v(m.rand(-.052,.052),m.rand(.055,.23),m.rand(-.044,.044)));
        leaves(m,p,q,m.rand(.006,.014),.012,0xb28d62,0xdebc87,0xffedc8,
          {rows:4,cols:2,turn:m.rand(-1,1)});
      }
    }
  }

  function incurvedMum(m,pink) {
    const shadows=color(pink?0xba5b71:0x5b1857);
    const pigment=color(pink?0xf4aec0:0xb8499e);
    const edge=color(pink?0xffe5ed:0xf9a1d3);
    // Long channelled ray florets curl back on themselves near their tips.
    for(let j=0;j<148;j++) {
      const t=j/148, a=j*golden, piece=m.startPiece();
      const wave=m.rand(-.124,.124), width=m.rand(.064,.096)*(1-.39*t);
      const reach=m.rand(.91,1.069)*sqrt(1-t);
      const bend=m.rand(.88,1.04), pitch=m.rand(.88,1.051);
      m.grid(17,5,(u,w)=>{
        const s=2*w-1, k=abs(s), vtip=ease((u-.675)*3.07);
        const curl=vtip*PI*.866;
        const d=.039+reach*(1.11*u+.081*sin(PI*u))-.153*reach*bend*(1-cos(curl));
        const span=width*pow(sin(PI*u),.493);
        const side=span*sin(s*1.64)+wave*u+.028*sin(PI*u*2+j);
        const h=-.162+(.169+.69*t)*u*pitch+.166*sin(PI*u)+.182*sin(curl)
          +span*k*k*.88+.094*vtip;
        const p=polar(a,d,h).addScaledVector(polar(a+PI/2,1),side);
        const c=lerp(shadows,pigment,ease(u*1.48));
        m.vertex(p,c.lerp(edge,.31*k*k+.61*u*u),.79+.15*u+.066*k);
      });
      m.endPiece(piece,17,5);
    }
    pollen(m,.089,.539,24,0xb86d2e,0xffc347,.132,.65);
  }

  function goldFern(m) {
    const arch=m.tube(v(0,-.87,0),v(-.064,.157,.027),v(.231,.963,.058),
      .018,.004,0x996322,0xe9c782,16,6);
    for(let i=0;i<23;i++) {
      const t=i/23, sign=i%2 ? 1 : -1, base=arch.getPoint(.056+.914*t);
      const span=(.712-.58*t*t)*m.rand(.77,1.013);
      const tip=base.clone().add(v(sign*span,.38-.262*t,.33*sin(golden*i)));
      const twig=m.tube(base,lerp(base,tip,.6).add(v(.068*sign,-.038,.026)),tip,
        .008,.002,0xba853f,0xf4d48b,8,4);
      for(let j=0;j<17;j++){
        const u=j/17, p=twig.getPoint(u);
        const axis=twig.getTangent(u).add(v(0,j%2 ? 1.03 : -.64,.29*sin(j*golden))).normalize();
        const q=p.clone().addScaledVector(axis,.203*(1-.45*u-.27*t));
        leaves(m,p,q,.018*(1-.41*t),.022,0xa87938,0xe6b664,0xfde6b1,
          {rows:5,cols:2,taper:-.23,twist:.456});
      }
    }
  }

  function pine(m) {
    const trunk=m.tube(v(0,-.87,0),v(.021,.119,.063),v(.034,.758,.019),
      .031,.017,0x543326,0x825333,10,7);
    for(let j=0;j<7;j++){
      const a=golden*j+.64;
      const start=trunk.getPoint(.092+j*.105);
      const tip=j===6 ? trunk.getPoint(1) : start.clone().add(v(.493*cos(a),.487,.414*sin(a)));
      const twig=m.tube(start,lerp(start,tip,.647).add(v(.035,-.041,.041)),tip,
        .018,.008,0x684632,0x81723b,6,6);
      for(let i=0;i<38;i++) {
        const angle=i*golden, t=i/39;
        const p=twig.getPoint(.13+.87*t);
        const dir=twig.getTangent(t).add(v(cos(angle)*.92,.103,sin(angle)*.92)).normalize();
        const q=p.clone().addScaledVector(dir,m.rand(.183,.35));
        leaves(m,p,q,.012,.019,0x273924,0x405a33,0x839057,
          {turn:angle,power:.34,taper:-.63,cols:2,rows:4});
      }
    }
  }
  function spider(m) {
    // Slender involute rays of a spider chrysanthemum.
    for(let i=0;i<123;i++) {
      const t=i/123,k=1-t;
      const a=golden*i, drift=m.rand(-.176,.177), end=m.rand(.83,1.08);
      const piece=m.startPiece();
      const base=color(0x557320), mid=color(0xaac64b), rim=color(0xe0e985);
      m.grid(16,4,(u,w)=>{
        const s=2*w-1;
        const length=end*(.12+.88*sqrt(k))*(u+.087*sin(PI*u)-.109*u**9);
        const side=.034*sin(u*2*PI)+drift*u*u+.039*s*pow(sin(PI*u),.39);
        const h=-.146+u*(.258+.689*t)+.124*sin(PI*u)+.169*u**7+.028*s*s;
        const p=polar(a,length,h).addScaledVector(polar(a+PI/2,1),side);
        m.vertex(p,lerp(base,mid,ease(u*1.42)).lerp(rim,u**3),.78+.191*s*s);
      });
      m.endPiece(piece,16,4);
    }
    pollen(m,.116,.717,31,0x708122,0xc3c347,.11,.71);
  }
  function gladiolus(m) {
    const spike=m.tube(v(0,-.87,0),v(-.106,.373,.034),v(.074,.957,.018),
      .031,.012,0x56662d,0x90a652,14,8);
    for(let i=0;i<11;i++) {
      const t=i/11, a=i*golden+.38;
      const base=spike.getPoint(.126+.848*t);
      const n=v(sin(a),.39+.88*t,cos(a)*.75+.64).normalize();
      const p=base.clone().addScaledVector(n,.152-.083*t);
      m.tube(base,lerp(base,p,.53),p,.033,.027,0x658332,0xa5ac4f,4,5);
      const q=base.clone().add(v(.071*sin(a),.221,.057*cos(a)));
      leaves(m,base,q,.043,.039,0x4c742d,0x87a041,0xafbe83,{rows:7,cols:4});
      if(i>6) m.bud(p,.057,.056,.126,0x92a753,0xfffde8,7,n);
      else m.local(p,n,.346-.165*t,a,()=>{
        const fan={root:.012,base:-.13,height:.685,stroke:-.095,width:.436,
          tint:0xfff6e6,rim:0xfffffd,bottom:0xc2a641,vein:.31,veinColor:0xf4e39e,
          waves:.044,fold:.34,edge:.21,power:.55,cols:9,rows:9};
        wheel(m,3,PI/2,fan);
        wheel(m,3,PI/6,{...fan,len:.827,height:.81,width:.354});
        stamens(m,4,.164,.125,.695,0xe6bb64,0xffedbe,.014);
      });
    }
  }
  function lisianthus(m,id) {
    const tones={bottom:0x97395a,tint:0xf3acc5,rim:0xffedf0,fold:.212,edge:.251,
      waves:.043,power:.465,fan:.417,twist:.22,round:.263,cols:16,rows:13};
    if(id==='white-lisianthus')Object.assign(tones,{bottom:0xbc9d47,tint:0xfff5da,rim:0xfffefa});
    wheel(m,5,.343,{...tones,len:1.216,curl:.267,width:.517,height:.548,stroke:-.074});
    wheel(m,5,1.017,{...tones,len:1.062,curl:.32,width:.378,height:.739});
    wheel(m,5,.382,{...tones,len:.746,curl:.249,width:.277,height:.76});
    stamens(m,13,.237,.036,.326,0x8a8c32,0xfce141,.017);
    m.ball(v(0,0,.201),.077,.077,.288,0x90a23e,0xe6e773,9);
  }

  // One large, ruffled standard, two lateral wings and a folded keel.
  function sweetPea(m,id){
    const [bottom,tint,rim]={
      'sweet-pea':[0x7e103b,0xd50551,0xf34d91],
      'lilac-pea':[0x83549c,0xc590de,0xf2bfe5],
      'blush-pea':[0xc13e66,0xff90ad,0xffdfda]
    }[id];
    const cloth={bottom,tint,rim,root:.028,base:-.081,height:.26,width:.78,notch:.117,
      fan:.68,power:.46,twist:.071,grooves:8,round:.29,fold:.28,waves:.071,
      teeth:.036,edge:.244,vein:.11,veinColor:0xffebb9,rows:16,cols:22};
    petal(m,PI/2,{...cloth,len:1.023,stroke:-.134,width:1.01,twist:.19});
    for(const sign of [-1,1]){
      petal(m,PI/2+sign*1.96,{...cloth,len:.92,width:.664,twist:sign*.276,height:.49,stroke:-.117});
      petal(m,-PI/2+sign*.49,{...cloth,len:.618,fan:.42,width:.364,height:.67,fold:.56,twist:sign*.32});
    }
    stamens(m,7,.104,.015,.359,0xe7cc6f,0xffefbc,.014);
  }
  function scabiosa(m,id){
    const [bottom,tint,rim]={
      scabiosa:[0x613775,0xa275c3,0xe2bcf7],
      'pink-scabiosa':[0x6c133c,0xbf1756,0xf96e9e],
      'scabiosa-black':[0x1b0b1a,0x440829,0xaa153e],
      'white-scabiosa':[0xa68137,0xffedd3,0xfffdfa]
    }[id];
    const floret={bottom,tint,rim,root:.176,base:-.147,width:.219,height:.39,fan:.72,
      stroke:-.03,fold:.26,curl:.053,waves:.033,teeth:.052,edge:.187,cols:11,rows:9};
    if(id==='scabiosa-black')Object.assign(floret,{fan:.52,round:.3,teeth:.027,fold:.39,
      waves:.071,width:.251,twist:.17,taper:.12,stroke:-.084,edge:.32,power:.45});
    wheel(m,16,.21,floret);
    wheel(m,15,.392,{...floret,len:.771,height:.48,width:.182});
    wheel(m,14,.51,{...floret,len:.534,height:.541,width:.15});
    if(id==='scabiosa-black'){
      // A high velvet cushion with pinpoints of pale pollen.
      m.bud(v(0,0,.327),.52,.52,.41,bottom,tint,16);
      for(let i=0;i<135;i++){
        const k=sqrt((i+.5)/135), a=i*golden, z=.316+.406*sqrt(1-k*k);
        const p=polar(a,.514*k,z), n=polar(a,k,sqrt(1-k*k));
        m.bud(p,.052,.052,.093,bottom,m.rand()>.3? tint:rim,6,n);
        if(i%3===0){
          const end=p.clone().addScaledVector(n,m.rand(.167,.263));
          m.tube(p,p,end,.008,.005,0xc67763,0xefba90,2,4);
          m.ball(end,.023,.023,.027,0xe8c799,0xfff4d9,5,n);
        }
      }
    }else{
      pollen(m,.452,.349,117,bottom,rim,.145,.68);
      stamens(m,49,.48,.288,.255,0xd3966b,0xffeaac,.009);
    }
  }
  function jasmine(m){
    wheel(m,5,PI/2,{bottom:0xc4a748,tint:0xfff8ec,rim:0xfffef8,root:.024,height:.17,
      width:.264,len:1.03,curl:.012,fold:.25,twist:.066,waves:.012,cols:9,rows:11});
    pollen(m,.15,.073,16,0xc99127,0xffdf6d,.17,.59);
  }
  function craspedia(m){
    m.bud(v(),.943,.943,.943,0xae6501,0xf3b311,16);
    for(let i=0;i<222;i++){
      const z=1-2*(i+.5)/222, a=i*golden;
      const n=polar(a,sqrt(1-z*z),z);
      const p=n.clone().multiplyScalar(.932);
      m.bud(p,.099,.099,.113,0xaf6908,i%5?0xffc00e:0xffda44,5,n);
      if(i<6)m.local(p,n,.106,a,()=>{
        wheel(m,4,a,{width:.412,root:.07,len:.924,height:.853,base:.318,fold:.42,
          bottom:0xbd7806,tint:0xffc018,rim:0xffdf4c,rows:5,cols:4});
      });
    }
  }

  function whiteStock(m) {
    const spike=m.tube(v(0,-.87),v(-.08,.27,.04),v(.07,.94,.03),.026,.009,0x668051,0x91a167,14,8);
    for(let i=0;i<21;i++) {
      const a=i*golden+.96, t=i/20, origin=spike.getPoint(.1+.9*t);
      const n=v(cos(a),.28+.84*t,sin(a)).normalize();
      const p=origin.clone().addScaledVector(n,.165-.103*t);
      m.tube(origin,lerp(origin,p,.5).addScaledVector(up,-.018),p,.013,.008,0x85915c,0xbed098,3,4);
      if(i>=17) {
        m.bud(p,.062,.056,.102,0xa8b276,0xfffdea,8,n);
        continue;
      }
      m.local(p,n,.263-.138*t,a,()=>{
        const ruffle={root:.02,width:.59,base:-.07,height:.33,fan:.42,fold:.18,stroke:-.024,twist:.22,
          waves:.052,bottom:0xb9ab59,tint:0xfff5e3,rim:0xfffefb,rows:8,cols:8};
        wheel(m,4,.26,ruffle);
        wheel(m,4,1.018,{...ruffle,len:.73,height:.55});
        m.ball(v(0,0,.172),.14,.14,.22,0xb4994e,0xf8db84,6);
      });
    }
  }

  function whiteFeather(m) {
    // The whole feather stays together as it falls during a transition.
    const piece=m.startPiece();
    const axis=t=>v(.19*t*t-.04*t,-.77+1.78*t,.12*sin(PI*t));
    const ash=color(0xc6c6bc), ivory=color(0xfffefa);
    function vane(t,u) {
      const w=pow(Math.max(0,sin(PI*t)),.68)*(1.18-.44*t);
      const p=axis(t);
      p.x+=u*w*.292;
      p.y+=abs(u)*w*.285;
      p.z+=w*(.067*u*u+.006*sin(t*PI*69));
      return p;
    }
    m.grid(72,6,(t,u)=>{
      const k=u*2-1;
      m.vertex(vane(t,k),lerp(ash,ivory,.24+.76*abs(k)),.97+.03*cos(t*72*PI));
    });
    m.record=false;
    m.tube(v(0,-.87),v(-.02,.1,.24),axis(1),.02,.003,0xbbaf95,0xfffffb,24,6);
    for(const sign of [-1,1]) for(let i=0;i<52;i++) {
      const t=(i+.5)/54;
      const end=vane(t,sign*m.rand(1.02,1.24));
      end.y+=m.rand(.005,.036);
      leaves(m,axis(t),end,.013,.021,0xe2dcd0,0xfdfcf7,0xffffff,{rows:4,cols:2,turn:m.rand(-.35,.4)});
    }
    m.record=true;
    m.endPiece(piece,72,6);
  }

  function whiteMist(m) {
    for(let i=0;i<13;i++) {
      const a=i*golden, d=.69*sqrt((i+.5)/13);
      const tip=v(d*cos(a),.88-1.22*d*d+m.rand(-.11,.08),d*sin(a));
      const stalk=m.tube(v(0,-.87),v(.13*cos(a),-.06,.13*sin(a)),tip,.012,.005,0xaba18e,0xf6eee1,7,4);
      for(let k=0;k<5;k++) {
        const start=stalk.getPoint(.46+.13*k), b=a+k*golden;
        const p=start.clone().add(v(.14*cos(b),.12,.14*sin(b)));
        m.tube(start,lerp(start,p,.45).addScaledVector(up,-.025),p,.005,.003,0xd6cfbf,0xfffffa,3,4);
        const piece=m.startPiece();
        m.record=false;
        for(let j=0;j<10;j++) {
          const r=m.rand(.035,.117), dir=j*golden;
          const end=p.clone().add(v(r*cos(dir),m.rand(.046,.155),r*sin(dir)));
          leaves(m,p,end,.017,.018,0xe7decc,0xfffbf2,0xffffff,{rows:4,cols:2,turn:dir});
          if(j%2===0) m.bud(end,.022,.024,.021,0xf9eedd,0xfffffb,4);
        }
        m.record=true;
        m.endPiece(piece,4,2);
      }
    }
  }

  function openTulip(m) {
    const pet={root:.07,base:-.495,len:1.09,width:.54,fold:.32,height:.47,stroke:.52,twist:.1,
      power:.48,round:.14,rows:16,cols:14,bottom:0xada838,tint:0xfff5d4,rim:0xfffefa};
    wheel(m,3,.34,pet);
    wheel(m,3,.34+PI/3,{...pet,len:.962,height:.85,stroke:.332,tint:0xfffce9});
    stamens(m,6,.176,-.396,.71,0xf6df8e,0x62441f,.018);
    m.ball(v(0,0,-.101),.084,.084,.387,0x809339,0xe0cd66,10);
  }

  // Custom surfaces keep the same cut, jewel placement and dye mask as the
  // radial petal builder, including when only a single falling petal is needed.
  function sheet(m,rows,cols,sample,blade=true){
    const piece=m.startPiece();
    m.grid(rows,cols,sample,false,true,blade);
    m.endPiece(piece,rows,cols);
  }

  // A ranunculus closes in a shallow spiral. Each whorl cradles the next,
  // exposing a narrow wavy lip, progressively steeper towards the centre.
  function ranunculus(m,loops,bottom,tint,rim){
    const shadow=color(bottom),body=color(tint),edge=color(rim);
    const phase=m.rand(0,TAU);
    m.bud(v(0,0,.27),.114,.114,.31,bottom,tint,12);
    loops.forEach((n,i)=>{
      const h=i/loops.length, reach=1-.94*h;
      for(let j=0;j<n;j++){
        const a=phase+i*golden+TAU*(j+m.rand(-.04,.04))/n;
        const r=reach*m.rand(.978,1.029), half=PI/n*m.rand(1.22,1.65);
        const level=.161+.536*(1-(1-h)**3.6)-.09*h**3+m.rand(-.03,.03);
        const tinting=m.rand(.81,1.07), crease=m.rand(0,TAU);
        sheet(m,i<5?14:11,i<5?18:14,(row,s)=>{
          const t=(1-cos(PI*row))*.5, u=s*2-1;
          const w=.012+.988*sin(t*PI*.66)**.72;
          const theta=a+u*half*w+.17*t;
          const cap=t**4, rib=sin(u*10+crease+t*.88);
          const scallop=sin(u*17+crease)*.004+rib*.008;
          const radius=.072*(1-t)+r*(sin(t*(1.585+.91*h))+
            (scallop*1.6+u*.074-.057*u*u)*cap+.015*rib*t);
          const z=mix(-.214+.19*h,level,t)-.044*reach*sin(t*PI)
            +(.049+.109*reach)*(-u*u+.29*u)*t+scallop*cap;
          const c=lerp(shadow,body,.12+.86*ease(t));
          c.lerp(edge,.05*t**3+.155*t**17+.047*u*u);
          m.vertex(polar(theta,radius,z),c,tinting*(.48+.54*t+.053*rib));
        });
      }
    });
    for(let i=0;i<17;i++){
      const d=.124-.0054*i;
      petal(m,phase+i*golden,{width:d*.56,len:d,root:.013,base:.504,
        height:m.rand(.115,.173),bottom,tint,rim,twist:.44,arch:.034,
        fold:-.29,waves:.008,cols:7,rows:6});
    }
  }

  function kingProtea(m){
    // Broad overlapping bracts curve up from the base of the flower head.
    // The inner rings fold inward and show a narrow, pale margin.
    const scales={bottom:0x743344,tint:0xd53d65,rim:0xffc7ae,base:-.456,root:.113,
      power:.72,taper:-.206,curl:.071,arch:.112,stroke:-.148,vein:.28,veinColor:0xfba380,
      edge:.39,fold:.43,waves:.012,rows:14,cols:12,twist:.132,lip:.024};
    wheel(m,13,.45,{...scales,len:1.044,width:.293,height:.464,tint:0xc73b59});
    wheel(m,15,.18,{...scales,len:.925,width:.259,height:.753});
    wheel(m,16,.38,{...scales,len:.804,width:.222,height:.951,tint:0xf86f89});
    wheel(m,18,.23,{...scales,len:.678,width:.163,height:1.02,tint:0xff929c});
    // Tapered, silky florets lean towards the centre of the brush. Shape
    // each one with three rings and a narrow tip.
    m.bud(v(0,0,.05),.509,.509,.431,0x9e4b55,0xf2c8a8,18);
    const count=491;
    for(let i=0;i<count;i++){
      const k=sqrt((i+.5)/count), a=i*golden, z=.393*sqrt(1-k*k);
      const length=m.rand(.233,.32), base=polar(a,.53*k,z-.043);
      const axis=polar(a+.28,-.071*k,length);
      const root=color(k>.82?0xb96246:0x672634);
      const mid=color(k>.61?0xf4cca1:0xd6788a), tip=color(0xfff5e0);
      m.grid(3,4,(t,u)=>{
        const theta=TAU*u+a, width=t===0?.021:t<.6?.028:t<1?.011:.002;
        const p=polar(theta,width).add(base).addScaledVector(axis,t).add(polar(a-.4,.028*sin(t*PI)));
        const c=t<.5?lerp(root,mid,t*2):lerp(mid,tip,(t-.5)*1.65);
        m.vertex(p,c);
      },true,true);
    }
  }

  function anthurium(m){
    // Each fan of veins sweeps out from the spadix. A continuous sheet
    // runs from its base to a pair of offset, waxy lobes.
    const red=color(0xac041b), coral=color(0xe95a6e), wine=color(0x390111);
    const curve=new T.CubicBezierCurve3(v(0,-.975),v(.22,-.59),v(.99,-.32),v(.9,.42));
    const lobe=new T.CubicBezierCurve3(v(.9,.42),v(.8,1.138),v(.124,1.178),v(0,.248));
    sheet(m,26,112,(t,s)=>{
      t=.002+.998*t;
      const u=s*2-1,k=abs(u),sign=u<0?-1:1;
      const j=k+.22*sin(PI*k)*(1-t**1.7);
      const edge=j<.55?curve.getPoint(j/.55):lobe.getPoint((j-.55)/.45);
      const x=sign*t*edge.x*(1+.077*u)+.141*t**5*(1-k)**5;
      const y=mix(.068,edge.y,t)+.062*u*t;
      const rib=(.5+.5*cos(14*PI*k))**3;
      const z=-.106+.164*sin(PI*t)+.133*k*t-.104*t**5+
        (.066-.061*rib)*sin(t*PI*.96)+.126*u*t+.042*sin(17*k)*t**4
        +.008*sin(t*62+sin(k*39)*1.4)*t+.008*t*sin(k*91+9*t);
      const c=lerp(wine,red,.1+.9*ease(t*1.6));
      c.lerp(coral,.18*t**9+.153*rib);
      m.vertex(v(x,y,z),c,.89+.09*sin(k*47+t*6));
    });
    const axis=v(.298,.61,.53), base=v(0,.068,-.117);
    m.local(base,axis,1,0,()=>{
      m.ball(v(0,0,.439),.079,.079,.481,0xb38127,0xffedbd,15);
      for(let i=0;i<216;i++){
        const t=(i+.5)/216, z=.092+.821*t;
        const p=polar(i*golden,.078*sqrt(1-((z-.439)/.481)**2),z);
        m.ball(p,.015,.015,.024,t<.3?0xcf8933:0xf4ce79,t<.3?0xf9dc92:0xfff6ce,4);
      }
    });
  }

  function fritillaria(m){
    const stalk=m.tube(v(0,-.87),v(-.781,-.133,-.33),v(-.467,.69,-.257),.03,.017,0x33482c,0x72944a,11);
    const base=v(.071,.734,-.124);
    m.tube(stalk.getPoint(1),v(-.01,1.222,-.172),base,.017,.018,0x72944a,0xa7b762,10);
    m.local(base,v(.056,-.927,.39),1.183,m.rand(-.3,.3),()=>{
      const plum=color(0x54204f), mauve=color(0xe0abcb), pale=color(0xffd5dd);
      for(let i=0;i<6;i++){
        const angle=i*PI/3, scale=m.rand(.95,1.04);
        sheet(m,36,18,(t,s)=>{
          const u=s*2-1, k=abs(u);
          const a=angle+.657*u*(1-.93*t**10);
          const r=.049+.455*(1-(1-t)**4)+.074*sin(TAU*t)+.107*t**5
            +.044*(i%2)-.034*k*k+.012*cos(3*PI*u)*t;
          // Follow each tepal's curvature so the checks narrow near the tip.
          const check=sin(PI*(t*12+.41*k))*sin(PI*(s*5+.36*t));
          const c=lerp(plum,mauve,ease(.51+check));
          c.lerp(pale,.08+.53*t**8+.17*k**5+.13*(1-k)**10);
          m.vertex(polar(a,r,1.327*t*scale-.17*k*k*t**5),c,.75+.26*t);
        });
      }
      stamens(m,7,.18,.29,.78,0xe7c9a8,0xffd354,.021);
    });
    leaves(m,stalk.getPoint(.27),v(-.76,.125,-.43),.047,.16,0x32422c,0x526a3d,0xa2b872,{turn:-.45});
  }

  function cornflower(m){
    // Each ray flares into a separate five-pointed trumpet.
    for(let i=0;i<16;i++){
      const a=i*TAU/16, end=polar(a,.461,m.rand(-.066,.125)), base=polar(a,.109,-.109);
      m.bud(lerp(base,end,.5),.06,.06,base.distanceTo(end)*.63,0x46308e,0x2f47d8,7,end.clone().sub(base));
      m.local(end,polar(a,1,m.rand(.075,.58)),1,m.rand(0,PI),()=>{
        wheel(m,5,0,{bottom:0x392fa7,tint:0x4863f6,rim:0x97baff,root:.036,base:0,len:.211,
          height:.53,width:.116,power:.81,curl:0,taper:.02,fold:.41,stroke:.034,rows:7,cols:6});
      });
    }
    wheel(m,18,.12,{bottom:0x381974,tint:0x536dfa,rim:0xa4bcff,len:.837,root:.13,width:.119,
      height:.416,base:-.021,power:.85,taper:.07,curl:.031,fold:.49,rows:7,cols:6});
    m.bud(v(),.352,.352,.21,0x352655,0x41377d,13);
    for(let i=0;i<61;i++){
      const k=sqrt((i+.5)/61), a=i*golden;
      m.bud(polar(a,.31*k,.197-.076*k),.039,.039,.193,0x4335ab,0x130b38,6,polar(a,.51*k,1));
    }
    stamens(m,38,.311,.19,.236,0x5944a9,0xbfc1ff,.009);
  }

  function eryngium(m){
    // A pleated collar with paired marginal spines around the blue cone.
    const navy=color(0x214166), blue=color(0x7695bf), frost=color(0xc9dbea);
    for(let i=0;i<17;i++){
      const a=i*golden, len=m.rand(.924,1.074)*(i<10?1:.754);
      const height=i<10?.281:.401;
      sheet(m,20,8,(t,s)=>{
        const u=s*2-1, k=abs(u), spike=(.5+.5*cos(t*8*PI))**3;
        const width=.189*sin(PI*t)**1.07*(1-.23*t);
        const p=polar(a,.084+len*t+spike*k**3*width,-.387+height*t+width*(.49*k*k+.41));
        p.add(polar(a+PI/2,u*width*(1+.46*spike)));
        const c=lerp(navy,blue,ease(t*1.8));
        c.lerp(frost,.58*(1-k)**5+.32*k**4+.45*t**4);
        m.vertex(p,c);
      });
    }
    m.bud(v(0,0,.105),.398,.398,.53,0x264277,0x5878ae,16);
    for(let i=0;i<195;i++){
      const h=1-1.91*(i+.5)/195, a=i*golden, k=sqrt(1-h*h);
      const point=polar(a,.389*k,.105+.522*h), axis=polar(a,k,h);
      m.local(point,axis,1,a,()=>{
        m.bud(v(0,0,.036),.056,.056,.075,0x173560,0x718cce,5);
        petal(m,0,{bottom:0x23386f,tint:0x4774af,rim:0xbcd7f0,len:.087,root:.027,
          width:.038,base:0,height:m.rand(.125,.205),taper:-.36,curl:0,rows:4,cols:3});
      });
    }
  }

  // Short sprays have their own branches above the cut stem. Keep the
  // junction at the designated socket even when a tassel hangs below it.
  function chamomile(m){
    const heads=[v(.087,.781,-.083),v(-.496,.556,.11),v(.59,.392,.236),v(-.69,-.077,-.12),v(.279,-.244,.26)];
    const stalk=m.tube(v(0,-.87),v(-.12,.009),heads[0],.021,.012,0x47521b,0x93a52e,9);
    heads.forEach((point,i)=>{
      const root=stalk.getPoint(.637-.14*i);
      if(i) m.tube(root,lerp(root,point,.61).add(v(.031,-.237)),point,.013,.008,0x526920,0x9eac39);
      const n=v(point.x*.761,m.rand(.12,.94),.84);
      m.local(point,n,m.rand(.258,.321),i*golden,()=>{
        wheel(m,13,.26,{bottom:0xffe698,tint:0xfffff8,rim:0xfcfaef,len:1.04,root:.207,
          base:.013,stroke:.12,height:m.rand(-.37,.026),width:.162,taper:.24,
          notch:.043,fan:.21,fold:.31,waves:.021,teeth:.017,rows:6,cols:5});
        pollen(m,.361,.063,24,0xb75d03,0xffcd23,.191,.77);
      });
    });
    for(let i=0;i<3;i++){
      const root=stalk.getPoint(.156+.19*i);
      dividedLeaf(m,root,root.clone().add(v(i%2?.39:-.451,.32,-.063)),.119,5);
    }
  }

  function dividedLeaf(m,root,end,width,count){
    const stem=m.tube(root,lerp(root,end,.5).add(v(0,.092)),end,.011,.002,0x31492c,0x7f984c);
    const side=v().crossVectors(front,stem.getTangent(.5)).normalize();
    for(let i=0;i<count;i++){
      const t=(i+.73)/count, p=stem.getPoint(t);
      for(const sign of [-1,1]){
        const tip=p.clone().addScaledVector(side,sign*width*(1-.58*t*t))
          .addScaledVector(stem.getTangent(t),.083);
        leaves(m,p,tip,.018,.028,0x254025,0x426342,0x8aa453,{rows:5,cols:4,turn:sign*.37});
      }
    }
  }

  function mimosa(m){
    const stalk=m.tube(v(0,-.87),v(-.186,.001),v(-.235,.84,-.14),.028,.011,0x634725,0x7f912e,10);
    const amber=color(0xd57c02), yellow=color(0xffda2a), cream=color(0xffef8d);
    for(let i=0;i<7;i++){
      const sign=i%2?1:-1, root=stalk.getPoint(.127+.121*i);
      const tip=root.clone().add(v(sign*(.59-.077*i),.492+.062*sin(i*4),.23*cos(i*2)));
      const branch=m.tube(root,lerp(root,tip,.63).add(v(sign*.109,-.15)),tip,.013,.006,0x687239,0xa29c31);
      for(let j=0;j<8;j++){
        const p=branch.getPoint(.23+j*.11), angle=j*golden;
        const center=p.clone().add(v(.096*cos(angle),.037,.121*sin(angle)));
        m.tube(p,p,center,.007,.003,0x808f38,0xefbe23,3,4);
        const radius=m.rand(.059,.099), phase=m.rand(0,TAU);
        // A ruffled surface gives each pompom a fuzzy outline with no
        // extra draw calls for hundreds of individual golden filaments.
        sheet(m,10,14,(t,s)=>{
          const a=TAU*s, ripple=.159*cos(t*PI*10+a*7)+.148*sin(6*a+phase+t*23+sin(9*a+phase)*3);
          const r=radius*(1+ripple*sin(PI*t)**.41);
          const q=polar(a,r*sin(PI*t),-r*cos(PI*t));
          const c=lerp(amber,yellow,.59+.48*q.y/r);
          c.lerp(cream,.45*ease((r/radius-.94)*4));
          m.vertex(q.add(center),c);
        },false);
      }
    }
    for(let i=0;i<5;i++){
      const p=stalk.getPoint(.078+.098*i);
      dividedLeaf(m,p,p.clone().add(v(i===2?-.658:.681+.063*i,.206+.12*i,-.242)),m.rand(.126,.169),12);
    }
  }

  function lilyValley(m){
    const stalk=m.tube(v(0,-.87),v(-.317,1.163,-.19),v(.679,.866,.046),.023,.011,0x3d6229,0x91b04f,18);
    const ivory=color(0xfffef8), green=color(0xb8c48a);
    for(let i=0;i<9;i++){
      const t=i/8, p=stalk.getPoint(.193+.807*t);
      const top=p.clone().add(v(.329-.173*t,-.086,.117*cos(i*2.3)));
      m.tube(p,lerp(p,top,.66).add(v(.044,.147*(1-.53*t))),top,.011,.008,0x6f8b3d,0x9ba752,6);
      m.local(top,v(.174+.319*t,-1,.366+.22*sin(i)),.16*(1-.55*t*t),i,()=>{
        sheet(m,12,24,(t,s)=>{
          const a=s*TAU, wave=cos(6*a), rim=t**6;
          const r=.12+.78*sin(PI*.888*t)**.61+.46*rim+.092*wave*rim;
          const z=1.59*t+.183*wave*rim;
          m.vertex(polar(a,r,z),lerp(green,ivory,ease(t*2.76)),.94+.05*wave);
        },false);
        stamens(m,6,.33,.56,.82,0xf7e1a0,0xf7bd45,.048);
      });
    }
    const leaf={turn:.3,fold:.27,twist:.34,rows:18,cols:10};
    leaves(m,v(0,-.87),v(-.553,.389,-.37),.144,.14,0x264324,0x4c7b35,0x9ab751,leaf);
    leaves(m,v(0,-.87),v(.592,.082,-.361),.125,.137,0x264324,0x5a8a34,0x97bf53,{...leaf,turn:-.21});
  }

  function astilbe(m){
    const stalk=m.tube(v(0,-.87),v(-.106,.197,.032),v(.135,.971,-.047),.024,.006,0x574224,0xcb697b,12);
    for(let i=0;i<21;i++){
      const t=i/21, a=golden*i, root=stalk.getPoint(.183+.803*t);
      const reach=.57*(1-.921*t), size=.072*(1-.51*t);
      const tip=root.clone().add(v(cos(a)*reach,.07+.506*(1-t),sin(a)*reach*.744));
      const branch=m.tube(root,lerp(root,tip,.5).add(v(.034,-.128*(1-t))),tip,
        .012,.003,0x984655,0xf094b1,6,4);
      for(let j=0;j<8;j++){
        const p=branch.getPoint(.123+j*.121), angle=golden*j+a;
        const end=p.clone().add(polar(angle,size*1.39,size*.83)).addScaledVector(up,size*1.26);
        m.tube(p,p,end,.006,.003,0xc86375,0xf293ab,2,3);
        for(let k=0;k<4;k++){
          const q=lerp(p,end,k/3), n=polar(angle+k*golden,1,.25).addScaledVector(up,.58);
          m.bud(q,size*.463,size*.463,size*m.rand(.74,1.31),0xd84e70,
            m.rand()>.54?0xffb0c7:0xffdce0,4,n);
        }
      }
      m.local(tip,v(.39*cos(a),.79,1),size,a,()=>{
        wheel(m,5,.74,{bottom:0xbc3558,tint:0xf883a4,rim:0xffdfed,width:.38,
          height:.718,rows:5,cols:4,fold:.39});
      });
    }
    for(const sign of [-1,1]){
      const p=stalk.getPoint(.102+sign*.043);
      leaves(m,p,p.clone().add(v(sign*.483,.262,-.172)),.102,.15,0x3c421c,0x50712d,0x8c8c3d,
        {serrated:true,lobes:4,rows:25,turn:sign*.34});
    }
  }

  function lunaria(m){
    const stalk=m.tube(v(0,-.87),v(-.18,-.08,-.06),v(.076,.541),.019,.009,0x765639,0xbd9160);
    const gold=color(0xb5986c), pearl=color(0xfffffe), silver=color(0xb6b6cf);
    for(let i=0;i<10;i++){
      const sign=i%2?1:-1, root=stalk.getPoint(.137+.094*i);
      const axis=v(sign*(.713-.076*i),.393+.049*i,.263*sin(i*1.96)).normalize();
      const base=root.clone().addScaledVector(axis,m.rand(.21,.396));
      m.tube(root,lerp(root,base,.5).add(v(.028,-.07)),base,.009,.005,0x8c6a44,0xdcc499,5);
      m.local(base,v(m.rand(-.74,.74),-.33,.96),m.rand(.175,.258),-Math.atan2(axis.x,axis.y),()=>{
        sheet(m,16,14,(t,s)=>{
          const u=s*2-1, d=sin(PI*t), w=d**.547*(1+.044*sin(13*t+u));
          const p=v(u*w,1.99*t,.106*d-.119*u*u*d+.041*sin(t*7+u*3)*w);
          const c=lerp(silver,pearl,.754+.207*cos(t*4+u*3));
          c.lerp(gold,.94*abs(u)**10+.46*(1-abs(u))**8+.64*(1-d)**9);
          const vein=cos(t*39+8*abs(u)+4*sin(t*4));
          m.vertex(p,c,1.167+.069*vein+.179*cos(14*t+3*u)**6);
        });
        m.tube(v(0,1.954),v(0,2.063),v(.019,2.155),.032,.002,0xcfb591,0xa99268,3,4);
      });
    }
  }

  function amaranth(m){
    const arch=m.tube(v(0,-.51),v(.49,1.479,-.24),v(-.565,.528,.056),.032,.015,0x634324,0x9f233e,13);
    for(let i=0;i<5;i++){
      const root=arch.getPoint(.378+.154*i), sign=i%2?1:-1;
      const top=root.clone().add(v((1.6-i)*.104,-.101,.176*sign));
      const end=top.clone().add(v(.079*sign,-.807-.08*i+.156*sin(i*3.9),.149));
      m.tube(root,lerp(root,top,.65).add(v(0,.173)),top,.018,.012,0x802439,0xad173c);
      const rope=m.tube(top,lerp(top,end,.5).add(v(.196*sign,-.067,-.061)),end,.019,.007,0x991436,0x861235,13,5);
      // Each tassel has a sinuous continuous core under tiny tapered bracts.
      // The bracts overlap down the length of the spike like soft nap. Use
      // two triangles each, so the dense fringe stays in the same mesh.
      const shade=color(0x650c28), wine=color(0xa71a40), blush=color(0xd34c69);
      const ring=t=>{
        const p=rope.getPoint(t);
        p.x+=sin(t*13+i*9)*.022;
        const axis=rope.getTangent(t);
        const east=v().crossVectors(front,axis).normalize();
        const north=v().crossVectors(axis,east);
        const w=.101*(1-.56*t**3)*(.54+.46*ease(t*14))*(1-.57*ease(12*t-11))
          *(1+.128*sin(t*26+i)+.086*cos(t*57+i*3.7));
        return {p,axis,east,north,w};
      };
      const direction=({east,north},a)=>east.clone().multiplyScalar(cos(a)).addScaledVector(north,sin(a));
      let section;
      m.grid(41,11,(t,u)=>{
        if(!u)section=ring(t);
        const {p,w}=section;
        const radius=w*(.95+.08*sin(u*TAU*5+23*t)+.073*cos(61*t+21*u));
        m.vertex(p.clone().addScaledVector(direction(section,u*TAU),radius),lerp(shade,wine,.55+.34*cos(31*t+TAU*u)));
      },true,true);
      for(let j=0;j<80;j++){
        const t=j/79, frame=ring(t), {p,axis,w}=frame;
        for(let k=0;k<26;k++){
          const a=j*golden+TAU*(k+m.rand(-.4,.4))/26;
          const radial=direction(frame,a), across=direction(frame,a+PI/2);
          const base=p.clone().addScaledVector(radial,.794*w).addScaledVector(axis,m.rand(-.014,.014));
          const length=w*m.rand(.21,.466), spread=w*m.rand(.048,.105);
          const lean=w*m.rand(.106,.482), curl=w*m.rand(-.14,.14);
          const tip=lerp(wine,blush,m.rand(.07,.89));
          m.grid(1,1,(row,u)=>{
            const s=(u*2-1)*(1-.61*row);
            const pos=base.clone().addScaledVector(axis,lean*row)
              .addScaledVector(radial,length*row)
              .addScaledVector(across,curl*row+s*spread);
            m.vertex(pos,lerp(shade,tip,.31+.69*row));
          },false,true,false);
        }
      }
      m.local(end,v(0,-.79,.58),.037,i,()=>{
        wheel(m,5,.41,{bottom:0x6d0a27,tint:0xab1539,rim:0xe75b64,width:.41,
          height:.839,rows:5,cols:4,fold:.18});
      });
    }
    for(let j=0;j<3;j++){
      const root=arch.getPoint(.25+j*.169);
      leaves(m,root,root.clone().add(v(.586+.051*j,-.217+.213*j,-.11)),.147,.163,
        0x4c1924,0x77172b,0xd15464,{taper:-.133,twist:.47,turn:j*.25});
    }
  }

  const poses={
    poppy:[.48,-.126], peony:[.53,-.227], cosmos:[.41,-.11], calla:[1.06,-.932],
    tulip:[1.19,-.876], ranunculus:[.47,-.235], rose:[.45,-.226],
    'white-rose':[.47,-.226], 'mint-rose':[.41,-.226], 'mauve-rose':[.405,-.226],
    sunflower:[.32,-.172], daisy:[.47,-.11], hydrangea:[.53,-.39],
    lily:[.25,-.123], 'tiger-lily':[-.17,-.112], 'red-lily':[.36,-.112], anemone:[.48,-.126], carnation:[.414,-.236],
    dahlia:[.31,-.24], orchid:[.21,-.105], iris:[1.03,-.42], chrysanthemum:[.27,-.244],
    'white-gerbera':[.384,-.148], 'white-tulip':[1.136,-.876],
    'double-lily':[.367,-.123], 'cream-lily':[.296,-.123], 'purple-lily':[.397,-.123],
    'white-orchid':[.232,-.105], 'white-hydrangea':[.522,-.39], 'blue-rose':[.425,-.226],
    'purple-calla':[1.073,-.932], 'purple-tulip':[1.163,-.876], 'purple-carnation':[.421,-.236],
    'white-ranunculus':[.436,-.235], 'green-spider':[.332,-.179], lisianthus:[.432,-.139],
    'orange-cosmos':[.355,-.116], 'pink-mum':[.414,-.183], 'purple-mum':[.387,-.183],
    'red-ranunculus':[.46,-.235], 'red-anemone':[.48,-.126],
    'blush-dahlia':[.31,-.24], 'pink-rose':[.45,-.226],
    'orange-poppy':[.48,-.126], 'yellow-poppy':[.48,-.126], craspedia:[.79,-.884],
    'indigo-hydrangea':[.53,-.39], 'lilac-hydrangea':[.53,-.39],
    'white-lisianthus':[.432,-.139], 'sweet-pea':[.43,-.094], 'lilac-pea':[.43,-.094],
    'blush-pea':[.43,-.094], scabiosa:[.387,-.183], 'white-scabiosa':[.387,-.183],
    'pink-scabiosa':[.387,-.183], jasmine:[.406,-.116], 'open-tulip':[.72,-.516],
    daffodil:[.285,-.101], 'garden-rose':[.45,-.226], 'pink-hydrangea':[.53,-.39],
    'red-peony':[.53,-.227], 'king-protea':[.75,-.456], anthurium:[.07,-.211],
    'scabiosa-black':[.445,-.183], cornflower:[.421,-.135], eryngium:[.731,-.387]
  };
  function socket(id) {
    const r=catalog.get(id).r;
    if (poses[id]){
      const [tilt,z]=poses[id];
      return v(0,sin(tilt),cos(tilt)).multiplyScalar((z-.043)*r);
    }
    const y={'pink-nerine':-.649,'white-nerine':-.649,gypsophila:-.69,grass:-.94,lavender:-.92,delphinium:-.92,amaranth:-.51};
    return v(0,(y[id]??-.87)*r,0);
  }
  function buildHead(id,seed,opening=0,pieceLimit=Infinity,crystals=0) {
    const m=new Plant(id+':'+seed);
    m.pieceLimit=pieceLimit;
    m.crystals=crystals;
    m.record=true;
    // Mark all petal sheets, including the inner whorls beyond the handful
    // of detachable petals. Keep stalks, anthers, gems and the calyx intact.
    m.foliage=catalog.get(id).kind==='枝叶';
    m.petals=!poses[id];
    if (poses[id]){
      const [tilt,z]=poses[id];
      const n=v(0,sin(tilt),cos(tilt));
      m.local(v(),n,1,m.rand(-.14,.14),()=>{
        m.record=false;
        if(!id.endsWith('calla') && !id.endsWith('tulip')) {
          m.ball(v(0,0,z),.169,.169,.115,0x284628,0x829646,10);
          wheel(m,6,0,{bottom:0x3c592c,tint:0x5c7a36,rim:0x798c48,len:id.endsWith('lily')||id.endsWith('cosmos') ? .169: .327,
            width: .067,root: .024,base:z-.066,height: .062,power: .97,taper:-.29,cols:5,rows:6});
        } else m.ball(v(0,0,z-.012),.101,.098,.091,0x647335,0x94983d,10);
        m.record=m.petals=true;
        switch(id){
          case 'poppy': case 'orange-poppy': case 'yellow-poppy': poppy(m,id); break;
          case 'cosmos': case 'orange-cosmos': case 'daisy': case 'sunflower': case 'anemone': case 'red-anemone': meadow(m,id); break;
          case 'sweet-pea': case 'lilac-pea': case 'blush-pea': sweetPea(m,id); break;
          case 'scabiosa': case 'pink-scabiosa': case 'white-scabiosa': case 'scabiosa-black': scabiosa(m,id); break;
          case 'king-protea': kingProtea(m); break;
          case 'anthurium': anthurium(m); break;
          case 'cornflower': cornflower(m); break;
          case 'eryngium': eryngium(m); break;
          case 'jasmine': jasmine(m); break;
          case 'craspedia': craspedia(m); break;
          case 'calla': case 'purple-calla': calla(m,id==='purple-calla'); break;
          case 'tulip': case 'white-tulip': case 'purple-tulip': tulip(m,id); break;
          case 'open-tulip': openTulip(m); break;
          case 'white-gerbera': gerbera(m); break;
          case 'double-lily': doubleLily(m); break;
          case 'lily': case 'cream-lily': case 'purple-lily': lily(m,id); break;
          case 'tiger-lily': case 'red-lily': recurvedLily(m,id==='tiger-lily'); break;
          case 'orchid': case 'white-orchid': orchid(m,id==='white-orchid'); break;
          case 'green-spider': spider(m); break;
          case 'pink-mum': case 'purple-mum': incurvedMum(m,id==='pink-mum'); break;
          case 'lisianthus': case 'white-lisianthus': lisianthus(m,id); break;
          case 'iris': iris(m); break;
          case 'daffodil': daffodil(m); break;
          case 'hydrangea': case 'white-hydrangea': case 'lilac-hydrangea': case 'indigo-hydrangea': case 'pink-hydrangea': spray(m,id); break;
          default:
            if (roseTones[id]) gardenRose(m,id,opening);
            else doubleFlower(m,id);
        }
      });
    } else if(id==='gypsophila') spray(m,id);
    else if(id==='fritillaria') fritillaria(m);
    else if(id==='chamomile') chamomile(m);
    else if(id==='mimosa') mimosa(m);
    else if(id==='lily-valley') lilyValley(m);
    else if(id==='astilbe') astilbe(m);
    else if(id==='lunaria') lunaria(m);
    else if(id==='amaranth') amaranth(m);
    else if(id==='magnolia') magnolia(m);
    else if(id==='bougainvillea') bougainvillea(m);
    else if(id==='wisteria') wisteria(m);
    else if(id==='lemon'||id==='orange') citrus(m,id==='lemon');
    else if(id==='lavender'||id==='delphinium') raceme(m,id);
    else if(id==='grass') plume(m);
    else if(id==='berries') berries(m);
    else if(id.endsWith('nerine')) nerine(m,id==='white-nerine');
    else if(id==='silver-leaf') dustyMiller(m);
    else if(id==='pine') pine(m);
    else if(id==='gold-fern') goldFern(m);
    else if(id==='gladiolus') gladiolus(m);
    else if(id==='white-stock') whiteStock(m);
    else if(id==='white-feather') whiteFeather(m);
    else if(id==='white-mist') whiteMist(m);
    else sprig(m,id);
    return m.geometry(catalog.get(id).r);
  }

  const material = new T.MeshStandardMaterial({
    vertexColors:true, side:T.DoubleSide, roughness: .81, metalness:0
  });
  // Pigment is darker near the throat and transmits light at the thin margin.
  // Work in blade space so the grain follows the fold and stays on the petal
  // as it turns. Suppress detail smaller than a pixel on distant flowers.
  const silk=material.clone();
  silk.roughness=.66;
  silk.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 bloomUV;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bloomUV=uv;');
    shader.fragmentShader='varying vec2 bloomUV;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        float u=bloomUV.x-.5, t=bloomUV.y;
        float emergence=smoothstep(.01,.22,t);
        float margin=min(.5-abs(u),1.-t);
        float lip=exp2(-max(0.,margin)*31.)*emergence;
        float vein=u*253.+4.*sin(14.*u+t*4.)+2.6*sin(25.*u+3.*t)+2.8*sin(73.*u-5.*t);
        float fiber=(sin(vein)+.55*sin(vein*1.84))*(1.-smoothstep(.55,3.1,fwidth(vein)));
        float facing=abs(normal.z);
        float velvet=(.5+.5*sin(5.*vein+3.*sin(31.*t)))*(1.-smoothstep(.2,.8,fwidth(vein)));
        float rimLight=.28+.72*max(0.,dot(normal.xy,vec2(-.58,.815)));
        vec3 petal=sqrt(max(diffuseColor.rgb,vec3(0.)));
        outgoingLight*=1.+emergence*(-.502+.382*t+.043*fiber+.052*velvet);
        outgoingLight+=petal*vec3(1.,.83,.78)*rimLight*(.23*lip+.096*(1.-facing)*t);
        vec3 hot=max(outgoingLight-.74,vec3(0.));
        outgoingLight-=emergence*hot*hot/(hot+.26);
        #include <opaque_fragment>`);
  };
  const gloss=silk.clone();
  gloss.roughness=.282;
  gloss.onBeforeCompile=silk.onBeforeCompile;
  const cache=new Map();
  const stemRows=14, stemSides=8;
  function present(id,g,shared) {
    const surface=shared&&g.attributes.petalUV?(id==='anthurium'?gloss:silk):material;
    const group=new T.Group(), mesh=new T.Mesh(g,surface);
    mesh.name=group.name=id+(shared?'-bloom':'-stem');
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData.floraStem=!shared;
    if(!shared) {
      mesh.userData.tubeRows=stemRows;
      mesh.userData.tubeSides=stemSides;
    }
    group.add(mesh);
    return group;
  }
  function headGeometry(id,variant,opening=0,crystals=0) {
    const key=id+':'+variant+':'+opening+':'+crystals;
    if(!cache.has(key)) cache.set(key,buildHead(id,variant,opening,Infinity,crystals));
    return cache.get(key);
  }
  function bloom(id,seed=0,opening=0,crystals=0) {
    const stage=id.endsWith('rose') ? Math.min(3,Math.max(0,Math.round(opening)||0)) : 0;
    return present(id,headGeometry(id,hash(seed)%3,stage,crystalLevel(id,crystals)),true);
  }

  // All instances of one cultivar share the same mesh data. Only a dyed
  // instance gets a private material, with a uniform the picker can update.
  const dyed=new WeakMap(),midtones=new WeakMap();
  function petalMidtone(geo){
    if(midtones.has(geo))return midtones.get(geo);
    const mask=geo.attributes.dyeMask.array,colors=geo.attributes.color.array;
    const bins=new Uint32Array(256);
    let count=0;
    for(let i=0,j=0;i<mask.length;i++,j+=3){
      if(!mask[i])continue;
      const r=colors[j],g=colors[j+1],b=colors[j+2];
      const value=.55*Math.max(r,g,b)+.15*(r+g+b);
      bins[Math.min(255,Math.round(value*255))]++;
      count++;
    }
    let k=0,remaining=count*.57;
    while(k<255&&(remaining-=bins[k])>0)k++;
    const middle=Math.max(.025,k/255);
    midtones.set(geo,middle);
    return middle;
  }
  function dye(head,hex,reference){
    const mesh=head?.children[0];
    if(!mesh?.geometry?.attributes.dyeMask)return;
    let paint=dyed.get(mesh);
    if(!/^#[\da-f]{6}$/i.test(hex)){
      if(paint){
        mesh.material=paint.original;
        paint.material.dispose();
        dyed.delete(mesh);
      }
      return;
    }
    if(!paint){
      const original=mesh.material,material=original.clone(),pigment=new T.Color();
      const midtone=reference??petalMidtone(mesh.geometry);
      material.customProgramCacheKey=()=>original.customProgramCacheKey()+'-fleura-dye';
      material.onBeforeCompile=(shader,renderer)=>{
        // Retain the glTF flower's atlas, warm edge lighting and shape key.
        original.onBeforeCompile(shader,renderer);
        shader.uniforms.petalTint={value:pigment};
        shader.uniforms.petalBase={value:midtone};
        shader.vertexShader='attribute float dyeMask; varying float dyeAmount;\n'+
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n dyeAmount=dyeMask;');
        shader.fragmentShader='varying float dyeAmount; uniform vec3 petalTint; uniform float petalBase;\n'+
          shader.fragmentShader.replace('#include <color_fragment>',`
            #include <color_fragment>
            vec3 petalRGB=diffuseColor.rgb;
            float peak=max(petalRGB.r,max(petalRGB.g,petalRGB.b));
            float shade=(.55*peak+.15*(petalRGB.r+petalRGB.g+petalRGB.b))/petalBase;
            vec3 dyedRGB=max(petalTint,vec3(.002))*pow(clamp(shade,0.,1.),.82);
            float light=clamp((sqrt(max(0.,shade))-1.)*.4,0.,.48);
            dyedRGB=mix(dyedRGB,vec3(1.),light);
            diffuseColor.rgb=mix(petalRGB,dyedRGB,dyeAmount);
          `);
      };
      mesh.material=material;
      paint={original,material,pigment};
      dyed.set(mesh,paint);
    }
    paint.pigment.set(hex);
  }

  // Extract, rotate and uniformly scale the actual surface from the flower.
  // The base is below the tip in local +Y, with the broad face towards +Z.
  function bladeGeometry(source,part) {
    const g=new T.BufferGeometry();
    const {vertex,vertexEnd,index,indexEnd,rows,cols,stride}=part;
    for (const name of ['position','normal','color']) {
      const data=source.attributes[name].array.slice(3*vertex,3*vertexEnd);
      g.setAttribute(name,new T.BufferAttribute(data,3));
    }
    const indices=source.index.array.slice(index,indexEnd);
    for(let i=0;i<indices.length;i++) indices[i]-=vertex;
    g.setIndex(new T.BufferAttribute(indices,1));
    const sample=(t,u)=>v().fromBufferAttribute(g.attributes.position,
      Math.round(t*rows)*stride+Math.round(u*cols));
    const y=sample(1,.5).sub(sample(0,.5)).normalize();
    const width=sample(.5,.75).sub(sample(.5,.25));
    const z=width.cross(y).normalize(), x=y.clone().cross(z);
    g.applyMatrix4(new T.Matrix4().makeBasis(x,y,z).transpose());
    g.center();
    const size=g.boundingBox.getSize(v());
    const scale=2/Math.max(size.x,size.y,size.z);
    g.scale(scale,scale,scale);
    g.computeBoundingSphere();
    return g;
  }
  function detachedPetal(id,seed=0,crystals=0) {
    const level=crystalLevel(id,crystals), variant=hash(seed)%3;
    const request=level===1 ? (hash(seed)%2)*4 : hash(seed)%6;
    const key='petal:'+id+':'+variant+':'+request+':'+level;
    if(!cache.has(key)) {
      const resident=cache.get(id+':'+variant+':0:'+level);
      const source=resident || buildHead(id,variant,0,request+1,level);
      const parts=source.userData.pieces;
      cache.set(key,bladeGeometry(source,parts[request%parts.length]));
      if(!resident) source.dispose();
    }
    const mesh=new T.Mesh(cache.get(key),material);
    mesh.name=id+'-petal';
    return mesh;
  }
  function stem(id,from,to,seed=0) {
    const m=new Plant(id+':'+seed);
    const len=from.distanceTo(to);
    if(len<.01) return new T.Group();
    const pale=id==='white-feather'||id==='white-mist';
    const woody=['magnolia','lemon','orange','wisteria','bougainvillea','berries','pine','lunaria','mimosa'].includes(id);
    const plain=woody||pale||id.endsWith('nerine')||id.endsWith('calla')||id.endsWith('poppy')||['gold-fern','white-gerbera','silver-leaf','craspedia','grass','gypsophila','eucalyptus','olive','fern',
      'anthurium','chamomile','fritillaria','lily-valley','astilbe','amaranth'].includes(id);
    const thin=pale||id.endsWith('cosmos')||['gold-fern','grass','gypsophila','lavender','daisy','delphinium','fern',
      'chamomile','lily-valley','cornflower','lunaria'].includes(id);
    const lilyFamily=id.endsWith('lily');
    const heavy=lilyFamily||id.endsWith('tulip')||id.endsWith('calla')||id.endsWith('hydrangea')||id==='sunflower'||id==='king-protea';
    const radius=heavy?4.7:thin?1.84:id==='poppy'?2.84:3.36;
    const bow=Math.min(len*.146,39);
    const bend=v(m.rand(-bow,bow),m.rand(-.14,.42)*bow,m.rand(-bow,bow));
    const stem=m.tube(from,lerp(from,to,m.rand(.43,.63)).add(bend),to,radius,radius*.76,
      pale?0xbfb7a6:id==='olive'||woody?0x543621:0x405528,
      pale?0xe6dfd0:woody?0x604122:heavy?0x91a042:0x738736,stemRows-1,stemSides);
    if(!plain && len>44) {
      const axis=to.clone().sub(from).normalize();
      const side=v().crossVectors(axis,front);
      if (side.lengthSq()<.01)side.crossVectors(axis,right);
      side.normalize();
      const blade=lilyFamily||id.endsWith('tulip')||id.endsWith('carnation')||['iris','lavender','gladiolus','daffodil'].includes(id);
      const lobed=id.endsWith('mum')||id.endsWith('rose')||id.endsWith('ranunculus')||id.endsWith('cosmos')||id.endsWith('dahlia')||['peony','red-peony','chrysanthemum','green-spider'].includes(id);
      const broad=id.endsWith('hydrangea')||id.endsWith('anemone')||id==='sunflower';
      const count=lilyFamily?4:id.endsWith('orchid')?1:2;
      const sign=m.rand()<.5?-1:1;
      for(let i=0;i<count;i++) {
        const p=stem.getPoint((blade ? .16: .29)+i*.44/count+m.rand(-.04,.04));
        const direction=side.clone().multiplyScalar((i%2?-1:1)*sign).applyAxisAngle(axis,m.rand(-1.02,1.02));
        direction.addScaledVector(axis,blade?m.rand(.91,2.1):m.rand(.23,.93)).normalize();
        const size=Math.min(len*(blade ? .48: .32),blade?157:broad?104:78)*m.rand(.74,1.11);
        const base=p.clone().addScaledVector(direction,size*(blade ? .02: .12));
        const tip=base.clone().addScaledVector(direction,size);
        m.tube(p,p,base,radius*.58,radius*.35,0x4d612a,0x6d7c30,3,5);
        const width=size*(blade ? .123:broad ? .419:id.endsWith('cosmos') ? .067:lobed ? .25: .19);
        const greens=id.endsWith('tulip')?[0x304722,0x5b8038,0x92aa57]:[0x213e20,0x446723,0x8d994c];
        leaves(m,base,tip,width,size*.163,...greens,{turn:m.rand(-.57,.58),twist: .6,
          taper:blade?-.31: .04,serrated:lobed||broad,rows:16,cols:8,fold: .38});
        if(lobed) {
          for(const j of [-1,1]){
            const flank=v().crossVectors(direction,front).normalize();
            const out=base.clone().addScaledVector(direction,size*.53).addScaledVector(flank,j*size*.43);
            leaves(m,base,out,width*.72,size*.124,...greens,{turn:j*.45,serrated:true,rows:12});
          }
        }
      }
    }
    return present(id,m.geometry(1),false);
  }
  function release(group) {
    dye(group,null);
    group?.traverse(obj=>{
      if(obj.userData.floraStem && obj.geometry) obj.geometry.dispose();
    });
  }
  // release() detaches no scene nodes. Remove the group in the caller.
  // Use dispose() only when tearing down every scene using this library.
  function dispose() {
    cache.forEach(g=>g.dispose());
    cache.clear();
    material.dispose();silk.dispose();gloss.dispose();
  }
  window.flora3D={items,bloom,petal:detachedPetal,stem,socket,dye,release,dispose};
})();
