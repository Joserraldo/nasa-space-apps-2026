/** Hands that never jump: whatever a scene asks of them from one picture to the next, they leave, travel and arrive at the pace of an arm. */
import { Matrix4, Quaternion, Vector3 } from "three";
import type { Caminante, Mano } from "../personas/andar";
import { orientar } from "../personas/esqueleto";

/** Seconds to take hold or to let go; metres each second a hand travels at most; radians each second it turns. */
const TOMA = .36, VIAJA = 2.6, GIRA = 9;
const LADOS = ["D", "I"] as const;

function lleva(de: Vector3, a: Vector3, paso: number): void { const d = de.distanceTo(a); if (d <= paso) de.copy(a); else de.lerp(a, paso / d); }
const _x = new Vector3(), _y = new Vector3(), _z = new Vector3(), _m = new Matrix4(), _de = new Quaternion(), _a = new Quaternion();
/** Fingers and thumb are one thing: the hand turns whole, by the short way. */
function marco(dedos: Vector3, pulgar: Vector3, q: Quaternion): Quaternion { _y.copy(dedos).normalize(); _x.copy(pulgar).addScaledVector(_y, -pulgar.dot(_y)); if (_x.lengthSq() < 1e-6) _x.set(_y.z, _y.x, _y.y).addScaledVector(_y, -(_y.z * _y.x + _y.x * _y.y + _y.y * _y.z)); _x.normalize(); _z.crossVectors(_x, _y); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }
function gira(antes: Mano, quiere: Mano, paso: number): void {
  marco(antes.dedos, antes.pulgar, _de); marco(quiere.dedos, quiere.pulgar, _a); if (_de.angleTo(_a) <= paso) return;
  _de.rotateTowards(_a, paso); quiere.dedos.set(0, 1, 0).applyQuaternion(_de); quiere.pulgar.set(1, 0, 0).applyQuaternion(_de);
}

export class ManosSuaves {
  /** What each hand was last told, in the frame of her body. */
  private readonly va: Record<"D" | "I", Mano | null> = { D: null, I: null };
  constructor(private readonly q: Pick<Caminante, "manos" | "palmas">) {}
  /** She has been put somewhere else: nothing to go on from. */
  olvida(): void { this.va.D = this.va.I = null; }
  /** Every frame, after the scene has said where the hands go and before the body moves. */
  paso(dt: number): void {
    for (const l of LADOS) {
      const antes = this.va[l], pedida = this.q.manos[l], quiere = pedida === antes ? null : pedida;
      // Nothing asked any more: the hand lets go of what it had, little by little.
      if (!quiere) { if (antes) { antes.peso = (antes.peso ?? 1) - dt / TOMA; if (antes.peso <= 0) this.va[l] = null; } this.q.manos[l] = this.va[l]; continue; }
      const meta = quiere.peso ?? 1, habia = antes?.peso ?? 0; quiere.peso = habia + Math.min(dt / TOMA, Math.max(-dt / TOMA, meta - habia));
      if (antes && habia > .02) {
        gira(antes, quiere, GIRA * dt);
        if (quiere.punto && quiere.hueco && antes.punto) {
          // What it holds goes from here to there, and the wrist is where that and the turn of the hand put it.
          const p = quiere.punto.clone(), r = this.q.palmas[l]; lleva(quiere.punto.copy(antes.punto), p, VIAJA * dt);
          quiere.meta.copy(quiere.hueco).applyQuaternion(orientar(r.dedos, r.pulgar, quiere.dedos, quiere.pulgar, _de)).negate().add(quiere.punto);
        } else { const m = quiere.meta.clone(); lleva(quiere.meta.copy(antes.meta), m, VIAJA * dt); }
      }
      this.va[l] = this.q.manos[l] = quiere;
    }
  }
}
