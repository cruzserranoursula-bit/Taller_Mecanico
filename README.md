# Taller Mecánico 3

Sistema local para administrar talleres mecánicos, clientes, vehículos,
usuarios y roles. La aplicación usa una API FastAPI, una interfaz React y una
base SQLite local; no requiere Docker, MySQL ni otro servidor de base de datos.

## Tecnologías

- Frontend: JavaScript puro y Vite.
- Backend: Python, FastAPI y SQLAlchemy.
- Base de datos: SQLite en `backend/taller.db`.
- IDE recomendado: Visual Studio Code.

## Módulos disponibles

| Módulo | Funcionalidad |
| --- | --- |
| Autenticación | Registro, inicio de sesión y recuperación de contraseña. |
| Usuarios | Crear, editar, activar/desactivar y eliminar usuarios. |
| Roles | Asignar varios roles a usuarios existentes. Solo ADMIN. |
| Talleres | Registrar, editar, desactivar, eliminar y listar talleres con foto. |
| Clientes | Registrar, editar, suspender, eliminar y asociar clientes a un taller de forma posterior. |
| Vehículos | Registrar vehículos desde un cliente, consultar, editar, desactivar, eliminar y consultar fotos. |

## Roles del sistema

El catálogo interno contiene: `ADMIN`, `ASESOR DE SERVICIO`, `CLIENTE`,
`RECEPCIONISTA`, `SISTEMA` y `TECNICO`.

En **Crear rol** se muestran las opciones solicitadas para asignación manual:
Administrador, Recepción, Técnico y Cliente. Un usuario puede tener varias
asignaciones. Las rutas de roles solo pueden ser usadas por ADMIN.

## Estructura principal

```text
Taller Mecanico 3/
├── backend/
│   ├── app/
│   │   ├── api/          # Endpoints FastAPI por módulo
│   │   ├── models/       # Modelos SQLAlchemy
│   │   ├── schemas/      # Validaciones Pydantic
│   │   ├── services/     # Seguridad, tokens y datos iniciales
│   │   └── main.py       # Arranque de la API
│   ├── uploads/          # Fotos de talleres y vehículos
│   ├── taller.db         # Base SQLite local
│   └── .env              # Configuración local del backend
├── frontend/
│   ├── src/
│   │   ├── pages/        # Pantallas por módulo
│   │   ├── services/     # Llamadas a la API
│   │   ├── context/      # Sesión global
│   │   └── decorators/   # Protección visual de rutas
│   └── package.json
└── SPEC/
    ├── orquestador/      # Índice de documentación
    └── skills/           # Habilidades internas del proyecto
```

## Base de datos SQLite

La configuración relevante está en `backend/.env`:

```env
DATABASE_URL=sqlite:///./taller.db
```

Al iniciar FastAPI se crean las tablas faltantes y se aplica una migración
aditiva para la columna `age` de usuarios. SQLite conserva la información en
el archivo `backend/taller.db`.

## Ejecutar el proyecto en Windows

Abre dos terminales en Visual Studio Code.

### Backend

```powershell
cd "C:\Users\Janet\Desktop\Taller Mecanico 3\backend"
.\.venv-nuevo\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

La documentación de la API estará disponible en:
`http://127.0.0.1:8000/docs`

### Frontend

```powershell
cd "C:\Users\Janet\Desktop\Taller Mecanico 3\frontend"
npm install
npm run dev -- --host 127.0.0.1
```

La aplicación estará disponible en:
`http://127.0.0.1:5173/`

## Reglas de negocio principales

- Solo ADMIN y RECEPCIONISTA pueden registrar o modificar clientes, talleres y vehículos.
- Un cliente puede estar pendiente de asociación a un taller.
- Un vehículo pertenece a un cliente y tiene un técnico asociado.
- El VIN y la placa no se pueden duplicar.
- Las fotos de taller y vehículo aceptan JPG, PNG y WebP de hasta 15 MB.
- Las contraseñas se almacenan mediante hash con sal; nunca en texto plano.

## Patrones aplicados

| Patrón | Uso |
| --- | --- |
| Strategy | Validación de contraseña segura en backend. |
| Bridge | Recuperación de contraseña y canal de confirmación. |
| Sesión local | El token se conserva en `localStorage` y se envía a FastAPI. |
| Autorización | FastAPI protege los endpoints de Roles para ADMIN. |

## Documentación adicional

- [Índice documental](SPEC/orquestador/ORQUESTADOR.md)
- [Plan inicial MC01](PLAN_MC01.md)
- [Estructura recomendada](PROJECT_STRUCTURE.md)
