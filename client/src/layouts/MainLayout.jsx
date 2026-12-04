import { Outlet } from 'react-router-dom';
import Navbar from '@/components/Navbar';

const MainLayout = () => (
  <div className="flex min-h-dvh flex-col bg-[#EFF6FF] text-slate-900">
    <Navbar />
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Outlet />
    </main>
  </div>
);

export default MainLayout;
