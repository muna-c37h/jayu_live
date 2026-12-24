import React, { Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import UpiPaymentModal from './components/UpiPaymentModal';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './context/AuthContext';

// Pages
import Home from './pages/Home';
import Services from './pages/Services';
import Gallery from './pages/Gallery';
import BookingPage from './pages/BookingPage';
import LiveChatRoom from './pages/LiveChatRoom';
import PrivateChatPage from './pages/PrivateChatPage';
import VideoCallRoom from './pages/VideoCallRoom';
import CustomerDashboard from './pages/CustomerDashboard';
import HostDashboard from './pages/HostDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import RefundPolicy from './pages/RefundPolicy';

const LoadingFallback = () => (
  <div className="min-h-[100dvh] bg-dark-950 flex items-center justify-center">
    <div className="w-10 h-10 border-4 border-brand-pink border-t-transparent rounded-full animate-spin" />
  </div>
);

function App() {
  const { user } = useAuth();
  const isHost = Boolean(
    user && (user.role === 'model' || user.role === 'admin' || user.role === 'host')
  );

  return (
    <div className="min-h-[100dvh] bg-[#040307] flex justify-center selection:bg-brand-pink selection:text-white">
      <div className="w-full max-w-[430px] min-h-[100dvh] bg-dark-950 text-slate-100 font-sans flex flex-col relative sm:border-x sm:border-dark-800/80 sm:shadow-2xl overflow-x-hidden">
        <Navbar />

        {/* Global UPI Payment Modal */}
        <UpiPaymentModal />

        <main className="flex-1 pb-20">
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              {/* Home: Host Admin Panel when logged in as Host, Public Home otherwise */}
              <Route path="/" element={isHost ? <HostDashboard /> : <Home />} />
              <Route path="/preview" element={<Home />} />
              <Route
                path="/edit"
                element={
                  <ProtectedRoute roles={['model', 'admin', 'host']}>
                    <HostDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/lounge"
                element={
                  <ProtectedRoute roles={['model', 'admin', 'host']}>
                    <HostDashboard />
                  </ProtectedRoute>
                }
              />
              <Route path="/services" element={<Services />} />
              <Route path="/gallery" element={<Gallery />} />

              {/* Booking Flow */}
              <Route path="/book" element={<BookingPage />} />
              <Route path="/video-calls" element={<BookingPage />} />

              {/* Public Community Lounge (Group Chat - Login Required) */}
              <Route
                path="/chat"
                element={
                  <ProtectedRoute>
                    <LiveChatRoom />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/live-saloon"
                element={
                  <ProtectedRoute>
                    <LiveChatRoom />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/live-saloon/:roomId"
                element={
                  <ProtectedRoute>
                    <LiveChatRoom />
                  </ProtectedRoute>
                }
              />

              {/* Private 1-on-1 Messages (Jazz <-> Client) */}
              <Route
                path="/private-chat"
                element={
                  <ProtectedRoute>
                    <PrivateChatPage />
                  </ProtectedRoute>
                }
              />

              {/* WebRTC Video Consultation Room */}
              <Route
                path="/video-room/:roomId"
                element={
                  <ProtectedRoute>
                    <VideoCallRoom />
                  </ProtectedRoute>
                }
              />

              {/* Client Dashboard (My Bookings) */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute roles={['client', 'customer', 'model', 'host', 'admin']}>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Jazz Admin Dashboard */}
              <Route
                path="/host/*"
                element={
                  <ProtectedRoute roles={['model', 'admin', 'host']}>
                    <HostDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/*"
                element={
                  <ProtectedRoute roles={['model', 'admin', 'host']}>
                    <HostDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Auth Pages */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Legal Pages */}
              <Route path="/terms" element={<Terms />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/refund-policy" element={<RefundPolicy />} />

              {/* 404 Fallback */}
              <Route
                path="*"
                element={
                  <div className="min-h-[65vh] flex items-center justify-center p-4">
                    <div className="text-center glass-card p-6 rounded-2xl border border-dark-750 w-full space-y-3">
                      <h1 className="text-5xl font-black text-brand-pink">404</h1>
                      <p className="text-sm font-bold text-white">Page Not Found</p>
                      <a
                        href="/"
                        className="btn-primary inline-block px-6 py-2.5 rounded-xl text-xs font-bold"
                      >
                        Go Home
                      </a>
                    </div>
                  </div>
                }
              />
            </Routes>
          </Suspense>
        </main>

        <Footer />
      </div>
    </div>
  );
}

export default App;
