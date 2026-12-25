// Cut a copy of the decoded track. The deck keeps the original AudioBuffer.
let currentEditor;

function waveFile(buffer, first, end, gain, fadeIn, fadeOut, name) {
  const count = end - first, rate = buffer.sampleRate;
  const channels = Array.from({length: Math.min(buffer.numberOfChannels, 2)}, (_, i) => buffer.getChannelData(i));
  const stride = channels.length * 2;
  const data = new DataView(new ArrayBuffer(44 + count * stride));
  const tag = (offset, word) => [...word].forEach((c, i) => data.setUint8(offset + i, c.charCodeAt(0)));
  const u32 = (offset, n) => data.setUint32(offset, n, true);
  const u16 = (offset, n) => data.setUint16(offset, n, true);
  tag(0, 'RIFF'); u32(4, data.byteLength - 8); tag(8, 'WAVE');
  tag(12, 'fmt '); u32(16, 16); u16(20, 1); u16(22, channels.length);
  u32(24, rate); u32(28, rate * stride); u16(32, stride); u16(34, 16);
  tag(36, 'data'); u32(40, count * stride);
  let cursor = 44;
  for (let i = 0; i < count; i++) {
    const level = gain * (i < fadeIn ? i / fadeIn : i >= count - fadeOut ? (count - i - 1) / fadeOut : 1);
    for (const samples of channels) {
      const y = Math.max(-1, Math.min(1, samples[first + i] * level));
      data.setInt16(cursor, Math.round(y * (y < 0 ? 32768 : 32767)), true);
      cursor += 2;
    }
  }
  return new File([data.buffer], name + '.wav', {type:'audio/wav'});
}

// Peak envelope for both channels. Moving either handle doesn't rescan the track.
function envelope(buffer) {
  const bars = new Float32Array(Math.min(720, buffer.length));
  for (let channel = 0; channel < Math.min(2, buffer.numberOfChannels); channel++) {
    const samples = buffer.getChannelData(channel);
    let pos = 0;
    for (let i = 0; i < bars.length; i++) {
      const last = Math.floor((i + 1) * samples.length / bars.length);
      let peak = bars[i];
      for (; pos < last; pos++) peak = Math.max(peak, Math.abs(samples[pos]));
      bars[i] = peak;
    }
  }
  return bars;
}

