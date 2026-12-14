import { useEffect, useState } from "react";
import { api } from "../services/api";

export default function Analytics() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    api.get("/analytics/usage").then(response => setRows(response.data.data))
      .catch(requestError => setError(requestError.response?.data?.message || "Unable to load usage analytics"));
  }, []);

  return <>
    <div className="mb-7"><p className="eyebrow">REPORTING</p><h1 className="page-title">Usage analytics</h1><p className="page-subtitle">Daily AI query and token usage for your organization.</p></div>
    {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
    <div className="panel overflow-hidden"><div className="border-b border-slate-100 px-5 py-4 font-semibold">Daily usage</div><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Date</th><th className="px-5 py-3">AI queries</th><th className="px-5 py-3">Tokens</th><th className="px-5 py-3">Avg response (ms)</th></tr></thead><tbody>{rows.map(row=><tr key={row._id} className="border-t border-slate-100"><td className="px-5 py-4">{row._id}</td><td className="px-5 py-4">{row.queries}</td><td className="px-5 py-4">{row.tokens}</td><td className="px-5 py-4">{Math.round(row.averageResponseTime || 0)}</td></tr>)}</tbody></table></div>{!rows.length && <p className="p-8 text-center text-sm text-slate-500">No usage data available yet.</p>}</div>
  </>;
}
