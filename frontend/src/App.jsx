import { Navigate, Route, Routes } from 'react-router-dom';
import ScrollToTop from './components/ScrollToTop';
import PublicLayout from './layouts/PublicLayout';
import AppLayout from './layouts/AppLayout';
import RequireAuth from './components/RequireAuth';

import Home from './pages/Home';
import About from './pages/About';
import Features from './pages/Features';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Signup from './pages/Signup';
import NotFound from './pages/NotFound';

import Dashboard from './pages/app/Dashboard';
import Checkout from './pages/app/Checkout';
import Products from './pages/app/Products';
import ProductDetail from './pages/app/ProductDetail';
import Sales from './pages/app/Sales';
import SaleDetail from './pages/app/SaleDetail';
import Purchases from './pages/app/Purchases';
import Users from './pages/app/Users';
import Settings from './pages/app/Settings';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/features" element={<Features />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* POS app: needs a login; some pages are admin only */}
        <Route path="/app" element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route index element={<RequireAuth page="dashboard"><Dashboard /></RequireAuth>} />
          <Route path="checkout" element={<RequireAuth page="checkout"><Checkout /></RequireAuth>} />
          <Route path="products" element={<RequireAuth page="products"><Products /></RequireAuth>} />
          <Route path="products/:productId" element={<RequireAuth page="products"><ProductDetail /></RequireAuth>} />
          <Route path="sales" element={<RequireAuth page="sales"><Sales /></RequireAuth>} />
          <Route path="sales/:saleId" element={<RequireAuth page="sales"><SaleDetail /></RequireAuth>} />
          <Route path="purchases" element={<RequireAuth page="purchases"><Purchases /></RequireAuth>} />
          <Route path="users" element={<RequireAuth page="users"><Users /></RequireAuth>} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>
      </Routes>
    </>
  );
}
