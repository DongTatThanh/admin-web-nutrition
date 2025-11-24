import { apiClient } from '@/lib/api-client';
import { AdminListResponse, AdminApiResponse, Admin, AdminFormData } from '@/types/admin';

// Service để quản lý tất cả API calls cho Super Admin
export class SuperAdminService {
  // Convert API response sang Admin interface
  private convertToAdmin(admin: AdminApiResponse): Admin {
    return {
      id: admin.id || admin.admin_id,
      name: admin.full_name,
      email: admin.email,
      phone: admin.phone,
      role: admin.role,
      status: admin.is_active === 1 ? 'active' : 'inactive',
      createdAt: admin.created_at,
      updatedAt: admin.updated_at,
    };
  }

  // Lấy danh sách admin
  async getListAdmin(): Promise<Admin[]> {
    const response = await apiClient.get<AdminListResponse>('/super-admin/list');
    
    // Xử lý cả trường hợp response là array trực tiếp hoặc object có data/admins
    let adminList: AdminApiResponse[] = [];
    
    if (Array.isArray(response)) {
      // Response là array trực tiếp
      adminList = response;
    } else if (response && typeof response === 'object') {
      // Response là object có data hoặc admins
      adminList = (response as any).data || (response as any).admins || [];
    }
    
    return adminList.map((admin) => this.convertToAdmin(admin));
  }

  // Tạo admin mới
  async createAdmin(data: AdminFormData): Promise<Admin> {
    const response = await apiClient.post<AdminApiResponse>('/super-admin/create-admin', data);
    return this.convertToAdmin(response);
  }

  // Cập nhật admin
  async updateAdmin(id: number, data: Partial<AdminFormData>): Promise<Admin> {
    const response = await apiClient.put<AdminApiResponse>(`/super-admin/${id}`, data);
    return this.convertToAdmin(response);
  }

  // Xóa admin
  async deleteAdmin(id: number): Promise<void> {
    await apiClient.delete(`/super-admin/${id}`);
  }

  // Toggle trạng thái admin
  async toggleAdminStatus(id: number, isActive: 1 | 0): Promise<Admin> {
    // Đảm bảo gửi number, không phải string
    const response = await apiClient.patch<AdminApiResponse>(`/super-admin/${id}/status`, {
      is_active: isActive as number,
    });
    return this.convertToAdmin(response);
  }
}

// Export instance để sử dụng
export const superAdminService = new SuperAdminService();


   