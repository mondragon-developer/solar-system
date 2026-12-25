/**
 * Scene renderer — the WebGL context, scene, camera and starfield.
 *
 * Migrated from the engine's inline renderer class. Uses a logarithmic depth
 * buffer so the vast astronomical distances and close-up surface geometry can
 * share one depth range without z-fighting, ACES tone mapping, and sRGB output.
 *
 * Public surface (unchanged from the engine): `.scene`, `.camera`, `render()`,
 * `resize()`.
 */
import * as THREE from 'three';

export class SceneRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      logarithmicDepthBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.002, 4e7);
    this.scene.add(new THREE.AmbientLight(9415372, 0.28));

    addEventListener('resize', () => this.resize());
    this.resize();
    this._starfield();
  }

  resize(): void {
    this.renderer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  /** A distant sphere of 3,500 points so the sky is never empty. */
  private _starfield(): void {
    const pos = new Float32Array(10500);
    for (let i = 0; i < 3500; i++) {
      const z = 2 * Math.random() - 1;
      const theta = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - z * z);
      const dist = 16e6 + 1e6 * Math.random();
      pos.set([r * Math.cos(theta) * dist, z * dist, r * Math.sin(theta) * dist], 3 * i);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.scene.add(
      new THREE.Points(
        geo,
        new THREE.PointsMaterial({
          color: 12439786,
          size: 1.35,
          sizeAttenuation: false,
          transparent: true,
          opacity: 0.85,
        })
      )
    );
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
