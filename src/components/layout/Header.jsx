import { Link } from "react-router-dom";
import { Icon } from "@iconify/react";
import { useAuth } from "../../contexts/AuthContext";
import { ROUTES } from "../../constants/routes";
import { useTheme } from "../../hooks/useTheme";
import { useEffect, useRef, useState } from "react";
import UserAvatar from "../ui/UserAvatar";

export default function Header({ onMenuClick, isCollapsed, noOffset = false }) {
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const headerOffset = noOffset
    ? "ltr:ml-0 rtl:mr-0"
    : isCollapsed
      ? "ltr:ml-[72px] rtl:mr-[72px]"
      : "ltr:ml-[248px] rtl:mr-[248px]";

  return (
    <div className="z-[9]" id="app_header">
      <div
        className={`app-header z-[999] bg-white dark:bg-slate-800 shadow-sm dark:shadow-slate-700 transition-all duration-150 ${headerOffset}`}
      >
        <div className="flex justify-between items-center h-full">
          <div className="flex items-center md:space-x-4 space-x-2 xl:space-x-0 rtl:space-x-reverse vertical-box">
            <Link
              to={ROUTES.DASHBOARD}
              className="mobile-logo xl:hidden inline-block"
            >
              <img
                src="/assets/images/logo/logo-c.svg"
                className="black_logo"
                alt="logo"
              />
              <img
                src="/assets/images/logo/logo-c-white.svg"
                className="white_logo"
                alt="logo"
              />
            </Link>

            <button
              type="button"
              className="smallDeviceMenuController hidden md:inline-block xl:hidden"
              onClick={onMenuClick}
            >
              <Icon
                className="leading-none bg-transparent relative text-xl top-[2px] text-slate-900 dark:text-white"
                icon="heroicons-outline:menu-alt-3"
              />
            </button>

            <button
              type="button"
              className="flex items-center xl:text-sm text-lg xl:text-slate-400 text-slate-800 dark:text-slate-300 px-1 rtl:space-x-reverse"
            >
              <Icon icon="heroicons-outline:search" />
              <span className="xl:inline-block hidden ml-3">Search...</span>
            </button>
          </div>

          <div className="nav-tools flex items-center lg:space-x-5 space-x-3 rtl:space-x-reverse leading-0">
            <div>
              <button
                type="button"
                id="themeMood"
                onClick={toggleTheme}
                className="h-[28px] w-[28px] lg:h-[32px] lg:w-[32px] bg-slate-50 dark:bg-slate-900 dark:text-white text-slate-900 cursor-pointer rounded-full text-[20px] flex flex-col items-center justify-center"
                title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              >
                {isDark ? (
                  <Icon
                    className="text-slate-800 dark:text-white text-xl"
                    icon="line-md:sunny-outline-to-moon-alt-loop-transition"
                  />
                ) : (
                  <Icon
                    className="text-slate-800 dark:text-white text-xl"
                    icon="line-md:moon-filled-to-sunny-filled-loop-transition"
                  />
                )}
              </button>
            </div>

            <div className="md:block hidden w-full relative" ref={profileRef}>
              <button
                type="button"
                className="text-slate-800 dark:text-white focus:ring-0 focus:outline-none font-medium rounded-lg text-sm text-center inline-flex items-center"
                onClick={() => setProfileOpen((prev) => !prev)}
              >
                <div className="lg:h-8 lg:w-8 h-7 w-7 rounded-full flex-none ltr:mr-[10px] rtl:ml-[10px] overflow-hidden">
                  <UserAvatar
                    src={user?.avatar_url}
                    name={user?.name || "User"}
                    size="md"
                    className="header-user-avatar"
                  />
                </div>
                <span className="flex-none text-slate-600 dark:text-white text-sm font-normal items-center lg:flex hidden overflow-hidden text-ellipsis whitespace-nowrap">
                  {user?.name}
                </span>
                <svg
                  className="w-[16px] h-[16px] dark:text-white hidden lg:inline-block text-base inline-block ml-[10px] rtl:mr-[10px]"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 z-10 bg-white divide-y divide-slate-100 shadow w-44 dark:bg-slate-800 border dark:border-slate-700 rounded-md overflow-hidden">
                  <ul className="py-1 text-sm text-slate-800 dark:text-slate-200">
                    <li>
                      <Link
                        to={ROUTES.DASHBOARD}
                        className="block px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-600 dark:hover:text-white font-inter text-sm text-slate-600 dark:text-white font-normal"
                        onClick={() => setProfileOpen(false)}
                      >
                        <Icon
                          icon="heroicons-outline:user"
                          className="relative top-[2px] text-lg ltr:mr-1 rtl:ml-1 inline"
                        />
                        <span className="font-Inter">Dashboard</span>
                      </Link>
                    </li>
                    <li>
                      <button
                        type="button"
                        className="w-full text-left block px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-600 dark:hover:text-white font-inter text-sm text-slate-600 dark:text-white font-normal"
                        onClick={async () => {
                          setProfileOpen(false);
                          await logout();
                        }}
                      >
                        <Icon
                          icon="heroicons-outline:login"
                          className="relative top-[2px] text-lg ltr:mr-1 rtl:ml-1 inline"
                        />
                        <span className="font-Inter">Logout</span>
                      </button>
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <button
              type="button"
              className="smallDeviceMenuController md:hidden block leading-0"
              onClick={onMenuClick}
            >
              <Icon
                className="cursor-pointer text-slate-900 dark:text-white text-2xl"
                icon="heroicons-outline:menu-alt-3"
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
