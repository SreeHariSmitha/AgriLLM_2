// src/Screens/Chat.js
// Chat.js — Systematic fixes: single source of truth for API/Model URLs, guard checks, typing isolation,
// prevent duplicate fetches, 401-handling, safe rendering, disabled buttons while typing.

import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ChatNavbar from "../components/ChatNavbar";

function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("bart");
  const [typing, setTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const typingRef = useRef(null);
  const recognitionRef = useRef(null);
  const chatHistoryRef = useRef(null);
  const fetchAbortRef = useRef(null);

  // IMPORTANT: configure these env vars in your frontend .env
  // REACT_APP_BACKEND_URL should include the /api prefix if you use it that way (e.g. http://localhost:5000/api)
  // REACT_APP_MODEL_SERVER should point to the model server root (e.g. http://localhost:8000)
  const API = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000/api";
  const MODEL = process.env.REACT_APP_MODEL_SERVER || "http://localhost:8000";

  const authToken = localStorage.getItem("authToken");

  // ---------- Helper: handle unauthorized response centrally ----------
  const handleUnauthorized = () => {
    localStorage.removeItem("authToken");
    // redirect to login
    navigate("/login");
  };

  // ---------- Stop typing animation when switching chats or unmount ----------
  useEffect(() => {
    // Clear any typing interval if user switched chat id
    if (typingRef.current) {
      clearInterval(typingRef.current);
      typingRef.current = null;
    }
    setTyping(false);
  }, [id]);

  useEffect(() => {
    return () => {
      if (typingRef.current) {
        clearInterval(typingRef.current);
        typingRef.current = null;
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      if (fetchAbortRef.current) {
        fetchAbortRef.current.abort();
      }
    };
  }, []);

  // ---------- Load history + messages (single, safe fetch flow) ----------
  useEffect(() => {
    if (!authToken) {
      navigate("/login");
      return;
    }

    // abort previous history fetch if still pending
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
    }
    fetchAbortRef.current = new AbortController();

    // fetch history once
    fetchHistory(fetchAbortRef.current.signal).catch((err) => {
      if (err.name === "AbortError") return;
      console.error("fetchHistory failed:", err);
    });

    // get messages for selected chat (only if valid id)
    if (id && id !== "undefined") {
      fetchMessages(id).catch((err) => {
        if (err.name === "AbortError") return;
        console.error("fetchMessages failed:", err);
      });
    } else {
      setMessages([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, authToken]); // re-run when id changes or authToken changed

  const fetchHistory = async (signal) => {
    const res = await fetch(`${API}/history`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: authToken ? `Bearer ${authToken}` : "",
      },
      signal,
    });
    if (res.status === 401) {
      handleUnauthorized();
      return;
    }
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`History fetch failed: ${res.status} ${text}`);
    }
    const data = await res.json();
    if (Array.isArray(data)) setHistory(data.reverse());
    else setHistory([]);
  };

  // ---------- Voice input (Speech Recognition) ----------
  const toggleListening = () => {
    // Guard: browser support
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    // If already listening: stop
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    // Start a new recognition session
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN"; // adjust if you need Hindi: "hi-IN"
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      // Put recognized text into input field (replace current)
      setInput(transcript);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const fetchMessages = async (conversationId) => {
    const res = await fetch(`${API}/history/${conversationId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: authToken ? `Bearer ${authToken}` : "",
      },
    });
    if (res.status === 401) {
      handleUnauthorized();
      return;
    }
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Messages fetch failed: ${res.status} ${text}`);
    }
    const data = await res.json();
    // The backend returns the conversation with .messages (array). Guard it.
    setMessages(Array.isArray(data.messages) ? data.messages : []);
  };

  // Scroll messages to bottom when messages update
  useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [messages]);

  // ---------- Create new chat ----------
  const createChat = async () => {
    if (typing) return; // disable while typing
    const name = prompt("Enter chat name:");
    if (!name) return;

    try {
      const res = await fetch(`${API}/create-history`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authToken ? `Bearer ${authToken}` : "",
        },
        body: JSON.stringify({ name }),
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Create chat failed: ${res.status} ${text}`);
      }

      const data = await res.json();
      if (data && data._id) {
        navigate(`/chat/${data._id}`);
        // refresh history
        await fetchHistory();
      } else {
        console.warn("create-history returned unexpected payload", data);
        await fetchHistory();
      }
    } catch (err) {
      console.error("createChat error:", err);
      alert("Failed to create chat. Check the console for details.");
    }
  };

  // ---------- Delete chat (and messages) ----------
  const deleteChat = async (chatId) => {
    const confirmDelete = window.confirm("Delete this chat permanently?");
    if (!confirmDelete) return;

    try {
      const res = await fetch(`${API}/history/${chatId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: authToken ? `Bearer ${authToken}` : "",
        },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Delete failed: ${res.status} ${text}`);
      }

      // if deleted the currently open chat navigate away
      if (id === chatId) {
        navigate("/chat");
        setMessages([]);
      }

      // refresh history
      await fetchHistory();
    } catch (err) {
      console.error("deleteChat error:", err);
      alert("Failed to delete chat.");
    }
  };

  // ---------- Save bot message helper ----------
  const saveBotMessage = async (msg) => {
    try {
      await fetch(`${API}/add-message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authToken ? `Bearer ${authToken}` : "",
        },
        body: JSON.stringify(msg),
      });
    } catch (err) {
      console.error("saveBotMessage failed:", err);
    }
  };

  // ---------- Send message (user) ----------
  const handleSend = async () => {
    if (!id) {
      alert("Create or select a chat first!");
      return;
    }
    if (!input.trim()) return;

    const userMessage = {
      text: input,
      sender: "user",
      conversationId: id,
    };

    // optimistic UI
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    try {
      // persist user message
      const sent = await fetch(`${API}/add-message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authToken ? `Bearer ${authToken}` : "",
        },
        body: JSON.stringify(userMessage),
      });

      if (sent.status === 401) {
        handleUnauthorized();
        return;
      }
      if (!sent.ok) {
        console.error("Failed to save user message (server returned non-ok).");
      }
    } catch (err) {
      console.error("Failed to save user message:", err);
    }

    // call model server
    setTyping(true);

    try {
      const res = await fetch(`${MODEL}/${selectedModel}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Some model servers may not require auth; if they do, add the header
          Authorization: authToken ? `Bearer ${authToken}` : "",
        },
        body: JSON.stringify({ query: userMessage.text }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Model server error: ${res.status} ${text}`);
      }
      const data = await res.json();

      // typing simulation with interval saved into typingRef
      const botMessage = { text: "", sender: "sys", conversationId: id };
      setMessages((prev) => [...prev, botMessage]);

      let idx = 0;
      typingRef.current = setInterval(() => {
        // guard if data.response is missing
        const resp =
          data && data.response ? data.response : String(data?.text ?? "");
        if (idx < resp.length) {
          botMessage.text += resp[idx];
          setMessages((prev) => [...prev.slice(0, -1), { ...botMessage }]);
          idx++;
        } else {
          // finished
          clearInterval(typingRef.current);
          typingRef.current = null;
          setTyping(false);
          // save final message
          saveBotMessage({ ...botMessage, text: resp });
        }
      }, 30);
    } catch (err) {
      console.error("Error while calling model:", err);
      setTyping(false);
      alert(
        "Failed to get response from model server. See console for details."
      );
    }
  };

  // ---------- UI ----------
  return (
    <div className="flex flex-col h-screen w-screen bg-[#f4f6f0] overflow-hidden font-custom">
      {/* NAVBAR */}
      <ChatNavbar
        selectedModel={selectedModel}
        setSelectedModel={setSelectedModel}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* SIDEBAR */}
        <div className="w-1/4 bg-[#dbe7cc] p-6 border-r overflow-y-auto text-[#24301a]">
          <button
            onClick={createChat}
            disabled={typing}
            className={`w-full py-2 px-4 rounded mb-6 font-custom transition ${
              typing
                ? "bg-[#9bb68a] opacity-50 cursor-not-allowed"
                : "bg-[#769246] text-white hover:bg-[#4f612f]"
            }`}
          >
            {typing ? (
              <div className="flex space-x-1 justify-center">
                <span className="typing-dot">•</span>
                <span className="typing-dot">•</span>
                <span className="typing-dot">•</span>
              </div>
            ) : (
              "New Chat"
            )}
          </button>

          <h2 className="text-xl font-custom text-[#24301a] mb-4 pl-3 border-l-4 border-[#769246]">
            Recents
          </h2>

          {history.map((item, i) => (
            <div
              key={item._id || i}
              className="flex items-center justify-between p-2 mb-3 rounded hover:bg-[#bbc9a3]"
            >
              <span
                onClick={() => navigate(`/chat/${item._id}`)}
                className="cursor-pointer flex-1"
              >
                {item.name || "Untitled"}
              </span>
              <button
                onClick={() => deleteChat(item._id)}
                className="text-red-700 hover:text-red-900 text-lg ml-2"
                title="Delete chat"
              >
                🗑
              </button>
            </div>
          ))}
        </div>

        {/* RIGHT PANEL */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {!id ? (
            <div className="flex-1 flex items-center justify-center text-xl text-[#24301a]">
              Create a new chat or select one from sidebar.
            </div>
          ) : (
            <>
              <div
                className="flex-1 overflow-y-auto px-44 py-6 space-y-4"
                ref={chatHistoryRef}
              >
                {Array.isArray(messages) && messages.length ? (
                  messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={
                        m.sender === "user" ? "text-right" : "text-left"
                      }
                    >
                      <span
                        className={`inline-block p-4 rounded-3xl shadow-sm max-w-[80%] ${
                          m.sender === "user"
                            ? "bg-[#bbc9a3] rounded-ee-none"
                            : "bg-[#8da465] text-white rounded-es-none"
                        }`}
                      >
                        {m.text}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-gray-600">
                    No messages yet for this chat.
                  </div>
                )}

                {typing && (
                  <div className="text-left">
                    <span className="inline-block p-4 bg-[#8da465] text-white rounded-3xl rounded-es-none">
                      Typing...
                    </span>
                  </div>
                )}
              </div>

              {/* INPUT BAR */}
              <div className="px-44 py-4 bg-[#f4f6f0] border-t shrink-0">
                <div className="flex">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="flex-1 p-4 px-8 bg-[#d1dbc1] border rounded-full focus:ring-2 focus:ring-[#769246]"
                    placeholder="Type your message…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !typing) handleSend();
                    }}
                  />

                  {/* Mic button for voice input */}
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={`ml-4 px-4 py-4 rounded-full text-white font-semibold flex items-center justify-center transition ${
                      isListening
                        ? "bg-red-500 hover:bg-red-600"
                        : "bg-[#769246] hover:bg-[#627a3a]"
                    }`}
                    title={
                      isListening
                        ? "Click to stop listening"
                        : "Click to speak your question"
                    }
                  >
                    {isListening ? (
                      "Stop"
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3z" />
                        <path d="M19 11a1 1 0 0 0-2 0 5 5 0 0 1-10 0 1 1 0 0 0-2 0 7 7 0 0 0 6 6.93V20H8a1 1 0 0 0 0 2h8a1 1 0 0 0 0-2h-3v-2.07A7 7 0 0 0 19 11z" />
                      </svg>
                    )}
                  </button>

                  <button
                    onClick={handleSend}
                    disabled={typing}
                    className={`ml-4 px-8 py-4 rounded-full text-white font-semibold flex items-center justify-center transition ${
                      typing
                        ? "bg-[#9bb68a] opacity-50 cursor-not-allowed"
                        : "bg-[#769246] hover:bg-[#627a3a]"
                    }`}
                  >
                    {typing ? (
                      <div className="flex space-x-1">
                        <span className="typing-dot">•</span>
                        <span className="typing-dot">•</span>
                        <span className="typing-dot">•</span>
                      </div>
                    ) : (
                      "Send"
                    )}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Chat;
