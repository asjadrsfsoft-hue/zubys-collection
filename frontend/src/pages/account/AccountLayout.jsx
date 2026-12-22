import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { User, Package, Heart, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import Breadcrumbs from '../../components/common/Breadcrumbs';

export default function AccountLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    showToast('Signed out successfully.', 'info');
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 text-xs font-semibold uppercase tracking-wider transition-colors ${
      isActive ? 'bg-burgundy text-white' : 'text-charcoal hover:bg-ivory'
    }`;

  return (
    <>
      <div className="bg-white border-b border-softgray">
        <div className="container-luxury py-8">
          <Breadcrumbs items={[{ label: 'My Account' }]} />
          <h1 className="font-serif text-3xl font-semibold text-charcoal mt-3">
            Welcome, {user?.fullName}
          </h1>
          <p className="text-xs text-neutral-500 mt-1">{user?.email}</p>
        </div>
      </div>

      <div className="container-luxury py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-white border border-softgray overflow-hidden">
          <nav className="divide-y divide-softgray">
            <NavLink to="/account" end className={navClass}>
              <User className="w-4 h-4" /> Profile &amp; Addresses
            </NavLink>
            <NavLink to="/account/orders" className={navClass}>
              <Package className="w-4 h-4" /> My Orders
            </NavLink>
            <NavLink to="/wishlist" className={navClass}>
              <Heart className="w-4 h-4" /> Saved Wishlist
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-rose-700 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </nav>
        </aside>

        <div className="lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </>
  );
}
