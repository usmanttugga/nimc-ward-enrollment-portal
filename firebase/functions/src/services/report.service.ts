import { Response } from 'express';
import { stringify } from 'csv-stringify';
import { db } from '../lib/firebase';
import { EnrollmentDoc, EnrollmentFilters, UserDoc } from '../types';

export class ReportService {
  async getTdSummary(): Promise<{ rows: { td: string; total: number }[]; grandTotal: number }> {
    const snap = await db.collection('enrollments').get();

    const tdMap = new Map<string, number>();
    snap.docs.forEach((doc) => {
      const data = doc.data() as EnrollmentDoc;
      tdMap.set(data.td, (tdMap.get(data.td) ?? 0) + data.enrollmentFigure);
    });

    const rows = Array.from(tdMap.entries())
      .map(([td, total]) => ({ td, total }))
      .sort((a, b) => a.td.localeCompare(b.td));

    const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

    return { rows, grandTotal };
  }

  async getBreakdown(
    level: 'state' | 'lga' | 'ward',
    parentField: string,
    parentValue: string,
  ): Promise<{ name: string; total: number }[]> {
    let groupField: 'state' | 'lga' | 'ward';
    let filterField: string;

    if (level === 'state') {
      groupField = 'state';
      filterField = 'td';
    } else if (level === 'lga') {
      groupField = 'lga';
      filterField = 'state';
    } else {
      groupField = 'ward';
      filterField = 'lga';
    }

    const snap = await db.collection('enrollments').where(filterField, '==', parentValue).get();

    const groupMap = new Map<string, number>();
    snap.docs.forEach((doc) => {
      const data = doc.data() as EnrollmentDoc;
      const key = data[groupField] as string;
      groupMap.set(key, (groupMap.get(key) ?? 0) + data.enrollmentFigure);
    });

    return Array.from(groupMap.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  async getFiltered(filters: EnrollmentFilters) {
    let query: FirebaseFirestore.Query = db.collection('enrollments');

    if (filters.td) query = query.where('td', '==', filters.td);
    if (filters.state) query = query.where('state', '==', filters.state);
    if (filters.lga) query = query.where('lga', '==', filters.lga);
    if (filters.ward) query = query.where('ward', '==', filters.ward);
    if (filters.dateFrom) query = query.where('submissionDate', '>=', filters.dateFrom);
    if (filters.dateTo) query = query.where('submissionDate', '<=', filters.dateTo);

    const snap = await query.orderBy('submissionDate', 'desc').get();

    // Fetch all FEP names for fepName filter (Firestore doesn't support cross-collection joins)
    const fepCache = new Map<string, UserDoc>();

    const results = await Promise.all(
      snap.docs.map(async (doc) => {
        const data = doc.data() as EnrollmentDoc;

        if (!fepCache.has(data.fepId)) {
          const fepDoc = await db.collection('users').doc(data.fepId).get();
          if (fepDoc.exists) {
            fepCache.set(data.fepId, fepDoc.data() as UserDoc);
          }
        }

        const fep = fepCache.get(data.fepId);
        return {
          id: doc.id,
          ...data,
          receivedAt: data.receivedAt.toDate().toISOString(),
          fep: fep ? { fullName: fep.fullName, deviceId: fep.deviceId } : { fullName: '', deviceId: data.deviceId },
        };
      }),
    );

    // Apply fepName filter in memory (case-insensitive contains)
    if (filters.fepName) {
      const needle = filters.fepName.toLowerCase();
      return results.filter((r) => r.fep.fullName.toLowerCase().includes(needle));
    }

    return results;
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

    records.forEach((record, index) => {
      stringifier.write({
        sNo: index + 1,
        fepName: record.fep.fullName,
        state: record.state,
        lga: record.lga,
        ward: record.ward,
        deviceId: record.deviceId,
        date: record.submissionDate,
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
