/**
 * The waiting picture as a page of her notebook: pencil that shakes a little, colour laid with water, and herself at the window of the cardboard rocket.
 * Three copies of the same shake, shown in turn, give the line the life of a drawing made again for each frame.
 */
const lapiz = (n: number) => `<filter id="espera-l${n}" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".034" numOctaves="2" seed="${n * 7}" result="r"/><feDisplacementMap in="SourceGraphic" in2="r" scale="5.5" xChannelSelector="R" yChannelSelector="G"/></filter>`;
/** Water: the colour is uneven inside, and darker where it dried, at the edge. */
const agua = `<filter id="espera-agua" x="-12%" y="-12%" width="124%" height="124%"><feTurbulence type="fractalNoise" baseFrequency=".020" numOctaves="3" seed="4" result="g"/><feDisplacementMap in="SourceGraphic" in2="g" scale="13" result="forma"/><feColorMatrix in="g" values="0 0 0 0 1  0 0 0 0 .96  0 0 0 0 .88  1.5 0 0 0 -.62" result="luz"/><feComposite in="luz" in2="forma" operator="in" result="claro"/><feMorphology in="forma" operator="erode" radius="2.4" result="d"/><feGaussianBlur in="d" stdDeviation="2.6" result="dd"/><feComposite in="forma" in2="dd" operator="out" result="orilla"/><feColorMatrix in="orilla" values=".45 0 0 0 0  0 .38 0 0 0  0 0 .55 0 0  0 0 0 .62 0" result="borde"/><feMerge><feMergeNode in="forma"/><feMergeNode in="claro"/><feMergeNode in="borde"/></feMerge></filter>`;

const estrella = (x: number, y: number, r: number) => `<path d="M${x} ${y - r}L${x + r * .22} ${y - r * .22}L${x + r} ${y}L${x + r * .22} ${y + r * .22}L${x} ${y + r}L${x - r * .22} ${y + r * .22}L${x - r} ${y}L${x - r * .22} ${y - r * .22}Z"/>`;
export const DIBUJO_ESPERA = `<svg viewBox="0 0 900 430" aria-hidden="true">
<defs>${lapiz(1)}${lapiz(2)}${lapiz(3)}${agua}<clipPath id="espera-ventana"><circle cx="6" cy="-3" r="21"/></clipPath></defs>
<g class="espera__color">
  <circle cx="112" cy="318" r="80" fill="#4a86bd"/><path d="M50 300c20-34 52-46 74-30s8 30-16 34-26 26-46 22-18-14-12-26zM118 344c24-14 52-6 56 8s-20 34-42 34-30-30-14-42z" fill="#8fb56c"/>
  <circle cx="800" cy="128" r="52" fill="#cd5c35"/><path d="M762 112c22-12 54-8 76 2-4 10-60 14-76-2zM772 150c18-8 40-6 52 0-10 10-40 10-52 0z" fill="#a8432a"/>
</g>
<path class="espera__via" d="M178 268C330 92 610 62 752 112"/>
<g class="espera__trazo">
  <circle cx="112" cy="318" r="80"/><path d="M40 338c4 34 36 58 70 60" opacity=".7"/><path d="M50 300c20-34 52-46 74-30s8 30-16 34-26 26-46 22-18-14-12-26zM118 344c24-14 52-6 56 8s-20 34-42 34-30-30-14-42z"/><path d="M150 262l14 16M160 268l12 14M138 256l16 18" opacity=".6"/>
  <circle cx="800" cy="128" r="52"/><circle cx="786" cy="104" r="9"/><circle cx="818" cy="138" r="13"/><circle cx="782" cy="148" r="6"/><path d="M757 150c6 14 18 24 32 27" opacity=".7"/>
  <g class="espera__estrellas">${estrella(330, 60, 12)}${estrella(520, 250, 9)}${estrella(660, 300, 14)}${estrella(250, 150, 7)}${estrella(610, 36, 8)}${estrella(860, 262, 10)}${estrella(420, 340, 8)}</g>
</g>
<g class="espera__cohete">
  <g class="espera__color"><path class="espera__fuego" d="M-58 0c-22-16-38-14-56-22 8 12 2 16-6 22 8 6 14 10 6 22 18-8 34-6 56-22z" fill="#ffb445"/><path d="M66 0C44-30 8-36-54-32V32C8 36 44 30 66 0z" fill="#d6a068"/><path d="M-32-32l-34-26-6 26zM-32 32l-34 26-6-26z" fill="#c2553a"/><path d="M-24-34h13v68h-13z" fill="#efe2c4" opacity=".8"/><circle cx="6" cy="-3" r="22" fill="#bfe0f2"/></g>
  <image href="/ui/letra/nino.webp" x="-21" y="-29" width="54" height="54" clip-path="url(#espera-ventana)"/>
  <g class="espera__trazo"><path d="M66 0C44-30 8-36-54-32V32C8 36 44 30 66 0z"/><path d="M-32-32l-34-26-6 26M-32 32l-34 26-6-26M-24-34v68M-11-35v70"/><circle cx="6" cy="-3" r="22"/><circle cx="6" cy="-3" r="26" opacity=".55"/><path d="M40-12v24M-46-20l10 40" opacity=".6"/></g>
</g></svg>`;
