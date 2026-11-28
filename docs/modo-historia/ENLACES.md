# Enlaces y herramientas verificados

Comprobados el **2026-11-28** con una petición GET (estado HTTP y título de la página) y, para los repositorios, leyendo su README y su licencia. «No verificado» significa que el sitio no respondió a una consulta automática: ábrelo en el navegador.

## Scraping y lectura web: Scrapling (D4Vinci)

| Recurso | Enlace | Verificado |
| --- | --- | --- |
| Repositorio | https://github.com/D4Vinci/Scrapling | 200. Licencia **BSD-3-Clause** (README y `LICENSE`) |
| Documentación | https://scrapling.readthedocs.io | 200 |
| Servidor MCP | https://scrapling.readthedocs.io/en/latest/ai/mcp-server.html | 200. Comando `scrapling-mcp` (desde la versión 0.4.13; equivale a `scrapling mcp`) |
| Agent Skill oficial | https://scrapling.readthedocs.io/en/latest/ai/agent-skill.html | 200. Instalación según esa página: `npx skills add D4Vinci/Scrapling --skill scrapling-official` (no lo ejecutamos) |

Instalación según el README: `pip install scrapling` (solo el analizador). Para descargar páginas: `pip install "scrapling[fetchers]"` y después `scrapling install`. En el equipo de María Paula el MCP está registrado como servidor `stdio` que ejecuta `python -c "from scrapling.cli import mcp; mcp()"`.

**Reglas de uso** (las del `PROMPT.md`): pausa de 1 segundo o más entre peticiones, respetar `robots.txt` y los términos del sitio, sin modo sigiloso ni resolver desafíos, y **parar ante un 403 o 429**. Primero las APIs oficiales.

## Plataforma web: Modern Web Guidance (Google Chrome)

| Recurso | Enlace | Verificado |
| --- | --- | --- |
| Repositorio | https://github.com/GoogleChrome/modern-web-guidance | 200. Código con **Apache License 2.0**; guías de `guides/` con **CC-BY 4.0** (README) |
| Documentación | https://developer.chrome.com/docs/modern-web-guidance | Enlace tomado del README; no abierto |

Instalación según el README: `npx modern-web-guidance@latest install` (asistente interactivo) o `npx skills add GoogleChrome/modern-web-guidance`. Úsalo antes de proponer cualquier cosa de HTML, CSS o JavaScript del navegador (diálogos, animaciones, accesibilidad, rendimiento).

## Movimiento y diseño de interfaz

| Recurso | Enlace | Verificado |
| --- | --- | --- |
| Emil Kowalski (filosofía de movimiento que usa la interfaz) | https://emilkowal.ski | 200 |
| Curso de animación de Emil Kowalski | https://animations.dev | 200 |
| Animate.css | https://animate.style y https://github.com/animate-css/animate.css | 200. **Evaluada y no adoptada** el 2026-11-27 (versión 4.1.1: 71 750 bytes minificada, 97 `keyframes`, animaciones que se reinician). Se usan transiciones CSS. |

## NASA y educación

| Recurso | Enlace | Verificado |
| --- | --- | --- |
| NASA Open APIs | https://api.nasa.gov | 200 |
| Biblioteca de imágenes y video | https://images.nasa.gov | 200 |
| Informes técnicos (NTRS) | https://ntrs.nasa.gov | 200 |
| Portal de datos abiertos | https://data.nasa.gov | 200 |
| Marte, NASA Science | https://science.nasa.gov/mars/ | 200 |
| Recursos educativos de NASA | https://www.nasa.gov/learning-resources/ | 200 |
| **Política de uso de imágenes y medios** | https://www.nasa.gov/nasa-brand-center/images-and-media/ | 200. Léela antes de subir cualquier imagen |
| Sistema de Datos Planetarios (PDS) | https://pds.nasa.gov | **No verificado** (403 a consulta automática) |
| Next Generation Science Standards | https://www.nextgenscience.org | **No verificado** (202 sin contenido) |

## Referencias de interfaz

Fuentes de Game UI Database y qué enseña cada juego: `contexto/referencias-ui-externas.md` y `contexto/estudio-referencias-ui.md`.

## Skills de diseño y metodología

Nombres comprobados en el equipo de María Paula. **Verifica en tu lista cuáles tienes.** Si te falta una, no inventes su contenido: instala las públicas de arriba (`scrapling-official`, `modern-web-guidance`) y pide las demás a María Paula (**REQUIERE INTERVENCIÓN**).

| Para qué | Skills |
| --- | --- |
| Pensar antes de diseñar | `brainstorming`, `scientific-brainstorming` |
| Planificar en pasos con puntos de parada | `blueprint`, `writing-plans` |
| Movimiento y micro-interacciones | `emil-design-eng`, `ask-emil`, `animate` |
| Calidad visual y criterio | `impeccable`, `design-taste-frontend`, `learn-taste` |
| Plataforma web | `modern-web-guidance` |
| Trabajo visual por piezas y restricciones | `produccion-visual` |
| Romper la interfaz con casos extremos | `break-ui` |
| Verificar antes de entregar | `verification-before-completion` |
