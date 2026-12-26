import { useEffect, useState } from "react";
import { AuthContext } from "./authContext.js";
import { getCurrentUser, login, logout } from "../api/client.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((res) => {
        if (!active) return;
        setUser(res?.authenticated ? res.user : null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const signIn = async (identifier, password) => {
    const found = await login(identifier, password);
    setUser(found);
    return found;
  };

  const signOut = async () => {
    try {
      await logout();
    } catch {
      // Clear local auth state even if the network call fails.
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