export function editClip({buffer, context, title, zh, onApply, onClose}) {
  if (currentEditor?.open) return currentEditor;
  currentEditor?.onclose?.();
  const dialog = currentEditor = document.createElement('dialog');
  const t = (en, cn) => zh ? cn : en;
  const rate = buffer.sampleRate, length = buffer.length;
  const minSize = Math.min(length, Math.ceil(rate * .05));
  const secs = n => Number((n / rate).toFixed(3));
  const seconds = t('s','秒');
  const labels = [t('Start','起点'),t('End','终点')];
  const bars = envelope(buffer);
  let start = 0, end = length, source, level, seek, frame, request = 0;
  dialog.className = 'sw-cut';
  dialog.lang = zh ? 'zh-CN' : 'en';
  dialog.setAttribute('aria-labelledby','sw-cut-title');
  dialog.innerHTML = `
    <div class="sc-head">
      <div><h2 id="sw-cut-title">${t('Edit audio','编辑音频')}</h2><p></p></div>
      <button class="sc-close" aria-label="${t('Close','关闭')}"><svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg></button>
    </div>
    <div class="sc-wave">
      <canvas aria-hidden="true"></canvas>
      <div class="sc-selection"></div><i hidden></i>
      ${labels.map(s=>`<div class="sc-edge" role="slider" tabindex="0" aria-label="${s}"></div>`).join('')}
    </div>
    <div class="sc-times">
      ${labels.map(s=>`<label>${s} <span><input type="number" step="any" inputmode="decimal" aria-label="${s} (${seconds})"> ${seconds}</span></label>`).join('')}
    </div>
    <label class="sc-volume">${t('Gain','增益')}<input type="range" min="-18" max="6" step=".5" value="0"><output></output></label>
    <div class="sc-fades">
      <label><input type="checkbox">${t('Fade in','淡入')}</label>
      <label><input type="checkbox">${t('Fade out','淡出')}</label>
      <output></output>
    </div>
    <p class="sc-status" role="status" hidden></p>
    <div class="sc-actions">
      <button class="sc-play"></button>
      <button class="sc-download" aria-label="${t('Download WAV','下载 WAV')}"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg> WAV</button>
      <button class="sc-use">${t('Use clip','使用片段')}</button>
    </div>`;
  const el = s => dialog.querySelector(s);
  const fields = [...dialog.querySelectorAll('.sc-times input')];
  const edges = [...dialog.querySelectorAll('.sc-edge')];
  const [fadeIn,fadeOut] = dialog.querySelectorAll('.sc-fades input');
  const gain = el('.sc-volume input'), wave = el('.sc-wave'), canvas = el('canvas');
  const cursor = el('.sc-wave i'), play = el('.sc-play'), status = el('.sc-status');
  el('.sc-head p').textContent = title;
  const volume = () => 10 ** (+gain.value / 20);
  const fade = box => box.checked ? Math.min(Math.floor(rate / 4), Math.floor((end - start) / 2)) : 0;
  function draw() {
    const ctx = canvas.getContext('2d');
    const scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = wave.clientWidth * scale;
    canvas.height = wave.clientHeight * scale;
    const w = canvas.width, h = canvas.height, n = Math.min(bars.length, Math.ceil(w / (scale * 3)));
    const left = fade(fadeIn), right = fade(fadeOut), v = volume();
    for (let i = 0; i < n; i++) {
      const pos = length * (i + .5) / n;
      const selected = pos >= start && pos < end;
      const range = bars.subarray(Math.floor(i * bars.length / n), Math.floor((i + 1) * bars.length / n));
      const env = selected ? Math.min(1, left ? (pos-start)/left : 1, right ? (end-pos)/right : 1) * v : 1;
      const a = Math.max(scale * .9, Math.min(1, Math.max(...range) * env) * h * .47);
      ctx.fillStyle = selected ? '#fff' : '#ffffff52';
      ctx.fillRect(i * w/n, h/2-a, w/n*.64, 2*a);
    }
  }
  function stop() {
    request++;
    cancelAnimationFrame(frame);
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
      level.disconnect();
      source = null;
    }
    cursor.hidden = true;
    play.textContent = t('Preview','试听');
    play.setAttribute('aria-pressed', 'false');
  }
  dialog.stopPreview = stop;
  function update() {
    stop();
    status.hidden = true;
    wave.style.setProperty('--cut-left', start/length*100 + '%');
    wave.style.setProperty('--cut-right', end/length*100 + '%');
    fields.forEach((field,i) => {
      field.min = secs(i ? start + minSize : 0);
      field.max = secs(i ? length : end - minSize);
      field.value = secs(i ? end : start);
      const edge = edges[i];
      edge.setAttribute('aria-valuemin',field.min);
      edge.setAttribute('aria-valuemax',field.max);
      edge.setAttribute('aria-valuenow',field.value);
      edge.setAttribute('aria-valuetext',field.value+' '+seconds);
    });
    gain.style.setProperty('--pct',(+gain.value+18)/24*100 + '%');
    el('.sc-volume output').textContent = (gain.value > 0 ? '+' : '')+gain.value+' dB';
    el('.sc-fades output').textContent = ((end-start)/rate).toFixed(2)+' '+seconds;
    draw();
  }
  function adjust(i,n) {
    if (Number.isFinite(n)) {
      if (i) end = Math.min(length, Math.max(start + minSize, Math.round(n)));
      else start = Math.max(0, Math.min(end - minSize, Math.round(n)));
    }
    update();
  }
  fields.forEach((field,i) => {
    field.onblur = () => {
      if (field.valueAsNumber !== secs(i ? end : start)) adjust(i,field.valueAsNumber*rate);
    };
    field.onkeydown = e => { if (e.key === 'Enter') field.blur(); };
    edges[i].onkeydown = e => {
      const jump = (e.shiftKey ? 1 : .05) * rate;
      const n = i ? end : start;
      const value = {ArrowLeft:n-jump,ArrowRight:n+jump,ArrowUp:n+jump,ArrowDown:n-jump,Home:0,End:length}[e.key];
      if (value !== undefined) { e.preventDefault(); adjust(i,value); }
    };
  });
  let drag;
  const at = e => (e.clientX-wave.getBoundingClientRect().left)/wave.clientWidth * length;
  wave.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    const n = at(e), i = Number(n > (start+end)/2);
    const handle = edges.includes(e.target);
    drag = {id:e.pointerId, i, offset: handle ? (i ? end : start)-n : 0};
    wave.setPointerCapture(e.pointerId);
    edges[i].focus({preventScroll:true});
    if (!handle) adjust(i,n);
  };
  wave.onpointermove = e => { if (drag?.id === e.pointerId) adjust(drag.i,at(e)+drag.offset); };
  wave.onlostpointercapture = wave.onpointercancel = () => { drag = null; };
  gain.oninput = fadeIn.onchange = fadeOut.onchange = update;
  function error() {
    status.textContent = t('Try a shorter selection or reload the track.','请缩短片段，或重新载入音频。');
    status.hidden = false;
  }
  play.onclick = async () => {
    if (source) return stop();
    const token = ++request;
    try {
      await context.resume();
      if (!dialog.open || token !== request) return;
      source = context.createBufferSource();
      source.buffer = buffer;
      level = context.createGain();
      source.connect(level).connect(context.destination);
      const when = context.currentTime, until = when+(end-start)/rate, value = volume();
      level.gain.setValueAtTime(fadeIn.checked ? 0 : value,when);
      if (fadeIn.checked) level.gain.linearRampToValueAtTime(value,when+fade(fadeIn)/rate);
      if (fadeOut.checked) {
        level.gain.setValueAtTime(value,until-fade(fadeOut)/rate);
        level.gain.linearRampToValueAtTime(0,until);
      }
      source.onended = stop;
      source.start(when,start/rate,(end-start)/rate);
      play.textContent = t('Stop','停止');
      play.setAttribute('aria-pressed','true');
      cursor.hidden = false;
      function animate() {
        const n = Math.min(end,start+(context.currentTime-when)*rate);
        cursor.style.left = n/length*100+'%';
        frame = requestAnimationFrame(animate);
      }
      animate();
    } catch { stop(); error(); }
  };
  function save(apply) {
    stop();
    let file;
    try {
      const name = title.replace(/[\\/:*?"<>|]/g,' ').slice(0,80)+' · '+t('Clip','片段');
      file = waveFile(buffer, start, end, volume(), fade(fadeIn), fade(fadeOut), name);
    } catch { error(); return; }
    if (apply) {
      close();
      onApply(file);
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href),30000);
    }
  }
  el('.sc-download').onclick = () => save(false);
  el('.sc-use').onclick = () => save(true);
  const observer = new ResizeObserver(draw);
  const pauseHidden = () => { if (document.hidden) stop(); };
  function cleanup() {
    if (currentEditor !== dialog) return;
    currentEditor = null;
    stop();
    observer.disconnect();
    document.removeEventListener('visibilitychange',pauseHidden);
    window.removeEventListener('pagehide',stop);
    dialog.remove();
    onClose?.();
  }
  function close() { dialog.close(); cleanup(); }
  dialog.onclose = cleanup;
  dialog.oncancel = e => { e.preventDefault(); close(); };
  el('.sc-close').onclick = close;
  dialog.onkeydown = dialog.onkeyup = e => e.stopPropagation();
  document.addEventListener('visibilitychange',pauseHidden);
  window.addEventListener('pagehide', stop);
  document.body.append(dialog);
  dialog.showModal();
  observer.observe(wave);
  update();
  return dialog;
}
