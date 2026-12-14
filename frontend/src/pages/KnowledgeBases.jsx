import { useEffect, useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../store/auth";

export default function KnowledgeBases() {
  const user = useAuth(state => state.user);
  const canCreate = useAuth(state => state.permissions.includes("knowledgebases:create"));
  const [rows, setRows] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [form, setForm] = useState({ name: "", description: "", organizationId: "" });
  const [message, setMessage] = useState("");

  async function load() {
    try {
      const response = await api.get("/knowledge-bases");
      setRows(response.data.data);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to load knowledge bases");
    }
  }

  useEffect(() => {
    load();
    if (user?.role === "SUPER_ADMIN") {
      api.get("/organizations").then(response => {
        setOrganizations(response.data.data);
        if (response.data.data.length) setForm(current => ({ ...current, organizationId: response.data.data[0]._id }));
      }).catch(error => setMessage(error.response?.data?.message || "Unable to load organizations"));
    }
  }, []);

  async function submit(event) {
    event.preventDefault();
    try {
      await api.post("/knowledge-bases", form);
      setForm(current => ({ ...current, name: "", description: "" }));
      setMessage("Knowledge base created");
      load();
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to create knowledge base");
    }
  }

  return <>
    <div className="mb-7"><p className="eyebrow">KNOWLEDGE MANAGEMENT</p><h1 className="page-title">Knowledge bases</h1><p className="page-subtitle">Organize internal documents into searchable knowledge spaces.</p></div>
    {canCreate && <form onSubmit={submit} className="panel mb-6 grid gap-3 p-5 md:grid-cols-[1fr_2fr_auto]">
      {user?.role === "SUPER_ADMIN" && <select className="input-field md:col-span-3" value={form.organizationId} onChange={event=>setForm({...form,organizationId:event.target.value})} required><option value="">Select organization</option>{organizations.map(organization=><option key={organization._id} value={organization._id}>{organization.organizationName}</option>)}</select>}
      <input className="input-field" placeholder="Knowledge base name" value={form.name} onChange={event=>setForm({...form,name:event.target.value})} required/>
      <input className="input-field" placeholder="Description (optional)" value={form.description} onChange={event=>setForm({...form,description:event.target.value})}/>
      <button className="primary-button flex items-center justify-center gap-2"><Plus size={17}/>Create</button>
    </form>}
    {message && <p className="mb-4 text-sm text-slate-600">{message}</p>}
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{rows.map(row=><div key={row._id} className="panel p-5"><div className="mb-4 inline-flex rounded-xl bg-emerald-50 p-3 text-emerald-800"><BookOpen/></div><h3 className="font-semibold">{row.name}</h3><p className="mt-2 min-h-10 text-sm text-slate-500">{row.description || "No description added."}</p><p className="mt-4 text-xs text-slate-400">Created {new Date(row.createdAt).toLocaleDateString()}</p></div>)}</div>
    {!rows.length && <div className="panel p-10 text-center text-sm text-slate-500">No knowledge bases yet. Create one to start uploading documents.</div>}
  </>;
}
