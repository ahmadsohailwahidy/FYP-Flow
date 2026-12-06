import {
  User,
  Mail,
  Shield,
  CheckCircle2,
  Building2,
  Hash,
  BadgeCheck,
} from "lucide-react";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import { useAuth } from "../../context/AuthContext";
import { ROLE_LABELS, ROLE_COLORS } from "../../utils/roleRedirect";

/**
 * Individual profile field row.
 * Hidden if value is null, undefined, or empty string.
 */
const ProfileField = ({ label, value, icon: Icon }) => {
  if (value === null || value === undefined || value === "") return null;

  return (
    <div className="flex items-start gap-4 py-4 border-b border-slate-100 last:border-0">
      <div className="w-9 h-9 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
        <Icon size={15} className="text-slate-500" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-400 mb-0.5">{label}</p>
        <p className="text-sm font-medium text-slate-800 break-words">
          {value}
        </p>
      </div>
    </div>
  );
};

const ProfilePage = () => {
  const { user } = useAuth();

  const roleLabel = ROLE_LABELS[user?.role] || user?.role || "User";
  const roleColor =
    ROLE_COLORS[user?.role] || "bg-slate-100 text-slate-600 border-slate-200";
  const userInitial = user?.fullName?.charAt(0)?.toUpperCase() || "U";
  const statusDisplay = user?.status
    ? user.status.charAt(0).toUpperCase() + user.status.slice(1)
    : null;

  return (
    <RoleBasedLayout>
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Page header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Profile</h1>
          <p className="text-slate-500 mt-1 text-sm">
            Your account information
          </p>
        </div>

        {/* Profile card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Avatar banner */}
          <div className="bg-gradient-to-r from-indigo-700 to-indigo-500 px-6 py-10 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-full mb-3">
              <span className="text-4xl font-bold text-white">
                {userInitial}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white">{user?.fullName}</h2>
            <p className="text-indigo-200 text-sm mt-1">{user?.email}</p>
            <div className="mt-4">
              <span
                className={`inline-flex text-xs font-semibold px-3 py-1 rounded-full border ${roleColor}`}
              >
                {roleLabel}
              </span>
            </div>
          </div>

          {/* Fields */}
          <div className="px-6 divide-y divide-slate-100">
            <ProfileField
              label="Full Name"
              value={user?.fullName}
              icon={User}
            />
            <ProfileField
              label="Email Address"
              value={user?.email}
              icon={Mail}
            />
            <ProfileField label="Role" value={roleLabel} icon={Shield} />
            <ProfileField
              label="Account Status"
              value={statusDisplay}
              icon={CheckCircle2}
            />
            <ProfileField
              label="Department"
              value={user?.department}
              icon={Building2}
            />
            <ProfileField
              label="Registration Number"
              value={user?.registrationNumber}
              icon={Hash}
            />
            <ProfileField
              label="Staff Number"
              value={user?.staffNumber}
              icon={BadgeCheck}
            />
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
            <p className="text-xs text-slate-400 text-center">
              Profile editing will be available in a later phase. Contact your
              administrator to update account details.
            </p>
          </div>
        </div>
      </div>
    </RoleBasedLayout>
  );
};

export default ProfilePage;
