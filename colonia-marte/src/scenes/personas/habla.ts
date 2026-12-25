/**
 * Lips for a line of text, with or without a recording: every vowel has its shape, and m, b and p close the mouth.
 * It reads letters, which is enough for Spanish and close enough for English at the distance of the game.
 */
export interface Boca { abre: number; ancho: number }
/** The rest of the face and the head while she talks. */
export interface Gesto extends Boca { ceja: number; asiente: number; ladea: number; mano: number }
const VOCALES: Record<string, Boca> = { a: { abre: .85, ancho: .15 }, e: { abre: .52, ancho: .60 }, i: { abre: .30, ancho: .95 }, y: { abre: .28, ancho: .80 }, o: { abre: .62, ancho: -.85 }, u: { abre: .34, ancho: -1 } };
const CIERRA = new Set(["m", "b", "p", "v", "f"]), CERRADA: Boca = { abre: 0, ancho: .15 };
/** Seconds of each letter, and of each pause. */
const LETRA = .062, PAUSA: Record<string, number> = { ",": .22, ";": .26, ":": .26, ".": .38, "!": .38, "?": .38 };

export function dureDe(texto: string): number { return [...texto].reduce((s, c) => s + (PAUSA[c] ?? LETRA), 0); }
/** Shape of the mouth `t` seconds after the line began. */
export function bocaEn(texto: string, t: number): Boca {
  if (t < 0) return CERRADA;
  for (const c of texto) {
    const d = PAUSA[c] ?? LETRA;
    if (t < d) {
      const l = c.normalize("NFD")[0]!.toLowerCase();
      if (VOCALES[l]) return VOCALES[l]!;
      return CIERRA.has(l) || PAUSA[c] || c === " " ? CERRADA : { abre: .16, ancho: .2 };
    }
    t -= d;
  }
  return CERRADA;
}

/**
 * The mouth as it really goes: it does not stop at each letter. It is already on its way to the next vowel while it says this one, small sounds between two
 * vowels hardly close it, and only m, b and p bring the lips together. A quiet voice opens little: a child talks to a friend, she does not shout.
 */
export function bocaFluida(texto: string, t: number): Boca {
  let abre = 0, ancho = 0, suma = 0, sumaA = 0;
  for (let k = -5; k <= 7; k++) {
    // The corners are slower than the jaw.
    const s = k * .026, w = Math.exp(-(((s - .026) / .058) ** 2)), v = Math.exp(-(((s - .026) / .085) ** 2)), b = bocaEn(texto, t + s);
    abre += b.abre * w; ancho += b.ancho * v; suma += w; sumaA += v;
  }
  abre /= suma; ancho /= sumaA;
  // Lips that meet: a short closing, soft on both sides.
  let junta = 0, u = 0;
  for (const c of texto) {
    const d = PAUSA[c] ?? LETRA;
    if ("mbp".includes(c.toLowerCase())) junta = Math.max(junta, Math.exp(-(((t - u - d / 2) / .048) ** 2)));
    u += d;
    if (u > t + .2) break;
  }
  return { abre: abre * .82 * (1 - .92 * junta), ancho: ancho * .75 };
}

const suave = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/**
 * Taken from a person filmed while talking to a child: brows go up on the strong word and stay a moment, the head nods with it and leans a little to one
 * side in each sentence, a hand opens beside the chest, and every line ends in a smile.
 */
export function gestoEn(texto: string, t: number): Gesto {
  const boca = bocaFluida(texto, t), dura = dureDe(texto), fuertes: number[] = [];
  let s = 0, frase = 0, ladoAhora = 1;
  [...texto].forEach((c, i) => {
    // Strong: an accent, an opening mark, or the first letter of a sentence.
    if (/[áéíóú¡¿]/i.test(c) || (/[A-Z]/.test(c) && (i === 0 || /[.!?]\s*$/.test(texto.slice(0, i))))) if (!fuertes.length || s - fuertes[fuertes.length - 1]! > .55) fuertes.push(s);
    if (s <= t) { if (/[.!?]/.test(c)) frase++; ladoAhora = frase % 2 ? -1 : 1; }
    s += PAUSA[c] ?? LETRA;
  });
  let golpe = 0;
  for (const f of fuertes) golpe = Math.max(golpe, suave(f - .12, f + .08, t) * (1 - suave(f + .30, f + .75, t)));
  const dentro = suave(-.1, .25, t) * (1 - suave(dura, dura + .5, t)), risa = suave(dura - .35, dura, t) * (1 - suave(dura + .7, dura + 1.3, t));
  return { abre: boca.abre, ancho: Math.max(boca.ancho, risa), ceja: Math.max(golpe, risa * .35), asiente: golpe * dentro, ladea: ladoAhora * .55 * dentro, mano: suave(0, .35, t) * (1 - suave(dura - .1, dura + .45, t)) };
}
