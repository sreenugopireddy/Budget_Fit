import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';

// Pages
import Landing from './pages/Landing';
import Onboarding from './pages/Onboarding';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import WorkoutPlan from './pages/WorkoutPlan';
import NutritionTracker from './pages/NutritionTracker';
import AIChat from './pages/AIChat';
import Community from './pages/Community';
import Profile from './pages/Profile';
import Paywall from './pages/Paywall';
import RecipeGenerator from './pages/RecipeGenerator';
import Progress from './pages/Progress';
import Shop from './pages/Shop';
import CreatePost from './pages/CreatePost';
import PostDetail from './pages/PostDetail';
import CheckIn from './pages/CheckIn';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    setIsAuthenticated(!!token);
  }, []);

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route
          path="/"
          element={<Landing />}
        />
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/dashboard" /> : <Login />}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to="/dashboard" /> : <Register />}
        />

        {/* Onboarding */}
        <Route
          path="/onboarding"
          element={
            isAuthenticated ? (
              <Onboarding onComplete={() => {
                localStorage.setItem('onboarding_complete', 'true');
              }} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />

        {/* Protected routes */}
        <Route
          path="/dashboard"
          element={
            isAuthenticated ? <Dashboard /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/workout"
          element={
            isAuthenticated ? <WorkoutPlan /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/plan"
          element={
            isAuthenticated ? <WorkoutPlan /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/nutrition"
          element={
            isAuthenticated ? <NutritionTracker /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/chat"
          element={
            isAuthenticated ? <AIChat /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/community"
          element={
            isAuthenticated ? <Community /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/profile"
          element={
            isAuthenticated ? <Profile /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/subscription"
          element={
            isAuthenticated ? <Paywall /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/recipes"
          element={
            isAuthenticated ? <RecipeGenerator /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/progress"
          element={
            isAuthenticated ? <Progress /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/shop"
          element={
            isAuthenticated ? <Shop /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/create-post"
          element={
            isAuthenticated ? <CreatePost /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/post/:id"
          element={
            isAuthenticated ? <PostDetail /> : <Navigate to="/login" />
          }
        />
        <Route
          path="/checkin"
          element={
            isAuthenticated ? <CheckIn /> : <Navigate to="/login" />
          }
        />

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
