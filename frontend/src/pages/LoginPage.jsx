import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please check your credentials.');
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

        <h2 className="text-lg font-semibold text-[#1E293B]">Sign in to your account</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Monitor cold-chain batches, run ML shelf-life predictions, and prioritize dispatches.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-[#DC2626]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Email address</label>
            <input
              type="email"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#1E293B] mb-1">Password</label>
            <input
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs text-[#64748B]">
          <div className="font-semibold text-[#1E293B] mb-1">Seeded Demo Accounts (optional):</div>
          <div>Admin: admin@amla.ai / Admin@123</div>
          <div>Inventory Manager: manager@amla.ai / Manager@123</div>
        </div>

        <p className="mt-5 text-center text-sm text-[#64748B]">
          New to Amla AI?{' '}
          <Link to="/register" className="font-medium text-[#16845B] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
