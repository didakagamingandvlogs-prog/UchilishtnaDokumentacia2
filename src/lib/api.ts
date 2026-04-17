import axios from 'axios';
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';

export const API_BASE_URL = 'http://localhost:3000/api';

// Взима токена от localStorage при всяко извикване (винаги актуален)
function getToken(): string | null {
  return typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
}

// Централна функция за всички заявки — слага токена и обработва 401
async function request<T>(method: string, url: string, options: { data?: unknown; params?: unknown } = {}): Promise<{ data: T }> {
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    return await axios.request<T>({
      baseURL: API_BASE_URL,
      method,
      url,
      data: options.data,
      params: options.params,
      headers,
    });
  } catch (error: any) {
    if (error?.response?.status === 401) {
      const reqUrl = error.config?.url || '';
      // Не пренасочваме към логин, ако грешката е при самото влизане, регистрация или смяна на парола.
      // Сървърът връща 401, когато "текущата парола" е грешна при смяна - това не е сесионна грешка.
      const isAuthPath = reqUrl.includes('/login') || reqUrl.includes('/register') || reqUrl.includes('/change-password') || reqUrl.includes('/password');
      if (!isAuthPath) {
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
      }
    }
    throw error;
  }
}

// Съкратени методи — същия интерфейс като axios instance
const api = {
  get: <T>(url: string, config?: { params?: unknown }) => request<T>('GET', url, { params: config?.params }),
  post: <T>(url: string, data?: unknown, config?: { params?: unknown }) => request<T>('POST', url, { data, params: config?.params }),
  put: <T>(url: string, data?: unknown) => request<T>('PUT', url, { data }),
  delete: <T>(url: string, config?: { data?: unknown; params?: unknown }) => request<T>('DELETE', url, { data: config?.data, params: config?.params }),
};

