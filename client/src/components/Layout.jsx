import { useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { trackLocation } from "../lib/resume.js";
import { BookIcon } from "./Icons.jsx";
import UserMenu from "./UserMenu.jsx";

export default function Layout() {
  const location = useLocation();

  useEffect(() => {
    trackLocation(location.key);
  }, [location.key]);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand-link">
            <span className="brand-mark" aria-hidden="true">
              <BookIcon size={18} />
            </span>
            <span className="brand-name">Book Club Notes</span>
          </Link>
          <UserMenu />
        </div>
      </header>
      <Outlet />
    </div>
  );
}
