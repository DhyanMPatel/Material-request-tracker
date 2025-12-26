import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/app-shell";
import { MaterialRequestsPage } from "./pages/material-requests/material-requests-page";
import { AuthGate } from "./components/auth/auth-gate";
import { SplashScreen } from "./components/common/splash-screen";
import { useAuth } from "./providers/auth-provider";

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return <SplashScreen />;
  }

  if (!user) {
    return <AuthGate />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/material-requests" element={<MaterialRequestsPage />} />
        <Route
          path="*"
          element={<Navigate to="/material-requests" replace />}
        />
      </Routes>
    </AppShell>
  );
}

export default App;
