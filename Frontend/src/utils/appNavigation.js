"use client";

// Technology: Next.js App Router (next/link, next/navigation) & Browser sessionStorage
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";

const ROUTE_STATE_PREFIX = "vb_route_state_";

// Stores route state payload in browser sessionStorage before Next.js navigation.
function saveRouteState(targetPath, state) {
  if (typeof window === "undefined") return;
  try {
    const cleanPath = String(targetPath || "/").split("?")[0];
    if (state) {
      sessionStorage.setItem(`${ROUTE_STATE_PREFIX}${cleanPath}`, JSON.stringify(state));
    } else {
      sessionStorage.removeItem(`${ROUTE_STATE_PREFIX}${cleanPath}`);
    }
  } catch {
    // Ignore storage errors
  }
}

// Reads route state passed from the previous page safely on the client.
function readRouteState(pathname) {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(`${ROUTE_STATE_PREFIX}${pathname}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// Technology: Next.js Navigation Hook (Replaces React Router useNavigate cleanly)
export function useNavigate() {
  const router = useRouter();

  return function navigate(to, options = {}) {
    if (typeof to === "number") {
      if (to < 0) router.back();
      return;
    }
    const target = String(to || "/");
    if (options.state !== undefined) {
      saveRouteState(target, options.state);
    } else {
      saveRouteState(target, null);
    }
    if (options.replace) {
      router.replace(target);
    } else {
      router.push(target);
    }
  };
}

// Technology: Next.js Navigation Hook (Provides pathname & passed route state)
export function useLocation() {
  const pathname = usePathname() || "/";
  const [state, setState] = useState(null);

  useEffect(() => {
    setState(readRouteState(pathname));
  }, [pathname]);

  return { pathname, state };
}

export { useParams };

// Technology: Next.js Link Wrapper with Active Route Highlighting
export function NavLink({ to, href, className, children, onClick, ...rest }) {
  const pathname = usePathname();
  const target = href || to || "/";
  const isActive = pathname === target;
  const resolvedClassName =
    typeof className === "function"
      ? className({ isActive })
      : [className, isActive ? "active" : ""].filter(Boolean).join(" ");

  return (
    <Link href={target} className={resolvedClassName} onClick={onClick} {...rest}>
      {children}
    </Link>
  );
}

// Technology: Next.js Client Redirect Component
export function Navigate({ to, replace = true }) {
  const router = useRouter();
  useEffect(() => {
    if (replace) {
      router.replace(to);
    } else {
      router.push(to);
    }
  }, [to, replace, router]);
  return null;
}

// React UI component (AppLink) rendering part of appNavigation.
export function AppLink({ to, href, ...props }) {
  return <Link href={href || to || "/"} {...props} />;
}

export { AppLink as Link };
