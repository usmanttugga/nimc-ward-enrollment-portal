interface DrillRow {
  name: string;
  total: number;
}

interface Props {
  level: 'state' | 'lga' | 'ward';
  parentLabel: string;
  rows: DrillRow[];
  onSelect?: (name: string) => void;
}

const levelLabel: Record<Props['level'], string> = {
  state: 'States',
  lga: 'LGAs',
  ward: 'Wards',
};

export default function DrillDownTable({ level, parentLabel, rows, onSelect }: Props) {
  const heading = `${levelLabel[level]} in ${parentLabel}`;
  const colHeader = levelLabel[level].slice(0, -1); // "State", "LGA", "Ward"

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-green-700">{heading}</h3>
      <div className="overflow-x-auto rounded-lg border border-green-200">
        <table className="min-w-full divide-y divide-green-200 text-sm">
          <thead className="bg-green-600">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-white">{colHeader}</th>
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
                  key={row.name}
                  onClick={() => onSelect?.(row.name)}
                  className={
                    onSelect
                      ? 'cursor-pointer hover:bg-green-50 transition-colors'
                      : 'cursor-default'
                  }
                >
                  <td className={`px-4 py-3 font-medium ${onSelect ? 'text-green-700' : 'text-gray-700'}`}>
                    {row.name}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-700">{row.total.toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
