# Fuentes de la Parada 1: índice de copias

**Fecha de consulta y descarga:** 2026-11-28 · **Pedido por:** Santiago (descargar las referencias y reunirlas en una carpeta).

El repo es público, así que **las copias no se versionan** (`PROMPT.md` §7): están en la carpeta local `nasa-space-apps-2026-referencias/archivos/`, al lado del repo, en el equipo de José. Aquí van el enlace, el nombre de la copia y su `sha256`, para que cualquiera pueda comprobar que su copia es la misma. Si el equipo la necesita, José la comparte por fuera del repo.

**Cómo se descargó.** Scrapling 0.5.1, con una petición por página, 1,5 s entre peticiones, `robots.txt` revisado antes de cada una y sin modo sigiloso. Los sitios cuyo `robots.txt` no permite la descarga automática **no se descargaron**: se leyeron una vez en el navegador de la app, como una visita normal, y no tienen copia. Los que mostraron un desafío anti-bots (science.org con Cloudflare y PubMed con reCAPTCHA) **no se evadieron**.

| Id | Fuente | Copia | Bytes | sha256 | Estado de la descarga | Verificación |
| --- | --- | --- | --- | --- | --- | --- |
| `nasa-01-crucero-rad` | https://www.jpl.nasa.gov/news/data-from-nasa-rovers-voyage-to-mars-aids-planning/ | `nasa-01-crucero-rad.html` | 371014 | `2584627af6ff4036ece08bc9f3e1bcc61046350b0a122972810cb6727f108949` | descargada | VERIFICADO: «1.8 milliSieverts of GCR per day» |
| `nasa-02-tormenta-mayo-2024` | https://www.jpl.nasa.gov/news/nasa-watches-mars-light-up-during-epic-solar-storm | `nasa-02-tormenta-mayo-2024.html` | 360307 | `0e7e5fab2e53bcc2655822d80135aa0f4b336313ce15e7ee0222c756d4c67e86` | descargada | VERIFICADO: «8,100 micrograys — equivalent to 30 chest X-rays» |
| `nasa-03-opportunity-fin` | https://www.jpl.nasa.gov/news/nasas-opportunity-rover-mission-on-mars-comes-to-end/ | `nasa-03-opportunity-fin.html` | 374662 | `41b3039703b670a10ed705cd175f8ee4aa0b4a876a32692ab1fa5e43ddef1d8b` | descargada | VERIFICADO: «June 10» y «Feb. 13» |
| `nasa-04-conjuncion-2023` | https://www.jpl.nasa.gov/news/nasas-mars-fleet-will-still-conduct-science-while-lying-low/ | `nasa-04-conjuncion-2023.html` | 320996 | `8f9a36f4e93d4ed8ccb71632989981eb39f799758fd6dc13056134b51108e032` | descargada | VERIFICADO: fecha de la nota «Nov. 10, 2023» |
| `nasa-05-conjuncion-explicacion` | https://www.jpl.nasa.gov/news/whats-mars-solar-conjunction-and-why-does-it-matter/ | `nasa-05-conjuncion-explicacion.html` | 321260 | `573d446f3263549e6e228f2fdcc03bec5e4680b66bd5ba55701b6b9098c17b96` | descargada | Copia guardada; no se citó una frase |
| `nasa-06-moxie` | https://www.jpl.nasa.gov/news/nasas-oxygen-generating-experiment-moxie-completes-mars-mission/ | — | — | — | sin copia: 202 | VERIFICADO con Scrapling en la primera pasada: «122 grams of oxygen». Sin copia: el servidor respondió 202 al descargar |
| `nasa-07-agua-98` | https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/ | `nasa-07-agua-98.html` | 307862 | `e030ec7c4f6b5028739a03a634622188404e63821479f2a54431d02def74f947` | descargada | VERIFICADO: «98% of the water that crews bring along» |
| `nasa-08-chiles` | https://www.nasa.gov/missions/station/nasas-second-pepper-harvest-sets-record-on-space-station | `nasa-08-chiles.html` | 288384 | `a454d41221f23ed2b6cc92122e8ac59747f08ab8bd5f5e000731ced92d488c5e` | descargada | VERIFICADO: «137 days» y «26» |
| `nasa-09-marte-datos` | https://science.nasa.gov/mars/facts/ | `nasa-09-marte-datos.html` | 302451 | `05ff3b55b21be9bc8370d36d8b1b79d57a0a9e190be3526fbf397f0702029aa4` | descargada | VERIFICADO: «24.6 hours» y el rango de temperaturas |
| `nasa-10-nssdc-marte` | https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html | `nasa-10-nssdc-marte.html` | 13261 | `366b0ce9b69cbee370be904956748af954468a41b93dc71a796a986519aa8d74` | descargada | VERIFICADO: media «209.8» K; día «24.6597» h |
| `nasa-11-perseverance` | https://science.nasa.gov/mission/mars-2020-perseverance/ | `nasa-11-perseverance.html` | 383977 | `d86f898bcc21479af9e874d7d4506c0d405f7a827725754c7e63d31aaae56c3d` | descargada | Copia guardada; el 11 min 22 s no se buscó en ella (NO VERIFICADO) |
| `nasa-12-artemis` | https://www.nasa.gov/artemis | `nasa-12-artemis.html` | 369008 | `4640526889cf087d26aefbfee5ab2c7bd69c977af0ecb81851bf6b489b0bddc0` | descargada | VERIFICADO: «In April 2026, Artemis II launched on a nearly 10-day voyage around the Moon» |
| `apr-01-nng-cognicion` | https://www.nngroup.com/articles/kids-cognition/ | — | — | — | sin copia: robots.txt no permite | VERIFICADO en el navegador: «more likely to take specific instructions literally» |
| `apr-02-nng-fisico` | https://www.nngroup.com/articles/children-ux-physical-development/ | — | — | — | sin copia: robots.txt no permite | VERIFICADO en el navegador: «at least 2cm × 2cm touch targets for young children» |
| `apr-03-nng-usabilidad` | https://www.nngroup.com/articles/childrens-websites-usability-issues/ | — | — | — | sin copia: robots.txt no permite | VERIFICADO en el navegador: tramos «(6–8), and older (9–12)» |
| `apr-04-piaget` | https://www.simplypsychology.org/concrete-operational.html | — | — | — | sin copia: robots.txt no permite | VERIFICADO en el navegador: «occurs between ages 7 and 11» |
| `apr-05-sdt` | https://selfdeterminationtheory.org/theory/ | — | — | — | sin copia: robots.txt no permite | VERIFICADO en el navegador: «autonomy, competence, and relatedness» |
| `apr-06-cast-udl` | https://udlguidelines.cast.org/ | `apr-06-cast-udl.html` | 81556 | `d0b6c24110bd831d713482363ddc829cecf8039f5653a0a8534547e45bf04bae` | descargada | VERIFICADO (lo leyó el agente): tres principios |
| `apr-07-wcag-2-5-8` | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html | `apr-07-wcag-2-5-8.html` | 66123 | `7735697bb0163a9cf05bdfacca9dd7a14cede9a733c7e236afefee8d5c1d1e5b` | descargada | VERIFICADO (lo leyó el agente): «at least 24 by 24 CSS pixels» |
| `apr-08-common-sense-2025` | https://about.commonsensemedia.org/research/the-2025-common-sense-census-media-use-by-kids-zero-to-eight | — | — | — | sin copia: robots.txt no permite | VERIFICADO en el navegador: «nearly 1 in 4 have a personal cellphone by age 8» |
| `apr-09-dislexia-pmc` | https://pmc.ncbi.nlm.nih.gov/articles/PMC8870220/ | — | — | — | sin copia: 203 | VERIFICADO en el navegador: «pooled prevalence of DD was 7.10%» |
| `apr-10-fluidez-lectora` | https://www.readingrockets.org/article/fluency-norms-chart-2017-update | — | — | — | sin copia: robots.txt no permite | NO VERIFICADO: no se abrió |
| `apr-11-5rights` | https://5rightsfoundation.com/ | — | — | — | sin copia: robots.txt no permite | NO VERIFICADO en esta pasada (lo leyó el agente de investigación) |
| `apr-12-explorify-pdf` | https://assets.ctfassets.net/pc40tpn1u6ef/1p58QpmBbQRFqyuC14iPuK/9a71f34c57fecc6f7823f4600de6de13/Children-s_misconceptions_about_space.pdf | `apr-12-explorify-pdf.pdf` | 173626 | `a61254dd5cf072279ae13551904f52a2c3feada3c1818f92d71b4e5e9de49956` | descargada | VERIFICADO: «believe that Mars is a hot planet because of its colour» y «do not realise that our Sun is a star» |
| `nar-01-radesky-2022` | https://pmc.ncbi.nlm.nih.gov/articles/PMC9206186/ | — | — | — | sin copia: 203 | VERIFICADO en el navegador: «parasocial relationship pressure, fabricated time pressure» |
| `nar-02-protege-stanford` | https://purl.stanford.edu/zm369yx3532 | `nar-02-protege-stanford.html` | 24412 | `9876b8f7972038179e0e20e1056f10eae5b9302c4570af4b4d7d68e199f1f29e` | descargada | VERIFICADO (lo leyó el agente): efecto protégé |
| `nar-03-clark-sri` | https://sri.com/publication/digital-games-design-and-learning-a-systematic-review-and-meta-analysis-executive-summary/ | `nar-03-clark-sri.html` | 138376 | `3f97896b78e74f073d645f1cf580b603a5369d904c8de4e434529e7cadc82dce` | descargada | VERIFICADO (lo leyó el agente): resumen de Clark et al. 2016 |
| `nar-04-calvert-georgetown` | https://college.georgetown.edu/news-story/study-finds-childrens-math-learning-improves-by-interacting-with-intelligent-characters/ | `nar-04-calvert-georgetown.html` | 154072 | `441a505f490f01df3b21fef96061071fdba0d25e843197b4e48e8c9b691df1df` | descargada | VERIFICADO (lo leyó el agente): comunicado de Georgetown |
| `nar-05-cooney-libros` | https://joanganzcooneycenter.org/2026/02/26/designing-digital-books-that-truly-help-children-understand-stories/ | `nar-05-cooney-libros.html` | 81547 | `7755bb54f51e2d5d724c197bbae53be333be8c9b2bb21e91bfe37e7148ab9b1e` | descargada | VERIFICADO (lo leyó el agente). Es un blog: solo pista |
| `nasa-13-superficie-rad` | https://www.nasa.gov/news-release/nasa-rover-results-include-first-age-measurement-on-mars-and-help-for-human-exploration/ | `nasa-13-superficie-rad.html` | — | `520f21f4a84e90e6efdb617e69e94c206f2d5f0f23d17f1adac19b9f0f5c226d` | descargada | VERIFICADO: «an average of 0.67 millisieverts per day from August 2012 to June 2013» |

