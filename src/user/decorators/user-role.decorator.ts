import { SetMetadata } from '@nestjs/common';
import { user_role } from '../../utils/user_role.js';


// This decorator is used to set the roles metadata for a route handler in NestJS. It takes one or more user roles as arguments and attaches them to the route handler's metadata. This can be used in conjunction with guards to implement role-based access control (RBAC) in your application.
export const Roles = (...user_role:user_role[]) => SetMetadata('roles', user_role);