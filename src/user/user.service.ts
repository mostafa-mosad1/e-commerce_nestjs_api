import { BadRequestException, Injectable } from '@nestjs/common';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { Repository } from 'typeorm';
import { RegisterUserDto } from './dto/register.dto.js';
import bcrypt from "bcryptjs";
import { loginDto } from './dto/login.dto.js';
import {  JwtService } from '@nestjs/jwt';
import { user_role } from '../utils/user_role.js';


@Injectable()
export class UserService {

  // يحقن مستودع المستخدمين للتعامل مع قاعدة البيانات، وخدمة JWT لإنشاء التوكنات.
  constructor(
    @InjectRepository(User)
    private userDB: Repository<User>,
    private jwtService: JwtService
  ) { }

  // يسجل مستخدمًا جديدًا بعد التأكد من البيانات وعدم استخدام البريد مسبقًا.
  async createNewUser(registerUserData: RegisterUserDto) {
    // يرفض الطلب إذا لم تصل بيانات التسجيل.
    if (!registerUserData) {
      throw new BadRequestException('Request body is required');
    }

    // يستخرج الحقول المطلوبة لإنشاء المستخدم.
    const { name, email, password, username } = registerUserData;

    // يمنع إنشاء أكثر من حساب بالبريد الإلكتروني نفسه.
    const validNewUser = await this.userDB.findOne({ where: { email } })
    if (validNewUser) throw new BadRequestException("email is already in use")

    // يجزّئ كلمة المرور قبل تخزينها بدل حفظها كنص صريح.
    const salt = bcrypt.genSaltSync(8);
    const hash = bcrypt.hashSync(password, salt);

    // ينشئ كيان المستخدم بالقيم التي ستُحفظ في قاعدة البيانات.
    let newUserData = this.userDB.create({
      name,
      username,
      email,
      password: hash
    });

    // يحفظ المستخدم الجديد ثم يرجع نتيجة الحفظ.
    const user = await this.userDB.save(newUserData);
    return user;
  }

  // يتحقق من بيانات تسجيل الدخول ويرجع JWT عند نجاح التحقق.
  async loginUser(loginData: loginDto) {
    // يرفض الطلب إذا لم تصل بيانات تسجيل الدخول.
    if (!loginData) {
      throw new BadRequestException('Request body is required');
    }

    // يستخرج البريد وكلمة المرور من بيانات الطلب.
    const { email, password } = loginData;

    // يبحث عن الحساب المرتبط بالبريد الإلكتروني.
    const user = await this.userDB.findOne({ where: { email } });
    if (!user) {
      throw new BadRequestException('Invalid email or password');
    }

    // يقارن كلمة المرور المرسلة بتجزئتها المخزنة في قاعدة البيانات.
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new BadRequestException('Invalid email or password ');
    }

    // يجهز البيانات التي ستُضمّن داخل JWT بعد نجاح تسجيل الدخول.
    const payload = {
      id: user.id,
      role: user.role,
    };

    // هذا الاستدعاء ينشئ توكنًا ولا يستخدم قيمته؛ الاستدعاء التالي هو الذي يُرجع التوكن.
    this.generateToken(payload)
    return this.generateToken(payload);
  }

  // يرجع جميع سجلات المستخدمين من قاعدة البيانات.
  findAll() {
    return this.userDB.find();
  }


  // يبحث عن مستخدم باستخدام المعرّف المستخرج من بيانات التوكن.
  async getCurrentUser(id: number) {
    return this.userDB.findOne({ where: { id } });
  }

  /*
   * تدفق تحديث المستخدم:
   * - UserRoleGuard يتحقق من التوكن ويضع بياناته في req.user.
   * - UserController يرسل req.user.id و UpdateUserDto إلى هذا الميثود.
   * - هذا الميثود يستخدم userDB (Repository<User>) لجلب المستخدم وتحديثه في قاعدة البيانات.
   * - كلمة المرور الجديدة تُجزّأ قبل حفظ المستخدم.
   */
  // يحدّث الحقول المرسلة للمستخدم، مع إبقاء الحقول غير المرسلة كما هي.
  async update(id: number, updateUserDto: UpdateUserDto) {
    // يتأكد من وجود جسم الطلب قبل محاولة قراءة حقوله.
    if (!updateUserDto) {
      throw new BadRequestException('Request body is required');
    }

    // يجلب المستخدم المطلوب تحديثه.
    const user = await this.userDB.findOne({ where: { id } });
    if (!user) {
      throw new BadRequestException('User not found');
    }

    // يحدّث الاسم فقط إذا أُرسل ضمن الطلب.
    if (updateUserDto.name !== undefined) {
      user.name = updateUserDto.name;
    }

    // يحدّث اسم المستخدم فقط إذا أُرسل ضمن الطلب.
    if (updateUserDto.username !== undefined) {
      user.username = updateUserDto.username;
    }

    // يجزّئ كلمة المرور الجديدة قبل تخزينها، إذا أُرسلت.
    if (updateUserDto.password !== undefined) {
      user.password = this.decryptToken(updateUserDto.password);
    }

    // يحفظ التغييرات ويرجع سجل المستخدم بعد التحديث.
    return this.userDB.save(user);

  }
  /**
   * 
   * @param id
   * @param updateUserDto 
   * @returns 
   */
  async updateUser (id: number, updateUserDto: UpdateUserDto) {
    const {name,username,password} = updateUserDto;
    const user = await this.userDB.findOne({ where: { id } });
    if (!user) {
      throw new BadRequestException('User not found');
    }
    user.name = name ?? user.name;
    user.username = username ?? user.username;
    user.password = password ? await this.decryptToken(password) : user.password;
    return this.userDB.save(user);
  }

  // هذه الدالة لا تحذف المستخدم حاليًا؛ ترجع رسالة فقط.
  /**
   * Removes a user from the database. can only be done by the user themselves or an admin.
   * @param id  the id of the user to be removed
   * @param payload  the payload of the user making the request, containing their role
   * @returns  a message indicating whether the user was removed or not
   */
  async remove(id: number , payload : { role: string }) {
    const user = await this.userDB.findOne({where: {id}})
    if(!user) throw new BadRequestException('User not found');
    if(user.id == id || payload.role == user_role.admin) {
      this.userDB.remove(user);
      return {message: `User with id ${id} has been removed`};
    }else {
      throw new BadRequestException('You are not authorized to delete this user');
    }
  }

  // يوقّع البيانات باستخدام إعدادات JwtService ويرجع نص التوكن.
  generateToken(payload: { id: number, role: string }) {
    return this.jwtService.sign(payload);
  }

  // الاسم مضلل: هذه الدالة تجزّئ النص باستخدام bcrypt ولا تفك تشفيره.
  /**
   * hashes the provided password using bcrypt.
   * @param password  plain text password to be hashed
   * @returns hashed password
   */
  decryptToken(password: string) {
    const slat =bcrypt.genSaltSync(8) ;
    return bcrypt.hashSync(password, slat);
  }
}
