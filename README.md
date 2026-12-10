# Prometheus · Frontend

React 19, TypeScript y Vite. Copia de la web del commit de integración del Emisor `de0dbeb`.

En desarrollo, instala con `npm ci` y arranca con `npm run dev`. Vite reenvía `/api` a `http://127.0.0.1:8080`; para probar con otro backend local, define `ARTEMISA_API_URL` antes de arrancar Vite.

En Windows, configura `VITE_BASE=/Prometheus/` al compilar para una aplicación IIS con ese nombre. Publica `dist/` y agrega `despliegue/iis/web.config` a la raíz publicada. En IIS, habilita URL Rewrite y el proxy de ARR. El backend se ejecuta por separado y recibe el prefijo `/api`.

Verificación: `npm run typecheck`, `npm test` y `npm run build`.

## Repositorios de Prometheus

- [Backend Java / Spring Boot](https://github.com/Xafo/Prometheus-backend)
- [Frontend React](https://github.com/Xafo/Prometheus-front)

Clonar este repositorio (privado):

```powershell
git clone https://github.com/Xafo/Prometheus-front.git
Set-Location Prometheus-front
```

La verificación local y la procedencia están en [PUBLICACION.md](PUBLICACION.md).
