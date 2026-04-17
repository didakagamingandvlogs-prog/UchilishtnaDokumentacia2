import React, { useState } from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Icon from '../components/ui/AppIcon';
import { useNavigate } from 'react-router-dom';
import { useCategories, useAddDocument, useVerifySession, formatFileSize } from '../lib/api';

const NewDocument = () => {
    const { data: catsRes } = useCategories();
    const categories: any[] = (catsRes as any)?.items || (Array.isArray(catsRes) ? catsRes : []);
    const addDocumentMutation = useAddDocument();
    const { data: user } = useVerifySession();
    const navigate = useNavigate();

    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const handleSidebarToggle = () => setSidebarCollapsed(!sidebarCollapsed);

    {/* Състояние за формата */ }

    const [formData, setFormData] = useState({
        title: '',
        category: '',
    });
    const [file, setFile] = useState<File | null>(null);
    const [error, setError] = useState('');
    const [isDragging, setIsDragging] = useState(false);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (error) setError('');
    };

    const MAX_FILE_SIZE = 50 * 1024 * 1024; // Намаляваме на 50MB за Base64 трансфер

    {/* Обработка на избор на файл */ }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];

            if (selectedFile.size > MAX_FILE_SIZE) {
                setError('Файлът е твърде голям за Base64 трансфер. Макс: 50MB.');
                return;
            }

            setFile(selectedFile);
            if (error) setError('');
        }
    };

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setIsDragging(true);
        } else if (e.type === 'dragleave') {
            setIsDragging(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const droppedFile = e.dataTransfer.files[0];

            if (droppedFile.size > MAX_FILE_SIZE) {
                setError('Файлът е твърде голям за Base64 трансфер. Макс: 50MB.');
                return;
            }

            setFile(droppedFile);
            if (error) setError('');
        }
    };

    {/* Изпращане на формата */ }
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.title.trim() || !formData.category || !file) {
            setError('Моля, попълнете всички полета и прикачете файл.');
            return;
        }

        if (!user) {
            setError('Трябва да сте логнат, за да качвате документи.');
            return;
        }

        try {
            const fd = new FormData();
            fd.append('title', formData.title);
            fd.append('category', formData.category);
            fd.append('file', file);
            fd.append('fileName', file.name);
            fd.append('fileSize', file.size.toString());
            fd.append('date', new Date().toISOString().split('T')[0]);
            fd.append('author', user.name);
            fd.append('userId', user.id.toString());

            await addDocumentMutation.mutateAsync(fd);

            navigate('/documents');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Грешка при качване на документа.');
        }
    };

    const isUploading = addDocumentMutation.isPending;
    const uploadProgress = isUploading ? 90 : 0; // Опростен прогрес за мутацията

    {/* Главна структура */ }

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header onMenuToggle={handleSidebarToggle} sidebarCollapsed={sidebarCollapsed} />
            <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />

            <main className={`flex-1 pt-20 nav-transition ${sidebarCollapsed ? 'lg:ml-sidebar-collapsed' : 'lg:ml-sidebar-width'}`}>
                <div className="p-6 max-w-4xl mx-auto">
                    <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between">
                        <div>
                            <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Нов документ</h1>
                            <p className="text-text-secondary text-lg">Качване и индексиране на нов училищен документ.</p>
                        </div>
                    </div>

                    {/* Карта на формата */}
                    <div className="bg-surface rounded-xl border border-border p-6 md:p-8 shadow-card mb-8 w-full relative overflow-hidden">
                        {isUploading && (
                            <div className="absolute inset-0 bg-surface/80 z-20 flex flex-col items-center justify-center backdrop-blur-sm animate-in fade-in duration-300">
                                <div className="w-16 h-16 mb-4">
                                    <svg className="animate-spin text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                </div>
                                <h3 className="text-xl font-heading font-semibold text-text-primary mb-2">Качване на документа...</h3>
                                <p className="text-text-secondary mb-6">Моля изчакайте, файлът се обработва.</p>

                                <div className="w-64 h-2 bg-background rounded-full overflow-hidden border border-border">
                                    <div
                                        className="h-full gradient-primary nav-transition-slow"
                                        style={{ width: `${uploadProgress}%` }}
                                    ></div>
                                </div>
                                <span className="text-sm font-bold text-primary mt-2">{uploadProgress}%</span>
                            </div>
                        )}

                        {/* Хедър на детайлите */}
                        <h3 className="text-xl font-heading font-semibold text-text-primary mb-6">Детайли на документа</h3>

                        <form className="space-y-6" onSubmit={handleSubmit}>
                            {error && (
                                <div className="bg-error-50 text-error-700 px-4 py-3 rounded-lg flex items-center gap-2">
                                    <Icon name="AlertCircle" size={16} />
                                    <span className="text-sm font-medium">{error}</span>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">Заглавие</label>
                                <input
                                    type="text"
                                    name="title"
                                    disabled={isUploading}
                                    value={formData.title}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 border border-border rounded-lg bg-surface focus:outline-none focus:border-primary nav-transition disabled:opacity-50"
                                    placeholder="Въведете заглавие на документа"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">Категория</label>
                                <select
                                    name="category"
                                    disabled={isUploading}
                                    value={formData.category}
                                    onChange={handleInputChange}
                                    className="w-full px-4 py-3 border border-border rounded-lg bg-surface focus:outline-none focus:border-primary text-text-primary disabled:opacity-50"
                                >
                                    <option value="" disabled>Изберете категория</option>
                                    {categories.map((cat: any) => (
                                        <option key={cat.id || cat.name || cat} value={cat.name || cat}>{cat.name || cat}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-2">Прикачен файл</label>

                                <label 
                                    className={`flex flex-col items-center justify-center w-full px-6 py-10 border-2 border-dashed rounded-xl nav-transition relative group ${isDragging ? 'border-primary bg-primary-50 scale-[1.01]' : 'border-border'} ${isUploading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-primary hover:bg-primary-50'}`}
                                    onDragEnter={handleDrag}
                                    onDragLeave={handleDrag}
                                    onDragOver={handleDrag}
                                    onDrop={handleDrop}
                                >
                                    <input type="file" className="hidden" onChange={handleFileChange} disabled={isUploading} />

                                    {file ? (
                                        <div className="flex items-center flex-col">
                                            <div className="w-16 h-16 bg-success-50 rounded-full flex items-center justify-center mb-3 text-success">
                                                <Icon name="FileCheck" size={32} />
                                            </div>
                                            <span className="text-sm font-medium text-text-primary">{file.name}</span>
                                            <span className="text-xs text-text-secondary mt-1">
                                                {formatFileSize(file.size)}
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center">
                                            <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 nav-transition">
                                                <Icon name="UploadCloud" size={32} className="text-primary" />
                                            </div>
                                            <span className="text-sm font-medium text-primary">Кликнете тук или плъзнете файл</span>
                                            <span className="text-xs text-text-secondary mt-1">Поддържани формати: PDF, DOCX, XLSX (макс. 500 МБ)</span>
                                        </div>
                                    )}
                                </label>
                            </div>

                            {/* Бутони за действие за формата */}
                            <div className="flex justify-end gap-4 pt-4 border-t border-border mt-8">
                                <button type="button" onClick={() => navigate('/documents')} disabled={isUploading} className="px-6 py-2.5 rounded-lg border border-border bg-surface font-medium text-text-secondary hover:text-text-primary hover:bg-background nav-transition disabled:opacity-50">Отказ</button>
                                <button type="submit" disabled={isUploading} className="gradient-primary px-6 py-2.5 rounded-lg text-white font-medium hover:shadow-card-hover nav-transition flex items-center gap-2 disabled:opacity-50">
                                    <Icon name={isUploading ? "Loader2" : "Save"} size={16} color="white" className={isUploading ? "animate-spin" : ""} />
                                    {isUploading ? "Записване..." : "Запазване на документа"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default NewDocument;
