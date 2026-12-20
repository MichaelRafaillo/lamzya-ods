import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '../contexts/AuthContext'
import { ConfirmProvider } from '../contexts/ConfirmContext'
import { ToastProvider } from '../contexts/ToastContext'
import ProtectedRoute from './ProtectedRoute'
import { DriverRoute, HomeRedirect, StaffRoute } from './RoleRoutes'
import AppLayout from '../layouts/AppLayout'
import DriverLayout from '../layouts/DriverLayout'
import LoginPage from '../pages/auth/LoginPage'
import DriverRunPage from '../pages/driver/DriverRunPage'
import DashboardPage from '../pages/dashboard/DashboardPage'
import AnalyticsPage from '../pages/analytics/AnalyticsPage'
import ReportsIndexPage from '../pages/analytics/ReportsIndexPage'
import ReportDetailPage from '../pages/analytics/ReportDetailPage'
import UsersIndexPage from '../pages/users/UsersIndexPage'
import UsersShowPage from '../pages/users/UsersShowPage'
import UsersEditPage from '../pages/users/UsersEditPage'
import UsersCreatePage from '../pages/users/UsersCreatePage'
import CollectionsIndexPage from '../pages/collections/CollectionsIndexPage'
import CollectionsCreatePage from '../pages/collections/CollectionsCreatePage'
import CollectionsEditPage from '../pages/collections/CollectionsEditPage'
import CustomersIndexPage from '../pages/customers/CustomersIndexPage'
import CustomersCreatePage from '../pages/customers/CustomersCreatePage'
import CustomersEditPage from '../pages/customers/CustomersEditPage'
import CustomersShowPage from '../pages/customers/CustomersShowPage'
import SegmentsIndexPage from '../pages/segments/SegmentsIndexPage'
import SegmentsCreatePage from '../pages/segments/SegmentsCreatePage'
import SegmentsEditPage from '../pages/segments/SegmentsEditPage'
import SegmentsShowPage from '../pages/segments/SegmentsShowPage'
import OrdersIndexPage from '../pages/orders/OrdersIndexPage'
import OrdersCreatePage from '../pages/orders/OrdersCreatePage'
import OrdersDailyAssignmentsPage from '../pages/orders/OrdersDailyAssignmentsPage'
import OrdersShowPage from '../pages/orders/OrdersShowPage'
import AbandonedCheckoutsIndexPage from '../pages/abandoned-checkouts/AbandonedCheckoutsIndexPage'
import AbandonedCheckoutsShowPage from '../pages/abandoned-checkouts/AbandonedCheckoutsShowPage'
import InventoriesIndexPage from '../pages/inventories/InventoriesIndexPage'
import InventoriesCreatePage from '../pages/inventories/InventoriesCreatePage'
import InventoriesEditPage from '../pages/inventories/InventoriesEditPage'
import InventoriesShowPage from '../pages/inventories/InventoriesShowPage'
import InventoryTransfersIndexPage from '../pages/inventory-transfers/InventoryTransfersIndexPage'
import InventoryTransfersCreatePage from '../pages/inventory-transfers/InventoryTransfersCreatePage'
import InventoryTransfersEditPage from '../pages/inventory-transfers/InventoryTransfersEditPage'
import InventoryTransfersShowPage from '../pages/inventory-transfers/InventoryTransfersShowPage'
import InventoryPurchasesIndexPage from '../pages/inventory-purchases/InventoryPurchasesIndexPage'
import InventoryPurchasesCreatePage from '../pages/inventory-purchases/InventoryPurchasesCreatePage'
import InventoryPurchasesEditPage from '../pages/inventory-purchases/InventoryPurchasesEditPage'
import InventoryPurchasesShowPage from '../pages/inventory-purchases/InventoryPurchasesShowPage'
import ProductsIndexPage from '../pages/products/ProductsIndexPage'
import ProductsCreatePage from '../pages/products/ProductsCreatePage'
import ProductsEditPage from '../pages/products/ProductsEditPage'
import ProductsShowPage from '../pages/products/ProductsShowPage'
import ShippingRatesIndexPage from '../pages/shipping-rates/ShippingRatesIndexPage'
import ShippingRatesCreatePage from '../pages/shipping-rates/ShippingRatesCreatePage'
import ShippingRatesEditPage from '../pages/shipping-rates/ShippingRatesEditPage'
import DiscountsIndexPage from '../pages/discounts/DiscountsIndexPage'
import DiscountsCreatePage from '../pages/discounts/DiscountsCreatePage'
import DiscountsEditPage from '../pages/discounts/DiscountsEditPage'
import CmsPagesIndexPage from '../pages/cms/CmsPagesIndexPage'
import CmsPagesCreatePage from '../pages/cms/CmsPagesCreatePage'
import CmsPagesEditPage from '../pages/cms/CmsPagesEditPage'
import CmsPagesCustomizePage from '../pages/cms/CmsPagesCustomizePage'
import AiSettingsPage from '../pages/settings/AiSettingsPage'
import AiUsagePage from '../pages/settings/AiUsagePage'
import AiAuditLogsPage from '../pages/settings/AiAuditLogsPage'
import AssistantPage from '../pages/assistant/AssistantPage'
import RolesIndexPage from '../pages/roles/RolesIndexPage'
import RoleFormPage from '../pages/roles/RoleFormPage'
import RbacAuditPage from '../pages/roles/RbacAuditPage'
import SalesChannelsHubPage from '../pages/settings/SalesChannelsHubPage'
import SalesChannelDetailPage from '../pages/settings/SalesChannelDetailPage'
import SalesChannelOAuthCallbackPage from '../pages/settings/SalesChannelOAuthCallbackPage'
import { ROUTES } from '../constants/routes'

