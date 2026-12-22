import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setMessage(res.message + (res.devNotice ? ` (${res.devNotice})` : ''));
    } catch (err) {
      setError(err.message || 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO title="Forgot Password" />
      <div className="container-luxury py-16 max-w-md">
        <div className="bg-white border border-softgray p-8 shadow-luxury">
          <h1 className="font-serif text-3xl font-semibold text-charcoal text-center">Reset Password</h1>
          <p className="text-xs text-neutral-500 text-center mt-2">
            Enter your account email and we will generate a secure password reset link.
          </p>
          {message && <div className="mt-5 bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 text-xs">{message}</div>}
          {error && <div className="mt-5 bg-rose-50 border border-rose-200 text-rose-800 p-3.5 text-xs">{error}</div>}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Email Address</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-luxury" />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
              {submitting ? 'Sending...' : 'Request Reset Link'}
            </button>
          </form>
          <p className="text-xs text-center mt-5">
            <Link to="/login" className="text-burgundy hover:underline">Back to Sign In</Link>
          </p>
        </div>
      </div>
    </>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/auth/reset-password', { token, newPassword });
      showToast(res.message);
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO title="Set New Password" />
      <div className="container-luxury py-16 max-w-md">
        <div className="bg-white border border-softgray p-8 shadow-luxury">
          <h1 className="font-serif text-3xl font-semibold text-charcoal text-center">Set New Password</h1>
          {error && <div className="mt-5 bg-rose-50 border border-rose-200 text-rose-800 p-3.5 text-xs">{error}</div>}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Reset Token</label>
              <input required value={token} onChange={(e) => setToken(e.target.value)} className="input-luxury" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">New Password (min 8 chars)</label>
              <input required minLength={8} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input-luxury" />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
              {submitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
