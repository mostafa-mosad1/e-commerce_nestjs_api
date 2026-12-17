import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { user_role } from '../../utils/user_role.js';

// شكل البيانات المتوقع وجودها داخل JWT بعد التحقق من صلاحيته.
type UserTokenPayload = {
  id: number;
  role: string;
};

// نوع Request بعد إضافة بيانات المستخدم التي تم التحقق منها.
export type AuthenticatedRequest = Request & {
  user: UserTokenPayload;
};

// Guard يفحص صلاحية JWT ودور المستخدم قبل السماح بتنفيذ المسار.
@Injectable()
export class UserRoleGuard implements CanActivate {
  constructor(
    // خدمة NestJS للتحقق من توقيع التوكن ومدة صلاحيته.
    private readonly jwtService: JwtService,
    // يقرأ الأدوار التي حددها @Roles على المسار أو الـ controller.
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // يبحث عن الأدوار المطلوبة؛ أولوية metadata الخاصة بالـ handler ثم الـ controller.
    const requiredRoles = this.reflector.getAllAndOverride<user_role[]>(
      'roles',
      [context.getHandler(), context.getClass()],
    );

    // إذا لم يحدد المسار أدوارًا، فهذا الـ guard لا يمنع الطلب.
    if (!requiredRoles || requiredRoles.length === 0) return true;

    // يستخرج طلب HTTP حتى يقرأ التوكن ويضيف إليه بيانات المستخدم لاحقًا.
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    // يتوقع ترويسة بالشكل: Authorization: Bearer <token>.
    const [scheme, token, ...extra] =
      request.headers.authorization?.trim().split(/\s+/) ?? [];

    // يرفض غياب الترويسة أو استخدام صيغة غير Bearer أو إرسال قيم إضافية.
    if (scheme?.toLowerCase() !== 'bearer' || !token || extra.length > 0) {
      throw new UnauthorizedException('A bearer token is required');
    }

    let payload: UserTokenPayload;
    try {
      // يتحقق من التوقيع والصلاحية ثم يقرأ بيانات المستخدم من التوكن.
      payload = await this.jwtService.verifyAsync<UserTokenPayload>(token);
    } catch {
      // أي فشل في التحقق يعني أن التوكن غير صالح أو منتهي.
      throw new UnauthorizedException('Invalid or expired token');
    }

    // يتأكد أن بيانات التوكن تحتوي على معرّف رقمي ودور نصّي.
    if (
      !payload ||
      !Number.isInteger(payload.id) ||
      typeof payload.role !== 'string'
    ) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    // التوكن صحيح، لكن المستخدم لا يملك أحد الأدوار المطلوبة للمسار.
    if (!requiredRoles.includes(payload.role as user_role)) {
      throw new ForbiddenException('Insufficient role');
    }

    // يرفق بيانات المستخدم الموثوقة بالطلب لتستخدمها الأجزاء التالية.
    request.user = payload;

    // true تسمح لـ NestJS بمتابعة تنفيذ المسار.
    return true;
  }
}

/*
* UserRoleGuard.guard.ts
* هذا الـ guard يتحقق من صلاحية JWT ودور المستخدم قبل السماح بتنفيذ المسار.
* يقرأ الأدوار المطلوبة من metadata التي يحددها @Roles على المسار أو الـ controller.
 * تسلسل الشغل الذي اتعمل لحل المشكلة:
 * 1. راجعنا user.controller.ts ولاحظنا أن الـ controller يستورد UserRoleGuard.
 * 2. في الملف الحالي، UserRoleGuard.guard.ts، شلنا استيراد وحقن UserController
 *    لأن الـ guard لا يحتاجه، ولأن اعتمادهما على بعض كان يسبب circular import
 *    وخطأ Cannot access 'UserController' before initialization عند تشغيل التطبيق.
 * 3. أكملنا منطق الـ guard: قراءة الأدوار المطلوبة، التحقق من Bearer JWT،
 *    رفض التوكن غير الصالح بـ 401، ورفض الدور غير المطابق بـ 403.
 * 4. في user.module.ts، سجلنا UserRoleGuard ضمن providers ليتمكن NestJS
 *    من إنشائه وحقن JwtService وReflector فيه.
 * 5. أضفنا UserRoleGuard.guard.spec.ts لاختبار السماح للدور الصحيح،
 *    ورفض الدور غير الصحيح، ورفض الطلب بدون توكن.
 * 6. تحققنا من التعديلات بتشغيل الاختبارات والـ build والـ lint؛ وكلها نجحت.
 *    لم نغيّر user.controller.ts؛ راجعناه فقط للتأكد من طريقة استخدام الـ guard.
 */