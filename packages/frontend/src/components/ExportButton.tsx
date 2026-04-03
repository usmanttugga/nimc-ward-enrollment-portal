import { useState } from 'react';
import apiClient from '../api/client';

interface Props {
  label: string;
  endpoint: string;
  params?: Record<string, string>;
  disabled?: boolean;
}

export default function ExportButton({ label, endpoint, params, disabled }: Props) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    if (loading || disabled) return;
    setLoading(true);
    try {
      const query = params && Object.keys(params).length > 0
        ? '?' + new URLSearchParams(params).toString()
        : '';
      const url = `${endpoint}${query}`;
      const response = await apiClient.get(url, { responseType: 'blob' });
      const blob = new Blob([response.data]);
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      const disposition = response.headers['content-disposition'] as string | undefined;
      const filename = disposition
        ? disposition.split('filename=')[1]?.replace(/"/g, '') ?? 'export.csv'
        : 'export.csv';
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
    } finally {
      setLoading(false);
    }
  };

  const isDisabled = disabled || loading;

  return (
    <button
      onClick={handleExport}
      disabled={isDisabled}
      className={`px-4 py-2 rounded border font-medium transition-colors
        ${isDisabled
          ? 'border-gray-300 text-gray-400 cursor-not-allowed bg-white'
          : 'border-green-600 text-green-700 hover:bg-green-50 bg-white cursor-pointer'
        }`}
    >
      {loading ? 'Downloading…' : label}
    </button>
  );
}
