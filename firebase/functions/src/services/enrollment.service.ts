import * as admin from 'firebase-admin';
import { db } from '../lib/firebase';
import { AppError, ErrorCodes } from '../lib/errors';
import { SubmitEnrollmentDto, EnrollmentDoc, UserDoc } from '../types';

export class EnrollmentService {
  async submit(fepId: string, dto: SubmitEnrollmentDto) {
    // Validate enrollmentFigure is a non-negative integer
    if (
      dto.enrollmentFigure === undefined ||
      dto.enrollmentFigure === null ||
      !Number.isInteger(dto.enrollmentFigure) ||
      dto.enrollmentFigure < 0
    ) {
      throw new AppError(400, ErrorCodes.VALIDATION_ERROR, 'enrollmentFigure must be a non-negative integer');
    }

    // Validate submissionDate is present and a valid date string
    if (!dto.submissionDate || typeof dto.submissionDate !== 'string' || dto.submissionDate.trim() === '') {
      throw new AppError(400, ErrorCodes.VALIDATION_ERROR, 'submissionDate is required');
    }
    const parsedDate = new Date(dto.submissionDate);
    if (isNaN(parsedDate.getTime())) {
      throw new AppError(400, ErrorCodes.VALIDATION_ERROR, 'submissionDate must be a valid date string');
    }

    // Normalize to YYYY-MM-DD
    const submissionDate = dto.submissionDate.trim().slice(0, 10);

    // Look up the FEP user to get their geographic and device info
    const fepDoc = await db.collection('users').doc(fepId).get();
    if (!fepDoc.exists) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'FEP user not found');
    }
    const fep = fepDoc.data() as UserDoc;

    // Check for duplicate submission (same fepId + submissionDate)
    const dupSnap = await db
      .collection('enrollments')
      .where('fepId', '==', fepId)
      .where('submissionDate', '==', submissionDate)
      .get();

    if (!dupSnap.empty) {
      throw new AppError(409, ErrorCodes.CONFLICT, 'A record for this date already exists');
    }

    const enrollmentData: EnrollmentDoc = {
      fepId,
      td: fep.td,
      state: fep.state,
      lga: fep.lga,
      ward: fep.ward,
      deviceId: fep.deviceId,
      submissionDate,
      enrollmentFigure: dto.enrollmentFigure,
      issues: dto.issues,
      receivedAt: admin.firestore.Timestamp.now(),
    };

    const docRef = await db.collection('enrollments').add(enrollmentData);

    return {
      id: docRef.id,
      ...enrollmentData,
      receivedAt: enrollmentData.receivedAt.toDate().toISOString(),
    };
  }

  async getHistory(fepId: string, page: number, pageSize: number) {
    const allSnap = await db
      .collection('enrollments')
      .where('fepId', '==', fepId)
      .orderBy('submissionDate', 'desc')
      .get();

    const total = allSnap.size;
    const cumulativeTotal = allSnap.docs.reduce((sum, doc) => {
      const data = doc.data() as EnrollmentDoc;
      return sum + (data.enrollmentFigure ?? 0);
    }, 0);

    const start = (page - 1) * pageSize;
    const pageDocs = allSnap.docs.slice(start, start + pageSize);

    const data = pageDocs.map((doc) => {
      const d = doc.data() as EnrollmentDoc;
      return {
        id: doc.id,
        ...d,
        receivedAt: d.receivedAt.toDate().toISOString(),
      };
    });

    return { data, total, cumulativeTotal, page, pageSize };
  }

  async getById(id: string) {
    const doc = await db.collection('enrollments').doc(id).get();
    if (!doc.exists) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'Enrollment not found');
    }

    const data = doc.data() as EnrollmentDoc;

    // Fetch FEP info
    const fepDoc = await db.collection('users').doc(data.fepId).get();
    const fepData = fepDoc.exists ? (fepDoc.data() as UserDoc) : null;

    return {
      id: doc.id,
      ...data,
      receivedAt: data.receivedAt.toDate().toISOString(),
      fep: fepData
        ? {
            fullName: fepData.fullName,
            email: fepData.email,
            deviceId: fepData.deviceId,
          }
        : null,
    };
  }
}

export const enrollmentService = new EnrollmentService();
