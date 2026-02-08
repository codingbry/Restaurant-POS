// components/Layout.tsx
import React, { useState } from 'react';
import { useAppStore } from '../store';
import { UserRole } from '../types';
import Button from './Button';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { currentUser, currentView, navigateTo, logout } = useAppStore();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  if (!currentUser) {
    // Should not happen if App.tsx properly redirects to Auth, but as a safeguard.
    return <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-darkbg text-darktext">Loading user or not authenticated...</div>;
  }

  const roleBasedNavigation = (role: UserRole) => {
    switch (role) {
      case UserRole.ADMIN:
      case UserRole.MANAGER:
        return [
          { name: 'Admin Dashboard', view: 'admin' },
          { name: 'Menu Management', view: 'menu-management' },
          { name: 'Inventory', view: 'inventory' },
          { name: 'Table Management', view: 'table-management' },
          { name: 'Reports', view: 'reports' },
          { name: 'Employees', view: 'employees' },
        ];
      case UserRole.SERVER:
      case UserRole.CASHIER:
        return [
          { name: 'POS (Orders)', view: 'pos' },
          { name: 'Table Management', view: 'table-management' },
        ];
      case UserRole.KITCHEN:
      case UserRole.BARTENDER:
        return [{ name: 'KDS', view: 'kds' }];
      case UserRole.CUSTOMER:
        return [{ name: 'Kiosk Ordering', view: 'kiosk' }];
      default:
        return [];
    }
  };

  const navigationItems = roleBasedNavigation(currentUser.role);

  const isActive = (view: string) => view === currentView ? 'bg-primary text-white' : 'text-gray-700 hover:bg-gray-200 dark:text-darktext dark:hover:bg-gray-700';

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-darkbg">
      {/* Sidebar for larger screens */}
      <div className={`hidden md:flex flex-col w-64 bg-white dark:bg-gray-800 shadow-md transition-all duration-300 ease-in-out`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800 dark:text-darktext">POS Dashboard</h1>
        </div>
        <nav className="flex-1 p-4">
          <ul>
            {navigationItems.map((item) => (
              <li key={item.view} className="mb-2">
                <a
                  href="#"
                  onClick={() => navigateTo(item.view)}
                  className={`block p-2 rounded-lg ${isActive(item.view)}`}
                >
                  {item.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Logged in as:</p>
          <p className="font-semibold text-gray-800 dark:text-darktext">{currentUser.name} ({currentUser.role})</p>
          <Button variant="outline" size="sm" className="mt-4 w-full" onClick={logout}>
            Logout
          </Button>
        </div>
      </div>

      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white dark:bg-gray-800 shadow-md sticky top-0 z-40 w-full">
        <h1 className="text-xl font-bold text-gray-800 dark:text-darktext">POS</h1>
        <Button onClick={() => setIsSidebarOpen(!isSidebarOpen)} variant="ghost" className="text-gray-800 dark:text-darktext">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
        </Button>
      </div>

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 bg-gray-900 bg-opacity-75 md:hidden" onClick={() => setIsSidebarOpen(false)}></div>
      )}

      {/* Mobile Sidebar */}
      <div className={`fixed top-0 left-0 h-full w-64 bg-white dark:bg-gray-800 shadow-lg z-50 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:hidden transition-transform duration-300 ease-in-out`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800 dark:text-darktext">POS Dashboard</h1>
          <Button onClick={() => setIsSidebarOpen(false)} variant="ghost" className="text-gray-800 dark:text-darktext">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </Button>
        </div>
        <nav className="flex-1 p-4">
          <ul>
            {navigationItems.map((item) => (
              <li key={item.view} className="mb-2">
                <a
                  href="#"
                  onClick={() => { navigateTo(item.view); setIsSidebarOpen(false); }}
                  className={`block p-2 rounded-lg ${isActive(item.view)}`}
                >
                  {item.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Logged in as:</p>
          <p className="font-semibold text-gray-800 dark:text-darktext">{currentUser.name} ({currentUser.role})</p>
          <Button variant="outline" size="sm" className="mt-4 w-full" onClick={logout}>
            Logout
          </Button>
        </div>
      </div>

      {/* Main content area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* The children prop will be rendered here */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-darktext">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;