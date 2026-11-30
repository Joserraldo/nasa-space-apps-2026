# Fuentes y herramientas verificadas

Comprobadas el **2026-11-28** con una petición GET (estado HTTP y título de la página). Para los repositorios se leyeron además su README y su licencia. **«No verificado»** significa que el sitio no respondió a una consulta automática: ábrelo en el navegador antes de citarlo. Que un enlace responda no prueba lo que dice: léelo y cita.

## 1. Herramientas

### Scrapling (D4Vinci): lectura web y scraping

| Recurso | Enlace | Verificado |
| --- | --- | --- |
| Repositorio | https://github.com/D4Vinci/Scrapling | 200. Licencia **BSD-3-Clause** (README y `LICENSE`) |
| Documentación | https://scrapling.readthedocs.io | 200 |
| Servidor MCP | https://scrapling.readthedocs.io/en/latest/ai/mcp-server.html | 200. Comando `scrapling-mcp` desde la versión 0.4.13 (equivale a `scrapling mcp`) |
| Agent Skill oficial | https://scrapling.readthedocs.io/en/latest/ai/agent-skill.html | 200. Según esa página: `npx skills add D4Vinci/Scrapling --skill scrapling-official` (no lo ejecutamos) |

**Instalación**, según el README:
- `pip install scrapling` instala solo el analizador.
- Para descargar páginas: `pip install "scrapling[fetchers]"` y después `scrapling install`.
- En el equipo de María Paula, el MCP está registrado como servidor `stdio` que ejecuta `python -c "from scrapling.cli import mcp; mcp()"`.

**Reglas de uso:**
- Primero las APIs oficiales.
- Pausa de 1 segundo o más entre peticiones.
- Respeta `robots.txt` y los términos del sitio.
- Nada de modo sigiloso ni de resolver desafíos.
- **Ante un 403 o 429, para.**

### Modern Web Guidance (Google Chrome): plataforma web

| Recurso | Enlace | Verificado |
| --- | --- | --- |
| Repositorio | https://github.com/GoogleChrome/modern-web-guidance | 200. Código con **Apache License 2.0**; guías de `guides/` con **CC-BY 4.0** (README) |
| Documentación | https://developer.chrome.com/docs/modern-web-guidance | Enlace tomado del README; no abierto |

**Instalación**, según el README: `npx modern-web-guidance@latest install` (asistente interactivo) o `npx skills add GoogleChrome/modern-web-guidance`. Úsalo para todo lo de HTML, CSS y JavaScript del navegador: diálogos, animaciones, accesibilidad y rendimiento.

## 2. Aprendizaje e infancia

| Fuente | Enlace | Verificado | Para qué |
| --- | --- | --- | --- |
| NN/G: diseño para niños, aspectos cognitivos | https://www.nngroup.com/articles/kids-cognition/ | 200 | Lectura, memoria, cómo entienden la interfaz |
| NN/G: diseño según el desarrollo físico | https://www.nngroup.com/articles/children-ux-physical-development/ | 200 | Motricidad fina, tamaño de objetivos, gestos |
| NN/G: problemas de usabilidad con niños | https://www.nngroup.com/articles/childrens-websites-usability-issues/ | 200 | Errores típicos al diseñar para niños |
| Piaget, operaciones concretas (Simply Psychology) | https://www.simplypsychology.org/concrete-operational.html | 200 | Etapa cognitiva de 7 a 11 años |
| CAST, Diseño Universal para el Aprendizaje | https://udlguidelines.cast.org/ | 200 | Múltiples formas de representar y de participar |
| Teoría de la autodeterminación | https://selfdeterminationtheory.org/theory/ | 200 | Motivación: autonomía, competencia, relación |
| Joan Ganz Cooney Center | https://joanganzcooneycenter.org/ | 200 | Investigación sobre niños y medios digitales |
| Common Sense Media, investigación | https://about.commonsensemedia.org/research | 200 | Uso de medios por edad |
| PBS KIDS, juegos | https://pbskids.org/games | 200 | Referencia de juegos educativos para esta edad |
| 5Rights Foundation | https://5rightsfoundation.com/ | 200 | Diseño digital apropiado para niños (sin patrones oscuros) |
| WCAG 2.2 | https://www.w3.org/TR/WCAG22/ | 200 | Accesibilidad |
| Juegos de rol narrativos para niños pequeños (arXiv) | https://arxiv.org/abs/2008.13749 | 200 | Título real: «Designing Narrative-Focused Role-Playing Games for Visualization Literacy in Young Children». Trata de lectura de gráficos, no de narrativa en general: cítalo con ese alcance |
| Clark, Tanner-Smith y Killingsworth (2016), metaanálisis de juegos y aprendizaje | https://journals.sagepub.com/doi/10.3102/0034654315582065 | **No verificado** (403) | Ya citado en `DISENO-JUEGO.md` §10 |
| Regla COPPA (privacidad infantil, FTC de Estados Unidos) | busca la página oficial en ftc.gov | **No verificado** (las rutas probadas dieron 404) | Privacidad de menores |
| Código de diseño apropiado para la edad (ICO, Reino Unido) | https://ico.org.uk/ | **No verificado** (403) | Privacidad y diseño para menores |
| Next Generation Science Standards | https://www.nextgenscience.org | **No verificado** (202 sin contenido) | Qué se enseña de espacio en primaria |

