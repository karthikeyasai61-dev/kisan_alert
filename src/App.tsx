import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { StartupIntro } from './components/StartupIntro';
import { FloatingVoiceAssistant } from './components/FloatingVoiceAssistant';
import { LandingPage } from './pages/LandingPage';
import { AboutPage, FeaturesPage, HowItWorksPage } from './pages/PublicInfoPages';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { FarmerOnboarding } from './pages/FarmerOnboarding';
import { FarmerDashboard } from './pages/FarmerDashboard';

const CropRecommendationPage = lazy(() =>
  import('./pages/FarmerAiPages').then((m) => ({ default: m.CropRecommendationPage }))
);
const CropHealthPage = lazy(() =>
  import('./pages/FarmerAiPages').then((m) => ({ default: m.CropHealthPage }))
);
const IrrigationPage = lazy(() =>
  import('./pages/FarmerAiPages').then((m) => ({ default: m.IrrigationPage }))
);
const WeatherPage = lazy(() =>
  import('./pages/FarmerIntelligencePages').then((m) => ({ default: m.WeatherPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/FarmerIntelligencePages').then((m) => ({ default: m.NotificationsPage }))
);
const MarketPage = lazy(() =>
  import('./pages/FarmerIntelligencePages').then((m) => ({ default: m.MarketPage }))
);
const HarvestPlannerPage = lazy(() =>
  import('./pages/FarmerIntelligencePages').then((m) => ({ default: m.HarvestPlannerPage }))
);
const GovernmentSchemesPage = lazy(() =>
  import('./pages/FarmerHistoryProfilePages').then((m) => ({ default: m.GovernmentSchemesPage }))
);
const VoiceAssistantPage = lazy(() =>
  import('./pages/VoiceAssistantPage').then((m) => ({ default: m.VoiceAssistantPage }))
);
const HistoryPage = lazy(() =>
  import('./pages/FarmerHistoryProfilePages').then((m) => ({ default: m.HistoryPage }))
);
const ProfilePage = lazy(() =>
  import('./pages/FarmerHistoryProfilePages').then((m) => ({ default: m.ProfilePage }))
);
const OfficerDashboardPage = lazy(() =>
  import('./pages/OfficerAdminPages').then((m) => ({ default: m.OfficerDashboardPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/OfficerAdminPages').then((m) => ({ default: m.AdminDashboardPage }))
);

function DemoAutoEnter({ role = 'farmer' }: { role?: 'farmer' | 'officer' | 'admin' }) {
  const { enterDemo } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    enterDemo(role).then(() => {
      if (role === 'admin') navigate('/admin/dashboard', { replace: true });
      else if (role === 'officer') navigate('/officer/dashboard', { replace: true });
      else navigate('/farmer/dashboard', { replace: true });
    });
  }, [role]);

  return (
    <div className="min-h-screen flex items-center justify-center text-sm text-[#176B45] font-semibold">
      Entering Kisan Alert {role} workspace...
    </div>
  );
}

function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles: Array<'farmer' | 'officer' | 'admin'>;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#64748B]">
        Loading workspace...
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    const fallback =
      user.role === 'admin'
        ? '/admin/dashboard'
        : user.role === 'officer'
          ? '/officer/dashboard'
          : '/farmer/dashboard';
    return <Navigate to={fallback} replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <StartupIntro />
          <FloatingVoiceAssistant />
          <div className="relative min-h-screen bg-[#F7F8F3]">
            {/* Subtle Kisan Alert Logo Watermark in Background on Every Page */}
            <div
              className="fixed inset-0 z-0 pointer-events-none flex items-center justify-center overflow-hidden"
              aria-hidden="true"
            >
              <img
                src="/logo.png"
                alt=""
                className="w-[520px] sm:w-[760px] lg:w-[920px] max-w-[92vw] opacity-[0.09] select-none object-contain"
              />
            </div>
            <div className="relative z-10 min-h-screen">
            <Suspense
              fallback={
                <div className="min-h-screen flex items-center justify-center text-sm text-[#64748B]">
                  Loading module...
                </div>
              }
            >
              <Routes>
                {/* Public */}
                <Route path="/" element={<LandingPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/features" element={<FeaturesPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/demo" element={<DemoAutoEnter role="farmer" />} />
                <Route path="/demo/officer" element={<DemoAutoEnter role="officer" />} />
                <Route path="/demo/admin" element={<DemoAutoEnter role="admin" />} />

                {/* Farmer */}
                <Route path="/farmer/onboarding" element={<ProtectedRoute roles={['farmer', 'admin']}><FarmerOnboarding /></ProtectedRoute>} />
                <Route path="/farmer/dashboard" element={<ProtectedRoute roles={['farmer', 'admin']}><FarmerDashboard /></ProtectedRoute>} />
                <Route path="/farmer/crop-recommendation" element={<ProtectedRoute roles={['farmer', 'admin']}><CropRecommendationPage /></ProtectedRoute>} />
                <Route path="/farmer/crop-health" element={<ProtectedRoute roles={['farmer', 'admin']}><CropHealthPage /></ProtectedRoute>} />
                <Route path="/farmer/irrigation" element={<ProtectedRoute roles={['farmer', 'admin']}><IrrigationPage /></ProtectedRoute>} />
                <Route path="/farmer/weather" element={<ProtectedRoute roles={['farmer', 'admin']}><WeatherPage /></ProtectedRoute>} />
                <Route path="/farmer/market" element={<ProtectedRoute roles={['farmer', 'admin']}><MarketPage /></ProtectedRoute>} />
                <Route path="/farmer/harvest-planner" element={<ProtectedRoute roles={['farmer', 'admin']}><HarvestPlannerPage /></ProtectedRoute>} />
                <Route path="/farmer/government-schemes" element={<ProtectedRoute roles={['farmer', 'admin']}><GovernmentSchemesPage /></ProtectedRoute>} />
                <Route path="/farmer/voice-assistant" element={<ProtectedRoute roles={['farmer', 'admin']}><VoiceAssistantPage /></ProtectedRoute>} />
                <Route path="/farmer/notifications" element={<ProtectedRoute roles={['farmer', 'admin']}><NotificationsPage /></ProtectedRoute>} />
                <Route path="/farmer/history" element={<ProtectedRoute roles={['farmer', 'admin']}><HistoryPage /></ProtectedRoute>} />
                <Route path="/farmer/profile" element={<ProtectedRoute roles={['farmer', 'admin']}><ProfilePage /></ProtectedRoute>} />

                {/* Officer */}
                <Route path="/officer/dashboard" element={<ProtectedRoute roles={['officer', 'admin']}><OfficerDashboardPage section="dashboard" /></ProtectedRoute>} />
                <Route path="/officer/farmers" element={<ProtectedRoute roles={['officer', 'admin']}><OfficerDashboardPage section="farmers" /></ProtectedRoute>} />
                <Route path="/officer/disease-reports" element={<ProtectedRoute roles={['officer', 'admin']}><OfficerDashboardPage section="disease-reports" /></ProtectedRoute>} />
                <Route path="/officer/advisories" element={<ProtectedRoute roles={['officer', 'admin']}><OfficerDashboardPage section="advisories" /></ProtectedRoute>} />

                {/* Admin */}
                <Route path="/admin/dashboard" element={<ProtectedRoute roles={['admin']}><AdminDashboardPage section="dashboard" /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminDashboardPage section="users" /></ProtectedRoute>} />
                <Route path="/admin/alerts" element={<ProtectedRoute roles={['admin']}><AdminDashboardPage section="alerts" /></ProtectedRoute>} />
                <Route path="/admin/audit-logs" element={<ProtectedRoute roles={['admin']}><AdminDashboardPage section="audit-logs" /></ProtectedRoute>} />
                <Route path="/admin/analytics" element={<ProtectedRoute roles={['admin']}><AdminDashboardPage section="analytics" /></ProtectedRoute>} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            </div>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
