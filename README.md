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
sonidos de los avisos. Para usar los tuyos, reúne los mp3 en una carpeta con
esta forma:

```text
mis-sonidos/
├── dino_tameado/
│   └── Fanfarria.mp3       # sonido de un aviso: el nombre que quieras
├── reto_completado/
│   └── Victoria épica.mp3
└── dinos/
    ├── dire_bear.mp3       # rugido de un dino: <slug>.mp3
    └── otros.mp3           # opcional, para los dinos sin rugido
```

Cada tipo de aviso tiene su carpeta:

| Carpeta | Cuándo suena |
| --- | --- |
| `dino_tameado` | Dino tameado |
| `tameo_deshecho` | Tameo deshecho |
| `vida_anadida` | Vida añadida |
| `vida_perdida` | Vida perdida |
| `reto_completado` | Reto completado |
| `reto_perdido` | Reto perdido |

En estas carpetas vale cualquier nombre de mp3, y ese nombre es el que se ve en
la web. En `dinos/`, en cambio, va `<slug>.mp3`: el `<slug>` es el nombre del
dino en `worker/catalog/dinos.csv`, escrito como el de su imagen (ver "Imágenes"
en [web/README.md](web/README.md)). Los dinos sin rugido usan `dinos/otros.mp3`
y, si no existe, no suenan. Los nombres de las carpetas y la extensión `.mp3`
van en minúsculas.

El comando copia la carpeta a `web/public/assets/sounds/`. Se ejecuta desde
`worker/`, y una ruta relativa parte de ahí:

| Comando | Qué hace |
| --- | --- |
| `pnpm import-sounds "D:\mis-sonidos" --check` | Solo revisa la carpeta |
| `pnpm import-sounds "D:\mis-sonidos"` | Revisa la carpeta y copia sus mp3 |

Si hay un archivo o una carpeta que no corresponde, lo nombra y no copia nada. La
carpeta puede estar incompleta: reemplaza los sonidos que trae y no borra los
demás. Para quitar un sonido, bórralo de `web/public/assets/sounds/`.

Como las imágenes, los audios van antes de compilar o publicar: la lista de
sonidos se arma al compilar.

## Licencia

Código bajo licencia [MIT](LICENSE) © 2026 IRkwu. La licencia cubre solo el
código de este repositorio, no los nombres, imágenes ni otros contenidos de ARK.
