import { Group, Mesh, MeshStandardMaterial, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export type ArtemisSuitVariant = "orange" | "tan";

const SUIT_URLS: Record<ArtemisSuitVariant, string> = {
  orange: "/models/props/artemis-ocss-suit.glb",
  tan: "/models/props/artemis-tan-suit.glb",
};

const cachedPromises = new Map<ArtemisSuitVariant, Promise<Group>>();

function loadArtemisSuitTemplate(variant: ArtemisSuitVariant): Promise<Group> {
  let promise = cachedPromises.get(variant);
  if (!promise) {
    promise = new GLTFLoader().loadAsync(SUIT_URLS[variant]).then((gltf) => {
      const root = gltf.scene;
      root.name = `artemis_${variant}_suit_template`;
      root.traverse((obj: Object3D) => {
        if (!(obj instanceof Mesh)) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m instanceof MeshStandardMaterial) {
            m.envMapIntensity = m.name.includes("Visor") ? 1.45 : 0.90;
            m.needsUpdate = true;
          }
        }
      });
      return root;
    });
    cachedPromises.set(variant, promise);
  }
  return promise;
}

export interface ArtemisSuitMountOptions {
  /** Flight-suit color variant matching real NASA ACES/OCSS orange or desert-tan Mars suits. */
  variant?: ArtemisSuitVariant;
  /** Uniform scale multiplier (default 1.0 => 1.80 m tall). */
  scale?: number;
  /** Optional cancellation flag flipped true on room dispose before load finishes. */
  isDisposed?: () => boolean;
}

/**
 * Mount a full-volume NASA ACES/OCSS International-Orange or Desert-Tan Mars Flight Suit GLB
 * into an unbatched holder. Reuses cached templates across rooms and safely no-ops in Node.
 */
export function mountArtemisOcssSuit(holder: Group, options?: ArtemisSuitMountOptions): void {
  if (typeof window === "undefined" || typeof fetch === "undefined") return;
  const variant = options?.variant ?? "orange";
  const scale = options?.scale ?? 1.0;

  void loadArtemisSuitTemplate(variant)
    .then((template) => {
      if (options?.isDisposed?.()) return;
      const clone = template.clone(true);
      clone.scale.setScalar(scale);
      holder.add(clone);
    })
    .catch(() => {
      // Silent fallback if static asset host is unavailable (e.g., isolated test runner)
    });
}
