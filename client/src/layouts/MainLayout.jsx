import { Outlet } from 'react-router-dom';
import Navbar from '@/components/Navbar';

const MainLayout = () => (
  <div className="ps-auth-backdrop flex min-h-dvh flex-col text-slate-900 dark:text-slate-100">
    <Navbar />
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-10">
      <Outlet />
    </main>
  </div>
);

export default MainLayout;
