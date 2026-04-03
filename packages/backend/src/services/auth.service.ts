import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { AppError, ErrorCodes } from '../lib/errors';
import { RegisterDto, UpdateUserDto, JwtPayload, UserInfo } from '../types';
import { emailService } from './email.service';

const REQUIRED_REGISTER_FIELDS: (keyof RegisterDto)[] = [
  'fullName',
  'email',
  'password',
  'state',
  'lga',
  'ward',
  'td',
  'deviceId',
];

function validateRegisterDto(dto: RegisterDto): void {
  for (const field of REQUIRED_REGISTER_FIELDS) {
    const value = dto[field];
    if (!value || typeof value !== 'string' || value.trim() === '') {
      throw new AppError(400, ErrorCodes.VALIDATION_ERROR, `Field '${field}' is required and must not be empty`);
    }
  }
}

export class AuthService {
  async register(dto: RegisterDto): Promise<UserInfo> {
    validateRegisterDto(dto);

    const passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      const user = await prisma.user.create({
        data: {
          fullName: dto.fullName.trim(),
          email: dto.email.trim().toLowerCase(),
          passwordHash,
          td: dto.td.trim(),
          state: dto.state.trim(),
          lga: dto.lga.trim(),
          ward: dto.ward.trim(),
          deviceId: dto.deviceId.trim(),
          // role defaults to FEP, status defaults to PENDING via Prisma schema
        },
      });

      // Fire-and-forget: don't let email failure break registration
      emailService.sendRegistrationPendingToAdmin(user.fullName, user.email).catch(() => undefined);

      return this.toUserInfo(user);
    } catch (err: unknown) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        const target = (err.meta?.target as string[]) ?? [];
        if (target.includes('email')) {
          throw new AppError(409, ErrorCodes.CONFLICT, 'Email address is already registered');
        }
        if (target.includes('deviceId')) {
          throw new AppError(409, ErrorCodes.CONFLICT, 'Device ID is already assigned');
        }
        throw new AppError(409, ErrorCodes.CONFLICT, 'A unique constraint was violated');
      }
      throw err;
    }
  }

  async login(
    email: string,
    password: string,
    res: Response,
  ): Promise<{ accessToken: string; user: UserInfo }> {
    const genericError = new AppError(401, ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password');

    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!user) throw genericError;

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) throw genericError;

    if (user.status !== 'ACTIVE') throw genericError;

    const payload: JwtPayload = { sub: user.id, role: user.role };

    const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET as string, {
      expiresIn: '15m',
    });

    const refreshToken = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET as string, {
      expiresIn: '8h',
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 8 * 60 * 60 * 1000, // 8 hours in ms
    });

    return { accessToken, user: this.toUserInfo(user) };
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    let payload: JwtPayload;

    try {
      payload = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET as string) as JwtPayload;
    } catch {
      throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'Invalid or expired refresh token');
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.status !== 'ACTIVE') {
      throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'Authentication required');
    }

    const newPayload: JwtPayload = { sub: user.id, role: user.role };
    const accessToken = jwt.sign(newPayload, process.env.ACCESS_TOKEN_SECRET as string, {
      expiresIn: '15m',
    });

    return { accessToken };
  }

  logout(res: Response): void {
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
    });
  }

  async approveUser(id: string) {
    return prisma.user.update({
      where: { id },
      data: { status: 'ACTIVE' },
    });
  }

  async deactivateUser(id: string) {
    return prisma.user.update({
      where: { id },
      data: { status: 'DEACTIVATED' },
    });
  }

  async updateUser(id: string, dto: UpdateUserDto) {
    const data: Partial<UpdateUserDto> = {};
    if (dto.td !== undefined) data.td = dto.td;
    if (dto.state !== undefined) data.state = dto.state;
    if (dto.lga !== undefined) data.lga = dto.lga;
    if (dto.ward !== undefined) data.ward = dto.ward;
    if (dto.deviceId !== undefined) data.deviceId = dto.deviceId;

    return prisma.user.update({ where: { id }, data });
  }

  async listUsers() {
    return prisma.user.findMany({
      where: { role: 'FEP' },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        td: true,
        state: true,
        lga: true,
        ward: true,
        deviceId: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getUserById(id: string) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'User not found');
    }
    return user;
  }

  private toUserInfo(user: {
    id: string;
    fullName: string;
    email: string;
    role: import('@prisma/client').Role;
    td: string;
    state: string;
    lga: string;
    ward: string;
    deviceId: string;
  }): UserInfo {
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      td: user.td,
      state: user.state,
      lga: user.lga,
      ward: user.ward,
      deviceId: user.deviceId,
    };
  }
}

export const authService = new AuthService();
