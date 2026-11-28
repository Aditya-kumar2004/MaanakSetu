import { createContext, useContext } from "react";

export const SiteCtx = createContext(null);

export function useSite() {
  const c = useContext(SiteCtx);
  if (!c) throw new Error("useSite must be used inside SiteProvider");
  return c;
}
