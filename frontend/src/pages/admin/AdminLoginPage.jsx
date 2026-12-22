import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Logo from '../../components/common/Logo';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../services/api';

export default function AdminLoginPage() {
  const { adminLogin, setupAdmin, isAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [hasAdmin, setHasAdmin] = useState(true);
  const [checking, setChecking] = useState(true);
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAdmin) {
      navigate('/admin', { replace: true });
      return;
    }
    api
      .get('/auth/admin/setup-status')
      .then((res) => setHasAdmin(Boolean(res.hasAdmin)))
      .catch(() => setHasAdmin(true))
      .finally(() => setChecking(false));
  }, [isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (!hasAdmin) {
        if (form.password !== form.confirmPassword) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        await setupAdmin({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
        });
        showToast('Initial administrator account created.');
      } else {
        await adminLogin(form.email, form.password);
        showToast('Signed in to Admin Dashboard.');
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO title="Admin Portal Login" />
      <div className="min-h-screen bg-ivory flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-softgray rounded-xl p-8 shadow-luxury">
          <div className="flex justify-center mb-6">
            <Logo />
          </div>

          <div className="text-center mb-6">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-burgundy bg-burgundy-50 px-3 py-1 rounded-full">
              {hasAdmin ? <Lock className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              {hasAdmin ? 'Administrator Portal' : 'First-Run Secure Admin Setup'}
            </span>
            <h1 className="font-serif text-2xl font-semibold text-charcoal mt-3">
              {hasAdmin ? 'Sign In to Dashboard' : 'Create Initial Super Admin'}
            </h1>
            {!hasAdmin && (
              <p className="text-xs text-neutral-500 mt-1.5">
                No administrator account exists yet. Configure your secure store administrator credentials below (or run <code className="bg-ivory px-1">npm run create-admin</code>).
              </p>
            )}
          </div>

          {error && (
            <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded text-xs">
              {error}
            </div>
          )}

          {checking ? (
            <p className="text-center text-xs text-neutral-500 py-6">Checking portal status...</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {!hasAdmin && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                    Administrator Name *
                  </label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className="input-luxury rounded"
                    placeholder="Store Administrator"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                  Admin Email *
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-luxury rounded"
                  placeholder="admin@yourdomain.com"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-neutral-600">
                    Password *
                  </label>
                  {hasAdmin && (
                    <Link to="/forgot-password" className="text-xs text-burgundy hover:underline">
                      Forgot password?
                    </Link>
                  )}
                </div>
                <input
                  required
                  minLength={hasAdmin ? 1 : 8}
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="input-luxury rounded"
                  placeholder={hasAdmin ? 'Enter password' : 'Minimum 8 characters'}
                />
              </div>

              {!hasAdmin && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">
                    Confirm Password *
                  </label>
                  <input
                    required
                    minLength={8}
                    type="password"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="input-luxury rounded"
                  />
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full rounded py-3.5 mt-2">
                {submitting ? 'Authenticating...' : hasAdmin ? 'Sign In to Dashboard' : 'Create Admin Account'}
              </button>
            </form>
          )}

          <div className="mt-6 text-center">
            <Link to="/" className="text-xs text-neutral-500 hover:text-burgundy">
              ← Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
