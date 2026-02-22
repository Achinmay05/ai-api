const express = require("express");
const axios = require("axios");
const multer = require("multer");
const fs = require("fs");
const pdfParse = require("pdf-parse");

const app = express();
app.use(express.json());

const upload = multer({ dest: "uploads/" });

/* ---------------------------
   ASK Endpoint
--------------------------- */

app.post("/ask", async (req, res) => {
  const { question } = req.body;

  const response = await axios.post("http://localhost:11434/api/generate", {
    model: "llama3",
    prompt: question,
    stream: false,
  });

  res.json({ answer: response.data.response });
});

/* ---------------------------
   TXT + PDF Upload Endpoint
--------------------------- */

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    let extractedText = "";

    const filePath = req.file.path;
    const fileType = req.file.mimetype;

    if (fileType === "text/plain") {
      extractedText = fs.readFileSync(filePath, "utf-8");
    } else if (fileType === "application/pdf") {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      extractedText = pdfData.text;
    } else {
      return res
        .status(400)
        .json({ error: "Only TXT and PDF files are allowed" });
    }
    extractedText = extractedText.slice(0, 5000);
    const prompt = `
    Based on the following document:

    ${extractedText}

    Provide a clear summary in simple terms.
    `;

    const response = await axios.post("http://localhost:11434/api/generate", {
      model: "llama3",
      prompt,
      stream: false,
    });

    res.json({ answer: response.data.response });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(5000, () => console.log("Server running on port 5000"));
