import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ProductModule } from './product/product.module.js';
import { Product } from './product/entities/product.entity.js';
import { ReviewModule } from './review/review.module.js';
import { UserModule } from './user/user.module.js';
import { Review } from './review/entities/review.entity.js';
import { User } from './user/entities/user.entity.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    /*
          * ConfigModule:
            * بنستخدمه عشان نقرأ الـ Environment Variables من ملف .env
            * ونخليها متاحة للاستخدام داخل المشروع.
            *
          * isGlobal: true
            * بيخلي الـ ConfigModule متاح على مستوى المشروع كله،
            * من غير ما نحتاج نستورده في كل Module.
            *
          * envFilePath:
            * بيحدد اسم أو مسار ملف الـ .env اللي هنقرأ منه الإعدادات،
            * زي .env.development.
      */
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env.development',
    }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'e-commerce_nestjs_api',
    }),
    ProductModule,
/*
  * TypeOrmModule.forRootAsync:
    * بنستخدمها عشان نعمل إعدادات اتصال قاعدة البيانات بشكل Async،
    * وده بيسمح لنا نستخدم ConfigService ونقرأ بيانات قاعدة البيانات من ملف .env بدل ما نكتبها بشكل ثابت.
    *
  * inject: [ConfigService]
    * بنحدد هنا الـ ConfigService اللي هنحقنها (Dependency Injection)
    * عشان نقدر نستخدمها داخل useFactory.
    *
  * useFactory:
    * دالة بترجع Object فيه إعدادات اتصال قاعدة البيانات،
    * وبتستخدم ConfigService عشان تجيب القيم من الـ Environment Variables.
    *
  * type:
    * بنحدد نوع قاعدة البيانات اللي هنستخدمها، وهنا PostgreSQL.
    *
  * host:
    * عنوان السيرفر اللي قاعدة البيانات شغالة عليه.
    *
  * port:
    * رقم الـ Port اللي قاعدة البيانات بتستقبل عليه الاتصالات.
    *
  * username:
    * اسم المستخدم الخاص بقاعدة البيانات.
    *
  * password:
    * كلمة المرور الخاصة بقاعدة البيانات.
    *
  * database:
    * اسم قاعدة البيانات اللي المشروع هيتصل بيها.
    *
  * entities:
    * بنحدد الـ Entities اللي TypeORM هيتعامل معاها،
    * زي Product و Review و User، واللي بتمثل جداول قاعدة البيانات.
    *
  * autoLoadEntities:
    * بتخلي NestJS يضيف الـ Entities المسجلة من خلال TypeOrmModule.forFeature()
    * تلقائيًا لإعدادات TypeORM.
    *
  * synchronize:
    * لما تكون true، TypeORM بيزامن الـ Entities مع جداول قاعدة البيانات تلقائيًا،
    * وبيعمل التعديلات اللازمة على الـ Schema بناءً على الـ Entities.
    * مناسبة أثناء التطوير، لكن مينفعش تعتمد عليها في Production
    * لأنها ممكن تسبب فقدان بيانات.
*/
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: Number(config.get<string>('DB_PORT')),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_DATABASE'),
        entities: [Product,Review,User],
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),
    ReviewModule,
    UserModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
    