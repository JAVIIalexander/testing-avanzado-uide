# Expansión y Síntesis de Testing Avanzado

Proyecto de la asignatura **Diseño de Pruebas, Control de Calidad y Mantenimiento** (UIDE).
Autor: Alexander Javier Atupaña Gualli · Requiere **Node.js 20 o superior** (probado con v22). Sin dependencias de npm.

## Ejecución rápida
```bash
npm test               # batería completa de pruebas (102)
npm run mutacion       # cobertura por prueba, mutación y correlación cobertura-defectos
npm run metricas       # complejidad ciclomática, pruebas inestables, tiempos
npm run combinatorio   # pairwise + riesgo + modelo predictivo (regresión logística)
npm run confiabilidad  # Goel-Okumoto, Musa-Okumoto, Monte Carlo y predicción por módulo
npm run comparativa    # codeless vs tradicional vs híbrido + ANOVA + ROI
npm run pipeline       # todo lo anterior con compuertas de calidad + tablero
```
Abra `dashboard/index.html` en el navegador (funciona sin conexión).

## Estructura
| Carpeta | Contenido |
|---|---|
| `framework/` | MiniJas (API tipo Jasmine), espías personalizados, property-based, contratos, generador de pruebas por tipos, integración automática |
| `src/` | Código bajo prueba: búsqueda binaria (Tarea 1), servicio consumidor y módulo de pago y entrega (checkout con defectos sembrados) |
| `specs/` | Pruebas unitarias, de propiedades, de contrato e integración |
| `tools/` | Mutación, métricas, combinatorio, confiabilidad, comparativa, estadística, pipeline y tablero |
| `comparativa/` | Los tres enfoques (codeless declarativo, tradicional, híbrido con Page Object) |
| `contracts/` | Contrato dirigido por el consumidor (JSON) |
| `reports/` | Salidas reales en JSON y CSV para SMERFS/Frestimate |
| `acts/`, `stryker.conf.json`, `sonar-project.properties`, `.github/workflows/` | Configuración de herramientas externas (no ejecutadas en el entorno de desarrollo) |
| `docs/` | Guion del video, estudio TestCraft y guía de Git |

## Qué es real y qué es simulado
* Real: toda la ejecución de pruebas, cobertura, mutación, métricas, ajuste de modelos y estadística.
* Sembrado/simulado: los 7 defectos del checkout, las pruebas inestables de `specs-flaky/` y las campañas de confiabilidad (perfil operacional).
* Proxies: el enfoque «codeless» y el «híbrido» son implementaciones propias, no TestCraft ni Selenium reales.

## Herramientas externas (opcional)
* SonarQube: `sonar-project.properties` + trabajo en `.github/workflows/pipeline.yml`.
* Stryker: `npm i -D @stryker-mutator/core` y `npx stryker run`.
* ACTS: abra `acts/modelo_acts.txt` (verifique el formato con la guía de ACTS).
* SMERFS / Frestimate: use `reports/datos_fallos_smerfs_frestimate.csv`.
