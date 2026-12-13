# Cómo subir el proyecto a Git (repositorio con historial claro)
1. Cree un repositorio vacío en GitHub (por ejemplo `testing-avanzado-uide`).
2. En la carpeta del proyecto:
```bash
git init
git branch -M main
git add framework src/busquedaBinaria.js src/busquedaBinaria-proveedor.js package.json .gitignore
git commit -m "feat: mini-framework MiniJas con API tipo Jasmine y espías personalizados"
git add specs tools/run-suite.js contracts
git commit -m "test: pruebas unitarias, de propiedades, contrato e integración"
git add tools/mutation.js tools/metricas.js tools/estadistica.js specs-flaky
git commit -m "feat: mutación, cobertura por prueba y métricas avanzadas"
git add src/checkout.js tools/combinatorio.js acts
git commit -m "feat: orquestación combinatoria con riesgo y modelo predictivo"
git add tools/confiabilidad.js tools/comparativa.js comparativa
git commit -m "feat: modelo de confiabilidad y estudio comparativo"
git add tools/pipeline.js tools/dashboard.js tools/dashboard_plantilla.html .github sonar-project.properties stryker.conf.json tsconfig.json globals.d.ts
git commit -m "ci: pipeline con compuertas de calidad y tablero interactivo"
git add -A
git commit -m "docs: README, reportes, informe y guion de video"
git remote add origin https://github.com/SU_USUARIO/testing-avanzado-uide.git
git push -u origin main
```
3. Pegue la URL del repositorio en la entrega de Canvas.
