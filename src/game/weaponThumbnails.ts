import * as THREE from 'three';

const THUMB_W = 224;
const THUMB_H = 112;

export class WeaponThumbnailRenderer {
  private rt: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private imgData: ImageData;
  private pixelBuf: Uint8Array;
  private box = new THREE.Box3();
  private center = new THREE.Vector3();
  private size = new THREE.Vector3();
  private viewDir = new THREE.Vector3(0.95, 0.21, -0.22).normalize();
  private savedClearColor = new THREE.Color();

  constructor(environment: THREE.Texture | null) {
    this.rt = new THREE.WebGLRenderTarget(THUMB_W, THUMB_H, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      colorSpace: THREE.SRGBColorSpace,
      depthBuffer: true,
    });

    this.scene = new THREE.Scene();
    this.scene.environment = environment;

    const hemi = new THREE.HemisphereLight(0xf0f6ff, 0x3b354d, 1.35);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e6, 2.4);
    key.position.set(2.4, 3.0, 1.0);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 1.05);
    rim.position.set(-1.6, 1.2, -2.2);
    this.scene.add(rim);

    this.camera = new THREE.PerspectiveCamera(26, THUMB_W / THUMB_H, 0.01, 20);

    this.canvas = document.createElement('canvas');
    this.canvas.width = THUMB_W;
    this.canvas.height = THUMB_H;
    this.ctx = this.canvas.getContext('2d')!;
    this.imgData = this.ctx.createImageData(THUMB_W, THUMB_H);
    this.pixelBuf = new Uint8Array(THUMB_W * THUMB_H * 4);
  }

  public capture(renderer: THREE.WebGLRenderer, root: THREE.Object3D): string {
    const savedParent = root.parent;
    const savedPos = root.position.clone();
    const savedQuat = root.quaternion.clone();
    const savedScale = root.scale.clone();
    const savedVisible = root.visible;

    const prevTarget = renderer.getRenderTarget();
    renderer.getClearColor(this.savedClearColor);
    const prevClearAlpha = renderer.getClearAlpha();
    const prevShadowEnabled = renderer.shadowMap.enabled;

    try {
      this.scene.add(root);
      root.position.set(0, 0, 0);
      root.quaternion.identity();
      root.scale.set(1, 1, 1);
      root.visible = true;
      root.updateMatrixWorld(true);

      this.box.setFromObject(root);
      this.box.getCenter(this.center);
      this.box.getSize(this.size);

      const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
      const tanHalfFov = Math.tan(fovRad * 0.5);
      const projW = Math.hypot(this.size.z * 0.96, this.size.x * 0.28);
      const projH = Math.max(0.06, this.size.y);
      const distV = (projH * 0.5) / tanHalfFov;
      const distH = (projW * 0.5) / (tanHalfFov * this.camera.aspect);
      const dist = Math.max(0.22, Math.max(distV, distH) * 1.15);

      this.camera.position.copy(this.center).addScaledVector(this.viewDir, dist);
      this.camera.lookAt(this.center);
      this.camera.updateMatrixWorld(true);

      renderer.shadowMap.enabled = false;
      renderer.setRenderTarget(this.rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear(true, true, true);
      renderer.render(this.scene, this.camera);

      renderer.readRenderTargetPixels(this.rt, 0, 0, THUMB_W, THUMB_H, this.pixelBuf);

      const dst = this.imgData.data;
      const stride = THUMB_W * 4;
      for (let y = 0; y < THUMB_H; y++) {
        const srcRow = (THUMB_H - 1 - y) * stride;
        const dstRow = y * stride;
        for (let x = 0; x < stride; x += 4) {
          dst[dstRow + x] = this.pixelBuf[srcRow + x];
          dst[dstRow + x + 1] = this.pixelBuf[srcRow + x + 1];
          dst[dstRow + x + 2] = this.pixelBuf[srcRow + x + 2];
          dst[dstRow + x + 3] = this.pixelBuf[srcRow + x + 3];
        }
      }
      this.ctx.putImageData(this.imgData, 0, 0);
      return this.canvas.toDataURL('image/png');
    } finally {
      this.scene.remove(root);
      if (savedParent) {
        savedParent.add(root);
      }
      root.position.copy(savedPos);
      root.quaternion.copy(savedQuat);
      root.scale.copy(savedScale);
      root.visible = savedVisible;
      root.updateMatrixWorld(true);

      renderer.setRenderTarget(prevTarget);
      renderer.setClearColor(this.savedClearColor, prevClearAlpha);
      renderer.shadowMap.enabled = prevShadowEnabled;
    }
  }

  public dispose(): void {
    this.rt.dispose();
  }
}
