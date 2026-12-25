// Scroll-controlled villa construction animation.
// Needs three r170 (ES modules) resolvable as "three" and "three/addons/".
//
// Vendored from the Blender construction-animation package ("assets movable"). The only
// change: the default asset folder is the site's /villa/ instead of a URL built from
// import.meta.url, which the bundler would try to resolve as a file. The site passes
// assetBase and dracoPath itself (components/house/house-section.tsx).
// Future Nest: one addition, setActive() on the returned object; without it nothing changes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const HERE = '/villa/';

const DEFAULTS = {
  assetBase: HERE,                 // folder that holds villa.glb and villa_timeline.json
  dracoPath: 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/',
  version: '',                     // change it when villa.glb is replaced, so browsers drop their cached copy
  track: null,                     // tall element whose scroll range drives the animation (omit to call setProgress yourself)
  damping: 7,                      // higher = follows the scrollbar more tightly
  hold: 0.04,                      // last part of the scroll range that rests on the finished villa
  maxPixelRatio: 2,
  crop: true,                      // false shows the whole camera picture instead of the villa site only
  maxPixels: 3.4e6,                // cap on rendered pixels; lowers the pixel ratio on large canvases
  onProgress: null,                // (progress 0..1, stage {id,name,start,end}) => void
  onLoadProgress: null,            // (fraction 0..1) => void
};

// Day look while building, evening look once the villa is complete.
const LOOK = {
  interior: 0.48,                   // gain on the baked interior lighting
  exterior: 0.7,                   // gain on the baked garden, pool and LED lighting
  fittings: 0.25,                   // gain on the visible LED strips and lamps
  bloom: 0.16,
  day: { sun: 3.1, sunColor: new THREE.Color(1.0, 0.95, 0.88), env: 0.62, exposure: 1.0 },
  dusk: { sun: 1.2, sunColor: new THREE.Color(0.80, 0.86, 1.0), env: 0.34, exposure: 1.0 },
};
// The camera position, direction and motion are the ones stored in the GLB; nothing here moves it.
// CROP only picks which part of that picture the canvas shows: the villa site, without the spare table
// around it (tangent units around the camera axis; it holds the finished villa at every scroll position).
const CROP = { l: -0.267, r: 0.312, b: -0.2655, t: 0.2535 };
export const VILLA_ASPECT = (CROP.r - CROP.l) / (CROP.t - CROP.b);   // 1.116, the canvas shape the crop fits exactly
const DESIGN_ASPECT = 16 / 9;
const SUBJECT_WIDTH = 0.7;         // uncropped view: share of the 16:9 frame width kept visible on narrow screens

