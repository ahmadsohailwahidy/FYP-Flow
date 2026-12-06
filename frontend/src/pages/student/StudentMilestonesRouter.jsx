import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import RoleBasedLayout from "../../components/common/RoleBasedLayout";
import Alert from "../../components/ui/Alert";
import { getMyProject } from "../../services/project.service";

const normalizeProject = (data) => {
  if (!data) return null;

  if (Array.isArray(data)) {
    return data[0] || null;
  }

  if (Array.isArray(data.projects)) {
    return data.projects[0] || null;
  }

  if (data.project) {
    return data.project;
  }

  if (data.id) {
    return data;
  }

  return null;
};

const StudentMilestonesRouter = () => {
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadProject = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getMyProject();
        const normalizedProject = normalizeProject(data);

        if (isMounted) {
          setProject(normalizedProject);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err?.response?.data?.message ||
              "Failed to load your project information.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProject();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <RoleBasedLayout>
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
            <p className="text-sm text-slate-500">
              Loading your project milestones...
            </p>
          </div>
        </div>
      </RoleBasedLayout>
    );
  }

  if (error) {
    return (
      <RoleBasedLayout>
        <div className="max-w-5xl mx-auto space-y-4">
          <Alert variant="error">{error}</Alert>
        </div>
      </RoleBasedLayout>
    );
  }

  if (!project?.id) {
    return (
      <RoleBasedLayout>
        <div className="max-w-5xl mx-auto">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8">
            <h1 className="text-xl font-bold text-slate-800">
              No Project Found
            </h1>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">
              You need to create your project before submitting milestones.
            </p>

            <Link
              to="/student/project"
              className="inline-flex items-center justify-center mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Go to My Project
            </Link>
          </div>
        </div>
      </RoleBasedLayout>
    );
  }

  return <Navigate to={`/student/project/${project.id}/milestones`} replace />;
};

export default StudentMilestonesRouter;
