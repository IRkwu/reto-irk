# Reto IRk — Backend

Backend de Reto IRk para administrar desafíos de ARK, jugadores, dinos, mapas,
zonas de spawn, eventos de partida y el overlay público para OBS.

## Stack

- Python + FastAPI
- SQLAlchemy 2 y PostgreSQL
- JWT para autenticación
- WebSocket para actualizaciones de desafíos

## Requisitos

- Python 3.11 o superior
- PostgreSQL

## Instalación

Desde la raíz del repositorio:

```powershell
cd api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Configura `.env` antes de iniciar la API. Las variables obligatorias son:

```env
DATABASE_URL=postgresql+psycopg://usuario:password@localhost:5432/nombre_db
SECRET_KEY=clave_segura
ADMIN_USERNAME=admin
ADMIN_PASSWORD=password_segura
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

También puedes ajustar `ALGORITHM` y `ACCESS_TOKEN_EXPIRE_MINUTES`.

## Desarrollo

```powershell
cd api
.\.venv\Scripts\Activate.ps1
uvicorn src.main:app --reload
```

La API queda disponible en `http://localhost:8000`.

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Importar el catálogo ARK

Los CSV se encuentran en `api/import_data/`. Un solo comando importa y actualiza
mapas, dinos, relaciones mapa-dino y zonas de spawn:

```powershell
cd api
.\.venv\Scripts\python.exe -m scripts.import_ark_catalog
```

Sirve igual para una base vacía o con datos. Antes de escribir revisa los CSV y,
si hay errores, los muestra y no toca la base. Los avisos (dinos sin mapa, mapas
sin zonas o imágenes que faltan) no detienen la importación.

El comando añade y actualiza, pero no borra ni reactiva lo que esté desactivado.
Lo que se haya borrado del todo vuelve a crearse si sigue en los CSV. Respeta los
puntos puestos a mano en las zonas. Al actualizar, la dificultad del CSV reemplaza
la que se haya cambiado desde la web, y si una zona se renombró en la web, la
original se crea otra vez.

Opciones:

- `--check`: solo revisa los CSV, sin tocar la base.
- `--data-dir`: usa otra carpeta de datos.

| Archivo | Columnas |
| --- | --- |
| `maps.csv` | `map_name`, `game` |
| `dinos.csv` | `dino_name`, `game` |
| `map_dinos.csv` | `map_name`, `dino_name` |
| `spawn_zones.csv` | `map_name`, `zone_name`, `difficulty` |

`game` es `ark_survival_evolved` o `ark_survival_ascended`. `difficulty` es
`Recommended`, `Easiest`, `Easy`, `Medium`, `Hard` o `Very Hard`; si se deja
vacía, la zona conserva la que ya tenga.

El proyecto no incluye migraciones: una base con tablas de una versión anterior
se crea de nuevo.

## Grupos principales de endpoints

| Grupo | Prefijo o ruta |
| --- | --- |
| Autenticación | `/auth` |
| Dinos | `/dinos` |
| Mapas y dinos | `/maps` |
| Zonas de spawn | `/maps/{map_id}/spawn-zones` |
| Jugadores | `/players` |
| Desafíos | `/challenges` |
| Jugadores del desafío | `/challenges/{challenge_id}/players` |
| Asignaciones | `/challenges/{challenge_id}/assignments` |
| Ruletas | `/challenges/{challenge_id}/roulette` |
| Gameplay y eventos | `/challenges/{challenge_id}/...` |
| Overlay público | `/public/challenges/{challenge_id}/...` |
| Diseños de OBS | `/overlay-layouts` |
| Guardado del diseño de un jugador | `/overlay-layouts/{player_id}` |
| Prueba de avisos en OBS | `/overlay-layouts/{player_id}/test` |
| Diseño público de un jugador | `/public/overlay-layouts/{player_id}` |
| WebSocket | `/ws/challenges/{challenge_id}` |
| WebSocket del OBS de un jugador | `/ws/overlay-layouts/{player_id}` |
| WebSocket de las ventanas de edición | `/ws/overlay-layouts` |