## Fuentes que no se pudieron abrir (REQUIERE INTERVENCIÓN)

| Fuente | Qué pasó | Qué hacer |
| --- | --- | --- |
| Zeitlin et al. 2013, Science, doi 10.1126/science.1235989 (1,84 mSv/día exacto) | science.org: Cloudflare, 403. El resumen en Europe PMC (API oficial) solo da «0.66 ± 0.12 sievert» para el viaje de ida y vuelta más corto | La cifra por día está dentro del artículo, que no es de acceso abierto. Se usa el 1,8 de la nota de JPL (VERIFICADO) |
| Hassler et al. 2014, Science, doi 10.1126/science.1244797 (0,64 mSv/día en superficie) | science.org: 403. PubMed: reCAPTCHA. El resumen en Europe PMC no trae cifra por día | Hace falta acceso al artículo. La nota de NASA da 0,67 (VERIFICADO, `nasa-13-superficie-rad`) |
| Código de diseño para la edad del ICO | 403 en la primera pasada | Abrirlo a mano |
| Ofcom, uso de medios de niños | 403 en la primera pasada | Abrirlo a mano |
## Nota de método

En la primera pasada de verificación (antes de este índice) se leyeron con Scrapling, sin revisar su `robots.txt`, las páginas de NN/G y de Common Sense. Fue una sola petición por página, con pausa. Al hacer este índice se revisó `robots.txt` y esos sitios no permiten la consulta automática, así que no se descargaron y su verificación se repitió en el navegador de la app.
