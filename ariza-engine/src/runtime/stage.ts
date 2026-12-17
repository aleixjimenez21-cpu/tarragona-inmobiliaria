import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const W = 1080, H = 1920;

export class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 80);
  key: THREE.DirectionalLight;
  fill: THREE.HemisphereLight;
  rim: THREE.DirectionalLight;
  canvas: HTMLCanvasElement;

  constructor(scale = 1) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = W * scale;
    this.canvas.height = H * scale;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W * scale, H * scale, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;

    this.fill = new THREE.HemisphereLight('#ffeedd', '#5a4636', 0.55);
    this.scene.add(this.fill);

    this.key = new THREE.DirectionalLight('#ffd9a8', 3.3);
    this.key.position.set(3.5, 6, 4);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.camera.left = -5;
    this.key.shadow.camera.right = 5;
    this.key.shadow.camera.top = 5;
    this.key.shadow.camera.bottom = -5;
    this.key.shadow.camera.near = 0.5;
    this.key.shadow.camera.far = 25;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 4;
    this.scene.add(this.key);
    this.scene.add(this.key.target);

    this.rim = new THREE.DirectionalLight('#9cc4ff', 2.2);
    this.rim.position.set(-4, 4, -5);
    this.scene.add(this.rim);
  }

  // ── Postproducción "cine de animación": oclusión ambiental, profundidad de campo, bloom suave
  composer?: EffectComposer;
  ao?: GTAOPass;
  bokeh?: BokehPass;
  bloom?: UnrealBloomPass;
  focus = 3;
  dof = 1;

  enablePost(opts: { ao?: boolean; dof?: boolean; bloom?: boolean } = {}) {
    const rt = new THREE.WebGLRenderTarget(this.canvas.width, this.canvas.height, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(this.renderer, rt);
    c.setPixelRatio(1);
    c.setSize(this.canvas.width, this.canvas.height);
    c.addPass(new RenderPass(this.scene, this.camera));
    if (opts.ao !== false) {
      this.ao = new GTAOPass(this.scene, this.camera, Math.round(this.canvas.width / 2), Math.round(this.canvas.height / 2));
      this.ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 12 });
      this.ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      this.ao.blendIntensity = 0.85;
      c.addPass(this.ao);
    }
    if (opts.dof !== false) {
      this.bokeh = new BokehPass(this.scene, this.camera, { focus: 3, aperture: 0.0035, maxblur: 0.006 });
      c.addPass(this.bokeh);
    }
    if (opts.bloom === true) {
      this.bloom = new UnrealBloomPass(new THREE.Vector2(this.canvas.width / 2, this.canvas.height / 2), 0.12, 0.45, 0.96);
      c.addPass(this.bloom);
    }
    c.addPass(new OutputPass());
    this.composer = c;
  }

  render() {
    if (!this.composer) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    if (this.bokeh) {
      const u = (this.bokeh as any).uniforms;
      u.focus.value = this.focus;
      // más desenfoque en planos cerrados, casi nada en generales
      u.aperture.value = 0.0035 * this.dof * Math.min(1.6, 2.2 / Math.max(0.6, this.focus));
    }
    this.composer.render();
  }
}
