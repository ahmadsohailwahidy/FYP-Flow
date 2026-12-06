import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import AppRoutes from "./routes/AppRoutes";

/**
 * App — root application component.
 *
 * Component tree:
 *   BrowserRouter
 *   └─ AuthProvider    ← must be inside BrowserRouter to use useNavigate
 *      └─ AppRoutes    ← defines all routes and renders pages
 *
 * AuthProvider is placed INSIDE BrowserRouter intentionally.
 * This allows AuthContext to use React Router's useNavigate hook
 * for programmatic navigation after login and logout.
 */
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
