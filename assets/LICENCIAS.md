# Licencias de los assets

Toda pieza que no escribimos nosotros va aquí, con su licencia y de dónde salió (DISEÑO §2.4, PLAN).

| Asset | Archivos | Autor | Licencia | Origen | Notas |
| --- | --- | --- | --- | --- | --- |
| Nunito y Nunito Italic (variables, 200 a 1000) | `ui/public/fuentes/nunito-latin.woff2`, `ui/public/fuentes/nunito-italic-latin.woff2`, licencia en `ui/public/fuentes/OFL.txt` | The Nunito Project Authors | SIL Open Font License 1.1 | https://github.com/googlefonts/nunito (licencia); archivos del subconjunto latin de Google Fonts, v32, descargados el 2026-11-15 | Subconjunto latin (cubre á é í ó ú ñ ü ¿ ¡). Se sirve desde el juego, nunca desde Google Fonts en tiempo de ejecución. |
| Exo 2 | `colonia-marte/node_modules/@fontsource/exo-2/files/*.woff2`; licencia `@fontsource/exo-2/LICENSE` | The Exo 2 Project Authors | SIL Open Font License 1.1 | https://github.com/googlefonts/Exo-2.0, distribuida por Fontsource | Vite incluye los WOFF2 locales; sin llamadas a servicios de fuentes. La ronda 1 usa pesos 500, 600, 700 y 800. |
| Música y efectos de respaldo de la colonia | `colonia-marte/src/audio/*.ts` (se generan al jugar) | Equipo del proyecto | Código propio | Escritos por nosotros | Suenan si falta un archivo grabado; la voz de respaldo la pone el navegador (`speechSynthesis`). |
| Voces de la colonia (89 por idioma) | `colonia-marte/public/audio/voz/{en,es}/` | Generadas por el equipo con ElevenLabs (modelo `eleven_v4`) y voces de su biblioteca: Ingrid (narración y opciones), Daniela Valentina (Iris), Diana (Tess), Luz Dary (Nia), Azul (Vera), Lucciano (Control de Misión) y Agustín (Teo, agregado el 2026-11-27 con las voces de C3) | Licencia comercial del plan de pago (Starter) según los términos de ElevenLabs; no es una licencia abierta | https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform | Generadas el 2026-11-26. Son voces sintéticas; no se graba a nadie ni se usan voces de menores. |
| Música (5 temas) y efectos (16) de la colonia | `colonia-marte/public/audio/{musica,efectos}/` | Generados por el equipo con ElevenLabs (`eleven_music_v2_5`, `eleven_text_to_sound_v3`) | Licencia del plan de pago (Starter) según los términos de ElevenLabs; la música tiene términos propios | https://elevenlabs.io/eleven-music-model-specific-terms | Generados el 2026-11-26. Revisar que los términos vigentes permitan publicarlos en el reto. |

## Niño protagonista (2026-12-22)
- Cuerpo, esqueleto de referencia y pesos: MakeHuman, datos incluidos en MPFB 2.0.18 (https://extensions.blender.org/add-ons/mpfb/). Datos con licencia CC0. No se distribuye el complemento.
- Cabeza, cuello y manos: Human Base Meshes de Blender Studio (CC0).
- Medidas de control: Snyder y otros, 1975, publicado por NIST (https://math.nist.gov/~SRessler/anthrokids/child.html).

## Protagonista: la exploradora (2026-12-23)
- "Space Adventure", de LowPolyBoy, licencia CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Original: https://sketchfab.com/3d-models/space-adventure-2c1541b4d8084bef95417bca7702eb7b
- Cambios nuestros: postura neutra, esqueleto, tejido propio de la blusa y la falda, manos y pulseras. No se usan los accesorios de la escena original.
- Manos: Human Base Meshes de Blender Studio (CC0).
