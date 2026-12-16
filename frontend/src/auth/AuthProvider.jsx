import { useState } from "react";
import { AuthContext } from "./authContext.js";
import { login } from "../api/client.js";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const signIn = async (username, password) => {
    const found = await login(username, password);
    setUser(found);
    return found;
  };
  const signOut = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, signIn, signOut }}>{children}</AuthContext.Provider>
  );
}