// App.tsx
import React from 'react';
import { useAppStore } from './store';
import Auth from './components/Auth';
import Layout from './components/Layout';
import POSScreen from './views/POSScreen';
import KDSView from './views/KDSView';
import TableManagementView from './views/TableManagementView';
import KioskOrderView from './views/KioskOrderView';
import AdminDashboard from './views/AdminDashboard'; // For both Admin and Manager

const App: React.FC = () => {
  const { currentUser, currentView } = useAppStore();

  if (!currentUser) {
    return <Auth />;
  }

  // Simple client-side routing based on currentView state
  const renderView = () => {
    switch (currentView) {
      case 'pos':
        return <POSScreen />;
      case 'kds':
        return <KDSView />;
      case 'table-management':
        return <TableManagementView />;
      case 'kiosk':
        return <KioskOrderView />;
      case 'admin':
      case 'menu-management':
      case 'inventory':
      case 'reports':
      case 'employees': // All these will be handled within the AdminDashboard component for simplicity
        return <AdminDashboard />;
      default:
        return <div className="p-4 text-center text-gray-700 dark:text-gray-300">Welcome to your dashboard! Select a view from the sidebar.</div>;
    }
  };

  return (
    <Layout>
      {renderView()}
    </Layout>
  );
};

export default App;