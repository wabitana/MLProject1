import { StateGraph } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { askPDF } from "./rag.js";

const llm = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL,
  temperature: 0.3,
  configuration: { baseURL: process.env.OPENAI_BASE_URL }
});

async function router(state) {
  const q = state.input.trim();

  if (/^(hi|hello|hey|yo)$/i.test(q)) return { route: "chat" };
  if (/pdf|document|page|section/i.test(q)) return { route: "pdf" };

  const decision = await llm.invoke([
    new SystemMessage("Reply only with CHAT or PDF"),
    new HumanMessage(q)
  ]);

  return { route: decision.content.includes("PDF") ? "pdf" : "chat" };
}

async function chatAgent(state) {
  const res = await llm.invoke([
    new SystemMessage("You are a friendly AI assistant."),
    new HumanMessage(state.input)
  ]);
  return { output: res.content };
}

async function pdfAgent(state) {
  return { output: await askPDF(state.input) };
}

export const agentGraph = new StateGraph({
  input: "",
  output: ""
})
  .addNode("router", router)
  .addNode("chat", chatAgent)
  .addNode("pdf", pdfAgent)
  .addConditionalEdges("router", s => s.route, {
    chat: "chat",
    pdf: "pdf"
  })
  .addEdge("chat", "__end__")
  .addEdge("pdf", "__end__")
  .setEntryPoint("router")
  .compile();
