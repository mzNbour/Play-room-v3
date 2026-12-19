import * as THREE from 'three';
import alpineMossUrl from '../assets/images/tex_alpine_moss_ground_1797662216836.jpg';
import asphaltCrackedUrl from '../assets/images/tex_asphalt_cracked_1797662216788.jpg';
import concreteWeatheredUrl from '../assets/images/tex_concrete_weathered_1797662214086.jpg';
import corrugatedMetalUrl from '../assets/images/tex_corrugated_metal_1797662216771.jpg';
import desertAdobeUrl from '../assets/images/tex_desert_adobe_sand_1797662215371.jpg';
import graniteBrickUrl from '../assets/images/tex_granite_brick_masonry_1797662218441.jpg';

export type AiTextureKey =
  | 'concrete'
  | 'asphalt'
  | 'adobe'
  | 'corrugated'
  | 'moss'
  | 'masonry';

const TEXTURE_URLS: Record<AiTextureKey, string> = {
  concrete: concreteWeatheredUrl,
  asphalt: asphaltCrackedUrl,
  adobe: desertAdobeUrl,
  corrugated: corrugatedMetalUrl,
  moss: alpineMossUrl,
  masonry: graniteBrickUrl,
};

interface DerivedPbrBundle {
  albedoCanvas: HTMLCanvasElement;
  normalCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
}

interface CacheEntry {
  status: 'loading' | 'ready' | 'error';
  bundle?: DerivedPbrBundle;
  waiters: Array<(bundle: DerivedPbrBundle) => void>;
}

const cache = new Map<AiTextureKey, CacheEntry>();

// 1024px gives 4x sharper surface micro-detail & normal crispness on walls and floors up close
const DERIVED_SIZE = 1024;

function buildDerivedPbr(img: HTMLImageElement): DerivedPbrBundle {
  const size = Math.min(
    DERIVED_SIZE,
    img.naturalWidth || DERIVED_SIZE,
    img.naturalHeight || DERIVED_SIZE
  );
  const w = Math.max(256, size);
  const h = w;

  // 1. Copy albedo onto normalized canvas for fast mipmapping & pixel analysis
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const actx = albedoCanvas.getContext('2d', { willReadFrequently: true })!;
  actx.drawImage(img, 0, 0, w, h);

  const aImg = actx.getImageData(0, 0, w, h);
  const srcData = aImg.data;
  const luma = new Float32Array(w * h);
  let sum = 0;
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const y = (0.299 * srcData[o] + 0.587 * srcData[o + 1] + 0.114 * srcData[o + 2]) / 255;
    luma[i] = y;
    sum += y;
  }
  const mean = sum / (w * h);

  // 2. Multi-scale seamless Sobel tangent-space normal map (fine grain + broader architectural relief)
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = w;
  normalCanvas.height = h;
  const nctx = normalCanvas.getContext('2d')!;
  const nImg = nctx.createImageData(w, h);
  const nData = nImg.data;

  // 3. Spatially varying roughness map (crevices matte, raised worn edges subtly crisper)
  const roughnessCanvas = document.createElement('canvas');
  roughnessCanvas.width = w;
  roughnessCanvas.height = h;
  const rctx = roughnessCanvas.getContext('2d')!;
  const rImg = rctx.createImageData(w, h);
  const rData = rImg.data;

  const fineStrength = 3.2;
  const macroStrength = 2.1;
  const at = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return luma[wy * w + wx];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const o = idx * 4;

      // Fine 1px Sobel kernel
      const tl1 = at(x - 1, y - 1);
      const t1 = at(x, y - 1);
      const tr1 = at(x + 1, y - 1);
      const l1 = at(x - 1, y);
      const r1 = at(x + 1, y);
      const bl1 = at(x - 1, y + 1);
      const b1 = at(x, y + 1);
      const br1 = at(x + 1, y + 1);

      const dx1 = (tr1 + 2 * r1 + br1 - (tl1 + 2 * l1 + bl1)) * fineStrength;
      const dy1 = (bl1 + 2 * b1 + br1 - (tl1 + 2 * t1 + tr1)) * fineStrength;

      // Broader 3px Sobel kernel for mortar joints, slab seams & corrugated ribs
      const tl3 = at(x - 3, y - 3);
      const t3 = at(x, y - 3);
      const tr3 = at(x + 3, y - 3);
      const l3 = at(x - 3, y);
      const r3 = at(x + 3, y);
      const bl3 = at(x - 3, y + 3);
      const b3 = at(x, y + 3);
      const br3 = at(x + 3, y + 3);

      const dx3 = (tr3 + 2 * r3 + br3 - (tl3 + 2 * l3 + bl3)) * macroStrength;
      const dy3 = (bl3 + 2 * b3 + br3 - (tl3 + 2 * t3 + tr3)) * macroStrength;

      const dx = dx1 + dx3;
      const dy = dy1 + dy3;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      nData[o] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      nData[o + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      nData[o + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      nData[o + 3] = 255;

      // Local crevice ambient occlusion: compare pixel luminance against 3px neighborhood
      const localAvg = (tl3 + t3 + tr3 + l3 + r3 + bl3 + b3 + br3) * 0.125;
      const crevice = THREE.MathUtils.clamp((localAvg - luma[idx]) * 2.2, 0, 0.24);
      if (crevice > 0.004) {
        const aoMult = 1 - crevice;
        srcData[o] = Math.round(srcData[o] * aoMult);
        srcData[o + 1] = Math.round(srcData[o + 1] * aoMult);
        srcData[o + 2] = Math.round(srcData[o + 2] * aoMult);
      }

      // Spatially varying roughness: crevices/mortar dead-matte, raised ridges slightly crisper
      const delta = luma[idx] - mean;
      const roughVal = THREE.MathUtils.clamp(0.84 - delta * 0.85 + crevice * 0.55, 0.38, 0.99);
      const byte = Math.round(roughVal * 255);
      rData[o] = byte;
      rData[o + 1] = byte;
      rData[o + 2] = byte;
      rData[o + 3] = 255;
    }
  }

  actx.putImageData(aImg, 0, 0);
  nctx.putImageData(nImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  return { albedoCanvas, normalCanvas, roughnessCanvas };
}

