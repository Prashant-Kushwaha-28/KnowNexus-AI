import { useEffect, useState } from "react";
import {
  BrowserRouter,
  NavLink,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import {
  BookOpen,
  Bot,
  Building2,
  ChartNoAxesCombined,
  FileText,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../store/auth";
import ProtectedRoute from "../components/ProtectedRoute";
import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import Chat from "../pages/Chat";
import Documents from "../pages/Documents";
import UsersPage from "../pages/Users";
import KnowledgeBases from "../pages/KnowledgeBases";
import Organizations from "../pages/Organizations";
import Analytics from "../pages/Analytics";
import RoleDashboard from "../pages/RoleDashboard";
import JoinOrganization from "../pages/JoinOrganization";
import {Profile,PasswordRecovery} from "../pages/Account";
import {UserCircle, UserPlus} from "lucide-react";

const navigation = [
  {
    label: "Overview",
    path: "/",
    icon: ChartNoAxesCombined,
    permission: null,
  },
  { label: "AI Assistant", path: "/chat", icon: Bot, permission: "ai:chat" },
  {
    label: "Organizations",
    path: "/organizations",
    icon: Building2,
    permission: "organizations:read",
  },
  {
    label: "Knowledge Bases",
    path: "/knowledge-bases",
    icon: BookOpen,
    permission: "knowledgebases:read",
  },
  {
    label: "Documents",
    path: "/documents",
    icon: FileText,
    permission: "documents:read",
  },
  {
    label: "Team & Roles",
    path: "/users",
    icon: Users,
    permission: "users:read",
  },
  {
    label: "Analytics",
    path: "/analytics",
    icon: ChartNoAxesCombined,
    permission: "analytics:read",
  },
];

function MainLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, permissions, clearAuth, accessToken, setMe } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!accessToken) return;
    api
      .get("/auth/me")
      .then((response) => setMe(response.data))
      .catch(() => clearAuth());
  }, []);

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      /* local logout still clears the session */
    }
    clearAuth();
    navigate("/login");
  }

  const links = navigation.filter((item) =>
    (!item.permission || permissions.includes(item.permission)) && !(user?.role === "SUPER_ADMIN" && ["/documents","/knowledge-bases"].includes(item.path)),
  );

  links.push({label:"My profile",path:"/profile",icon:UserCircle});
  if(user?.role==="ORGANIZATION_ADMIN") links.push({label:"Join requests",path:"/join-requests",icon:UserPlus});
  if(user?.role==="EMPLOYEE"&&!user.organizationId) links.push({label:"Join organization",path:"/join-organization",icon:UserPlus});
  const theme={SUPER_ADMIN:"bg-slate-950",ORGANIZATION_ADMIN:"bg-indigo-950",KNOWLEDGE_MANAGER:"bg-teal-950",EMPLOYEE:"bg-blue-950"}[user?.role]||"bg-slate-950";
  return (
    <div className="min-h-screen bg-[#f5f7f5] text-slate-900">
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 ${theme} text-white p-5 transition-transform lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center gap-3 px-2 py-3">
          <div className="rounded-xl bg-emerald-900 p-2 text-white">
            <Bot size={22} />
          </div>
          <div>
            <p className="font-semibold">Enterprise RAG</p>
            <p className="text-xs text-slate-300">{user?.role?.replaceAll("_", " ")}</p>
          </div>
          <button
            className="ml-auto lg:hidden"
            onClick={() => setMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-8 space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? "bg-white/20 text-white" : "text-slate-200 hover:bg-white/10"}`
                }
              >
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
        </div>
        <div className="mt-auto rounded-xl bg-white/10 p-3">
          <p className="truncate text-sm font-medium">{user?.name}</p>
          <p className="mt-1 text-xs text-slate-500">
            {String(user?.role || "").replaceAll("_", " ")}
          </p>
          <button
            onClick={logout}
            className="mt-4 flex items-center gap-2 text-sm text-rose-600"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-5 backdrop-blur">
          <button className="lg:hidden" onClick={() => setMenuOpen(true)}>
            <Menu size={21} />
          </button>
          <div className="hidden text-sm text-slate-500 sm:block">
            <Building2 size={15} className="mr-2 inline" />{" "}
            {user?.organizationId
              ? "Organization workspace"
              : "Platform workspace"}
          </div>
          <div className="ml-auto text-sm font-medium">{user?.name}</div>
        </header>
        <main className="mx-auto max-w-7xl p-5 md:p-8">
          <Routes>
            <Route
              path="/"
              element={
                user?.role === "EMPLOYEE" && !user.organizationId ? <Navigate to="/join-organization" replace /> : <RoleDashboard />
              }
            />
            <Route
              path="/chat"
              element={
                <ProtectedRoute permission="ai:chat">
                  <Chat />
                </ProtectedRoute>
              }
            />
            <Route
              path="/organizations"
              element={
                <ProtectedRoute permission="organizations:read">
                  <Organizations />
                </ProtectedRoute>
              }
            />
            <Route
              path="/knowledge-bases"
              element={
                <ProtectedRoute permission="knowledgebases:read">
                  <KnowledgeBases />
                </ProtectedRoute>
              }
            />
            <Route
              path="/documents"
              element={
                <ProtectedRoute permission="documents:read">
                  <Documents />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute permission="users:read">
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute permission="analytics:read">
                  <Analytics />
                </ProtectedRoute>
              }
            />
            <Route path="/profile" element={<Profile/>}/>
            <Route path="/join-organization" element={user?.role==="EMPLOYEE"&&!user.organizationId?<JoinOrganization/>:<Navigate to="/" replace/>}/>
            <Route path="/join-requests" element={user?.role==="ORGANIZATION_ADMIN"?<JoinOrganization admin/>:<Navigate to="/" replace/>}/>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function AppRoutes() {
  const token = useAuth((state) => state.accessToken);
  return (
    <Routes>
      <Route path="/forgot-password" element={<PasswordRecovery/>}/>
      <Route path="/reset-password" element={<PasswordRecovery reset/>}/>
      <Route
        path="/login"
        element={token ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/register"
        element={token ? <Navigate to="/" replace /> : <Login register />}
      />
      <Route
        path="/*"
        element={token ? <MainLayout /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
