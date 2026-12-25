import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  Points,
  PointsMaterial,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Texture,
} from "three";

export interface BridgeSpaceEnvironment {
  group: Group;
  update: (dt: number) => void;
  dispose: () => void;
}

export interface BridgeSpaceOptions {
  center?: [number, number, number];
  marsPosition?: [number, number, number];
  marsRadius?: number;
  sunDir?: [number, number, number];
}

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Crisp pinpoint radial star sprite (zero square blocks). */
function createStarSpriteTexture(tracked: Texture[]): CanvasTexture {
  const S = 32;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grad.addColorStop(0.0, "rgba(255,255,255,1.0)");
  grad.addColorStop(0.18, "rgba(255,255,255,0.86)");
  grad.addColorStop(0.45, "rgba(210,228,255,0.16)");
  grad.addColorStop(1.0, "rgba(210,228,255,0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, S, S);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  tracked.push(tex);
  return tex;
}

/** Deep-space dark cosmos sky dome with ultra-subtle Milky Way band (radius 140 m). */
function createDeepSpaceDomeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {},
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z
        );
      }
      void main() {
        vec3 d = normalize(vDir);
        float plane = abs(dot(d, normalize(vec3(0.28, 0.86, 0.42))));
        float band = exp(-plane * 7.5);
        float dust = noise(d * 6.0) * 0.55 + noise(d * 14.0) * 0.45;
        vec3 deepSpace = vec3(0.004, 0.008, 0.017);
        vec3 nebula = vec3(0.028, 0.044, 0.078) * band * (0.4 + dust * 0.7);
        gl_FragColor = vec4(deepSpace + nebula, 1.0);
      }
    `,
  });
}

/**
 * Photorealistic real-NASA Mars planetary shader using actual NASA Viking imagery (`/nasa/mars.jpg`).
 * Computes smooth spherical limb curvature, realistic orbital twilight terminator, and razor-soft
 * sunlit Rayleigh dust-limb scatter INSIDE the planet disc itself — ZERO detached floating outline ring!
 */
function createRealNasaMarsMaterial(marsTex: Texture, sunDir2D: [number, number]): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uMap: { value: marsTex },
      uSun2D: { value: new Vector3(sunDir2D[0], sunDir2D[1], 0.55).normalize() },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uSun2D;
      varying vec2 vUv;

      void main() {
        // Centered disc coordinates in [-1, 1]; real planet disc fills r <= 0.92 with subtle atmospheric edge up to 0.985
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 0.995) discard;

        // Map photo cleanly inside r <= 0.925 (avoids any black edge pixels from Viking photo border)
        float planetR = 0.92;
        float rNorm = min(r / planetR, 1.0);

        // True 3D spherical normal on the visible hemisphere (epsilon-clamped to guarantee zero NaN in pow/normalize)
        float z = sqrt(max(0.0, 1.0 - rNorm * rNorm));
        float zSafe = max(0.0005, z);
        vec3 N = normalize(vec3(p / planetR, zSafe));
        vec3 L = normalize(uSun2D);
        float ndl = dot(N, L);

        // Sample actual NASA Viking photograph slightly inset so dark outer edge pixels never bleed in
        vec2 photoUv = 0.5 + (p / planetR) * 0.478;
        vec3 albedo = texture2D(uMap, clamp(photoUv, 0.01, 0.99)).rgb;

        // Realistic physical orbital terminator (rich sunlit Valles Marineris + realistic dark night crescent)
        float lit = smoothstep(-0.22, 0.72, ndl);
        float limbDark = pow(zSafe, 0.28);
        vec3 surface = albedo * (0.018 + lit * 1.16) * (0.68 + 0.32 * limbDark);

        // Soft physical sunlit Rayleigh atmospheric edge (strictly sunlit side ONLY; pure multiply -> zero pow(0) NaN!)
        float sunMask = smoothstep(0.05, 0.65, ndl);
        float omz = clamp(1.0 - z, 0.0, 1.0);
        float omz2 = omz * omz;
        float innerHaze = omz2 * omz2 * sunMask * 0.36;
        surface += vec3(0.92, 0.58, 0.36) * innerHaze;

        // Smooth antialiased planetary limb with zero halo on the dark terminator side
        float discAlpha = 1.0 - smoothstep(planetR - 0.016, planetR + 0.004, r);
        float outerGlow = exp(-max(0.0, (r - planetR) * 42.0)) * smoothstep(planetR - 0.012, planetR + 0.004, r)
          * sunMask * 0.24;

        vec3 glowCol = vec3(0.92, 0.56, 0.34) * sunMask;
        vec3 finalCol = clamp(mix(glowCol, surface, discAlpha), vec3(0.0), vec3(4.0));
        float finalAlpha = clamp(max(discAlpha, outerGlow), 0.0, 1.0);
        if (finalAlpha < 0.006) discard;

        gl_FragColor = vec4(finalCol, finalAlpha);
      }
    `,
  });
}