function loadBundle(key: AiTextureKey, cb: (bundle: DerivedPbrBundle) => void): void {
  const existing = cache.get(key);
  if (existing) {
    if (existing.status === 'ready' && existing.bundle) {
      cb(existing.bundle);
    } else if (existing.status === 'loading') {
      existing.waiters.push(cb);
    }
    return;
  }

  const entry: CacheEntry = { status: 'loading', waiters: [cb] };
  cache.set(key, entry);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  img.onload = () => {
    try {
      const bundle = buildDerivedPbr(img);
      entry.status = 'ready';
      entry.bundle = bundle;
      const list = entry.waiters.splice(0, entry.waiters.length);
      for (const fn of list) fn(bundle);
    } catch {
      entry.status = 'error';
      entry.waiters.length = 0;
    }
  };
  img.onerror = () => {
    entry.status = 'error';
    entry.waiters.length = 0;
  };
  img.src = TEXTURE_URLS[key];
}

function makeConfiguredTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Adds world-space macro anti-tiling variation and grounded wall-base contact AO grime
 * directly to a MeshStandardMaterial shader without adding any extra geometry.
 */
function attachWorldWeatheringShader(
  mat: THREE.MeshStandardMaterial,
  contactAo: boolean,
  macroStrength: number
): void {
  if (mat.userData.aiWeatheringShaderAttached) return;
  mat.userData.aiWeatheringShaderAttached = true;

  const cacheTag = `ai-world-v2-${contactAo ? 'ao1' : 'ao0'}-${Math.round(macroStrength * 100)}`;
  mat.customProgramCacheKey = () => cacheTag;

  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vAiWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vec4 aiWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  aiWp = instanceMatrix * aiWp;
#endif
aiWp = modelMatrix * aiWp;
vAiWorldPos = aiWp.xyz;`
      );

    const macroLit = macroStrength.toFixed(3);
    const contactBlock = contactAo
      ? `
  float aiWallFactor = 1.0 - smoothstep(0.55, 0.90, abs(normalize(cross(dFdx(vAiWorldPos), dFdy(vAiWorldPos))).y));
  float aiBaseAo = 1.0 - (1.0 - smoothstep(0.0, 1.35, max(vAiWorldPos.y, 0.0))) * 0.22 * aiWallFactor;
  diffuseColor.rgb *= aiBaseAo;`
      : '';

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vAiWorldPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  // Multi-octave low-frequency world-space weathering breaks up visible tiling on large surfaces
  float aiM1 = sin(vAiWorldPos.x * 0.11 + vAiWorldPos.z * 0.09) * cos(vAiWorldPos.z * 0.13 - vAiWorldPos.x * 0.07);
  float aiM2 = sin(vAiWorldPos.x * 0.31 - vAiWorldPos.y * 0.19 + vAiWorldPos.z * 0.27);
  float aiMacro = 1.0 + (aiM1 * 0.65 + aiM2 * 0.35) * ${macroLit};
  diffuseColor.rgb *= aiMacro;${contactBlock}
}`
      );
  };
  mat.needsUpdate = true;
}

