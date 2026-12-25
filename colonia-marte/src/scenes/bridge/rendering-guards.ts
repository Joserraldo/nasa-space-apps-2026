import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PCFSoftShadowMap,
  SpotLight,
  type Material,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { applyQualityToSceneLights } from "../../core/graphics-quality";
import type { createRendering } from "../../core/rendering";

/** Batch all static bridge meshes by material + shadow flags into ~35 GPU draw calls. */
export function batchStaticBridgeMeshes(source: Group): Group {
  source.updateMatrixWorld(true);
  const buckets = new Map<
    string,
    { mat: Material; cast: boolean; receive: boolean; geos: BufferGeometry[] }
  >();
  const matIds = new Map<Material, number>();
  let nextMatId = 1;
  const originals: BufferGeometry[] = [];

  source.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    if (Array.isArray(node.material)) return;
    const mat = node.material;
    let mid = matIds.get(mat);
    if (mid === undefined) {
      mid = nextMatId++;
      matIds.set(mat, mid);
    }
    const key = `${mid}_${node.castShadow ? 1 : 0}_${node.receiveShadow ? 1 : 0}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { mat, cast: node.castShadow, receive: node.receiveShadow, geos: [] };
      buckets.set(key, bucket);
    }

    originals.push(node.geometry);
    const cloned = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
    cloned.applyMatrix4(node.matrixWorld);

    if (!cloned.attributes.normal) cloned.computeVertexNormals();
    const posCount = cloned.attributes.position.count;
    if (!cloned.attributes.uv) {
      cloned.setAttribute("uv", new BufferAttribute(new Float32Array(posCount * 2), 2));
    }
    for (const attrName of Object.keys(cloned.attributes)) {
      if (attrName !== "position" && attrName !== "normal" && attrName !== "uv") {
        cloned.deleteAttribute(attrName);
      }
    }
    bucket.geos.push(cloned);
  });

  const batched = new Group();
  batched.name = "bespoke_nw15_bridge_batched";

  for (const { mat, cast, receive, geos } of buckets.values()) {
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    const mesh = new Mesh(merged, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    batched.add(mesh);
  }

  for (const geo of new Set(originals)) geo.dispose();
  return batched;
}

interface N8aoInternalPass {
  autoDetectTransparency?: boolean;
  effectShaderQuad?: { material?: { fragmentShader?: string; needsUpdate?: boolean } };
  standardCompositerMaterial?: { fragmentShader?: string; needsUpdate?: boolean };
  neuralCompositerMaterial?: { fragmentShader?: string; needsUpdate?: boolean } | null;
  effectCompositerQuad?: { material?: { fragmentShader?: string; needsUpdate?: boolean } };
  configureAOPass?: (...args: unknown[]) => unknown;
  configureEffectCompositer?: (...args: unknown[]) => unknown;
}

interface BloomInternalEffect {
  luminancePass?: { fullscreenMaterial?: { fragmentShader?: string; needsUpdate?: boolean } };
}

const hardenedPasses = new WeakSet<object>();

function patchN8aoAoShader(mat?: { fragmentShader?: string; needsUpdate?: boolean } | null): void {
  if (!mat?.fragmentShader || mat.fragmentShader.includes("/* BRIDGE_NAN_GUARD */")) return;
  let fs = mat.fragmentShader;
  fs = fs.replace(
    "return normalize(cross(dpdx, dpdy));",
    "vec3 _cn = cross(dpdx, dpdy); return dot(_cn, _cn) > 1e-12 ? normalize(_cn) : vec3(0.0, 0.0, 1.0);",
  );
  fs = fs.replace("if (dot(helperVec, normal) > 0.99)", "if (abs(dot(helperVec, normal)) > 0.99)");
  fs = fs.replace(
    "distanceFalloffToUse / (abs(distSample - distWorld))",
    "distanceFalloffToUse / max(abs(distSample - distWorld), 1e-4)",
  );
  mat.fragmentShader = "/* BRIDGE_NAN_GUARD */\n" + fs;
  mat.needsUpdate = true;
}

function patchN8aoCompositerShader(mat?: { fragmentShader?: string; needsUpdate?: boolean } | null): void {
  if (!mat?.fragmentShader || mat.fragmentShader.includes("/* BRIDGE_NAN_GUARD */")) return;
  let fs = mat.fragmentShader;
  fs = fs.replace(
    "vec4 sceneTexel = texture2D(sceneDiffuse, vUv);",
    [
      "vec4 sceneTexel = texture2D(sceneDiffuse, vUv);",
      "sceneTexel.r = (sceneTexel.r >= 0.0 && sceneTexel.r <= 65000.0) ? min(sceneTexel.r, 64.0) : 0.0;",
      "sceneTexel.g = (sceneTexel.g >= 0.0 && sceneTexel.g <= 65000.0) ? min(sceneTexel.g, 64.0) : 0.0;",
      "sceneTexel.b = (sceneTexel.b >= 0.0 && sceneTexel.b <= 65000.0) ? min(sceneTexel.b, 64.0) : 0.0;",
    ].join("\n"),
  );
  fs = fs.replace(
    "float finalAo = pow(texel.r, intensity);",
    "float _safeAo = (texel.r >= 0.0005 && texel.r <= 1.0) ? texel.r : ((texel.r >= 0.0 && texel.r < 0.0005) ? 0.0005 : 1.0);\nfloat finalAo = pow(_safeAo, intensity);",
  );
  mat.fragmentShader = "/* BRIDGE_NAN_GUARD */\n" + fs;
  mat.needsUpdate = true;
}

/** Prevent grazing-normal NaNs from poisoning the HalfFloatType Bloom mipmapBlur pyramid into black frames. */
function hardenN8aoAndBloomAgainstNaN(
  ao: ReturnType<typeof createRendering>["ao"],
  bloom: ReturnType<typeof createRendering>["bloom"],
): void {
  const aoInt = ao as unknown as N8aoInternalPass;
  patchN8aoAoShader(aoInt.effectShaderQuad?.material);
  patchN8aoCompositerShader(aoInt.standardCompositerMaterial);
  patchN8aoCompositerShader(aoInt.neuralCompositerMaterial);
  patchN8aoCompositerShader(aoInt.effectCompositerQuad?.material);

  if (!hardenedPasses.has(ao)) {
    hardenedPasses.add(ao);
    if (typeof aoInt.configureAOPass === "function") {
      const origConfigureAo = aoInt.configureAOPass.bind(ao);
      aoInt.configureAOPass = (...args: unknown[]) => {
        const res = origConfigureAo(...args);
        patchN8aoAoShader(aoInt.effectShaderQuad?.material);
        return res;
      };
    }
    if (typeof aoInt.configureEffectCompositer === "function") {
      const origConfigureComp = aoInt.configureEffectCompositer.bind(ao);
      aoInt.configureEffectCompositer = (...args: unknown[]) => {
        const res = origConfigureComp(...args);
        patchN8aoCompositerShader(aoInt.standardCompositerMaterial);
        patchN8aoCompositerShader(aoInt.neuralCompositerMaterial);
        patchN8aoCompositerShader(aoInt.effectCompositerQuad?.material);
        return res;
      };
    }
  }

  const bloomInt = bloom as unknown as BloomInternalEffect;
  const lumMat = bloomInt.luminancePass?.fullscreenMaterial;
  if (lumMat?.fragmentShader && !lumMat.fragmentShader.includes("/* BRIDGE_NAN_GUARD */")) {
    lumMat.fragmentShader = "/* BRIDGE_NAN_GUARD */\n" + lumMat.fragmentShader.replace(
      "vec4 texel=texture2D(inputBuffer,vUv);",
      [
        "vec4 texel=texture2D(inputBuffer,vUv);",
        "texel.r=(texel.r>=0.0&&texel.r<=65000.0)?min(texel.r,64.0):0.0;",
        "texel.g=(texel.g>=0.0&&texel.g<=65000.0)?min(texel.g,64.0):0.0;",
        "texel.b=(texel.b>=0.0&&texel.b<=65000.0)?min(texel.b,64.0):0.0;",
      ].join("\n"),
    );
    lumMat.needsUpdate = true;
  }
}

/** Balanced aerospace studio calibration with adaptive 3-tier hardware GPU budget. */
export function applyBespokeBridgeCalibration(rendering: ReturnType<typeof createRendering>): void {
  const { renderer, scene, ao, bloom, quality } = rendering;

  renderer.shadowMap.enabled = quality.interiorShadowSize > 0;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  if (typeof devicePixelRatio === "number") {
    rendering.applyPixelRatio(Math.min(devicePixelRatio, quality.maxPixelRatio));
  }

  scene.background = new Color("#03060d");
  scene.fog = null;
  scene.environmentIntensity = quality.tier === "low" ? 0.68 : 0.56;

  const globalSun = scene.children.find((n): n is DirectionalLight => n instanceof DirectionalLight);
  if (globalSun) {
    globalSun.intensity = 0.0;
    globalSun.castShadow = false;
  }
  const globalHemi = scene.children.find((n): n is HemisphereLight => n instanceof HemisphereLight);
  if (globalHemi) {
    globalHemi.userData.__baseIntensity = quality.tier === "low" ? 0.24 : 0.14;
    globalHemi.intensity = globalHemi.userData.__baseIntensity as number;
  }

  applyQualityToSceneLights(scene, quality);
  renderer.shadowMap.needsUpdate = true;

  renderer.toneMappingExposure = 0.92;
  if (!quality.enableAO) {
    ao.enabled = false;
  } else {
    ao.enabled = true;
    ao.setQualityMode("Performance");
    ao.configuration.halfRes = true;
    (ao as unknown as N8aoInternalPass).autoDetectTransparency = false;
    ao.configuration.transparencyAware = false;
    ao.configuration.intensity = 1.45;
    ao.configuration.aoRadius = 0.38;
  }
  bloom.intensity = quality.enableBloom ? (quality.tier === "medium" ? 0.10 : 0.15) : 0;
  bloom.mipmapBlurPass.radius = quality.tier === "medium" ? 0.18 : 0.22;
  hardenN8aoAndBloomAgainstNaN(ao, bloom);
}
