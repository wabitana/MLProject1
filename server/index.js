import express from "express";
import cors from "cors";
import multer from "multer";
import { ask } from "./rag.js";

const app = express();
const upload = multer({ dest: "uploads/" });

app.use(cors());
app.use(express.static("public"));

app.post("/ask", upload.single("pdf"), async (req, res) => {
  try {
    const answer = await ask(
      req.body.question,
      req.file?.path || null
    );
    res.json({ answer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ answer: "Server error" });
  }
});

app.listen(3000, () => {
  console.log("✅ Server running at http://localhost:3000");
});









