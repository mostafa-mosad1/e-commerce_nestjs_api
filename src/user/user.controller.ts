import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe, UsePipes, ValidationPipe, HttpCode, HttpStatus, Header, Headers, Request, Req, UseGuards } from '@nestjs/common';
import { UserService } from './user.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { RegisterUserDto } from './dto/register.dto.js';
import { loginDto } from './dto/login.dto.js';
import { UserGuard, type AuthenticatedRequest } from './guard/user.guard.js';

@Controller('user')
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

  @Get('/auth/findAll')
  findAll() {
    return this.userService.findAll();
  }

  @Get('/current-user')
  @UseGuards(UserGuard)
  getCurrentUser(@Req() req: AuthenticatedRequest) {
    return this.userService.getCurrentUser(req.user.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(+id, updateUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userService.remove(+id);
  }
}
