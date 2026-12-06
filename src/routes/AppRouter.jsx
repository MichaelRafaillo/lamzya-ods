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
import UsersIndexPage from '../pages/users/UsersIndexPage'
import UsersShowPage from '../pages/users/UsersShowPage'
import UsersEditPage from '../pages/users/UsersEditPage'
import UsersCreatePage from '../pages/users/UsersCreatePage'
import CategoriesIndexPage from '../pages/categories/CategoriesIndexPage'
import CategoriesCreatePage from '../pages/categories/CategoriesCreatePage'
import CategoriesEditPage from '../pages/categories/CategoriesEditPage'
import CustomersIndexPage from '../pages/customers/CustomersIndexPage'
import CustomersCreatePage from '../pages/customers/CustomersCreatePage'
import CustomersEditPage from '../pages/customers/CustomersEditPage'
import CustomersShowPage from '../pages/customers/CustomersShowPage'
import OrdersIndexPage from '../pages/orders/OrdersIndexPage'
import OrdersCreatePage from '../pages/orders/OrdersCreatePage'
import OrdersDailyAssignmentsPage from '../pages/orders/OrdersDailyAssignmentsPage'
import OrdersShowPage from '../pages/orders/OrdersShowPage'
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
                  <Route element={<AppLayout />}>
                    <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
                    <Route path={ROUTES.USERS} element={<UsersIndexPage />} />
                    <Route path={ROUTES.USER_CREATE} element={<UsersCreatePage />} />
                    <Route path="/users/:id" element={<UsersShowPage />} />
                    <Route path="/users/:id/edit" element={<UsersEditPage />} />

                    <Route path={ROUTES.CATEGORIES} element={<CategoriesIndexPage />} />
                    <Route path={ROUTES.CATEGORY_CREATE} element={<CategoriesCreatePage />} />
                    <Route path="/categories/:id/edit" element={<CategoriesEditPage />} />

                    <Route path={ROUTES.CUSTOMERS} element={<CustomersIndexPage />} />
                    <Route path={ROUTES.CUSTOMER_CREATE} element={<CustomersCreatePage />} />
                    <Route path="/customers/:id" element={<CustomersShowPage />} />
                    <Route path="/customers/:id/edit" element={<CustomersEditPage />} />

                    <Route path={ROUTES.ORDERS} element={<OrdersIndexPage />} />
                    <Route path={ROUTES.ORDER_CREATE} element={<OrdersCreatePage />} />
                    <Route
                      path={ROUTES.ORDER_DAILY_ASSIGNMENTS}
                      element={<OrdersDailyAssignmentsPage />}
                    />
                    <Route path="/orders/:id" element={<OrdersShowPage />} />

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
