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
DB_SSL=false

# Database Connection Pooling (Optimizaciones para alta concurrencia)
DB_POOL_MAX=20
DB_POOL_MIN=5
DB_POOL_ACQUIRE=30000
DB_POOL_IDLE=10000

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



**1. ¿Cómo desacoplarías la lógica de negocio del framework NestJS?**
El proyecto tiene un acoplamiento moderado con NestJS. La lógica de negocio está principalmente en OrdersService, pero está mezclada con dependencias del framework.

Estrategias de desacoplamiento:
- Arquitectura Hexagonal (Ports & Adapters)
La lógica de negocio está en el centro, rodeada por "adaptadores" que se conectan al mundo exterior.
Ventajas:
Lógica de negocio pura: No depende de frameworks
Testeable: Puedes probar la lógica sin base de datos
Flexible: Cambias implementaciones sin afectar el core

```bash
// DOMAIN LAYER - Puro, sin dependencias externas
export class Order {
  constructor(
    public id: number,
    public clientName: string,
    public status: OrderStatus,
    public totalAmount: number,
    public items: OrderItem[]
  ) {}

  // Lógica de negocio pura
  canAdvanceStatus(): boolean {
    return this.status !== OrderStatus.DELIVERED;
  }

  advanceStatus(): void {
    if (!this.canAdvanceStatus()) {
      throw new Error('Cannot advance status');
    }
    
    const progression = {
      [OrderStatus.INITIATED]: OrderStatus.SENT,
      [OrderStatus.SENT]: OrderStatus.DELIVERED,
    };
    
    this.status = progression[this.status];
  }
}

// PORTS (Interfaces) - Contratos que define el dominio
export interface OrderRepository {
  save(order: Order): Promise<Order>;
  findById(id: number): Promise<Order | null>;
  findAll(): Promise<Order[]>;
}

export interface OrderDomainService {
  createOrder(clientName: string, items: OrderItem[]): Promise<Order>;
  calculateTotal(items: OrderItem[]): number;
}

// APPLICATION LAYER - Casos de uso
export class CreateOrderUseCase {
  constructor(
    private orderRepository: OrderRepository,
    private orderDomainService: OrderDomainService
  ) {}

  async execute(dto: CreateOrderDto): Promise<OrderResponseDto> {
    // 1. Validar datos de entrada
    this.validateInput(dto);
    
    // 2. Usar lógica de dominio
    const totalAmount = this.orderDomainService.calculateTotal(dto.items);
    
    // 3. Crear orden usando lógica de dominio
    const order = await this.orderDomainService.createOrder(
      dto.clientName, 
      dto.items
    );
    
    // 4. Persistir
    const savedOrder = await this.orderRepository.save(order);
    
    // 5. Retornar respuesta
    return this.mapToResponseDto(savedOrder);
  }
}

// INFRASTRUCTURE LAYER - Implementaciones concretas
@Injectable()
export class SequelizeOrderRepository implements OrderRepository {
  constructor(@InjectModel(Order) private orderModel: typeof Order) {}
  
  async save(order: Order): Promise<Order> {
    return this.orderModel.create(order);
  }
  // ... otros métodos
}
```


**2. ¿Cómo escalarías esta API para soportar miles de órdenes concurrentes?**
Actualmente se tiene 
Particionamiento de Datos y conexiones a BD optimizadas por pool de datos 
``Limitaciones actuales:``
- Cache con TTL fijo de 30 segundos
- Transacciones síncronas en base de datos
- Sin particionamiento de datos

``Estrategias de escalabilidad:``

A. Escalabilidad Horizontal (Cambios en el docker-compose para replicas)
   ```bash 
   app:
      deploy:
         replicas: 5
   ```

B. Cache Inteligente y Estratificado (Alternar entre chache local y de redis)

C. Procesamiento Asíncrono (En caso de querer procesar una orden a la vez se puede implementar un queue)


**3. ¿Qué ventajas ofrece Redis en este caso y qué alternativas considerarías?**
Redis es la opción más adecuada porque:
Simplicidad: Fácil de configurar y mantener
Rendimiento: Excelente para el caso de uso (cache de consultas)
Escalabilidad: Soporte nativo para clustering
Ecosistema: Integración perfecta con NestJS
Persistencia: Datos no se pierden al reiniciar

Alternativas
- Cache de Aplicación (Node-cache)
```bash
// Para casos simples, sin necesidad de compartir entre instancias
import NodeCache from 'node-cache';
const cache = new NodeCache({ stdTTL: 30 });
```
