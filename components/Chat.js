import { supabase } from "@/utils/supabaseClient";
import { v4 as uuidv4 } from "uuid";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Message is required" });
  }

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: message }],
        stream: false,
      }),
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: `Groq API Error: ${response.statusText}` });
    }

    const data = await response.json();

    if (!data || !data.choices || data.choices.length === 0 || !data.choices[0].message) {
      return res.status(500).json({ error: "Invalid response from Groq API", data });
    }

    const aiReply = data.choices[0].message.content;

    // **Simpan pesan pengguna ke Supabase**
    const { error: userError } = await supabase.from("chat_messages").insert([
      { id: uuidv4(), sender: "user", content: message },
    ]);

    if (userError) {
      console.error("Supabase Error (User Message):", userError);
      return res.status(500).json({ error: "Failed to save user message", details: userError.message || userError });
    }

    // **Simpan balasan AI ke Supabase**
    const { error: aiError } = await supabase.from("chat_messages").insert([
      { id: uuidv4(), sender: "ai", content: aiReply },
    ]);

    if (aiError) {
      console.error("Supabase Error (AI Reply):", aiError);
      return res.status(500).json({ error: "Failed to save AI reply", details: aiError.message || aiError });
    }

    return res.status(200).json({ reply: aiReply });

  } catch (error) {
    console.error("Error fetching API:", error);
    return res.status(500).json({ error: "Internal Server Error", details: error.message || error });
  }
}
