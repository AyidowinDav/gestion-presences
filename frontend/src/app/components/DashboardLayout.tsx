import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  DoorOpen,
  Calendar,
  CalendarDays,
  ClipboardList,
  FileText,
  Radio,
  LogOut,
  Menu,
  X,
  FolderTree,
  ClipboardCheck
} from 'lucide-react';
import { AppDataProvider } from '../context/AppDataContext';
import apiService from '../services/api';

const navItems = [
  { name: 'Dashboard', path: '/', icon: LayoutDashboard },
  { name: 'Inscriptions', path: '/students', icon: ClipboardCheck },
  { name: 'Enseignants', path: '/teachers', icon: Users },
  { name: 'Filières', path: '/majeurs', icon: FolderTree },
  { name: 'Salles', path: '/rooms', icon: DoorOpen },
  { name: 'Cours', path: '/courses', icon: BookOpen },
  { name: 'Séances', path: '/sessions', icon: Calendar },
  { name: 'Emploi du Temps', path: '/calendar', icon: CalendarDays },
  { name: 'Présences', path: '/attendance', icon: ClipboardList },
  { name: 'Rapports', path: '/reports', icon: FileText },
  { name: 'Simulateur RFID', path: '/rfid-simulator', icon: Radio },
];

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Guard d'authentification — redirige vers /login si aucun token présent
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      navigate('/login', { replace: true });
    }
  }, [location.pathname, navigate]);

  const handleLogout = () => {
    apiService.logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col bg-slate-900">
        <div className="flex flex-col flex-1 min-h-0">
          {/* Logo */}
          <div className="flex items-center h-16 px-4 bg-slate-950 border-b border-slate-800 gap-3">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
              <img src="/logo.png" alt="UATM" className="w-9 h-9 object-contain" />
            </div>
            <span className="text-lg font-semibold text-white leading-tight">GASAprésences</span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${isActive
                    ? 'bg-slate-700 text-white shadow-lg shadow-slate-900/20'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                >
                  <Icon className="w-5 h-5 mr-3" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* User Section */}
          <div className="p-4 border-t border-slate-800">
            <div className="flex items-center mb-3">
              <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center">
                <span className="text-sm font-semibold text-white">AD</span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-white">Administrateur</p>
                <p className="text-xs text-slate-400">admin@univ.com</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Déconnexion
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-slate-900/80" onClick={() => setSidebarOpen(false)} />
          <aside className="fixed inset-y-0 left-0 w-64 bg-slate-900">
            <div className="flex flex-col h-full">
              {/* Logo */}
              <div className="flex items-center justify-between h-16 px-4 bg-slate-950 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                    <img src="/logo.png" alt="UATM" className="w-9 h-9 object-contain" />
                  </div>
                  <span className="text-lg font-semibold text-white">GASAprésences</span>
                </div>
                <button onClick={() => setSidebarOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Navigation */}
              <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;

                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${isActive
                        ? 'bg-slate-700 text-white shadow-lg shadow-slate-900/20'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                        }`}
                    >
                      <Icon className="w-5 h-5 mr-3" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>

              {/* User Section */}
              <div className="p-4 border-t border-slate-800">
                <div className="flex items-center mb-3">
                  <div className="w-10 h-10 bg-slate-700 rounded-full flex items-center justify-center">
                    <span className="text-sm font-semibold text-white">AD</span>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm font-medium text-white">Administrateur</p>
                    <p className="text-xs text-slate-400">admin@univ.com</p>
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Déconnexion
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="lg:pl-64">
        {/* Mobile Header */}
        <div className="sticky top-0 z-40 flex items-center h-16 px-4 bg-white border-b border-gray-200 lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center ml-4 gap-2">
            <div className="w-8 h-8 bg-slate-900 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0">
              <img src="/logo.png" alt="UATM" className="w-7 h-7 object-contain" />
            </div>
            <span className="text-lg font-semibold text-gray-900">GASAprésences</span>
          </div>
        </div>

        {/* Page Content */}
        <main className="p-6 lg:p-8">
          <AppDataProvider>
            <Outlet />
          </AppDataProvider>
        </main>
      </div>
    </div>
  );
}





