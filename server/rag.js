import dotenv from "dotenv";
dotenv.config();

import fs from "fs";
import { createRequire } from "module";
import { ChatOpenAI } from "@langchain/openai";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";

// 🔥 REQUIRED for pdf-parse in ESM
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

// ---- LLM ----
const llm = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
  model: process.env.OPENAI_MODEL,
  temperature: 0.2,
});

// ---- Read PDF ----
async function readPDF(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return data.text || "";
}

// ---- Main function ----
export async function ask(question, pdfPath) {
  // 🟢 Normal chat (no PDF)
  if (!pdfPath) {
    const response = await llm.invoke([
      new SystemMessage("You are a helpful assistant."),
      new HumanMessage(question),
    ]);
    return response.content;
  }

  // 📄 PDF Q&A
  const pdfText = await readPDF(pdfPath);

  if (!pdfText.trim()) {
    return "I could not read the PDF.";
  }

  const response = await llm.invoke([
    new SystemMessage(
      "Answer ONLY using the PDF content. If not found, say 'I don't know.'"
    ),
    new HumanMessage(
      `PDF CONTENT:\n${pdfText.slice(0, 12000)}\n\nQUESTION:\n${question}`
    ),
  ]);

  return response.content;
}
