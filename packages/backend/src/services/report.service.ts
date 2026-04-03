import { Response } from 'express';
import { stringify } from 'csv-stringify';
import prisma from '../lib/prisma';
import { EnrollmentFilters } from '../types';

export class ReportService {
  async getTdSummary(): Promise<{ rows: { td: string; total: number }[]; grandTotal: number }> {
    const groups = await prisma.enrollment.groupBy({
      by: ['td'],
      _sum: { enrollmentFigure: true },
      orderBy: { td: 'asc' },
    });

    const rows = groups.map((g: { td: string; _sum: { enrollmentFigure: number | null } }) => ({
      td: g.td,
      total: g._sum.enrollmentFigure ?? 0,
    }));

    const grandTotal = rows.reduce((sum: number, r: { td: string; total: number }) => sum + r.total, 0);

    return { rows, grandTotal };
  }

  async getBreakdown(
    level: 'state' | 'lga' | 'ward',
    parentField: string,
    parentValue: string,
  ): Promise<{ name: string; total: number }[]> {
    let groupField: 'state' | 'lga' | 'ward';
    let whereClause: Record<string, string>;

    if (level === 'state') {
      groupField = 'state';
      whereClause = { td: parentValue };
    } else if (level === 'lga') {
      groupField = 'lga';
      whereClause = { state: parentValue };
    } else {
      groupField = 'ward';
      whereClause = { lga: parentValue };
    }

    const groups = await prisma.enrollment.groupBy({
      by: [groupField],
      where: whereClause,
      _sum: { enrollmentFigure: true },
      orderBy: { [groupField]: 'asc' },
    });

    return groups.map((g: Record<string, unknown> & { _sum: { enrollmentFigure: number | null } }) => ({
      name: g[groupField] as string,
      total: g._sum.enrollmentFigure ?? 0,
    }));
  }

  async getFiltered(filters: EnrollmentFilters) {
    const where: Record<string, unknown> = {};

    if (filters.td) where['td'] = filters.td;
    if (filters.state) where['state'] = filters.state;
    if (filters.lga) where['lga'] = filters.lga;
    if (filters.ward) where['ward'] = filters.ward;

    if (filters.fepName) {
      where['fep'] = {
        fullName: { contains: filters.fepName, mode: 'insensitive' },
      };
    }

    if (filters.dateFrom || filters.dateTo) {
      const dateFilter: Record<string, Date> = {};
      if (filters.dateFrom) dateFilter['gte'] = new Date(filters.dateFrom);
      if (filters.dateTo) dateFilter['lte'] = new Date(filters.dateTo);
      where['submissionDate'] = dateFilter;
    }

    return prisma.enrollment.findMany({
      where,
      include: {
        fep: {
          select: { fullName: true, deviceId: true },
        },
      },
      orderBy: { submissionDate: 'desc' },
    });
  }

  async exportFiltered(filters: EnrollmentFilters, res: Response): Promise<void> {
    const records = await this.getFiltered(filters);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="enrollment-report.csv"');

    const stringifier = stringify({
      header: true,
      columns: [
        { key: 'sNo', header: 'S/No' },
        { key: 'fepName', header: 'FEP Name' },
        { key: 'state', header: 'State' },
        { key: 'lga', header: 'LGA' },
        { key: 'ward', header: 'Ward' },
        { key: 'deviceId', header: 'Device ID' },
        { key: 'date', header: 'Date' },
        { key: 'enrollmentFigure', header: 'Enrollment Figure' },
        { key: 'issues', header: 'Issues/Complaints' },
      ],
    });

    stringifier.pipe(res);

    records.forEach((record: Awaited<ReturnType<typeof this.getFiltered>>[number], index: number) => {
      stringifier.write({
        sNo: index + 1,
        fepName: record.fep.fullName,
        state: record.state,
        lga: record.lga,
        ward: record.ward,
        deviceId: record.deviceId,
        date: record.submissionDate.toISOString().slice(0, 10),
        enrollmentFigure: record.enrollmentFigure,
        issues: record.issues ?? '',
      });
    });

    stringifier.end();
  }

  async exportTdSummary(res: Response): Promise<void> {
    const { rows, grandTotal } = await this.getTdSummary();

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="td-summary.csv"');

    const stringifier = stringify({
      header: true,
      columns: [
        { key: 'td', header: 'TD' },
        { key: 'total', header: 'Total Enrollment' },
        { key: 'grandTotal', header: 'Grand Total' },
      ],
    });

    stringifier.pipe(res);

    rows.forEach((row, index) => {
      stringifier.write({
        td: row.td,
        total: row.total,
        grandTotal: index === rows.length - 1 ? grandTotal : '',
      });
    });

    stringifier.end();
  }
}

export const reportService = new ReportService();
