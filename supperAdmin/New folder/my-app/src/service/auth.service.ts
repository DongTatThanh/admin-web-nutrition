import { apiClient } from '@/lib/api-client';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token?: string;
  requires_2fa?: boolean;
  requires2FA?: boolean; // Backend có thể trả về camelCase
  temp_token?: string;
  adminId?: number; // ID của admin để verify 2FA
  message?: string;
}

export interface Verify2FACredentials {
  adminId: number;
  token: string; // Mã 6 số từ app
}

// Response từ API setup 2FA
export interface Setup2FAResponse {
  qrCodeImage: string; // Base64 image string
  manualEntryKey: string; // Secret key dạng text để nhập thủ công
}

export interface VerifySetup2FARequest {
  code: string; // Mã 6 số từ app
}

// Service để xử lý authentication
export class AuthService {
  // Đăng nhập
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await apiClient.post<LoginResponse>('/super-admin/auth/login', credentials);
    
    // Kiểm tra xem có cần 2FA không (hỗ trợ cả snake_case và camelCase)
    const requires2FA = response.requires_2fa || response.requires2FA;
    
    // Nếu cần 2FA, KHÔNG lưu access_token, lưu adminId để verify
    if (requires2FA === true || response.adminId) {
      if (typeof window !== 'undefined') {
        // Lưu adminId để dùng khi verify 2FA
        if (response.adminId) {
          localStorage.setItem('admin_id', response.adminId.toString());
        }
        // Lưu temp_token nếu có (để tương thích)
        if (response.temp_token) {
          localStorage.setItem('temp_2fa_token', response.temp_token);
        }
      }
      // Không lưu access_token khi cần 2FA
      return response;
    }
    
    // Nếu không cần 2FA, lưu access_token trực tiếp
    if (response.access_token) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('auth_token', response.access_token);
        localStorage.removeItem('temp_2fa_token');
        localStorage.removeItem('admin_id');
      }
    }
    
    return response;
  }

  // Verify 2FA - bước 2 (khi login)
  async verify2FA(credentials: Verify2FACredentials): Promise<string> {
    // Sử dụng endpoint từ backend - không cần Bearer token
    const response = await apiClient.post<{ access_token: string }>('/super-admin/auth/verify-2fa-login', {
      adminId: credentials.adminId,
      token: credentials.token,
    });
    
    if (typeof window !== 'undefined' && response.access_token) {
      localStorage.setItem('auth_token', response.access_token);
      localStorage.removeItem('temp_2fa_token');
      localStorage.removeItem('admin_id');
    }
    
    return response.access_token;
  }

  // Setup 2FA - Lấy secret và QR code (cần Bearer token)
  async setup2FA(password: string): Promise<Setup2FAResponse> {
    return await apiClient.post<Setup2FAResponse>('/super-admin/auth/2fa/setup', {
      password,
    });
  }

  // Enable 2FA - Kích hoạt 2FA sau khi setup (cần Bearer token)
  async enable2FA(token: string): Promise<{ success: boolean; message: string }> {
    return await apiClient.post<{ success: boolean; message: string }>('/super-admin/auth/2fa/enable', {
      token,
    });
  }

  // Tắt 2FA (cần Bearer token)
  async disable2FA(password: string): Promise<{ success: boolean; message: string }> {
    return await apiClient.post<{ success: boolean; message: string }>('/super-admin/auth/2fa/disable', {
      password,
    });
  }

  // Kiểm tra trạng thái 2FA (cần Bearer token)
  async check2FAStatus(): Promise<{ enabled: boolean }> {
    try {
      return await apiClient.get<{ enabled: boolean }>('/super-admin/auth/2fa/status');
    } catch (error) {
      // Nếu endpoint không tồn tại, trả về false
      return { enabled: false };
    }
  }

  // Lấy adminId cho 2FA (từ login response)
  getAdminId(): number | null {
    if (typeof window === 'undefined') return null;
    const adminId = localStorage.getItem('admin_id');
    return adminId ? parseInt(adminId) : null;
  }

  // Lấy temp token cho 2FA (để tương thích)
  getTemp2FAToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('temp_2fa_token');
  }

  // Đăng xuất
  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      localStorage.removeItem('temp_2fa_token');
      localStorage.removeItem('admin_id');
      localStorage.removeItem('user');
    }
  }

  // Kiểm tra đã đăng nhập chưa
  isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    return !!localStorage.getItem('auth_token');
  }

  // Lấy token
  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('auth_token');
  }
}

// Export instance để sử dụng
export const authService = new AuthService();

