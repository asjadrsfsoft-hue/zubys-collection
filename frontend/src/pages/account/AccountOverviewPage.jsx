import { useState, useEffect } from 'react';
import { Plus, Trash2, MapPin } from 'lucide-react';
import SEO from '../../components/common/SEO';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { api } from '../../services/api';
import { PAKISTAN_PROVINCES } from '../../utils/format';

export default function AccountOverviewPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    whatsapp: user?.whatsapp || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [addresses, setAddresses] = useState([]);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: 'Home',
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    whatsapp: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    province: 'Punjab',
    postalCode: '',
    isDefault: true,
  });

  const loadAddresses = async () => {
    try {
      const res = await api.get('/users/addresses');
      setAddresses(res.addresses || []);
    } catch {
      setAddresses([]);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/auth/profile', profile);
      setUser(res.user);
      showToast('Profile updated.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/password', pwForm);
      showToast('Password changed successfully.');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const saveAddress = async (e) => {
    e.preventDefault();
    try {
      await api.post('/users/addresses', addrForm);
      showToast('Address saved.');
      setShowAddrForm(false);
      setAddrForm({
        label: 'Home',
        fullName: user?.fullName || '',
        phone: user?.phone || '',
        whatsapp: '',
        addressLine1: '',
        addressLine2: '',
        city: '',
        province: 'Punjab',
        postalCode: '',
        isDefault: false,
      });
      loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const deleteAddress = async (id) => {
    try {
      await api.delete(`/users/addresses/${id}`);
      showToast('Address removed.', 'info');
      loadAddresses();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <>
      <SEO title="My Account" />
      <div className="space-y-8">
        {/* Profile Form */}
        <form onSubmit={saveProfile} className="bg-white border border-softgray p-6 sm:p-7 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">Personal Information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Full Name</label>
              <input required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} className="input-luxury" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Email Address</label>
              <input disabled value={user?.email || ''} className="input-luxury bg-ivory text-neutral-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Phone</label>
              <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="input-luxury" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">WhatsApp</label>
              <input value={profile.whatsapp} onChange={(e) => setProfile({ ...profile, whatsapp: e.target.value })} className="input-luxury" />
            </div>
          </div>
          <button type="submit" className="btn-primary">Save Profile</button>
        </form>

        {/* Address Book */}
        <div className="bg-white border border-softgray p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-charcoal">Saved Addresses</h2>
            <button
              type="button"
              onClick={() => setShowAddrForm((v) => !v)}
              className="btn-outline py-2 px-4 text-[11px]"
            >
              <Plus className="w-3.5 h-3.5" /> Add Address
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={saveAddress} className="bg-ivory border border-softgray p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required placeholder="Label (Home / Office)" value={addrForm.label} onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })} className="input-luxury" />
                <input required placeholder="Recipient Name" value={addrForm.fullName} onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })} className="input-luxury" />
                <input required placeholder="Phone" value={addrForm.phone} onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })} className="input-luxury" />
              </div>
              <input required placeholder="Street Address" value={addrForm.addressLine1} onChange={(e) => setAddrForm({ ...addrForm, addressLine1: e.target.value })} className="input-luxury" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required placeholder="City" value={addrForm.city} onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })} className="input-luxury" />
                <select value={addrForm.province} onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })} className="input-luxury">
                  {PAKISTAN_PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
                <input placeholder="Postal Code" value={addrForm.postalCode} onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })} className="input-luxury" />
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} className="accent-burgundy" />
                Set as default delivery address
              </label>
              <div className="flex gap-2">
                <button type="submit" className="btn-primary py-2.5">Save Address</button>
                <button type="button" onClick={() => setShowAddrForm(false)} className="btn-outline py-2.5">Cancel</button>
              </div>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-neutral-500">No saved addresses yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {addresses.map((a) => (
                <div key={a.id} className="border border-softgray p-4 flex items-start justify-between gap-3">
                  <div className="text-sm">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-burgundy" />
                      <span className="font-semibold text-charcoal">{a.label}</span>
                      {a.isDefault && (
                        <span className="text-[10px] uppercase bg-burgundy-50 text-burgundy px-2 py-0.5 font-semibold">Default</span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-charcoal mt-1.5">{a.fullName} · {a.phone}</p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {a.addressLine1}, {a.city}, {a.province} {a.postalCode}
                    </p>
                  </div>
                  <button type="button" onClick={() => deleteAddress(a.id)} className="text-neutral-400 hover:text-rose-600 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Security / Change Password */}
        <form onSubmit={changePassword} className="bg-white border border-softgray p-6 sm:p-7 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-charcoal">Change Password</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">Current Password</label>
              <input required type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} className="input-luxury" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1.5">New Password (min 8 chars)</label>
              <input required minLength={8} type="password" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} className="input-luxury" />
            </div>
          </div>
          <button type="submit" className="btn-dark">Update Password</button>
        </form>
      </div>
    </>
  );
}
