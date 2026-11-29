import { createContext, useContext, useState } from 'react';
import * as authApi from '../api/auth';

const AuthContext = createContext(null);

// Which pages each role can open. Admin can open everything.
export const ROLE_ACCESS = {
  admin: ['dashboard', 'checkout', 'products', 'sales', 'purchases', 'users'],
  cashier: ['dashboard', 'checkout', 'sales'],
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => authApi.getSession());

  const login = async (username, password) => {
    const session = await authApi.login(username, password);
    setUser(session);
    return session;
  };

  const logout = () => {
    authApi.logout();
    setUser(null);
  };

  const can = (page) => Boolean(user && ROLE_ACCESS[user.role]?.includes(page));
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, login, logout, can, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
