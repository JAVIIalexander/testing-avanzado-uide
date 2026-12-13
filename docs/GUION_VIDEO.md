# Guion del video (15 minutos)
Grabe pantalla + voz (OBS, Zoom o Teams). Tenga abierta la terminal en la carpeta del proyecto, el editor y `dashboard/index.html`.

| Min | Qué mostrar | Qué decir |
|---|---|---|
| 0:00–1:00 | Portada del informe | Presentación, materia y objetivo: expandir el testing de la búsqueda binaria hacia un sistema integral. |
| 1:00–3:00 | Árbol del repositorio y `README.md` | Arquitectura: framework, src, specs, tools, reports. Qué es real, simulado y proxy. |
| 3:00–5:30 | `framework/minijas.js`, `espias.js`, `generador-tipos.js`; ejecutar `npm test` | Los tres aportes del framework híbrido: integración automática, espías personalizados y generación por tipos (73 pruebas). Mostrar 102 aprobadas. |
| 5:30–8:00 | `npm run mutacion`; Figura 1 del informe | Property-based, contratos y mutación. Explicar por qué sobrevive un mutante a las propiedades. Mostrar la relación cobertura–defectos (r = 0,79) y su saturación. |
| 8:00–9:30 | `npm run metricas` | Complejidad ciclomática, detección de las 2 pruebas inestables simuladas, tiempos atípicos. |
| 9:30–11:30 | `npm run combinatorio` | 33 casos vs 2 080 válidas; priorización por riesgo; modelo logístico (AUC 0,92/0,90); defectos de 3 factores que escapan al pairwise. |
| 11:30–12:30 | `npm run pipeline` | Las 8 etapas y sus compuertas; mencionar SonarQube, Stryker y ACTS configurados. |
| 12:30–14:00 | Dashboard: confiabilidad (mover horizonte) y comparativa (mover ROI) | Modelo GO/MO, intervalos y confiabilidad por módulo. ROI: depende de supuestos; resultados del ANOVA. |
| 14:00–15:00 | Informe, última página | Limitaciones, trabajo futuro y conclusiones. |

Consejo: ensaye una vez; si un comando tarda, pause la grabación. Los números pueden variar ligeramente en los tiempos de ejecución.
