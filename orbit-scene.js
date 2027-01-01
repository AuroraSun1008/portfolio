// The light rig stays still as the archive and its contents turn under it.
import * as T from './assets/sway/live/vendor/three/three.module.min.js';
import { dossier, crewPass } from './orbit-file.js';
import { keyPad, cameraKit } from './orbit-gear.js';
import { probe, passport } from './orbit-objects.js';

function studio() {
  const surface = document.createElement('canvas');
  surface.width = 512;
  surface.height = 256;
  const ctx = surface.getContext('2d');
  const backdrop = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [stop, color] of [
    [0, '#c2d8e0'],
    [0.45, '#536984'],
    [0.47, '#112840'],
    [0.6, '#2b3948'],
    [1, '#8396b1'],
  ]) {
    backdrop.addColorStop(stop, color);
  }
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#fffef7';
  ctx.fillRect(24, 36, 92, 88);
  ctx.fillRect(301, 24, 160, 56);
  ctx.fillRect(206, 59, 11, 126);
  ctx.fillRect(238, 129, 103, 12);
  ctx.fillStyle = '#81ffe7';
  ctx.fillRect(470, 69, 18, 96);
  const map = new T.CanvasTexture(surface);
  map.mapping = T.EquirectangularReflectionMapping;
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export async function createArchive(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
  camera.position.z = 2000;
  scene.environment = studio();
  scene.environmentIntensity = 0.68;
  scene.add(new T.HemisphereLight(0xffffff, 0x8293af, 1.55));
  function light(color, intensity, ...position) {
    const source = new T.DirectionalLight(color, intensity);
    source.position.set(...position);
    scene.add(source);
  }
  light(0xfff5e8, 2.11, -4, 7, 7);
  light(0x7affec, 2.95, 4, 3, -4);
  light(0x87adff, 1.1, -4, 1, -3);
  const photo = new Image();
  photo.src = './assets/aurora-photo-web.jpg';
  const [patch] = await Promise.all([
    new T.TextureLoader().loadAsync('./assets/archive/patch.webp'),
    photo.decode(),
    document.fonts.load('600 20px Figtree'),
  ]);
  patch.colorSpace = T.SRGBColorSpace;
  const folder = dossier(patch);
  const models = {
    cover: folder.model,
    profile: crewPass(photo, patch),
    focus: probe(),
    education: passport(),
    tools: keyPad(),
    life: cameraKit(),
  };
  models.life.userData.preview(photo);
  scene.add(...Object.values(models));
  return {
    resize(w, h) {
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 2250 / Math.max(w, h)));
      renderer.setSize(w, h, false);
    },
    showPhoto: models.life.userData.preview,
    draw(poses, unseal, spread, time, tilt, shutter = 0) {
      models.life.userData.shutter(shutter);
      for (const [name, mesh] of Object.entries(models)) {
        const pose = poses[name];
        mesh.visible = !!pose && pose.scale > 0.05;
        if (!mesh.visible) continue;
        const { x, y, z, scale, rx, ry, rz } = pose;
        mesh.position.set(x - camera.right, camera.top - y, z);
        mesh.scale.setScalar(scale);
        mesh.rotation.set(rx, ry, rz, 'YXZ');
      }
      folder.animate(unseal, spread, time, tilt);
      renderer.render(scene, camera);
    },
  };
}
