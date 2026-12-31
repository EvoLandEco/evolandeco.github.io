"use client";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

const AtlasNavigation = createContext({ arriving: false, open: (_event: MouseEvent<HTMLAnchorElement>) => {} });
export const useAtlasNavigation = () => useContext(AtlasNavigation);

export function AtlasNavigationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const committed = useRef<(() => void) | null>(null);
  const [arriving, setArriving] = useState(false);
  useLayoutEffect(() => {
    if (!committed.current) return;
    const resolve = committed.current;
    committed.current = null;
    resolve();
  }, [path]);
  useEffect(() => () => committed.current?.(), []);
  function open(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = new URL(event.currentTarget.href).pathname;
    if (!/^\/atlas\/?$/.test(target) || path.startsWith("/atlas")) return;
    event.preventDefault();
    if (arriving) return;
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(target);
      return;
    }
    setArriving(true);
    document.documentElement.dataset.atlasTransition = "active";
    const transition = document.startViewTransition(() => new Promise<void>((resolve) => {
      committed.current = resolve;
      router.push(target);
    }));
    const finish = () => {
      delete document.documentElement.dataset.atlasTransition;
      setArriving(false);
    };
    void transition.finished.then(finish, finish);
  }
  return <AtlasNavigation.Provider value={{ arriving, open }}>{children}</AtlasNavigation.Provider>;
}
