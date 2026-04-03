import { useEffect, useState } from 'react';
import apiClient from '../api/client';
import UserManagementTable, { FepUser } from '../components/UserManagementTable';

interface EditForm {
  td: string;
  state: string;
  lga: string;
  ward: string;
  deviceId: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<FepUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<FepUser | null>(null);
  const [editForm, setEditForm] = useState<EditForm>({ td: '', state: '', lga: '', ward: '', deviceId: '' });
  const [saving, setSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await apiClient.get<FepUser[]>('/users');
      setUsers(data);
    } catch {
      setError('Failed to load users. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleApprove = async (id: string) => {
    try {
      await apiClient.patch(`/users/${id}/approve`);
      await fetchUsers();
    } catch {
      setError('Failed to approve user.');
    }
  };

  const handleDeactivate = async (id: string) => {
    try {
      await apiClient.patch(`/users/${id}/deactivate`);
      await fetchUsers();
    } catch {
      setError('Failed to deactivate user.');
    }
  };

  const handleEdit = (user: FepUser) => {
    setEditingUser(user);
    setEditForm({ td: user.td, state: user.state, lga: user.lga, ward: user.ward, deviceId: user.deviceId });
  };

  const handleEditSave = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      await apiClient.patch(`/users/${editingUser.id}`, editForm);
      setEditingUser(null);
      await fetchUsers();
    } catch {
      setError('Failed to update user.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-green-800 mb-6">User Management</h1>

        {error && (
          <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
            <button onClick={() => setError(null)} className="ml-3 underline text-red-500 hover:text-red-700">Dismiss</button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-16 text-green-700">
            <svg className="animate-spin h-6 w-6 mr-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Loading users...
          </div>
        ) : (
          <UserManagementTable
            users={users}
            onApprove={handleApprove}
            onDeactivate={handleDeactivate}
            onEdit={handleEdit}
          />
        )}
      </div>

      {/* Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-green-800 mb-4">Edit User — {editingUser.fullName}</h2>
            <div className="space-y-3">
              {(['td', 'state', 'lga', 'ward', 'deviceId'] as const).map((field) => (
                <div key={field}>
                  <label className="block text-xs font-medium text-gray-500 uppercase mb-1">
                    {field === 'deviceId' ? 'Device ID' : field.toUpperCase()}
                  </label>
                  <input
                    type="text"
                    value={editForm[field]}
                    onChange={(e) => setEditForm((f) => ({ ...f, [field]: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-lg text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSave}
                disabled={saving}
                className="px-4 py-2 rounded-lg text-sm text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
