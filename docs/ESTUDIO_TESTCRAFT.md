# Plantilla para calibrar el estudio con TestCraft (Perfecto Scriptless) y Selenium
Objetivo: reemplazar los supuestos del modelo de ROI por mediciones propias.
1. Cree una cuenta de prueba de TestCraft/Perfecto Scriptless (si ofrecen prueba gratuita) y elija un sitio web de demostración con un flujo de compra.
2. Automatice el mismo flujo con (a) TestCraft, (b) su framework (MiniJas o Jasmine) y (c) Selenium WebDriver.
3. Para cada enfoque registre:

| Medida | TestCraft | Tradicional | Selenium |
|---|---|---|---|
| Minutos para crear 1 escenario | | | |
| Minutos para repararlo tras cambiar un selector/texto | | | |
| Tiempo de ejecución (s) | | | |
| ¿Detectó el defecto introducido? | | | |

4. Cambie en `tools/comparativa.js` los rangos `minPorToken` y `minPorEdicion` por sus mediciones y vuelva a ejecutar `npm run comparativa`.
