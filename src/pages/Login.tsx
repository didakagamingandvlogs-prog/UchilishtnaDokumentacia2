import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../components/ui/AppIcon';
import { useLogin, useRegister } from '../lib/api';

const Login = () => {
  const navigate = useNavigate();
  const loginMutation = useLogin();
  const registerMutation = useRegister();

  {/* Състояния за автентикация */ }

  const [isRegistering, setIsRegistering] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user' as 'user' | 'admin'
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [showPassword, setShowPassword] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  {/* Основна функция за изпращане */ }
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.email || !formData.password || (isRegistering && !formData.name)) {
      setErrors({ general: 'Моля, попълнете всички задължителни полета' });
      return;
    }

    try {
      if (isRegistering) {
        await registerMutation.mutateAsync({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role
        } as any, {
          onSuccess: () => navigate('/dashboard')
        });
      } else {
        await loginMutation.mutateAsync({
          email: formData.email,
          password: formData.password
        }, {
          onSuccess: () => navigate('/dashboard')
        });
      }
    } catch (err: any) {
      setErrors({ general: err.response?.data?.error || (isRegistering ? 'Грешка при регистрация.' : 'Грешен имейл или парола.') });
    }
  };

  const isLoading = loginMutation.isPending || registerMutation.isPending;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Side - Login Form */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="flex items-center justify-center mb-6">
              <div className="w-12 h-12 bg-primary flex items-center justify-center rounded-xl mr-3 shadow-card">
                <Icon name="GraduationCap" size={24} color="white" />
              </div>
              <div>
                <h1 className="text-2xl font-heading font-bold text-primary">SchoolDocs</h1>
                <p className="text-sm text-text-secondary">Училищна Документация</p>
              </div>
            </div>
            <h2 className="text-3xl font-heading font-bold text-text-primary">
              {isRegistering ? 'Регистрация' : 'Добре дошли отново'}
            </h2>
            <p className="mt-2 text-text-secondary">
              {isRegistering ? 'Създайте нов профил в системата' : 'Влезте във вашия профил'}
            </p>
          </div>

          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            {errors.general && (
              <div className="bg-error-50 border border-error-500 text-error-700 px-4 py-3 rounded-lg flex items-center space-x-2">
                <Icon name="AlertCircle" size={16} className="text-error" />
                <span className="text-sm font-medium">{errors.general}</span>
              </div>
            )}

            <div className="space-y-4">
              {isRegistering && (
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-2">Име и Фамилия</label>
                  <input
                    name="name" type="text" value={formData.name} onChange={handleInputChange}
                    className="block w-full px-4 py-3 border border-border rounded-lg bg-surface focus:outline-none focus:border-primary nav-transition"
                    placeholder="Въведете вашите имена"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">Имейл</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Icon name="Mail" size={16} className="text-text-secondary" />
                  </div>
                  <input
                    name="email" type="email" value={formData.email} onChange={handleInputChange}
                    className="block w-full pl-10 pr-3 py-3 border border-border rounded-lg bg-surface focus:outline-none focus:border-primary nav-transition"
                    placeholder="Въведете вашия имейл"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-2">Парола</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Icon name="Lock" size={16} className="text-text-secondary" />
                  </div>
                  <input
                    name="password" type={showPassword ? 'text' : 'password'} value={formData.password} onChange={handleInputChange}
                    className="block w-full pl-10 pr-10 py-3 border border-border rounded-lg bg-surface focus:outline-none focus:border-primary nav-transition"
                    placeholder="Въведете парола"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-secondary">
                    <Icon name={showPassword ? 'EyeOff' : 'Eye'} size={18} />
                  </button>
                </div>
              </div>

              {isRegistering && (
                <div>
                  <label className="block text-sm font-medium text-text-primary mb-2">Роля</label>
                  <select
                    name="role" value={formData.role} onChange={handleInputChange}
                    className="block w-full px-4 py-3 border border-border rounded-lg bg-surface focus:outline-none focus:border-primary"
                  >
                    <option value="user">Потребител</option>
                    <option value="admin">Администратор</option>
                  </select>
                </div>
              )}
            </div>

            <button type="submit" disabled={isLoading} className="w-full flex justify-center py-3 px-4 rounded-lg text-white bg-primary hover:bg-primary-700 hover:shadow-card-hover focus:outline-none nav-transition font-medium">
              {isLoading ? 'Зареждане...' : (isRegistering ? 'Регистрация' : 'Вход')}
            </button>

            <div className="text-center">
              <button type="button" onClick={() => setIsRegistering(!isRegistering)} className="text-sm text-primary hover:text-primary-700 font-medium">
                {isRegistering ? 'Вече имате акаунт? Вход' : 'Нямате акаунт? Регистрация'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Дясна страна - Геройски банер */}
      <div className="hidden lg:flex lg:flex-1 bg-primary text-white">
        <div className="flex-1 flex flex-col justify-center px-12 relative overflow-hidden">
          <div className="max-w-lg relative z-10">
            <h2 className="text-4xl font-heading font-bold mb-6 text-white">Дигитализирайте училищната документация</h2>
            <p className="text-lg text-primary-100 mb-8 font-medium">
              Сигурна, бърза и организирана система за управление на заповеди, протоколи, отчети и планове. Удобен достъп отвсякъде.
            </p>

            <div className="space-y-4">
              {['Бързо търсене и филтриране', 'Ролеви достъп (Админ/Потребител)', 'Качване и изтегляне на файлове', 'Организиране по категории'].map((feat, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                    <Icon name="Check" size={16} color="white" />
                  </div>
                  <span className="font-medium text-white">{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
