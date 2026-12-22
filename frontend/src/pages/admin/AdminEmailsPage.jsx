import { useEffect, useState, useCallback } from 'react';
import {
  Mail,
  Send,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Settings,
  Search,
  Eye,
  Trash2,
  ShieldCheck,
  X,
  RotateCcw,
} from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../utils/format';

const TEMPLATE_LABELS = {
  ALL: 'All Types',
  PASSWORD_RESET: 'Password Reset',
  ORDER_CONFIRMATION: 'Order Confirmation',
  ORDER_STATUS: 'Order Status',
  ADMIN_NEW_ORDER: 'Admin New Order',
  WELCOME: 'Customer Welcome',
  NEWSLETTER: 'Newsletter',
  CONTACT: 'Contact Inquiry (Admin)',
  CONTACT_REPLY: 'Contact Auto-Reply (Client)',
  TEST: 'SMTP Test',
  CUSTOM: 'Custom Email',
};

export default function AdminEmailsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('logs'); // logs | smtp | compose

  // Delivery Logs State
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ total: 0, sent: 0, failed: 0, pending: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [previewLog, setPreviewLog] = useState(null);
  const [resendingId, setResendingId] = useState(null);
  const [resendingBulk, setResendingBulk] = useState(false);

  // SMTP Config State
  const [smtp, setSmtp] = useState({
    enabled: false,
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    user: 'collectionzubys@gmail.com',
    pass: '',
    hasPassword: false,
    fromName: "Zuby's Collection",
    fromEmail: 'collectionzubys@gmail.com',
    adminNotifyEmail: 'collectionzubys@gmail.com',
  });
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [testRecipient, setTestRecipient] = useState('collectionzubys@gmail.com');

  // Compose State
  const [compose, setCompose] = useState({ toEmail: '', subject: '', message: '' });
  const [sendingCustom, setSendingCustom] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const qs = new URLSearchParams({ status: statusFilter, templateType: typeFilter, limit: '50' });
      if (search.trim()) qs.set('q', search.trim());
      const res = await api.get(`/admin/emails?${qs.toString()}`);
      setLogs(res.logs || []);
      setStats(res.stats || { total: 0, sent: 0, failed: 0, pending: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingLogs(false);
    }
  }, [statusFilter, typeFilter, search, showToast]);

  const loadSmtp = useCallback(async () => {
    try {
      const res = await api.get('/admin/smtp');
      if (res.smtp) {
        setSmtp((prev) => ({ ...prev, ...res.smtp, pass: '' }));
        if (res.smtp.fromEmail) setTestRecipient(res.smtp.fromEmail);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    loadSmtp();
  }, [loadSmtp]);

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    setSavingSmtp(true);
    try {
      const res = await api.put('/admin/smtp', smtp);
      setSmtp((prev) => ({ ...prev, ...res.smtp, pass: '' }));
      showToast(res.message || 'SMTP settings saved securely.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingSmtp(false);
    }
  };

  const applyPreset = (preset) => {
    if (preset === 'gmail_tls') {
      setSmtp((s) => ({ ...s, host: 'smtp.gmail.com', port: 587, secure: false }));
    } else if (preset === 'gmail_ssl') {
      setSmtp((s) => ({ ...s, host: 'smtp.gmail.com', port: 465, secure: true }));
    } else if (preset === 'outlook') {
      setSmtp((s) => ({ ...s, host: 'smtp.office365.com', port: 587, secure: false }));
    }
  };

  const handleTestSmtp = async (verifyOnly = false) => {
    setTestingSmtp(true);
    try {
      const res = await api.post('/admin/smtp/test', {
        verifyOnly,
        toEmail: testRecipient,
      });
      showToast(res.message);
      if (!verifyOnly) loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
      if (!verifyOnly) loadLogs();
    } finally {
      setTestingSmtp(false);
    }
  };

  const handleResendOne = async (id) => {
    setResendingId(id);
    try {
      const res = await api.post(`/admin/emails/${id}/resend`, {});
      showToast(res.message);
      if (previewLog?.id === id && res.log) setPreviewLog(res.log);
      loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
      loadLogs();
    } finally {
      setResendingId(null);
    }
  };

  const handleResendAllFailed = async () => {
    if (!window.confirm(`Retry sending all ${stats.failed} failed email(s) using your current SMTP configuration?`)) return;
    setResendingBulk(true);
    try {
      const res = await api.post('/admin/emails/resend-failed', {});
      showToast(res.message, res.summary?.failedCount > 0 ? 'info' : 'success');
      loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setResendingBulk(false);
    }
  };

  const handleDeleteLog = async (id) => {
    if (!window.confirm('Delete this email log entry?')) return;
    try {
      await api.delete(`/admin/emails/${id}`);
      showToast('Log removed.', 'info');
      if (previewLog?.id === id) setPreviewLog(null);
      loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleComposeSubmit = async (e) => {
    e.preventDefault();
    setSendingCustom(true);
    try {
      const res = await api.post('/admin/emails/send', compose);
      showToast(res.message);
      setCompose({ toEmail: '', subject: '', message: '' });
      setTab('logs');
      loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
      loadLogs();
    } finally {
      setSendingCustom(false);
    }
  };

  return (
    <>
      <SEO title="Email & SMTP Center — Admin" />
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">
              Email &amp; SMTP Delivery Center
            </h1>
            <p className="text-xs text-neutral-500">
              Configure SMTP mail server, monitor sent &amp; failed emails, resend failed deliveries, and send custom emails.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                smtp.enabled && smtp.hasPassword
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${smtp.enabled && smtp.hasPassword ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {smtp.enabled && smtp.hasPassword ? `SMTP Active (${smtp.fromEmail})` : 'SMTP Setup Needed'}
            </span>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">Total Emails</p>
            <p className="text-2xl font-bold text-charcoal mt-1">{stats.total}</p>
          </div>
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-emerald-700 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Sent Successfully
            </p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{stats.sent}</p>
          </div>
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-rose-700 font-semibold flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" /> Failed (Not Sent)
            </p>
            <p className="text-2xl font-bold text-rose-700 mt-1">{stats.failed}</p>
          </div>
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-amber-700 font-semibold flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Pending
            </p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{stats.pending}</p>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap gap-2 border-b border-softgray pb-3">
          {[
            { id: 'logs', label: `Delivery Logs (${stats.total})`, icon: Mail },
            { id: 'smtp', label: 'SMTP Configuration', icon: Settings },
            { id: 'compose', label: 'Compose & Send Email', icon: Send },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition-colors ${
                tab === t.id
                  ? 'bg-burgundy text-white'
                  : 'bg-white border border-softgray text-charcoal hover:border-burgundy'
              }`}
            >
              <t.icon className="w-4 h-4" /> {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: DELIVERY LOGS (Sent / Failed / Resend) */}
        {tab === 'logs' && (
          <div className="space-y-4">
            <div className="bg-white border border-softgray rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'ALL', label: `All (${stats.total})` },
                  { id: 'SENT', label: `Sent (${stats.sent})` },
                  { id: 'FAILED', label: `Failed (${stats.failed})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      statusFilter === f.id
                        ? f.id === 'FAILED'
                          ? 'bg-rose-600 text-white'
                          : f.id === 'SENT'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-charcoal text-white'
                        : 'bg-ivory text-charcoal hover:bg-softgray'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="input-luxury py-1.5 text-xs w-44 rounded-lg"
                >
                  {Object.entries(TEMPLATE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search email or subject..."
                    className="input-luxury pl-8 py-1.5 text-xs w-56 rounded-lg"
                  />
                </div>
                {stats.failed > 0 && (
                  <button
                    type="button"
                    disabled={resendingBulk}
                    onClick={handleResendAllFailed}
                    className="px-3.5 py-2 rounded-lg bg-burgundy text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-burgundy-dark disabled:opacity-50"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${resendingBulk ? 'animate-spin' : ''}`} />
                    {resendingBulk ? 'Resending...' : `Resend All Failed (${stats.failed})`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={loadLogs}
                  className="p-2 rounded-lg border border-softgray hover:bg-ivory"
                  title="Refresh logs"
                >
                  <RefreshCw className="w-4 h-4 text-charcoal" />
                </button>
              </div>
            </div>

            <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
              <table className="w-full text-sm text-left">
                <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
                  <tr>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Recipient (To)</th>
                    <th className="p-3.5">Subject &amp; Type</th>
                    <th className="p-3.5">Attempts</th>
                    <th className="p-3.5">Time</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-softgray">
                  {loadingLogs ? (
                    <tr><td colSpan={6} className="p-8 text-center text-neutral-400">Loading email delivery logs...</td></tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-neutral-400 text-xs">
                        No emails logged yet for this filter. Emails from Forgot Password, Orders, Welcome, Newsletter, and Test SMTP appear here automatically.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-ivory/40">
                        <td className="p-3.5 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase inline-flex items-center gap-1 ${
                              log.status === 'SENT'
                                ? 'bg-emerald-50 text-emerald-700'
                                : log.status === 'FAILED'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {log.status === 'SENT' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            {log.status}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <p className="font-semibold text-charcoal text-xs sm:text-sm">{log.toEmail}</p>
                          <p className="text-[11px] text-neutral-400">From: {log.fromEmail || '—'}</p>
                        </td>
                        <td className="p-3.5 max-w-xs">
                          <p className="font-medium text-charcoal truncate">{log.subject}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] font-semibold uppercase tracking-wider bg-ivory px-1.5 py-0.5 rounded text-neutral-600">
                              {TEMPLATE_LABELS[log.templateType] || log.templateType}
                            </span>
                          </div>
                          {log.errorMessage && (
                            <p className="text-[11px] text-rose-600 mt-1 line-clamp-2">{log.errorMessage}</p>
                          )}
                        </td>
                        <td className="p-3.5 text-xs font-semibold text-neutral-600">{log.attempts}</td>
                        <td className="p-3.5 text-xs text-neutral-500 whitespace-nowrap">
                          {formatDateTime(log.sentAt || log.lastAttemptAt)}
                        </td>
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setPreviewLog(log)}
                            className="p-1.5 text-neutral-600 hover:text-charcoal"
                            title="Preview Email"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={resendingId === log.id}
                            onClick={() => handleResendOne(log.id)}
                            className="ml-1 px-2.5 py-1 rounded bg-burgundy-50 text-burgundy hover:bg-burgundy hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                            title="Resend Email"
                          >
                            <RotateCcw className={`w-3 h-3 ${resendingId === log.id ? 'animate-spin' : ''}`} />
                            Resend
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLog(log.id)}
                            className="p-1.5 text-neutral-400 hover:text-rose-600 ml-1"
                            title="Delete log"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: SMTP CONFIGURATION */}
        {tab === 'smtp' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSaveSmtp} className="lg:col-span-8 bg-white border border-softgray rounded-xl p-6 space-y-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-softgray pb-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal">
                  SMTP Server Settings
                </h2>
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <button type="button" onClick={() => applyPreset('gmail_tls')} className="px-2.5 py-1 rounded bg-ivory hover:bg-softgray font-semibold">
                    Gmail (TLS 587)
                  </button>
                  <button type="button" onClick={() => applyPreset('gmail_ssl')} className="px-2.5 py-1 rounded bg-ivory hover:bg-softgray font-semibold">
                    Gmail (SSL 465)
                  </button>
                  <button type="button" onClick={() => applyPreset('outlook')} className="px-2.5 py-1 rounded bg-ivory hover:bg-softgray font-semibold">
                    Outlook / 365
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-lg bg-ivory border border-softgray cursor-pointer">
                <input
                  type="checkbox"
                  checked={smtp.enabled}
                  onChange={(e) => setSmtp({ ...smtp, enabled: e.target.checked })}
                  className="accent-burgundy w-4 h-4"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-charcoal">
                    Enable Live SMTP Email Delivery
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    When enabled, Forgot Password, Order Confirmations, Status Updates &amp; Contact Alerts are sent automatically.
                  </p>
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">SMTP Host *</label>
                  <input
                    required
                    value={smtp.host}
                    onChange={(e) => setSmtp({ ...smtp, host: e.target.value })}
                    placeholder="smtp.gmail.com"
                    className="input-luxury rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Port *</label>
                  <input
                    required
                    type="number"
                    value={smtp.port}
                    onChange={(e) => setSmtp({ ...smtp, port: Number(e.target.value) })}
                    className="input-luxury rounded"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-neutral-700">
                <input
                  type="checkbox"
                  checked={smtp.secure}
                  onChange={(e) => setSmtp({ ...smtp, secure: e.target.checked })}
                  className="accent-burgundy"
                />
                Use Direct SSL/TLS (check for port 465, leave unchecked for port 587 STARTTLS)
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">
                    SMTP Username / Email *
                  </label>
                  <input
                    required
                    value={smtp.user}
                    onChange={(e) => setSmtp({ ...smtp, user: e.target.value })}
                    placeholder="collectionzubys@gmail.com"
                    className="input-luxury rounded"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold uppercase text-neutral-500">
                      SMTP Password / App Password
                    </label>
                    {smtp.hasPassword && (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                        Encrypted &amp; Saved
                      </span>
                    )}
                  </div>
                  <input
                    type="password"
                    value={smtp.pass}
                    onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })}
                    placeholder={smtp.hasPassword ? 'Leave blank to keep saved password' : 'Enter 16-char Gmail App Password'}
                    className="input-luxury rounded"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm border-t border-softgray pt-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Sender Display Name</label>
                  <input
                    value={smtp.fromName}
                    onChange={(e) => setSmtp({ ...smtp, fromName: e.target.value })}
                    className="input-luxury rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">From Email (Change Anytime)</label>
                  <input
                    type="email"
                    value={smtp.fromEmail}
                    onChange={(e) => setSmtp({ ...smtp, fromEmail: e.target.value })}
                    className="input-luxury rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Admin Alert Email</label>
                  <input
                    type="email"
                    value={smtp.adminNotifyEmail}
                    onChange={(e) => setSmtp({ ...smtp, adminNotifyEmail: e.target.value })}
                    className="input-luxury rounded"
                  />
                </div>
              </div>

              <button type="submit" disabled={savingSmtp} className="btn-primary rounded-lg px-8">
                <ShieldCheck className="w-4 h-4" />
                {savingSmtp ? 'Encrypting & Saving...' : 'Save SMTP Settings'}
              </button>
            </form>

            {/* Right: Test SMTP & Gmail Setup Help */}
            <div className="lg:col-span-4 space-y-5">
              <div className="bg-white border border-softgray rounded-xl p-6 space-y-4 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal">
                  Verify &amp; Send Test Email
                </h3>
                <p className="text-xs text-neutral-500">
                  Save your SMTP settings first, then verify the server handshake or send a real test email.
                </p>
                <input
                  type="email"
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                  placeholder="Recipient email"
                  className="input-luxury rounded text-sm"
                />
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={testingSmtp}
                    onClick={() => handleTestSmtp(false)}
                    className="btn-primary rounded-lg w-full"
                  >
                    <Send className="w-4 h-4" /> {testingSmtp ? 'Sending...' : 'Send Test Email'}
                  </button>
                  <button
                    type="button"
                    disabled={testingSmtp}
                    onClick={() => handleTestSmtp(true)}
                    className="btn-outline rounded-lg w-full"
                  >
                    Verify SMTP Connection Only
                  </button>
                </div>
              </div>

              <div className="bg-ivory border border-softgray rounded-xl p-5 text-xs text-neutral-600 space-y-2">
                <p className="font-bold uppercase tracking-wider text-burgundy">Gmail SMTP Quick Guide</p>
                <ol className="list-decimal pl-4 space-y-1.5 leading-relaxed">
                  <li>Enable <strong>2-Step Verification</strong> on <code>collectionzubys@gmail.com</code>.</li>
                  <li>Open Google Account &rarr; <strong>App Passwords</strong> and generate a 16-character password.</li>
                  <li>Paste the 16-character App Password into <strong>SMTP Password</strong> above (not your normal Gmail login password).</li>
                  <li>Use Host <code>smtp.gmail.com</code>, Port <code>587</code> (TLS unchecked), check <strong>Enable Live SMTP</strong>, save, and click <strong>Send Test Email</strong>.</li>
                </ol>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: COMPOSE CUSTOM EMAIL */}
        {tab === 'compose' && (
          <form onSubmit={handleComposeSubmit} className="bg-white border border-softgray rounded-xl p-6 max-w-2xl space-y-4 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal border-b border-softgray pb-2">
              Send Branded Email Directly
            </h2>
            <div>
              <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Recipient Email *</label>
              <input
                required
                type="email"
                value={compose.toEmail}
                onChange={(e) => setCompose({ ...compose, toEmail: e.target.value })}
                placeholder="customer@example.com"
                className="input-luxury rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Subject *</label>
              <input
                required
                value={compose.subject}
                onChange={(e) => setCompose({ ...compose, subject: e.target.value })}
                placeholder="Order update or exclusive offer from Zuby's Collection"
                className="input-luxury rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Message *</label>
              <textarea
                required
                rows={6}
                value={compose.message}
                onChange={(e) => setCompose({ ...compose, message: e.target.value })}
                placeholder="Write your message — it will be wrapped in the Zuby's Collection luxury email template..."
                className="input-luxury rounded"
              />
            </div>
            <button type="submit" disabled={sendingCustom} className="btn-primary rounded-lg">
              <Send className="w-4 h-4" /> {sendingCustom ? 'Sending...' : 'Send Email Now'}
            </button>
          </form>
        )}

        {/* Email Preview Modal */}
        {previewLog && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div className="bg-white rounded-xl max-w-3xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl">
              <div className="px-6 py-4 border-b border-softgray flex items-center justify-between">
                <div>
                  <p className="text-xs text-neutral-500">
                    To: <strong className="text-charcoal">{previewLog.toEmail}</strong> · Attempts: {previewLog.attempts}
                  </p>
                  <h3 className="font-serif text-lg font-semibold text-charcoal">{previewLog.subject}</h3>
                </div>
                <button type="button" onClick={() => setPreviewLog(null)}><X className="w-5 h-5" /></button>
              </div>
              {previewLog.errorMessage && (
                <div className="px-6 py-3 bg-rose-50 border-b border-rose-200 text-xs text-rose-800">
                  <strong>Delivery Error:</strong> {previewLog.errorMessage}
                </div>
              )}
              <div className="flex-1 bg-ivory p-4 overflow-y-auto">
                <iframe
                  title="Email preview"
                  srcDoc={previewLog.htmlBody}
                  sandbox=""
                  className="w-full h-[460px] bg-white border border-softgray rounded"
                />
              </div>
              <div className="px-6 py-3.5 border-t border-softgray flex items-center justify-between bg-white">
                <span className="text-xs text-neutral-500">
                  Status: <strong>{previewLog.status}</strong> · {formatDateTime(previewLog.lastAttemptAt)}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={resendingId === previewLog.id}
                    onClick={() => handleResendOne(previewLog.id)}
                    className="btn-primary rounded py-2 text-xs"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Resend Email
                  </button>
                  <button type="button" onClick={() => setPreviewLog(null)} className="btn-outline rounded py-2 text-xs">
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
