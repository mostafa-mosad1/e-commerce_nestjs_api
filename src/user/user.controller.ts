import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, UsePipes, ValidationPipe, HttpCode, HttpStatus, Header, Headers, Request, Req, UseGuards, Put } from '@nestjs/common';
import { UserService } from './user.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { RegisterUserDto } from './dto/register.dto.js';
import { loginDto } from './dto/login.dto.js';
import { UserGuard, type AuthenticatedRequest } from './guard/user.guard.js';
import { User } from './entities/user.entity.js';
import { Roles } from './decorators/user-role.decorator.js';
import { user_role } from '../utils/user_role.js';
import { UserRoleGuard } from './guard/UserRoleGuard.guard.js';

@Controller('api/v1/user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post("/auth/register")
  @UsePipes(new ValidationPipe({ whitelist: true }))
  create(@Body() createUserDto: RegisterUserDto) {
    return this.userService.createNewUser(createUserDto);
  }

  @Post("/auth/login")
  @UsePipes(new ValidationPipe({ whitelist: true }))
  // consider adding @HttpCode(HttpStatus.OK) to set the response status code to 200 instead of 201 because post method is for successful login
  @HttpCode(HttpStatus.OK)
  login(@Body() loginData: loginDto) {
    return this.userService.loginUser(loginData);
  }

  /*
   * It returns all users in the database.
   * In a production environment, this endpoint should be removed or protected with proper authentication and authorization.
   */

  @Get('/auth/all-users')
  @Roles(user_role.admin)
  @UseGuards(UserRoleGuard)
  findAll() : Promise<User[]> {
    return this.userService.findAll();
  }
  /*
    * It returns the current user based on the JWT token provided in the request headers.
    * This endpoint is protected by the UserRoleGuard, which checks for a valid JWT token and required roles.
    * The UserRoleGuard extracts the user information from the token and attaches it to the request object.
    * The getCurrentUser method then retrieves the current user's information from the database using the user ID from the token.
    */
  @Get('/current-user')
  @UseGuards(UserGuard)
  getCurrentUser(@Req() req: AuthenticatedRequest) {
    return this.userService.getCurrentUser(req.user.id);
  }

  // @Put()
  // @Roles(user_role.admin, user_role.user)
  // @UseGuards(UserRoleGuard)
  // update(@Req() req: AuthenticatedRequest, @Body() updateUserDto: UpdateUserDto) {
  //   return this.userService.update(req.user.id, updateUserDto);
  // }

  @Put()
  @Roles(user_role.admin, user_role.user)
  @UseGuards(UserRoleGuard)
  update(@Req() req: AuthenticatedRequest, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.updateUser(req.user.id, updateUserDto);
  }

  @Delete(':id')
  @Roles(user_role.admin, user_role.user)
  @UseGuards(UserRoleGuard)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: AuthenticatedRequest) {
    return this.userService.remove(id, req.user);
  }
}
