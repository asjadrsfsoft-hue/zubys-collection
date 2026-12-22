import { useState } from 'react';
import { MapPin, Phone, MessageCircle, Mail, Clock, Send } from 'lucide-react';
import SEO from '../../components/common/SEO';
import Breadcrumbs from '../../components/common/Breadcrumbs';
import { useStore } from '../../contexts/StoreContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../services/api';

export default function ContactPage() {
  const { settings } = useStore();
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/contact', form);
      showToast(res.message || 'Message received!');
      setSent(true);
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      showToast(err.message || 'Could not send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO title="Contact Us" description="Get in touch with Zuby's Collection customer care for order inquiries, sizing guidance, and boutique visits." />
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-10">
          <Breadcrumbs items={[{ label: 'Contact Us' }]} />
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-charcoal mt-4">
            Contact Client Care
          </h1>
          <p className="text-sm text-neutral-500 mt-1.5">
            Have a question about sizing, fabric details, bulk orders, or an existing shipment? We&apos;re here to assist.
          </p>
        </div>
      </div>

      <div className="container-luxury py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-softgray p-7 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-charcoal">Store Details</h2>
            <div className="space-y-4 text-sm text-neutral-600">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-burgundy shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">Boutique Address</p>
                  <p className="mt-0.5">{settings.store_address || 'Configurable in Admin Settings'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-burgundy shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">Telephone</p>
                  <p className="mt-0.5">{settings.store_phone || 'Configurable in Admin Settings'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MessageCircle className="w-5 h-5 text-burgundy shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">WhatsApp Support</p>
                  <p className="mt-0.5">{settings.store_whatsapp || 'Configurable in Admin Settings'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-burgundy shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">Email</p>
                  <p className="mt-0.5">{settings.store_email || 'Configurable in Admin Settings'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-burgundy shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-charcoal">Business Hours</p>
                  <p className="mt-0.5">{settings.business_hours || 'Mon – Sat: 11:00 AM – 9:00 PM PKT'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="bg-white border border-softgray p-7 sm:p-8 space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-charcoal">Send Us a Message</h2>
            {sent && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-sm">
                Thank you! Your inquiry has been logged and our team will respond promptly.
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Full Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-luxury" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Email Address *</label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-luxury" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Phone / WhatsApp</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-luxury" />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Subject *</label>
                <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input-luxury" placeholder="Order query, size help, etc." />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Message *</label>
              <textarea required rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input-luxury" />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary px-8">
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
