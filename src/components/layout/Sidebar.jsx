import { NavLink, useLocation } from "react-router-dom";
import { Icon } from "@iconify/react";
import { ROUTES } from "../../constants/routes";
import {
  canManageUsers,
  canViewCatalog,
  canViewCustomers,
  canAccessStaffOrders,
  canManageInventory,
  canManageAiSettings,
  canViewAiUsage,
  canViewAiAudit,
  canUseAiChat,
  canViewAnalytics,
  canViewAbandonedCheckouts,
  canViewRoles,
  canViewSalesChannels,
} from "../../constants/roles";
import { useAuth } from "../../contexts/AuthContext";

export default function Sidebar({
  mobileOpen,
  onClose,
  isCollapsed,
  onToggleCollapse,
  isSidebarHidden,
  isDesktop,
}) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const rolesActive =
    pathname === ROUTES.ROLES ||
    pathname === ROUTES.ROLE_CREATE ||
    /^\/settings\/roles\/[^/]+\/edit$/.test(pathname);

  return (
    <div
      className={`sidebar-wrapper group ${isSidebarHidden ? "menu-hide" : ""}`}
    >
      <div
        id="bodyOverlay"
        className={`w-screen h-screen fixed top-0 bg-slate-900 bg-opacity-50 backdrop-blur-sm z-10 ${
          mobileOpen ? "block" : "hidden"
        }`}
        onClick={onClose}
      />

      <div className="logo-segment">
        <NavLink
          className="flex items-center"
          to={ROUTES.DASHBOARD}
          onClick={onClose}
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
          <span className="ltr:ml-3 rtl:mr-3 text-xl font-Inter font-bold text-slate-900 dark:text-white">
            LAMZYA ODS
          </span>
        </NavLink>

        <div
          id="sidebar_type"
          className="cursor-pointer text-slate-900 dark:text-white text-lg"
          style={{ display: isDesktop ? "block" : "none" }}
          onClick={onToggleCollapse}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <span className="sidebarDotIcon collapsed-icon cursor-pointer text-slate-900 dark:text-white text-2xl">
              <div className="h-4 w-4 border-[1.5px] border-slate-900 dark:border-slate-700 rounded-full transition-all duration-150" />
            </span>
          ) : (
            <span className="sidebarDotIcon extend-icon cursor-pointer text-slate-900 dark:text-white text-2xl">
              <div className="h-4 w-4 border-[1.5px] border-slate-900 dark:border-slate-700 rounded-full transition-all duration-150 ring-2 ring-inset ring-offset-4 ring-black-900 dark:ring-slate-400 bg-slate-900 dark:bg-slate-400 dark:ring-offset-slate-700" />
            </span>
          )}
        </div>

        <button
          type="button"
          className="sidebarCloseIcon text-2xl"
          style={{ display: isDesktop ? "none" : "inline-block" }}
          onClick={onClose}
        >
          <Icon
            className="text-slate-900 dark:text-slate-200"
            icon="clarity:window-close-line"
          />
        </button>
      </div>

      <div
        id="nav_shadow"
        className="nav_shadow h-[60px] absolute top-[80px] nav-shadow z-[1] w-full transition-all duration-200 pointer-events-none opacity-0"
      />

      <div
        className="sidebar-menus bg-white dark:bg-slate-800 py-2 px-4 h-[calc(100%-80px)] overflow-y-auto z-50"
        id="sidebar_menus"
      >
        <ul className="sidebar-menu">
          <li className="sidebar-menu-title">MENU</li>
          <li>
            <NavLink
              to={ROUTES.DASHBOARD}
              className={({ isActive }) =>
                `navItem ${isActive ? "active" : ""}`
              }
              onClick={onClose}
            >
              <span className="flex items-center">
                <Icon className="nav-icon" icon="heroicons-outline:home" />
                <span>Dashboard</span>
              </span>
            </NavLink>
          </li>
          {canUseAiChat(user) && (
          <li>
            <NavLink
              to={ROUTES.ASSISTANT}
              className={({ isActive }) =>
                `navItem ${isActive ? "active" : ""}`
              }
              onClick={onClose}
            >
              <span className="flex items-center">
                <Icon className="nav-icon" icon="heroicons-outline:bolt" />
                <span>Zyra</span>
              </span>
            </NavLink>
          </li>
          )}
          {canViewAnalytics(user) && (
          <li>
            <NavLink
              to={ROUTES.ANALYTICS}
              end
              className={({ isActive }) =>
                `navItem ${isActive ? "active" : ""}`
              }
              onClick={onClose}
            >
              <span className="flex items-center">
                <Icon className="nav-icon" icon="heroicons-outline:chart-bar" />
                <span>Analytics</span>
              </span>
            </NavLink>
            <ul className="sidebar-submenu">
              <li>
                <NavLink
                  to={ROUTES.ANALYTICS_REPORTS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span>Reports</span>
                </NavLink>
              </li>
            </ul>
          </li>
          )}

          {canManageUsers(user) && (
            <>
              <li className="sidebar-menu-title">MANAGEMENT</li>
              <li>
                <NavLink
                  to={ROUTES.USERS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon className="nav-icon" icon="heroicons-outline:users" />
                    <span>Users</span>
                  </span>
                </NavLink>
              </li>
            </>
          )}

          {canViewCustomers(user) || canAccessStaffOrders(user) ? (
            <>
              <li className="sidebar-menu-title">SALES</li>
              {canViewCustomers(user) && (
              <>
              <li>
                <NavLink
                  to={ROUTES.CUSTOMERS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:user-group"
                    />
                    <span>Customers</span>
                  </span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to={ROUTES.SEGMENTS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:funnel"
                    />
                    <span>Segments</span>
                  </span>
                </NavLink>
              </li>
              </>
              )}
              {canAccessStaffOrders(user) && (
              <>
              <li>
                <NavLink
                  to={ROUTES.ORDERS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  end
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:clipboard-document-list"
                    />
                    <span>Orders</span>
                  </span>
                </NavLink>
              </li>
              {canViewAbandonedCheckouts(user) && (
              <li>
                <NavLink
                  to={ROUTES.ABANDONED_CHECKOUTS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:shopping-cart"
                    />
                    <span>Abandoned checkouts</span>
                  </span>
                </NavLink>
              </li>
              )}
              <li>
                <NavLink
                  to={ROUTES.ORDER_DAILY_ASSIGNMENTS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:truck"
                    />
                    <span>Daily Assignments</span>
                  </span>
                </NavLink>
              </li>
              </>
              )}
            </>
          ) : null}

          {canViewCatalog(user) && (
            <>
              <li className="sidebar-menu-title">CATALOG</li>
              <li>
                <NavLink
                  to={ROUTES.COLLECTIONS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon className="nav-icon" icon="heroicons-outline:tag" />
                    <span>Collections</span>
                  </span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to={ROUTES.PRODUCTS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon className="nav-icon" icon="heroicons-outline:cube" />
                    <span>Products</span>
                  </span>
                </NavLink>
              </li>
            </>
          )}

          {canViewCatalog(user) && (
            <>
              <li className="sidebar-menu-title">STOREFRONT</li>
              <li>
                <NavLink
                  to={ROUTES.CMS_PAGES}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:document-text"
                    />
                    <span>Pages</span>
                  </span>
                </NavLink>
              </li>
            </>
          )}

          {canViewCatalog(user) && (
            <>
              <li className="sidebar-menu-title">SHIPPING &amp; PROMOTIONS</li>
              <li>
                <NavLink
                  to={ROUTES.SHIPPING_RATES}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon className="nav-icon" icon="heroicons-outline:truck" />
                    <span>Shipping Rates</span>
                  </span>
                </NavLink>
              </li>
              <li>
                <NavLink
                  to={ROUTES.DISCOUNTS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon className="nav-icon" icon="heroicons-outline:ticket" />
                    <span>Discounts</span>
                  </span>
                </NavLink>
              </li>
            </>
          )}

          {(canManageInventory(user) || canViewCatalog(user)) && (
            <>
              <li className="sidebar-menu-title">INVENTORY</li>
              <li>
                <NavLink
                  to={ROUTES.INVENTORIES}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:building-storefront"
                    />
                    <span>Locations</span>
                  </span>
                </NavLink>
              </li>
              {canManageInventory(user) && (
                <li>
                  <NavLink
                    to={ROUTES.INVENTORY_TRANSFERS}
                    className={({ isActive }) =>
                      `navItem ${isActive ? "active" : ""}`
                    }
                    onClick={onClose}
                  >
                    <span className="flex items-center">
                      <Icon
                        className="nav-icon"
                        icon="heroicons-outline:arrow-path"
                      />
                      <span>Transfers</span>
                    </span>
                  </NavLink>
                </li>
              )}
              {canManageInventory(user) && (
                <li>
                  <NavLink
                    to={ROUTES.INVENTORY_PURCHASES}
                    className={({ isActive }) =>
                      `navItem ${isActive ? "active" : ""}`
                    }
                    onClick={onClose}
                  >
                    <span className="flex items-center">
                      <Icon
                        className="nav-icon"
                        icon="heroicons-outline:truck"
                      />
                      <span>Purchases</span>
                    </span>
                  </NavLink>
                </li>
              )}
            </>
          )}

          {(canManageAiSettings(user) ||
            canViewAiUsage(user) ||
            canViewAiAudit(user) ||
            canViewRoles(user) ||
            canViewSalesChannels(user)) && (
            <>
              <li className="sidebar-menu-title">SETTINGS</li>
              {canViewSalesChannels(user) && (
                <li>
                  <NavLink
                    to={ROUTES.SALES_CHANNELS}
                    className={({ isActive }) =>
                      `navItem ${isActive ? "active" : ""}`
                    }
                    onClick={onClose}
                  >
                    <span className="flex items-center">
                      <Icon
                        className="nav-icon"
                        icon="heroicons-outline:megaphone"
                      />
                      <span>Sales channels</span>
                    </span>
                  </NavLink>
                </li>
              )}
              {canViewRoles(user) && (
                <>
                  <li>
                    <NavLink
                      to={ROUTES.ROLES}
                      className={() =>
                        `navItem ${rolesActive ? "active" : ""}`
                      }
                      onClick={onClose}
                    >
                      <span className="flex items-center">
                        <Icon
                          className="nav-icon"
                          icon="heroicons-outline:shield-check"
                        />
                        <span>Roles</span>
                      </span>
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      to={ROUTES.RBAC_AUDIT}
                      className={({ isActive }) =>
                        `navItem ${isActive ? "active" : ""}`
                      }
                      onClick={onClose}
                    >
                      <span className="flex items-center">
                        <Icon
                          className="nav-icon"
                          icon="heroicons-outline:clipboard-document-check"
                        />
                        <span>Access audit</span>
                      </span>
                    </NavLink>
                  </li>
                </>
              )}
              {canManageAiSettings(user) && (
              <li>
                <NavLink
                  to={ROUTES.AI_SETTINGS}
                  end
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:cog"
                    />
                    <span>AI / OpenAI</span>
                  </span>
                </NavLink>
              </li>
              )}
              {canViewAiUsage(user) && (
              <li>
                <NavLink
                  to={ROUTES.AI_USAGE}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:chart-bar"
                    />
                    <span>Zyra usage</span>
                  </span>
                </NavLink>
              </li>
              )}
              {canViewAiAudit(user) && (
              <li>
                <NavLink
                  to={ROUTES.AI_AUDIT_LOGS}
                  className={({ isActive }) =>
                    `navItem ${isActive ? "active" : ""}`
                  }
                  onClick={onClose}
                >
                  <span className="flex items-center">
                    <Icon
                      className="nav-icon"
                      icon="heroicons-outline:clipboard-document-list"
                    />
                    <span>Zyra audit</span>
                  </span>
                </NavLink>
              </li>
              )}
            </>
          )}
        </ul>
      </div>
    </div>
  );
}
