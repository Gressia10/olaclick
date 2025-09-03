import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import { CacheModule } from '@nestjs/cache-manager';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { HttpExceptionFilter, AllExceptionsFilter } from './common/filters/http-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { OrdersModule } from './orders/orders.module';
import { Order } from './orders/entities/order.entity';
import { OrderItem } from './orders/entities/order-item.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),
    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        dialect: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_PASSWORD', 'password'),
        database: configService.get('DB_NAME', 'restaurant_orders'),
        models: [Order, OrderItem],
        autoLoadModels: true,
        synchronize: configService.get('NODE_ENV') === 'development',
        logging: configService.get('NODE_ENV') === 'development',
        
        // Optimizaciones de Connection Pooling para alta concurrencia
        pool: {
          max: configService.get('DB_POOL_MAX', 20), // Máximo 20 conexiones
          min: configService.get('DB_POOL_MIN', 5),  // Mínimo 5 conexiones
          acquire: configService.get('DB_POOL_ACQUIRE', 30000), // 30 segundos para obtener conexión
          idle: configService.get('DB_POOL_IDLE', 10000), // 10 segundos antes de cerrar conexión inactiva
        },
        
        // Configuraciones adicionales para rendimiento
        define: {
          timestamps: true,
          underscored: false,
          freezeTableName: true,
        },
        
        // Configuración de dialecto específica para PostgreSQL
        dialectOptions: {
          ssl: configService.get('DB_SSL', false) ? {
            require: true,
            rejectUnauthorized: false
          } : false,
          // Optimizaciones específicas de PostgreSQL
          application_name: 'olaclick-api',
        },
      }),
      inject: [ConfigService],
    }),
    CacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        store: 'redis',
        host: configService.get('REDIS_HOST', 'localhost'),
        port: configService.get('REDIS_PORT', 6379),
        password: configService.get('REDIS_PASSWORD'),
        ttl: 30 * 1000, // 30 seconds
      }),
      inject: [ConfigService],
    }),
    OrdersModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
  ],
})
export class AppModule {}

