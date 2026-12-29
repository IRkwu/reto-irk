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

## Sonidos

El repositorio **tampoco incluye audios**: ni los rugidos de los dinos ni los
sonidos de los avisos. Si tienes ARK: Survival Evolved instalado y `ffmpeg` en
el `PATH`, este comando los saca del juego y los deja como mp3 en
`web/public/assets/sounds/`. Se ejecuta desde `worker/`:

| Comando | Qué hace |
| --- | --- |
| `pnpm import-sounds --check` | Solo revisa las listas y que existan sus audios |
| `pnpm import-sounds` | Busca el juego en las bibliotecas de Steam e importa |
| `pnpm import-sounds "D:\SteamLibrary\steamapps\common\ARK"` | Importa desde esa carpeta |

Las listas son `worker/catalog/dino_sounds.csv` y `alert_sounds.csv`. Para dar
sonido a un dino, rellena su fila en `dino_sounds.csv` con una ruta dentro de
`ShooterGame/Content` (con `/` y sin `.uasset`) o con el nombre de un audio
propio (`.mp3`, `.ogg` o `.wav`) guardado en `worker/catalog/sounds/`, que git
ignora, y repite la importación. Los dinos sin sonido usan la música de tameo.
Si vacías la fila de un dino, borra también su mp3 de
`web/public/assets/sounds/dinos/`: el importador no borra archivos.

Como las imágenes, los audios van antes de compilar o publicar.

## Licencia

Código bajo licencia [MIT](LICENSE) © 2026 IRkwu. La licencia cubre solo el
código de este repositorio, no los nombres, imágenes ni otros contenidos de ARK.
