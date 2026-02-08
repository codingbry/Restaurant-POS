// components/Auth.tsx
import React, { useState } from 'react';
import { useAppStore } from '../store';
import { UserRole } from '../types';
import { USER_ROLES } from '../constants';
import Button from './Button';
import Select from './Select';

const Auth: React.FC = () => {
  const login = useAppStore((state) => state.login);
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.SERVER);

  const handleLogin = () => {
    // In a real app, you'd have actual authentication here.
    // For this example, we're just "logging in" by setting a role.
    const mockUser = {
      id: 'user-123',
      name: `Mock ${selectedRole} User`,
      role: selectedRole,
    };
    login(mockUser);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-primary to-secondary dark:from-darkbg dark:to-gray-800">
      <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-2xl w-full max-w-md">
        <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-darktext mb-6">
          Welcome to POS
        </h2>
        <div className="mb-6">
          <Select
            id="role-select"
            label="Select Your Role"
            options={USER_ROLES.map(r => ({ value: r.value, label: r.label }))}
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value as UserRole)}
            className="w-full"
          />
        </div>
        <Button onClick={handleLogin} className="w-full py-3" size="lg">
          Log In
        </Button>
        <p className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
          This is a mock login for demonstration purposes.
        </p>
      </div>
    </div>
  );
};

export default Auth;