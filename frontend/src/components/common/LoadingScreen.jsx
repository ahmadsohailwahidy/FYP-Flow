/**
 * LoadingScreen — full-page loading indicator.
 * Shown while the AuthContext is restoring a previous session on page load.
 * Keeps the user from seeing a flash of the login page before being redirected.
 */
const LoadingScreen = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex items-center justify-center">
      <div className="text-center">
        {/* Animated spinner */}
        <div className="inline-flex items-center justify-center w-16 h-16 mb-5">
          <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>

        {/* Branding */}
        <h2 className="text-lg font-semibold text-slate-700 mb-1">
          FYP Management System
        </h2>
        <p className="text-sm text-slate-400">Loading your session...</p>
      </div>
    </div>
  );
};

export default LoadingScreen;
