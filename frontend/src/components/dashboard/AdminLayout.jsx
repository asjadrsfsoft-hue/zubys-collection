import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Award,
  ShoppingCart,
  Users,
  Ticket,
  Image as ImageIcon,
  Mail,
  MessageSquare,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Layers,
  FileText,
  Send,
  Inbox,
  MessageCircle,
} from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Page Builder', to: '/admin/sections', icon: Layers },
  { label: 'Website Pages', to: '/admin/pages', icon: FileText },
  { label: 'Products', to: '/admin/products', icon: Package },
  { label: 'Categories', to: '/admin/categories', icon: FolderTree },
  { label: 'Brands', to: '/admin/brands', icon: Award },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingCart },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Coupons', to: '/admin/coupons', icon: Ticket },
  { label: 'Banners', to: '/admin/banners', icon: ImageIcon },
  { label: 'Reviews', to: '/admin/reviews', icon: MessageSquare },
  { label: 'Contact Inquiries', to: '/admin/inquiries', icon: Inbox },
  { label: 'Newsletter', to: '/admin/newsletter', icon: Mail },
  { label: 'Email & SMTP', to: '/admin/emails', icon: Send },
  { label: 'WhatsApp', to: '/admin/whatsapp', icon: MessageCircle },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast('Signed out of Admin Portal.', 'info');
    navigate('/admin/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-burgundy text-white shadow-sm'
        : 'text-neutral-600 hover:bg-ivory hover:text-charcoal'
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-softgray">
      <div className="px-5 py-4 border-b border-softgray flex items-center justify-between">
        <Link to="/admin">
          <Logo compact />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-neutral-500"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {ADMIN_NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setSidebarOpen(false)}
            className={linkClass}
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-softgray space-y-1">
        <Link
          to="/"
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider text-neutral-600 hover:bg-ivory"
        >
          <ExternalLink className="w-4 h-4" /> View Storefront
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider text-rose-700 hover:bg-rose-50"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F5F2] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 bg-black/40" />
          <div className="relative w-64 h-full z-10 shadow-xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-softgray px-4 sm:px-8 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-charcoal"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-burgundy">
              Zuby&apos;s Collection Admin
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-charcoal leading-tight">{user?.fullName}</p>
              <p className="text-[11px] text-neutral-500 uppercase tracking-wider">{user?.role}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-burgundy text-white flex items-center justify-center text-xs font-bold">
              {(user?.fullName || 'A').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1520px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
