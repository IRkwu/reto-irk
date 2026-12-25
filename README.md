# Reto IRk

Aplicación web para organizar y transmitir desafíos de ARK: administra
jugadores, dinos, mapas y zonas de spawn, sortea asignaciones con ruletas y
muestra el progreso de cada jugador en su propio overlay para OBS, actualizado
en tiempo real.

> **Aviso:** proyecto de fans sin fines comerciales. No está afiliado,
> patrocinado ni aprobado por Studio Wildcard. ARK: Survival Evolved y
> ARK: Survival Ascended son marcas de sus respectivos dueños.

## Stack

- **API:** JavaScript en Cloudflare Workers, con D1, Durable Objects, JWT y
  WebSocket.
- **Web:** React 19, Vite, React Router y Tailwind CSS, con pnpm.

## Estructura

```text
reto-irk/
├── web/     # frontend React (ver web/README.md)
└── worker/  # API publicada en Cloudflare (ver worker/README.md)
```

Los CSV del catálogo están en `worker/catalog/`.

La versión anterior de la API, en Python, quedó en la rama `api-python`.

## Inicio rápido

1. Opcional: agrega las imágenes (siguiente sección). Van antes de compilar o
   publicar; si las añades después, repite la compilación o `pnpm release`.
2. Levanta la API y la web en local siguiendo "Desarrollo local" en
   [worker/README.md](worker/README.md). Incluye importar el catálogo de mapas,
   dinos y zonas de spawn.
3. Para editar la web, sigue [web/README.md](web/README.md).
4. Para publicarla, sigue "Primera publicación" en
   [worker/README.md](worker/README.md).

La web usa `/api` en su misma dirección, sin variables de entorno.

## Imágenes

El repositorio **no incluye imágenes** (íconos de dinos, mapas ni logos de los
juegos), porque pertenecen a sus respectivos dueños. Puedes agregarlas de dos
formas:

- **Archivos locales:** colócalos en `web/public/` con la estructura descrita
  en la sección "Imágenes" de [web/README.md](web/README.md).
- **URLs:** desde el panel de administración puedes indicar una URL de imagen
  para cada dino, mapa o jugador.

## Licencia

Código bajo licencia [MIT](LICENSE) © 2026 IRkwu. La licencia cubre solo el
código de este repositorio, no los nombres, imágenes ni otros contenidos de ARK.
