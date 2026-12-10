import { createContext, useContext } from "react";

export const AdminAuthContext = createContext({
  user: null,
  refreshUser: async () => {},
});

export function useAdminAuth() {
  return useContext(AdminAuthContext);
}