export interface ApplyAiSurfaceOptions {
  repeatX?: number;
  repeatY?: number;
  normalScale?: number;
  maxAnisotropy?: number;
  /** Keep existing procedural albedo map (e.g. painted markings/signs) and add only AI normal + roughness maps. */
  keepExistingMap?: boolean;
  /** Optional tint applied once the AI albedo texture binds. */
  tintColor?: number;
  /** Optional roughness scalar (multiplies roughnessMap; set ~1.0 to use generated roughness range directly). */
  roughness?: number;
  /** Optional metalness override. */
  metalness?: number;
  /** Real-world tile width/height in meters. When provided, applyWorldSpaceMapUVs() re-projects Box/Plane UVs uniformly so textures never stretch across long walls or large floors. */
  worldTileMeters?: number;
  /** Subtle grounded contact darkening near ground level on vertical wall surfaces. Defaults to true. */
  contactAo?: boolean;
  /** Low-frequency anti-tiling weathering amplitude (0..0.25). Defaults to 0.09. */
  macroVariation?: number;
  /** Track newly created texture wrappers so the owning stage disposes their GPU handles cleanly. */
  trackTex?: (t: THREE.Texture) => void;
}

/**
 * Enhances a MeshStandardMaterial with a Vite-bundled AI seamless PBR texture,
 * 1024px multi-scale tangent-space normalMap, crevice-baked AO, roughnessMap,
 * and world-space anti-tiling / wall-base contact AO shader.
 */
export function applyAiSurface(
  mat: THREE.MeshStandardMaterial,
  key: AiTextureKey,
  opts: ApplyAiSurfaceOptions = {}
): void {
  const repeatX = opts.repeatX ?? mat.map?.repeat.x ?? 2;
  const repeatY = opts.repeatY ?? mat.map?.repeat.y ?? 2;
  const maxAnisotropy = opts.maxAnisotropy ?? mat.map?.anisotropy ?? 4;
  const normalScale = opts.normalScale ?? 1.0;
  const contactAo = opts.contactAo ?? !opts.keepExistingMap;
  const macroVariation = opts.macroVariation ?? 0.09;

  if (opts.worldTileMeters && !opts.keepExistingMap) {
    mat.userData.aiWorldTileMeters = opts.worldTileMeters;
  }

  attachWorldWeatheringShader(mat, contactAo, macroVariation);

  loadBundle(key, (bundle) => {
    const useUnitRepeat = Boolean(mat.userData.aiUvNormalized);
    const rx = useUnitRepeat ? 1 : repeatX;
    const ry = useUnitRepeat ? 1 : repeatY;

    if (!opts.keepExistingMap) {
      const albedo = makeConfiguredTexture(
        bundle.albedoCanvas,
        true,
        rx,
        ry,
        maxAnisotropy
      );
      mat.map = albedo;
      opts.trackTex?.(albedo);
      if (opts.tintColor !== undefined) {
        mat.color.setHex(opts.tintColor);
      }
    }

    const normal = makeConfiguredTexture(
      bundle.normalCanvas,
      false,
      rx,
      ry,
      maxAnisotropy
    );
    const rough = makeConfiguredTexture(
      bundle.roughnessCanvas,
      false,
      rx,
      ry,
      maxAnisotropy
    );
    mat.normalMap = normal;
    mat.normalScale = new THREE.Vector2(normalScale, normalScale);
    mat.roughnessMap = rough;
    opts.trackTex?.(normal);
    opts.trackTex?.(rough);

    if (opts.roughness !== undefined) {
      mat.roughness = opts.roughness;
    }
    if (opts.metalness !== undefined) {
      mat.metalness = opts.metalness;
    }
    mat.needsUpdate = true;
  });
}

