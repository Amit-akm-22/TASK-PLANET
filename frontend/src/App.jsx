import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Social from './pages/Social';
import Profile from './pages/Profile';
import Home from './pages/Home';
import Placeholder from './pages/Placeholder';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="desktop-backdrop">
            <div className="mobile-shell">
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/" element={<Navigate to="/social" replace />} />
                  <Route path="/social" element={<Social />} />
                  <Route path="/home" element={<Home />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/profile/:id" element={<Profile />} />
                  <Route
                    path="/tasks"
                    element={
                      <Placeholder
                        title="Tasks"
                        description="Daily reward tasks and micro-gigs are coming soon. Visit Social to earn today's social points!"
                      />
                    }
                  />
                  <Route
                    path="/promote"
                    element={
                      <Placeholder
                        title="Promote"
                        description="Campaign boosting and creator promotions are coming soon. You can still share promotion posts in the Social feed!"
                      />
                    }
                  />
                  <Route
                    path="/leaderboard"
                    element={
                      <Placeholder
                        title="Leader Board"
                        description="Community rankings and top earner badges are coming soon."
                      />
                    }
                  />
                  <Route
                    path="/chat"
                    element={
                      <Placeholder
                        title="Chat"
                        description="Direct messaging and creator community rooms are coming soon."
                      />
                    }
                  />
                </Route>

                <Route path="*" element={<Navigate to="/social" replace />} />
              </Routes>
            </div>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
