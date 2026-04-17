import { useState } from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Icon from '../components/ui/AppIcon';

const HelpPanel = () => {
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const handleSidebarToggle = () => setSidebarCollapsed(!sidebarCollapsed);

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header onMenuToggle={handleSidebarToggle} sidebarCollapsed={sidebarCollapsed} />
            <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />

            <main className={`flex-1 pt-20 pb-12 nav-transition ${sidebarCollapsed ? 'lg:ml-sidebar-collapsed' : 'lg:ml-sidebar-width'}`}>
                <div className="p-6 max-w-5xl mx-auto">
                    <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between">
                        <div>
                            <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Помощен панел</h1>
                            <p className="text-text-secondary text-lg">Ясни инструкции за работа с платформата. Специално изготвени за всички учители.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                    {/* Навигационни карти за бързи действия */}
                        <a href="#finding-documents" className="bg-white p-6 rounded-2xl border border-primary-100 shadow-sm hover:shadow-card hover:border-primary-300 transition-all flex flex-col items-center text-center gap-3">
                            <div className="w-12 h-12 bg-primary-50 rounded-full flex items-center justify-center text-primary mb-2">
                                <Icon name="Search" size={24} />
                            </div>
                            <h3 className="font-heading font-semibold text-text-primary text-lg">Търсене на документи</h3>
                            <p className="text-text-secondary text-sm">Как бързо да намеря това, което ми трябва</p>
                        </a>

                        <a href="#adding-documents" className="bg-white p-6 rounded-2xl border border-primary-100 shadow-sm hover:shadow-card hover:border-primary-300 transition-all flex flex-col items-center text-center gap-3">
                            <div className="w-12 h-12 bg-success-50 rounded-full flex items-center justify-center text-success mb-2">
                                <Icon name="PlusCircle" size={24} />
                            </div>
                            <h3 className="font-heading font-semibold text-text-primary text-lg">Качване на файлове</h3>
                            <p className="text-text-secondary text-sm">Стъпки за добавяне на заповеди, отчети и др.</p>
                        </a>

                        <a href="#understanding-system" className="bg-white p-6 rounded-2xl border border-primary-100 shadow-sm hover:shadow-card hover:border-primary-300 transition-all flex flex-col items-center text-center gap-3">
                            <div className="w-12 h-12 bg-secondary-50 rounded-full flex items-center justify-center text-secondary mb-2">
                                <Icon name="Compass" size={24} />
                            </div>
                            <h3 className="font-heading font-semibold text-text-primary text-lg">Ориентация в системата</h3>
                            <p className="text-text-secondary text-sm">Кое къде се намира и какво означава</p>
                        </a>
                    </div>

                    <div className="space-y-8">
                        {/* 1. Ориентация в системата */}
                        <div id="understanding-system" className="bg-surface rounded-2xl border border-border p-8 shadow-sm hover:shadow-card-hover nav-transition scroll-mt-24">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="bg-secondary-50 text-secondary w-12 h-12 rounded-2xl flex items-center justify-center">
                                    <Icon name="Compass" size={26} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-heading font-bold text-text-primary">1. Ориентация в системата</h2>
                                    <p className="text-text-secondary">Кое къде се намира?</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                                <div className="p-5 border border-border rounded-xl bg-background hover:bg-white transition-colors">
                                    <div className="flex items-center gap-3 mb-2">
                                        <Icon name="LayoutDashboard" className="text-primary" size={20} />
                                        <h3 className="font-semibold text-text-primary font-heading line-clamp-1">Табло (Начало)</h3>
                                    </div>
                                    <p className="text-sm text-text-secondary">Това е първият екран, който виждате след вход. Тук има кратко обобщение на най-новите документи и статистика за вашата активност.</p>
                                </div>

                                <div className="p-5 border border-border rounded-xl bg-background hover:bg-white transition-colors">
                                    <div className="flex items-center gap-3 mb-2">
                                        <Icon name="FileText" className="text-primary" size={20} />
                                        <h3 className="font-semibold text-text-primary font-heading">Документация</h3>
                                    </div>
                                    <p className="text-sm text-text-secondary">Основното работно място. Тук се намира пълният списък с всички качени документи, които можете да четете, изтегляте и търсите.</p>
                                </div>

                                <div className="p-5 border border-border rounded-xl bg-background hover:bg-white transition-colors">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold">U</div>
                                        <h3 className="font-semibold text-text-primary font-heading">Моят Профил</h3>
                                    </div>
                                    <p className="text-sm text-text-secondary">В долния ляв ъгъл. Можете да отворите настройките на профила си или да излезете от платформата безопасно.</p>
                                </div>

                                <div className="p-5 border border-border rounded-xl bg-background hover:bg-white transition-colors">
                                    <div className="flex items-center gap-3 mb-2">
                                        <Icon name="HelpCircle" className="text-primary" size={20} />
                                        <h3 className="font-semibold text-text-primary font-heading">Помощна информация</h3>
                                    </div>
                                    <p className="text-sm text-text-secondary">В секция "Помощ" от лявото меню. Тук ще намерите ръководство за работа с платформата, обяснения за функциите и полезни съвети.</p>
                                </div>
                            </div>
                        </div>

                        {/* 2. Как да намерим документ */}
                        <div id="finding-documents" className="bg-surface rounded-2xl border border-border p-8 shadow-sm hover:shadow-card-hover nav-transition scroll-mt-24">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="bg-primary-50 text-primary w-12 h-12 rounded-2xl flex items-center justify-center">
                                    <Icon name="Search" size={26} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-heading font-bold text-text-primary">2. Как да намеря документ?</h2>
                                    <p className="text-text-secondary">Търсене и филтриране в платформата</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <p className="text-text-secondary leading-relaxed mb-4">
                                    Отидете в меню <strong className="text-text-primary">Документация</strong> (иконата с лист хартия) от лявото меню. Там ще видите таблица с всички налични документи.
                                </p>

                                <div className="flex flex-col sm:flex-row gap-4">
                                    <div className="flex-1 bg-white border border-primary-100 rounded-xl p-5 border-l-4 border-l-primary">
                                        <h4 className="font-semibold text-text-primary flex items-center gap-2 mb-2">
                                            <Icon name="Search" size={16} className="text-primary" />
                                            Лента за търсене
                                        </h4>
                                        <p className="text-sm text-text-secondary">В горната част на таблицата има поле "Търсене по заглавие или автор...". Въведете част от заглавието на документа или името на автора и резултатите ще се филтрират автоматично в реално време.</p>
                                    </div>

                                    <div className="flex-1 bg-white border border-primary-100 rounded-xl p-5 border-l-4 border-l-secondary">
                                        <h4 className="font-semibold text-text-primary flex items-center gap-2 mb-2">
                                            <Icon name="Filter" size={16} className="text-secondary" />
                                            Филтриране по категория
                                        </h4>
                                        <p className="text-sm text-text-secondary">До лентата за търсене има падащо меню "Всички категории". Изберете конкретна категория, за да видите само документи от даден тип (напр. Заповеди, Отчети, Протоколи и др.).</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 3. Качване на документи */}
                        <div id="adding-documents" className="bg-surface rounded-2xl border border-border p-8 shadow-sm hover:shadow-card-hover nav-transition scroll-mt-24">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="bg-success-50 text-success w-12 h-12 rounded-2xl flex items-center justify-center">
                                    <Icon name="PlusCircle" size={26} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-heading font-bold text-text-primary">3. Как да кача нов документ?</h2>
                                    <p className="text-text-secondary">Стъпка по стъпка процес за добавяне на файлове</p>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <p className="text-text-secondary leading-relaxed">
                                    Системата позволява лесно качване на файлове (PDF, DOCX, XLSX) с максимален размер до 500 МБ.
                                </p>

                                <div className="space-y-4">
                                    <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-background transition-colors">
                                        <div className="w-8 h-8 rounded-full bg-success text-white flex items-center justify-center font-bold flex-shrink-0 mt-0.5">1</div>
                                        <div>
                                            <h4 className="font-semibold text-text-primary text-base">Кликнете на бутона "Нов документ"</h4>
                                            <p className="text-text-secondary text-sm mt-1">Отидете в секция "Документация" от лявото меню и натиснете синия бутон <strong>"Нов документ"</strong> в горния десен ъгъл на страницата.</p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-background transition-colors">
                                        <div className="w-8 h-8 rounded-full bg-success text-white flex items-center justify-center font-bold flex-shrink-0 mt-0.5">2</div>
                                        <div>
                                            <h4 className="font-semibold text-text-primary text-base">Попълнете заглавие и категория</h4>
                                            <p className="text-text-secondary text-sm mt-1">Въведете ясно заглавие (напр. "Протокол от педагогически съвет - Март") и изберете подходяща категория от падащото меню.</p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-background transition-colors">
                                        <div className="w-8 h-8 rounded-full bg-success text-white flex items-center justify-center font-bold flex-shrink-0 mt-0.5">3</div>
                                        <div>
                                            <h4 className="font-semibold text-text-primary text-base">Прикачете файла</h4>
                                            <p className="text-text-secondary text-sm mt-1">Кликнете върху зоната за прикачване или плъзнете файла директно в нея. Поддържани формати: PDF, DOCX, XLSX. Максималният размер на файла е 500 МБ.</p>
                                        </div>
                                    </div>

                                    <div className="flex items-start gap-4 p-4 rounded-xl hover:bg-background transition-colors">
                                        <div className="w-8 h-8 rounded-full bg-success text-white flex items-center justify-center font-bold flex-shrink-0 mt-0.5">4</div>
                                        <div>
                                            <h4 className="font-semibold text-text-primary text-base">Запазете документа</h4>
                                            <p className="text-text-secondary text-sm mt-1">Натиснете бутона <strong>"Запазване на документа"</strong> най-долу. Ще видите индикатор за напредък на качването. След успешно запазване, ще бъдете пренасочени към списъка с документи.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* 4. Информация за иконите */}
                        <div className="bg-surface rounded-2xl border border-border p-8 shadow-sm hover:shadow-card-hover nav-transition">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="bg-primary-50 text-primary w-12 h-12 rounded-2xl flex items-center justify-center">
                                    <Icon name="HelpCircle" size={26} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-heading font-bold text-text-primary">4. Какво означават иконите при документите?</h2>
                                </div>
                            </div>

                            <div className="flex flex-col md:flex-row gap-6">
                                <div className="flex-1 bg-white p-6 rounded-2xl border border-border shadow-sm hover:shadow-md hover:border-secondary-200 transition-all flex flex-col items-center text-center group">
                                    <div className="w-14 h-14 bg-secondary-50 text-secondary rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                        <Icon name="Download" size={28} />
                                    </div>
                                    <h3 className="text-lg font-bold text-text-primary mb-2">Изтегляне</h3>
                                    <p className="text-sm text-text-secondary leading-relaxed">Копие на файла се запазва на вашето устройство.</p>
                                </div>

                                <div className="flex-1 bg-white p-6 rounded-2xl border border-border shadow-sm hover:shadow-md hover:border-primary-200 transition-all flex flex-col items-center text-center group">
                                    <div className="w-14 h-14 bg-primary-50 text-primary rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                        <Icon name="Edit2" size={28} />
                                    </div>
                                    <h3 className="text-lg font-bold text-text-primary mb-2">Редактиране</h3>
                                    <p className="text-sm text-text-secondary leading-relaxed">Промяна на заглавието, категорията или файла.</p>
                                </div>

                                <div className="flex-1 bg-white p-6 rounded-2xl border border-border shadow-sm hover:shadow-md hover:border-error-200 transition-all flex flex-col items-center text-center group">
                                    <div className="w-14 h-14 bg-error-50 text-error rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                        <Icon name="Trash2" size={28} />
                                    </div>
                                    <h3 className="text-lg font-bold text-text-primary mb-2">Изтриване</h3>
                                    <p className="text-sm text-text-secondary leading-relaxed">Премахване на документа окончателно.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default HelpPanel;
