import { Link } from "react-router-dom";
import { FileQuestion } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getRoleRedirect } from "../../utils/roleRedirect";

const NotFoundPage = () => {
  const { user, isAuthenticated } = useAuth();
  const homePath =
    isAuthenticated && user ? getRoleRedirect(user.role) : "/login";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-indigo-100 rounded-full mb-6">
          <FileQuestion
            size={40}
            className="text-indigo-500"
            aria-hidden="true"
          />
        </div>

        <h1 className="text-7xl font-bold text-indigo-600 mb-2">404</h1>
        <h2 className="text-2xl font-semibold text-slate-800 mb-2">
          Page Not Found
        </h2>
        <p className="text-slate-500 mb-8 text-sm leading-relaxed">
          The page you are looking for does not exist or may have been moved.
        </p>

        <Link
          to={homePath}
          className="inline-flex px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {isAuthenticated ? "Go to My Dashboard" : "Go to Login"}
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
