Configurar el .env hay un archivo de ejemplo y mas abajo estan las variables de ejemplo

### Usando Docker

1. **Clonar y configurar**:
```bash
   git clone <repository-url>
   cd olaclick
```

2. **Servicios de inicio**:
```bash
   # Para desarrollo (Solo la base de datos con postgres y Redis)
   docker-compose -f docker-compose.dev.yml up -d
   
   # Para produccion (full application)
   docker-compose up -d
```

3. **Acceder a la API**:
   - API: http://localhost:3000
   - PostgreSQL: localhost:5432
   - Redis: localhost:6379

## API Usage Examples
Hay una carpeta llamada postman con la coleccion para hacer pruebas solo debes importarla en postman en la carpeta hay un readme con guia de como importarla

### Local Development

1. **Instalar las dependencias**:
```bash
   npm install
   npm install --legacy-peer-deps
```

2. **Configurar el environment**:
   cp .env.example .env
   # Edite .env con su base de datos y credenciales de Redis

3. **Iniciar servicios de base de datos**:
```bash
   docker-compose -f docker-compose.dev.yml up -d
```

4. **Correr la aplicacion**:
```bash
   # Development mode
   npm run start:dev
   
   # Production mode
   npm run build
   npm run start:prod
```


## Test

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Variables environment

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_NAME=olaclick

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Application Configuration
PORT=3000
NODE_ENV=development
```


## Funciones

-  Crear una nueva orden con items
-  Listar todas las ordenes activas (excluyendo delivered)
-  Ver el detalle de una orden
-  Mostrar el status de una orden (initiated → sent → delivered)
-  Almacenamiento en caché de Redis para un rendimiento mejorado
-  Limpieza automática de pedidos entregados antiguos
-  Manejo integral de errores
-  Validación de entrada con DTO
-  Interceptor de Logging
-  Contenedorización con Docker
-  Pruebas automatizadas

## Tech Stack

- **Framework**: NestJS con TypeScript
- **Database**: PostgreSQL con Sequelize ORM
- **Cache**: Redis
- **Containerization**: Docker & Docker Compose
- **Testing**: Jest
- **Validation**: class-validator & class-transformer

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/orders` | Lista de todos los pedidos activos (almacenados en caché durante 30 segundos) |
| GET | `/orders/:id` | Obtener detalles del pedido por ID |
| POST | `/orders` | Crear un nuevo pedido |
| POST | `/orders/:id/advance` | Estado del pedido |

### Order Status Flow

initiated → sent → delivered (deleted)


