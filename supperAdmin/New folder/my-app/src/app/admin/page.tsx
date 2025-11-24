'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { superAdminService } from '@/service/list_admin';
import { authService } from '@/service/auth.service';
import { Admin, AdminFormData } from '@/types/admin';

export default function AdminManagementPage() {
  const router = useRouter();
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [formData, setFormData] = useState<AdminFormData>({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'admin',
  });
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Kiểm tra authentication
  useEffect(() => {
    if (!authService.isAuthenticated()) {
      // Nếu có adminId nhưng chưa verify 2FA
      if (authService.getAdminId()) {
        router.push('/verify-2fa');
      } else {
        router.push('/login');
      }
      return;
    }
    fetchAdmins();

    // Listen for auth expired event
    const handleAuthExpired = () => {
      router.push('/login');
    };

    window.addEventListener('auth:expired', handleAuthExpired);

    return () => {
      window.removeEventListener('auth:expired', handleAuthExpired);
    };
  }, [router]);

  // Fetch danh sách admin
  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const adminList = await superAdminService.getListAdmin();
      setAdmins(adminList);
    } catch (err: any) {
      // Nếu lỗi 401, redirect đến login
      if (err.message?.includes('401') || err.message?.includes('Unauthorized')) {
        authService.logout();
        router.push('/login');
      } else {
        setError(err.message || 'Không thể tải danh sách admin');
      }
    } finally {
      setLoading(false);
    }
  };

  // Mở modal thêm mới
  const handleAddNew = () => {
    setEditingAdmin(null);
    setFormData({
      full_name: '',
      email: '',
      phone: '',
      password: '',
      role: 'admin',
    });
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  // Mở modal chỉnh sửa
  const handleEdit = (admin: Admin) => {
    setEditingAdmin(admin);
    setFormData({
      full_name: admin.name,
      email: admin.email,
      phone: admin.phone || '',
      password: '',
      role: admin.role,
    });
    setError('');
    setSuccess('');
    setIsModalOpen(true);
  };

  // Xử lý submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Kiểm tra token trước khi submit
    if (!authService.isAuthenticated()) {
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      setTimeout(() => {
        router.push('/login');
      }, 2000);
      return;
    }

    try {
      if (editingAdmin) {
        // Cập nhật admin - chỉ gửi các field có giá trị
        // Lưu ý: API có thể không cho phép update email, nên không gửi email khi edit
        const updateData: any = {};
        
        if (formData.full_name && formData.full_name.trim() !== '') {
          updateData.full_name = formData.full_name.trim();
        }
        // Không gửi email khi edit vì API không cho phép update email
        // if (formData.email && formData.email.trim() !== '') {
        //   updateData.email = formData.email.trim();
        // }
        if (formData.phone && formData.phone.trim() !== '') {
          updateData.phone = formData.phone.trim();
        }
        if (formData.role) {
          updateData.role = formData.role;
        }
        
        // Chỉ thêm password nếu có thay đổi
        if (formData.password && formData.password.trim() !== '') {
          updateData.password = formData.password.trim();
        }

        const updatedAdmin = await superAdminService.updateAdmin(editingAdmin.id, updateData);
        
        // Kiểm tra xem email có được cập nhật không
        if (updateData.email && updatedAdmin.email !== updateData.email) {
          setError(`Cập nhật thành công nhưng email không thay đổi. Email hiện tại: ${updatedAdmin.email}. Có thể API không cho phép thay đổi email.`);
        } else {
          setSuccess('Cập nhật admin thành công!');
        }
        setIsModalOpen(false);
        
        // Đợi một chút để server xử lý xong rồi mới fetch lại
        setTimeout(() => {
          fetchAdmins();
        }, 500);
      } else {
        // Tạo admin mới
        if (!formData.password) {
          setError('Vui lòng nhập mật khẩu');
          return;
        }
        await superAdminService.createAdmin(formData);
        setSuccess('Thêm admin thành công!');
        setIsModalOpen(false);
        
        // Đợi một chút để server xử lý xong rồi mới fetch lại
        setTimeout(() => {
          fetchAdmins();
        }, 500);
      }
      
      // Clear success message sau 3 giây
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      // Xử lý lỗi 401
      if (err.message?.includes('401') || err.message?.includes('Unauthorized')) {
        setError('Phiên đăng nhập đã hết hạn. Đang chuyển đến trang đăng nhập...');
        setTimeout(() => {
          authService.logout();
          router.push('/login');
        }, 2000);
      } else {
        setError(err.message || 'Có lỗi xảy ra');
      }
    }
  };

  // Xóa admin
  const handleDelete = async (id: number) => {
    if (!confirm('Bạn có chắc chắn muốn xóa admin này?')) {
      return;
    }

    try {
      await superAdminService.deleteAdmin(id);
      setSuccess('Xóa admin thành công!');
      fetchAdmins();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Không thể xóa admin');
    }
  };

  // Toggle trạng thái admin
  const handleToggleStatus = async (admin: Admin) => {
    try {
      const newIsActive = admin.status === 'active' ? 0 : 1;
      await superAdminService.toggleAdminStatus(admin.id, newIsActive);
      setSuccess(`Đã ${newIsActive === 1 ? 'kích hoạt' : 'vô hiệu hóa'} admin thành công!`);
      fetchAdmins();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'Không thể thay đổi trạng thái');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-900">Quản lý Super Admin</h1>
          <div className="flex gap-3">
            <button
              onClick={() => {
                authService.logout();
                router.push('/login');
              }}
              className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-lg font-medium transition-colors"
            >
              Đăng xuất
            </button>
            <button
              onClick={handleAddNew}
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg font-medium transition-colors"
            >
              + Thêm Admin
            </button>
          </div>
        </div>

        {/* Success/Error Messages */}
        {success && (
          <div className="mb-4 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg">
            {success}
          </div>
        )}
        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-500">Đang tải...</div>
          ) : admins.length === 0 ? (
            <div className="p-8 text-center text-gray-500">Chưa có admin nào</div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tên
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Số điện thoại
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vai trò
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {admins.map((admin) => (
                  <tr key={admin.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {admin.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {admin.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {admin.phone || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {admin.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          admin.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {admin.status === 'active' ? 'Hoạt động' : 'Vô hiệu hóa'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleToggleStatus(admin)}
                          className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                            admin.status === 'active'
                              ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                              : 'bg-green-100 text-green-800 hover:bg-green-200'
                          }`}
                        >
                          {admin.status === 'active' ? 'Tắt' : 'Bật'}
                        </button>
                        <button
                          onClick={() => handleEdit(admin)}
                          className="px-3 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors"
                        >
                          Sửa
                        </button>
                        <button
                          onClick={() => handleDelete(admin.id)}
                          className="px-3 py-1 rounded text-xs font-medium bg-red-100 text-red-800 hover:bg-red-200 transition-colors"
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                {editingAdmin ? 'Chỉnh sửa Admin' : 'Thêm Admin Mới'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-black bg-white"
                    placeholder="Nhập tên admin"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email <span className="text-red-500">*</span>
                    {editingAdmin && (
                      <span className="text-xs text-gray-500 ml-2">(Không thể thay đổi email)</span>
                    )}
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    disabled={!!editingAdmin}
                    className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-black ${
                      editingAdmin ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                    }`}
                    placeholder="Nhập email"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-black bg-white"
                    placeholder="Nhập số điện thoại"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vai trò <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-black bg-white"
                  >
                    <option value="admin">Admin</option>
                
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Mật khẩu {!editingAdmin && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="password"
                    required={!editingAdmin}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-black bg-white"
                    placeholder={editingAdmin ? 'Để trống nếu không đổi mật khẩu' : 'Nhập mật khẩu'}
                  />
                  {editingAdmin && (
                    <p className="text-xs text-gray-500 mt-1">
                      Để trống nếu không muốn thay đổi mật khẩu
                    </p>
                  )}
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors"
                  >
                    {editingAdmin ? 'Cập nhật' : 'Thêm mới'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

