import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full text-center">
        <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-4">
          Super Admin Dashboard
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-300 mb-8">
          Hệ thống quản lý Super Admin
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/login"
            className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-lg font-medium text-lg transition-colors shadow-lg hover:shadow-xl"
          >
            Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
