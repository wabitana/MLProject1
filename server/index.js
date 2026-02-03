import express from "express";
import cors from "cors";
import multer from "multer";
import dotenv from "dotenv";

import { askPDF, resetVectorStore } from "./rag.js";

dotenv.config();

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

/**
 * Upload PDF
 */
app.post("/upload", upload.single("pdf"), (req, res) => {
  resetVectorStore(); // reset memory on new PDF
  res.json({ message: "PDF uploaded successfully" });
});

/**
 * Ask Question
 */
app.post("/ask", async (req, res) => {
  try {
    const answer = await askPDF(req.body.question);

    res.json({
      answer: answer ? String(answer) : "No answer generated."
    });
  } catch (err) {
    console.error("ASK ERROR:", err);
    res.status(500).json({
      answer: "Server error while answering question."
    });
  }
});

app.listen(3000, () => {
  console.log("✅ Server running at http://localhost:3000");
});















