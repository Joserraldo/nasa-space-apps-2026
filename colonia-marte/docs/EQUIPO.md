# Equipo: base única, reglas y tareas

Actualizado: 2026-11-28. Responsable de la base: Paula.
Canal de coordinación: issue #471.

## 1. Regla principal: una sola base

**Rama base: `feat/colonia-base-actual`.** Es la versión más reciente del juego.
Todo trabajo nuevo sale de esta rama y vuelve a ella por PR.

Otras ramas que existen están atrasadas y **no se usan para probar ni para
basar trabajo nuevo**: `feat/ui-conectar-colonia`, `feat/ui-colonia-marte`,
`feat/integracion-colonia-marte`, `develop`. `feat/ui-conectar-colonia` está
30 commits y unos 100 archivos por detrás de esta base.

Antes de probar o de abrir un PR:

```bash
git fetch origin
git switch <tu-rama>
git rebase origin/feat/colonia-base-actual
git log -1 --oneline origin/feat/colonia-base-actual   # anotar este hash en el PR
```

Todo PR indica en su descripción el hash de la base sobre la que se probó.
Un PR probado sobre otra base se devuelve sin revisar.

Nadie hace force-push sobre `feat/colonia-base-actual`. Paula la actualiza con
commits `wip(base): ...` cuando hay avances de UI o de salas.

## 2. Qué contiene esta base y qué está roto

Es una foto del trabajo en curso. **Puede tener errores, y se sube así a propósito**,
para que se integre sobre lo real y no sobre versiones viejas.

| Parte | Estado |
| --- | --- |
| Juego integrado para niños (idioma, intro, audio, rendimiento) | 30 commits nuevos respecto de `feat/ui-conectar-colonia` |
| UI v2 "Solar Shield" en el juego | A medias. HUD, diálogo, decisiones con retrato y mapa: hechos. Pausa, ajustes, salida y pantalla de carga: en curso |
| Maquetas de la UI v2 | `colonia-marte/docs/diseno-ui-v2/`. Son la referencia visual aprobada. Se abren con `index.html` de cada carpeta (sin las capturas PNG, que quedaron fuera por peso) |
| Imágenes de la UI v2 | WebP en `public/`. Los PNG originales no se suben |
| Salas 3D (13 layouts y piezas del kit) | Cambios en curso, sin revisión final |
| Pruebas | `tsc --noEmit` sin errores al momento de subir. Tests y build no se corrieron sobre esta foto |

Si algo falla al arrancar, se reporta en #471 con el comando y el error, y se
sigue con lo que sí funciona.

## 3. Jose: historia, mecánicas y tripulación

1. **Rebase de #473** sobre `feat/colonia-base-actual` y cambiar su base a esa rama.
   Conflictos esperados: `src/game/flujo.ts`, `src/game/historia.ts`,
   `src/game/main.ts`, `data/story/c1.json`, `data/story/c2.json`,
   `data/story/i18n/en.json`, `data/story/i18n/es.json`,
   `tests/unit/game-flow.test.ts`, `tests/unit/game-recordings.test.ts`.
   En conflictos de UI gana la base; en conflictos de contenido de historia gana #473.
2. **Conectar en `main.ts`** el costo visible y `src/game/tripulacion.ts`
   (el diff de 3 líneas del PR), ya sobre la base nueva. Autorizado.
3. Volver a sacar capturas en `/play` en EN y ES **sobre la base nueva**.
   Las capturas actuales del PR son de la base vieja.
4. Seguir con las piezas 4 y 5 y la segunda ola de agentes de la tripulación.
5. Mantener 4 a 20 minutos como retraso de señal (fuente NASA).

Libertad: puede cambiar mecánicas y textos si la investigación lo justifica,
citando la fuente en el PR. No cambia el estilo visual de la UI v2 sin pasar
por Paula.

## 4. Jaime: integración y audio

Toma el rol de integración que tenía Santiago mientras él no esté disponible.

### 4.1 Integración

1. Clonar y arrancar la base: `cd colonia-marte && npm install && npm run dev`, abrir `/play`.
2. Revisar #473 como revisor en lugar de Santiago: que corra sobre la base
   nueva, que `npm test`, `npx tsc --noEmit` y `npm run build` pasen, y que las
   piezas se vean en `/play`.
3. Integrar en la base las escenas y salas que entregue el equipo, una sala o
   escena por PR, con captura antes y después.

### 4.2 Audio

Lo que ya existe en `public/audio/`:

| Tipo | Cantidad | Dónde |
| --- | --- | --- |
| Voces | 131 líneas en ES y 131 en EN | `public/audio/voz/es`, `public/audio/voz/en` |
| Música | 5 pistas: apertura, calma, curiosa, tensión, final | `public/audio/musica` |
| Efectos | 16: botón, mapa, alerta, daño, gasto, beneficio, aceptada, rechazada, recursoBajo, iris, irisDanada, motor, moduloInstalado, moduloOperativo, telemetriaEnviada, telemetriaRecibida | `public/audio/efectos` |

Guion original: `docs/GUION-AUDIO.md`.

Tarea:

1. Escuchar todo en el juego y anotar qué falta o desentona.
2. Listar lo que falta:
   - las 13 líneas nuevas de Jose (lista de voces pendientes de #473);
   - los sonidos de la UI v2: hover, clic, aviso bien/dato/alerta, llegada del
     personaje, parche ganado, carga y resultado (ver las maquetas en
     `docs/diseno-ui-v2/`);
   - cualquier otro sonido que mejore la experiencia.
3. Escribir el pedido en `docs/audio/PEDIDO-ELEVENLABS.md`. Paula lo genera.
   Una ficha por pieza:

```text
id: ui-parche-ganado
archivo: public/audio/efectos/parcheGanado.m4a
tipo: efecto | música | voz
dónde suena: momento exacto del juego
duración: 0,6 s
carácter: suave, celebratorio, sin estridencia (niños de 7 a 10 años)
prompt: texto en inglés listo para pegar en ElevenLabs
voz (solo voces): personaje, idioma, texto exacto
volumen relativo: bajo | medio
```

No se agregan archivos de audio sin licencia ni de fuentes externas sin anotarlos
en `CREDITS.md`.

## 5. Cómo se entrega

- Un PR por pieza, contra `feat/colonia-base-actual`, con el hash de base,
  cómo probarlo y capturas en EN y ES.
- Aviso en #471 con el enlace al PR.
- Paula revisa y verifica antes de que entre a la base.
- Archivos fuera de lo asignado: se explican en el PR, como hizo Jose con
  `tripulacion.ts`.

## 6. Decisiones abiertas (respuesta en #471)

- Pieza de interfaz para mostrar el costo y para "Ask the crew": la define Paula
  con la UI v2.
- Grabación de las voces nuevas: sale del pedido de Jaime (punto 4.2).
