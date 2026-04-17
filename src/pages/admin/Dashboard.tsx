import { useState } from 'react';
import Header from '../../components/Header';
import Sidebar from '../../components/Sidebar';
import Icon from '../../components/ui/AppIcon';
import { useNavigate } from 'react-router-dom';
import { useUsers, useCategories, useDocuments } from '../../lib/api';

const Dashboard = () => {
    const { data: usersRes } = useUsers();
    const users: any[] = (usersRes as any)?.items || (Array.isArray(usersRes) ? usersRes : []);
    const { data: catsRes } = useCategories();
    const categories: any[] = (catsRes as any)?.items || (Array.isArray(catsRes) ? catsRes : []);
    const { data: docsRes } = useDocuments();
    const documents: any[] = (docsRes as any)?.items || (Array.isArray(docsRes) ? docsRes : []);

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const navigate = useNavigate();

    const handleSidebarToggle = () => setSidebarCollapsed(!sidebarCollapsed);

    const adminSections = [
        {
            title: 'Потребители',
            description: 'Управление на потребителските профили, роли и достъп.',
            icon: 'Users',
            count: users.length,
            path: '/admin/users',
            color: 'bg-primary-50 text-primary-700',
            iconBg: 'bg-primary-100'
        },
        {
            title: 'Категории',
            description: 'Управление на категориите за документи и техните имена.',
            icon: 'Grid',
            count: categories.length,
            path: '/admin/categories',
            color: 'bg-success-50 text-success-700',
            iconBg: 'bg-success-100'
        },
        {
            title: 'Документи',
            description: 'Администриране на всички документи в системата.',
            icon: 'FileText',
            count: documents.length,
            path: '/admin/documents',
            color: 'bg-secondary-50 text-secondary-700',
            iconBg: 'bg-secondary-100'
        }
    ];

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header onMenuToggle={handleSidebarToggle} sidebarCollapsed={sidebarCollapsed} />
            <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />

            <main className={`flex-1 pt-20 nav-transition ${sidebarCollapsed ? 'lg:ml-sidebar-collapsed' : 'lg:ml-sidebar-width'}`}>
                <div className="p-6 max-w-7xl mx-auto h-full">
                    <div className="mb-8">
                        <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Администраторски панел</h1>
                        <p className="text-text-secondary text-lg">Централизирано управление на системните ресурси и настройки.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {adminSections.map((section) => (
                            <div
                                key={section.path}
                                onClick={() => navigate(section.path)}
                                className="group bg-surface border border-border rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-all cursor-pointer relative overflow-hidden"
                            >
                                <div className={`w-12 h-12 ${section.iconBg} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                                    <Icon name={section.icon as any} size={24} className={section.color.split(' ')[1]} />
                                </div>
                                <h3 className="text-xl font-heading font-bold text-text-primary mb-2">{section.title}</h3>
                                <p className="text-text-secondary text-sm mb-6 leading-relaxed">
                                    {section.description}
                                </p>
                                <div className="flex items-center justify-between mt-auto">
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${section.color}`}>
                                        {section.count} записа
                                    </span>
                                    <div className="p-2 rounded-lg bg-background group-hover:bg-primary group-hover:text-white transition-colors">
                                        <Icon name="ArrowRight" size={16} />
                                    </div>
                                </div>
                                {/* Декоративен градиент */}
                                <div className="absolute -right-8 -top-8 w-24 h-24 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors"></div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Dashboard;
