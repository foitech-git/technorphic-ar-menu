import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext.jsx'
import Analytics from './pages/Analytics.jsx'
import ARView from './pages/ARView.jsx'
import Dashboard from './pages/Dashboard.jsx'
import AddDish from './pages/AddDish.jsx'
import DishDetail from './pages/DishDetail.jsx'
import EditProfileDetail from './pages/EditProfileDetail.jsx'
import EditDish from './pages/EditDish.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import Login from './pages/Login.jsx'
import MenuView from './pages/MenuView.jsx'
import Onboarding from './pages/Onboarding.jsx'
import QRCode from './pages/QRCode.jsx'
import Settings from './pages/Settings.jsx'
import Splash from './pages/Splash.jsx'
import Signup from './pages/Signup.jsx'
import WeeklySchedule from './pages/WeeklySchedule.jsx'

function ProtectedRoute({ children }) {
  const { currentUser, loading } = useAuth()

  if (loading) {
    return null
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  return children
}

function App() {
  return (
    <AuthProvider>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/menu/:restaurantId" element={<MenuView />} />
        <Route path="/dish/:restaurantId/:dishId" element={<DishDetail />} />
        <Route path="/ar/:restaurantId/:dishId" element={<ARView />} />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <Analytics />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-dish"
          element={
            <ProtectedRoute>
              <AddDish />
            </ProtectedRoute>
          }
        />
        <Route
          path="/edit-dish/:dishId"
          element={
            <ProtectedRoute>
              <EditDish />
            </ProtectedRoute>
          }
        />
        <Route
          path="/qr-code"
          element={
            <ProtectedRoute>
              <QRCode />
            </ProtectedRoute>
          }
        />
        <Route
          path="/onboarding"
          element={
            <ProtectedRoute>
              <Onboarding />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/edit/:field"
          element={
            <ProtectedRoute>
              <EditProfileDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings/schedule"
          element={
            <ProtectedRoute>
              <WeeklySchedule />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  )
}

export default App
