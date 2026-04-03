import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import SubmissionHistoryTable from '../components/SubmissionHistoryTable';

interface Submission {
  id: string;
  submissionDate: string;
  enrollmentFigure: number;
  issues: string | null;
}

interface EnrollmentsResponse {
  data: Submission[];
  total: number;
  page: number;
  pageSize: number;
  cumulativeTotal: number;
}

export default function FepDashboard() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrollmentsResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 20;

  useEffect(() => {
    fetchEnrollments(page);
  }, [page]);

  async function fetchEnrollments(p: number) {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<EnrollmentsResponse>(
        `/enrollments/me?page=${p}&pageSize=${pageSize}`
      );
      setEnrollments(data);
    } catch {
      setError('Failed to load enrollment history. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-green-50 p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-green-800">FEP Dashboard</h1>
          <Link
            to="/dashboard/fep/submit"
            className="rounded-lg bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700 transition-colors"
          >
            Submit Today's Enrollment
          </Link>
        </div>

        {/* Info Card */}
        {user && (
          <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-green-700">
              Your Assignment
            </h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-gray-500">Ward</dt>
                <dd className="font-medium text-gray-800">{user.ward}</dd>
              </div>
              <div>
                <dt className="text-gray-500">LGA</dt>
                <dd className="font-medium text-gray-800">{user.lga}</dd>
              </div>
              <div>
                <dt className="text-gray-500">State</dt>
                <dd className="font-medium text-gray-800">{user.state}</dd>
              </div>
              <div>
                <dt className="text-gray-500">TD</dt>
                <dd className="font-medium text-gray-800">{user.td}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Device ID</dt>
                <dd className="font-medium text-gray-800">{user.deviceId}</dd>
              </div>
            </dl>
          </div>
        )}

        {/* Cumulative Total */}
        {enrollments && (
          <div className="rounded-xl border border-green-300 bg-green-600 p-5 text-white shadow-sm">
            <p className="text-sm font-medium uppercase tracking-wide text-green-100">
              Cumulative Total Enrollments
            </p>
            <p className="mt-1 text-4xl font-bold">
              {enrollments.cumulativeTotal.toLocaleString()}
            </p>
          </div>
        )}

        {/* Submission History */}
        <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-green-700">
            Submission History
          </h2>

          {loading && (
            <p className="py-6 text-center text-gray-400">Loading...</p>
          )}

          {error && (
            <p className="py-6 text-center text-red-500">{error}</p>
          )}

          {!loading && !error && enrollments && (
            <SubmissionHistoryTable
              data={enrollments.data}
              total={enrollments.total}
              page={enrollments.page}
              pageSize={enrollments.pageSize}
              onPageChange={setPage}
            />
          )}
        </div>
      </div>
    </div>
  );
}
