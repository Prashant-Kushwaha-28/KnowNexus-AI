import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../store/auth";

const emptyForm = { name: "", email: "", password: "", roleName: "EMPLOYEE", organizationId: "" };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const permissions = useAuth(state => state.permissions);
  const currentUser = useAuth(state => state.user);
  const [organizations, setOrganizations] = useState([]);

  async function loadUsers() {
    try {
      const [userResponse, roleResponse] = await Promise.all([api.get("/users"), api.get("/users/roles")]);
      setUsers(userResponse.data.data);
      setRoles(roleResponse.data.data);
      if (currentUser?.role === "SUPER_ADMIN") {
        const organizationResponse = await api.get("/organizations");
        setOrganizations(organizationResponse.data.data);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load users");
    }
  }

  useEffect(() => { loadUsers(); }, []);

  async function addUser(event) {
    event.preventDefault();
    setLoading(true); setMessage(""); setError("");
    try {
      const response = await api.post("/users", {
        ...form,
        ...(currentUser?.role === "SUPER_ADMIN" ? {} : { organizationId: undefined })
      });
      setForm(emptyForm);
      setMessage(response.data.emailSent ? "User created and email sent" : "User created; email not delivered. Check SMTP configuration.");
      loadUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create user");
    } finally { setLoading(false); }
  }

  async function changeRole(id, roleName) {
    try {
      await api.put(`/users/${id}`, { roleName });
      setMessage("User role updated");
      loadUsers();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update role");
      loadUsers();
    }
  }

  async function removeUser(id) {
    if (!window.confirm("Delete this user?")) return;
    try { await api.delete(`/users/${id}`); loadUsers(); }
    catch (requestError) { setError(requestError.response?.data?.message || "Unable to delete user"); }
  }

  return <>
    <div className="mb-7"><p className="eyebrow">ACCESS MANAGEMENT</p><h1 className="page-title">Team & roles</h1><p className="page-subtitle">Create organization users and assign their application roles.</p></div>
    {permissions.includes("users:create") && <form onSubmit={addUser} className="panel mb-6 grid gap-3 p-5 md:grid-cols-5">
      {currentUser?.role === "SUPER_ADMIN" && <select className="input-field md:col-span-5" value={form.organizationId} onChange={e => setForm({...form, organizationId:e.target.value})}><option value="">Select organization</option>{organizations.map(organization => <option key={organization._id} value={organization._id}>{organization.organizationName}</option>)}</select>}
      <input className="input-field" placeholder="Full name" value={form.name} onChange={e => setForm({...form, name:e.target.value})} required/>
      <input className="input-field" type="email" placeholder="Email" value={form.email} onChange={e => setForm({...form, email:e.target.value})} required/>
      <input className="input-field" type="password" minLength="8" placeholder="Temporary password" value={form.password} onChange={e => setForm({...form, password:e.target.value})} required/>
      <select className="input-field" value={form.roleName} onChange={e => setForm({...form, roleName:e.target.value})}>
        {roles.filter(role => role.roleName !== "KNOWLEDGE_MANAGER").map(role => <option key={role._id} value={role.roleName}>{role.roleName.replaceAll("_", " ")}</option>)}
      </select>
      <button className="primary-button flex items-center justify-center gap-2" disabled={loading}><Plus size={17}/>{loading ? "Adding..." : "Add user"}</button>
    </form>}
    {message && <p className="mb-3 text-sm text-emerald-700">{message}</p>}
    {error && <p className="mb-3 text-sm text-rose-600">{error}</p>}
    <div className="panel overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-4 font-semibold">Organization users <span className="ml-1 text-sm font-normal text-slate-400">({users.length})</span></div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Name</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Role</th><th className="px-5 py-3">Status</th><th className="px-5 py-3"></th></tr></thead>
      <tbody>{users.map(user => <tr key={user.id} className="border-t border-slate-100"><td className="px-5 py-4 font-medium">{user.name}</td><td className="px-5 py-4 text-slate-500">{user.email}</td><td className="px-5 py-4">{permissions.includes("users:update") && user.role !== "SUPER_ADMIN" && (currentUser?.role === "SUPER_ADMIN" || user.role !== "ORGANIZATION_ADMIN") ? <select className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs" value={user.role || ""} onChange={event=>changeRole(user.id,event.target.value)}>{roles.map(role=><option key={role._id} value={role.roleName}>{role.roleName.replaceAll("_"," ")}</option>)}</select> : user.role?.replaceAll("_", " ")}</td><td className="px-5 py-4">{user.status}</td><td className="px-5 py-4 text-right">{permissions.includes("users:delete") && user.id !== currentUser?.id && user.role !== "SUPER_ADMIN" && (currentUser?.role === "SUPER_ADMIN" || user.role !== "ORGANIZATION_ADMIN") && <button onClick={() => removeUser(user.id)} className="text-rose-600"><Trash2 size={16}/></button>}</td></tr>)}</tbody></table></div>
      {!users.length && <p className="p-8 text-center text-sm text-slate-500">No users found.</p>}
    </div>
  </>;
}
