import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import JSZip from 'jszip';
import axios from 'axios';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Icon from '../components/ui/AppIcon';
import { 
    useDocuments, 
    useCategories, 
    useDeleteDocument, 
    useDeleteMultipleDocuments, 
    useUpdateDocument, 
    formatFileSize, 
    Document, 
    useVerifySession, 
    getDocumentDownloadUrl,
    API_BASE_URL
} from '../lib/api';

const Documents = () => {
    const { data: docsRes, isLoading } = useDocuments();
    const documents: Document[] = (docsRes as any)?.items || (Array.isArray(docsRes) ? docsRes : []);
    const { data: catsRes } = useCategories();
    const categories: any[] = (catsRes as any)?.items || (Array.isArray(catsRes) ? catsRes : []);

    const deleteDocMutation = useDeleteDocument();
    const deleteMultipleDocsMutation = useDeleteMultipleDocuments();
    const updateDocMutation = useUpdateDocument();
    const { data: authUser } = useVerifySession();

    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

    const [searchTerm, setSearchTerm] = useState((location.state as any)?.searchQuery || '');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [isDownloadingZip, setIsDownloadingZip] = useState(false);

    useEffect(() => {
        if ((location.state as any)?.searchQuery !== undefined) {
            setSearchTerm((location.state as any).searchQuery);
        }
    }, [location.state]);

    const handleSidebarToggle = () => setSidebarCollapsed(!sidebarCollapsed);

    const filteredDocs = documents.filter((doc: Document) => {
        const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            doc.author.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory ? doc.category === selectedCategory : true;
        return matchesSearch && matchesCategory;
    });

    {/* Състояния за модални прозорци */}
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [docToDelete, setDocToDelete] = useState<Document | 'multiple' | null>(null);
    const [selectedDocs, setSelectedDocs] = useState<number[]>([]);
    const [sortConfig, setSortConfig] = useState<{ key: keyof Document; direction: 'asc' | 'desc' }>({ key: 'date', direction: 'desc' });

    {/* Състояние за редактиране */}
    const [showEditModal, setShowEditModal] = useState(false);
    const [editDocData, setEditDocData] = useState<{ id: number | null; title: string; category: string; fileName: string; fileSize: number }>({
        id: null, title: '', category: '', fileName: '', fileSize: 0
    });
    const [editFile, setEditFile] = useState<File | null>(null);
    const [editFileError, setEditFileError] = useState('');
    const MAX_FILE_SIZE = 50 * 1024 * 1024;

    const handleSort = (key: keyof Document) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const sortedDocs = [...filteredDocs].sort((a, b) => {
        const aVal = a[sortConfig.key] ?? '';
        const bVal = b[sortConfig.key] ?? '';
        if (sortConfig.direction === 'asc') {
            return aVal > bVal ? 1 : -1;
        }
        return aVal < bVal ? 1 : -1;
    });

    const getSortIcon = (key: keyof Document) => {
        if (sortConfig.key !== key) {
            return <Icon name="ArrowUpDown" size={14} className="text-text-muted opacity-50 group-hover:opacity-100 nav-transition" />;
        }
        return sortConfig.direction === 'asc'
            ? <Icon name="ArrowUp" size={14} className="text-primary" />
            : <Icon name="ArrowDown" size={14} className="text-primary" />;
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedDocs(filteredDocs.map(doc => doc.id));
        } else {
            setSelectedDocs([]);
        }
    };

    const handleSelectDoc = (id: number) => {
        if (selectedDocs.includes(id)) {
            setSelectedDocs(prev => prev.filter(docId => docId !== id));
        } else {
            setSelectedDocs(prev => [...prev, id]);
        }
    };

    const handleDeleteClick = (doc: Document) => {
        setDocToDelete(doc);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        try {
            if (docToDelete === 'multiple') {
                await deleteMultipleDocsMutation.mutateAsync(selectedDocs);
                setSelectedDocs([]);
                setShowDeleteModal(false);
                setDocToDelete(null);
            } else if (docToDelete && typeof docToDelete !== 'string') {
                await deleteDocMutation.mutateAsync(docToDelete.id);
                setShowDeleteModal(false);
                setDocToDelete(null);
            }
        } catch (err: any) {
            const errorMsg = err.response?.data?.error || 'Грешка при изтриване.';
            alert(errorMsg);
        }
    };

    const handleDownload = (doc: Document) => {
        window.open(getDocumentDownloadUrl(doc.id), '_blank');
    };

    const handleBulkDownloadZip = async () => {
        setIsDownloadingZip(true);
        const zip = new JSZip();

        {/* Извличане на токен за автентикация */}
        const token = localStorage.getItem('auth_token');

        try {
            const downloadPromises = selectedDocs.map(async (id) => {
                const doc = documents.find(d => d.id === id);
                if (!doc) return;

                const response = await axios.get(`${API_BASE_URL}/documents/${id}/download`, {
                    headers: { 'Authorization': `Bearer ${token}` },
                    responseType: 'blob'
                });

                {/* Използваме fileName от базата или генерираме име */}
                const fileName = doc.fileName || `document_${id}`;
                zip.file(fileName, response.data);
            });

            await Promise.all(downloadPromises);

            const content = await zip.generateAsync({ type: 'blob' });
            const url = window.URL.createObjectURL(content);
            const link = document.createElement('a');
            link.href = url;
            link.download = `archive_${new Date().getTime()}.zip`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            
            setSelectedDocs([]);
        } catch (err) {
            console.error(err);
            alert('Грешка при подготовка на архива.');
        } finally {
            setIsDownloadingZip(false);
        }
    };

    const handleEditClick = (doc: Document) => {
        setEditDocData({
            id: doc.id,
            title: doc.title,
            category: doc.category,
            fileName: doc.fileName || '',
            fileSize: doc.fileSize as number || 0
        });
        setEditFile(null);
        setEditFileError('');
        setShowEditModal(true);
    };

    const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            if (selectedFile.size > MAX_FILE_SIZE) {
                setEditFileError('Файлът е твърде голям. Макс: 50MB.');
                setEditFile(null);
                e.target.value = '';
                return;
            }
            setEditFile(selectedFile);
            setEditFileError('');
        }
    };

    const handleUpdateDoc = async (e: React.FormEvent) => {
        e.preventDefault();
        if (editDocData.id === null) return;

        try {
            const updatePayload: any = {
                title: editDocData.title,
                category: editDocData.category
            };

            if (editFile) {
                const reader = new FileReader();
                reader.onload = async () => {
                    updatePayload.fileData = (reader.result as string).split(',')[1];
                    updatePayload.fileName = editFile.name;
                    updatePayload.fileSize = editFile.size;
                    await updateDocMutation.mutateAsync({ id: editDocData.id as number, ...updatePayload });
                    setShowEditModal(false);
                };
                reader.readAsDataURL(editFile);
            } else {
                await updateDocMutation.mutateAsync({ id: editDocData.id as number, ...updatePayload });
                setShowEditModal(false);
            }
        } catch (err) {
            alert('Грешка при запазване на документа.');
        }
    };

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header onMenuToggle={handleSidebarToggle} sidebarCollapsed={sidebarCollapsed} />
            <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />

            <main className={`flex-1 pt-20 nav-transition ${sidebarCollapsed ? 'lg:ml-sidebar-collapsed' : 'lg:ml-sidebar-width'}`}>
                <div className="p-6 max-w-7xl mx-auto h-full">
                    <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Документи</h1>
                            <p className="text-text-secondary text-lg">Управлявайте и търсете във вашата училищна документация.</p>
                        </div>
                        <button
                            onClick={() => navigate('/documents/new')}
                            className="flex items-center px-5 py-2.5 gradient-primary text-white rounded-xl shadow-card hover:shadow-card-hover nav-transition space-x-2 w-full md:w-auto justify-center"
                        >
                            <Icon name="Plus" size={20} color="white" />
                            <span className="font-medium tracking-wide">Нов документ</span>
                        </button>
                    </div>

                    {/* Модален прозорец за потвърждение на изтриване */}
                    {showDeleteModal && (
                        <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                            <div className="bg-surface rounded-xl shadow-floating max-w-sm w-full p-6 animate-in fade-in zoom-in duration-200">
                                <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-error-50 text-error">
                                    <Icon name="AlertTriangle" size={24} />
                                </div>
                                <h3 className="text-xl font-heading font-semibold text-text-primary text-center mb-2">
                                    {docToDelete === 'multiple' ? 'Изтриване на документи' : 'Изтриване на документ'}
                                </h3>
                                <p className="text-text-secondary text-center mb-6">
                                    {docToDelete === 'multiple'
                                        ? `Сигурни ли сте, че искате да изтриете ${selectedDocs.length} избрани документи? Това действие е необратимо.`
                                        : <>Сигурни ли сте, че искате да изтриете документ <strong>{typeof docToDelete !== 'string' && docToDelete?.title}</strong>? Това действие е необратимо.</>}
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

                    {/* Модален прозорец за редактиране */}
                    {showEditModal && (
                        <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                            <div className="bg-surface rounded-xl shadow-floating max-w-lg w-full p-6 animate-in fade-in zoom-in duration-200">
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="text-xl font-heading font-semibold text-text-primary">Редактиране на документ</h3>
                                    <button onClick={() => setShowEditModal(false)} className="text-text-secondary hover:text-text-primary p-1 rounded-full hover:bg-background nav-transition">
                                        <Icon name="X" size={20} />
                                    </button>
                                </div>

                                <form onSubmit={handleUpdateDoc} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-text-secondary mb-1">Заглавие</label>
                                        <input
                                            type="text" required
                                            className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:border-primary"
                                            value={editDocData.title}
                                            onChange={(e) => setEditDocData({ ...editDocData, title: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-text-secondary mb-1">Категория</label>
                                        <select
                                            className="w-full px-4 py-2 border border-border rounded-lg focus:outline-none focus:border-primary bg-surface"
                                            value={editDocData.category}
                                            onChange={(e) => setEditDocData({ ...editDocData, category: e.target.value })}
                                        >
                                            {categories.map((c: any) => <option key={c.id || c.name || c} value={c.name || c}>{c.name || c}</option>)}
                                        </select>
                                    </div>

                                    <div className="p-4 bg-background rounded-lg border border-border">
                                        <p className="text-sm font-medium text-text-primary mb-2">Качване на нов файл (незадължително)</p>
                                        <input type="file" onChange={handleEditFileChange} className="text-sm text-text-secondary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary hover:file:bg-primary-100 cursor-pointer w-full" />
                                        <div className="mt-2 text-xs text-text-secondary">
                                            {editFile ? `Избран: ${editFile.name}` : `Текущ файл: ${editDocData.fileName} (${formatFileSize(editDocData.fileSize)})`}
                                        </div>
                                        {editFileError && <p className="text-xs text-error mt-2">{editFileError}</p>}
                                    </div>

                                    <div className="flex gap-3 pt-4 border-t border-border mt-6">
                                        <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 text-text-secondary hover:text-text-primary nav-transition font-medium flex-1 bg-background hover:bg-border rounded-lg border border-border text-center">
                                            Отказ
                                        </button>
                                        <button type="submit" className="px-4 py-2 gradient-primary text-white rounded-lg font-medium hover:shadow-card-hover nav-transition flex-1 flex items-center justify-center gap-2">
                                            <Icon name="Save" size={18} color="white" />
                                            <span>Запазване</span>
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* Масови действия */}
                    {selectedDocs.length > 0 && (
                        <div className="bg-accent-100 border border-accent-200 rounded-lg p-4 mb-6">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center space-x-3 mb-3 sm:mb-0">
                                    <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                                        <Icon name="CheckSquare" size={16} color="white" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-accent-700">
                                            Избрани {selectedDocs.length} документ{selectedDocs.length !== 1 ? 'а' : ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <button
                                        onClick={handleBulkDownloadZip}
                                        disabled={isDownloadingZip}
                                        className="px-4 py-2 bg-success text-white rounded-lg hover:bg-success-600 nav-transition flex items-center space-x-2 text-sm font-medium disabled:opacity-50"
                                    >
                                        {isDownloadingZip ? (
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        ) : (
                                            <Icon name="Download" size={16} color="white" />
                                        )}
                                        <span>{isDownloadingZip ? 'Подготовка...' : 'Изтегляне (ZIP)'}</span>
                                    </button>
                                    
                                    {/* Бутон за изтриване: само ако всички избрани са собственост на потребителя или админ */}
                                    {(authUser?.role === 'admin' || selectedDocs.every(id => {
                                        const doc = documents.find(d => d.id === id);
                                        return doc?.userId === authUser?.id;
                                    })) && (
                                        <button
                                            onClick={() => {
                                                setDocToDelete('multiple');
                                                setShowDeleteModal(true);
                                            }}
                                            className="px-4 py-2 bg-error text-white rounded-lg hover:bg-error-700 nav-transition flex items-center space-x-2 text-sm font-medium"
                                        >
                                            <Icon name="Trash2" size={16} color="white" />
                                            <span>Изтриване</span>
                                        </button>
                                    )}

                                    <button
                                        onClick={() => setSelectedDocs([])}
                                        className="px-4 py-2 bg-surface border border-border text-text-primary rounded-lg hover:bg-background nav-transition flex items-center space-x-2 text-sm font-medium"
                                    >
                                        <Icon name="X" size={16} color="#7f8c8d" />
                                        <span>Отказ</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="bg-surface border border-border rounded-xl overflow-hidden shadow-card mb-8">
                        <div className="p-6 border-b border-border">
                            <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                                <div className="flex flex-col md:flex-row gap-4 w-full flex-1">
                                    <div className="flex-1 relative">
                                        <Icon name="Search" size={18} color="#757575" className="absolute left-3 top-1/2 transform -translate-y-1/2" />
                                        <input
                                            type="text"
                                            placeholder="Търсене по заглавие или автор..."
                                            className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-xl focus:border-primary outline-none focus:ring-1 focus:ring-primary/20"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                    <div className="w-full md:w-64">
                                        <select
                                            className="w-full px-4 py-2 bg-background border border-border rounded-xl focus:border-primary outline-none focus:ring-1 focus:ring-primary/20 text-text-primary"
                                            value={selectedCategory}
                                            onChange={(e) => setSelectedCategory(e.target.value)}
                                        >
                                            <option value="">Всички категории</option>
                                            {categories.map((cat: any) => (
                                                <option key={cat.id || cat.name || cat} value={cat.name || cat}>{cat.name || cat}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-background border-b border-border">
                                    <tr>
                                        <th className="px-6 py-4 w-12 text-center">
                                            <input
                                                type="checkbox"
                                                checked={filteredDocs.length > 0 && selectedDocs.length === filteredDocs.length}
                                                onChange={handleSelectAll}
                                                className="w-4 h-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                                            />
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary whitespace-nowrap group cursor-pointer hover:text-text-primary nav-transition" onClick={() => handleSort('title')}>
                                            <div className="flex items-center space-x-2">
                                                <span>Заглавие</span>
                                                {getSortIcon('title')}
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary whitespace-nowrap group cursor-pointer hover:text-text-primary nav-transition" onClick={() => handleSort('category')}>
                                            <div className="flex items-center space-x-2">
                                                <span>Категория</span>
                                                {getSortIcon('category')}
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary whitespace-nowrap group cursor-pointer hover:text-text-primary nav-transition" onClick={() => handleSort('date')}>
                                            <div className="flex items-center space-x-2">
                                                <span>Дата</span>
                                                {getSortIcon('date')}
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary whitespace-nowrap group cursor-pointer hover:text-text-primary nav-transition" onClick={() => handleSort('author')}>
                                            <div className="flex items-center space-x-2">
                                                <span>Автор</span>
                                                {getSortIcon('author')}
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary text-right whitespace-nowrap">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {isLoading ? (
                                        <tr>
                                            <td colSpan={6} className="px-6 py-12 text-center text-text-secondary">
                                                Зареждане...
                                            </td>
                                        </tr>
                                    ) : sortedDocs.length > 0 ? sortedDocs.map(doc => (
                                        <tr key={doc.id} className={`hover:bg-background nav-transition cursor-pointer ${selectedDocs.includes(doc.id) ? 'bg-primary-50/50' : ''}`}>
                                            <td className="px-6 py-4 w-12 text-center" onClick={(e) => e.stopPropagation()}>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedDocs.includes(doc.id)}
                                                    onChange={() => handleSelectDoc(doc.id)}
                                                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                                                />
                                            </td>
                                            <td className="px-6 py-4 min-w-[300px]" onClick={() => handleSelectDoc(doc.id)}>
                                                <div className="flex items-center space-x-3">
                                                    <div className="w-10 h-10 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                                                        <Icon name="FileText" size={20} className="text-primary" />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-text-primary">{doc.title}</p>
                                                        <p className="text-xs text-text-secondary mt-0.5">{doc.fileName} • {formatFileSize(doc.fileSize)}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-text-secondary whitespace-nowrap" onClick={() => handleSelectDoc(doc.id)}>{doc.category}</td>
                                            <td className="px-6 py-4 text-sm text-text-secondary whitespace-nowrap" onClick={() => handleSelectDoc(doc.id)}>{doc.date}</td>
                                            <td className="px-6 py-4 text-sm text-text-secondary whitespace-nowrap" onClick={() => handleSelectDoc(doc.id)}>{doc.author}</td>
                                            <td className="px-6 py-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                                <button onClick={() => handleDownload(doc)} className="text-primary hover:bg-primary-50 p-2 rounded-lg nav-transition mr-1 focus:outline-none" title="Изтегляне">
                                                    <Icon name="Download" size={18} />
                                                </button>
                                                {(authUser?.role === 'admin' || authUser?.id === doc.userId) && (
                                                    <>
                                                        <button onClick={() => handleEditClick(doc)} className="text-secondary hover:bg-secondary-50 p-2 rounded-lg nav-transition mr-1 focus:outline-none" title="Редактиране">
                                                            <Icon name="Edit" size={18} />
                                                        </button>
                                                        <button onClick={() => handleDeleteClick(doc)} className="text-error hover:bg-error-50 p-2 rounded-lg nav-transition focus:outline-none" title="Изтриване">
                                                            <Icon name="Trash2" size={18} />
                                                        </button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={6} className="px-4 py-12 text-center text-text-secondary">
                                                <div className="flex flex-col items-center justify-center">
                                                    <Icon name="Search" size={48} className="text-border mb-4 opacity-50" />
                                                    <p className="text-lg font-medium">Няма намерени документи</p>
                                                    <p className="text-sm mt-1 text-text-muted">Променете критериите за търсене или добавете нов документ.</p>
                                                </div>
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

export default Documents;
