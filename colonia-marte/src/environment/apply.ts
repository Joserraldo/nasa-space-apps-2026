import {
  BackSide, Color, DirectionalLight, Fog, HemisphereLight, Mesh, PCFSoftShadowMap,
  PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, Vector3,
  type Texture, type WebGLRenderer, type WebGLRenderTarget,
} from "three";
import type { createRendering } from "../core/rendering";
import { materials, paletteUniforms, terrainUniforms } from "../materials/shared";
import { paletteHex } from "../materials/palette";
import type { EnvironmentPreset } from "./presets";

const iblCache = new WeakMap<WebGLRenderer, Map<string, WebGLRenderTarget>>();

/** Release all cached PMREM render targets associated with a disposed renderer. */
export function disposeEnvironmentCache(renderer: WebGLRenderer): void {
  const perRenderer = iblCache.get(renderer);
  if (!perRenderer) return;
  for (const target of perRenderer.values()) target.dispose();
  perRenderer.clear();
  iblCache.delete(renderer);
}

/**
 * Build a lightweight procedural PMREM IBL reflection map tailored to the active preset so
 * brushed aerospace alloys, satin composite ceramic panels, and Fresnel glass catch real sky
 * and sun reflections (M_terrain sets envMapIntensity = 0 so the ground stays untouched).
 */
function getEnvironmentIBL(
  renderer: WebGLRenderer,
  preset: EnvironmentPreset,
  sunDir: Vector3,
): Texture | null {
  if (typeof renderer?.getContext !== "function") return null;
  let perRenderer = iblCache.get(renderer);
  if (!perRenderer) {
    perRenderer = new Map();
    iblCache.set(renderer, perRenderer);
  }
  const existing = perRenderer.get(preset.id);
  if (existing) return existing.texture;

  const isExterior = preset.context === "exterior";
  const envScene = new Scene();
  const sphere = new SphereGeometry(10, 24, 16);
  const zenithCol = isExterior
    ? new Color(paletteHex(preset.sky.zenith)).lerp(new Color("#7CA6D4"), 0.42)
    : new Color("#9AB6D8");
  const horizonCol = isExterior
    ? new Color(paletteHex(preset.sky.horizon)).lerp(new Color("#D6E4F2"), 0.25)
    : new Color("#DCE8F5");
  const groundCol = new Color(paletteHex(preset.light.ground));
  const sunCol = new Color(paletteHex(preset.light.sun)).multiplyScalar(isExterior ? 3.2 : 1.8);

  const domeMat = new ShaderMaterial({
    side: BackSide,
    uniforms: {
      uZenith: { value: zenithCol },
      uHorizon: { value: horizonCol },
      uGround: { value: groundCol },
      uSunDir: { value: sunDir.clone().normalize() },
      uSunCol: { value: sunCol },
      uIsExt: { value: isExterior ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunDir;
      uniform vec3 uSunCol;
      uniform float uIsExt;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 sky = mix(uHorizon, uZenith, pow(clamp(d.y, 0.0, 1.0), 0.55));
        // Crisp aerospace horizon sheen & sun specular strictly on exterior IBL (smooth diffuse dome indoors)
        float horizonBand = exp(-18.0 * abs(d.y - 0.14)) * 0.42 * uIsExt;
        sky += vec3(0.86, 0.92, 1.0) * horizonBand;
        vec3 col = d.y >= 0.0 ? sky : mix(uHorizon * 0.72, uGround, pow(clamp(-d.y, 0.0, 1.0), 0.5));
        float sunSpec = pow(max(dot(d, uSunDir), 0.0), 42.0) * uIsExt;
        col += uSunCol * sunSpec;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new Mesh(sphere, domeMat));

  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromScene(envScene, 0.02);
  pmrem.dispose();
  sphere.dispose();
  domeMat.dispose();

  perRenderer.set(preset.id, target);
  return target.texture;
}

/** Hot application reuses lights, materials and composer. It never changes the comparison camera. */
export function applyEnvironment(rendering: ReturnType<typeof createRendering>, preset: EnvironmentPreset) {
  const { scene, renderer, ao, bloom } = rendering;
  const sun = scene.children.find(n => n instanceof DirectionalLight) as DirectionalLight;
  const hemisphere = scene.children.find(n => n instanceof HemisphereLight) as HemisphereLight;
  sun.color.set(paletteHex(preset.light.sun)); sun.intensity = preset.light.intensity;
  const direction = new Vector3(-0.4, preset.light.height, -0.7).normalize();
  sun.position.copy(direction).multiplyScalar(100);
  const shadowSize = rendering.quality?.exteriorShadowSize ?? 2048;
  sun.castShadow = preset.shadows && shadowSize > 0;
  if (sun.shadow.mapSize.x !== shadowSize) {
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 });
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.05;
  hemisphere.color.set(paletteHex(preset.light.sky ?? preset.sky.horizon));
  hemisphere.groundColor.set(paletteHex(preset.light.ground)); hemisphere.intensity = preset.light.ambient;
  renderer.shadowMap.enabled = preset.shadows && shadowSize > 0; renderer.shadowMap.type = PCFSoftShadowMap;
  scene.fog = new Fog(paletteHex(preset.fog.color), preset.fog.near, preset.fog.far);
  scene.background = new Color(paletteHex(preset.sky.horizon));
  const envTex = getEnvironmentIBL(renderer, preset, direction);
  if (envTex) {
    scene.environment = envTex;
    scene.environmentIntensity = preset.context === "exterior" ? 0.82 : 0.34;
  }
  const uniforms = materials.M_sky.uniforms;
  uniforms.zenith.value.set(paletteHex(preset.sky.zenith));
  uniforms.horizon.value.set(paletteHex(preset.sky.horizon));
  uniforms.sunHalo.value.set(paletteHex(preset.sky.halo));
  uniforms.sunDirection.value.copy(direction); uniforms.haloSize.value = preset.sky.size;
  uniforms.stars.value = preset.sky.stars; uniforms.earth.value = preset.sky.earth;
  uniforms.atmosphereEvent.value = preset.id === "AMB-06" ? 1 : preset.id === "solar-alert" ? 2 : 0;
  terrainUniforms.sunDirection.value.copy(direction);
  paletteUniforms.exteriorDust.value = preset.context === "exterior" ? 1 : 0;
  renderer.toneMappingExposure = preset.post.exposure;
  bloom.intensity = preset.post.bloom; ao.configuration.intensity = preset.post.ao;
}
