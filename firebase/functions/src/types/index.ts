export type Role = 'ADMIN' | 'FEP';
export type AccountStatus = 'PENDING' | 'ACTIVE' | 'DEACTIVATED';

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

export interface UserDoc {
  fullName: string;
  email: string;
  passwordHash: string;
  role: Role;
  status: AccountStatus;
  td: string;
  state: string;
  lga: string;
  ward: string;
  deviceId: string;
  createdAt: FirebaseFirestore.Timestamp;
}

export interface EnrollmentDoc {
  fepId: string;
  td: string;
  state: string;
  lga: string;
  ward: string;
  deviceId: string;
  submissionDate: string; // YYYY-MM-DD string
  enrollmentFigure: number;
  issues?: string;
  receivedAt: FirebaseFirestore.Timestamp;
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
