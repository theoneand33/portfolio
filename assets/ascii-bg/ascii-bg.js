// ascii-bg: a 3D model of the site's ring mark, turning on scroll and hover, drawn through an ASCII shader.
// The scene renders into a target one texel per character cell; a fullscreen pass then reads each cell's
// brightness and draws the matching glyph from an atlas baked in the page's mono font.
import * as THREE from 'three';
import { scrollSpin } from './scroll-spin.js';

// no horizontal marks (- = _), which join into stripes along a row
const RAMP = ' .:;+*o#%@';
const CELL_H = 14;            // CSS px per character row
const CELL_W = CELL_H * 0.6;  // monospace advance

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// the ring mark (kit/system.css .mark[data-mark="ring"]): outer radius 10, hole 4.5, extruded and bevelled
function ringModel() {
  const shape = new THREE.Shape().absarc(0, 0, 10, 0, Math.PI * 2, false);
  shape.holes.push(new THREE.Path().absarc(0, 0, 4.5, 0, Math.PI * 2, true));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 3.2, curveSegments: 96, bevelEnabled: true, bevelThickness: 1.1, bevelSize: 1.1, bevelSegments: 8,
  });
  geo.center();
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.1 }));
}

async function glyphAtlas(font) {
  await document.fonts.load(`64px ${font}`).catch(() => {});
  // one atlas cell per glyph, the same shape as a screen cell
  const size = 64, w = Math.round(size * CELL_W / CELL_H), c = document.createElement('canvas');
  c.width = w * RAMP.length; c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.font = `${size * 0.9}px ${font}`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  [...RAMP].forEach((ch, i) => g.fillText(ch, i * w + w / 2, size / 2 + size * 0.04));
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  return tex;
}

const vert = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const frag = `
  precision highp float;
  uniform sampler2D uScene, uGlyphs;
  uniform vec2 uCells;
  uniform float uCount;
  uniform vec3 uInk, uAccent;
  varying vec2 vUv;
  void main() {
    vec2 cell = floor(vUv * uCells);
    vec3 c = texture2D(uScene, (cell + 0.5) / uCells).rgb;
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    float idx = floor(clamp(lum, 0.0, 0.999) * uCount);
    vec2 inCell = fract(vUv * uCells);
    float mask = texture2D(uGlyphs, vec2((idx + inCell.x) / uCount, inCell.y)).r;
    vec3 col = mix(uInk, uAccent, smoothstep(0.78, 0.95, lum));
    // full strength here; ascii-bg.css dims the canvas behind the text
    float a = mask * mix(0.45, 1.0, lum);
    gl_FragColor = vec4(col * a, a);
  }`;

export async function mount(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' }); }
  catch { canvas.remove(); return; }
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 200);
  camera.position.set(0, 0, 60);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(-15, 20, 40);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.8);
  rim.position.set(25, -10, -20);
  scene.add(rim);

  const pivot = new THREE.Group();
  pivot.rotation.set(0.35, 0, -0.2);
  const model = ringModel();
  pivot.add(model);
  scene.add(pivot);

  const target = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const mono = css('--font-mono');
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, premultipliedAlpha: true,
    uniforms: {
      uScene: { value: target.texture }, uGlyphs: { value: await glyphAtlas(mono) },
      uCells: { value: new THREE.Vector2() },
      uCount: { value: RAMP.length },
      uInk: { value: new THREE.Color(css('--ink')) },
      uAccent: { value: new THREE.Color(css('--accent')) },
    },
  }));
  const post = new THREE.Scene();
  post.add(quad);
  const postCam = new THREE.Camera();

  // the ring fills the canvas box, whatever CSS makes it: the whole viewport or one element
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    const cols = Math.ceil(w / CELL_W), rows = Math.ceil(h / CELL_H);
    target.setSize(cols, rows);
    quad.material.uniforms.uCells.value.set(cols, rows);
    camera.aspect = w / h;
    // the ring is centred in its box; a narrow box pulls the camera back so it still fits across
    camera.position.z = 52 / Math.min(1, (w / h) * 1.3);
    camera.updateProjectionMatrix();
  }

  function draw(angle, extra = 0) {
    model.rotation.y = angle + extra;
    model.rotation.x = Math.sin(angle * 0.6) * 0.25;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(post, postCam);
    // ascii-bg.css fades the canvas in on this class
    canvas.classList.add('is-drawn');
  }

  scrollSpin({ canvas, camera, model, resize, draw });
}
