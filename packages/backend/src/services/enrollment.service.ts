import { Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { AppError, ErrorCodes } from '../lib/errors';
import { SubmitEnrollmentDto } from '../types';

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

    // Look up the FEP user to get their geographic and device info
    const fep = await prisma.user.findUnique({ where: { id: fepId } });
    if (!fep) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'FEP user not found');
    }

    try {
      const enrollment = await prisma.enrollment.create({
        data: {
          fepId,
          td: fep.td,
          state: fep.state,
          lga: fep.lga,
          ward: fep.ward,
          deviceId: fep.deviceId,
          submissionDate: parsedDate,
          enrollmentFigure: dto.enrollmentFigure,
          issues: dto.issues,
        },
      });
      return enrollment;
    } catch (err: unknown) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new AppError(409, ErrorCodes.CONFLICT, 'A record for this date already exists');
      }
      throw err;
    }
  }

  async getHistory(fepId: string, page: number, pageSize: number) {
    const [data, total, aggregate] = await Promise.all([
      prisma.enrollment.findMany({
        where: { fepId },
        orderBy: { submissionDate: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.enrollment.count({ where: { fepId } }),
      prisma.enrollment.aggregate({
        where: { fepId },
        _sum: { enrollmentFigure: true },
      }),
    ]);

    return {
      data,
      total,
      cumulativeTotal: aggregate._sum.enrollmentFigure ?? 0,
      page,
      pageSize,
    };
  }

  async getById(id: string) {
    const enrollment = await prisma.enrollment.findUnique({
      where: { id },
      include: {
        fep: {
          select: {
            fullName: true,
            email: true,
            deviceId: true,
          },
        },
      },
    });

    if (!enrollment) {
      throw new AppError(404, ErrorCodes.NOT_FOUND, 'Enrollment not found');
    }

    return enrollment;
  }
}

export const enrollmentService = new EnrollmentService();
