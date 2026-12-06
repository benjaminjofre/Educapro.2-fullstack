# EducaPro - Frontend

React 19 + Vite + React-Bootstrap. Consume el backend de microservicios **solo a través del API Gateway** (`/api/v1/**`).

## Requisitos

- Node.js 20 o superior
- Backend `educapro-bacakend` levantado (gateway en `http://localhost:8080` y los 4 microservicios)

## Ejecutar

```bash
npm install
npm run dev
```

Vite (`http://localhost:5173`) redirige `/api` al gateway (`vite.config.js`), así que no hay problemas de CORS en desarrollo.

## Pruebas y build

```bash
npm test -- --run
npm run build
npm run lint
```

## Rutas por rol

| Ruta | Roles | Microservicio |
|------|-------|---------------|
| `/` catálogo, filtros por categoría y ofertas | público | ms-catalogo |
| `/login` login y registro de estudiantes | público | ms-usuarios |
| `/contacto` inscripción a un curso | ESTUDIANTE, ADMIN | ms-ventas (`/inscribir`) |
| `/carrito` carrito y checkout | ESTUDIANTE, ADMIN | ms-ventas (`/boletas`) |
| `/pago/:id` pago simulado e historial | ESTUDIANTE, ADMIN | ms-ventas (`/boletas/{id}/pagar`, `/boletas/mias`) |
| `/estudiante` cursos, notas y asistencia | ESTUDIANTE | ms-academico (`/estudiante/**`) |
| `/profesor` notas y asistencia de sus cursos | PROFESOR, ADMIN | ms-catalogo + ms-academico |
| `/coordinador` asignación de profesores | COORDINADOR, ADMIN | ms-catalogo + ms-usuarios |
| `/director` reporte académico y exportación Excel | DIRECTOR, ADMIN | ms-academico (`/reportes/academico`) |
| `/vendedor` productos, stock crítico y órdenes | VENDEDOR, ADMIN | ms-catalogo + ms-ventas |
| `/admin` CRUD de usuarios | ADMIN | ms-usuarios |
| `/admin/cursos` CRUD de cursos | ADMIN | ms-catalogo |
| `/estadisticas` indicadores del dashboard | ADMIN | ms-ventas (`/stats`) |

## Sesión

- El login guarda `token` y `refreshToken` en `localStorage` y agrega `Authorization: Bearer` a axios.
- Ante un `401` se renueva el token con `/api/v1/auth/refresh` y se reintenta la petición; si falla se cierra la sesión.
- Al recargar la página se valida la sesión con `/api/v1/auth/me`.

## Usuarios de prueba

| Correo | Contraseña |
|--------|-----------|
| admin@educapro.cl | admin123 |
| vendedor@educapro.cl | vendedor123 |
| estudiante@educapro.cl | estudiante123 |
| profesor@educapro.cl | profesor123 |
| coordinador@educapro.cl | coord123 |
| director@educapro.cl | director123 |

Los nuevos registros solo aceptan correos `@duoc.cl`, `@profesor.duoc.cl` o `@gmail.com`, contraseñas de 4 a 10 caracteres y un RUN con dígito verificador válido.
