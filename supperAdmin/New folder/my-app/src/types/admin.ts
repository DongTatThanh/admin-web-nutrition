// Response từ API
export interface AdminApiResponse {
  admin_id: number;
  id: number;
  email: string;
  password_hash?: string;
  full_name: string;
  phone: string;
  role: string;
  is_active: 1 | 0;
  created_at: string;
  updated_at: string;
}

// Admin interface cho frontend
export interface Admin {
  id: number;
  name: string;
  email: string;
  phone?: string;
  role: string;
  status: 'active' | 'inactive';
  createdAt?: string;
  updatedAt?: string;
}

// Form data để gửi lên API
export interface AdminFormData {
  full_name: string;
  email: string;
  phone?: string;
  password?: string;
  role: string;
}

// Response khi lấy danh sách - có thể là array trực tiếp hoặc object có data/admins
export type AdminListResponse = AdminApiResponse[] | {
  data?: AdminApiResponse[];
  admins?: AdminApiResponse[];
};

