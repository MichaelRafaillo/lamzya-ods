import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import Header from "../components/layout/Header";
import Sidebar from "../components/layout/Sidebar";
import { useSidebarLayout, useTheme } from "../hooks/useTheme";

export default function AppLayout() {
  const {
    sidebarType,
    isCollapsed,
    toggleCollapsed,
    mobileOpen,
    openMobile,
    closeMobile,
    isDesktop,
    isSidebarHidden,
  } = useSidebarLayout();

  // Ensure theme class is applied on layout mount
  useTheme();

  useEffect(() => {
    document.body.className = "font-inter dashcode-app";
    document.body.id = "body_class";
  }, []);

  const contentOffset = !isDesktop
    ? "ltr:ml-0 rtl:mr-0"
    : isCollapsed
      ? "ltr:ml-[72px] rtl:mr-[72px]"
      : "ltr:ml-[248px] rtl:mr-[248px]";

  return (
    <main className={`app-wrapper ${sidebarType}`}>
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={closeMobile}
        isCollapsed={isCollapsed}
        onToggleCollapse={toggleCollapsed}
        isSidebarHidden={isSidebarHidden}
        isDesktop={isDesktop}
      />

      <div className="flex flex-col justify-between min-h-screen">
        <div>
          <Header
            onMenuClick={openMobile}
            isCollapsed={isCollapsed}
            noOffset={!isDesktop}
          />

          <div
            className={`content-wrapper transition-all duration-150 ${contentOffset}`}
            id="content_wrapper"
          >
            <div className="page-content">
              <div
                className="transition-all duration-150 container-fluid"
                id="page_layout"
              >
                <div id="content_layout">
                  <Outlet />
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer className="md:block hidden" id="footer">
          <div
            className={`site-footer px-6 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-300 py-4 transition-all duration-150 ${contentOffset}`}
          >
            <div className="text-sm text-center md:text-start">
              COPYRIGHT © {new Date().getFullYear()} LAMZYA ODS, All rights
              Reserved
            </div>
          </div>
        </footer>
      </div>
    </main>
  );
}