/**
 * Real deep-space environment visible through spacecraft windows with true 3D parallax:
 * - Authentic NASA Viking Mars photograph with seamless physical limb lighting (zero detached border ring!)
 * - 2,200 crisp spectral 3D parallax stars (single Points draw call!) + subtle deep cosmos dome
 * - Zero fake clipping asteroids
 */
export function buildBridgeSpaceEnvironment(options?: BridgeSpaceOptions): BridgeSpaceEnvironment {
  const group = new Group();
  group.name = "bridge_real_3d_space";

  const trackedTextures: Texture[] = [];
  const trackedGeos: BufferGeometry[] = [];
  const trackedMats: (ShaderMaterial | PointsMaterial)[] = [];

  const [cx, cy, cz] = options?.center ?? [6.0, 1.5, 4.0];
  const [mx, my, mz] = options?.marsPosition ?? [7.2, 2.35, -34.0];
  const marsR = options?.marsRadius ?? 8.6;

  // 1. Deep cosmos sky dome
  const domeGeo = new SphereGeometry(140, 28, 18);
  const domeMat = createDeepSpaceDomeMaterial();
  trackedGeos.push(domeGeo);
  trackedMats.push(domeMat);
  const dome = new Mesh(domeGeo, domeMat);
  dome.position.set(cx, cy, cz);
  dome.renderOrder = -20;
  group.add(dome);

  // 2. Crisp spectral 3D parallax starfield (2,200 stars, 1 draw call)
  const rng = seededRng(2026);
  const starCount = 2200;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const palette = [
    new Color("#cadcff"),
    new Color("#f4f8ff"),
    new Color("#ffffff"),
    new Color("#fff0d4"),
    new Color("#ffd1a4"),
  ];

  for (let i = 0; i < starCount; i++) {
    const u = rng();
    const v = rng();
    const theta = u * Math.PI * 2;
    const cosPhi = 2 * v - 1;
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
    const r = 56 + rng() * 64;
    positions[i * 3] = cx + r * sinPhi * Math.cos(theta);
    positions[i * 3 + 1] = cy + r * cosPhi;
    positions[i * 3 + 2] = cz + r * sinPhi * Math.sin(theta);

    const col = palette[Math.floor(rng() * palette.length)]!;
    const brightness = 0.28 + Math.pow(rng(), 2.4) * 0.72;
    colors[i * 3] = col.r * brightness;
    colors[i * 3 + 1] = col.g * brightness;
    colors[i * 3 + 2] = col.b * brightness;
  }

  const starGeo = new BufferGeometry();
  starGeo.setAttribute("position", new BufferAttribute(positions, 3));
  starGeo.setAttribute("color", new BufferAttribute(colors, 3));
  trackedGeos.push(starGeo);

  const starSprite = createStarSpriteTexture(trackedTextures);
  const starMat = new PointsMaterial({
    size: 0.62,
    map: starSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    sizeAttenuation: true,
    blending: AdditiveBlending,
  });
  trackedMats.push(starMat);
  const stars = new Points(starGeo, starMat);
  stars.name = "bridge_3d_parallax_stars";
  stars.renderOrder = -15;
  group.add(stars);

  // 3. Real NASA Viking Mars globe facing room center cleanly with zero detached halo ring!
  const marsTex = new TextureLoader().load("/nasa/mars.jpg");
  marsTex.colorSpace = SRGBColorSpace;
  marsTex.minFilter = LinearMipmapLinearFilter;
  marsTex.magFilter = LinearFilter;
  marsTex.anisotropy = 4;
  trackedTextures.push(marsTex);

  const marsGeo = new CircleGeometry(marsR * 1.09, 64);
  const marsMat = createRealNasaMarsMaterial(marsTex, [-0.58, 0.34]);
  trackedGeos.push(marsGeo);
  trackedMats.push(marsMat);

  const marsDisc = new Mesh(marsGeo, marsMat);
  marsDisc.position.set(mx, my, mz);
  marsDisc.lookAt(cx, cy, cz);
  marsDisc.renderOrder = -10;
  group.add(marsDisc);

  const update = (_dt: number) => {
    // Calm, steady, realistic space view — zero jarring artificial asteroid pop-ins or distracting drift!
  };

  const dispose = () => {
    trackedGeos.forEach(g => g.dispose());
    trackedMats.forEach(m => m.dispose());
    trackedTextures.forEach(t => t.dispose());
  };

  return { group, update, dispose };
}
