import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { StorefrontPage } from './pages/StorefrontPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminCostingPage } from './pages/admin/AdminCostingPage';
import { AdminFilesPage } from './pages/admin/AdminFilesPage';
import { AdminPrepPage } from './pages/admin/AdminPrepPage';
import { AdminSalesPage } from './pages/admin/AdminSalesPage';

export default function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Routes>
          {/* Customer LINE OA Ordering Storefront */}
          <Route path="/" element={<StorefrontPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/track/:orderCode" element={<TrackOrderPage />} />

          {/* Owner & Mom PWA Admin Hub */}
          <Route path="/admin" element={<AdminOrdersPage />} />
          <Route path="/admin/costing" element={<AdminCostingPage />} />
          <Route path="/admin/files" element={<AdminFilesPage />} />
          <Route path="/admin/prep" element={<AdminPrepPage />} />
          <Route path="/admin/sales" element={<AdminSalesPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}