// Last pass: tone mapping and sRGB with the alpha channel kept, so the page shows through wherever
// there is no model. Colours arrive premultiplied; edges and glass are un-premultiplied before the
// curve, while light that bloom spreads over empty background is added to the page as it is.
const OUTPUT = {
  uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 } },
  vertexShader: `
    precision highp float;
    uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
    attribute vec3 position; attribute vec2 uv; varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: `
    precision highp float;
    uniform sampler2D tDiffuse;
    #include <tonemapping_pars_fragment>
    #include <colorspace_pars_fragment>
    varying vec2 vUv;
    vec3 display( vec3 c ) { return sRGBTransferOETF( vec4( clamp( NeutralToneMapping( c ), 0.0, 1.0 ), 1.0 ) ).rgb; }
    void main() {
      vec4 t = texture2D( tDiffuse, vUv );
      float a = clamp( t.a, 0.0, 1.0 );
      vec3 solid = display( t.rgb / max( a, 1e-4 ) ) * a;
      vec3 light = display( t.rgb );
      gl_FragColor = vec4( mix( light, solid, smoothstep( 0.0, 0.06, a ) ), a );
    }`,
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;

export async function createVillaScroll(container, options = {}) {
  const opt = { ...DEFAULTS, ...options };
  const base = opt.assetBase.endsWith('/') ? opt.assetBase : opt.assetBase + '/';
  const q = opt.version ? '?v=' + encodeURIComponent(opt.version) : '';
  const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);          // transparent: the page behind the canvas shows through
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  pmrem.dispose();

  const draco = new DRACOLoader().setDecoderPath(opt.dracoPath);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const [timeline, gltf] = await Promise.all([
    fetch(base + 'villa_timeline.json' + q).then((r) => r.json()),
    loader.loadAsync(base + 'villa.glb' + q, (e) => { if (opt.onLoadProgress && e.total) opt.onLoadProgress(e.loaded / e.total); }),
  ]);
  draco.dispose();
  scene.add(gltf.scene);

  // ---- camera (animated inside the GLB)
  const camera = gltf.cameras[0];
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  camera.near = 1; camera.far = 600;

  // ---- sun
  const sunDir = new THREE.Vector3(...timeline.sun).normalize();
  const sun = new THREE.DirectionalLight(0xffffff, LOOK.day.sun);
  sun.target.position.set(0, 2, 3);
  sun.position.copy(sun.target.position).addScaledVector(sunDir, 60);
  sun.castShadow = true;
  const sc = sun.shadow.camera;
  sc.left = -19; sc.right = 19; sc.top = 19; sc.bottom = -19; sc.near = 5; sc.far = 130;
  sun.shadow.mapSize.setScalar(mobile ? 2048 : 4096);
  sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.5;
  scene.add(sun, sun.target);

  // ---- materials and objects
  const lit = { SHELL: [], INT: [], LAND: [], PAPER: [] };   // materials carrying the baked maps
  const glow = [];                                            // light fittings
  const animated = [];
  let water = null;
  const seen = new Set();
  const ctrl = {};
  gltf.scene.traverse((o) => {
    if (o.name.startsWith('CTRL_')) ctrl[o.name.slice(5)] = o;
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    let cast = true;
    for (const m of mats) {
      const [name, group] = m.name.split('@');
      if (m.transparent || name === 'VM_paper' || name === 'VM_ink') cast = false;
      if (seen.has(m)) continue;
      seen.add(m);
      for (const t of [m.map, m.normalMap, m.emissiveMap, m.aoMap]) if (t) t.anisotropy = 16;
      if (group && lit[group]) { lit[group].push(m); m.emissive.set(1, 1, 1); }
      else if (['VM_led', 'VM_lamp', 'VM_poollight', 'VM_skylight'].includes(name)) {
        glow.push({ m, base: m.emissiveIntensity, key: name === 'VM_lamp' ? 'Int' : 'Ext' });
        cast = false;
      }
      if (name === 'VM_glass' || name === 'VM_railglass') { m.depthWrite = false; m.envMapIntensity = 1.6; m.roughness = 0.04; }
      if (name === 'VM_water') { water = m; m.depthWrite = false; m.envMapIntensity = 1.2; m.normalScale.set(0.15, 0.15); m.normalMap.wrapS = m.normalMap.wrapT = THREE.RepeatWrapping; }
      if (name === 'VM_roof' || name === 'VM_blackbox') m.envMapIntensity = 0.35;
    }
    o.castShadow = cast; o.receiveShadow = true;
  });

  const mixer = new THREE.AnimationMixer(gltf.scene);
  const clip = gltf.animations[0];
  mixer.clipAction(clip).play();
  for (const tr of clip.tracks) {
    if (!tr.name.endsWith('.scale')) continue;
    const n = THREE.PropertyBinding.parseTrackName(tr.name).nodeName;
    const o = gltf.scene.getObjectByProperty('uuid', n) || gltf.scene.getObjectByName(n);
    if (o) animated.push(o);
  }
  const duration = timeline.frames / timeline.fps;

  // ---- post
  const size = new THREE.Vector2();
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: mobile ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.0, 0.35, 1.4);
  composer.addPass(bloom);
  // Bloom adds light only: it must not add opacity, or the glow would darken the page behind the canvas.
  Object.assign(bloom.blendMaterial, {
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
  const output = new ShaderPass(new THREE.RawShaderMaterial({ ...OUTPUT, uniforms: THREE.UniformsUtils.clone(OUTPUT.uniforms) }));
  composer.addPass(output);

  let dirty = true;
  let manual = 0, shown = -1, applied = -1, stage = null, disposed = false, raf = 0, last = performance.now(), ripple = 0;
  let active = true;                // Future Nest: see setActive
  function resize() {
    const w = Math.max(1, container.clientWidth), h = Math.max(1, container.clientHeight);
    const pr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : opt.maxPixelRatio, Math.sqrt(opt.maxPixels / (w * h)));
    renderer.setPixelRatio(pr); renderer.setSize(w, h, false);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    const aspect = w / h;
    camera.aspect = aspect;
    if (opt.crop) {
      const cx = (CROP.l + CROP.r) / 2, cy = (CROP.b + CROP.t) / 2, n = camera.near;
      let hx = (CROP.r - CROP.l) / 2, hy = (CROP.t - CROP.b) / 2;
      if (hx / hy > aspect) hy = hx / aspect; else hx = hy * aspect;   // another canvas shape shows more, never less
      camera.projectionMatrix.makePerspective((cx - hx) * n, (cx + hx) * n, (cy + hy) * n, (cy - hy) * n, n, camera.far);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    } else {
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(tanV, (tanV * DESIGN_ASPECT * SUBJECT_WIDTH) / aspect)));
      camera.updateProjectionMatrix();
    }
    dirty = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(container);
  resize();

  // ---- progress
  function wanted() {
    if (!opt.track) return manual;
    const r = opt.track.getBoundingClientRect();
    const span = r.height - window.innerHeight;
    return span > 0 ? clamp01(-r.top / span) : 0;
  }
  function apply(p) {
    const t = clamp01(p / (1 - opt.hold)) * duration;
    mixer.setTime(Math.min(t, duration - 1e-4));
    for (const o of animated) o.visible = Math.abs(o.scale.x * o.scale.y * o.scale.z) > 1e-6;
    const c = (k) => (ctrl[k] ? clamp01(ctrl[k].position.x) : 1);
    const int = c('Int'), ext = c('Ext'), dusk = c('Dusk'), es = timeline.emissiveScale;
    const ei = es * int * LOOK.interior, ee = es * ext * LOOK.exterior;
    for (const m of lit.SHELL) { m.aoMapIntensity = c('AOShell'); m.emissiveIntensity = ei; }
    for (const m of lit.INT) m.emissiveIntensity = ei;
    for (const m of lit.LAND) m.emissiveIntensity = ee;
    for (const m of lit.PAPER) { m.aoMapIntensity = c('AOSite'); m.emissiveIntensity = ee; }
    for (const g of glow) g.m.emissiveIntensity = g.base * LOOK.fittings * (g.key === 'Int' ? int : ext);
    sun.intensity = lerp(LOOK.day.sun, LOOK.dusk.sun, dusk);
    sun.color.lerpColors(LOOK.day.sunColor, LOOK.dusk.sunColor, dusk);
    scene.environmentIntensity = lerp(LOOK.day.env, LOOK.dusk.env, dusk);
    output.uniforms.toneMappingExposure.value = lerp(LOOK.day.exposure, LOOK.dusk.exposure, dusk);
    bloom.strength = LOOK.bloom * Math.max(int, ext);
    renderer.shadowMap.needsUpdate = true;
    const frame = (t / duration) * timeline.frames;
    const s = timeline.stages.find((q) => frame < q.end) || timeline.stages[timeline.stages.length - 1];
    if (opt.onProgress && (s !== stage || Math.abs(p - applied) > 1e-4)) opt.onProgress(p, s);
    stage = s; applied = p;
  }
  function tick(now) {
    if (disposed) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const w = wanted();
    if (shown < 0) shown = w;
    else {
      shown += (w - shown) * (1 - Math.exp(-opt.damping * dt));
      if (Math.abs(w - shown) < 2e-5) shown = w;
    }
    if (shown !== applied) { apply(shown); dirty = true; }
    ripple += dt;
    if (water && stage && stage.id >= 7 && (dirty || ripple > 1 / 30)) {   // idle water ripples at 30 fps
      water.normalMap.offset.x += ripple * 0.012; water.normalMap.offset.y += ripple * 0.007; ripple = 0; dirty = true;
    }
    if (ripple > 1) ripple = 0;
    if (dirty) { composer.render(); dirty = false; }
  }
  raf = requestAnimationFrame(tick);

  return {
    renderer, scene, camera, timeline, look: LOOK, bloomPass: bloom, water,
    getProgress: () => shown,
    setProgress(p, immediate = false) { manual = clamp01(p); if (immediate) shown = manual; },
    refresh() { applied = -1; dirty = true; },
    // Future Nest: the page stops the loop while the section is far off screen, so the finished
    // villa's water does not keep the graphics card busy under the rest of the site. On by default.
    setActive(on) {
      if (disposed || !!on === active) return;
      active = !!on;
      cancelAnimationFrame(raf);
      if (active) { last = performance.now(); raf = requestAnimationFrame(tick); }
    },
    render() { composer.render(); },
    dispose() {
      disposed = true; cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); } } });
      scene.environment.dispose(); target.dispose(); composer.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}
