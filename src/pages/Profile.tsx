import React, { useState } from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Icon, { IconName } from '../components/ui/AppIcon';
import Button from '../components/ui/Button';
import { useVerifySession, useUpdateProfile, useChangePassword, API_BASE_URL } from '../lib/api';

interface InputFieldProps {
  label: string;
  icon: IconName;
  children: React.ReactNode;
}

const InputField = ({ label, icon, children }: InputFieldProps) => (
  <div>
    <label className="block text-sm font-medium text-text-secondary mb-2">{label}</label>
    <div className="relative group">
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-secondary group-focus-within:text-secondary-500 transition-colors duration-300">
        <Icon name={icon} size={20} />
      </div>
      {children}
    </div>
  </div>
);

const editableClass =
  'w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-primary-50 bg-surface text-text-primary focus:outline-none focus:border-secondary-400 focus:ring-4 focus:ring-secondary-100/50 transition-all duration-300 placeholder:text-text-muted font-medium';

const readonlyClass =
  'w-full pl-11 pr-4 py-3.5 rounded-2xl border-2 border-background-alt bg-background-alt/50 text-text-secondary cursor-not-allowed font-medium';

const ProfilePage = () => {
  const { data: authUser } = useVerifySession();
  const updateProfileMutation = useUpdateProfile();
  const changePasswordMutation = useChangePassword();
  
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  {/* Секция за аватар */}
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  {/* Секция за име */}
  const [nameEdit, setNameEdit] = useState(false);
  const [nameValue, setNameValue] = useState(authUser?.name || '');
  const [nameStatus, setNameStatus] = useState<'success' | null>(null);

  {/* Секция за парола */}
  const [pwData, setPwData] = useState({ old: '', new: '', confirm: '' });
  const [pwStatus, setPwStatus] = useState<'success' | 'wrong_password' | 'mismatch' | 'short' | null>(null);
  const [showPw, setShowPw] = useState({ old: false, new: false, confirm: false });

  const handleSidebarToggle = () => setSidebarCollapsed(p => !p);

  {/* Запис на име и/или аватар */}
  const handleProfileSave = async () => {
    const trimmed = nameValue.trim();
    if (!trimmed || !authUser?.id) return;
    
    try {
      const formData = new FormData();
      formData.append('name', trimmed);
      if (avatarFile) {
        formData.append('avatar', avatarFile);
      }

      await updateProfileMutation.mutateAsync(formData);
      setNameEdit(false);
      setAvatarFile(null);
      setAvatarPreview(null);
      setNameStatus('success');
      setTimeout(() => setNameStatus(null), 3000);
    } catch (err) {
      alert('Грешка при обновяване на профила.');
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      setNameEdit(true); // Отваряме режима за редакция автоматично, за да може да се запази
    }
  };

  const handleNameCancel = () => {
    setNameValue(authUser?.name || '');
    setNameEdit(false);
  };

  {/* Запис на парола */}
  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwStatus(null);

    if (pwData.new.length < 4) { setPwStatus('short'); return; }
    if (pwData.new !== pwData.confirm) { setPwStatus('mismatch'); return; }

    try {
      await changePasswordMutation.mutateAsync({ 
        oldPassword: pwData.old, 
        newPassword: pwData.new 
      });
      setPwStatus('success');
      setPwData({ old: '', new: '', confirm: '' });
      setTimeout(() => setPwStatus(null), 4000);
    } catch (err: any) {
      if (err.response?.status === 401) {
        setPwStatus('wrong_password');
      } else {
        alert('Грешка при смяна на паролата.');
      }
    }
  };

  const toggleShow = (field: 'old' | 'new' | 'confirm') => setShowPw(p => ({ ...p, [field]: !p[field] }));

  {/* Банери за статус */}
  const pwMessages: Record<string, { color: string; icon: IconName; text: string }> = {
    success: { color: 'bg-success-100 border-success-200 text-success-700', icon: 'CheckCircle', text: 'Паролата беше сменена успешно!' },
    wrong_password: { color: 'bg-error-100 border-error-200 text-error-700', icon: 'XCircle', text: 'Грешна текуща парола.' },
    mismatch: { color: 'bg-warning-100 border-warning-200 text-warning-700', icon: 'AlertTriangle', text: 'Новата парола и потвърждението не съвпадат.' },
    short: { color: 'bg-warning-100 border-warning-200 text-warning-700', icon: 'AlertTriangle', text: 'Паролата трябва да е поне 6 символа.' },
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header onMenuToggle={handleSidebarToggle} sidebarCollapsed={sidebarCollapsed} />
      <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />

      <main className={`flex-1 pt-20 nav-transition ${sidebarCollapsed ? 'lg:ml-sidebar-collapsed' : 'lg:ml-sidebar-width'}`}>
        <div className="p-6 max-w-2xl mx-auto space-y-6">

          {/* Заглавие на страницата */}
          <div className="mb-2">
            <h1 className="text-4xl font-heading font-bold text-text-primary mb-1">Настройки на профила</h1>
            <p className="text-text-secondary text-lg">Управлявайте личната си информация и сигурност.</p>
          </div>

          {/* Карта: Лична информация */}
          <div className="bg-surface rounded-2xl border border-border shadow-card overflow-hidden">
            {/* Банер */}
            <div className="h-28 bg-gradient-to-r from-primary-600 to-secondary-600" />

            <div className="px-8 pb-8">
              {/* Ред за аватар + име */}
              <div className="relative -mt-14 mb-6 flex items-end gap-5">
                <div className="relative group/avatar">
                  <div className="w-28 h-28 rounded-2xl bg-surface border-4 border-surface shadow-floating overflow-hidden flex-shrink-0 flex items-center justify-center">
                    {avatarPreview || authUser?.avatar ? (
                      <img
                        src={avatarPreview || (authUser?.avatar?.startsWith('http') ? authUser.avatar : `${API_BASE_URL.replace('/api', '')}${authUser?.avatar}`)}
                        alt="Avatar"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-primary flex items-center justify-center">
                        <span className="text-white text-3xl font-bold">{authUser?.name?.charAt(0) || 'U'}</span>
                      </div>
                    )}
                  </div>
                  <label className="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-xl shadow-lg border border-border flex items-center justify-center cursor-pointer hover:bg-background transition-colors">
                    <Icon name="Camera" size={18} className="text-primary" />
                    <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} />
                  </label>
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-text-primary leading-tight flex items-center gap-2">
                    {authUser?.name || 'Потребител'}
                    <span className="bg-secondary-100 text-secondary-700 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full">
                      {authUser?.role || 'Служител'}
                    </span>
                  </h2>
                  <p className="text-text-secondary text-sm font-medium mt-0.5">{authUser?.email}</p>
                </div>
              </div>

              {/* Заглавие на секция */}
              <h3 className="text-base font-semibold text-text-primary mb-4 flex items-center gap-2">
                <Icon name="User" size={16} />
                Лична информация
              </h3>

              <div className="space-y-5">

                {/* Поле за име */}
                <InputField label="Пълно име" icon="User">
                  <input
                    type="text"
                    value={nameEdit ? nameValue : (authUser?.name || '')}
                    onChange={e => setNameValue(e.target.value)}
                    disabled={!nameEdit}
                    placeholder="Вашето пълно име"
                    className={nameEdit ? editableClass : readonlyClass}
                  />
                </InputField>

                {/* Бутони за действие за име */}
                <div className="flex items-center gap-3">
                  {!nameEdit ? (
                    <Button
                      variant="outline"
                      onClick={() => { setNameValue(authUser?.name || ''); setNameEdit(true); }}
                      iconName="Edit2"
                    >
                      Редактирай името
                    </Button>
                  ) : (
                    <>
                      <Button variant="primary" onClick={handleProfileSave} iconName="Check" size="lg">
                        Запази промените
                      </Button>
                      <Button variant="ghost" onClick={handleNameCancel} size="lg">
                        Отказ
                      </Button>
                    </>
                  )}
                  {nameStatus === 'success' && (
                    <span className="flex items-center gap-1.5 text-success-700 text-sm">
                      <Icon name="CheckCircle" size={16} /> Запазено!
                    </span>
                  )}
                </div>

                {/* Имейл — само за преглед */}
                <InputField label="Имейл адрес" icon="Mail">
                  <input
                    type="email"
                    value={authUser?.email || ''}
                    disabled
                    readOnly
                    className={readonlyClass}
                  />
                </InputField>
                <p className="text-xs text-text-secondary -mt-3 pl-1 flex items-center gap-1">
                  <Icon name="Info" size={13} />
                  Имейлът не може да се промени от тук. Свържете се с администратор при нужда.
                </p>

              </div>
            </div>
          </div>

          {/* Карта: Парола */}
          <div className="bg-surface rounded-2xl border border-border shadow-card px-8 py-7">
            <h3 className="text-base font-semibold text-text-primary mb-5 flex items-center gap-2">
              <Icon name="Lock" size={16} />
              Смяна на парола
            </h3>

            {/* Банер за статус */}
            {pwStatus && pwMessages[pwStatus] && (
              <div className={`mb-5 p-3.5 border rounded-xl flex items-center gap-3 text-sm ${pwMessages[pwStatus].color}`}>
                <Icon name={pwMessages[pwStatus].icon} size={18} />
                {pwMessages[pwStatus].text}
              </div>
            )}

            <form onSubmit={handlePasswordSave} className="space-y-5">

              {/* Стара парола */}
              <InputField label="Текуща парола" icon="KeyRound">
                <input
                  type={showPw.old ? 'text' : 'password'}
                  value={pwData.old}
                  onChange={e => setPwData(p => ({ ...p, old: e.target.value }))}
                  placeholder="Въведете текущата си парола"
                  className={editableClass + ' pr-12'}
                  required
                />
                <button
                  type="button"
                  onClick={() => toggleShow('old')}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-text-secondary hover:text-secondary-500 transition-colors duration-300"
                  tabIndex={-1}
                >
                  <Icon name={showPw.old ? 'EyeOff' : 'Eye'} size={20} />
                </button>
              </InputField>

              {/* Разделител */}
              <hr className="border-border" />

              {/* Нова парола */}
              <InputField label="Нова парола" icon="Lock">
                <input
                  type={showPw.new ? 'text' : 'password'}
                  value={pwData.new}
                  onChange={e => setPwData(p => ({ ...p, new: e.target.value }))}
                  placeholder="Минимум 6 символа"
                  className={editableClass + ' pr-12'}
                  required
                />
                <button
                  type="button"
                  onClick={() => toggleShow('new')}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-text-secondary hover:text-secondary-500 transition-colors duration-300"
                  tabIndex={-1}
                >
                  <Icon name={showPw.new ? 'EyeOff' : 'Eye'} size={20} />
                </button>
              </InputField>

              {/* Потвърди новата парола */}
              <InputField label="Потвърди нова парола" icon="Lock">
                <input
                  type={showPw.confirm ? 'text' : 'password'}
                  value={pwData.confirm}
                  onChange={e => setPwData(p => ({ ...p, confirm: e.target.value }))}
                  placeholder="Повторете новата парола"
                  className={editableClass + ' pr-12'}
                  required
                />
                <button
                  type="button"
                  onClick={() => toggleShow('confirm')}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-text-secondary hover:text-secondary-500 transition-colors duration-300"
                  tabIndex={-1}
                >
                  <Icon name={showPw.confirm ? 'EyeOff' : 'Eye'} size={20} />
                </button>
              </InputField>

              <div className="pt-1">
                <Button type="submit" variant="primary" iconName="ShieldCheck" size="xl" fullWidth>
                  Обнови паролата за сигурност
                </Button>
              </div>

            </form>
          </div>

        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
