import { useEffect, useState, useCallback } from 'react';
import {
  MessageCircle,
  Send,
  Settings,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  RotateCcw,
  RefreshCw,
  Trash2,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import SEO from '../../components/common/SEO';
import { api } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { useStore } from '../../contexts/StoreContext';
import { formatDateTime } from '../../utils/format';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

const TEMPLATE_LABELS = {
  ALL: 'All Types',
  ORDER_CONFIRMATION: 'Order Confirmation',
  ORDER_STATUS: 'Order Status Update',
  TEST: 'Test Message',
  CUSTOM: 'Custom Message',
};

export default function AdminWhatsAppPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const [tab, setTab] = useState('logs'); // logs | config | compose

  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({ total: 0, sent: 0, failed: 0, pending: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [resendingId, setResendingId] = useState(null);
  const [resendingBulk, setResendingBulk] = useState(false);

  const [config, setConfig] = useState({
    enabled: false,
    chatEnabled: true,
    companyNumber: '',
    defaultGreeting: "Assalam-o-Alaikum Zuby's Collection! I would like assistance with your collection.",
    provider: 'META_CLOUD',
    metaPhoneId: '',
    metaToken: '',
    hasMetaToken: false,
    metaVersion: 'v21.0',
    twilioSid: '',
    twilioToken: '',
    hasTwilioToken: false,
    twilioFrom: '',
    webhookUrl: '',
    webhookToken: '',
    hasWebhookToken: false,
  });
  const [savingConfig, setSavingConfig] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [testing, setTesting] = useState(false);

  const [compose, setCompose] = useState({ toPhone: '', message: '' });
  const [sendingCustom, setSendingCustom] = useState(false);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const qs = new URLSearchParams({ status: statusFilter, templateType: typeFilter, limit: '50' });
      if (search.trim()) qs.set('q', search.trim());
      const res = await api.get(`/admin/whatsapp/logs?${qs.toString()}`);
      setLogs(res.logs || []);
      setStats(res.stats || { total: 0, sent: 0, failed: 0, pending: 0 });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingLogs(false);
    }
  }, [statusFilter, typeFilter, search, showToast]);

  const loadConfig = useCallback(async () => {
    try {
      const res = await api.get('/admin/whatsapp');
      if (res.whatsapp) {
        setConfig((prev) => ({ ...prev, ...res.whatsapp, metaToken: '', twilioToken: '', webhookToken: '' }));
        if (res.whatsapp.companyNumber) setTestPhone(res.whatsapp.companyNumber);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const saveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await api.put('/admin/whatsapp', config);
      setConfig((prev) => ({ ...prev, ...res.whatsapp, metaToken: '', twilioToken: '', webhookToken: '' }));
      await refreshStore();
      showToast('WhatsApp settings saved & synced to storefront!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const sendTest = async () => {
    if (!testPhone.trim()) return showToast('Enter a WhatsApp number (e.g. 03001234567).', 'error');
    setTesting(true);
    try {
      const res = await api.post('/admin/whatsapp/send', {
        toPhone: testPhone.trim(),
        message: "Assalam-o-Alaikum! This is a test message from Zuby's Collection WhatsApp Business integration.",
        isTest: true,
      });
      showToast(res.message);
      loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
      loadLogs();
    } finally {
      setTesting(false);
    }
  };

  const handleResendOne = async (id) => {
    setResendingId(id);
    try {
      const res = await api.post(`/admin/whatsapp/logs/${id}/resend`, {});
      showToast(res.message);
      loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
      loadLogs();
    } finally {
      setResendingId(null);
    }
  };

  const handleResendAllFailed = async () => {
    if (!window.confirm(`Retry sending all ${stats.failed} failed WhatsApp message(s)?`)) return;
    setResendingBulk(true);
    try {
      const res = await api.post('/admin/whatsapp/resend-failed', {});
      showToast(res.message, res.summary?.failedCount > 0 ? 'info' : 'success');
      loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setResendingBulk(false);
    }
  };

  const handleDeleteLog = async (id) => {
    if (!window.confirm('Delete this WhatsApp log entry?')) return;
    try {
      await api.delete(`/admin/whatsapp/logs/${id}`);
      showToast('Log removed.', 'info');
      loadLogs();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleComposeSubmit = async (e) => {
    e.preventDefault();
    setSendingCustom(true);
    try {
      const res = await api.post('/admin/whatsapp/send', compose);
      showToast(res.message);
      setCompose({ toPhone: '', message: '' });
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
      <SEO title="WhatsApp Business Center — Admin" />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-charcoal">
              WhatsApp Business &amp; Chat Center
            </h1>
            <p className="text-xs text-neutral-500">
              Configure your company WhatsApp number for product chats, enable automated API notifications, view Sent/Failed logs, and resend messages.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                config.companyNumber
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border border-amber-200'
              }`}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {config.companyNumber ? `Store Chat: +${config.companyNumber}` : 'Set Company Number'}
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 ${
                config.enabled
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-neutral-100 text-neutral-600 border border-softgray'
              }`}
            >
              Auto API: {config.enabled ? config.provider : 'Off'}
            </span>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-softgray rounded-xl p-4 shadow-sm">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">Total Messages</p>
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

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-softgray pb-3">
          {[
            { id: 'logs', label: `Delivery Logs (${stats.total})`, icon: MessageCircle },
            { id: 'config', label: 'WhatsApp Number & API Config', icon: Settings },
            { id: 'compose', label: 'Send WhatsApp Message', icon: Send },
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

        {/* TAB 1: LOGS */}
        {tab === 'logs' && (
          <div className="space-y-4">
            <div className="bg-white border border-softgray rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  ['ALL', `All (${stats.total})`],
                  ['SENT', `Sent (${stats.sent})`],
                  ['FAILED', `Failed (${stats.failed})`],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setStatusFilter(val)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      statusFilter === val
                        ? val === 'FAILED'
                          ? 'bg-rose-600 text-white'
                          : val === 'SENT'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-charcoal text-white'
                        : 'bg-ivory text-charcoal hover:bg-softgray'
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input-luxury py-1.5 text-xs w-44 rounded-lg">
                  {Object.entries(TEMPLATE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search phone or message..." className="input-luxury pl-8 py-1.5 text-xs w-52 rounded-lg" />
                </div>
                {stats.failed > 0 && (
                  <button
                    type="button"
                    disabled={resendingBulk}
                    onClick={handleResendAllFailed}
                    className="px-3.5 py-2 rounded-lg bg-burgundy text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${resendingBulk ? 'animate-spin' : ''}`} />
                    Resend All Failed ({stats.failed})
                  </button>
                )}
                <button type="button" onClick={loadLogs} className="p-2 rounded-lg border border-softgray hover:bg-ivory">
                  <RefreshCw className="w-4 h-4 text-charcoal" />
                </button>
              </div>
            </div>

            <div className="bg-white border border-softgray rounded-xl overflow-x-auto shadow-sm">
              <table className="w-full text-sm text-left">
                <thead className="bg-ivory text-[11px] uppercase tracking-wider text-neutral-500 border-b border-softgray">
                  <tr>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Client Number</th>
                    <th className="p-3.5">Message &amp; Type</th>
                    <th className="p-3.5">Attempts</th>
                    <th className="p-3.5">Time</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-softgray">
                  {loadingLogs ? (
                    <tr><td colSpan={6} className="p-8 text-center text-neutral-400">Loading WhatsApp logs...</td></tr>
                  ) : logs.length === 0 ? (
                    <tr><td colSpan={6} className="p-10 text-center text-neutral-400 text-xs">No WhatsApp messages logged yet. Order confirmations, status updates, and manual messages appear here.</td></tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-ivory/40">
                        <td className="p-3.5 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase inline-flex items-center gap-1 ${log.status === 'SENT' ? 'bg-emerald-50 text-emerald-700' : log.status === 'FAILED' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                            {log.status === 'SENT' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            {log.status}
                          </span>
                        </td>
                        <td className="p-3.5 font-mono text-xs font-semibold text-charcoal whitespace-nowrap">
                          +{log.toPhone}
                        </td>
                        <td className="p-3.5 max-w-md">
                          <span className="text-[10px] font-bold uppercase bg-ivory px-1.5 py-0.5 rounded text-neutral-600">
                            {TEMPLATE_LABELS[log.templateType] || log.templateType}
                          </span>
                          <p className="text-xs text-charcoal mt-1 line-clamp-2 whitespace-pre-line">{log.message}</p>
                          {log.errorMessage && <p className="text-[11px] text-rose-600 mt-1">{log.errorMessage}</p>}
                        </td>
                        <td className="p-3.5 text-xs font-semibold">{log.attempts}</td>
                        <td className="p-3.5 text-xs text-neutral-500 whitespace-nowrap">{formatDateTime(log.sentAt || log.lastAttemptAt)}</td>
                        <td className="p-3.5 text-right whitespace-nowrap">
                          <a
                            href={buildWhatsAppUrl(log.toPhone, log.message)}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded bg-[#25D366] text-white hover:bg-[#1EBE5D] text-xs font-semibold inline-flex items-center gap-1"
                            title="Open pre-filled message in WhatsApp Web / App"
                          >
                            <ExternalLink className="w-3 h-3" /> Open WA
                          </a>
                          <button
                            type="button"
                            disabled={resendingId === log.id}
                            onClick={() => handleResendOne(log.id)}
                            className="ml-1.5 px-2.5 py-1 rounded bg-burgundy-50 text-burgundy hover:bg-burgundy hover:text-white text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <RotateCcw className={`w-3 h-3 ${resendingId === log.id ? 'animate-spin' : ''}`} /> Resend
                          </button>
                          <button type="button" onClick={() => handleDeleteLog(log.id)} className="p-1.5 text-neutral-400 hover:text-rose-600 ml-1">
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

        {/* TAB 2: CONFIGURATION */}
        {tab === 'config' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={saveConfig} className="lg:col-span-8 bg-white border border-softgray rounded-xl p-6 space-y-5 shadow-sm">
              <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal border-b border-softgray pb-2">
                1. Storefront Product Chat &amp; Company WhatsApp Number
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">
                    Company WhatsApp Number *
                  </label>
                  <input
                    value={config.companyNumber}
                    onChange={(e) => setConfig({ ...config, companyNumber: e.target.value })}
                    placeholder="e.g. 03001234567 or 923001234567"
                    className="input-luxury rounded font-mono"
                  />
                  <p className="text-[11px] text-neutral-400 mt-1">Used for Product &ldquo;Order on WhatsApp&rdquo; buttons, Floating Chat, and Footer.</p>
                </div>
                <div className="flex items-center">
                  <label className="flex items-center gap-2.5 text-xs font-semibold text-charcoal cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.chatEnabled}
                      onChange={(e) => setConfig({ ...config, chatEnabled: e.target.checked })}
                      className="accent-burgundy w-4 h-4"
                    />
                    Show Product WhatsApp &amp; Floating Chat Button on Storefront
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Default Floating Chat Greeting</label>
                <input
                  value={config.defaultGreeting}
                  onChange={(e) => setConfig({ ...config, defaultGreeting: e.target.value })}
                  className="input-luxury rounded text-sm"
                />
              </div>

              <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal border-b border-softgray pb-2 pt-2">
                2. Automated Outbound WhatsApp API (Send to Client Numbers Automatically)
              </h2>

              <label className="flex items-center gap-3 p-3.5 rounded-lg bg-ivory border border-softgray cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.enabled}
                  onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                  className="accent-burgundy w-4 h-4"
                />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-charcoal">
                    Enable Automated WhatsApp API Dispatch
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    Automatically sends WhatsApp Order Confirmations &amp; Shipping Updates from your company WhatsApp API to client numbers.
                  </p>
                </div>
              </label>

              <div>
                <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">WhatsApp API Provider</label>
                <select value={config.provider} onChange={(e) => setConfig({ ...config, provider: e.target.value })} className="input-luxury rounded text-sm">
                  <option value="META_CLOUD">Meta Official WhatsApp Business Cloud API (Recommended)</option>
                  <option value="TWILIO">Twilio WhatsApp Business API</option>
                  <option value="WEBHOOK">Custom Gateway Webhook (UltraMsg / Green-API / WATI)</option>
                </select>
              </div>

              {config.provider === 'META_CLOUD' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Phone Number ID</label>
                    <input value={config.metaPhoneId} onChange={(e) => setConfig({ ...config, metaPhoneId: e.target.value })} placeholder="From Meta Developers Console" className="input-luxury rounded font-mono" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Graph API Version</label>
                    <input value={config.metaVersion} onChange={(e) => setConfig({ ...config, metaVersion: e.target.value })} placeholder="v21.0" className="input-luxury rounded font-mono" />
                  </div>
                  <div className="sm:col-span-2">
                    <div className="flex justify-between mb-1">
                      <label className="text-xs font-semibold uppercase text-neutral-500">Permanent Access Token</label>
                      {config.hasMetaToken && <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded">Encrypted &amp; Saved</span>}
                    </div>
                    <input type="password" value={config.metaToken} onChange={(e) => setConfig({ ...config, metaToken: e.target.value })} placeholder={config.hasMetaToken ? 'Leave blank to keep saved token' : 'EAAG...'} className="input-luxury rounded" />
                  </div>
                </div>
              )}

              {config.provider === 'TWILIO' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <input value={config.twilioSid} onChange={(e) => setConfig({ ...config, twilioSid: e.target.value })} placeholder="Twilio Account SID (AC...)" className="input-luxury rounded font-mono" />
                  <input value={config.twilioFrom} onChange={(e) => setConfig({ ...config, twilioFrom: e.target.value })} placeholder="From Number (e.g. +14155238886)" className="input-luxury rounded font-mono" />
                  <div className="sm:col-span-2">
                    <input type="password" value={config.twilioToken} onChange={(e) => setConfig({ ...config, twilioToken: e.target.value })} placeholder={config.hasTwilioToken ? 'Auth Token Saved (leave blank to keep)' : 'Twilio Auth Token'} className="input-luxury rounded" />
                  </div>
                </div>
              )}

              {config.provider === 'WEBHOOK' && (
                <div className="space-y-3 text-sm">
                  <input value={config.webhookUrl} onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })} placeholder="Gateway POST Endpoint URL (receives { to, from, message })" className="input-luxury rounded" />
                  <input type="password" value={config.webhookToken} onChange={(e) => setConfig({ ...config, webhookToken: e.target.value })} placeholder={config.hasWebhookToken ? 'Bearer Token Saved (leave blank to keep)' : 'Optional Bearer API Token'} className="input-luxury rounded" />
                </div>
              )}

              <button type="submit" disabled={savingConfig} className="btn-primary rounded-lg px-8">
                <ShieldCheck className="w-4 h-4" />
                {savingConfig ? 'Saving...' : 'Save WhatsApp Settings'}
              </button>
            </form>

            {/* Right: Send Test */}
            <div className="lg:col-span-4 space-y-5">
              <div className="bg-white border border-softgray rounded-xl p-6 space-y-4 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-wider text-charcoal">Send Test WhatsApp</h3>
                <p className="text-xs text-neutral-500">Test automated API delivery or open a test chat in WhatsApp Web.</p>
                <input value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="03XX-XXXXXXX" className="input-luxury rounded font-mono text-sm" />
                <button type="button" disabled={testing} onClick={sendTest} className="btn-primary rounded-lg w-full">
                  <Send className="w-4 h-4" /> {testing ? 'Sending...' : 'Send API Test Message'}
                </button>
                {testPhone && (
                  <a
                    href={buildWhatsAppUrl(testPhone, "Assalam-o-Alaikum! Testing Zuby's Collection WhatsApp chat link.")}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" /> Test Click-to-Chat (wa.me)
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: COMPOSE */}
        {tab === 'compose' && (
          <form onSubmit={handleComposeSubmit} className="bg-white border border-softgray rounded-xl p-6 max-w-2xl space-y-4 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wider text-charcoal border-b border-softgray pb-2">
              Send WhatsApp Message to Client
            </h2>
            <div>
              <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Client WhatsApp Number *</label>
              <input required value={compose.toPhone} onChange={(e) => setCompose({ ...compose, toPhone: e.target.value })} placeholder="03XX-XXXXXXX or 923XXXXXXXXX" className="input-luxury rounded font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-neutral-500 mb-1">Message *</label>
              <textarea required rows={5} value={compose.message} onChange={(e) => setCompose({ ...compose, message: e.target.value })} placeholder="Assalam-o-Alaikum! Your Zuby's Collection order update..." className="input-luxury rounded" />
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={sendingCustom} className="btn-primary rounded-lg">
                <Send className="w-4 h-4" /> {sendingCustom ? 'Sending via API...' : 'Send via WhatsApp API'}
              </button>
              {compose.toPhone && compose.message && (
                <a
                  href={buildWhatsAppUrl(compose.toPhone, compose.message)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold uppercase tracking-wider"
                >
                  <ExternalLink className="w-4 h-4" /> Open Directly in WhatsApp
                </a>
              )}
            </div>
          </form>
        )}
      </div>
    </>
  );
}
