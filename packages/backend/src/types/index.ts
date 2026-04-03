import { Role, AccountStatus } from '@prisma/client';

export { Role, AccountStatus };

export interface RegisterDto {
  fullName: string;
  email: string;
  password: string;
  state: string;
  lga: string;
  ward: string;
  td: string;
  deviceId: string;
}

export interface UpdateUserDto {
  td?: string;
  state?: string;
  lga?: string;
  ward?: string;
  deviceId?: string;
}

export interface JwtPayload {
  sub: string;
  role: Role;
}

export interface SubmitEnrollmentDto {
  submissionDate: string; // ISO date string YYYY-MM-DD
  enrollmentFigure: number;
  issues?: string;
}

export interface UserInfo {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  td: string;
  state: string;
  lga: string;
  ward: string;
  deviceId: string;
}

export interface EnrollmentFilters {
  td?: string;
  state?: string;
  lga?: string;
  ward?: string;
  fepName?: string;
  dateFrom?: string;
  dateTo?: string;
}
