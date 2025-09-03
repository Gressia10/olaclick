# 📮 Instrucciones para usar la colección de Postman

## 🚀 Importar la colección

### Paso 1: Abrir Postman
1. Abre Postman en tu navegador o aplicación de escritorio
2. Si no tienes Postman, descárgalo desde: https://www.postman.com/downloads/

### Paso 2: Importar la colección
1. Haz clic en **"Import"** (botón en la esquina superior izquierda)
2. Selecciona **"Upload Files"**
3. Navega a la carpeta `postman/` de este proyecto
4. Selecciona el archivo `Restaurant Orders API.postman_collection.json`
5. Haz clic en **"Import"**

### Paso 3: Verificar la importación
- Deberías ver una nueva colección llamada **"Restaurant Orders API"**
- La colección incluye todas las carpetas y endpoints organizados

## 🔧 Configuración inicial

### Verificar la URL base
1. En Postman, selecciona la colección **"Restaurant Orders API"**
2. Haz clic en la pestaña **"Variables"**
3. Verifica que `baseUrl` esté configurado como: `http://localhost:3000`
4. Si necesitas cambiar la URL (por ejemplo, para producción), modifica este valor

## 🧪 Cómo probar la API

### 1. Asegúrate de que la API esté corriendo
```bash
# Opción 1: Con Docker (recomendado)
docker-compose -f docker-compose.dev.yml up -d

# Opción 2: Localmente
npm run start:dev
```

### 2. Prueba los endpoints en orden

#### Paso 1: Crear una orden
1. Ve a la carpeta **"Orders"** → **"2. Crear nueva orden"**
2. Haz clic en **"Send"**
3. Deberías recibir una respuesta 201 con la orden creada
4. **Anota el ID** de la orden creada (ej: `"id": 1`)

#### Paso 2: Ver todas las órdenes
1. Ve a **"1. Listar todas las órdenes"**
2. Haz clic en **"Send"**
3. Deberías ver tu orden en la lista

#### Paso 3: Ver detalles de una orden
1. Ve a **"3. Obtener orden por ID"**
2. Cambia el `1` en la URL por el ID de tu orden
3. Haz clic en **"Send"**
4. Deberías ver los detalles completos de la orden

#### Paso 4: Avanzar estado de la orden
1. Ve a **"4. Avanzar estado de orden (initiated → sent)"**
2. Cambia el `1` en la URL por el ID de tu orden
3. Haz clic en **"Send"**
4. La orden debería cambiar de `"initiated"` a `"sent"`

#### Paso 5: Entregar la orden
1. Ve a **"5. Avanzar estado de orden (sent → delivered)"**
2. Cambia el `1` en la URL por el ID de tu orden
3. Haz clic en **"Send"**
4. La orden debería eliminarse (ya no aparecerá en la lista)

## 🎯 Ejemplos de flujo completo

### Flujo 1: Orden de comida peruana
1. Ve a **"Ejemplos de Flujo Completo"** → **"Flujo 1: Orden completa"**
2. Haz clic en **"Send"**
3. Sigue los pasos 2-5 del flujo anterior

### Flujo 2: Orden simple
1. Ve a **"Flujo 2: Orden simple"**
2. Haz clic en **"Send"**
3. Sigue los pasos 2-5 del flujo anterior

## ❌ Probar casos de error

### Error de validación
1. Ve a **"Casos de Error"** → **"Error: Cliente vacío"**
2. Haz clic en **"Send"**
3. Deberías recibir un error 400 con mensajes de validación

### Orden no encontrada
1. Ve a **"Error: Orden inexistente"**
2. Haz clic en **"Send"**
3. Deberías recibir un error 404

## 🔍 Verificar funcionalidades especiales

### Cache de Redis
1. Crea varias órdenes
2. Haz múltiples requests a **"1. Listar todas las órdenes"**
3. Los primeros requests deberían ser más lentos (van a la base de datos)
4. Los siguientes deberían ser más rápidos (vienen del cache)

### Logging
1. Revisa la consola donde corre la API
2. Cada request debería mostrar logs con:
   - Request entrante
   - Tiempo de respuesta
   - Status code

### Limpieza automática
1. Crea una orden y avánzala hasta "delivered"
2. La orden se elimina inmediatamente
3. También hay un job que limpia órdenes antiguas cada hora

## 🚨 Troubleshooting

### Error de conexión
- **Problema**: "Could not get any response"
- **Solución**: Verifica que la API esté corriendo en `http://localhost:3000`

### Error 500
- **Problema**: "Internal Server Error"
- **Solución**: 
  1. Revisa que PostgreSQL y Redis estén corriendo
  2. Verifica los logs de la aplicación
  3. Asegúrate de que la base de datos esté configurada correctamente

### Error de validación
- **Problema**: Error 400 con mensajes de validación
- **Solución**: Revisa que el JSON esté bien formateado y todos los campos requeridos estén presentes

## 📊 Respuestas esperadas

### ✅ Éxito
- **200 OK**: Operación exitosa
- **201 Created**: Orden creada exitosamente

### ❌ Error
- **400 Bad Request**: Datos inválidos
- **404 Not Found**: Orden no encontrada
- **500 Internal Server Error**: Error del servidor

## 💡 Tips útiles

1. **Usa el Runner de Postman** para ejecutar múltiples requests automáticamente
2. **Guarda las respuestas** como ejemplos para referencia
3. **Usa variables de entorno** para cambiar entre desarrollo y producción
4. **Exporta la colección** después de hacer modificaciones
5. **Comparte la colección** con tu equipo para testing colaborativo

## 🔗 Enlaces útiles

- [Documentación de Postman](https://learning.postman.com/)
- [Cómo usar colecciones](https://learning.postman.com/docs/collections/collections-overview/)
- [Variables de entorno](https://learning.postman.com/docs/sending-requests/variables/)
- [Testing con Postman](https://learning.postman.com/docs/writing-scripts/test-scripts/)



