import { useEffect, useState } from "react";
import { FileText, Users, Building2, Bot } from "lucide-react";
import { api } from "../services/api";
import StatCard from "../components/StatCard";

export default function Dashboard() {
  const [data, setData] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/analytics/overview")
      .then(response => setData(response.data.data))
      .catch(requestError => setError(requestError.response?.data?.message || "Unable to load dashboard"));
  }, []);

  return <>
    <div className="mb-7"><p className="eyebrow">WORKSPACE</p><h1 className="page-title">Overview</h1><p className="page-subtitle">A quick view of your organization’s knowledge activity.</p></div>
    {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard title="Organizations" value={data.totalOrganizations} icon={Building2}/>
      <StatCard title="Team members" value={data.totalUsers} icon={Users}/>
      <StatCard title="Documents" value={data.totalDocuments} icon={FileText}/>
      <StatCard title="AI questions" value={data.totalAIQueries} icon={Bot}/>
    </div>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <div className="panel p-6"><p className="font-semibold">Document processing</p><p className="mt-2 text-3xl font-semibold">{data.totalProcessedDocuments ?? "—"}</p><p className="text-sm text-slate-500">Successfully processed documents</p></div>
      <div className="panel p-6"><p className="font-semibold">Failed processing jobs</p><p className="mt-2 text-3xl font-semibold">{data.failedProcessingJobs ?? "—"}</p><p className="text-sm text-slate-500">Documents that need attention</p></div>
    </div>
  </>;
}
