# Reto IRk — API publicada

API de Reto IRk en JavaScript para Cloudflare Workers. El mismo Worker entrega la
web compilada (`web/dist`) y la API bajo `/api`: las dos comparten dirección y la
web no necesita variables de entorno.

## Stack

- Cloudflare Workers
- D1 (base de datos)
- Durable Objects (escrituras y avisos en vivo)
- Wrangler y pnpm

## Requisitos

- Node.js 22.19 o superior
- pnpm
- Una cuenta de Cloudflare, solo para publicar

## Desarrollo local

No necesita cuenta de Cloudflare. Los comandos parten de la raíz del repositorio.

1. Instala las dependencias:

```powershell
cd worker
pnpm install
pnpm --dir ../web install
```

2. Crea `worker/.dev.vars` con las tres variables (git lo ignora). Estos valores
   son de ejemplo, usa los tuyos:

```env
ADMIN_USERNAME=usuario_de_ejemplo
ADMIN_PASSWORD=clave_de_ejemplo_para_pruebas
SESSION_KEY=texto_largo_al_azar_de_ejemplo
```

3. Crea la base local e importa el catálogo:

```powershell
pnpm import-catalog
```

4. Compila la web. Sin `web/dist` el Worker no arranca:

```powershell
pnpm --dir ../web build
```

5. Inicia el Worker:

```powershell
pnpm dev
```

Queda en `http://localhost:8787`, con la web y la API.

Para editar la web, deja el Worker encendido y en otra terminal:

```powershell
cd web
pnpm dev
```

`http://localhost:5173` recarga los cambios y redirige `/api` al puerto 8787.

## Primera publicación

Se publica desde el equipo que tiene las imágenes: no están en GitHub, así que
conectar Cloudflare al repositorio publicaría la web sin ellas.

`workers.dev` es gratuito.

1. Instala las dependencias:

```powershell
cd worker
pnpm install
pnpm --dir ../web install
```

2. Inicia sesión en Cloudflare:

```powershell
pnpm exec wrangler login
```

3. Crea la base D1:

```powershell
pnpm exec wrangler d1 create reto-irk
```

Copia el `database_id` que muestra en `wrangler.jsonc`, en lugar del que ya está.
Si ofrece añadir la base a la configuración, responde que no. Si la base ya
existe, consulta su id con `pnpm exec wrangler d1 list`.

Al cambiar el `database_id` cambia también la base local, que queda vacía: para
seguir en local repite `pnpm import-catalog`. Los datos locales anteriores no se
ven.

4. Guarda los tres secretos. Cada comando pide el valor:

```powershell
pnpm exec wrangler secret put ADMIN_USERNAME
pnpm exec wrangler secret put ADMIN_PASSWORD
pnpm exec wrangler secret put SESSION_KEY
```

La primera vez pregunta si crea el Worker `reto-irk`: responde que sí. La
contraseña debe ser larga y propia de esta web. `SESSION_KEY` es un texto largo
al azar; puedes generarlo así:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

5. Importa el catálogo en la base publicada:

```powershell
pnpm import-catalog --remote
```

6. Compila la web y publica:

```powershell
pnpm release
```

La dirección es `https://reto-irk.<subdominio>.workers.dev`. Si la cuenta aún no
tiene subdominio, Wrangler pide elegirlo.

La base publicada empieza solo con el catálogo: los datos de la versión en Python
no se copian.

## Actualizar

Publica los cambios de la web o de la API:

```powershell
cd worker
pnpm release
```

Si cambiaron los CSV, importa también el catálogo:

```powershell
pnpm import-catalog --remote
```

No lo ejecutes durante una partida: la base deja de responder un momento mientras
importa.

`pnpm release` no cambia las tablas de la base. `pnpm import-catalog` crea las que
falten, pero no modifica las que ya existen: un cambio así obliga a recrear la
base, y eso borra jugadores y retos.

## Encender y apagar

En el panel de Cloudflare: `reto-irk` → Settings → Domains & Routes →
`workers.dev`. Ahí se desactiva y se vuelve a activar la dirección; los datos se
conservan. Publicar con `pnpm release` la vuelve a encender.

## Funcionamiento

