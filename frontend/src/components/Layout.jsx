import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Boxes,
  PlusSquare,
  BrainCircuit,
  Truck,
  BarChart3,
  Settings,
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  Leaf,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/batches', label: 'Batch Management', icon: Boxes },
  { to: '/batches/new', label: 'Add New Batch', icon: PlusSquare },
  { to: '/predictions', label: 'AI Predictions', icon: BrainCircuit },
  { to: '/dispatch', label: 'Smart Dispatch', icon: Truck },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => {
        const highRisk = res.data?.lists?.highestRiskBatches || [];
        setAlerts(highRisk.filter((b) => ['High', 'Critical'].includes(b.latestRiskLevel)));
      })
      .catch(() => {});
  }, [location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/batches?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/batches');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#E2E8F0] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-[#E2E8F0]">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[#16845B] flex items-center justify-center text-white">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-[#1E293B]">Amla AI</div>
              <div className="text-[11px] text-[#64748B] leading-none">Cold-Chain Intelligence</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-[#64748B] hover:text-[#1E293B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#E8F5EE] text-[#16845B]'
                      : 'text-[#64748B] hover:bg-slate-50 hover:text-[#1E293B]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E2E8F0]">
          <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3">
            <div className="text-xs font-semibold text-[#1E293B]">ML Engine Status</div>
            <div className="mt-1 text-[11px] text-[#64748B]">
              Food-category-aware Random Forest models (experimental estimates).
            </div>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#64748B] hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>

            <form onSubmit={handleSearch} className="relative w-full max-w-md hidden sm:block">
              <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search batches by ID, product, supplier, or zone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 py-1.5 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:bg-white focus:border-[#16845B] focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B] hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {alerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#DC2626] text-[10px] font-semibold text-white flex items-center justify-center">
                    {alerts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 card p-3 shadow-lg z-30">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                    <span className="text-xs font-semibold text-[#1E293B]">
                      High & Critical Risk Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#64748B] hover:text-[#1E293B]"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 max-h-64 overflow-y-auto divide-y divide-[#E2E8F0]">
                    {alerts.length === 0 ? (
                      <div className="py-4 text-center text-xs text-[#64748B]">
                        No high-risk alerts right now.
                      </div>
                    ) : (
                      alerts.map((b) => (
                        <Link
                          key={b._id}
                          to={`/batches/${b._id}`}
                          onClick={() => setNotifOpen(false)}
                          className="flex items-start gap-2.5 py-2.5 hover:bg-slate-50 rounded px-1"
                        >
                          <AlertCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#1E293B] truncate">
                              {b.productName} ({b.batchId})
                            </div>
                            <div className="text-[11px] text-[#64748B]">
                              {b.latestRiskLevel} Risk ({b.latestRisk}%) • {b.latestRecommendedAction}
                            </div>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User profile */}
            <div className="flex items-center gap-2.5 border-l border-[#E2E8F0] pl-3">
              <div className="h-8 w-8 rounded-full bg-[#E8F5EE] text-[#16845B] flex items-center justify-center text-xs font-bold">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="hidden md:block text-left">
                <div className="text-xs font-semibold text-[#1E293B] leading-tight">
                  {user?.name}
                </div>
                <div className="text-[11px] text-[#64748B] leading-tight">{user?.role}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary px-3 py-1.5 text-xs"
              title="Logout"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page container */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
