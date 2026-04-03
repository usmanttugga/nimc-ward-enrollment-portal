import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

export default function SubmissionFormPage() {
  const { user } = useAuth();

  const [date, setDate] = useState(todayISO());
  const [enrollmentFigure, setEnrollmentFigure] = useState('');
  const [issues, setIssues] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      await apiClient.post('/enrollments', {
        submissionDate: date,
        enrollmentFigure: Number(enrollmentFigure),
        issues: issues.trim() || null,
      });
      setSuccess(true);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { message?: string } } };
      if (axiosErr.response?.status === 409) {
        setErrorMsg('A record for this date already exists.');
      } else {
        setErrorMsg(
          axiosErr.response?.data?.message ?? 'An unexpected error occurred. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-green-50 flex items-center justify-center p-6">
        <div className="rounded-xl border border-green-200 bg-white p-8 shadow-sm text-center max-w-md w-full">
          <div className="mb-4 text-5xl">✅</div>
          <h2 className="text-xl font-bold text-green-700 mb-2">Submission Successful</h2>
          <p className="text-gray-600 mb-6">Your enrollment data has been recorded.</p>
          <Link
            to="/dashboard/fep"
            className="inline-block rounded-lg bg-green-600 px-6 py-2 text-sm font-semibold text-white hover:bg-green-700 transition-colors"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-green-50 p-6">
      <div className="mx-auto max-w-lg space-y-6">
        <div className="flex items-center gap-3">
          <Link to="/dashboard/fep" className="text-green-600 hover:underline text-sm">
            ← Back to Dashboard
          </Link>
        </div>

        <div className="rounded-xl border border-green-200 bg-white p-6 shadow-sm">
          <h1 className="mb-6 text-xl font-bold text-green-800">Submit Today's Enrollment</h1>

          {/* Read-only user info */}
          {user && (
            <div className="mb-6 rounded-lg bg-green-50 border border-green-100 p-4 text-sm">
              <p className="mb-2 font-semibold text-green-700">Your Details (read-only)</p>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-700">
                <dt className="text-gray-500">State</dt>
                <dd>{user.state}</dd>
                <dt className="text-gray-500">LGA</dt>
                <dd>{user.lga}</dd>
                <dt className="text-gray-500">Ward</dt>
                <dd>{user.ward}</dd>
                <dt className="text-gray-500">TD</dt>
                <dd>{user.td}</dd>
                <dt className="text-gray-500">Device ID</dt>
                <dd>{user.deviceId}</dd>
              </dl>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Date */}
            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-1">
                Date
              </label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              />
            </div>

            {/* Enrollment Figure */}
            <div>
              <label htmlFor="enrollmentFigure" className="block text-sm font-medium text-gray-700 mb-1">
                Enrollment Figure
              </label>
              <input
                id="enrollmentFigure"
                type="number"
                min={0}
                value={enrollmentFigure}
                onChange={(e) => setEnrollmentFigure(e.target.value)}
                required
                placeholder="0"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              />
            </div>

            {/* Issues / Complaints */}
            <div>
              <label htmlFor="issues" className="block text-sm font-medium text-gray-700 mb-1">
                Issues / Complaints <span className="text-gray-400">(optional)</span>
              </label>
              <textarea
                id="issues"
                value={issues}
                onChange={(e) => setIssues(e.target.value)}
                rows={4}
                placeholder="Describe any issues or complaints..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500 resize-none"
              />
            </div>

            {/* Error message */}
            {errorMsg && (
              <p className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-600">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-green-600 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? 'Submitting...' : 'Submit Enrollment'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
