import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bot, Copy, MessageSquare, Send, ThumbsDown, ThumbsUp } from "lucide-react";
import { api } from "../services/api";

export default function Chat() {
  const [knowledgeBases, setKnowledgeBases] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadSidebar(selectDefault = false) {
    try {
      const [kbResponse, conversationResponse] = await Promise.all([
        api.get("/knowledge-bases"), api.get("/conversations")
      ]);
      setKnowledgeBases(kbResponse.data.data);
      setConversations(conversationResponse.data.data);
      setSelectedIds(previous => {
        const bases = kbResponse.data.data;
        if (selectDefault && !previous.length && bases.length) {
          return [bases[0]._id];
        }
        return previous.filter(id => bases.some(kb => kb._id === id));
      });
    } catch (requestError) { setError(requestError.response?.data?.message || "Unable to load chat data"); }
  }

  useEffect(() => { loadSidebar(true); }, []);

  async function openConversation(id) {
    if (loading) return;
    setLoading(true);
    try {
      const response = await api.get(`/conversations/${id}`);
      setConversationId(id);
      setMessages(response.data.data.messages);
      setSelectedIds(response.data.data.conversation.knowledgeBaseIds || []);
    } catch (requestError) { setError(requestError.response?.data?.message || "Unable to open conversation"); }
    finally { setLoading(false); }
  }

  function newConversation() {
    setConversationId("");
    setMessages([]);
    setError("");
  }

  async function sendMessage(event) {
    event.preventDefault();
    if (!question.trim() || loading) return;
    const currentQuestion = question.trim();
    setQuestion("");
    setMessages(previous => [...previous, { role: "user", content: currentQuestion, temporary: true }]);
    setLoading(true);
    setError("");
    try {
      const response = await api.post("/ai/chat", {
        question: currentQuestion,
        conversationId: conversationId || undefined,
        knowledgeBaseIds: selectedIds,
        topK: 5
      });
      setConversationId(response.data.data.conversationId);
      setMessages(previous => [
        ...previous.filter(message => !message.temporary),
        { role: "user", content: currentQuestion },
        response.data.data.message
      ]);
      loadSidebar();
    } catch (requestError) {
      setMessages(previous => previous.filter(message => !message.temporary));
      setError(requestError.response?.data?.message || "Unable to generate an answer");
      setQuestion(currentQuestion);
    } finally { setLoading(false); }
  }

  async function rateMessage(messageId, rating) {
    try { await api.post("/ai/feedback", { messageId, rating }); setMessages(rows => rows.map(row => row._id === messageId ? {...row, feedback: rating} : row)); }
    catch (requestError) { setError(requestError.response?.data?.message || "Unable to save feedback"); }
  }

  return <div className="grid min-h-[calc(100vh-150px)] gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
    <aside className="panel flex flex-col p-4">
      <button disabled={loading} onClick={newConversation} className="secondary-button flex items-center justify-center gap-2"><MessageSquare size={16}/>New conversation</button>
      <p className="eyebrow mb-2 mt-6">KNOWLEDGE BASES</p>
      <div className="space-y-2">{knowledgeBases.map(kb=><label key={kb._id} className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={selectedIds.includes(kb._id)} onChange={event=>setSelectedIds(event.target.checked ? [...selectedIds,kb._id] : selectedIds.filter(id=>id!==kb._id))}/><span>{kb.name}</span></label>)}</div>
      <p className="eyebrow mb-2 mt-7">RECENT CONVERSATIONS</p>
      <div className="space-y-1">{conversations.map(item=><button key={item._id} disabled={loading} onClick={()=>openConversation(item._id)} className={`w-full truncate rounded-lg px-3 py-2 text-left text-sm ${conversationId===item._id ? "bg-emerald-50 text-emerald-900" : "text-slate-600 hover:bg-slate-50"}`}>{item.title}</button>)}</div>
    </aside>
    <section className="panel flex min-h-[650px] flex-col overflow-hidden">
      <div className="border-b border-slate-100 px-5 py-4"><div className="flex items-center gap-2 font-semibold"><Bot className="text-emerald-800" size={19}/> Knowledge Assistant</div><p className="mt-1 text-xs text-slate-500">Answers are grounded in the selected authorized documents.</p></div>
      <div className="flex-1 space-y-6 overflow-y-auto p-5">
        {!messages.length && <div className="flex h-full min-h-64 flex-col items-center justify-center text-center"><div className="rounded-2xl bg-emerald-50 p-4 text-emerald-800"><Bot size={30}/></div><h2 className="mt-4 text-lg font-semibold">Ask your organization’s knowledge</h2><p className="mt-2 max-w-md text-sm text-slate-500">Select one or more knowledge bases and ask a question about the documents uploaded by your organization.</p></div>}
        {messages.map((message,index)=><div key={message._id || index} className={message.role==="user" ? "ml-auto max-w-[85%]" : "max-w-[95%]"}>
          {message.role==="user" ? <div className="rounded-2xl rounded-br-sm bg-emerald-900 px-4 py-3 text-sm text-white">{message.content}</div> :
            <div className="rounded-2xl rounded-bl-sm bg-slate-50 p-4">
              <div className="prose prose-sm max-w-none text-slate-800"><ReactMarkdown disallowedElements={["img"]}>{message.content}</ReactMarkdown></div>
              {message.sources?.length>0 && <div className="mt-5 border-t border-slate-200 pt-3"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Sources</p><div className="grid gap-2 sm:grid-cols-2">{message.sources.map((source,sourceIndex)=><div key={sourceIndex} className="rounded-lg border border-slate-200 bg-white p-3"><p className="text-xs font-semibold text-slate-800">{source.documentName}</p><p className="mt-1 text-xs text-slate-500">Page {source.pageNumber} · Match {(source.score*100).toFixed(1)}%</p><p className="mt-2 line-clamp-3 text-xs text-slate-600">{source.content}</p></div>)}</div></div>}
              {message._id && <div className="mt-3 flex items-center gap-3 text-slate-400"><button title="Helpful" onClick={()=>rateMessage(message._id,"helpful")} className={message.feedback==="helpful" ? "text-emerald-700" : ""}><ThumbsUp size={15}/></button><button title="Not helpful" onClick={()=>rateMessage(message._id,"not-helpful")} className={message.feedback==="not-helpful" ? "text-rose-600" : ""}><ThumbsDown size={15}/></button><button title="Copy answer" onClick={()=>navigator.clipboard.writeText(message.content)}><Copy size={15}/></button></div>}
            </div>}
        </div>)}
        {loading && <div className="text-sm text-slate-500">Searching authorized documents and preparing an answer...</div>}
      </div>
      {error && <p className="px-5 pb-2 text-sm text-rose-600">{error}</p>}
      <form onSubmit={sendMessage} className="border-t border-slate-100 p-4"><div className="flex items-end gap-3 rounded-xl border border-slate-200 bg-white p-2 focus-within:border-emerald-700"><textarea value={question} onChange={event=>setQuestion(event.target.value)} onKeyDown={event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();sendMessage(event);}}} rows={2} placeholder="Ask a question about your documents..." className="max-h-36 min-h-12 flex-1 resize-y border-0 bg-transparent px-2 py-2 text-sm outline-none"/><button disabled={loading||!question.trim()} className="rounded-lg bg-emerald-900 p-3 text-white disabled:opacity-40"><Send size={17}/></button></div><p className="mt-2 text-center text-[11px] text-slate-400">AI responses can be inaccurate. Verify important details against the cited source.</p></form>
    </section>
  </div>;
}
