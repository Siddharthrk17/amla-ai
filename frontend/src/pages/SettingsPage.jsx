import { useEffect, useState } from 'react';
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';

  const [thresholds, setThresholds] = useState({
    lowMax: 30,
    mediumMax: 60,
    highMax: 80,
    criticalMax: 100,
  });
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'Inventory Manager',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [savingThresholds, setSavingThresholds] = useState(false);
  const [addingUser, setAddingUser] = useState(false);

  const loadSettingsAndUsers = async () => {
    try {
      const sRes = await api.get('/settings');
      if (sRes.data.settings?.riskThresholds) {
        setThresholds(sRes.data.settings.riskThresholds);
      }
      if (isAdmin) {
        const uRes = await api.get('/users');
        setUsers(uRes.data.users || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load settings.');
    }
  };

  useEffect(() => {
    loadSettingsAndUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const handleSaveThresholds = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingThresholds(true);
    try {
      const res = await api.put('/settings', { riskThresholds: thresholds });
      setMessage(
        `Risk thresholds updated. Reclassified ${res.data.reclassifiedCount} active batches.`
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save thresholds.');
    } finally {
      setSavingThresholds(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setAddingUser(true);
    try {
      await api.post('/users', newUser);
      setNewUser({ name: '', email: '', password: '', role: 'Inventory Manager' });
      setMessage('User account created.');
      loadSettingsAndUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create user.');
    } finally {
      setAddingUser(false);
    }
  };

  const handleToggleRole = async (u) => {
    const nextRole = u.role === 'Admin' ? 'Inventory Manager' : 'Admin';
    try {
      await api.patch(`/users/${u.id}`, { role: nextRole });
      loadSettingsAndUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role.');
    }
  };

  const handleToggleActive = async (u) => {
    try {
      await api.patch(`/users/${u.id}`, { isActive: !u.isActive });
      loadSettingsAndUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status.');
    }
  };

  const handleDeleteUser = async (u) => {
    try {
      await api.delete(`/users/${u.id}`);
      setMessage(`Deleted user ${u.email}.`);
      loadSettingsAndUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user.');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-[#1E293B]">System Settings</h1>
        <p className="text-sm text-[#64748B]">
          Configure spoilage risk classification thresholds and manage team access.
        </p>
      </div>

      {message && (
        <div className="rounded-lg border border-[#BBE5CE] bg-[#E8F5EE] px-4 py-3 text-sm text-[#16845B]">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Configurable Risk Thresholds */}
      <form onSubmit={handleSaveThresholds} className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#1E293B]">
              Configurable Spoilage Risk Thresholds
            </h2>
            <p className="text-xs text-[#64748B]">
              Default tiers: Low (0–30%), Medium (31–60%), High (61–80%), Critical (81–100%).
            </p>
          </div>
          {!isAdmin && (
            <span className="text-xs rounded-full bg-slate-100 px-3 py-1 text-[#64748B]">
              Admin only to edit
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#1E293B] mb-1">
              Low Risk Max (%)
            </label>
            <input
              type="number"
              min="1"
              max="97"
              disabled={!isAdmin}
              value={thresholds.lowMax}
              onChange={(e) => setThresholds((p) => ({ ...p, lowMax: Number(e.target.value) }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1E293B] mb-1">
              Medium Risk Max (%)
            </label>
            <input
              type="number"
              min="2"
              max="98"
              disabled={!isAdmin}
              value={thresholds.mediumMax}
              onChange={(e) => setThresholds((p) => ({ ...p, mediumMax: Number(e.target.value) }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1E293B] mb-1">
              High Risk Max (%)
            </label>
            <input
              type="number"
              min="3"
              max="99"
              disabled={!isAdmin}
              value={thresholds.highMax}
              onChange={(e) => setThresholds((p) => ({ ...p, highMax: Number(e.target.value) }))}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#1E293B] mb-1">
              Critical Risk Max (%)
            </label>
            <input type="number" disabled value={100} className="input-field bg-[#F8FAFC]" />
          </div>
        </div>

        {isAdmin && (
          <div className="flex justify-end">
            <button type="submit" disabled={savingThresholds} className="btn-primary">
              {savingThresholds ? 'Saving & Reclassifying...' : 'Save Thresholds'}
            </button>
          </div>
        )}
      </form>

      {/* Admin User Management */}
      {isAdmin ? (
        <div className="card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#16845B]" />
            <h2 className="text-base font-semibold text-[#1E293B]">Admin User Management</h2>
          </div>

          <form
            onSubmit={handleCreateUser}
            className="grid grid-cols-1 sm:grid-cols-5 gap-3 bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0]"
          >
            <input
              type="text"
              required
              placeholder="Full name"
              value={newUser.name}
              onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))}
              className="input-field"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={newUser.email}
              onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
              className="input-field"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6)"
              value={newUser.password}
              onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
              className="input-field"
            />
            <select
              value={newUser.role}
              onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
              className="input-field"
            >
              <option value="Inventory Manager">Inventory Manager</option>
              <option value="Admin">Admin</option>
            </select>
            <button type="submit" disabled={addingUser} className="btn-primary">
              <UserPlus className="h-4 w-4" />
              {addingUser ? 'Adding...' : 'Add User'}
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold uppercase text-[#64748B]">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Account Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2.5 font-medium text-[#1E293B]">{u.name}</td>
                    <td className="px-4 py-2.5 text-[#64748B]">{u.email}</td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleRole(u)}
                        className="text-xs rounded-full border border-[#E2E8F0] px-2.5 py-0.5 font-medium hover:bg-slate-50"
                        title="Click to switch role"
                      >
                        {u.role}
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        className={`text-xs rounded-full px-2.5 py-0.5 font-medium ${
                          u.isActive
                            ? 'bg-[#E8F5EE] text-[#16845B]'
                            : 'bg-red-50 text-[#DC2626]'
                        }`}
                      >
                        {u.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {u.id !== user.id && (
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(u)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#DC2626] hover:bg-red-50"
                          title="Delete User"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card p-5 text-sm text-[#64748B]">
          Signed in as <strong>{user?.role}</strong>. User management and threshold configuration are restricted to Admin accounts.
        </div>
      )}
    </div>
  );
}
