import { useNavigate } from 'react-router-dom';
import Icon from '../components/ui/AppIcon';

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6">
      <div className="max-w-md w-full text-center flex flex-col items-center">

        {/* Изчистена икона */}
        <div className="w-24 h-24 bg-primary-50 rounded-full flex items-center justify-center mb-8 shadow-sm">
          <Icon name="FileQuestion" size={48} className="text-primary" />
        </div>

        {/* Текстово съдържание */}
        <h1 className="text-7xl font-black text-text-primary mb-4 tracking-tight">
          404
        </h1>
        <h2 className="text-2xl font-heading font-bold text-text-primary mb-3">
          Страницата не е намерена
        </h2>
        <p className="text-text-secondary mb-10 leading-relaxed px-4">
          Съжаляваме, но адресът, който търсите, не съществува или е бил преместен.
        </p>

        {/* Бутони за действие */}
        <div className="flex flex-col w-full gap-3 sm:px-8">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full py-3.5 gradient-primary text-white rounded-xl font-semibold hover:shadow-card-hover nav-transition flex items-center justify-center gap-2"
          >
            <Icon name="LayoutDashboard" size={18} color="white" />
            <span>Начално табло</span>
          </button>

          <button
            onClick={() => navigate(-1)}
            className="w-full py-3.5 bg-surface border border-border text-text-primary rounded-xl font-medium hover:bg-background nav-transition flex items-center justify-center gap-2"
          >
            <Icon name="ArrowLeft" size={18} />
            <span>Връщане назад</span>
          </button>
        </div>

        {/* Връзка за поддръжка */}
        <div className="mt-12">
          <p className="text-sm text-text-muted flex items-center justify-center gap-1.5">
            <Icon name="HelpCircle" size={16} />
            Нуждаете се от помощ?
            <button onClick={() => navigate('/help')} className="text-primary font-medium hover:underline transition-all">
              Помощен панел
            </button>
          </p>
        </div>

      </div>
    </div>
  );
};

export default NotFound;
