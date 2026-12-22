import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/account';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login(email, password);
      showToast('Welcome back to Zuby\'s Collection!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO title="Sign In" description="Sign in to your Zuby's Collection customer account." />
      <div className="container-luxury py-14 sm:py-20 max-w-md">
        <div className="bg-white border border-softgray p-7 sm:p-9 shadow-luxury">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-burgundy text-center">
            Customer Portal
          </p>
          <h1 className="font-serif text-3xl font-semibold text-charcoal text-center mt-1.5">
            Sign In
          </h1>

          {error && (
            <div className="mt-5 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                Email Address
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-luxury"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs text-burgundy hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-luxury"
                placeholder="Enter your password"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5 mt-2">
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="text-xs text-neutral-500 text-center mt-6">
            New to Zuby&apos;s Collection?{' '}
            <Link to="/register" className="text-burgundy font-semibold hover:underline">
              Create an Account
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
