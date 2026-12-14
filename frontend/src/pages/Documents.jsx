import { useEffect, useState } from "react";
import { FileUp, RefreshCw, Trash2 } from "lucide-react";
import { api } from "../services/api";
import { useAuth } from "../store/auth";

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [knowledgeBases, setKnowledgeBases] = useState([]);
  const [knowledgeBaseId, setKnowledgeBaseId] = useState("");
  const [files, setFiles] = useState([]);
  const [message, setMessage] = useState("");
  const canUpload = useAuth(state => state.permissions.includes("documents:create"));
  const canDelete = useAuth(state => state.permissions.includes("documents:delete"));
  const canReprocess = useAuth(state => state.permissions.includes("documents:update"));

  async function load() {
    try {
      const [documentResponse, kbResponse] = await Promise.all([api.get("/documents"), api.get("/knowledge-bases")]);
      setDocuments(documentResponse.data.data);
      setKnowledgeBases(kbResponse.data.data);
      setKnowledgeBaseId(previous => kbResponse.data.data.some(kb => kb._id === previous)
        ? previous : (kbResponse.data.data[0]?._id || ""));
    } catch (error) { setMessage(error.response?.data?.message || "Unable to load documents"); }
  }
  useEffect(() => { load(); const timer = setInterval(load, 5000); return () => clearInterval(timer); }, []);

  async function upload(event) {
    event.preventDefault();
    if (!files.length || !knowledgeBaseId) return setMessage("Select a knowledge base and at least one file");
    if (files.length > 10 || files.some(file => file.size > 10 * 1024 * 1024 || !/\.(pdf|docx|txt|csv|md)$/i.test(file.name))) {
      return setMessage("Select up to 10 supported files, maximum 10 MB each");
    }
    const body = new FormData();
    body.append("knowledgeBaseId", knowledgeBaseId);
    files.forEach(file => body.append("files", file));
    try {
      await api.post("/documents/bulk-upload", body);
      event.target.reset();
      setFiles([]); setMessage("Documents uploaded and queued for processing"); load();
    } catch (error) { setMessage(error.response?.data?.message || "Upload failed"); }
  }

  async function reprocess(id) {
    try { await api.post(`/documents/${id}/reprocess`); setMessage("Document queued for reprocessing"); load(); }
    catch (error) { setMessage(error.response?.data?.message || "Unable to reprocess document"); }
  }

  async function remove(id) {
    if (!window.confirm("Delete this document and its indexed chunks?")) return;
    try { await api.delete(`/documents/${id}`); load(); }
    catch (error) { setMessage(error.response?.data?.message || "Unable to delete document"); }
  }

  return <>
    <div className="mb-7"><p className="eyebrow">DOCUMENT MANAGEMENT</p><h1 className="page-title">Documents</h1><p className="page-subtitle">Upload files and monitor their ingestion status.</p></div>
    {canUpload && <form onSubmit={upload} className="panel mb-6 p-5">
      <div className="grid gap-3 md:grid-cols-[1fr_2fr_auto]">
        <select className="input-field" value={knowledgeBaseId} onChange={e=>setKnowledgeBaseId(e.target.value)} required><option value="">Select knowledge base</option>{knowledgeBases.map(kb=><option key={kb._id} value={kb._id}>{kb.name}</option>)}</select>
        <input className="input-field file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-emerald-800" type="file" multiple accept=".pdf,.docx,.txt,.csv,.md" onChange={e=>setFiles(Array.from(e.target.files || []))}/>
        <button className="primary-button flex items-center justify-center gap-2"><FileUp size={17}/>Upload files</button>
      </div>
      <p className="mt-3 text-xs text-slate-500">PDF, DOCX, TXT, CSV and Markdown. Maximum 10 MB per file.</p>
    </form>}
    {message && <p className="mb-4 text-sm text-slate-600">{message}</p>}
    <div className="panel overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-4 font-semibold">Uploaded documents ({documents.length})</div>
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Document</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Size</th><th className="px-5 py-3">Processing status</th><th className="px-5 py-3">Actions</th></tr></thead><tbody>{documents.map(document=><tr key={document._id} className="border-t border-slate-100"><td className="px-5 py-4 font-medium">{document.originalName}</td><td className="px-5 py-4 uppercase text-slate-500">{document.fileType}</td><td className="px-5 py-4 text-slate-500">{(document.fileSize/1024/1024).toFixed(2)} MB</td><td className="px-5 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs">{document.processingStatus}</span>{document.processingError && <p className="mt-1 max-w-xs text-xs text-rose-600">{document.processingError}</p>}</td><td className="px-5 py-4"><div className="flex gap-3">{canReprocess && <button title="Reprocess" onClick={()=>reprocess(document._id)}><RefreshCw size={16}/></button>}{canDelete && <button title="Delete" className="text-rose-600" onClick={()=>remove(document._id)}><Trash2 size={16}/></button>}</div></td></tr>)}</tbody></table></div>
      {!documents.length && <p className="p-8 text-center text-sm text-slate-500">No documents uploaded yet.</p>}
    </div>
  </>;
}