El overlay público no requiere autenticación. Las rutas administrativas usan
el token JWT obtenido desde `/auth/token`.

## Estructura

```text
api/
├── src/
│   ├── core/          # configuración, seguridad y reglas
│   ├── database/      # engine, sesión e inicialización
│   ├── models/        # modelos SQLAlchemy
│   ├── repositories/  # acceso a datos
│   ├── routers/       # endpoints HTTP y WebSocket
│   └── schemas/       # esquemas Pydantic
├── import_data/       # CSV del catálogo ARK
└── scripts/           # utilidades de importación
```

## Verificación rápida

```powershell
python -m compileall src
```

### Contrato de desafíos

- Al borrar la última asignación pendiente de un desafío activo, la API responde
  409. Agrega otro dino pendiente antes de eliminar el anterior.
- Con todos los dinos de un desafío activo tameados, añadir otro (también por
  ruleta) o cambiar la zona de spawn de un jugador responde 409. Desmarca uno
  antes.
- Los campos protegidos o desconocidos en las actualizaciones de desafíos,
  jugadores de desafío y asignaciones se rechazan con 422. Usa las acciones
  específicas para cambiar el estado, las vidas o el estado de domesticación.
- El alta de asignaciones por ruleta acepta `dino_id` y `player_id`. Los campos
  adicionales se rechazan con 422.
- `POST /challenges/{challenge_id}/events` responde 405. Registra eventos mediante
  las acciones de partida y consulta el historial con GET en la misma ruta.
- Completar un desafío requiere que esté activo y que todos sus dinos estén
  tameados. Tamear el último dino no completa el desafío: se cierra con
  `POST /challenges/{challenge_id}/complete`. `POST /challenges/{challenge_id}/cancel`
  acepta un `reason` opcional de hasta 120 caracteres que queda en el mensaje del
  evento. Repetir el cierre de un desafío completado o la cancelación de uno
  cancelado devuelve su estado sin duplicar eventos.
- En el overlay público de OBS, `id_player` identifica al jugador global y
  `challenge_player_id` identifica su participación en el desafío. Ambos
  identificadores pueden ser nulos en los eventos sin jugador.
- En el overlay público, `last_tamed_dino` es el último dino que sigue tameado
  (`id_dino`, `dino_name`, `dino_image_url`) o nulo si no hay ninguno.
  `recent_tamed_dinos` es el historial de tameos e incluye los deshechos.
- En PostgreSQL, la ruta del overlay lee las vidas, las asignaciones y los
  eventos desde la misma instantánea aunque se confirme una acción durante la
  lectura.
- Para activar o desactivar un jugador del desafío, usa
  `PATCH /challenges/{challenge_id}/players/{player_id}/active` con
  `{"is_active": true}` en JSON o `?is_active=true` en la consulta.
  Si se envían ambos valores, deben coincidir.

## Pruebas

Desde `api/`, ejecuta la suite predeterminada con:

```powershell
python -B -m unittest discover -s tests -v
```

Las pruebas requieren `httpx` para el cliente de FastAPI. Las cinco pruebas de
integración con PostgreSQL se omiten por defecto. Para el ensayo local autorizado,
se requiere `psycopg` o, si está disponible, `psycopg2` con
`IRK_TEST_PSYCOPG2=1`. La opción `IRK_TEST_LOCAL_PG=1` habilita el ensayo.
La conexión se toma de `.env` y debe apuntar a PostgreSQL en bucle local sin
opciones de conexión en la URL. Cada prueba crea un esquema aleatorio propio
y lo elimina al terminar si su creación tuvo éxito. Las tablas se crean en
ese esquema aislado. Ejecuta el ensayo solo con autorización y comprueba que
no queden esquemas de prueba nuevos.
