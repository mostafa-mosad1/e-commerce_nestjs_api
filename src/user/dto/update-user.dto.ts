import { PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto.js';
import { IsNotEmpty, IsOptional, Length } from 'class-validator';

export class UpdateUserDto extends PartialType(CreateUserDto) {
    @Length(5, 50)
    @IsOptional()
    name?: string;
    @Length(5, 50)
    @IsOptional()
    username?: string;
    @Length(8, 100)
    @IsNotEmpty()
    @IsOptional()
    password?: string;
}
