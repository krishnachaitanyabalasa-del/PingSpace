import { Outlet } from 'react-router-dom';
import Navbar from '@/components/Navbar';

const MainLayout = () => (
  <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
    <Navbar />
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
      <Outlet />
    </main>
  </div>
);

export default MainLayout;
