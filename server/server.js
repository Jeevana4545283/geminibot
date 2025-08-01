const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const Query = require("./models/Query");

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Google Generative AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY, {
  apiVersion: "v1beta" // Ensure this matches your Gemini API version
});

// Greeting detection function
const isGreeting = (prompt) => {
  const greetings = ["hi", "hello", "hey", "hola", "namaste"];
  return greetings.some(word => 
    prompt.toLowerCase().includes(word)
  );
};

// API Route to handle prompts
app.post("/api/ask", async (req, res) => {
  const { prompt } = req.body;
  console.log("📩 Prompt received:", prompt);

  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required." });
  }

  // Handle greetings
  if (isGreeting(prompt)) {
    const greetingResponse = "Hello Nobita! 😊 How can I assist you today?";
    console.log("✅ Custom greeting response");
    
    try {
      await new Query({ prompt, response: greetingResponse }).save();
      return res.json({ response: greetingResponse });
    } catch (err) {
      console.error("❌ MongoDB save error:", err);
    }
  }

  // Handle AI queries
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    console.log("✅ Gemini response:", text);

    await new Query({ prompt, response: text }).save();
    res.json({ response: text });
  } catch (err) {
    console.error("❌ Gemini API error:", err.message);
    res.status(500).json({
      error: "AI service unavailable",
      details: err.message
    });
  }
});

// Database connection and server start
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("✅ MongoDB connected");
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => console.error("❌ MongoDB connection failed:", err));

// Basic route for testing
app.get("/", (req, res) => {
  res.send("Doraemon AI Server is running 🚀");
});