import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Icon from './ui/AppIcon';
import { useVerifySession, logout as apiLogout, API_BASE_URL } from '../lib/api';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const { data: authUser } = useVerifySession();
  const logout = apiLogout;
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  if (!authUser) {
    return null;
  }

  const user = authUser;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Статични елементи за навигация
  const navigationItems = [
    {
      section: 'overview',
      label: 'Табло',
      items: [
        {
          label: 'Начало',
          path: '/dashboard',
          icon: 'LayoutDashboard',
          tooltip: 'Начално табло'
        }
      ]
    },
    {
      section: 'documents',
      label: 'Документация',
      items: [
        {
          label: 'Всички документи',
          path: '/documents',
          icon: 'FileText',
          tooltip: 'Преглед, търсене и филтриране'
        }
      ]
    },
    {
      section: 'administration',
      label: 'Администрация',
      items: [
        {
          label: 'Админ панел',
          path: '/admin',
          icon: 'ShieldCheck',
          tooltip: 'Пълен контрол над системата'
        }
      ]
    },
    {
      section: 'help',
      label: 'Помощ',
      items: [
        {
          label: 'Помощна информация',
          path: '/help',
          icon: 'HelpCircle',
          tooltip: 'Ръководство за системата'
        }
      ]
    }
  ];

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  const isItemActive = (path: string) => {
    if (path === '/admin') {
      return location?.pathname.startsWith('/admin');
    }
    return location?.pathname === path;
  };

  return (
    <>
      {/* Мобилен слой (Overlay) */}
      {!collapsed && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-sidebar"
          onClick={onToggle}
        />
      )}
      {/* Странична лента (Sidebar) */}
      <aside
        ref={sidebarRef}
        className={`
         fixed top-header-height left-0 h-[calc(100vh-64px)] bg-primary border-r border-border z-sidebar
         nav-transition lg:translate-x-0
         ${collapsed ? '-translate-x-full lg:w-sidebar-collapsed' : 'translate-x-0 w-sidebar-width'}
       `}>
        <div className="flex flex-col h-full">
          {/* Заглавна част на страничната лента */}
          <div className="p-4 border-b border-primary-700">
            <div className="flex items-center justify-between">
              {!collapsed && (
                <h2 className="font-heading font-semibold text-white">SchoolDocs</h2>
              )}
              <button
                onClick={onToggle}
                className="p-2 rounded-lg hover:bg-primary-700 nav-transition"
                aria-label={collapsed ? 'Разширяване на страничната лента' : 'Свиване на страничната лента'}
              >
                <Icon
                  name={collapsed ? 'ChevronRight' : 'ChevronLeft'}
                  size={16}
                  color="white"
                />
              </button>
            </div>
            {!collapsed && (
              <p className="text-xs text-primary-200 mt-1">Система за управление</p>
            )}
          </div>

          {/* Навигационно съдържание */}
          <nav className="flex-1 overflow-y-scroll scrollbar-hide py-4"
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              WebkitScrollbar: { display: 'none' }
            } as any}
            onWheel={(e) => {
              e?.currentTarget?.scrollBy({
                top: e?.deltaY,
                behavior: 'auto'
              });
            }}>
            {navigationItems?.map((section) => {
              const visibleItems = section?.items?.filter(_item => {
                if (section.section === 'administration') return user.role === 'admin';
                return true;
              });

              if (visibleItems.length === 0) return null;

              return (
                <div key={section?.section} className="mb-6">
                  {!collapsed && (
                    <h3 className="px-4 mb-2 text-xs font-caption font-medium text-primary-200 uppercase tracking-wider">
                      {section?.label}
                    </h3>
                  )}

                  <ul className="space-y-1 px-2">
                    {visibleItems.map((item) => (
                      <li key={item?.path}>
                        <button
                          onClick={() => handleNavigation(item?.path)}
                          className={`
                          w-full flex items-center px-3 py-3 rounded-lg nav-transition
                          ${isItemActive(item?.path)
                              ? 'bg-white text-primary shadow-card'
                              : 'text-primary-100 hover:bg-primary-700 hover:text-white'
                            }
                          ${collapsed ? 'justify-center' : 'justify-start space-x-3'}
                        `}
                          title={collapsed ? item?.tooltip : ''}
                          aria-label={item?.label}
                        >
                          <Icon
                            name={item?.icon as any}
                            size={20}
                            color={isItemActive(item?.path) ? '#283593' : '#E8EAF6'}
                          />
                          {!collapsed && (
                            <span className="font-nav text-nav font-medium">{item?.label}</span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </nav>

          {/* Долна част на страничната лента - Профил и Известия */}
          <div className="p-4 border-t border-primary-700 mt-auto">
            {collapsed ? (
              <div className="flex flex-col items-center space-y-4">
                <button
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="w-8 h-8 rounded-xl gradient-primary flex items-center justify-center shadow-card bg-cover bg-center ring-2 ring-primary-700 hover:ring-white nav-transition overflow-hidden"
                  style={{ backgroundImage: user.avatar ? `url(${user.avatar.startsWith('http') ? user.avatar : `${API_BASE_URL.replace('/api', '')}${user.avatar}`})` : 'none' }}
                >
                  {!user.avatar && (
                    <span className="text-white text-xs font-semibold">{user?.name?.charAt(0) || 'U'}</span>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex flex-col space-y-3">
                {/* Карта на потребителския профил */}
                <div className="relative">
                  <button
                    onClick={() => setShowUserDropdown(!showUserDropdown)}
                    className={`
                      flex justify-between items-center w-full p-3 rounded-2xl nav-transition group
                      border border-white/10 shadow-lg
                      ${showUserDropdown ? 'bg-primary-600 ring-2 ring-white/20' : 'bg-white/5 hover:bg-white/10'}
                    `}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center shadow-card bg-cover bg-center flex-shrink-0 relative overflow-hidden ring-2 ring-white/10 group-hover:ring-white/30 nav-transition"
                        style={{ backgroundImage: user.avatar ? `url(${user.avatar.startsWith('http') ? user.avatar : `${API_BASE_URL.replace('/api', '')}${user.avatar}`})` : 'none' }}
                      >
                        {!user.avatar && (
                          <span className="text-white text-base font-bold">{user?.name?.charAt(0) || 'U'}</span>
                        )}
                        <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-10 transition-opacity"></div>
                      </div>
                      <div className="flex flex-col text-left min-w-0">
                        <p className="text-sm font-bold text-white truncate leading-tight">{user?.name || 'Потребител'}</p>
                        <p className="text-[10px] text-primary-200 uppercase tracking-wider font-bold mt-0.5 truncate opacity-80">
                          {user?.role === 'admin' ? 'Администратор' : 'Потребител'}
                        </p>
                      </div>
                    </div>
                    <Icon
                      name={showUserDropdown ? 'ChevronUp' : 'ChevronDown'}
                      size={18}
                      color="white"
                      className={`flex-shrink-0 ml-2 transition-transform duration-300 ${showUserDropdown ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {/* Падащо меню на потребителя (отваря се нагоре) */}
                  {showUserDropdown && (
                    <div className="absolute left-0 bottom-full mb-2 w-64 bg-surface rounded-xl shadow-floating border border-border z-dropdown overflow-hidden">
                      <div className="p-4 border-b border-border bg-background">
                        <p className="font-semibold text-text-primary truncate">{user?.name || 'Потребител'}</p>
                        <p className="text-sm text-text-secondary truncate">{user?.email}</p>
                      </div>
                      <div className="py-1">
                        <button
                          onClick={() => {
                            navigate('/profile');
                            setShowUserDropdown(false);
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-text-primary hover:bg-background nav-transition flex items-center space-x-3"
                        >
                          <Icon name="Settings" size={16} color="#757575" />
                          <span>Настройки</span>
                        </button>
                      </div>
                      <div className="border-t border-border py-1">
                        <button
                          onClick={handleLogout}
                          className="w-full px-4 py-2 text-left text-sm text-error hover:bg-error-50 nav-transition flex items-center space-x-3"
                        >
                          <Icon name="LogOut" size={16} color="#F44336" />
                          <span>Изход</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