- La sesión dura 12 horas.
- Cambiar `SESSION_KEY` cierra todas las sesiones; cambiar solo la contraseña no.
- Tras 5 contraseñas incorrectas seguidas, esa conexión espera un minuto.
- Todo lo que escribe pasa por un Durable Object.
- OBS recibe los avisos en vivo y además se actualiza cada 30 segundos (cada 10
  si se corta la conexión).

Límites diarios del plan gratuito:

| Recurso | Límite al día |
| --- | --- |
| Peticiones | 100.000 |
| Filas leídas en D1 | 5 millones |
| Filas escritas en D1 | 100.000 |

## Catálogo ARK

Los CSV se encuentran en `worker/catalog/` y deben estar en UTF-8. Un solo
comando, desde `worker/`, importa y actualiza mapas, dinos, relaciones mapa-dino
y zonas de spawn:

| Comando | Qué hace |
| --- | --- |
| `pnpm import-catalog --check` | Solo revisa los CSV, sin tocar la base |
| `pnpm import-catalog` | Importa en la base local |
| `pnpm import-catalog --remote` | Importa en la base publicada |

Sirve igual para una base vacía o con datos. Antes de escribir revisa los CSV y,
si hay errores, los muestra y no toca la base. Los avisos (dinos sin mapa, mapas
sin zonas o imágenes que faltan) no detienen la importación.

El comando añade y actualiza, pero no borra ni reactiva lo que esté desactivado.
Lo que se haya borrado del todo vuelve a crearse si sigue en los CSV. Respeta los
puntos puestos a mano en las zonas. Al actualizar, la dificultad del CSV reemplaza
la que se haya cambiado desde la web, y si una zona se renombró en la web, la
original se crea otra vez.

| Archivo | Columnas |
| --- | --- |
| `maps.csv` | `map_name`, `game` |
| `dinos.csv` | `dino_name`, `game` |
| `map_dinos.csv` | `map_name`, `dino_name` |
| `spawn_zones.csv` | `map_name`, `zone_name`, `difficulty` |

`game` es `ark_survival_evolved` o `ark_survival_ascended`. `difficulty` es
`Recommended`, `Easiest`, `Easy`, `Medium`, `Hard` o `Very Hard`; si se deja
vacía, la zona conserva la que ya tenga.

## Grupos de rutas

Todas van bajo `/api`.

| Grupo | Ruta |
| --- | --- |
| Autenticación | `/api/auth` |
| Dinos | `/api/dinos` |
| Mapas y dinos | `/api/maps` |
| Zonas de spawn | `/api/maps/{map_id}/spawn-zones` |
| Jugadores | `/api/players` |
| Desafíos | `/api/challenges` |
| Jugadores del desafío | `/api/challenges/{challenge_id}/players` |
| Asignaciones | `/api/challenges/{challenge_id}/assignments` |
| Ruletas | `/api/challenges/{challenge_id}/roulette` |
| Vidas y eventos | `/api/challenges/{challenge_id}/lives`, `/api/challenges/{challenge_id}/events` |
| Overlay público | `/api/public/challenges/{challenge_id}/overlay` |
| Diseños de OBS | `/api/overlay-layouts` |
| Guardado del diseño de un jugador | `/api/overlay-layouts/{player_id}` |
| Prueba de avisos en OBS | `/api/overlay-layouts/{player_id}/test` |
| Diseño público de un jugador | `/api/public/overlay-layouts/{player_id}` |
| WebSocket de un desafío | `/api/ws/challenges/{challenge_id}` |
| WebSocket del OBS de un jugador | `/api/ws/overlay-layouts/{player_id}` |
| WebSocket de las ventanas de edición | `/api/ws/overlay-layouts` |

Piden sesión todas menos `/api/auth/token`, las de `/api/public` y los WebSocket
de un desafío y del OBS de un jugador. El token se obtiene en `/api/auth/token`.

## Estructura

```text
worker/
├── src/            # API: index.js es la entrada y live.js el Durable Object
├── catalog/        # CSV de mapas, dinos, zonas de spawn y sonidos
├── scripts/        # importadores del catálogo y de los sonidos
├── tests/          # pruebas con Node
├── schema.sql      # tablas de D1
└── wrangler.jsonc  # configuración del Worker
```

## Pruebas

```powershell
cd worker
pnpm test
```

No necesitan cuenta de Cloudflare ni el Worker encendido.
