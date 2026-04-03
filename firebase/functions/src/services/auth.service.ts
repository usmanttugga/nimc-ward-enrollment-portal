import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Response } from 'express';
import * as admin from 'firebase-admin';
import { db } from '../lib/firebase';
import { AppError, ErrorCodes } from '../lib/errors';
import { RegisterDto, UpdateUserDto, JwtPayload, UserInfo, UserDoc } from '../types';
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

function toUserInfo(id: string, data: UserDoc): UserInfo {
  return {
    id,
    fullName: data.fullName,
    email: data.email,
    role: data.role,
    td: data.td,
    state: data.state,
    lga: data.lga,
    ward: data.ward,
    deviceId: data.deviceId,
  };
}

export class AuthService {
  async register(dto: RegisterDto): Promise<UserInfo> {
    validateRegisterDto(dto);

    const email = dto.email.trim().toLowerCase();
    const deviceId = dto.deviceId.trim();

    // Check for duplicate email
    const emailSnap = await db.collection('users').where('email', '==', email).get();
    if (!emailSnap.empty) {
      throw new AppError(409, ErrorCodes.CONFLICT, 'Email address is already registered');
    }

    // Check for duplicate deviceId
    const deviceSnap = await db.collection('users').where('deviceId', '==', deviceId).get();
    if (!deviceSnap.empty) {
      throw new AppError(409, ErrorCodes.CONFLICT, 'Device ID is already assigned');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const userData: UserDoc = {
      fullName: dto.fullName.trim(),
      email,
      passwordHash,
      role: 'FEP',
      status: 'PENDING',
      td: dto.td.trim(),
      state: dto.state.trim(),
      lga: dto.lga.trim(),
      ward: dto.ward.trim(),
      deviceId,
      createdAt: admin.firestore.Timestamp.now(),
    };

    const docRef = await db.collection('users').add(userData);

    // Fire-and-forget: don't let email failure break registration
    emailService.sendRegistrationPendingToAdmin(userData.fullName, userData.email).catch(() => undefined);

    return toUserInfo(docRef.id, userData);
  }

  async login(
    email: string,
    password: string,
    res: Response,
  ): Promise<{ accessToken: string; user: UserInfo }> {
    const genericError = new AppError(401, ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password');

    const snap = await db.collection('users').where('email', '==', email.trim().toLowerCase()).get();
    if (snap.empty) throw genericError;

    const doc = snap.docs[0];
    const user = doc.data() as UserDoc;

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatch) throw genericError;

    if (user.status !== 'ACTIVE') throw genericError;

    const payload: JwtPayload = { sub: doc.id, role: user.role };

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
      maxAge: 8 * 60 * 60 * 1000,
    });

    return { accessToken, user: toUserInfo(doc.id, user) };
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    let payload: JwtPayload;

    try {
      payload = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET as string) as JwtPayload;
    } catch {
      throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'Invalid or expired refresh token');
    }

    const doc = await db.collection('users').doc(payload.sub).get();
    if (!doc.exists) {
      throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'Authentication required');
    }

    const user = doc.data() as UserDoc;
    if (user.status !== 'ACTIVE') {
      throw new AppError(401, ErrorCodes.UNAUTHORIZED, 'Authentication required');
    }

    const newPayload: JwtPayload = { sub: doc.id, role: user.role };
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

  async approveUser(id: string): Promise<UserInfo & { status: string }> {
    await db.collection('users').doc(id).update({ status: 'ACTIVE' });
    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) throw new AppError(404, ErrorCodes.NOT_FOUND, 'User not found');
    const data = doc.data() as UserDoc;
    return { ...toUserInfo(id, data), status: data.status };
  }

  async deactivateUser(id: string): Promise<UserInfo & { status: string }> {
    await db.collection('users').doc(id).update({ status: 'DEACTIVATED' });
    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) throw new AppError(404, ErrorCodes.NOT_FOUND, 'User not found');
    const data = doc.data() as UserDoc;
    return { ...toUserInfo(id, data), status: data.status };
  }

  async updateUser(id: string, dto: UpdateUserDto): Promise<UserInfo & { status: string }> {
    const data: Partial<UpdateUserDto> = {};
    if (dto.td !== undefined) data.td = dto.td;
    if (dto.state !== undefined) data.state = dto.state;
    if (dto.lga !== undefined) data.lga = dto.lga;
    if (dto.ward !== undefined) data.ward = dto.ward;
    if (dto.deviceId !== undefined) data.deviceId = dto.deviceId;

    await db.collection('users').doc(id).update(data);
    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) throw new AppError(404, ErrorCodes.NOT_FOUND, 'User not found');
    const userData = doc.data() as UserDoc;
    return { ...toUserInfo(id, userData), status: userData.status };
  }

  async listUsers(): Promise<Array<UserInfo & { status: string; createdAt: string }>> {
    const snap = await db.collection('users').where('role', '==', 'FEP').get();
    return snap.docs
      .map((doc) => {
        const data = doc.data() as UserDoc;
        return {
          ...toUserInfo(doc.id, data),
          status: data.status,
          createdAt: data.createdAt.toDate().toISOString(),
        };
      })
      .sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
  }

  async getUserById(id: string): Promise<UserDoc & { id: string }> {
    const doc = await db.collection('users').doc(id).get();
    if (!doc.exists) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'User not found');
    }
    return { id: doc.id, ...(doc.data() as UserDoc) };
  }
}

export const authService = new AuthService();
