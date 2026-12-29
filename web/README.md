# Reto IRk — Frontend

Frontend de Reto IRk para administrar desafíos de ARK, jugadores,
dinos, mapas y zonas de spawn, además de configurar y visualizar el overlay público para OBS.

## Stack

- React 19
- Vite
- React Router
- Iconify
- Tailwind CSS y CSS por componente/página
- pnpm

## Requisitos

- Node.js compatible con Vite 7
- pnpm
- La API de [`worker/`](../worker/README.md) ejecutándose en local

## Instalación

```powershell
cd web
pnpm install
```

## Desarrollo

```powershell
cd web
pnpm dev
```

La aplicación queda disponible normalmente en `http://localhost:5173`.
Las peticiones a `/api` se redirigen al Worker en el puerto 8787, así que
inícialo también como indica [worker/README.md](../worker/README.md).

## Scripts

| Comando | Uso |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo con Vite |
| `pnpm build` | Compilación de producción en `dist/` |
| `pnpm preview` | Servir localmente la compilación |
| `pnpm lint` | Ejecutar ESLint |
| `pnpm test` | Ejecutar las pruebas de `tests/` con Node |

## Rutas

### Públicas

- `/login`: inicio de sesión
- `/obs/:challengeId?player=<id>&lang=<es|en>`: overlay público de un jugador para OBS
- `/overlay/:challengeId`: alias del overlay público

### Protegidas

- `/`: listado y creación de desafíos
- `/challenges/:challengeId`: ejecución de un desafío
- `/challenges/:challengeId/edit`: edición de jugadores y asignaciones
- `/players`: administración de jugadores
- `/players/:playerId`: perfil de un jugador, con sus estadísticas e historial
- `/dinos`: administración del catálogo de dinos
- `/maps`: administración de mapas, zonas y dinos disponibles
- `/obs/config`: edición del diseño del overlay de cada jugador

## Estructura

```text
web/src/
├── components/   # componentes reutilizables y renderer del overlay
├── context/      # autenticación y estado compartido
├── hooks/        # hooks de UI y WebSocket
├── i18n/         # diccionarios y traducciones
├── pages/        # pantallas principales
├── routes/       # rutas y guards
├── services/     # llamadas HTTP y WebSocket
├── styles/       # estilos globales y tokens visuales
└── utils/        # settings, filtros, temas y assets
```

## Imágenes

El repositorio no incluye imágenes. Para usar archivos locales, crea la
carpeta `web/public/` (Vite la sirve desde la raíz) con esta estructura:

```text
web/public/
├── favicon.svg
└── assets/
    ├── dinos/          # imagen de cada dino: <slug>.webp
    ├── dinos_icons/    # ícono pequeño de cada dino: <slug>.webp
    ├── maps/           # imagen de cada mapa: <slug>.webp
    ├── sounds/         # opcional, sonidos: <carpeta del aviso>/<nombre>.mp3 y dinos/<slug>.mp3
    └── icons/
        ├── evolved.webp   # logo de ARK: Survival Evolved
        └── ascended.webp  # logo de ARK: Survival Ascended
```

El `<slug>` es el nombre del dino o del mapa en minúsculas, sin tildes y con
`_` en lugar de espacios o símbolos. Por ejemplo, `Rex` → `rex.webp` y
`The Island` → `the_island.webp`. Los archivos se sirven desde la raíz, por
ejemplo `/assets/dinos_icons/rex.webp`.

Al importar el catálogo, la API guarda como imagen de cada dino y mapa las
rutas de `dinos/` y `maps/`; los archivos de `dinos_icons/` e `icons/` los usa
directamente el frontend. También puedes indicar una URL de imagen para cada
dino, mapa o jugador desde el panel de administración.

Los audios de `sounds/` se copian desde tu propia carpeta con
`pnpm import-sounds`, como explica "Sonidos" en el [README](../README.md) de la
raíz. Cada aviso ofrece los mp3 de su carpeta, con el nombre del archivo; la
lista se arma al compilar (o al arrancar `pnpm dev`), así que un audio nuevo pide
repetirlo.

## Autenticación e integración

La web usa `/api` en su misma dirección, sin variables de entorno. El overlay
recibe los avisos en vivo y además se actualiza cada 30 segundos (cada 10 si se
corta la conexión).

El token JWT se guarda en `localStorage` y se añade automáticamente a las
peticiones protegidas mediante `src/services/apiClient.js`. Las rutas públicas
del overlay usan peticiones sin autenticación. Los cambios de un desafío se
sincronizan mediante WebSocket cuando corresponde.
