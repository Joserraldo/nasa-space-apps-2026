/** Ruido en lazo para sonidos que duran mientras algo funciona (viento de aire, agua que corre, ventilador). Determinista, no usa Math.random. */
export function ruidoEnLazo(ctx: BaseAudioContext, semilla = 9301): AudioBufferSourceNode {
  const largo = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
  const datos = buffer.getChannelData(0);
  let s = semilla;
  for (let i = 0; i < largo; i++) { s = (s * 48271) % 2147483647; datos[i] = (s / 2147483647) * 2 - 1; }
  const fuente = ctx.createBufferSource();
  fuente.buffer = buffer;
  fuente.loop = true;
  return fuente;
}
