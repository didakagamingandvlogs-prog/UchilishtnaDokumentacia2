import React, { useState } from 'react';
import Header from '../../components/Header';
import Sidebar from '../../components/Sidebar';
import Icon from '../../components/ui/AppIcon';
import { useCategories, useAddCategory, useUpdateCategory, useDeleteCategory, useDocuments, formatFileSize, Document, Category } from '../../lib/api';
import { useNavigate } from 'react-router-dom';

const Categories = () => {
    const { data: catsRes } = useCategories();
    // Използваме any каст, за да поддържаме лесно и стария бекенд (string[]), и новия (Category[] или PaginatedResponse)
    const rawCategories: any[] = (catsRes as any)?.items || (Array.isArray(catsRes) ? catsRes : []);
    // Гарантираме си, че работим с обекти
    const categories: Category[] = rawCategories.map((c, i) => typeof c === 'string' ? { id: i, name: c } : c);

    const { data: docsRes } = useDocuments({});
    const documents: Document[] = (docsRes as any)?.items || (Array.isArray(docsRes) ? docsRes : []);
    
    const addCategoryMutation = useAddCategory();
    const updateCategoryMutation = useUpdateCategory();
    const deleteCategoryMutation = useDeleteCategory();

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const navigate = useNavigate();

    const [showModal, setShowModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDocsModal, setShowDocsModal] = useState(false);
    const [selectedCategoryDocs, setSelectedCategoryDocs] = useState<Document[]>([]);
    const [viewingCategory, setViewingCategory] = useState<Category | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [currentCategory, setCurrentCategory] = useState<Category | null>(null);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);

    const handleSidebarToggle = () => setSidebarCollapsed(!sidebarCollapsed);

    const handleAdd = () => {
        setIsEditing(false);
        setNewCategoryName('');
        setShowModal(true);
    };

    const handleEdit = (cat: Category) => {
        setIsEditing(true);
        setCurrentCategory(cat);
        setNewCategoryName(cat.name);
        setShowModal(true);
    };

    const handleDelete = (cat: Category) => {
        setCategoryToDelete(cat);
        setShowDeleteModal(true);
    };

    const handleViewDocuments = (cat: Category) => {
        const categoryDocs = documents.filter(doc => doc.category === cat.name);
        setSelectedCategoryDocs(categoryDocs);
        setViewingCategory(cat);
        setShowDocsModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newCategoryName.trim()) {
            try {
                if (isEditing && currentCategory) {
                    await updateCategoryMutation.mutateAsync({ id: currentCategory.id, name: newCategoryName.trim() });
                } else {
                    await addCategoryMutation.mutateAsync(newCategoryName.trim());
                }
                setShowModal(false);
            } catch (err) {
                alert('Грешка при обработка на категорията.');
            }
        }
    };

    const confirmDelete = async () => {
        if (!categoryToDelete) return;
        try {
            await deleteCategoryMutation.mutateAsync(categoryToDelete.id);
            setShowDeleteModal(false);
        } catch (err) {
            alert('Грешка при изтриване на категорията.');
        }
    };

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header onMenuToggle={handleSidebarToggle} sidebarCollapsed={sidebarCollapsed} />
            <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />

            {showModal && (
                <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                    <div className="bg-surface rounded-xl shadow-floating max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
                        <h3 className="text-xl font-heading font-semibold text-text-primary mb-4">
                            {isEditing ? 'Редактиране на категория' : 'Добавяне на категория'}
                        </h3>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-1">Име на категорията</label>
                                <input
                                    type="text" required autoFocus
                                    value={newCategoryName}
                                    onChange={(e) => setNewCategoryName(e.target.value)}
                                    className="w-full px-4 py-2 border border-border rounded-lg focus:border-primary outline-none"
                                    placeholder="напр. Административни"
                                />
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-text-secondary hover:text-text-primary nav-transition font-medium">
                                    Отказ
                                </button>
                                <button type="submit" className="px-5 py-2 gradient-primary text-white rounded-lg font-medium hover:shadow-card-hover nav-transition">
                                    {isEditing ? 'Обнови' : 'Запази'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showDeleteModal && categoryToDelete && (
                <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                    <div className="bg-surface rounded-xl shadow-floating max-w-sm w-full p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-error-50 text-error">
                            <Icon name="AlertTriangle" size={24} />
                        </div>
                        <h3 className="text-xl font-heading font-semibold text-text-primary text-center mb-2">Изтриване на категория</h3>
                        <p className="text-text-secondary text-center mb-6">
                            Сигурни ли сте, че искате да изтриете категория <strong>{categoryToDelete.name}</strong>? Всички документи в тази категория ще станат некласифицирани.
                        </p>
                        <div className="flex justify-center gap-3 mt-6">
                            <button onClick={() => setShowDeleteModal(false)} className="px-4 py-2 text-text-secondary hover:text-text-primary nav-transition font-medium flex-1 bg-background hover:bg-border rounded-lg border border-border text-center">
                                Отказ
                            </button>
                            <button onClick={confirmDelete} className="px-4 py-2 bg-error hover:bg-error-600 text-white rounded-lg font-medium hover:shadow-card-hover nav-transition flex-1 text-center">
                                Изтриване
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showDocsModal && viewingCategory && (
                <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                    <div className="bg-surface rounded-xl shadow-floating max-w-2xl w-full p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h3 className="text-xl font-heading font-semibold text-text-primary">Документи в категория "{viewingCategory.name}"</h3>
                                <p className="text-text-secondary text-sm">Общо {selectedCategoryDocs.length} записи</p>
                            </div>
                            <button onClick={() => setShowDocsModal(false)} className="text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-background nav-transition">
                                <Icon name="X" size={20} />
                            </button>
                        </div>

                        <div className="max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                            {selectedCategoryDocs.length > 0 ? (
                                <div className="grid gap-3">
                                    {selectedCategoryDocs.map(doc => (
                                        <div key={doc.id} className="flex items-center justify-between p-4 rounded-xl border border-border hover:border-primary-200 hover:bg-primary-50 transition-all group">
                                            <div className="flex items-center gap-4">
                                                <div className="p-3 bg-surface rounded-xl border border-border text-primary group-hover:bg-primary-100 group-hover:border-primary-200 transition-colors shadow-sm text-center min-w-[50px]">
                                                    <Icon name="FileText" size={20} className="mx-auto" />
                                                </div>
                                                <div>
                                                    <p className="font-heading font-bold text-text-primary text-base line-clamp-1">{doc.title}</p>
                                                    <div className="flex items-center gap-3 mt-1">
                                                        <span className="flex items-center gap-1 text-xs text-text-secondary">
                                                            <Icon name="User" size={12} />
                                                            {doc.author}
                                                        </span>
                                                        <span className="text-xs text-border">•</span>
                                                        <span className="flex items-center gap-1 text-xs text-text-secondary">
                                                            <Icon name="Calendar" size={12} />
                                                            {doc.date}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-end gap-1">
                                                <span className="text-xs text-text-muted font-semibold px-2 py-1 bg-surface rounded-md border border-border">{formatFileSize(doc.fileSize)}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 bg-background rounded-2xl border border-dashed border-border">
                                    <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mx-auto mb-4 border border-border">
                                        <Icon name="FileQuestion" size={32} className="text-text-muted opacity-50" />
                                    </div>
                                    <p className="text-text-primary font-bold">Няма открити документи</p>
                                    <p className="text-text-secondary text-sm">Тази категория в момента е празна.</p>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end mt-8">
                            <button onClick={() => setShowDocsModal(false)} className="px-6 py-2.5 gradient-primary text-white rounded-xl font-medium hover:shadow-card-hover nav-transition">
                                Затвори
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <main className={`flex-1 pt-20 nav-transition ${sidebarCollapsed ? 'lg:ml-sidebar-collapsed' : 'lg:ml-sidebar-width'}`}>
                <div className="p-6 max-w-7xl mx-auto h-full">
                    <div className="mb-8 flex items-center gap-4">
                        <button
                            onClick={() => navigate('/admin')}
                            className="p-2 rounded-xl bg-surface border border-border hover:bg-background transition-colors text-text-secondary"
                        >
                            <Icon name="ArrowLeft" size={20} />
                        </button>
                        <div>
                            <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Управление на категории</h1>
                            <p className="text-text-secondary text-lg">Добавяне, редакция и изтриване на категории за документи.</p>
                        </div>
                        <button onClick={handleAdd} className="ml-auto gradient-primary text-white px-6 py-2.5 rounded-xl hover:shadow-card-hover nav-transition flex items-center space-x-2 font-medium focus:outline-none">
                            <Icon name="Plus" size={16} color="white" />
                            <span>Нова категория</span>
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {categories.map((cat) => (
                            <div key={cat.id} className="bg-surface border border-border rounded-xl p-6 shadow-card hover:shadow-card-hover transition-all flex flex-col">
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center text-primary">
                                            <Icon name="Hash" size={20} />
                                        </div>
                                        <div>
                                            <h3 className="font-heading font-bold text-text-primary">{cat.name}</h3>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button onClick={() => handleEdit(cat)} className="p-2 rounded-lg hover:bg-primary-50 text-secondary transition-colors" title="Редактирай">
                                            <Icon name="Edit" size={16} />
                                        </button>
                                        <button onClick={() => handleDelete(cat)} className="p-2 rounded-lg hover:bg-error-50 text-error transition-colors" title="Изтрий">
                                            <Icon name="Trash2" size={16} />
                                        </button>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleViewDocuments(cat)}
                                    className="flex items-center justify-between w-full p-3 bg-background rounded-lg border border-border hover:border-primary-200 hover:bg-primary-50 nav-transition group"
                                >
                                    <span className="text-sm font-medium text-text-secondary group-hover:text-primary">
                                        {documents.filter(d => d.category === cat.name).length} документа
                                    </span>
                                    <Icon name="ChevronRight" size={16} className="text-text-muted group-hover:text-primary nav-transition" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Categories;

