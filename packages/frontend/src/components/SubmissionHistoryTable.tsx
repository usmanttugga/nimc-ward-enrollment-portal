interface Submission {
  id: string;
  submissionDate: string;
  enrollmentFigure: number;
  issues: string | null;
}

interface Props {
  data: Submission[];
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export default function SubmissionHistoryTable({
  data,
  total,
  page,
  pageSize,
  onPageChange,
}: Props) {
  const totalPages = Math.ceil(total / pageSize);
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Enrollment Figure</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Issues / Complaints</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {data.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-gray-400">
                  No submissions yet.
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-700">
                    {new Date(row.submissionDate).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 text-gray-700">{row.enrollmentFigure.toLocaleString()}</td>
                  <td className="px-4 py-3 text-gray-500">{row.issues ?? '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
          <span>
            Page {page} of {totalPages} &mdash; {total} record{total !== 1 ? 's' : ''}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={!hasPrev}
              className="rounded border border-gray-300 px-3 py-1 disabled:opacity-40 hover:bg-gray-100 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={!hasNext}
              className="rounded border border-gray-300 px-3 py-1 disabled:opacity-40 hover:bg-gray-100 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
