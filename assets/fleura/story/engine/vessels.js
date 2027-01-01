// All units match the flower rig. +Y is up, +Z faces the viewer.
(() => {
  'use strict';

  const T = window.THREE;
  const { PI, cos, sin, abs, pow } = Math;
  const TAU = 2 * PI, tie = 185;
  // photo is the frontal cutout width in world units and the rim height from its top as a fraction.
  const items = [
    { id: 'moon', name: '白瓷', color: '#f4eee4', kind: '花器', mouthY: 230, rx: 42, photo: [222, .029] },
    { id: 'celadon', name: '青釉', color: '#afc4b3', kind: '花器', mouthY: 272, rx: 25, photo: [111, .023] },
    { id: 'bowl', name: '玄钵', color: '#453f3a', kind: '花器', mouthY: 145, rx: 145, photo: [323, .135] },
    { id: 'goblet', name: '黑釉高足', color: '#343335', kind: '花器', mouthY: 216, rx: 103, photo: [231, .075] },
    { id: 'jade', name: '青莲瓷', color: '#c4e3d8', kind: '花器', mouthY: 246, rx: 37, photo: [187, .028] },
    { id: 'plum', name: '烟紫梅瓶', color: '#68546d', kind: '花器', mouthY: 300, rx: 25, photo: [206, .023] },
    { id: 'cobalt', name: '青花圆罐', color: '#f9f8f3', kind: '花器', mouthY: 182, rx: 62, photo: [227, .045] },
    { id: 'amphora', name: '象牙双耳瓶', color: '#f7e0c2', kind: '花器', mouthY: 264, rx: 59, photo: [219, .032] },
    { id: 'ginger', name: '青花观音瓶', color: '#f2f3fa', kind: '花器', mouthY: 250, rx: 43, photo: [200, .027] },
    { id: 'rose-urn', name: '蔷薇双耳壶', color: '#ffefe0', kind: '花器', mouthY: 212, rx: 55, photo: [252, .036] },
    { id: 'herbarium', name: '花枝落地瓶', color: '#fae5cd', kind: '花器', mouthY: 338, rx: 32, photo: [138, .015] },
    { id: 'pearl', name: '珍珠圆瓶', color: '#e8e9eb', kind: '花器', mouthY: 204, rx: 43, photo: [206, .028] },
    { id: 'brocade', name: '金锦流苏瓶', color: '#ffe4c9', kind: '花器', mouthY: 270, rx: 81, photo: [177, .038] },
    { id: 'brass', name: '黄铜花钵', color: '#e9be80', kind: '花器', mouthY: 142, rx: 112, photo: [242, .087] },
    ...[
      ['ivory', '象牙纸', '#f5e4cc'], ['blush', '雾粉纱', '#f7c9cc'],
      ['kraft', '牛皮纸', '#c99561'], ['journal', '花房报', '#faf2dc'],
      ['sage', '青折扇', '#aac1ac'], ['noir', '墨金纸', '#39363a'],
      ['lilac', '丁香格', '#d5c3e3'], ['polka', '黑白波点', '#fffdf7'],
      ['periwinkle', '雾蓝纸', '#b9cefa'], ['snow-lace', '雪纹纸', '#fffdfa'],
      ['plisse', '酒红折扇', '#731c36'], ['mist', '珍珠雾纱', '#a6cbe7'],
      ['picnic', '鼠尾草格纹', '#739472'], ['ballet', '芭蕾纱', '#f6bcca'],
      ['denim', '靛蓝花布', '#233c70'], ['celestial', '星夜烫金', '#152046'],
      ['lace', '象牙蕾丝', '#fff5e7'], ['sunset', '杏橘绢纸', '#d66b36'],
    ].map(([id, name, color]) => ({ id, name, color, kind: '包装', mouthY: tie, rx: 15 })),
  ];

  // Keep the folds, strips, and cut stems in one indexed mesh per material.
  function batch(group, name, material = {}, sheet = false) {
    const xyz = [], uv = [], rgb = [], indices = [];
    const margins = sheet ? [] : null;
    function patch(n, m, point, color = '#ffffff') {
      const tint = new T.Color(color);
      const start = xyz.length / 3;
      for (let j = 0; j <= m; j++) {
        for (let i = 0; i <= n; i++) {
          const [x, y, z, light = 1, u = i / n, v = j / m] = point(i / n, j / m, i, j);
          xyz.push(x, y, z);
          uv.push(u, v);
          // Independent of the UV scale used for printed motifs.
          if (margins) margins.push(i / n, j / m);
          rgb.push(tint.r * light, tint.g * light, tint.b * light);
          if (i && j) {
            const k = start + j * (n + 1) + i;
            indices.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2);
          }
        }
      }
    }
    function finish() {
      if (!indices.length) return;
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
      if (margins) geometry.setAttribute('sheetUV', new T.Float32BufferAttribute(margins, 2));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mat = new T.MeshStandardMaterial({
        side: T.DoubleSide, vertexColors: true, roughness: .85, ...material,
      });
      const mesh = new T.Mesh(geometry, mat);
      mesh.name = name;
      if (group.userData.partId) {
        mesh.userData.partId = group.userData.partId;
        mesh.position.y = -tie;
      }
      group.add(mesh);
      return mesh;
    }
    return { patch, finish };
  }

  // A monochrome tile stores the amount of printed ink. The paper underneath
  // stays independently dyeable, including the dark ground of the calico.
  const inks = { picnic: '#fff9de', denim: '#fff4db', celestial: '#ffcf72' };
  function printFabric(ctx, type, size) {
    ctx.save();
    ctx.scale(size / 384, size / 384);
    if (inks[type]) {
      ctx.fillStyle = '#101010';
      ctx.fillRect(0, 0, 384, 384);
      ctx.fillStyle = ctx.strokeStyle = '#fff';
    }
    if (type === 'picnic') {
      ctx.globalAlpha = .68;
      for (let i = 0; i < 384; i += 48) {
        ctx.fillRect(i, 0, 24, 384);
        ctx.fillRect(0, i, 384, 24);
      }
    }
    if (type === 'denim' || type === 'lace') {
      const lace = type === 'lace';
      // Stagger flower stamps by half a repeat, crossing both tile seams.
      for (let row = 0; row <= 4; row++) for (let col = 0; col <= 4; col++) {
        ctx.save();
        ctx.translate(col * 96 + (row % 2) * 48, row * 96);
        ctx.rotate(row % 2 ? .2 : -.2);
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#d8cbc0';
        if (lace) ctx.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < 6; i++) {
          ctx.rotate(PI / 3);
          ctx.beginPath();
          ctx.ellipse(0, 17, 5.8, 9.8, 0, 0, TAU);
          if (lace) {
            ctx.globalCompositeOperation = 'source-over';
            ctx.stroke();
            ctx.globalCompositeOperation = 'destination-out';
          }
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(0, 36, 2.6, 4.2, .5, 0, TAU);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 4.4, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
    if (type === 'celestial') {
      const star = (x, y, r) => {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const d = i % 2 ? r * .26 : r;
          ctx.lineTo(x + d * cos(i * PI / 4), y + d * sin(i * PI / 4));
        }
        ctx.fill();
      };
      for (const chain of [[[22, 98], [77, 121], [108, 52], [162, 64], [202, 18]],
        [[159, 251], [229, 310], [288, 234], [343, 267], [357, 189]]]) {
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (const [x,y] of chain) ctx.lineTo(x,y);
        ctx.stroke();
        for (const [x,y] of chain) star(x,y,15);
      }
      for (let i = 0; i < 83; i++) {
        const x = (i * 97 + 39) % 384, y = (i * i * 27 + 13 * i + 11) % 384;
        if (i % 9 === 0) star(x, y, 11);
        else {
          ctx.beginPath();
          ctx.arc(x, y, 1 + i % 3, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function grain(type) {
    const canvas = document.createElement('canvas');
    const painted = type === 'jade' || type === 'plum' || !!glazes[type];
    const size = canvas.width = canvas.height = type === 'journal' || painted ? 1024 : 384;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, size, size);
    if (type === 'journal') printJournal(ctx);
    if (type === 'jade') lotusGlaze(ctx, size);
    if (type === 'plum') plumGlaze(ctx, size);
    if (glazes[type]) paintSprigs(ctx, size, type);
    if (inks[type] || type === 'lace') printFabric(ctx, type, size);
    if (type === 'brass') {
      const glow = ctx.createLinearGradient(0, 0, size, 0);
      ['#928875','#feead1','#a4977d','#c4a07c','#fff5dc','#998774','#ffeed2','#928875']
        .forEach((tone,i) => glow.addColorStop(i / 7, tone));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);
    }
    if (type === 'snow-lace') {
      // Offset highlights and shadows around the same pressed floral motif.
      ctx.fillStyle = '#f7f6f3';
      ctx.fillRect(0, 0, size, size);
      for (let row = 0; row <= 6; row++) for (let col = 0; col <= 6; col++) {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(64 * col + 32 * (row % 2) + side, 64 * row + side);
          ctx.lineWidth = 2;
          ctx.strokeStyle = side < 0 ? '#d8d6d2' : '#ffffff';
          for (let j = 0; j < 8; j++) {
            ctx.rotate(PI / 4);
            ctx.beginPath();
            ctx.ellipse(0, 15, 4, 11, 0, 0, TAU);
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
    if (type === 'lilac') {
      ctx.fillStyle = 'rgba(121,85,147,.18)';
      for (let i = 0; i < size; i += 48) {
        ctx.fillRect(i, 0, 22, size);
        ctx.fillRect(0, i, size, 22);
      }
    }
    if (type === 'blush' || type === 'polka') {
      const polka = type === 'polka', pitch = polka ? 48 : 32;
      ctx.fillStyle = polka ? '#19181a' : '#dbabb2';
      for (let i = 0; i < size / pitch; i++) {
        for (let j = 0; j < size / pitch; j++) {
          ctx.beginPath();
          ctx.arc((i + .25 + .5 * (j % 2)) * pitch, (j + .5) * pitch, polka ? 9.8 : 2.3, 0, TAU);
          ctx.fill();
        }
      }
    }
    // Fixed seed keeps the same surface when the user changes ribbon or exports.
    let seed = 1705;
    function noise() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const pixels = ctx.getImageData(0, 0, size, size);
    const strength = { brass: 33, bowl: 52, kraft: 31, celadon: 15, moon: 9 }[type] || 10;
    for (let i = 0; i < pixels.data.length; i += 4) {
      const n = strength * (.18 - noise());
      for (let k = 0; k < 3; k++) pixels.data[i + k] += n;
    }
    ctx.putImageData(pixels, 0, 0);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    map.wrapT = painted ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    map.anisotropy = 4;
    return map;
  }

  // Flower shop china. Position the borders against the foot and shoulder
  // of each profile, then ink the sprigs around its widest section.
  const glazes = {
    cobalt:    [5, 1, .12, .89, '#1d4382', '#345ea3', '#4873ae'],
    ginger:    [4, 1, .11, .74, '#142e73', '#22468b', '#4975bd'],
    amphora:   [4, 1, .33, .79, '#ae8354', '#dfc3a4', '#fff5dd'],
    'rose-urn':[4, 1, .20, .72, '#ae7a41', '#8c8963', '#ce5a58'],
    herbarium: [3, 2, .06, .83, '#a98351', '#698264', '#b46d52'],
    brocade:   [8, 4, .03, .96, '#ba8647', '#ce9956', '#fff7d9'],
  };
  function paintSprigs(ctx, size, id) {
    const [repeat, rows, low, high, ink, leaf, flower] = glazes[id];
    const blue = id === 'cobalt' || id === 'ginger';
    ctx.fillStyle = ink;
    for (const y of [.026, low, high, .984]) {
      ctx.fillRect(0, size * (1-y), size, 4);
      ctx.fillRect(0, size * (1-y) + (y < .5 ? 9 : -7), size, 2);
    }
    ctx.save();
    if (blue) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      const edge = size * (1-high);
      for (let x=0; x<size; x+=32) {
        ctx.stroke(new Path2D('M'+x+' '+(edge+7)+'q16 58 32 0q-16 25 -32 0 m16 10v10'));
        ctx.fillRect(x+14,edge+44,4,5);
      }
      if (id === 'ginger') {
        ctx.fillRect(0, edge-18, size, 12);
        ctx.fillRect(0, 35, size, 9);
        for (let i=0; i<16; i++) {
          ctx.save();
          ctx.translate(i*64, edge-58);
          ctx.rotate(.16*sin(i*PI/2));
          ctx.fill(new Path2D('M0 0Q-6 -27 -23 -44Q-23 -8 0 0M0 0Q25 -13 24 -74Q-2 -43 0 0'));
          ctx.restore();
        }
      }
    }
    const width = size / repeat;
    const petal = new Path2D('M0 0Q-14 10 -5 18Q0 21 3 18Q15 13 0 0Z');
    const blade = new Path2D('M0 0Q-11 9 -6 11Q-9 14 -5 19Q-7 24 -2 30Q5 24 4 18Q11 8 0 0');
    const vein = new Path2D('M0 2Q-3 10 -2 28Q-7 12 0 2');
    ctx.translate(size / 2, size * (1-low));
    ctx.scale(width/150, (low-high) * size / 150);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    function branch(x, y) {
      ctx.save();
      ctx.translate(x, y);
      if (id === 'brocade') {
        ctx.lineWidth = 2;
        ctx.strokeStyle = leaf;
        ctx.stroke(new Path2D('M-75 75L0 0L75 75L0 150Z M-67 75L0 8L67 75L0 142Z'));
        ctx.translate(0, 15);
        ctx.scale(.72,.8);
      } else if (id === 'amphora') {
        // Paired acanthus relief with a raised ivory edge.
        for (const side of [1,-1]) {
          ctx.save();ctx.scale(side,1);
          for (const offset of [-2,0]) {
            ctx.strokeStyle = offset ? '#fffcec' : '#b7825077';
            ctx.lineWidth = 3;
            ctx.stroke(new Path2D('M0 9C4 41 57 59 48 91C45 109 22 99 26 88Q28 82 35 91M11 33Q16 86 0 131M33 49Q66 66 57 101Q46 119 23 107Q12 116 0 140'));
            ctx.translate(0,offset);
          }
          ctx.restore();
        }
        ctx.translate(0,25);
        ctx.scale(.45,.7);
      } else if (id === 'herbarium' && y === 0) {
        ctx.scale(-1,1);
      } else if (id === 'rose-urn') {
        ctx.translate(0,8);
        ctx.scale(.81,.91);
      } else if (blue) {
        ctx.scale(.96,.91);
        ctx.rotate(.07*sin(TAU*x/(150*repeat)));
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.1;
        ctx.stroke(new Path2D('M-41 12Q-77 18 -55 50Q-30 69 -40 39Q-47 29 -51 41M18 123Q43 142 58 117T83 84M43 79Q78 69 69 43Q62 32 59 42'));
      }
      ctx.strokeStyle = leaf;
      ctx.lineWidth = 1.5;
      ctx.stroke(new Path2D('M-42 12C20 32 -35 89 18 123M-14 50Q10 47 45 78M-15 70Q-46 76 -47 103M-10 37Q19 22 48 33'));
      for (const [cx,cy,angle] of [
        [-27,20,1.16],[-18,32,-1.23],[-18,37,1.98],[13,29,-.86],[29,28,2.18],
        [22,61,1.23],[33,69,-.32],[-24,72,2.9],[-32,78,-1.13],[-45,96,-1],
        [-9,96,1.16],[2,110,-.94],[10,116,1.73],[17,122,.69],
      ]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-angle);
        const tint = ctx.createLinearGradient(0,0,0,28);
        tint.addColorStop(0,leaf);tint.addColorStop(1,leaf+'8a');
        ctx.fillStyle = tint;
        ctx.fill(blade);
        ctx.fillStyle = '#ffffff99';
        ctx.fill(vein);
        ctx.restore();
      }
      for (const [cx, cy, scale] of [[-47,105,.69],[43,79,.75],[-12,63,1.26],[48,33,.43],[18,123,.58]]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        if (id === 'herbarium') ctx.scale(.47,.4);
        if (id === 'rose-urn') ctx.scale(scale,scale);
        const wash = ctx.createRadialGradient(0,0,1,0,0,21);
        wash.addColorStop(0, ink);
        wash.addColorStop(.63, flower);
        wash.addColorStop(1, '#fffcf3');
        ctx.fillStyle = wash;
        ctx.strokeStyle = ink;
        ctx.lineWidth = .75;
        for (let i=0; i<12; i++) {
          if (i===7) ctx.scale(.64,.64);
          ctx.rotate(TAU / (i<7 ? 7 : 5));
          ctx.fill(petal); ctx.stroke(petal);
        }
        ctx.fillStyle = '#fcf2bf';
        for (let i=0; i<8; i++) {
          ctx.rotate(TAU / 8);
          ctx.beginPath();ctx.arc(0,4,1.3,0,TAU);ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.scale(1, 1 / rows);
    for (let i=-Math.ceil(repeat/2); i<=Math.ceil(repeat/2); i++) {
      for (let j=0; j<rows; j++) branch(i*150, j*150);
    }
    ctx.restore();
  }

  function plumGlaze(ctx, size) {
    ctx.save();
    ctx.translate(0, size);
    ctx.scale(size / 512, -size / 300);
    const glaze = ctx.createLinearGradient(0, 0, 0, 300);
    glaze.addColorStop(0, '#4c3a54');
    glaze.addColorStop(.6, '#715c72');
    glaze.addColorStop(1, '#55435e');
    ctx.fillStyle = glaze;
    ctx.fillRect(0,0,512,300);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ecd7a0';
    for (const height of [8, 13, 269, 275, 294, 297]) {
      ctx.fillStyle = '#dfc78f';
      ctx.fillRect(0,height,512, height === 13 || height === 294 ? 1.8 : .65);
    }
    function blossom(x, y, scale, angle) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale * .84, scale);
      ctx.rotate(angle);
      const wash=ctx.createLinearGradient(0, 0, 0, 19);
      wash.addColorStop(0, '#bf915f');
      wash.addColorStop(.43, '#f0dcba');
      wash.addColorStop(1, '#fff8e7');
      ctx.fillStyle = wash;
      for (let i = 0; i < 5; i++) {
        ctx.rotate(TAU / 5);
        ctx.fill(new Path2D('M0 0 C-8 7 -11 20 -1 18 Q0 16 2 18 C10 19 9 6 0 0'));
      }
      ctx.fillStyle = '#866232';
      for (let i = 0; i < 10; i++) {
        ctx.rotate(TAU / 10);
        ctx.beginPath();
        ctx.arc(0, 4 + sin(7 * i), .8, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const offset of [0, 256, 512]) {
      ctx.save();
      ctx.translate(offset, 0);
      ctx.lineWidth = 1.8;
      ctx.stroke(new Path2D('M-114 33 C-45 21 -91 101 -27 134 S-12 189 46 228 Q69 244 95 239'));
      ctx.lineWidth = .88;
      ctx.stroke(new Path2D('M-68 82 Q-65 151 5 110 T92 120 Q122 153 92 171 Q78 180 77 164'));
      ctx.stroke(new Path2D('M-22 137 Q-39 190 -81 192 T-112 227 M-69 71 Q-5 83 -6 40 Q-8 18 11 26'));
      ctx.stroke(new Path2D('M-9 148 Q52 149 49 191 Q49 210 62 210 M17 199 Q-5 225 -37 230'));
      for (const [x,y,angle,length] of [
        [-81,45,-.9,22],[-69,65,-.77,28],[-63,75,.46,30],[-28,64,1.68,25],[-67,88,.93,23],
        [-53,112,-.52,29],[-30,134,-.16,28],[-43,176,-.74,19],[-80,192,-.8,26],
        [-98,196,.32,34],[-21,123,-1.34,31],[14,105,-.52,18],[42,92,-1.9,31],
        [75,103,1.5,22],[101,138,-.3,23],[35,160,-1.7,28],[46,183,.11,24],
        [4,175,.72,25],[16,198,-.4,29],[33,216,-1,22],[50,230,.8,22],
        [-7,219,1.38,24],[-53,187,.37,25],
      ]) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(angle);
        ctx.scale(length / 21,length / 24);
        ctx.fillStyle = angle > 0 ? '#d4b77c' : '#eddaaa';
        ctx.fill(new Path2D('M0 0 Q-10 10 1 24 Q9 9 0 0'));
        ctx.fillStyle = '#997449';
        ctx.fill(new Path2D('M0 0 Q-4 11 1 24 Q-2 12 0 0'));
        ctx.restore();
      }
      for (const flower of [
        [-20,58,.65,.22],[-57,106,.55,.3],[-7,118,1.23,.24],[11,129,.58,.75],
        [-65,189,1,.62],[76,109,.7,.5],[90,171,.61,.9],[42,169,.88,.53],
        [10,192,1.2,.1],[32,219,.52,.75],[-31,229,.75,1],[71,238,.82,.5],
      ]) blossom(...flower);
      ctx.restore();
    }
    ctx.restore();
  }

  // Paint two lotus sprays around the curved wall, with the foot and neck
  // bands registered to the actual heights of the throwing profile.
  function lotusGlaze(ctx, size) {
    ctx.save();
    ctx.translate(0, size);
    ctx.scale(size / 512, -size / 246);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const ink = '#548c7e';
    function stroke(path, width, color = ink) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(new Path2D(path));
    }
    function lotus(x, y, angle, scaleFactor, bud = false) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scaleFactor, scaleFactor);
      const wash = ctx.createLinearGradient(0, 0, 0, 31);
      wash.addColorStop(0, '#72ac99');
      wash.addColorStop(.63, '#d9ede4');
      wash.addColorStop(1, '#fbfff9');
      const petals = bud ? [0,-.29,.26] : [0,-.48,.49,-.93,.95,-1.28,1.32,-.65,.66,-.23,.21];
      petals.forEach((a, i) => {
        ctx.save();
        ctx.rotate(-a);
        const scale = bud || i < 5 ? 1 : .67;
        ctx.scale(scale, scale);
        const contour = 'M0 0 Q-13 11 0 32 Q14 10 0 0Z';
        ctx.fillStyle = wash;
        ctx.fill(new Path2D(contour));
        stroke(contour, .74);
        stroke('M0 2 Q-2 12 0 28 M0 4 Q4 12 2 20', .36, '#83bcab');
        ctx.restore();
      });
      ctx.restore();
    }
    function pad(x, y, angle, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale * .62);
      const edge = 'M0 0 L-14 -17 Q-33 -18 -29 -5 Q-37 7 -21 14 Q-16 24 1 20 Q19 27 24 13 Q36 10 31 -4 Q29 -21 10 -18Z';
      const wash = ctx.createLinearGradient(-5, -17, 2, 20);
      wash.addColorStop(0, ink);
      wash.addColorStop(1, '#a7d7c0');
      ctx.fillStyle = wash;
      ctx.fill(new Path2D(edge));
      stroke(edge, .84);
      for (let i = -4; i <= 4; i++) {
        const a = i * .54;
        stroke('M0 0 Q' + [10 * sin(a), 8 * cos(a)] + ' ' + [28 * sin(a), 18 * cos(a)], .6, '#d5ead6');
      }
      ctx.restore();
    }
    for (const offset of [0, 256, 512]) {
      ctx.save();
      ctx.translate(offset, 0);
      stroke('M-49 26 Q-9 63 13 121 M-26 25 Q-4 73 -39 97 M-26 26 Q-12 67 42 78', 1.32);
      stroke('M-32 29 Q-64 84 -30 121 M-6 55 Q38 106 72 105 M-57 88 Q-86 91 -87 65', .76);
      pad(-39, 97, .49, .88);
      pad(42, 78, .56, 1.03);
      pad(-4, 58, -.24, .73);
      lotus(13, 121, -.29, 1.15);
      lotus(-30, 121, -.27, .56, true);
      lotus(72, 105, -.75, .62, true);
      ctx.restore();
    }
    for (const y of [13, 16, 184, 188, 239, 243]) {
      ctx.fillStyle = y === 243 ? '#c7a763' : '#7cb29e';
      ctx.fillRect(0, y, 512, y === 16 || y === 184 ? 1.6 : .7);
    }
    for (let x = 0; x < 512; x += 16) {
      stroke('M' + x + ' 19 q8 13 16 0 M' + (x+8) + ' 23 v6', .78);
    }
    ctx.restore();
  }

  function printJournal(ctx) {
    ctx.fillStyle = '#3b3530';
    const lines = [
      'Along the path to the garden, the first pale buds have opened.',
      'The stems of each flower lean gently towards the morning sun.',
      'A spray of tiny petals dances above the ripening orchard grass.',
      'Today at the flower market a new season of blossoms begins.',
    ];
    for (const y of [0, 512]) {
      ctx.fillRect(22, y + 22, 980, 5);
      ctx.font = 'italic 118px Georgia, serif';
      ctx.fillText('The Flower Post', 31, y + 133);
      ctx.font = '17px Georgia, serif';
      ctx.fillText('F L E U R A', 883, y + 84);
      ctx.fillText('V O L .    0 6', 883, y + 116);
      ctx.fillRect(22, y + 155, 980, 3);
      for (let col = 0; col < 4; col++) {
        const x = 22 + col * 249;
        ctx.font = 'bold 23px Georgia, serif';
        ctx.fillText(['In Bloom', 'Garden Notes', 'Spring Letters', 'Field Studies'][col], x, y + 190);
        ctx.font = '15px Georgia, serif';
        for (let i = 0; i < 16; i++) {
          const parts = lines[(Math.floor(i / 2) + col) % 4].split(' ');
          ctx.fillText((i % 2 ? parts.slice(6) : parts.slice(0, 6)).join(' '), x, y + 215 + i * 18, 230);
        }
      }
    }
  }

  // Wheel-thrown profiles run from the foot over a rounded lip and down inside.
  function ceramic(group, { id, color, mouthY }) {
    const profiles = {
      cobalt: [
        [0,0,.4],[63,1,.7],[66,8,.83],[63,13,.9],[97,49,.95],[113,98,1],[107,133,1],
        [90,153,1],[71,164,.98],[68,172,.93],[71,179,1],[69,182,1],[62,182,.83],
        [61,177,.43],[64,166,.12],[0,124,.07],
      ],
      amphora: [
        [0,0,.3],[58,0,.69],[63,6,.89],[62,12,1],[55,15,.83],[43,29,1],[38,44,1],
        [44,52,.82],[45,58,1],[39,62,.87],[62,87,.97],[83,138,1],[85,172,1],[78,195,1],
        [62,211,.96],[61,220,.81],[65,224,1],[62,235,.86],[66,253,1],[72,260,1],
        [69,264,1],[59,264,.84],[56,252,.28],[54,227,.1],[0,181,.06],
      ],
      ginger: [
        [0,0,.34],[53,0,.62],[56,4,.92],[55,13,.84],[61,17,.9],[82,49,.97],[98,98,1],
        [99,132,1],[89,163,1],[63,186,.95],[48,192,1],[46,199,.9],[42,213,.92],
        [47,235,1],[56,245,1],[53,250,1],[43,250,.8],[42,245,.43],[36,221,.15],[0,181,.04],
      ],
      'rose-urn': [
        [0,0,.42],[54,1,.76],[61,6,1],[57,12,.98],[41,18,.93],[38,28,.87],[54,39,.8],
        [86,71,.97],[92,106,1],[82,134,1],[51,154,.94],[44,162,.85],[43,178,.96],
        [54,202,1],[65,208,1],[63,212,.98],[55,212,.84],[46,202,.54],[34,179,.12],[0,119,.04],
      ],
      herbarium: [
        [0,0,.23],[44,1,.52],[48,6,.87],[47,12,1],[41,18,.86],[40,38,.92],[48,100,.95],
        [65,178,1],[69,218,1],[62,250,1],[43,270,.98],[34,278,.86],[37,281,1],[32,294,.98],
        [33,315,.94],[43,334,1],[39,338,.99],[32,338,.83],[27,323,.28],[25,293,.12],[0,262,.05],
      ],
      pearl: [
        [0,0,.32],[39,0,.62],[45,5,.76],[73,23,.83],[95,56,.93],[103,96,1],[95,138,1],
        [75,169,1],[52,190,.99],[49,201,1],[47,204,1],[43,204,.78],[42,196,.29],[47,181,.14],[0,144,.05],
      ],
      brocade: [
        [0,0,.42],[82,0,.82],[88,5,.93],[88,14,.98],[87,20,.95],[87,245,1],[88,262,.95],
        [86,270,1],[81,270,.93],[79,264,.66],[79,240,.17],[0,195,.07],
      ],
      brass: [
        [0,0,.4],[86,0,.65],[92,4,.97],[93,9,1],[94,13,.78],[95,15,1],[98,33,1],[98,35,.76],
        [99,37,1],[115,128,1],[120,132,1],[120,139,1.14],[116,142,1],[112,142,.91],[108,134,.74],
        [93,40,.39],[82,17,.23],[0,14,.17],
      ],
      moon: [
        [0,0,.25],[43,0,.45],[47,2,.65],[48,9,.73],[51,14,.76],
        [78,35,.84],[99,70,.93],[106,112,1],[102,145,1],[85,179,1],
        [65,199,1],[51,209,1],[50,218,1],[50,228,1],[47,230,1],
        [43,230,.9],[42,228,.71],[42,220,.28],[44,205,.11],[65,172,.08],[0,160,.03],
      ],
      celadon: [
        [0,0,.22],[31,0,.49],[35,4,.62],[38,10,.71],[53,28,.88],
        [62,61,.98],[61,97,1],[50,134,1],[29,181,1],[17,211,1],
        [16,238,1],[21,254,1],[34,267,1],[35,270,1],[32,272,.98],
        [26,272,.8],[25,271,.32],[24,269,.1],[20,262,.08],[11,238,.06],[0,220,.04],
      ],
      bowl: [
        [0,0,.19],[57,0,.48],[65,3,.6],[67,14,.64],[85,20,.68],
        [117,36,.8],[142,60,.88],[154,87,1],[156,112,1],[155,133,1],
        [155,143,1],[152,145,1],[147,145,.95],[145,143,.84],
        [144,108,.64],[134,73,.53],[99,39,.46],[61,30,.35],[0,25,.23],
      ],
      goblet: [
        [0,0,.25],[62,0,.55],[66,3,.92],[66,8,1.1],[63,11,1.14],[56,12,.83],
        [54,16,1.16],[48,19,.94],[33,28,1],[24,40,1],[21,53,.84],
        [28,58,1.02],[29,63,1.25],[24,67,.79],[31,71,.97],[34,76,1.14],
        [36,81,.78],[64,91,.77],[87,112,.91],[97,139,1],[98,160,1],
        [101,164,1.16],[100,168,.76],[95,171,.89],[94,178,1.08],
        [95,194,.91],[102,201,.88],[112,206,1.17],[113,212,1.25],
        [109,216,1.31],[104,216,.98],[103,213,.63],[91,199,.39],
        [87,182,.23],[90,154,.28],[85,127,.21],[66,102,.19],[0,87,.13],
      ],
      jade: [
        [0,0,.33],[51,0,.51],[55,3,.75],[55,9,.97],[51,12,.84],
        [53,16,.86],[72,32,.9],[88,59,1],[93,89,1],[89,118,1],
        [75,143,.97],[54,164,.9],[38,181,.92],[30,202,.91],[30,220,.92],
        [35,232,.91],[43,240,.93],[44,243,.95],[42,246,.94],[38,246,.81],
        [37,244,.61],[36,238,.19],[27,222,.07],[25,198,.05],[0,165,.04],
      ],
      plum: [
        [0,0,.31],[55,0,.48],[60,3,.78],[60,8,.81],[58,13,.77],[56,27,.84],
        [59,60,.88],[72,108,.92],[91,153,.95],[104,192,1],[105,212,1],
        [98,232,.94],[78,249,.88],[51,260,.82],[32,268,.81],[27,275,.88],
        [27,284,.84],[31,290,.9],[34,296,.96],[33,299,.97],[29,300,.98],
        [25,299,.82],[25,296,.38],[23,289,.14],[21,270,.11],[0,252,.05],
      ],
    };
    const shopGlaze = !!glazes[id] || id === 'pearl' || id === 'brass';
    const rows = new T.CatmullRomCurve3(profiles[id].map(p => new T.Vector3(...p)))
      .getPoints(id === 'goblet' ? 148 : shopGlaze ? Math.max(80, profiles[id].length * 5) : 80);
    // Keep the decoration outside the vessel. Inside the lip, sample only
    // the undecorated strip above the top border instead of mirroring it.
    const lip = glazes[id] ? rows.reduce((best, point, i) => point.y > rows[best].y ? i : best, 0) : rows.length;
    const map = grain(id);
    const body = batch(group, id === 'brass' ? 'Brushed brass' : 'Glazed clay', {
      map, bumpMap: map, bumpScale: id === 'bowl' || id === 'amphora' ? .9 : .12,
      roughness: { moon: .39, bowl: .88, celadon: .3, jade: .32, goblet: .38, plum: .39, pearl: .2, brass: .39 }[id] ?? .34,
      metalness: id === 'brass' ? .37 : 0,
    });
    // Sample each groove at an exact multiple to avoid rippling
    // highlights across repeated flutes as the vessel rotates.
    const sides = ({ moon: 280, goblet: 192, amphora: 175 })[id] || 120;
    body.patch(sides, rows.length - 1, (u, v, i, j) => {
      const { x: radius, y, z: light } = rows[j];
      const a = TAU * (u - .5);
      if (shopGlaze || id === 'jade' || id === 'plum') {
        const flute = id === 'amphora' ? Math.max(0, 1 - abs(y-90)/35) * (.5 + .5*cos(a*25)) : 0;
        const r = Math.max(0, radius - 2 * flute);
        return [r * sin(a), y, r * cos(a), light * (1-.14*flute), u, j > lip ? 1 : y / mouthY];
      }
      if (id === 'goblet') {
        const cup = v < .62 ? Math.max(0, Math.min(1, (y-82)/28, (162-y)/11)) : 0;
        const foot = Math.max(0, Math.min(1, (y-19)/8, (51-y)/15));
        const groove = (.5 + .5 * cos(a * 24)) ** 2;
        const r = radius - groove * (cup * 3.2 + foot * 1.3);
        return [r * sin(a), y, r * cos(a), light * (1 - .29 * groove * (cup + foot)), u * 4, v * 2];
      }
      const rib = id === 'moon' ? pow(.5 + .5 * cos(a * 40), 2.4) : 0;
      const fade = Math.max(0, Math.min(1, (y - 10) / 33, (210 - y) / 28, (radius - 50) / 18));
      const wobble = id === 'bowl' ? .69 * sin(5 * a + .03 * y) + .38 * sin(11 * a - .05 * y) : 0;
      const r = Math.max(0, radius - 1.7 * rib * fade + wobble * Math.min(1, radius / 100));
      return [r * sin(a), y + wobble * y / 180, r * cos(a),
        light * (1 - .135 * rib * fade) * (id === 'moon' ? 1 - .26 * (y / 230) ** 2 : 1), u * 4, v * 2];
    }, id === 'plum' ? '#ffffff' : color);
    // UVs split at the back seam. The glaze needs continuous normals there.
    const normals = body.finish().geometry.attributes.normal;
    const seam = new T.Vector3(), other = new T.Vector3();
    for (let row = 0; row < rows.length; row++) {
      const a = row * (sides + 1), b = a + sides;
      seam.fromBufferAttribute(normals,a).add(other.fromBufferAttribute(normals,b)).normalize();
      normals.setXYZ(a,seam.x,seam.y,seam.z);
      normals.setXYZ(b,seam.x,seam.y,seam.z);
    }
    if (id === 'amphora' || id === 'rose-urn') {
      const points = id === 'amphora'
        ? [[74,140],[98,180],[103,217],[87,245],[59,235]]
        : [[84,90],[114,126],[117,170],[98,192],[75,191],[39,172]];
      const handles = batch(group, 'Scroll handles', { roughness: .38 });
      const path = new T.CatmullRomCurve3(points.map(([x,y]) => new T.Vector3(x,y,0)));
      for (const side of [-1,1]) {
        const centers = path.getPoints(48);
        const tangents = centers.map((_,i) => path.getTangent(i/48));
        handles.patch(18,48,(u,v,i,j) => {
          const t = tangents[j], p = centers[j], a = TAU * u;
          const r = 6.6 + 2.7 * pow(cos(PI*v),8) + 1.2 * sin(3*PI*v);
          return [side*(p.x - r*cos(a)*t.y), p.y + r*cos(a)*t.x, r*sin(a), .94 + .06*cos(4*a)];
        }, color);
      }
      handles.finish();
    }
    if (id === 'brocade') {
      const silk = batch(group, 'Twin silk tassels', { roughness: .55, metalness: .2 });
      for (const side of [-1,1]) {
        silk.patch(84,48,(u,v) => {
          const a = TAU*u, y = 12 + 251*v, thread = cos(24*a + .007*y);
          const r = y<25 ? 14 : y<116 ? 14-(y-25)*.095 : y<136 ? 6+4*sin(PI*(y-116)/20) : 3.8;
          return [side*(23 - 18*v) + (r + thread*.4)*sin(a), y,
            95 + r*cos(a) - 12*pow(v, 12), .93+.14*thread];
        }, '#e4b86a');
      }
      silk.finish();
    }
  }

  function cutStems(group) {
    const stems = batch(group, 'Cut stems');
    const greens = ['#5c742e', '#72813b', '#516526', '#899550', '#485a28'];
    for (let k = 0; k < 13; k++) {
      const a = 2.39996 * k, spread = Math.sqrt(k / 13);
      const height = 10 + 9 * sin(k * 83), radius = 2.7 + .8 * sin(9 * k);
      const root = 9 + 31 * spread;
      stems.patch(8, 4, (u, t) => {
        const r = root * (1 - t) + 17 * spread * t;
        return [r * sin(a) + radius * sin(u * TAU) + 3 * sin(t * PI + k),
          height + t * (tie - height) + 1.2 * sin(u * TAU), r * cos(a) + radius * cos(u * TAU),
          .9 - t * .61];
      }, greens[k % greens.length]);
      stems.patch(8, 1, (u, t) => [root * sin(a) + 3 * sin(k) + t * radius * sin(u * TAU),
        height + t * 1.2 * sin(u * TAU), root * cos(a) + t * radius * cos(u * TAU)], '#c2bd7a');
    }
    stems.finish();
  }

  // Outer sheets share a narrow waist but have independent corners and folds.
  const folds = {
    // panels, overlap, flare, point height, hem length, lining, piping
    ivory:   [5, 1.40, .85, 63, 91, '#fff8ed', '#c19b61'],
    blush:   [8, 1.54, .90, 40, 109, '#ffe3df'],
    kraft:   [3, 1.46, .75, 78, 72, '#f7e6c7'],
    journal: [4, 1.30, .81, 39, 64, '#efddbd'],
    sage:    [5, 1.16, .94, 26, 87, '#eef0df'],
    noir:    [6, 1.36, .80, 85, 98, '#af8b62', '#e3bd7c'],
    lilac:   [7, 1.26, .91, 45, 110, '#faf2ff', '#fff4ff'],
    polka:   [6, 1.36, .88, 57, 97, '#28272b', '#17171b'],
    periwinkle: [6, 1.48, .94, 71, 104, '#8ca5e3'],
    'snow-lace': [6, 1.56, 1.13, 58, 146, '#fffefa'],
    plisse: [5, 1.14, 1.02, 34, 112, '#ac4958', '#f9dcaa'],
    mist: [4, 1.58, .92, 93, 129, '#e1edf7', '#f3f8ff'],
    picnic: [4, 1.39, .95, 22, 79, '#fff1be', '#fbf4de'],
    ballet: [7, 1.46, 1.03, 32, 110, '#ffe8e6', '#fce0df'],
    denim: [5, 1.28, .87, 56, 91, '#9eb0c9', '#fff2da'],
    celestial: [5, 1.43, .91, 84, 111, '#56618b', '#ffce78'],
    lace: [6, 1.26, .96, 38, 118, '#e9cdb0', '#fff7e6'],
    sunset: [7, 1.3, .94, 52, 85, '#ffc295', '#ffd9b1'],
  };

  // Each fastening can be moved, recolored or removed separately from the bow.
  const trims = {
    plisse: ['流苏', '#efc18b'], mist: ['珠链', '#f3f8ff'],
    picnic: ['花扣', '#ffedba'], ballet: ['珠链', '#fff6df'],
    denim: ['花扣', '#fff6e6'], celestial: ['星坠', '#ffd37a'],
    lace: ['珠链', '#fff8e9'], sunset: ['流苏', '#eba965'],
  };
  const smoothPaper = id => ['journal', 'kraft', 'periwinkle', 'mist', 'picnic', 'celestial'].includes(id);
  const defaultRibbon = id => window.petalArt?.ribbons[id] ||
    (id === 'polka' ? '#302833' : id === 'snow-lace' ? '#fff4df' : '#992138');
  const validColor = value => /^#[0-9a-f]{6}$/i.test(value);
  function direction(id, k, inner) {
    const count = folds[id][0] + (inner ? 2 : 0);
    return (k + (inner ? .28 : .5)) * TAU / count + (smoothPaper(id) ? .28 : 0);
  }
  function parts(id, ribbon) {
    const item = items.find(v => v.id === id);
    if (item?.kind !== '包装') return [];
    const [count, , , , , liner] = folds[id];
    const labels = ['正前', '右前', '右侧', '右后', '正后', '左后', '左侧', '左前'];
    const layers = [];
    for (const inner of [false, true]) {
      for (let k = 0; k < count + (inner ? 2 : 0); k++) {
        const pos = labels[Math.round(direction(id, k, inner) * 8 / TAU) % 8];
        layers.push({
          id: (inner ? 'lining-' : 'paper-') + (k + 1),
          name: (inner ? '衬纸 ' : '外纸 ') + (k + 1) + ' · ' + pos,
          color: inner ? liner : item.color,
        });
      }
    }
    if (id === 'snow-lace') layers.push(
      { id: 'fan', name: '压纹后衬', color: item.color },
      { id: 'tag', name: '心意卡', color: '#fffefb' },
      { id: 'pearls', name: '双串珍珠', color: '#fff8ee' },
      { id: 'butterfly', name: '白蝶饰', color: '#fffdfa' }
    );
    if (trims[id]) layers.push({ id: 'trim', name: trims[id][0], color: trims[id][1] });
    layers.push({ id: 'bow', name: '缎带', color: validColor(ribbon) ? ribbon : defaultRibbon(id) });
    return layers;
  }

  // Every panel turns around its binding, including its hem and edge piping.
  function pivot(group, partId) {
    const joint = new T.Group();
    joint.name = joint.userData.partId = partId;
    joint.position.y = tie;
    group.add(joint);
    return joint;
  }
  const deformations = new WeakMap();
  // Soft transmission through the free edges of a sheet. Fade the
  // fibre pattern before its spacing falls below one screen pixel.
  function paperLight(shader) {
    shader.vertexShader = 'attribute vec2 sheetUV; varying vec2 foldUV;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n foldUV=sheetUV;');
    shader.fragmentShader = 'varying vec2 foldUV;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        float margin=min(min(foldUV.x,1.-foldUV.x),min(foldUV.y,1.-foldUV.y));
        float hem=1.-smoothstep(.001,.006+fwidth(margin),margin);
        float lining=exp2(-25.*margin);
        float grazing=pow(1.-max(normal.z,0.),2.);
        float phase=foldUV.x*214.+sin(4.*foldUV.y+11.*foldUV.x);
        float thread=sin(phase)*(1.-smoothstep(.9,3.,fwidth(phase)));
        float translucency=.038+.077*lining+.14*hem+.068*grazing;
        outgoingLight*=.95+.024*thread;
        outgoingLight+=sqrt(max(diffuseColor.rgb,vec3(0.)))*translucency;
        vec3 high=max(outgoingLight-.73,vec3(0.));
        outgoingLight-=high*high/(high+.27);
        #include <opaque_fragment>`);
  }

  function wrapping(group, { id }) {
    const [count, overlap, flare, point, hem, , edge] = folds[id];
    const surface = {
      map: grain(id), transparent: id === 'blush', opacity: id === 'blush' ? .79 : 1,
      depthWrite: id !== 'blush',
    };
    const snow = id === 'snow-lace';
    if (snow) Object.assign(surface, { bumpMap: surface.map, bumpScale: .9 });
    const tulle = id === 'ballet', mist = id === 'mist', lace = id === 'lace';
    if (lace) Object.assign(surface, { alphaTest: .55, bumpMap: surface.map, bumpScale: .42 });
    if (mist || tulle) Object.assign(surface, {
      transparent: true, opacity: mist ? .6 : .56, depthWrite: false, roughness: mist ? .34 : .72,
    });
    const outer = { ...surface, onBeforeCompile: paperLight };
    if (inks[id]) {
      outer.onBeforeCompile = shader => {
        paperLight(shader);
        shader.uniforms.printInk = { value: new T.Color(inks[id]) };
        shader.fragmentShader = 'uniform vec3 printInk;\n' + shader.fragmentShader.replace(
          '#include <map_fragment>',
          'diffuseColor.rgb = mix(diffuseColor.rgb, printInk, texture2D(map, vMapUv).r);'
        );
      };
      if (id === 'celestial') Object.assign(outer, { metalnessMap: surface.map, metalness: .32, roughness: .5 });
    }
    const knife = id === 'plisse', pleated = id === 'sage' || knife;
    const round = ['blush', 'lilac', 'picnic', 'ballet', 'lace', 'sunset', 'plisse'].includes(id);
    const smooth = smoothPaper(id);
    const repeat = { denim: 119, lace: 123, picnic: 155, celestial: 166 }[id];
    const n = knife || tulle || lace || id === 'picnic' ? 64 : pleated || snow ? 52 : 40;

    function sheet(k, inner) {
      const joint = pivot(group, (inner ? 'lining-' : 'paper-') + (k + 1));
      const tissue = { onBeforeCompile: paperLight };
      if (snow || tulle || mist || id === 'blush')
        Object.assign(tissue, { transparent: true, opacity: mist ? .49 : .62, depthWrite: false });
      const layer = batch(joint, inner ? 'Tissue' : 'Folded paper', inner ? tissue : outer, true);
      const panels = inner ? count + 2 : count;
      const center = direction(id, k, inner);
      const half = PI * (inner ? 1.25 : overlap) / panels;
      const bias = (mist ? .46 : .2) * sin(17 * k + (inner ? .7 : 0));
      let creases = [];
      function shape(u, v, side, border = 0) {
        const s = 2 * u - 1;
        const angle = center + s * half;
        const corner = abs(s - bias);
        const peak = round ? 1 - corner * corner : 1 - Math.hypot(corner, smooth ? .032 : .067);
        const front = pow(Math.max(0, cos(angle)), 3);
        const depth = 1 - cos(angle);
        const scallop = lace || (inner && id === 'picnic') ? 13 * abs(sin(8 * PI * u))
          : id === 'sunset' ? 19 * abs(sin(3 * PI * u)) : tulle ? 8 * sin(46 * u + k) : 0;
        const top = 306 + 23 * depth - (smooth ? 26 : 49) * front + (inner ? 32 : 0)
          + (inner ? point * .79 : point) * peak + 11 * sin(k * 7.47)
          + scallop + (mist ? 28 * sin(2.1 * k + .4) : 0)
          + (id === 'periwinkle' && !inner ? 18 : 0)
          + (snow ? 76 + (inner ? 27 + 11 * sin(29*u+k) : 0) : 0);
        const bottom = tie - hem * (.78 + .12 * sin(13 * k) + .13 * s + .27 * peak);
        const ripple = mist || tulle || id === 'blush' ? 10 : smooth ? 2 : 4;
        const y = tie + ((side > 0 ? top : bottom) - tie) * v - border
          + ripple * sin(7*u+1.46*k) * v**4;
        const h = abs(y - tie);
        const fold = snow && inner ? 1.65 * sin(38*u + k + v) + .49 * cos(67*u + k)
          : knife ? 1 - 2 * abs(2 * ((u * 8) % 1) - 1)
          : tulle ? 1.2 * sin(45 * u + k + 1.3 * v) + .67 * cos(86 * u + k)
          : pleated ? 1 - 2 * abs(2 * ((u * 13) % 1) - 1)
          : sin(5.2 * s + .6 * v + k) + .44 * sin(12 * s + k * 7);
        const pleat = (knife ? 10.4 : inner ? 6.4 : smooth ? 5.2 : pleated ? 5.8 : 8.5) * fold;
        const theta = angle + side * (.16 * (1 - v) + .035 * sin(4 * v + k)) * Math.min(1, 8 * v);
        const width = side > 0 ? flare - (inner ? .157 : 0) : .55;
        const gather = 1 - Math.exp(-h / 20);
        const crease = Math.sin(18 * angle + v * 1.3);
        // Roll the folds away from the other layer to keep the liner inside.
        let warp = gather * (3 * crease * (1 - v) + v * (pleat + 11 * s + 7 * sin(k * 8.7)));
        if (side > 0) {
          // Lift the leading edge clear of the next sheet. A slight
          // outward turn catches light along the free hem.
          warp += (inner ? 6 : 14) * Math.max(0,s)**2 * Math.sqrt(v) * gather;
          warp += pow(v, 4) * (9 + 5 * sin(k * 4 + 3 * s) + ripple*cos(9*u+k));
          if (inner && warp > 0) warp /= 1 + warp / (1.5 + .059 * h);
          if (!inner && warp < 0) warp /= 1 - warp / (1.5 + .098 * h);
        }
        const radius = (inner ? 15.5 : 20) + (h - 16 * gather) * width + warp;
        const r = radius + (tulle ? 23 * v ** 4 * (side > 0 ? 1 : .55) : 0);
        const shade = (.28 + .72 * gather * (.86 + .14 * v)) * (1 + .09 * fold + .125 * crease * (1 - v)
          - .24 * Math.max(0, -s)) * (inner ? .47 + .35 * v : .98 + .04 * cos(12 * k))
          * (side < 0 ? .65 + .18 * v : 1);
        const text = id === 'journal';
        // An oblique crease crosses the sheet, following its different heights.
        const length = side > 0 ? top - tie : tie - bottom;
        creases.push(length * (.49 + .13 * s), length * .34, Math.atan(width));
        return [r * sin(theta), y, r * cos(theta), shade,
          .5 + (text ? theta * 3 / TAU : (angle - center) * (repeat ? 20 + h * width : radius) / (repeat || 195)),
          (y - 165) / (text ? 243 : repeat || 202)];
      }
      layer.patch(n, 16, (u,v) => shape(u, v, 1));
      if (!inner) layer.patch(n, 9, (u,v) => shape(u, 1 - v, -1));
      deformations.set(layer.finish(), { creases: new Float32Array(creases) });
      if (!inner && edge) {
        const trim = batch(joint, 'Edge', { roughness: .43, metalness: .21 });
        creases = [];
        trim.patch(n, 1, (u,v) => {
          const p = shape(u, 1, 1, (knife || id === 'celestial' ? 3.1 : 1.4) * (1 - v));
          p[0] *= 1.004;
          p[2] *= 1.004;
          return p;
        }, edge);
        deformations.set(trim.finish(), { creases: new Float32Array(creases), edge: true });
      }
    }
    for (let i = 0; i < count; i++) sheet(i, false);
    for (let i = 0; i < count + 2; i++) sheet(i, true);
    if (snow) foamWrap(group, surface);
    if (trims[id]) fastening(pivot(group, 'trim'), id);
  }

  // The hourglass stand stays in place when the lesson hides the individual
  // sheets. The paper fan, card, strands, and butterfly each get their own pivot.
  function foamWrap(group, surface) {
    const stand = batch(group, 'Paper-covered foam stand');
    for (const side of [-1, 1]) {
      stand.patch(104, 24, (u, v) => {
        const t = side > 0 ? v : 1 - v, a = TAU * u;
        const pleat = sin(23 * a + .9 * t) + .6 * sin(36 * a);
        const r = 20 + (side > 0 ? 110 : 62) * pow(t, .97) + t * 2.2 * pleat;
        return [r * sin(a), tie + side * t * (side > 0 ? 196 : 183), r * cos(a),
          .74 + .21 * t + .09 * pleat];
      }, '#fffdf7');
    }
    stand.patch(104, 1, (u, v) => [130 * v * sin(u * TAU), 378, 130 * v * cos(u * TAU)], '#e6e3d9');
    for (const side of [-1, 1]) {
      stand.patch(12, 12, (u, v) => [side * (1 + u * 89), 380, 172 * (v - .5),
        .87 + .04 * cos(88 * u + 34 * v)], '#587255');
    }
    stand.finish();

    const fan = batch(pivot(group, 'fan'), 'Pressed paper fan', surface), creases = [];
    fan.patch(100, 26, (u, v) => {
      const s = 2 * u - 1, y = v * (504 + 15 * s);
      const fold = sin(56*u + .7*v) + .43 * cos(92*u);
      creases.push(340, 100, .28);
      return [s * (23 + 266 * v), tie + y, -22 - 252 * (2*v - v*v) + (29*s*s + 8*fold) * v,
        .86 + .08 * fold, 3*u, 2.5*v];
    });
    deformations.set(fan.finish(), { creases: new Float32Array(creases) });

    const tag = batch(pivot(group, 'tag'), 'Gift tag');
    tag.patch(8, 1, (u,v) => [148 + 86*u - 15*v, 648 + 19*u + 60*v, -226 + u*13, .97]);
    tag.patch(8, 1, (u,v) => [56 + 127*v + 2*sin(u*TAU), 371 + 297*v, -121 - v*100 + 2*cos(u*TAU), .76], '#b4996b');
    deformations.set(tag.finish(), { card: true });

    const pearls = batch(pivot(group, 'pearls'), 'Pearl strands', { roughness: .24, metalness: .15 });
    for (const side of [-1,1]) {
      const length = side < 0 ? 189 : 168;
      const path = t => new T.Vector3(side * (6 + 44 * t + 13 * sin(PI * t)),
        tie - length * t, 46 + 63 * t + 15 * sin(PI * t));
      pearls.patch(5, 28, (u,t) => {
        const p = path(t);
        return [p.x + .7 * cos(u*TAU), p.y, p.z + .7 * sin(u*TAU)];
      }, '#d1b685');
      for (let i = 1; i <= 18; i++) {
        const p = path(i/18), r = i === 18 ? 6.8 : 4.6;
        pearls.patch(12, 8, (u,v) => [p.x + r*cos(u*TAU)*sin(v*PI), p.y - r*cos(v*PI),
          p.z + r*sin(u*TAU)*sin(v*PI), .76 + .28*v]);
      }
    }
    deformations.set(pearls.finish(), { ribbon: true });

    const butterfly = batch(pivot(group, 'butterfly'), 'Butterfly', { roughness: .56 });
    for (const side of [-1, 1]) {
      for (const top of [false, true]) {
        butterfly.patch(18, 12, (u,t) => {
          const width = (2*u-1) * pow(sin(PI*t), .56) * (top ? 18 : 15);
          const wing = (top ? 43 : 29) * t;
          const x = side * (wing - width*.54), y = width + (top ? 32 : -19) * t;
          return [132 + x - .26*y, 314 + y + .26*x, 143 + 17*t + 5*sin(t*PI),
            .66 + .34*t + .09*cos(29*u)];
        });
      }
      butterfly.patch(1, 6, (u,v) => [130 + side*(11*v*v + u), 321 + 13*v, 147], '#b3a586');
    }
    butterfly.patch(10, 9, (u,v) => [132 - 7*(v-.5) + 3*cos(u*TAU)*sin(v*PI),
      301 + 25*v, 145 + 3*sin(u*TAU)*sin(v*PI)], '#d6c598');
    deformations.set(butterfly.finish(), { wings: true });
  }

  // Fastenings sit on the forward face of the knot, with the hanging parts
  // clearing the paper hem. They follow the same curl control as the ribbon.
  function fastening(group, id) {
    const star = id === 'celestial', tassels = id === 'plisse' || id === 'sunset';
    const trim = batch(group, 'Bow ornament', { roughness: .29, metalness: star || tassels ? .42 : .09 });
    const bead = (x,y,z,r) => trim.patch(12, 8, (u,v) => [
      x + r * cos(TAU*u) * sin(PI*v), y - r * cos(PI*v),
      z + r * sin(TAU*u) * sin(PI*v), .8 + .29*v,
    ]);
    if (id === 'picnic' || id === 'denim') {
      const petals = id === 'denim' ? 6 : 9;
      for (let i = 0; i < petals; i++) {
        const a = i * TAU / petals;
        trim.patch(10, 8, (u,v) => {
          const d = 3 + 16 * v, w = 39 / petals * sin(TAU * u) * sin(PI * v);
          return [d * cos(a) - w * sin(a), tie + d * sin(a) + w * cos(a),
            54 + 6 * v * v + 3 * cos(TAU * u) * sin(PI * v), .52 + .62 * v];
        });
      }
      bead(0, tie, 55, 6);
    } else {
      for (const side of [-1, 1]) {
        const length = (star || tassels ? 69 : id === 'ballet' ? 111 : 126) + side * 13;
        const path = t => [side * (6 + 13 * t + 16 * sin(PI * .8 * t)), tie - length * t,
          48 + .45 * length * t + 15 * sin(PI * t)];
        trim.patch(7, 24, (u,t) => {
          const [x,y,z] = path(t);
          return [x + 1.1 * cos(u * TAU), y, z + 1.1 * sin(u * TAU)];
        });
        const [x,y,z] = path(1);
        if (star) {
          const radius = side < 0 ? 11 : 17;
          trim.patch(10, 1, (u,t,i) => {
            const d = t * radius * (i % 2 ? .44 : 1);
            return [x + d * sin(TAU * u), y - radius + d * cos(TAU * u), z + (1 - t) * 6,
              .74 + t * (i % 2 ? -.23 : .54)];
          });
        } else if (tassels) {
          bead(x,y,z,6);
          trim.patch(64, 10, (u,t) => {
            const r = 4 + 6 * t + 1.5 * cos(32 * PI * u);
            return [x + r * sin(TAU*u) + side * 8 * t * t, y - t * (41 + 3 * sin(87*u)),
              z + r * cos(TAU*u) + 13*t, .85 + .21 * cos(32 * PI * u)];
          });
        } else {
          const n = id === 'mist' ? 6 : Math.round(length / 8);
          for (let j = 1; j <= n; j++) bead(...path(j / n), j === n ? 5.7 : 3.7);
        }
      }
    }
    deformations.set(trim.finish(), { ribbon: true });
  }

  // The edge of a silk strip runs along its U axis. Use its local tangent
  // and the view normal for a brushed highlight that turns with the bow.
  function satinFinish(shader) {
    shader.vertexShader = 'varying vec2 weave;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n weave=uv;');
    shader.fragmentShader = 'varying vec2 weave;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec3 dye=sqrt(max(diffuseColor.rgb,vec3(0.)));
        float selvedge=min(weave.y,1.-weave.y);
        float aa=max(.004,fwidth(selvedge));
        float piping=1.-smoothstep(.016,.038+aa,selvedge);
        float warp=weave.y*139.+.85*sin(weave.x*24.);
        float threads=sin(warp)*(1.-smoothstep(1.,3.,fwidth(warp)));
        float fold=dot(normal,normalize(vec3(-.48,.61,1.)));
        float silk=.22*pow(max(0.,fold),12.)+.14*pow(max(0.,fold),64.);
        float glint=pow(1.-max(0.,normal.z),3.);
        float line=1.-smoothstep(0.,.009+aa*.5,abs(selvedge-.052));
        outgoingLight*=.92+.055*threads-.12*piping-.22*line*max(0.,1.-aa*21.);
        outgoingLight+=(dye+.075)*(silk+.14*glint+.34*piping);
        #include <opaque_fragment>`);
  }

  function bow(group, id) {
    const satin = batch(group, 'Satin', { roughness: .49, metalness: .06, onBeforeCompile: satinFinish });
    const light = ['kraft','journal','mist','picnic'].includes(id);
    const broad = ['blush','lilac','ballet','sunset'].includes(id);
    const scale = light ? .6 : broad ? 1.16 : 1;
    satin.patch(48, 6, (u,v) => {
      const a = TAU * u, r = 25.8 + 4.2 * abs(v - .5) + .7 * sin(v * 14 + a);
      return [r * sin(a), tie + (v - .5) * 21 + 2 * sin(3 * a), r * cos(a), .65 + .19 * sin(v * PI)];
    });
    // Sweep a flat band through the turn at the end of each loop. The
    // direction across it is lofted separately, so the strip stays open
    // even when its tangent points at the camera.
    function strip(sections, loop, side) {
      const steps = loop ? 56 : 40;
      const sweep = axis => new T.CatmullRomCurve3(sections.map(p =>
        new T.Vector3(...p.slice(axis, axis+3)))).getPoints(steps);
      const centers = sweep(0), widths = sweep(3);
      satin.patch(steps, 14, (t, v, i) => {
        const w = widths[i], c = centers[i], s = 2*v - 1;
        const dist = loop ? sin(t*PI) : t;
        const width = s * scale;
        const crease = (1 - dist) ** 2 * (1.8*sin(7*s+t*4) + .75*sin(12*s-t*3));
        const ridge = (loop ? 3 : 1.9) * (1-s*s) + 1.7*cos(4*s + t*8) + crease;
        const tuck = loop ? sin(PI*t)*s*s*3.1 : 0;
        const x = side*(c.x*(light ? .82 : broad ? 1.1 : 1) + width*w.x - tuck);
        const ripple = loop ? sin(PI*t)*sin(2*s+t*6+side)*2.1 : sin(PI*t)*sin(12*t+side)*1.5;
        const y = c.y*(broad ? 1.08 : light ? .91 : 1) + width*w.y + ripple;
        const z = c.z + width*w.z + ridge*scale - 9*Math.max(0,1-c.x/20);
        const nick = loop ? 0 : t ** 13 * (1-abs(s)) * 13*scale;
        const shade = (.35+.65*Math.min(1,dist*3)) * (loop ? .58+.42*T.MathUtils.smoothstep(t,.36,.52) : 1);
        return [x, tie+y+nick, z, shade*(.95+.033*ridge)];
      });
    }
    // x,y,z of the fold centre, followed by its half-width vector.
    strip([[1,1,31,-1,8,2],[33,16,30,-6,12,7],[71,21,34,-5,18,6],
      [90,20,47,-4,21,1],[90,17,62,-3,22,-3],[78,11,73,-4,20,-6],
      [52,4,72,-3,15,-9],[24,1,58,-2,10,-3],[3,1,39,0,7,1]], true, 1);
    strip([[2,1,30,-2,8,2],[32,19,33,-7,13,4],[65,31,37,-8,19,2],
      [82,32,45,-8,20,3],[86,29,62,-8,21,1],[72,23,73,-8,20,-3],
      [47,10,68,-6,14,-6],[23,3,54,-3,10,-3],[2,0,38,-2,7,1]], true, -1);
    if (id === 'mist') {
      strip([[1,0,32,7,4,3],[36,-28,56,12,9,3],[73,-97,105,8,3,14],
        [67,-134,128,14,-3,6],[70,-171,131,15,3,-3],[98,-189,123,9,10,-9]], false, 1);
      strip([[3,1,32,7,3,1],[47,-33,56,10,9,-6],[79,-86,102,12,1,-10],
        [66,-121,127,8,-3,13],[59,-154,136,15,1,5],[79,-177,119,14,8,6]], false, -1);
    } else {
      strip([[2,0,33,6,3,1],[33,-25,55,12,8,-3],[74,-57,81,13,10,-4],
        [91,-83,91,8,3,13],[95,-112,84,13,3,9],[114,-143,65,15,9,-4]], false, 1);
      strip([[3,0,33,5,4,-1],[36,-25,55,9,9,7],[72,-61,83,13,9,0],
        [82,-90,89,11,2,-12],[90,-123,78,16,6,-3],[112,-153,62,16,9,5]], false, -1);
    }
    // A twisted, folded band wraps both roots. Keep the forward face
    // behind the separate pearl strings and clasps at z=54.
    satin.patch(40, 15, (u,v) => {
      const a = TAU*u, s = sin(PI*(v-.5));
      const cap = Math.min(1,9*Math.min(v,1-v));
      const r = cap*(13.85+1.2*s*s+.76*sin(3*a+s*2)+.65*sin(6*s+a));
      const x = r*sin(a);
      return [x-1.9*s, tie+12*s+.12*x+sin(a), 38+r*cos(a), .91+.08*cos(5*s+.35*x)];
    });
    const ribbon = satin.finish();
    ribbon.castShadow = true;
    deformations.set(ribbon, { ribbon: true });
  }

  // Integrate a circular bend through a finite crease width. Past the crease
  // the flap continues along its new tangent, preserving its radial length.
  function bendLayer(mesh, spec, amount) {
    if (amount === (spec.fold || 0)) return;
    const g = mesh.geometry, positions = g.attributes.position;
    spec.base ??= positions.array.slice();
    spec.fold = amount;
    const base = spec.base;
    const t = amount / 100;
    positions.array.set(base);
    for (let k = 0; t && k < base.length; k += 3) {
      const x = base[k], y = base[k + 1] - tie, z = base[k + 2];
      if (spec.card) {
        const d = Math.max(0, base[k+1] - 663);
        positions.setXYZ(k/3, x, base[k+1] - d*(1-cos(t)), z + d*sin(t));
        continue;
      }
      if (spec.wings) {
        const d = x - 132 + .26*(base[k+1] - 314);
        positions.setXYZ(k/3, x - d*(1-cos(t)), base[k+1], z + abs(d)*sin(t));
        continue;
      }
      if (spec.ribbon) {
        // Gather the loops and curl both tails without displacing the knot.
        const d = Math.max(0, Math.hypot(x,y) - 29);
        const curl = t * d / 95;
        positions.setXYZ(k / 3, x * (1 - .23 * curl), tie + y + .18 * d * curl,
          z + d * .56 * sin(curl * 2));
        continue;
      }
      const { creases } = spec;
      const h = abs(y) - creases[k];
      if (h <= 0) continue;
      const arc = creases[k + 1], initial = creases[k + 2];
      const length = h / cos(initial);
      const turn = t * (y < 0 ? 1.35 : t > 0 ? 2.17 : 1.73);
      const angle = initial + turn * Math.min(1, length / arc);
      const radius = arc / turn, tail = Math.max(0, length - arc);
      const rise = radius * (sin(angle) - sin(initial)) + tail * cos(angle);
      const outward = radius * (cos(initial) - cos(angle)) + tail * sin(angle);
      const r = Math.hypot(x,z);
      const scale = Math.max(.1, 1 + (outward - length * sin(initial)) / r);
      positions.setXYZ(k / 3, x * scale, tie + Math.sign(y) * (creases[k] + rise), z * scale);
    }
    positions.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }

  const radians = PI / 180;
  const number = n => Number.isFinite(n) ? n : 0;
  const noHit = () => {};
  function update(group, ribbon, layers = {}) {
    const catalog = parts(group.name, ribbon);
    for (const part of catalog) {
      const joint = group.getObjectByName(part.id);
      if (!joint) continue;
      const props = layers?.[part.id] || {};
      joint.visible = !props.hidden;
      const scale = Math.min(2, Math.max(.4, number(props.scale) / 100 || 1));
      joint.scale.set(scale, part.id === 'bow' ? scale : 1, scale);
      joint.position.set(number(props.x), tie + number(props.y), number(props.z));
      joint.rotation.set(-number(props.tilt) * radians, number(props.yaw) * radians,
        number(props.roll) * radians, 'YXZ');
      const fold = Math.max(-100, Math.min(100, number(props.fold)));
      const color = validColor(props.color) ? props.color : part.color;
      for (const mesh of joint.children) {
        const spec = deformations.get(mesh);
        if (!spec) continue;
        mesh.raycast = joint.visible ? T.Mesh.prototype.raycast : noHit;
        if (!spec.edge) mesh.material.color.set(color);
        bendLayer(mesh, spec, fold);
      }
    }
    return group;
  }

  // Sweep long side branches up and over the rim. Keep the cut end and flower
  // socket fixed, gathering the lower leaves inside the cone of paper.
  function gather(stalk, id, tip) {
    if (!tip || !folds[id]) return;
    const [, , flare, point] = folds[id];
    const height = tip.y - tie, span = Math.hypot(tip.x, tip.z);
    const facing = tip.z / Math.max(1, span);
    const reach = Math.max(1, height * height + span * span);
    const rim = 176 - 23 * facing - 46 * Math.max(0, facing) ** 3 + .79 * point;
    function ease(n) {
      const t = Math.max(0, Math.min(1, n));
      return t * t * (3 - 2 * t);
    }
    const bend = ease((span - height * .49 - 24) / 89) * Math.max(0, rim + 20 - height * .63);
    function shape(p) {
      const y = p.y - tie;
      const t = (p.x * tip.x + y * height + p.z * tip.z) / reach;
      if (id === 'snow-lace') {
        // Short stems start in the foam. The low orchid spray first rises
        // above the rim, then falls down the outer face of the wrapping.
        const u = Math.min(1, Math.max(0, t)), low = tip.y < 397;
        const h = p.y + 172 * (1-u) + (low ? 131 : 23) * sin(PI*u);
        const release = Math.max(ease((h-381)/79), low ? ease((u-.32)/.27) : ease((u-.70)/.29));
        const r = Math.hypot(p.x,p.z), scale = Math.min(1, (73 + 350*release) / Math.max(1,r));
        p.set(p.x * scale, h, p.z * scale);
        return;
      }
      if (t <= 0 || t >= .98) return;
      const lift = bend * sin(PI * t) * (.69 + .55 * t);
      const h = y + lift;
      const r = Math.hypot(p.x, p.z);
      const limit = 9 + Math.max(0, h) * (flare - .24);
      const release = Math.max(ease((t - .68) / .27), ease((h - rim + 21) / 34));
      const scale = r > limit ? (limit + (r - limit) * release) / r : 1;
      p.set(p.x * scale, tie + h, p.z * scale);
    }
    stalk.traverse(node => {
      if (!node.isMesh) return;
      const geometry = node.geometry, p = geometry.attributes.position;
      const { tubeRows: rows = 0, tubeSides: sides = 0 } = node.userData;
      const vertex = new T.Vector3(), original = [], bent = [];
      for (let j = 0; j < rows; j++) {
        const center = new T.Vector3();
        for (let i = 0; i < sides; i++) center.add(vertex.fromBufferAttribute(p, j * sides + i));
        center.divideScalar(sides);
        original.push(center);
        bent.push(center.clone());
        shape(bent[j]);
      }
      // Transport entire stalk rings to preserve each circular cross section.
      const rotation = new T.Quaternion();
      for (let j = 0; j < rows; j++) {
        const tangent = points => points[Math.min(rows - 1, j + 1)].clone()
          .sub(points[Math.max(0, j - 1)]).normalize();
        rotation.setFromUnitVectors(tangent(original), tangent(bent));
        for (let i = j * sides; i < (j + 1) * sides; i++) {
          vertex.fromBufferAttribute(p, i).sub(original[j]).applyQuaternion(rotation).add(bent[j]);
          p.setXYZ(i, vertex.x, vertex.y, vertex.z);
        }
      }
      for (let i = rows * sides; i < p.count; i++) {
        shape(vertex.fromBufferAttribute(p, i));
        p.setXYZ(i, vertex.x, vertex.y, vertex.z);
      }
      p.needsUpdate = true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    });
  }

  function build(id, ribbon, layers = {}) {
    const item = items.find(v => v.id === id) || items[0];
    const group = new T.Group();
    group.name = item.id;
    if (item.kind === '花器') ceramic(group, item);
    else {
      if (item.id !== 'snow-lace') cutStems(group);
      wrapping(group, item);
      bow(pivot(group, 'bow'), item.id);
      update(group, ribbon, layers);
    }
    return group;
  }
  function dispose(group) {
    const textures = new Set();
    group.traverse(obj => {
      if (!obj.isMesh) return;
      obj.geometry.dispose();
      if (obj.material.map) textures.add(obj.material.map);
      deformations.delete(obj);
      obj.material.dispose();
    });
    for (const texture of textures) texture.dispose();
  }

  window.vessels3D = { items, build, dispose, gather, parts, update };
})();
