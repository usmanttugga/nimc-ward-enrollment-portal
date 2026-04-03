export interface FepUser {
  id: string;
  fullName: string;
  email: string;
  status: 'PENDING' | 'ACTIVE' | 'DEACTIVATED';
  td: string;
  state: string;
  lga: string;
  ward: string;
  deviceId: string;
}

interface Props {
  users: FepUser[];
  onApprove: (id: string) => void;
  onDeactivate: (id: string) => void;
  onEdit: (user: FepUser) => void;
}

const statusBadge = (status: FepUser['status']) => {
  const base = 'inline-block px-2 py-0.5 rounded-full text-xs font-semibold';
  if (status === 'PENDING') return <span className={`${base} bg-yellow-100 text-yellow-800`}>Pending</span>;
  if (status === 'ACTIVE') return <span className={`${base} bg-green-100 text-green-800`}>Active</span>;
  return <span className={`${base} bg-gray-100 text-gray-600`}>Deactivated</span>;
};

export default function UserManagementTable({ users, onApprove, onDeactivate, onEdit }: Props) {
  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 shadow-sm">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50">
          <tr>
            {['Name', 'Email', 'Status', 'TD', 'State', 'LGA', 'Ward', 'Device ID', 'Actions'].map((h) => (
              <th key={h} className="px-4 py-3 text-left font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {users.length === 0 && (
            <tr>
              <td colSpan={9} className="px-4 py-6 text-center text-gray-400">No users found.</td>
            </tr>
          )}
          {users.map((user) => (
            <tr key={user.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 whitespace-nowrap font-medium text-gray-900">{user.fullName}</td>
              <td className="px-4 py-3 whitespace-nowrap text-gray-600">{user.email}</td>
              <td className="px-4 py-3 whitespace-nowrap">{statusBadge(user.status)}</td>
              <td className="px-4 py-3 whitespace-nowrap text-gray-600">{user.td}</td>
              <td className="px-4 py-3 whitespace-nowrap text-gray-600">{user.state}</td>
              <td className="px-4 py-3 whitespace-nowrap text-gray-600">{user.lga}</td>
              <td className="px-4 py-3 whitespace-nowrap text-gray-600">{user.ward}</td>
              <td className="px-4 py-3 whitespace-nowrap text-gray-600 font-mono text-xs">{user.deviceId}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  {user.status === 'PENDING' && (
                    <button
                      onClick={() => onApprove(user.id)}
                      className="px-3 py-1 rounded bg-green-600 text-white text-xs font-medium hover:bg-green-700 transition-colors"
                    >
                      Approve
                    </button>
                  )}
                  {user.status === 'ACTIVE' && (
                    <button
                      onClick={() => onDeactivate(user.id)}
                      className="px-3 py-1 rounded bg-red-100 text-red-700 text-xs font-medium hover:bg-red-200 transition-colors"
                    >
                      Deactivate
                    </button>
                  )}
                  <button
                    onClick={() => onEdit(user)}
                    className="px-3 py-1 rounded bg-gray-100 text-gray-700 text-xs font-medium hover:bg-gray-200 transition-colors"
                  >
                    Edit
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
