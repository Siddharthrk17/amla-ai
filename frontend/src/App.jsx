import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import BatchManagementPage from './pages/BatchManagementPage';
import BatchRegistrationPage from './pages/BatchRegistrationPage';
import BatchDetailsPage from './pages/BatchDetailsPage';
import AIPredictionsPage from './pages/AIPredictionsPage';
import SmartDispatchPage from './pages/SmartDispatchPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="batches" element={<BatchManagementPage />} />
            <Route path="batches/new" element={<BatchRegistrationPage />} />
            <Route path="batches/:id" element={<BatchDetailsPage />} />
            <Route path="predictions" element={<AIPredictionsPage />} />
            <Route path="dispatch" element={<SmartDispatchPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
