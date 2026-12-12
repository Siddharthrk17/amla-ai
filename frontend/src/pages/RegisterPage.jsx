import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Inventory Manager',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md card p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-lg bg-[#16845B] flex items-center justify-center text-white">
            <Leaf className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1E293B]">Amla AI</h1>
            <p className="text-xs text-[#64748B]">Food Spoilage Risk Prediction System</p>
          </div>
        </div>

        <h2 className="text-lg font-semibold text-[#1E293B]">Create your account</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Register as an Inventory Manager or Admin to begin tracking perishable inventory.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-[#DC2626]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Full Name</label>
            <input
              name="name"
              type="text"
              required
              placeholder="e.g., Priya Nair"
              value={form.name}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Email Address</label>
            <input
              name="email"
              type="email"
              required
              placeholder="name@company.com"
              value={form.email}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Role</label>
            <select name="role" value={form.role} onChange={handleChange} className="input-field">
              <option value="Inventory Manager">Inventory Manager</option>
              <option value="Admin">Admin</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Password</label>
            <input
              name="password"
              type="password"
              required
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Confirm Password</label>
            <input
              name="confirmPassword"
              type="password"
              required
              placeholder="Re-enter password"
              value={form.confirmPassword}
              onChange={handleChange}
              className="input-field"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#64748B]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#16845B] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