`DISENO-JUEGO.md` §10 tiene otras 20 fuentes de investigación ya citadas (Springer, 63 pautas para 6 a 8 años; metaanálisis; ideas erróneas sobre el espacio, la radiación y la astronomía). Reúsalas y verifícalas.

## 3. NASA y ESA

| Fuente | Enlace | Verificado |
| --- | --- | --- |
| **NASA Space Place** (ciencia de NASA para niños) | https://spaceplace.nasa.gov/ | 200 |
| Space Place: todo sobre Marte | https://spaceplace.nasa.gov/all-about-mars/en/ | 200 |
| NASA para estudiantes | https://www.nasa.gov/learning-resources/for-kids-and-students/ | 200 |
| Recursos educativos de NASA | https://www.nasa.gov/learning-resources/ | 200 |
| **ESA Kids** | https://kids.esa.int/ | 200 |
| Marte, NASA Science | https://science.nasa.gov/mars/ | 200 |
| Datos de Marte | https://science.nasa.gov/mars/facts/ | 200 |
| Misión Mars 2020 (Perseverance) | https://science.nasa.gov/mission/mars-2020-perseverance/ | 200 |
| NASA Eyes (visualizador interactivo) | https://science.nasa.gov/eyes/ | 200 |
| Mars Trek (mapa interactivo de Marte) | https://trek.nasa.gov/mars/ | 200 |
| Humanos a Marte | https://www.nasa.gov/humans-in-space/humans-to-mars/ | 200 |
| Arquitectura Luna a Marte | https://www.nasa.gov/architecture/ | 200 |
| NASA Open APIs (incluye DONKI) | https://api.nasa.gov | 200 |
| Biblioteca de imágenes y video | https://images.nasa.gov | 200 |
| Informes técnicos (NTRS) | https://ntrs.nasa.gov | 200 |
| Portal de datos abiertos | https://data.nasa.gov | 200 |
| **Política de uso de imágenes y medios** | https://www.nasa.gov/nasa-brand-center/images-and-media/ | 200. Léela antes de subir una imagen |
| JPL | https://www.jpl.nasa.gov/ | **No verificado** (403) |
| Sistema de Datos Planetarios (PDS) | https://pds.nasa.gov | **No verificado** (403) |

## 4. Movimiento, interfaz y juegos

| Fuente | Enlace | Verificado |
| --- | --- | --- |
| Emil Kowalski (filosofía de movimiento de la interfaz) | https://emilkowal.ski | 200 |
| Curso de animación de Emil Kowalski | https://animations.dev | 200 |
| Animate.css | https://animate.style y https://github.com/animate-css/animate.css | 200. **Evaluada y no adoptada** el 2026-11-27: la versión 4.1.1 pesa 71 750 bytes minificada, tiene 97 `keyframes` y sus animaciones se reinician. Se usan transiciones CSS |
| GDC Vault (charlas de desarrollo de juegos) | https://gdcvault.com/ | 200 |
| Game UI Database y juegos estudiados | `contexto/referencias-ui-externas.md` y `contexto/estudio-referencias-ui.md` | ver esos documentos |

## 5. Skills de diseño y metodología

Nombres comprobados en el equipo de María Paula. **Verifica en tu lista cuáles tienes.** Si te falta una, no inventes su contenido: instala las públicas (`scrapling-official` y `modern-web-guidance`, arriba) y pide las demás a María Paula (**REQUIERE INTERVENCIÓN**).

| Para qué | Skills |
| --- | --- |
| Abrir opciones antes de diseñar | `brainstorming`, `scientific-brainstorming` |
| Planificar en pasos con puntos de parada | `blueprint`, `writing-plans` |
| Movimiento y micro-interacciones | `emil-design-eng`, `ask-emil`, `animate` |
| Calidad visual y criterio | `impeccable`, `design-taste-frontend`, `learn-taste` |
| Plataforma web | `modern-web-guidance` |
| Trabajo visual por piezas y restricciones | `produccion-visual` |
| Romper la interfaz con casos extremos | `break-ui` |
| Verificar antes de entregar | `verification-before-completion` |
