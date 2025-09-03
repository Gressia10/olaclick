Esta carpeta contiene la colección de Postman para probar todos los endpoints de la API de gestión de órdenes de restaurante.

## Cómo importar en Postman

1. Abre Postman
2. Haz clic en **Import** (botón en la esquina superior izquierda)
3. Selecciona **Upload Files**
4. Navega a la carpeta `postman/` y selecciona `olaclick.postman_collection.json`
5. Haz clic en **Import**


### Variables de entorno
La colección incluye una variable `baseUrl` configurada por defecto como:
- `http://localhost:3000` (desarrollo local)

### Cambiar la URL base
1. En Postman, ve a la colección "Restaurant Orders API"
2. Haz clic en la pestaña **Variables**
3. Modifica el valor de `baseUrl` según tu entorno:
   - Desarrollo local: `http://localhost:3000`
   - Producción: `https://tu-api.com`
   - Docker: `http://localhost:3000`

## Endpoints incluidos

### Órdenes Principales
1. **GET /orders** - Listar todas las órdenes activas
2. **POST /orders** - Crear nueva orden
3. **GET /orders/:id** - Obtener orden por ID
4. **POST /orders/:id/advance** - Avanzar estado de orden

### Flujos Completos
- **Flujo 1**: Orden completa (Ceviche + Chicha + Arroz)
- **Flujo 2**: Orden simple (Solo bebida)
- **Flujo 3**: Orden familiar (Múltiples cantidades)

###  Casos de Error
- Cliente vacío
- Items vacíos
- Cantidad negativa
- Precio negativo
- Orden inexistente

## Respuestas esperadas

### Respuestas exitosas
- **200 OK**: Operación exitosa
- **201 Created**: Orden creada exitosamente

### Respuestas de error
- **400 Bad Request**: Datos de entrada inválidos
- **404 Not Found**: Orden no encontrada
- **500 Internal Server Error**: Error del servidor


## Estados de orden

1. **initiated** - Orden creada, pendiente de envío
2. **sent** - Orden enviada, en camino
3. **delivered** - Orden entregada (se elimina automáticamente)



- La API usa **cache de Redis** por 30 segundos en GET /orders
- Las órdenes **delivered** se eliminan automáticamente
- Hay un **job programado** que limpia órdenes antiguas cada hora
- Todos los requests incluyen **logging** automático
- La API valida automáticamente todos los datos de entrada


