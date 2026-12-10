# Publicación del frontend · 2026-12-10

Código de la migración existente, commit local origen f97084c802ae9a537e9cdd498306a60d45d765e9, rama feat/separar-react.
Se publica una copia del árbol actual, sin arrastrar el historial completo del repositorio anterior.
La API complementaria está en https://github.com/Xafo/Prometheus-backend.

Comprobado en una copia byte a byte del código: npm ci, npm run typecheck, npm test (129 pruebas en 18 archivos)
y npm run build, todos correctos. Herramientas locales: Node 24.24.0. El workflow usa Node 22.
Se adaptó únicamente el nombre/documentación y VITE_BASE de CI al prefijo IIS /Prometheus/.
Se conservan los logos, estilos y lógica de la aplicación. No se incluyen node_modules ni dist.

npm audit reportó alertas de desarrollo existentes: @vitest/mocker (moderate), tinypool (critical), vitest (critical).
No se actualizaron dependencias automáticamente al publicar. Revisarlas antes de habilitar despliegues.
La publicación no valida integración Oracle ni constituye aceptación del negocio o despliegue de producción.
