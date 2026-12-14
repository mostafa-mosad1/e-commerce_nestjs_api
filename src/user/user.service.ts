import { BadRequestException, Injectable } from '@nestjs/common';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { Repository } from 'typeorm';
import { RegisterUserDto } from './dto/register.dto.js';
import bcrypt from "bcryptjs";
import { loginDto } from './dto/login.dto.js';
import {  JwtService } from '@nestjs/jwt';


@Injectable()
export class UserService {


  constructor(
    @InjectRepository(User)
    private userDB: Repository<User>,
    private jwtService: JwtService
  ) { }

  async createNewUser(registerUserData: RegisterUserDto) {
    if (!registerUserData) {
      throw new BadRequestException('Request body is required');
    }

    const { name, email, password, username } = registerUserData;
    const validNewUser = await this.userDB.findOne({ where: { email } })
    if (validNewUser) throw new BadRequestException("email is already in use")
    const salt = bcrypt.genSaltSync(8);
    const hash = bcrypt.hashSync(password, salt);
    let newUserData = this.userDB.create({
      name,
      username,
      email,
      password: hash
    });
    const user = await this.userDB.save(newUserData);
    return user;
  }

  async loginUser(loginData: loginDto) {
    if (!loginData) {
      throw new BadRequestException('Request body is required');
    }
    const { email, password } = loginData;
    const user = await this.userDB.findOne({ where: { email } });
    if (!user) {
      throw new BadRequestException('Invalid email or password');
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new BadRequestException('Invalid email or password ');
    }

    const payload = {
      id: user.id,
      role: user.role,
    };
    this.generateToken(payload)
    return this.generateToken(payload);
  }

  /**
   * find all users
   * @returns array of users
   */
  findAll() {
    return this.userDB.find();
  }


  /**
   * get current user by id
   * @param id  id of logged in user
   * @returns user form database
   */
  async getCurrentUser(id: number) {
    return this.userDB.findOne({ where: { id } });
  }

  update(id: number, updateUserDto: UpdateUserDto) {
    return `This action updates a #${id} user`;
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }

  generateToken(payload: { id: number, role: string }) {
    return this.jwtService.sign(payload);
  }
}
