import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Icon from '../components/ui/AppIcon';
import Card from '../components/ui/Card';
import { useDocuments, useVerifySession, formatFileSize, Document as AppDocument } from '../lib/api';

const Dashboard = () => {
  const navigate = useNavigate();
  const { data: docsRes } = useDocuments(); // Вземаме всички и после режем за таблото
  const documents: AppDocument[] = (docsRes as any)?.items || (Array.isArray(docsRes) ? docsRes : []);
  const { data: authUser } = useVerifySession();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const handleSidebarToggle = () => setSidebarCollapsed(!sidebarCollapsed);

  const recentDocs = documents.slice(0, 5);
  const totalCount = documents.length;

  // Изчисляване на статистики по категории
  const statsByCategory = documents.reduce((acc: Record<string, number>, doc) => {
    acc[doc.category] = (acc[doc.category] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header onMenuToggle={handleSidebarToggle} sidebarCollapsed={sidebarCollapsed} />
      <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />

      <main className={`flex-1 pt-20 nav-transition ${sidebarCollapsed ? 'lg:ml-sidebar-collapsed' : 'lg:ml-sidebar-width'}`}>
        <div className="p-6 max-w-7xl mx-auto h-full">
          <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Табло</h1>
              <p className="text-text-secondary text-lg">Добре дошли, {authUser?.name || 'Потребител'}. Ето обобщение на училищната документация.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
            <Card data={{
              title: "Общо документи",
              value: totalCount,
              icon: "FileText",
              color: "primary",
              trend: "neutral",
              description: "Всички качени документи"
            }} />
            <Card data={{
              title: "Заповеди",
              value: statsByCategory['Заповеди'] || 0,
              icon: "AlertCircle",
              color: "warning",
              trend: "neutral",
              description: "Активни заповеди"
            }} />
            <Card data={{
              title: "Протоколи",
              value: statsByCategory['Протоколи'] || 0,
              icon: "Users",
              color: "success",
              trend: "neutral",
              description: "Протоколи от събрания"
            }} />
            <Card data={{
              title: "Планове и отчети",
              value: (statsByCategory['Планове'] || 0) + (statsByCategory['Отчети'] || 0),
              icon: "BarChart2",
              color: "secondary",
              trend: "neutral",
              description: "Планове за развитие"
            }} />
          </div>

          <div className="bg-surface rounded-xl border border-border p-6 shadow-card mb-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-heading font-semibold text-text-primary">Последно добавени документи</h3>
              <button onClick={() => navigate('/documents')} className="text-primary hover:text-primary-700 text-sm font-medium">Виж всички</button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-background">
                    <th className="px-4 py-3 text-sm font-medium text-text-secondary rounded-tl-xl">Име на документ</th>
                    <th className="px-4 py-3 text-sm font-medium text-text-secondary">Категория</th>
                    <th className="px-4 py-3 text-sm font-medium text-text-secondary">Дата</th>
                    <th className="px-4 py-3 text-sm font-medium text-text-secondary rounded-tr-xl">Автор</th>
                  </tr>
                </thead>
                <tbody>
                  {recentDocs.length > 0 ? recentDocs.map((doc: AppDocument) => (
                    <tr key={doc.id} className="border-b border-border last:border-b-0 hover:bg-background nav-transition">
                      <td className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <Icon name="FileText" size={18} color="#283593" className="flex-shrink-0" />
                          <div className="flex flex-col">
                            <span className="font-medium text-text-primary leading-tight">{doc.title}</span>
                            <span className="text-[10px] text-text-secondary leading-tight mt-0.5">{doc.fileName} • {formatFileSize(doc.fileSize)}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-text-secondary">{doc.category}</td>
                      <td className="px-4 py-4 text-sm text-text-secondary">{doc.date}</td>
                      <td className="px-4 py-4 text-sm text-text-secondary">{doc.author}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-8 text-center text-text-secondary">
                        Няма добавени документи все още.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
