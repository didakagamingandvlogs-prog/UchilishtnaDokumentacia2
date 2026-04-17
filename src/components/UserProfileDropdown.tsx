import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './ui/AppIcon';
import { API_BASE_URL } from '../lib/api';

export interface UserProfileDropdownProps {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    avatar?: string;
  };
  onLogout: () => void;
  className?: string;
}

const UserProfileDropdown = ({ user, onLogout, className = '' }: UserProfileDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleProfileClick = () => {
    navigate('/profile');
    setIsOpen(false);
  };

  const handleHelpClick = () => {
    navigate('/help');
    setIsOpen(false);
  };

  const handleLogoutClick = () => {
    onLogout();
    setIsOpen(false);
  };

  const menuItems = [
    {
      label: 'Моят Профил',
      icon: 'User',
      onClick: handleProfileClick,
      color: '#7f8c8d'
    },
    {
      label: 'Настройки',
      icon: 'Settings',
      onClick: handleProfileClick, // И двете водят към профила засега, според изискванията
      color: '#7f8c8d'
    },
    {
      label: 'Помощ и поддръжка',
      icon: 'HelpCircle',
      onClick: handleHelpClick,
      color: '#7f8c8d'
    }
  ];

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-3 p-2 rounded-lg hover:bg-primary-100 nav-transition focus:outline-none focus:ring-2 focus:ring-border-focus"
        aria-label="Потребителско меню"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center overflow-hidden">
          {user.avatar ? (
            <img 
              src={user.avatar.startsWith('http') ? user.avatar : `${API_BASE_URL.replace('/api', '')}${user.avatar}`} 
              alt="" 
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-white text-sm font-medium">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </span>
          )}
        </div>
        <div className="hidden lg:block text-left">
          <p className="text-sm font-medium text-text-primary">{user?.name || 'Потребител'}</p>
          <p className="text-xs text-text-secondary">{user?.role === 'admin' ? 'Администратор' : 'Служител'}</p>
        </div>
        <Icon
          name="ChevronDown"
          size={16}
          color="#7f8c8d"
          className={`nav-transition ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-surface rounded-lg shadow-floating border border-border z-dropdown">
          {/* Секция с информация за потребителя */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center overflow-hidden">
                {user.avatar ? (
                  <img 
                    src={user.avatar.startsWith('http') ? user.avatar : `${API_BASE_URL.replace('/api', '')}${user.avatar}`} 
                    alt="" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-white font-medium">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-text-primary truncate">{user?.name || 'Потребител'}</p>
                <p className="text-sm text-text-secondary truncate">{user?.email || 'потребител@училище.bg'}</p>
              </div>
            </div>
            <div className="mt-3">
              <span className="inline-flex items-center px-2 py-1 bg-secondary-100 text-secondary-700 text-xs rounded-full font-medium">
                <Icon name="Shield" size={12} color="#0e7490" className="mr-1" />
                {user?.role === 'admin' ? 'Администратор' : 'Служител'}
              </span>
            </div>
          </div>

          {/* Елементи на менюто */}
          <div className="py-2">
            {menuItems.map((item, index) => (
              <button
                key={index}
                onClick={item.onClick}
                className="w-full px-4 py-2 text-left text-sm text-text-primary hover:bg-background nav-transition flex items-center space-x-3 focus:outline-none focus:bg-background"
              >
                <Icon name={item.icon as any} size={16} color={item.color} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Статус на акаунта */}
          <div className="px-4 py-2 border-t border-border">
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-secondary">Статус на акаунта</span>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-success rounded-full"></div>
                <span className="text-success font-medium">Активен</span>
              </div>
            </div>
          </div>

          {/* Секция за изход */}
          <div className="border-t border-border py-2">
            <button
              onClick={handleLogoutClick}
              className="w-full px-4 py-2 text-left text-sm text-error hover:bg-error-100 nav-transition flex items-center space-x-3 focus:outline-none focus:bg-error-100"
            >
              <Icon name="LogOut" size={16} color="#e74c3c" />
              <span>Изход</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfileDropdown;
