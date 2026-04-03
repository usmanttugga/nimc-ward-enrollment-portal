import { useState } from 'react';
import ExportButton from '../components/ExportButton';

interface Filters {
  td: string;
  state: string;
  lga: string;
  ward: string;
  fepName: string;
  dateFrom: string;
  dateTo: string;
}

const EMPTY_FILTERS: Filters = {
  td: '',
  state: '',
  lga: '',
  ward: '',
  fepName: '',
  dateFrom: '',
  dateTo: '',
};

function toParams(filters: Filters): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.td) params['td'] = filters.td;
  if (filters.state) params['state'] = filters.state;
  if (filters.lga) params['lga'] = filters.lga;
  if (filters.ward) params['ward'] = filters.ward;
  if (filters.fepName) params['fepName'] = filters.fepName;
  if (filters.dateFrom) params['dateFrom'] = filters.dateFrom;
  if (filters.dateTo) params['dateTo'] = filters.dateTo;
  return params;
}

function hasFilters(filters: Filters): boolean {
  return Object.values(filters).some((v) => v !== '');
}

export default function AdminReportsPage() {
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Filters | null>(null);

  const set = (field: keyof Filters) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => setDraft((prev) => ({ ...prev, [field]: e.target.value }));

  const applyFilters = () => setApplied({ ...draft });

  const filtersApplied = applied !== null && hasFilters(applied);
  const exportParams = applied ? toParams(applied) : {};

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-green-800 mb-6">Reports &amp; Exports</h1>

        {/* Filter controls */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Filter Enrollment Data</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* TD */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">TD</label>
              <select
                value={draft.td}
                onChange={set('td')}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="">All</option>
                {['TD1', 'TD2', 'TD3', 'TD4', 'TD5', 'TD6'].map((td) => (
                  <option key={td} value={td}>{td}</option>
                ))}
              </select>
            </div>

            {/* State */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">State</label>
              <input
                type="text"
                value={draft.state}
                onChange={set('state')}
                placeholder="e.g. Lagos"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>

            {/* LGA */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">LGA</label>
              <input
                type="text"
                value={draft.lga}
                onChange={set('lga')}
                placeholder="e.g. Ikeja"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>

            {/* Ward */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Ward</label>
              <input
                type="text"
                value={draft.ward}
                onChange={set('ward')}
                placeholder="e.g. Ward A"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>

            {/* FEP Name */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">FEP Name</label>
              <input
                type="text"
                value={draft.fepName}
                onChange={set('fepName')}
                placeholder="e.g. John Doe"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>

            {/* Date From */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Date From</label>
              <input
                type="date"
                value={draft.dateFrom}
                onChange={set('dateFrom')}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Date To</label>
              <input
                type="date"
                value={draft.dateTo}
                onChange={set('dateTo')}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>
          </div>

          <div className="mt-4">
            <button
              onClick={applyFilters}
              className="px-5 py-2 bg-green-700 text-white rounded font-medium hover:bg-green-800 transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Export section */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">Export</h2>

          {!filtersApplied && (
            <p className="text-sm text-gray-500 mb-4">
              Apply filters above to export enrollment data
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <ExportButton
              label="Export Filtered Report"
              endpoint="/reports/export"
              params={exportParams}
              disabled={!filtersApplied}
            />
            <ExportButton
              label="Export TD Summary"
              endpoint="/reports/export/td-summary"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
