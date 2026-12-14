import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://localhost:8080/api";
async function request(path, method = "GET", body, token, status = 200) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) headers["Content-Type"] = "application/json";
  const response = await fetch(base + path, { method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
  assert.equal(response.status, status, await response.clone().text());
  return response.json();
}
const stamp = Date.now();
const register = i => request("/auth/register", "POST", { name: "Test", email: `smoke${stamp}-${i}@example.com`, password: "TestPassword123" }, null, 201);
await request("/health");
const a = await register(1);
const b = await register(2);
assert.equal(a.user.role, "EMPLOYEE");
await request("/knowledge-bases", "POST", {name:"Denied"}, a.accessToken, 403);
await request("/organizations", "POST", {organizationName:`Smoke A ${stamp}`}, a.accessToken, 201);
await request("/organizations", "POST", {organizationName:`Smoke B ${stamp}`}, b.accessToken, 201);
const token = a.accessToken;
assert.equal((await request("/auth/me", "GET", null, token)).user.role, "ORGANIZATION_ADMIN");
await request("/organizations", "POST", {organizationName:"Denied"}, token, 403);
await request("/auth/me", "GET", null, token);
await request("/auth/me", "GET", null, null, 401);
const { data: kb } = await request("/knowledge-bases", "POST", { name: "HR" }, token, 201);
assert.equal((await request("/knowledge-bases", "GET", null, b.accessToken)).data.length, 0);
const form = new FormData();
form.append("knowledgeBaseId", kb._id);
form.append("files", new Blob(["Employees receive 20 paid leave days annually."]), "policy.txt");
const { data: [doc] } = await request("/documents/upload", "POST", form, token, 202);
await request(`/documents/${doc._id}`, "GET", null, b.accessToken, 404);
let completed = false;
for (let i = 0; i < 60; i++) {
  const { data: { document } } = await request(`/documents/${doc._id}`, "GET", null, token);
  if (document.processingStatus === "Failed") throw Error(document.processingError);
  if (document.processingStatus === "Completed") { completed = true; break; }
  await new Promise(resolve => setTimeout(resolve, 2000));
}
assert.ok(completed, "Worker timeout");
const { data: chat } = await request("/ai/chat", "POST", { question: "paid leave days", knowledgeBaseIds: [kb._id] }, token);
assert.ok(chat.message.sources.length);
assert.ok(chat.message.content.includes("20"));
await request(`/conversations/${chat.conversationId}`, "GET", null, b.accessToken, 404);
await request("/ai/search", "POST", { question: "paid leave", knowledgeBaseIds: [kb._id] }, b.accessToken, 403);
await request("/ai/feedback", "POST", { messageId: chat.message._id, rating: "helpful" }, token);
await request(`/documents/${doc._id}`, "DELETE", null, token);
console.log("Smoke test passed (test organizations remain in the database)");
