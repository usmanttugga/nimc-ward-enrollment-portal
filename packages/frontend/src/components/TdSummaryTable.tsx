interface TdRow {
  td: string;
  total: number;
}

interface Props {
  rows: TdRow[];
  grandTotal: number;
  onSelectTd: (td: string) => void;
}

export default function TdSummaryTable({ rows, grandTotal, onSelectTd }: Props) {
  return (
    <div className="overflow-x-auto rounded-lg border border-green-200">
      <table className="min-w-full divide-y divide-green-200 text-sm">
        <thead className="bg-green-700">
          <tr>
            <th className="px-4 py-3 text-left font-semibold text-white">TD</th>
            <th className="px-4 py-3 text-right font-semibold text-white">Total Enrollment</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={2} className="px-4 py-6 text-center text-gray-400">
                No data available.
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr
                key={row.td}
                onClick={() => onSelectTd(row.td)}
                className="cursor-pointer hover:bg-green-50 transition-colors"
              >
                <td className="px-4 py-3 font-medium text-green-700">{row.td}</td>
                <td className="px-4 py-3 text-right text-gray-700">{row.total.toLocaleString()}</td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot className="bg-green-50">
          <tr>
            <td className="px-4 py-3 font-bold text-green-800">Grand Total</td>
            <td className="px-4 py-3 text-right font-bold text-green-800">
              {grandTotal.toLocaleString()}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
