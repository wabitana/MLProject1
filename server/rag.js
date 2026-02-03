import dotenv from "dotenv";
dotenv.config();

import fs from "fs";
import path from "path";

/* ============================
   PDF.js (stable for Node 22)
============================ */
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";

pdfjs.GlobalWorkerOptions.workerSrc =
  "pdfjs-dist/legacy/build/pdf.worker.mjs";

/* ============================
   LangChain
============================ */
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";

/* ============================
   LLM
============================ */
const llm = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL,
  temperature: 0,
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL
  }
});

/* ============================
   Embeddings
============================ */
const embeddings = new OpenAIEmbeddings({
  apiKey: process.env.OPENAI_API_KEY,
  configuration: {
    baseURL: process.env.OPENAI_BASE_URL
  }
});

/* ============================
   Vector Store
============================ */
let vectorStore = null;
let fullDocumentText = "";

/**
 * Reset store on new upload
 */
export function resetVectorStore() {
  vectorStore = null;
  fullDocumentText = "";
}

/* ============================
   Load & Index PDF
============================ */
async function loadPDF() {
  if (vectorStore) return;

  const files = fs.readdirSync("./uploads");
  if (!files.length) throw new Error("No PDF uploaded");

  const pdfPath = path.join("./uploads", files[0]);
  const data = new Uint8Array(fs.readFileSync(pdfPath));

  const pdf = await pdfjs.getDocument({ data }).promise;

  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str).join(" ") + "\n";
  }

  if (!text.trim()) {
    throw new Error("PDF has no readable text");
  }

  fullDocumentText = text;

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200
  });

  const docs = await splitter.createDocuments([text]);

  vectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);
}

/* ============================
   Ask Question
============================ */
export async function askPDF(question) {
  if (!question?.trim()) return "Question is empty.";

  await loadPDF();

  const isSummary = /summary|summarize|explain|overview|in short/i.test(question);

  let context = "";

  if (isSummary) {
    // 🔥 Use entire document for summaries
    context = fullDocumentText.slice(0, 12000); // token-safe
  } else {
    // 🔍 RAG for specific questions
    const results = await vectorStore.similaritySearch(question, 5);
    if (!results.length) {
      return "No relevant information found in the PDF.";
    }
    context = results.map(r => r.pageContent).join("\n\n");
  }

  const response = await llm.invoke([
    new SystemMessage(
      "You are a helpful assistant. Answer ONLY using the provided PDF content. If the answer is not present, say 'I don't know'."
    ),
    new HumanMessage(`
PDF Content:
${context}

Question:
${question}
`)
  ]);

  return response.content ?? "No answer generated.";
}
