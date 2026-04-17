import { useNavigate } from 'react-router-dom';
import Icon from './ui/AppIcon';

interface HeaderProps {
  onMenuToggle: () => void;
  sidebarCollapsed: boolean;
}

const Header: React.FC<HeaderProps> = ({ onMenuToggle }) => {
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 left-0 right-0 h-header-height bg-surface border-b border-border z-header shadow-card">
      <div className="flex items-center justify-between h-full px-4 md:px-6">
        {/* Лява секция - Лого и превключвател за менюто */}
        <div className="flex items-center space-x-3 md:space-x-4 min-w-0">
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-2 rounded-lg hover:bg-primary-50 nav-transition flex-shrink-0"
            aria-label="Превключване на менюто"
          >
            <Icon name="Menu" size={20} color="#283593" />
          </button>

          <div className="flex items-center space-x-2 md:space-x-3 min-w-0" onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
            <div className="w-8 h-8 md:w-10 md:h-10 gradient-primary rounded-xl flex items-center justify-center shadow-card flex-shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="md:w-6 md:h-6">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M2 17L12 22L22 17" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M2 12L12 17L22 12" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="hidden sm:block min-w-0">
              <h1 className="text-lg md:text-xl font-heading font-bold text-primary truncate">SchoolDocs</h1>
              <p className="text-xs text-text-secondary font-medium truncate">Училищна Документация</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
