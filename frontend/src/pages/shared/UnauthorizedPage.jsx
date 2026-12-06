import { Link } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getRoleRedirect } from "../../utils/roleRedirect";

const UnauthorizedPage = () => {
  const { user, isAuthenticated } = useAuth();
  const dashboardPath =
    isAuthenticated && user ? getRoleRedirect(user.role) : "/login";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-rose-50 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-rose-100 rounded-full mb-6">
          <ShieldX size={40} className="text-rose-500" aria-hidden="true" />
        </div>

        <h1 className="text-3xl font-bold text-slate-800 mb-2">
          Access Denied
        </h1>
        <p className="text-slate-500 mb-2 text-sm">
          You do not have permission to view this page.
        </p>
        <p className="text-sm text-slate-400 mb-8 leading-relaxed">
          This resource requires a different role. If you believe this is an
          error, please contact your system administrator.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to={dashboardPath}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Go to My Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
