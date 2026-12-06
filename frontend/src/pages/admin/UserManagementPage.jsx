import { useEffect, useState } from "react";
import {
  Edit3,
  Plus,
  RefreshCw,
  Search,
  UserCog,
  Users,
  X,
} from "lucide-react";

import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import Alert from "../../components/ui/Alert";
import {
  createUser,
  getUsers,
  updateUser,
  updateUserStatus,
} from "../../services/user.service";

const initialForm = {
  fullName: "",
  email: "",
  password: "",
  role: "student",
  status: "active",
  department: "",
  registrationNumber: "",
  staffNumber: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

const labelClass = "block text-xs font-semibold text-slate-600 mb-1.5";

const roleOptions = [
  { value: "student", label: "Student" },
  { value: "supervisor", label: "Supervisor" },
  { value: "evaluator", label: "Evaluator" },
  { value: "admin", label: "Administrator" },
];

const statusOptions = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

const formatDate = (dateStr) => {
  if (!dateStr) return "—";

  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatRole = (role) => {
  const match = roleOptions.find((item) => item.value === role);
  return match?.label || role || "—";
};

const roleBadgeClass = (role) => {
  const base =
    "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border";

  const classes = {
    admin: "bg-rose-50 text-rose-700 border-rose-200",
    student: "bg-emerald-50 text-emerald-700 border-emerald-200",
    supervisor: "bg-blue-50 text-blue-700 border-blue-200",
    evaluator: "bg-violet-50 text-violet-700 border-violet-200",
  };

  return `${base} ${classes[role] || "bg-slate-50 text-slate-700 border-slate-200"}`;
};

const statusBadgeClass = (status) => {
  const base =
    "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold border";

  if (status === "active") {
    return `${base} bg-emerald-50 text-emerald-700 border-emerald-200`;
  }

  return `${base} bg-slate-100 text-slate-600 border-slate-200`;
};

const UserManagementPage = () => {
  const [users, setUsers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);

  const [filters, setFilters] = useState({
    role: "all",
    status: "all",
    search: "",
  });

  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(initialForm);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getUsers(filters);
      const list = Array.isArray(data?.users) ? data.users : [];

      setUsers(list);
      setTotalUsers(data?.total ?? list.length);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.role, filters.status, filters.search]);

  const openCreateForm = () => {
    setEditingUser(null);
    setForm(initialForm);
    setFormOpen(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (user) => {
    setEditingUser(user);
    setForm({
      fullName: user.fullName || "",
      email: user.email || "",
      password: "",
      role: user.role || "student",
      status: user.status || "active",
      department: user.department || "",
      registrationNumber: user.registrationNumber || "",
      staffNumber: user.staffNumber || "",
    });
    setFormOpen(true);
    setError("");
    setSuccess("");
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingUser(null);
    setForm(initialForm);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const buildPayload = () => {
    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      role: form.role,
      status: form.status,
      department: form.department.trim(),
      registrationNumber: form.registrationNumber.trim(),
      staffNumber: form.staffNumber.trim(),
    };

    if (form.password.trim()) {
      payload.password = form.password.trim();
    }

    if (!editingUser) {
      payload.password = form.password.trim();
    }

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const payload = buildPayload();

      if (editingUser) {
        await updateUser(editingUser.id, payload);
        setSuccess("User updated successfully.");
      } else {
        await createUser(payload);
        setSuccess("User created successfully.");
      }

      closeForm();
      await fetchUsers();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to save user.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (user) => {
    const nextStatus = user.status === "active" ? "inactive" : "active";

    try {
      setError("");
      setSuccess("");

      await updateUserStatus(user.id, nextStatus);

      setSuccess(`${user.fullName} is now ${nextStatus}.`);

      await fetchUsers();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to update user status.");
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();

    setFilters((previous) => ({
      ...previous,
      search: searchText.trim(),
    }));
  };

  const activeUsers = users.filter((user) => user.status === "active").length;
  const students = users.filter((user) => user.role === "student").length;
  const staffUsers = users.filter((user) =>
    ["supervisor", "evaluator", "admin"].includes(user.role),
  ).length;

  return (
    <RoleBasedLayout>
      <div className="max-w-7xl mx-auto space-y-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              User Management
            </h1>
            <p className="text-slate-500 mt-1 text-sm">
              Manage student, supervisor, evaluator, and administrator accounts.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Plus size={16} aria-hidden="true" />
            Add New User
          </button>
        </div>

        {error && <Alert variant="error">{error}</Alert>}
        {success && <Alert variant="success">{success}</Alert>}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="w-11 h-11 bg-indigo-100 rounded-xl flex items-center justify-center mb-5">
              <Users size={20} className="text-indigo-600" />
            </div>
            <p className="text-2xl font-bold text-slate-800">
              {loading ? "..." : totalUsers}
            </p>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              Total Users
            </p>
            <p className="text-xs text-slate-400 mt-1">
              All registered system users
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="w-11 h-11 bg-emerald-100 rounded-xl flex items-center justify-center mb-5">
              <UserCog size={20} className="text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-slate-800">
              {loading ? "..." : activeUsers}
            </p>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              Active Users
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Currently active accounts
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="w-11 h-11 bg-blue-100 rounded-xl flex items-center justify-center mb-5">
              <Users size={20} className="text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-slate-800">
              {loading ? "..." : students}
            </p>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              Students
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Student accounts in this view
            </p>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="w-11 h-11 bg-violet-100 rounded-xl flex items-center justify-center mb-5">
              <UserCog size={20} className="text-violet-600" />
            </div>
            <p className="text-2xl font-bold text-slate-800">
              {loading ? "..." : staffUsers}
            </p>
            <p className="text-sm font-semibold text-slate-700 mt-1">
              Staff Users
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Admin, supervisors, and evaluators
            </p>
          </div>
        </div>

        {formOpen && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-semibold text-slate-800 text-base">
                  {editingUser ? "Edit User" : "Create New User"}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {editingUser
                    ? "Update account details. Leave password empty to keep the current password."
                    : "Create a new account for the FYP Management System."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                aria-label="Close form"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Full Name</label>
                  <input
                    className={inputClass}
                    name="fullName"
                    value={form.fullName}
                    onChange={handleFormChange}
                    placeholder="Example: Ahmad Sohail Wahidy"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>Email</label>
                  <input
                    className={inputClass}
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleFormChange}
                    placeholder="example@email.com"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Password {editingUser ? "(optional)" : ""}
                  </label>
                  <input
                    className={inputClass}
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleFormChange}
                    placeholder={
                      editingUser
                        ? "Leave blank to keep current password"
                        : "Minimum 6 characters"
                    }
                    required={!editingUser}
                  />
                </div>

                <div>
                  <label className={labelClass}>Role</label>
                  <select
                    className={inputClass}
                    name="role"
                    value={form.role}
                    onChange={handleFormChange}
                  >
                    {roleOptions.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Status</label>
                  <select
                    className={inputClass}
                    name="status"
                    value={form.status}
                    onChange={handleFormChange}
                  >
                    {statusOptions.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Department</label>
                  <input
                    className={inputClass}
                    name="department"
                    value={form.department}
                    onChange={handleFormChange}
                    placeholder="Information Systems"
                  />
                </div>

                <div>
                  <label className={labelClass}>Registration Number</label>
                  <input
                    className={inputClass}
                    name="registrationNumber"
                    value={form.registrationNumber}
                    onChange={handleFormChange}
                    placeholder="For students"
                  />
                </div>

                <div>
                  <label className={labelClass}>Staff Number</label>
                  <input
                    className={inputClass}
                    name="staffNumber"
                    value={form.staffNumber}
                    onChange={handleFormChange}
                    placeholder="For staff users"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-end gap-3">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                >
                  {submitting
                    ? "Saving..."
                    : editingUser
                      ? "Update User"
                      : "Create User"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <h2 className="font-semibold text-slate-800 text-base">
                  System Users
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Search, filter, edit, and activate or deactivate users.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <form
                  onSubmit={handleSearchSubmit}
                  className="flex items-center gap-2"
                >
                  <input
                    className="w-full sm:w-64 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    value={searchText}
                    onChange={(event) => setSearchText(event.target.value)}
                    placeholder="Search users..."
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-lg bg-slate-800 px-3 py-2.5 text-white hover:bg-slate-900 transition-colors"
                    aria-label="Search"
                  >
                    <Search size={16} />
                  </button>
                </form>

                <select
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  value={filters.role}
                  onChange={(event) =>
                    setFilters((previous) => ({
                      ...previous,
                      role: event.target.value,
                    }))
                  }
                >
                  <option value="all">All Roles</option>
                  {roleOptions.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>

                <select
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                  value={filters.status}
                  onChange={(event) =>
                    setFilters((previous) => ({
                      ...previous,
                      status: event.target.value,
                    }))
                  }
                >
                  <option value="all">All Status</option>
                  {statusOptions.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={fetchUsers}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <RefreshCw size={15} />
                  Refresh
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    User
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Role
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Department
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    ID Number
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Status
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Created
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="bg-white divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">
                          {user.fullName}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {user.email}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span className={roleBadgeClass(user.role)}>
                          {formatRole(user.role)}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {user.department || "—"}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {user.registrationNumber || user.staffNumber || "—"}
                      </td>

                      <td className="px-5 py-4">
                        <span className={statusBadgeClass(user.status)}>
                          {user.status === "active" ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatDate(user.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditForm(user)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                          >
                            <Edit3 size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user)}
                            className={
                              user.status === "active"
                                ? "rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                                : "rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-600 hover:bg-emerald-50 transition-colors"
                            }
                          >
                            {user.status === "active"
                              ? "Deactivate"
                              : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </RoleBasedLayout>
  );
};

export default UserManagementPage;
