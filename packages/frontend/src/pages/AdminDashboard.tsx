import { useEffect, useState } from 'react';
import apiClient from '../api/client';
import TdSummaryTable from '../components/TdSummaryTable';
import DrillDownTable from '../components/DrillDownTable';

interface TdRow {
  td: string;
  total: number;
}

interface TdSummaryResponse {
  data: TdRow[];
  grandTotal: number;
}

interface BreakdownRow {
  name: string;
  total: number;
}

interface BreakdownResponse {
  data: BreakdownRow[];
}

export default function AdminDashboard() {
  const [tdRows, setTdRows] = useState<TdRow[]>([]);
  const [grandTotal, setGrandTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTd, setSelectedTd] = useState<string | null>(null);
  const [stateRows, setStateRows] = useState<BreakdownRow[]>([]);

  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [lgaRows, setLgaRows] = useState<BreakdownRow[]>([]);

  const [selectedLga, setSelectedLga] = useState<string | null>(null);
  const [wardRows, setWardRows] = useState<BreakdownRow[]>([]);

  useEffect(() => {
    fetchTdSummary();
  }, []);

  async function fetchTdSummary() {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<TdSummaryResponse>('/reports/td-summary');
      setTdRows(data.data);
      setGrandTotal(data.grandTotal);
    } catch {
      setError('Failed to load TD summary. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectTd(td: string) {
    setSelectedTd(td);
    setSelectedState(null);
    setSelectedLga(null);
    setStateRows([]);
    setLgaRows([]);
    setWardRows([]);
    try {
      const { data } = await apiClient.get<BreakdownResponse>(
        `/reports/breakdown?level=state&parentField=td&parentValue=${encodeURIComponent(td)}`
      );
      setStateRows(data.data);
    } catch {
      setStateRows([]);
    }
  }

  async function handleSelectState(state: string) {
    setSelectedState(state);
    setSelectedLga(null);
    setLgaRows([]);
    setWardRows([]);
    try {
      const { data } = await apiClient.get<BreakdownResponse>(
        `/reports/breakdown?level=lga&parentField=state&parentValue=${encodeURIComponent(state)}`
      );
      setLgaRows(data.data);
    } catch {
      setLgaRows([]);
    }
  }

  async function handleSelectLga(lga: string) {
    setSelectedLga(lga);
    setWardRows([]);
    try {
      const { data } = await apiClient.get<BreakdownResponse>(
        `/reports/breakdown?level=ward&parentField=lga&parentValue=${encodeURIComponent(lga)}`
      );
      setWardRows(data.data);
    } catch {
      setWardRows([]);
    }
  }

  return (
    <div className="min-h-screen bg-green-50 p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-green-800">Admin Dashboard</h1>
        </div>

        {/* Grand Total Card */}
        {!loading && !error && (
          <div className="rounded-xl border border-green-300 bg-green-600 p-5 text-white shadow-sm">
            <p className="text-sm font-medium uppercase tracking-wide text-green-100">
              Grand Total Enrollments
            </p>
            <p className="mt-1 text-4xl font-bold">{grandTotal.toLocaleString()}</p>
          </div>
        )}

        {/* TD Summary Table */}
        <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-green-700">
            Enrollment by TD
          </h2>

          {loading && (
            <p className="py-6 text-center text-gray-400">Loading...</p>
          )}

          {error && (
            <p className="py-6 text-center text-red-500">{error}</p>
          )}

          {!loading && !error && (
            <TdSummaryTable
              rows={tdRows}
              grandTotal={grandTotal}
              onSelectTd={handleSelectTd}
            />
          )}
        </div>

        {/* State Drill-Down */}
        {selectedTd && stateRows.length > 0 && (
          <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
            <DrillDownTable
              level="state"
              parentLabel={selectedTd}
              rows={stateRows}
              onSelect={handleSelectState}
            />
          </div>
        )}

        {/* LGA Drill-Down */}
        {selectedState && lgaRows.length > 0 && (
          <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
            <DrillDownTable
              level="lga"
              parentLabel={selectedState}
              rows={lgaRows}
              onSelect={handleSelectLga}
            />
          </div>
        )}

        {/* Ward Drill-Down */}
        {selectedLga && wardRows.length > 0 && (
          <div className="rounded-xl border border-green-200 bg-white p-5 shadow-sm">
            <DrillDownTable
              level="ward"
              parentLabel={selectedLga}
              rows={wardRows}
            />
          </div>
        )}
      </div>
    </div>
  );
}