export default function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <ConfirmProvider>
            <Routes>
              <Route path={ROUTES.LOGIN} element={<LoginPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<DriverRoute />}>
                  <Route element={<DriverLayout />}>
                    <Route path={ROUTES.DRIVER_RUN} element={<DriverRunPage />} />
                  </Route>
                </Route>

                <Route element={<StaffRoute />}>
                  {/* Full-screen theme editor (no admin chrome) */}
                  <Route path="/cms-pages/:id/customize" element={<CmsPagesCustomizePage />} />

                  <Route element={<AppLayout />}>
                    <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
                    <Route path={ROUTES.ANALYTICS} element={<AnalyticsPage />} />
                    <Route path={ROUTES.ANALYTICS_REPORTS} element={<ReportsIndexPage />} />
                    <Route path="/analytics/reports/:reportKey" element={<ReportDetailPage />} />
                    <Route path={ROUTES.USERS} element={<UsersIndexPage />} />
                    <Route path={ROUTES.USER_CREATE} element={<UsersCreatePage />} />
                    <Route path="/users/:id" element={<UsersShowPage />} />
                    <Route path="/users/:id/edit" element={<UsersEditPage />} />

                    <Route path={ROUTES.COLLECTIONS} element={<CollectionsIndexPage />} />
                    <Route path={ROUTES.COLLECTION_CREATE} element={<CollectionsCreatePage />} />
                    <Route path="/collections/:id/edit" element={<CollectionsEditPage />} />

                    <Route path={ROUTES.CUSTOMERS} element={<CustomersIndexPage />} />
                    <Route path={ROUTES.CUSTOMER_CREATE} element={<CustomersCreatePage />} />
                    <Route path="/customers/:id" element={<CustomersShowPage />} />
                    <Route path="/customers/:id/edit" element={<CustomersEditPage />} />

                    <Route path={ROUTES.SEGMENTS} element={<SegmentsIndexPage />} />
                    <Route path={ROUTES.SEGMENT_CREATE} element={<SegmentsCreatePage />} />
                    <Route path="/segments/:id" element={<SegmentsShowPage />} />
                    <Route path="/segments/:id/edit" element={<SegmentsEditPage />} />

                    <Route path={ROUTES.ORDERS} element={<OrdersIndexPage />} />
                    <Route path={ROUTES.ORDER_CREATE} element={<OrdersCreatePage />} />
                    <Route
                      path={ROUTES.ORDER_DAILY_ASSIGNMENTS}
                      element={<OrdersDailyAssignmentsPage />}
                    />
                    <Route path="/orders/:id" element={<OrdersShowPage />} />
                    <Route
                      path={ROUTES.ABANDONED_CHECKOUTS}
                      element={<AbandonedCheckoutsIndexPage />}
                    />
                    <Route
                      path="/abandoned-checkouts/:id"
                      element={<AbandonedCheckoutsShowPage />}
                    />

                    <Route path={ROUTES.INVENTORIES} element={<InventoriesIndexPage />} />
                    <Route path={ROUTES.INVENTORY_CREATE} element={<InventoriesCreatePage />} />
                    <Route path="/inventories/:id" element={<InventoriesShowPage />} />
                    <Route path="/inventories/:id/edit" element={<InventoriesEditPage />} />

                    <Route path={ROUTES.INVENTORY_TRANSFERS} element={<InventoryTransfersIndexPage />} />
                    <Route
                      path={ROUTES.INVENTORY_TRANSFER_CREATE}
                      element={<InventoryTransfersCreatePage />}
                    />
                    <Route path="/inventory-transfers/:id" element={<InventoryTransfersShowPage />} />
                    <Route
                      path="/inventory-transfers/:id/edit"
                      element={<InventoryTransfersEditPage />}
                    />

                    <Route path={ROUTES.INVENTORY_PURCHASES} element={<InventoryPurchasesIndexPage />} />
                    <Route
                      path={ROUTES.INVENTORY_PURCHASE_CREATE}
                      element={<InventoryPurchasesCreatePage />}
                    />
                    <Route path="/inventory-purchases/:id" element={<InventoryPurchasesShowPage />} />
                    <Route
                      path="/inventory-purchases/:id/edit"
                      element={<InventoryPurchasesEditPage />}
                    />

                    <Route path={ROUTES.PRODUCTS} element={<ProductsIndexPage />} />
                    <Route path={ROUTES.PRODUCT_CREATE} element={<ProductsCreatePage />} />
                    <Route path="/products/:id" element={<ProductsShowPage />} />
                    <Route path="/products/:id/edit" element={<ProductsEditPage />} />

                    <Route path={ROUTES.SHIPPING_RATES} element={<ShippingRatesIndexPage />} />
                    <Route path={ROUTES.SHIPPING_RATE_CREATE} element={<ShippingRatesCreatePage />} />
                    <Route path="/shipping-rates/:id/edit" element={<ShippingRatesEditPage />} />

                    <Route path={ROUTES.DISCOUNTS} element={<DiscountsIndexPage />} />
                    <Route path={ROUTES.DISCOUNT_CREATE} element={<DiscountsCreatePage />} />
                    <Route path="/discounts/:id/edit" element={<DiscountsEditPage />} />

                    <Route path={ROUTES.CMS_PAGES} element={<CmsPagesIndexPage />} />
                    <Route path={ROUTES.CMS_PAGE_CREATE} element={<CmsPagesCreatePage />} />
                    <Route path="/cms-pages/:id/edit" element={<CmsPagesEditPage />} />

                    <Route path={ROUTES.ASSISTANT} element={<AssistantPage />} />
                    <Route path={ROUTES.ROLES} element={<RolesIndexPage />} />
                    <Route path={ROUTES.ROLE_CREATE} element={<RoleFormPage />} />
                    <Route path="/settings/roles/:id/edit" element={<RoleFormPage />} />
                    <Route path={ROUTES.RBAC_AUDIT} element={<RbacAuditPage />} />
                    <Route path={ROUTES.AI_SETTINGS} element={<AiSettingsPage />} />
                    <Route path={ROUTES.AI_USAGE} element={<AiUsagePage />} />
                    <Route path={ROUTES.AI_AUDIT_LOGS} element={<AiAuditLogsPage />} />

                    <Route path={ROUTES.SALES_CHANNELS} element={<SalesChannelsHubPage />} />
                    <Route
                      path="/settings/sales-channels/:providerKey"
                      element={<SalesChannelDetailPage />}
                    />
                  </Route>
                </Route>
              </Route>

              {/* OAuth callback — outside AppLayout (backend redirects here) */}
              <Route element={<ProtectedRoute />}>
                <Route element={<StaffRoute />}>
                  <Route element={<AppLayout />}>
                    <Route
                      path="/sales-channels/:providerKey/oauth-callback"
                      element={<SalesChannelOAuthCallbackPage />}
                    />
                  </Route>
                </Route>
              </Route>

              <Route path="/" element={<HomeRedirect />} />
              <Route path="*" element={<HomeRedirect />} />
            </Routes>
          </ConfirmProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