// ПОМОЩНИ ФУНКЦИИ (UTILS)
export const formatFileSize = (bytes: number | string): string => {
  const b = Number(bytes);
  if (isNaN(b) || b === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return parseFloat((b / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

// ТИПОВЕ ДАННИ (MODELS)
export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  avatar?: string;
  createdAt?: string;
  token?: string; // JWT токен (очаква се от бекенда след логин)
}

export interface Document {
  id: number;
  title: string;
  category: string;
  author: string;
  userId: number | null;
  date: string;
  fileName: string;
  fileSize: string | number;
  createdAt?: string;
}

export interface Category {
  id: number;
  name: string;
}

// ОБЕКТИ ЗА ТРАНСФЕР НА ДАННИ (DTOs)

export interface CreateDocumentDto {
  title: string;
  category: string;
  file?: File;
}

export type UpdateDocumentDto = Partial<Pick<Document, 'title' | 'category' | 'fileName'>>;

export interface CreateUserDto {
  name: string;
  email: string;
  role: 'admin' | 'user';
  password?: string;
}

export type UpdateUserDto = Partial<CreateUserDto & { avatar?: File | string }>;

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  name: string;
  email: string;
  password?: string;
}

export interface ChangePasswordDto {
  oldPassword: string;
  newPassword: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

// ТИПОВЕ ЗА ОТГОВОРИ (RESPONSE TYPES)

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BulkDeleteResponse {
  success: boolean;
  deletedCount: number;
}

// КУКИ ЗА ДОКУМЕНТИ (DOCUMENTS)

export const useDocuments = (params?: { category?: string; search?: string; sort?: string; order?: string } & PaginationParams) => {
  return useQuery({
    queryKey: ['documents', params],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<Document>>('/documents', { params });
      return data;
    },
    placeholderData: keepPreviousData, // Не мига между страниците
  });
};

export const useDocument = (id: number) => {
  return useQuery({
    queryKey: ['document', id],
    queryFn: async () => {
      const { data } = await api.get<Document>(`/documents/${id}`);
      return data;
    },
    enabled: !!id,
  });
};

export const useAddDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData) => {
      // Axios автоматично поставя правилните headers при FormData (работи и boundary)
      const { data } = await api.post<Document>('/documents', formData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
};

export const useDeleteDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.delete<{ success: boolean; id: number }>(`/documents/${id}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
};

export const getDocumentDownloadUrl = (id: number) => `${API_BASE_URL}/documents/download/${id}`;

export const useUpdateDocument = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & UpdateDocumentDto) => {
      const { data: updated } = await api.put<Document>(`/documents/${id}`, data);
      return updated;
    },
    onSuccess: (updatedDoc, variables) => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.setQueryData(['document', variables.id], updatedDoc);
    },
  });
};

export const useDeleteMultipleDocuments = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      const { data } = await api.delete<BulkDeleteResponse>('/documents', { data: { ids } });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
};

// КУКИ ЗА КАТЕГОРИИ (CATEGORIES)

export const useCategories = (params?: PaginationParams) => {
  return useQuery({
    queryKey: ['categories', params],
    queryFn: async () => {
      const { data } = await api.get<Category[] | PaginatedResponse<Category>>('/categories', { params });
      return data;
    },
    // В зависимост от бекенда тук също може да се ползва keepPreviousData
  });
};

export const useAddCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data } = await api.post<Category>('/categories', { name });
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  });
};

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: number, name: string }) => {
      const { data } = await api.put<Category>(`/categories/${id}`, { name });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['documents'] }); // ако името е кеширано някъде
    },
  });
};

export const useDeleteCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.delete<{ success: boolean; id: number }>(`/categories/${id}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
};

// КУКИ ЗА ПОТРЕБИТЕЛИ И АВТЕНТИКАЦИЯ (USERS & AUTH)

export const useUsers = (params?: { search?: string; sort?: string; order?: string } & PaginationParams) => {
  return useQuery({
    queryKey: ['users', params],
    queryFn: async () => {
      const { data } = await api.get<PaginatedResponse<User>>('/users', { params });
      return data;
    },
    placeholderData: keepPreviousData,
  });
};

export const useUser = (id: number) => {
  return useQuery({
    queryKey: ['user', id],
    queryFn: async () => {
      const { data } = await api.get<User>(`/users/${id}`);
      return data;
    },
    enabled: !!id,
  });
};

export const useAddUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (user: CreateUserDto) => {
      const { data } = await api.post<User>('/users', user);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'] }),
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & UpdateUserDto) => {
      const { data: updated } = await api.put<User>(`/users/${id}`, data);
      return updated;
    },
    onSuccess: (updatedUser, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.setQueryData(['user', variables.id], updatedUser);
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.delete<{ success: boolean; id: number }>(`/users/${id}`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useDeleteMultipleUsers = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      const { data } = await api.delete<BulkDeleteResponse>('/users', { data: { ids } });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useLogin = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (credentials: LoginDto) => {
      const { data } = await api.post<User>('/users/login', credentials);
      if (typeof window !== 'undefined' && data.token) {
        localStorage.setItem('auth_token', data.token);
      }
      return data;
    },
    onSuccess: (userData) => {
      queryClient.setQueryData(['verify-session'], userData);
    },
  });
};

export const useRegister = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (user: RegisterDto) => {
      const { data } = await api.post<User>('/users/register', user);
      if (typeof window !== 'undefined' && data.token) {
        localStorage.setItem('auth_token', data.token);
      }
      return data;
    },
    onSuccess: (userData) => {
      queryClient.setQueryData(['verify-session'], userData);
    },
  });
};

export const useChangePassword = () => {
  return useMutation({
    mutationFn: async (payload: ChangePasswordDto) => {
      // userId се премахна, бекендът трябва да гледа токена
      const { data } = await api.post<{ success: boolean }>('/users/change-password', payload);
      return data;
    },
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: FormData) => {
      // Използваме директен axios.put тук, тъй като нашият wrapper 'api' 
      // може да се нуждае от специална конфигурация за FormData/multipart в PUT заявки
      const response = await axios.put<User>(`${API_BASE_URL}/users/profile`, payload, {
        headers: {
          'Authorization': `Bearer ${getToken()}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      const userData = response.data;
      if (typeof window !== 'undefined' && userData.token) {
        localStorage.setItem('auth_token', userData.token);
      }
      return userData;
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(['verify-session'], updatedUser);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    }
  });
}

export const logout = (navigate?: (path: string) => void) => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth_token');
  }

  if (navigate) {
    navigate('/login');
  } else if (typeof window !== 'undefined') {
    window.location.assign('/login');
  }
};

export const useVerifySession = () => {
  return useQuery({
    queryKey: ['verify-session'],
    queryFn: async () => {
      const token = localStorage.getItem('auth_token');
      if (!token) return null;
      const { data } = await api.get<User>('/users/me');
      return data;
    },
    retry: false,
    refetchOnWindowFocus: false,
  });
};
