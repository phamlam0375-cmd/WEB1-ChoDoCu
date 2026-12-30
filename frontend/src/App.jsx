import 'react-toastify/dist/ReactToastify.css'
import './App.scss'

import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { Suspense, lazy } from 'react'

import CreateListing from './pages/listing/CreateListing'
import CrudListing from './pages/listing/CrudListing'
import VipListingsPage from './pages/listing/VipListingsPage'
import DevAccountProvider from './context/DevAccountProvider'
import ForgotPassword from './pages/ForgotPassword'
import HomePage from './pages/HomePage'
import { Loading } from './components/admin/AdminUi'
import Login from './pages/Login'
import OrderCancelPage from './pages/D02_HuyDonHang/OrderCancelPage'
import OrderCreatePage from './pages/OrderCreatePage'
import OrderPaymentPage from './pages/D03_ThanhToan/OrderPaymentPage'
import OrderRejectPage from './pages/OrderRejectPage'
import PrivacyPolicy from './pages/PrivacyPolicy'
import PublicStore from './pages/Store/PublicStore'
import Register from './pages/Register'
import RegisterApplication from './components/PartnerApplication/RegisterApplication'
import RequireSession from './components/RequireSession'
import DSessionBoundary from './components/D05_TheoDoiDonHang/DSessionBoundary'
import ResetPassword from './pages/ResetPassword'
import SellerOrders from './pages/SellerOrders/SellerOrders'
import SellerStore from './pages/Store/SellerStore'
import { ToastContainer } from 'react-toastify'
import VerifyEmail from './pages/VerifyEmail'
import AvailableDeliveriesPage from './pages/D07_TaiXeNhanChuyen/AvailableDeliveriesPage'
import PickupPage from './pages/D08_XacNhanLayHang/PickupPage'
import DeliveryProgressPage from './pages/D09_CapNhatTienDoGiaoHang/DeliveryProgressPage'
import DeliveryCompletePage from './pages/D13_XacThucGiaoHangOTP/DeliveryCompletePage'
import OrderReceivedPage from './pages/D06_XacNhanNhanHang/OrderReceivedPage'
import OrderReviewsPage from './pages/OrderReviewsPage'
import DeliveryFailurePage from './pages/D10_ThatBai_HoanTra/DeliveryFailurePage'
import DriverProfilePage from './pages/D11_HoSoVanHanhTaiXe/DriverProfilePage'
import PickupHandoverPage from './pages/C07_XacNhanBanGiao/PickupHandoverPage'
import ChatWidget from './components/Chat/ChatWidget'
import ProductDetail from './pages/ProductDetail'
import AIChatWidget from "./components/AIChatWidget";
import MarketLayer, { AnnouncementBar } from './components/market/MarketLayer'
import './styles/market-look.css'

// Phân hệ B: quản trị và doanh thu (tải khi cần để không làm nặng trang chủ)
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'))
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'))
const AdminPartnerApplicationsPage = lazy(() => import('./pages/admin/AdminPartnerApplicationsPage'))
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'))
const AdminListingsPage = lazy(() => import('./pages/admin/AdminListingsPage'))
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'))
const AdminRefundsPage = lazy(() => import('./pages/admin/AdminRefundsPage'))
const AdminCommissionsPage = lazy(() => import('./pages/admin/AdminCommissionsPage'))
const AdminFeePaymentsPage = lazy(() => import('./pages/admin/AdminFeePaymentsPage'))
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'))
const AdminProfilePage = lazy(() => import('./pages/admin/AdminProfilePage'))
const AccountShell = lazy(() => import('./pages/account/AccountShell'))
const ProfilePage = lazy(() => import('./pages/account/ProfilePage'))
const ReportCreatePage = lazy(() => import('./pages/account/ReportCreatePage'))
const MyReportsPage = lazy(() => import('./pages/account/MyReportsPage'))
const RefundCreatePage = lazy(() => import('./pages/account/RefundCreatePage'))
const MyRefundsPage = lazy(() => import('./pages/account/MyRefundsPage'))
const SellerFeesPage = lazy(() => import('./pages/account/SellerFeesPage'))
const AdminSupportPage = lazy(() => import('./pages/admin/AdminSupportPage'))
const AdminAnnouncementsPage = lazy(() => import('./pages/admin/AdminAnnouncementsPage'))
const SavedPage = lazy(() => import('./pages/market/SavedPage'))
const OffersPage = lazy(() => import('./pages/market/OffersPage'))
const QuestionsPage = lazy(() => import('./pages/market/QuestionsPage'))
const FollowingPage = lazy(() => import('./pages/market/FollowingPage'))
const SearchesPage = lazy(() => import('./pages/market/SearchesPage'))
const HistoryPage = lazy(() => import('./pages/market/HistoryPage'))
const HelpPage = lazy(() => import('./pages/market/HelpPage'))
const MomoPaymentPage = lazy(() => import('./pages/account/MomoPaymentPage'))
const CreditPackagesPage = lazy(() => import('./pages/CreditPackagesPage'))
const SellerPaymentsPage = lazy(() => import('./pages/D04_XacNhanNhanTien/SellerPaymentsPage'))
const SellerPaymentPage = lazy(() => import('./pages/D04_XacNhanNhanTien/SellerPaymentPage'))
const TrackingLayout = lazy(() => import('./components/D05_TheoDoiDonHang/TrackingLayout'))
const BuyerOrdersPage = lazy(() => import('./pages/D05_TheoDoiDonHang/BuyerOrdersPage'))
const OrderTrackingPage = lazy(() => import('./pages/D05_TheoDoiDonHang/OrderTrackingPage'))