const _worldScale = new THREE.Vector3();

/**
 * Re-projects UV coordinates on static BoxGeometry and PlaneGeometry meshes whose materials
 * opt into `worldTileMeters`, guaranteeing identical real-world texture density across
 * narrow pillars, long walls, wide floors, and tall buildings with zero stretching.
 */
export function applyWorldSpaceMapUVs(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);

  const candidates: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    tile: number;
  }> = [];
  const refCounts = new Map<THREE.BufferGeometry, number>();

  root.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const geo = mesh.geometry;
    if (!(geo instanceof THREE.BoxGeometry) && !(geo instanceof THREE.PlaneGeometry)) return;
    const mat = mesh.material;
    if (Array.isArray(mat) || !(mat instanceof THREE.MeshStandardMaterial)) return;
    const tile = mat.userData.aiWorldTileMeters as number | undefined;
    if (!tile || tile <= 0) return;

    candidates.push({ mesh, mat, tile });
    refCounts.set(geo, (refCounts.get(geo) ?? 0) + 1);
  });

  const normalizedMats = new Set<THREE.MeshStandardMaterial>();
  const mutatedGeos = new Set<THREE.BufferGeometry>();

  for (const { mesh, mat, tile } of candidates) {
    let geo = mesh.geometry;
    const count = refCounts.get(geo) ?? 1;
    if (count > 1 || mutatedGeos.has(geo)) {
      geo = geo.clone();
      mesh.geometry = geo;
    }
    mutatedGeos.add(geo);

    mesh.getWorldScale(_worldScale);
    const sx = Math.abs(_worldScale.x) || 1;
    const sy = Math.abs(_worldScale.y) || 1;
    const sz = Math.abs(_worldScale.z) || 1;

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const nrm = geo.attributes.normal as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    if (!pos || !nrm || !uv) continue;

    if (geo instanceof THREE.BoxGeometry || geo instanceof THREE.PlaneGeometry) {
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i) * sx;
        const py = pos.getY(i) * sy;
        const pz = pos.getZ(i) * sz;
        const nx = Math.abs(nrm.getX(i));
        const ny = Math.abs(nrm.getY(i));
        if (ny > 0.5) {
          // Top / bottom horizontal faces & rotateX(-PI/2) floor planes
          uv.setXY(i, px / tile, pz / tile);
        } else if (nx > 0.5) {
          // Left / right vertical faces: V always runs straight up along world Y
          uv.setXY(i, pz / tile, py / tile);
        } else {
          // Front / back vertical faces: V always runs straight up along world Y
          uv.setXY(i, px / tile, py / tile);
        }
      }
      uv.needsUpdate = true;
    }

    normalizedMats.add(mat);
  }

  for (const mat of normalizedMats) {
    mat.userData.aiUvNormalized = true;
    if (mat.map) mat.map.repeat.set(1, 1);
    if (mat.normalMap) mat.normalMap.repeat.set(1, 1);
    if (mat.roughnessMap) mat.roughnessMap.repeat.set(1, 1);
  }
}

/** Eagerly start decoding all 6 AI PBR texture packs during app boot. */
export function preloadAllAiStageTextures(): void {
  (Object.keys(TEXTURE_URLS) as AiTextureKey[]).forEach((key) => {
    loadBundle(key, () => {});
  });
}
