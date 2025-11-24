'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '@/service/auth.service';

export default function Verify2FAPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tempToken, setTempToken] = useState<string | null>(null);

  useEffect(() => {
    // Kiểm tra có adminId không (từ login response)
    const adminId = typeof window !== 'undefined' ? localStorage.getItem('admin_id') : null;
    
    if (!adminId) {
      // Nếu không có adminId, redirect về login
      router.push('/login');
      return;
    }
    // Lưu adminId vào state để dùng khi verify
    setTempToken(adminId);
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!tempToken) {
      setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
      setTimeout(() => router.push('/login'), 2000);
      return;
    }

    try {
      const adminId = tempToken ? parseInt(tempToken) : null;
      if (!adminId) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        setTimeout(() => router.push('/login'), 2000);
        return;
      }

      await authService.verify2FA({
        adminId: adminId,
        token: code.replace(/\s/g, ''), // Remove spaces
      });
      
      // Verify thành công, redirect đến trang admin
      router.push('/admin');
    } catch (err: any) {
      setError(err.message || 'Mã xác thực không đúng. Vui lòng thử lại.');
      setCode(''); // Clear code để nhập lại
    } finally {
      setLoading(false);
    }
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Chỉ cho phép nhập số và tự động format
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(value);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-8">
        <div className="text-center mb-6">
          <div className="mx-auto w-16 h-16 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center mb-4">
            <svg
              className="w-8 h-8 text-purple-600 dark:text-purple-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Xác thực 2 lớp
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Nhập mã 6 chữ số từ ứng dụng xác thực của bạn
          </p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Mã xác thực <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={handleCodeChange}
              maxLength={6}
              className="w-full px-4 py-3 text-center text-2xl font-mono tracking-widest border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white text-black"
              placeholder="000000"
              autoFocus
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
              Mã 6 chữ số từ Google Authenticator hoặc ứng dụng tương tự
            </p>
          </div>

          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            {loading ? 'Đang xác thực...' : 'Xác thực'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              authService.logout();
              router.push('/login');
            }}
            className="text-sm text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400"
          >
            ← Quay lại đăng nhập
          </button>
        </div>
      </div>
    </div>
  );
}

