import { useEffect, useState } from "react";
import { Building2, Plus } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../store/auth";

export default function Organizations() {
  const [organizations, setOrganizations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [departments, setDepartments] = useState([]);
  const [organizationName, setOrganizationName] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [message, setMessage] = useState("");
  const user = useAuth(state => state.user);
  const permissions = useAuth(state => state.permissions);
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  async function loadOrganizations() {
    try {
      const response = await api.get("/organizations");
      setOrganizations(response.data.data);
      if (!selectedId && response.data.data.length) setSelectedId(response.data.data[0]._id);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to load organizations");
    }
  }

  async function loadDepartments(organizationId) {
    if (!organizationId) return setDepartments([]);
    try {
      const response = await api.get("/organizations/departments/list", {
        params: isSuperAdmin ? { organizationId } : {}
      });
      setDepartments(response.data.data);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to load departments");
    }
  }

  useEffect(() => { loadOrganizations(); }, []);
  useEffect(() => { loadDepartments(selectedId); }, [selectedId]);

  async function createOrganization(event) {
    event.preventDefault();
    try {
      const response = await api.post("/organizations", { organizationName });
      setOrganizationName("");
      setMessage("Organization created");
      const me = await api.get("/auth/me");
      useAuth.getState().setMe(me.data);
      await loadOrganizations();
      setSelectedId(response.data.data._id);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to create organization");
    }
  }

  async function createDepartment(event) {
    event.preventDefault();
    try {
      await api.post("/organizations/departments", {
        departmentName,
        ...(isSuperAdmin ? { organizationId: selectedId } : {})
      });
      setDepartmentName("");
      setMessage("Department created");
      loadDepartments(selectedId);
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to create department");
    }
  }

  return <>
    <div className="mb-7"><p className="eyebrow">TENANT MANAGEMENT</p><h1 className="page-title">Organizations</h1><p className="page-subtitle">Manage organization workspaces and their departments.</p></div>
    {permissions.includes("organizations:create") && <form onSubmit={createOrganization} className="panel mb-6 flex flex-col gap-3 p-5 sm:flex-row">
      <input className="input-field" placeholder="New organization name" value={organizationName} onChange={event=>setOrganizationName(event.target.value)} required/>
      <button className="primary-button flex items-center justify-center gap-2"><Plus size={17}/>Create organization</button>
    </form>}
    {message && <p className="mb-4 text-sm text-slate-600">{message}</p>}
    <div className="grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
      <div className="space-y-3">{organizations.map(organization=><button key={organization._id} onClick={()=>setSelectedId(organization._id)} className={`panel flex w-full items-center gap-3 p-5 text-left ${selectedId===organization._id ? "border-emerald-700" : ""}`}><div className="rounded-xl bg-emerald-50 p-3 text-emerald-800"><Building2/></div><div className="min-w-0 flex-1"><p className="truncate font-semibold">{organization.organizationName}</p><p className="mt-1 text-xs text-slate-500">{organization.domain || "No domain configured"} · {organization.subscriptionPlan}</p></div><span className="text-xs text-slate-400">{organization.status}</span></button>)}</div>
      <div className="panel p-5"><h2 className="font-semibold">Departments</h2><p className="mt-1 text-xs text-slate-500">Departments belong to the selected organization.</p>
        {permissions.includes("settings:update") && <form onSubmit={createDepartment} className="mt-4 flex gap-2"><input className="input-field min-w-0" placeholder="Department name" value={departmentName} onChange={event=>setDepartmentName(event.target.value)} required/><button className="primary-button"><Plus size={17}/></button></form>}
        <div className="mt-4 space-y-2">{departments.map(department=><div key={department._id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">{department.departmentName}</div>)}</div>
        {!departments.length && <p className="mt-5 text-sm text-slate-400">No departments added yet.</p>}
      </div>
    </div>
  </>;
}
