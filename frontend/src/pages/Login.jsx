import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bot } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../store/auth";

export default function Login({ register = false }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setAuth = useAuth(state => state.setAuth);
  const navigate = useNavigate();

  // function update(event) {
  //   setForm({ ...form, [event.target.name]: event.target.value });
  // }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await api.post(register ? "/auth/register" : "/auth/login", form);
      setAuth(response.data);
      navigate("/");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to continue. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f7f5] p-5">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-emerald-950 p-10 text-white md:flex">
          <div className="flex items-center gap-3"><Bot size={28}/><span className="text-lg font-semibold">Enterprise RAG</span></div>
          <div><p className="text-4xl font-semibold leading-tight">Your organization’s knowledge, one question away.</p><p className="mt-5 max-w-sm text-sm leading-6 text-emerald-100/75">Search trusted internal documents and get answers with source references.</p></div>
          <p className="text-xs text-emerald-100/60">Secure multi-tenant knowledge assistant</p>
        </div>
        <div className="p-7 md:p-12">
          <div className="mb-8 flex items-center gap-2 text-emerald-900 md:hidden"><Bot/><b>Enterprise RAG</b></div>
          <h1 className="text-2xl font-semibold">{register ? "Create employee account" : "Welcome back"}</h1>
          <p className="mt-2 text-sm text-slate-500">{register ? "Register as an employee to get started." : "Sign in to your knowledge workspace."}</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            {register && <Field label="Your name" name="name" value={form.name} onChange={update}/>}
            <Field label="Email address" name="email" type="email" value={form.email} onChange={update}/>
            <Field label="Password" name="password" type="password" value={form.password} onChange={update}/>
            {error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <button disabled={loading} className="primary-button w-full">{loading ? "Please wait..." : register ? "Register" : "Sign in"}</button>
          </form>
          {!register && <Link className="mt-4 block text-sm text-emerald-800" to="/forgot-password">Forgot password?</Link>}
          <p className="mt-6 text-center text-sm text-slate-500">{register ? "Already have an account?" : "New user?"} <Link className="font-semibold text-emerald-800" to={register ? "/login" : "/register"}>{register ? "Sign in" : "Register"}</Link></p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, ...props }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span><input {...props} required className="input-field"/></label>;
}
