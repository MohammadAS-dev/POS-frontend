import { createContext, useContext, useEffect, useState } from 'react';
import * as authApi from '../api/auth';
import { onSessionEnded } from '../api/client';

const AuthContext = createContext(null);

// Which pages each role can open. Admin can open everything.
// This only decides what the website shows: the API checks the role again on every request.
export const ROLE_ACCESS = {
  admin: ['dashboard', 'checkout', 'products', 'sales', 'purchases', 'users'],
  cashier: ['dashboard', 'checkout', 'sales'],
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(authApi.currentUser);

  const logout = () => {
    authApi.logout();
    setUser(null);
  };

  // When the site opens with a saved login, check that it is still valid.
  useEffect(() => {
    onSessionEnded(logout);
    if (!authApi.currentUser()) return;
    authApi.refreshUser()
      .then((fresh) => fresh && setUser(fresh))
      .catch((err) => err.status === 403 && logout()); // the account was disabled
  }, []);

  const login = async (username, password) => {
    const loggedIn = await authApi.login(username, password);
    setUser(loggedIn);
    return loggedIn;
  };

  const updateProfile = async (changes) => {
    const updated = await authApi.updateProfile(changes);
    if (updated) setUser(updated);
  };

  const can = (page) => Boolean(user && ROLE_ACCESS[user.role]?.includes(page));
  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, login, logout, updateProfile, can, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
