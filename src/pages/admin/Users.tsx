import React, { useState } from 'react';
import Header from '../../components/Header';
import Sidebar from '../../components/Sidebar';
import Icon from '../../components/ui/AppIcon';
import { useUsers, useAddUser, useUpdateUser, useDeleteUser, useDeleteMultipleUsers, useDocuments, useVerifySession, formatFileSize, User, Document, API_BASE_URL } from '../../lib/api';
import { useNavigate } from 'react-router-dom';

const Users = () => {
    const { data: usersRes } = useUsers();
    const users: User[] = (usersRes as any)?.items || (Array.isArray(usersRes) ? usersRes : []);
    const { data: docsRes } = useDocuments({});
    const documents: Document[] = (docsRes as any)?.items || (Array.isArray(docsRes) ? docsRes : []);
    const { data: authUser } = useVerifySession();
    
    const addUserMutation = useAddUser();
    const updateUserMutation = useUpdateUser();
    const deleteUserMutation = useDeleteUser();
    const deleteMultipleUsersMutation = useDeleteMultipleUsers();
    
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const navigate = useNavigate();

    const handleSidebarToggle = () => setSidebarCollapsed(!sidebarCollapsed);

    const [showModal, setShowModal] = useState(false);
    const [showProfileModal, setShowProfileModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [errorModal, setErrorModal] = useState({ show: false, message: '' });
    const [userToDelete, setUserToDelete] = useState<User | 'multiple' | null>(null);
    const [selectedUserProfile, setSelectedUserProfile] = useState<User | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editingUserId, setEditingUserId] = useState<number | null>(null);
    const [newUser, setNewUser] = useState({ name: '', email: '', role: 'user' as 'user' | 'admin', password: '' });
    const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState<{ key: keyof User; direction: 'asc' | 'desc' }>({ key: 'name', direction: 'asc' });

    const filteredUsers = users.filter((u: User) =>
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const sortedUsers = [...filteredUsers].sort((a, b) => {
        const aVal = (a as any)[sortConfig.key] ?? '';
        const bVal = (b as any)[sortConfig.key] ?? '';
        if (sortConfig.direction === 'asc') return aVal > bVal ? 1 : -1;
        return aVal < bVal ? 1 : -1;
    });

    const handleSort = (key: keyof User) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    const getSortIcon = (key: keyof User) => {
        if (sortConfig.key !== key) {
            return <Icon name="ArrowUpDown" size={14} className="text-text-muted opacity-50 group-hover:opacity-100 nav-transition" />;
        }
        return sortConfig.direction === 'asc'
            ? <Icon name="ArrowUp" size={14} className="text-primary" />
            : <Icon name="ArrowDown" size={14} className="text-primary" />;
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSelectedUsers(e.target.checked ? users.map((u: User) => u.id) : []);
    };

    const handleSelectUser = (id: number) => {
        setSelectedUsers(prev => prev.includes(id) ? prev.filter(uid => uid !== id) : [...prev, id]);
    };

    const handleAddNewUser = () => {
        setIsEditing(false);
        setEditingUserId(null);
        setNewUser({ name: '', email: '', role: 'user', password: '' });
        setShowModal(true);
    };

    const handleEditUser = (user: User) => {
        setIsEditing(true);
        setEditingUserId(user.id);
        setNewUser({ name: user.name, email: user.email, role: user.role as 'user' | 'admin', password: '' });
        setShowModal(true);
    };

    const handleViewProfile = (user: User) => {
        setSelectedUserProfile(user);
        setShowProfileModal(true);
    };

    const handleDeleteClick = (user: User) => {
        if (user.id === authUser?.id) {
            setErrorModal({ show: true, message: 'Не можете да изтриете собствения си профил!' });
            return;
        }
        setUserToDelete(user);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
        try {
            if (userToDelete === 'multiple') {
                const idsToDelete = selectedUsers.filter(id => id !== authUser?.id);
                if (idsToDelete.length > 0) {
                    await deleteMultipleUsersMutation.mutateAsync(idsToDelete);
                }
                setSelectedUsers([]);
            } else if (userToDelete && typeof userToDelete !== 'string') {
                await deleteUserMutation.mutateAsync(userToDelete.id);
            }
            setShowDeleteModal(false);
            setUserToDelete(null);
        } catch (err) {
            alert('Грешка при изтриване.');
        }
    };

    const handleSubmitUser = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (isEditing && editingUserId !== null) {
                const updateData: any = { ...newUser };
                if (!updateData.password) delete updateData.password;
                await updateUserMutation.mutateAsync({ id: editingUserId, ...updateData });
            } else {
                await addUserMutation.mutateAsync(newUser);
            }
            setShowModal(false);
            setNewUser({ name: '', email: '', role: 'user', password: '' });
        } catch (err) {
            alert('Грешка при запис на потребителя.');
        }
    };

    return (
        <div className="min-h-screen bg-background flex flex-col">
            <Header onMenuToggle={handleSidebarToggle} sidebarCollapsed={sidebarCollapsed} />
            <Sidebar collapsed={sidebarCollapsed} onToggle={handleSidebarToggle} />

            {/* Опции на модалния прозорец за потребител */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                    <div className="bg-surface rounded-xl shadow-floating max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
                        <h3 className="text-xl font-heading font-semibold text-text-primary mb-4">
                            {isEditing ? 'Редактиране на потребител' : 'Добавяне на потребител'}
                        </h3>
                        <form onSubmit={handleSubmitUser} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-1">Име</label>
                                <input
                                    type="text" required
                                    value={newUser.name}
                                    onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                                    className="w-full px-4 py-2 border border-border rounded-lg focus:border-primary outline-none"
                                    placeholder="Иван Иванов"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-1">Имейл</label>
                                <input
                                    type="email" required
                                    value={newUser.email}
                                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                                    className="w-full px-4 py-2 border border-border rounded-lg focus:border-primary outline-none"
                                    placeholder="name@school.bg"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-1">Роля</label>
                                <select
                                    value={newUser.role}
                                    onChange={(e) => setNewUser({ ...newUser, role: e.target.value as 'user' | 'admin' })}
                                    className="w-full px-4 py-2 border border-border rounded-lg focus:border-primary outline-none"
                                >
                                    <option value="user">Потребител</option>
                                    <option value="admin">Администратор</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-text-primary mb-1">Парола</label>
                                <input
                                    type="password" required={!isEditing}
                                    value={newUser.password}
                                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                                    className="w-full px-4 py-2 border border-border rounded-lg focus:border-primary outline-none"
                                    placeholder={isEditing ? "(Оставете празно, ако не променяте)" : "Въведете парола"}
                                />
                            </div>
                            <div className="flex justify-end gap-3 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-text-secondary hover:text-text-primary nav-transition font-medium">
                                    Отказ
                                </button>
                                <button type="submit" className="px-5 py-2 gradient-primary text-white rounded-lg font-medium hover:shadow-card-hover nav-transition">
                                    Запазване
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Модален прозорец за потвърждение на изтриване */}
            {showDeleteModal && (
                <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                    <div className="bg-surface rounded-xl shadow-floating max-w-sm w-full p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-error-50 text-error">
                            <Icon name="AlertTriangle" size={24} />
                        </div>
                        <h3 className="text-xl font-heading font-semibold text-text-primary text-center mb-2">
                            {userToDelete === 'multiple' ? 'Изтриване на потребители' : 'Изтриване на потребител'}
                        </h3>
                        <p className="text-text-secondary text-center mb-6">
                            {userToDelete === 'multiple'
                                ? `Сигурни ли сте, че искате да изтриете ${selectedUsers.length} избрани потребители? Това действие е необратимо.`
                                : <>Сигурни ли сте, че искате да изтриете потребител <strong>{typeof userToDelete !== 'string' && userToDelete?.name}</strong>? Това действие е необратимо.</>}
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

            {/* Модален прозорец за известяване при грешка */}
            {errorModal.show && (
                <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                    <div className="bg-surface rounded-xl shadow-floating max-w-sm w-full p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-center w-12 h-12 mx-auto mb-4 rounded-full bg-error-50 text-error">
                            <Icon name="AlertCircle" size={24} />
                        </div>
                        <h3 className="text-xl font-heading font-semibold text-text-primary text-center mb-2">Внимание</h3>
                        <p className="text-text-secondary text-center mb-6">{errorModal.message}</p>
                        <div className="flex justify-center">
                            <button onClick={() => setErrorModal({ show: false, message: '' })} className="px-6 py-2 bg-background hover:bg-border text-text-primary rounded-lg border border-border font-medium flex-1 text-center nav-transition">
                                Разбрах
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Модален прозорец за преглед на профил */}
            {showProfileModal && (
                <div className="fixed inset-0 bg-black/50 z-modal flex items-center justify-center p-4">
                    <div className="bg-surface rounded-xl shadow-floating max-w-2xl w-full p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-start mb-6">
                            <h3 className="text-xl font-heading font-semibold text-text-primary">Профил на потребителя</h3>
                            <button onClick={() => setShowProfileModal(false)} className="text-text-secondary hover:text-text-primary p-1 rounded-lg hover:bg-background nav-transition">
                                <Icon name="X" size={20} />
                            </button>
                        </div>

                        <div className="flex items-center gap-6 mb-8 p-4 bg-background rounded-xl border border-border">
                        <div className="w-20 h-20 rounded-full shadow-md border-2 border-surface overflow-hidden flex items-center justify-center bg-primary">
                          {selectedUserProfile?.avatar ? (
                            <img 
                              src={selectedUserProfile.avatar.startsWith('http') ? selectedUserProfile.avatar : `${API_BASE_URL.replace('/api', '')}${selectedUserProfile.avatar}`} 
                              alt="Avatar" 
                              className="w-full h-full object-cover" 
                            />
                          ) : (
                            <span className="text-white text-3xl font-bold">{selectedUserProfile?.name?.charAt(0) || 'U'}</span>
                          )}
                        </div>
                            <div>
                                <h2 className="text-2xl font-bold text-text-primary">{selectedUserProfile?.name}</h2>
                                <p className="text-text-secondary mb-2">{selectedUserProfile?.email}</p>
                                <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${selectedUserProfile?.role === 'admin' ? 'bg-primary-50 text-primary-700' : 'bg-success-50 text-success-700'}`}>
                                    {selectedUserProfile?.role === 'admin' ? 'Администратор' : 'Потребител'}
                                </span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className="font-semibold text-text-primary flex items-center gap-2">
                                <Icon name="Files" size={18} className="text-primary" />
                                Качени документи ({documents.filter(doc => doc.userId === selectedUserProfile?.id).length})
                            </h4>

                            <div className="max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                {documents.filter(doc => doc.userId === selectedUserProfile?.id).length > 0 ? (
                                    <div className="grid gap-3">
                                        {documents.filter(doc => doc.userId === selectedUserProfile?.id).map(doc => (
                                            <div key={doc.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary-200 hover:bg-primary-50 transition-all group">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-surface rounded-lg border border-border text-primary group-hover:bg-primary-100 group-hover:border-primary-200 transition-colors">
                                                        <Icon name="FileText" size={18} />
                                                    </div>
                                                    <div>
                                                        <p className="font-medium text-text-primary text-sm line-clamp-1">{doc.title}</p>
                                                        <p className="text-xs text-text-secondary">{doc.category} • {doc.date}</p>
                                                    </div>
                                                </div>
                                                <span className="text-xs text-text-muted font-medium px-2 py-1 bg-surface rounded-md border border-border">{formatFileSize(doc.fileSize)}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-8 bg-background rounded-xl border border-dashed border-border">
                                        <Icon name="FileQuestion" size={32} className="mx-auto text-text-muted mb-2 opacity-50" />
                                        <p className="text-text-secondary text-sm">Няма открити документи от този потребител.</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-8">
                            <button onClick={() => setShowProfileModal(false)} className="px-6 py-2 gradient-primary text-white rounded-lg font-medium hover:shadow-card-hover nav-transition">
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
                            <h1 className="text-4xl font-heading font-bold text-text-primary mb-2">Управление на потребители</h1>
                            <p className="text-text-secondary text-lg">Администриране на потребителски акаунти и права за достъп.</p>
                        </div>
                        <button onClick={handleAddNewUser} className="ml-auto gradient-primary text-white px-6 py-2.5 rounded-xl hover:shadow-card-hover nav-transition flex items-center space-x-2 font-medium focus:outline-none">
                            <Icon name="Plus" size={16} color="white" />
                            <span>Нов потребител</span>
                        </button>
                    </div>

                    {/* Лента за търсене */}
                    <div className="bg-surface border border-border rounded-xl p-4 mb-6 shadow-sm">
                        <div className="relative">
                            <Icon name="Search" size={18} color="#757575" className="absolute left-3 top-1/2 transform -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Търсене по име или имейл..."
                                className="w-full pl-10 pr-4 py-2.5 border border-border rounded-xl focus:border-primary outline-none nav-transition"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Масови действия */}
                    {selectedUsers.length > 0 && (
                        <div className="bg-accent-100 border border-accent-200 rounded-lg p-4 mb-6 animate-in fade-in slide-in-from-top-2">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                                <div className="flex items-center space-x-3 mb-3 sm:mb-0">
                                    <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center">
                                        <Icon name="CheckSquare" size={16} color="white" />
                                    </div>
                                    <div>
                                        <p className="font-medium text-accent-700">
                                            Избрани {selectedUsers.length} потребител{selectedUsers.length !== 1 ? 'я' : ''}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3">
                                    <button
                                        onClick={() => {
                                            setUserToDelete('multiple');
                                            setShowDeleteModal(true);
                                        }}
                                        className="px-4 py-2 bg-error text-white rounded-lg hover:bg-error-700 nav-transition flex items-center space-x-2 text-sm font-medium"
                                    >
                                        <Icon name="Trash2" size={16} color="white" />
                                        <span>Изтриване</span>
                                    </button>
                                    <button
                                        onClick={() => setSelectedUsers([])}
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
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-background border-b border-border">
                                    <tr>
                                        <th className="px-6 py-4 w-12">
                                            <input
                                                type="checkbox"
                                                checked={selectedUsers.length === users.length && users.length > 0}
                                                onChange={handleSelectAll}
                                                className="rounded border-border focus:ring-2 focus:ring-border-focus"
                                            />
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary whitespace-nowrap group cursor-pointer hover:text-text-primary nav-transition" onClick={() => handleSort('name')}>
                                            <div className="flex items-center space-x-2">
                                                <span>Име</span>
                                                {getSortIcon('name')}
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary whitespace-nowrap group cursor-pointer hover:text-text-primary nav-transition" onClick={() => handleSort('email')}>
                                            <div className="flex items-center space-x-2">
                                                <span>Имейл</span>
                                                {getSortIcon('email')}
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary whitespace-nowrap group cursor-pointer hover:text-text-primary nav-transition" onClick={() => handleSort('role')}>
                                            <div className="flex items-center space-x-2">
                                                <span>Роля</span>
                                                {getSortIcon('role')}
                                            </div>
                                        </th>
                                        <th className="px-6 py-4 text-sm font-medium text-text-secondary text-right whitespace-nowrap">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {sortedUsers.length > 0 ? sortedUsers.map((u: User) => (
                                        <tr
                                            key={u.id}
                                            onClick={() => handleSelectUser(u.id)}
                                            className={`hover:bg-background nav-transition cursor-pointer ${selectedUsers.includes(u.id) ? 'bg-primary-50' : ''}`}
                                        >
                                            <td className="px-6 py-4 w-12" onClick={(e) => e.stopPropagation()}>
                                                <input
                                                    type="checkbox"
                                                    checked={selectedUsers.includes(u.id)}
                                                    onChange={() => handleSelectUser(u.id)}
                                                    className="rounded border-border focus:ring-2 focus:ring-border-focus cursor-pointer"
                                                />
                                            </td>
                                            <td className="px-6 py-4 flex items-center gap-3 min-w-[200px]">
                                              <div 
                                                  className="w-10 h-10 rounded-full shadow-sm cursor-pointer hover:ring-2 hover:ring-primary transition-all overflow-hidden flex items-center justify-center bg-primary"
                                                  onClick={(e) => { e.stopPropagation(); handleViewProfile(u); }}
                                              >
                                                {u.avatar ? (
                                                  <img
                                                      src={u.avatar.startsWith('http') ? u.avatar : `${API_BASE_URL.replace('/api', '')}${u.avatar}`}
                                                      alt="Avatar"
                                                      className="w-full h-full object-cover"
                                                  />
                                                ) : (
                                                  <span className="text-white text-xs font-bold">{u.name?.charAt(0) || 'U'}</span>
                                                )}
                                              </div>
                                                <span
                                                    className="font-medium text-text-primary hover:text-primary hover:underline cursor-pointer"
                                                    onClick={(e) => { e.stopPropagation(); handleViewProfile(u); }}
                                                >
                                                    {u.name}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-text-secondary whitespace-nowrap">{u.email}</td>
                                            <td className="px-6 py-4 text-sm text-text-secondary whitespace-nowrap">
                                                <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${u.role === 'admin' ? 'bg-primary-50 text-primary-700' : 'bg-success-50 text-success-700'}`}>
                                                    {u.role === 'admin' ? 'Администратор' : 'Потребител'}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                                <button onClick={() => handleViewProfile(u)} className="text-primary hover:bg-primary-50 p-2 rounded-lg mr-2 focus:outline-none nav-transition" title="Преглед на профил">
                                                    <Icon name="Eye" size={16} />
                                                </button>
                                                <button onClick={() => handleEditUser(u)} className="text-secondary hover:bg-secondary-50 p-2 rounded-lg mr-2 focus:outline-none nav-transition" title="Редакция">
                                                    <Icon name="Edit" size={16} />
                                                </button>
                                                <button onClick={() => handleDeleteClick(u)} className="text-error hover:bg-error-50 p-2 rounded-lg focus:outline-none nav-transition" title="Изтриване">
                                                    <Icon name="Trash2" size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-12 text-center text-text-secondary">
                                                <div className="flex flex-col items-center justify-center py-4">
                                                    <div className="w-20 h-20 bg-background rounded-full flex items-center justify-center mb-4 border border-border">
                                                        <Icon name="Users" size={40} className="text-text-muted" />
                                                    </div>
                                                    <p className="text-lg font-bold text-text-primary">Няма намерени потребители</p>
                                                    <p className="text-sm mt-1 text-text-secondary">Променете критериите за търсене.</p>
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

export default Users;