function App() {
  return (
    <>
      <AnnouncementBar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/products/:listingId" element={<ProductDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/register" element={<Register />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/verify-email" element={<VerifyEmail />} /> {/* <-- Route cho trang nhập OTP */}
        <Route path="/orders/create/:listingId" element={<DSessionBoundary><OrderCreatePage /></DSessionBoundary>} />
        <Route path="/orders/:orderId/cancel" element={<DSessionBoundary><OrderCancelPage /></DSessionBoundary>} />
        <Route path="/orders/:orderId/payment" element={<DSessionBoundary><OrderPaymentPage /></DSessionBoundary>} />
        <Route path="/orders/:orderId/received" element={<DSessionBoundary><OrderReceivedPage /></DSessionBoundary>} />
        <Route path="/seller/orders/:orderId/reject" element={<OrderRejectPage />} />

        <Route path="/partner-application" element={<RegisterApplication />} />
        <Route path="/driver/deliveries" element={<DSessionBoundary><AvailableDeliveriesPage /></DSessionBoundary>} />
        <Route path="/driver/profile" element={<DSessionBoundary><DriverProfilePage /></DSessionBoundary>} />
        <Route path="/driver/deliveries/:deliveryId/pickup" element={<DSessionBoundary><PickupPage /></DSessionBoundary>} />
        <Route path="/driver/deliveries/:deliveryId/progress" element={<DSessionBoundary><DeliveryProgressPage /></DSessionBoundary>} />
        <Route path="/driver/deliveries/:deliveryId/complete" element={<DSessionBoundary><DeliveryCompletePage /></DSessionBoundary>} />
        <Route path="/driver/deliveries/:deliveryId/failure" element={<DSessionBoundary><DeliveryFailurePage /></DSessionBoundary>} />
        <Route path="/seller/orders/:orderId/pickup-code" element={<DSessionBoundary><PickupPage seller /></DSessionBoundary>} />
        <Route path="/seller/orders/:orderId/pickup-handover" element={<DSessionBoundary><PickupHandoverPage /></DSessionBoundary>} />
        <Route path="store/:ownerId" element={<PublicStore />} />
        <Route path="/seller/store" element={<SellerStore />} />
        <Route path="/seller/vip" element={<VipListingsPage />} />
        
        <Route path="/seller/orders" element={<SellerOrders/>}/>

        <Route element={<DSessionBoundary><DevAccountProvider><Suspense fallback={<Loading />}><Outlet /></Suspense></DevAccountProvider></DSessionBoundary>}>
          <Route element={<TrackingLayout />}>
            <Route path="/orders" element={<BuyerOrdersPage />} />
            <Route path="/orders/:orderId/tracking" element={<OrderTrackingPage />} />
          </Route>
          <Route element={<AccountShell />}>
            <Route path="/seller/payments" element={<SellerPaymentsPage />} />
            <Route path="/seller/orders/:orderId/payment" element={<SellerPaymentPage />} />
          </Route>
        </Route>
        <Route
          element={
            <DevAccountProvider>
              <Suspense fallback={<Loading />}>
                <Outlet />
              </Suspense>
            </DevAccountProvider>
          }
        >
          <Route element={<RequireSession allowedRoles={['SELLER']} />}>
            <Route path="/seller/listings" element={<CrudListing />} />
            <Route path="/seller/listings/create" element={<CreateListing />} />
          </Route>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="partner-applications" element={<AdminPartnerApplicationsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="listings" element={<AdminListingsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="refunds" element={<AdminRefundsPage />} />
            <Route path="commissions" element={<AdminCommissionsPage />} />
            <Route path="fee-payments" element={<AdminFeePaymentsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="profile" element={<AdminProfilePage />} />
            <Route path="support" element={<AdminSupportPage />} />
            <Route path="announcements" element={<AdminAnnouncementsPage />} />
          </Route>
          <Route element={<AccountShell hideNavigation />}>
            <Route path="/credit/packages" element={<CreditPackagesPage />} />
          </Route>
          <Route element={<TrackingLayout />}>
            <Route path="/orders/:orderId/reviews" element={<OrderReviewsPage />} />
          </Route>
          <Route element={<AccountShell />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/reports" element={<MyReportsPage />} />
            <Route path="/reports/new" element={<ReportCreatePage />} />
            <Route path="/orders/:orderId/refund" element={<RefundCreatePage />} />
            <Route path="/refunds" element={<MyRefundsPage />} />
            <Route path="/seller/fees" element={<SellerFeesPage />} />
            <Route path="/payment" element={<MomoPaymentPage />} />
            <Route path="/my/saved" element={<SavedPage />} />
            <Route path="/my/offers" element={<OffersPage />} />
            <Route path="/my/questions" element={<QuestionsPage />} />
            <Route path="/my/following" element={<FollowingPage />} />
            <Route path="/my/searches" element={<SearchesPage />} />
            <Route path="/my/history" element={<HistoryPage />} />
          </Route>
          <Route element={<AccountShell allowGuest />}>
            <Route path="/help" element={<HelpPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <ToastContainer
        position="top-right"
        autoClose={3000}
        closeOnClick={false}
        pauseOnHover
        pauseOnFocusLoss={false}
        newestOnTop
        theme="light"
      />

      <MarketLayer />
      <ChatWidget />
      <AIChatWidget />
    </>
  )
}

export default App
