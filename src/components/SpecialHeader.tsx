import React, { lazy, Suspense, useState, useEffect } from "react";
import {
  Video,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
// GlobalSearch pulls in the whole app catalog (useApps -> appsData, Supabase).
// It loads after first paint; the placeholder keeps the header from shifting.
const GlobalSearch = lazy(() => import("./GlobalSearch"));

// Only signed-in visitors see the avatar menu, so Clerk's UI loads on demand.
const HeaderUserButtonLazy = lazy(() => import("./HeaderUserButton"));
const UserButton: React.FC<{ appearance?: unknown }> = ({ appearance }) => (
  <Suspense fallback={<span aria-hidden="true" className="inline-block h-8 w-8 rounded-full bg-white/10" />}>
    <HeaderUserButtonLazy appearance={appearance} />
  </Suspense>
);

const SearchPlaceholder: React.FC<{ onWake?: () => void; onActivate?: () => void }> = ({ onWake, onActivate }) => (
  <button
    type="button"
    onPointerEnter={onWake}
    onFocus={onWake}
    onClick={onActivate ?? onWake}
    className="hidden md:flex items-center gap-2 bg-gray-800/50 hover:bg-gray-800 text-gray-300 px-4 py-2 rounded-lg border border-gray-700 transition-colors"
  >
    <span className="text-sm">Search...</span>
  </button>
);

/** Loads the search (and its catalog data) only once the page is idle or the
 *  visitor reaches for it, so it never competes with first paint. */
const DeferredSearch: React.FC = () => {
  const [ready, setReady] = useState(false);
  // True when the visitor asked for search (click or Cmd/Ctrl+K) before it
  // loaded: the dialog then opens as soon as it mounts. Hover/focus only load.
  const [openIntent, setOpenIntent] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpenIntent(true);
        setReady(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    // "Idle" fires almost immediately after load, which would still pull the
    // catalog chunk during the first seconds. Wait first, then use idle time.
    let idleId = 0;
    const t = window.setTimeout(() => {
      if (w.requestIdleCallback) idleId = w.requestIdleCallback(() => setReady(true), { timeout: 4000 });
      else setReady(true);
    }, 5000);
    return () => {
      window.clearTimeout(t);
      if (idleId) w.cancelIdleCallback?.(idleId);
    };
  }, []);
  const activate = () => {
    setOpenIntent(true);
    setReady(true);
  };
  if (!ready) return <SearchPlaceholder onWake={() => setReady(true)} onActivate={activate} />;
  return (
    <Suspense fallback={<SearchPlaceholder />}>
      <GlobalSearch openOnMount={openIntent} />
    </Suspense>
  );
};

const clerkAppearance = {
  variables: { colorPrimary: "#6366f1", borderRadius: "0.5rem" },
};

interface SpecialHeaderProps {
  topOffset?: number;
}

const SpecialHeader: React.FC<SpecialHeaderProps> = ({ topOffset = 0 }) => {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 10) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);



  return (
    <header
      className={`shell-slide-down fixed left-0 right-0 z-40 py-3 ${isScrolled ? "bg-black/90 backdrop-blur-md" : "bg-transparent"}`}
      style={{ top: `${topOffset}px` }}
    >
      <div className="container mx-auto px-4 md:px-8 flex items-center justify-between">
        {/* Logo */}
        <div className="shell-fade-left">
          <Link to="/" className="flex items-center space-x-2 group">
            <div className="relative">
              <div
                className="shell-sway absolute inset-0 bg-primary-400 rounded-full blur-lg opacity-30 group-hover:opacity-60 transition-opacity"
              ></div>
              <Video className="h-8 w-8 text-white relative z-10" />
            </div>
            <div>
              <span className="text-xl font-bold text-white leading-none">
                VideoRemix.vip
              </span>
              <div className="text-xs text-primary-300">
                117 AI APPS · AI WORKFORCE
              </div>
            </div>
          </Link>
        </div>

        {/* Navigation Actions */}
        <div className="shell-fade-right hidden md:flex items-center space-x-3">
          <DeferredSearch />

          <Link
            to="/apps"
            className="text-white/80 hover:text-white px-3 py-2 text-sm font-medium"
          >
            Apps
          </Link>

          <Link
            to="/pricing"
            className="text-white/80 hover:text-white px-3 py-2 text-sm font-medium"
          >
            Pricing
          </Link>
          <Link
            to="/dashboard"
            className="text-white/80 hover:text-white px-3 py-2 text-sm font-medium"
          >
            Dashboard
          </Link>
          {/* The AI workforce section is otherwise unreachable: nothing
              in the product pointed at it. */}
          <Link
            to="/dashboard/mission-control"
            className="text-white/80 hover:text-white px-3 py-2 text-sm font-medium"
          >
            AI Workforce
          </Link>
          <Link
            to="/faq"
            className="text-white/80 hover:text-white px-3 py-2 text-sm font-medium"
          >
            FAQ
          </Link>

          {user ? (
            <div className="ml-3 flex items-center">
              <UserButton appearance={clerkAppearance} />
            </div>
          ) : (
            <div className="ml-3 flex items-center space-x-2">
              <Link
                to="/signin"
                className="text-white/80 hover:text-white px-3 py-2 text-sm font-medium"
              >
                Sign In
              </Link>
              <div className="transition-transform hover:scale-105 active:scale-95">
                <Link
                  to="/signup"
                  className="bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 px-4 py-2 rounded-full text-sm font-medium text-white inline-block"
                >
                  Sign Up
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden">
          <button
            className="text-white p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="shell-menu-open md:hidden bg-black">
          <div className="overflow-hidden">
            <div className="container mx-auto px-4 py-2 space-y-1">
              {/* Mobile Tools Dropdown */}
              <div>
                <Link
                  to="/apps"
                  className="flex justify-between items-center w-full text-white hover:bg-gray-800 px-3 py-2 rounded-md"
                  onClick={() => setMobileMenuOpen(false)} // Close mobile menu when navigating
                >
                  <span>Apps</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <Link
                to="/pricing"
                className="block text-white hover:bg-gray-800 px-3 py-2 rounded-md"
              >
                Pricing
              </Link>
              <Link
                to="/dashboard/mission-control"
                className="block text-white hover:bg-gray-800 px-3 py-2 rounded-md"
                onClick={() => setMobileMenuOpen(false)}
              >
                AI Workforce
              </Link>

              <Link
                to="/dashboard"
                className="block text-white hover:bg-gray-800 px-3 py-2 rounded-md"
              >
                Dashboard
              </Link>
              <Link
                to="/faq"
                className="block text-white hover:bg-gray-800 px-3 py-2 rounded-md"
              >
                FAQ
              </Link>

              {user ? (
                <div className="border-t border-gray-700 pt-2 mt-2 flex items-center gap-3">
                  <UserButton appearance={clerkAppearance} />
                </div>
              ) : (
                <div className="border-t border-gray-700 pt-2 mt-2 space-y-2">
                  <Link
                    to="/signin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-left text-white hover:bg-gray-800 px-3 py-2 rounded-md"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block w-full text-left text-white bg-primary-600 hover:bg-primary-700 px-3 py-2 rounded-md"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default SpecialHeader;
