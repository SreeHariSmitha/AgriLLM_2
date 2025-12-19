// ChatInitial.js – Guest Chat with ChatNavbar

import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import ChatNavbar from "../components/ChatNavbar";

function ChatInitial() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("bart");
  const [typing, setTyping] = useState(false);
  const [showPopup, setShowPopup] = useState(false);

  const navigate = useNavigate();
  const chatRef = useRef(null);

  const MESSAGE_LIMIT = 5;
  const authToken = localStorage.getItem("authToken"); // Check login

  const API = process.env.REACT_APP_BACKEND_URL;
  const MODEL = process.env.REACT_APP_MODEL_SERVER;


  // Redirect logged-in users to actual Chat page
  useEffect(() => {
    if (authToken) navigate("/chat");
  }, []);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessageCount = messages.filter((m) => m.sender === "user").length;

    if (userMessageCount >= MESSAGE_LIMIT) {
      setShowPopup(true);
      return;
    }

    const newMessage = { text: input, sender: "user" };
    setMessages((prev) => [...prev, newMessage]);
    setInput("");

    setTyping(true);

    try {
      const response = await fetch(`${MODEL}/${selectedModel}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: input }),
      });

      const data = await response.json();
      const botMessage = { text: data.response, sender: "sys" };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      console.error("Error fetching model response:", error);
    }

    setTyping(false);
  };


  return (
    <div className="flex flex-col min-h-screen max-h-screen bg-[#f4f6f0] font-custom tracking-tight">
      {/* NEW CHAT NAVBAR */}
      <ChatNavbar
        selectedModel={selectedModel}
        setSelectedModel={setSelectedModel}
      />

      {/* CHAT WINDOW */}
      <div
        ref={chatRef}
        className="flex-1 overflow-y-auto p-6 px-44 text-base leading-relaxed tracking-tight"
      >
        {messages.map((msg, index) => (
          <div
            key={index}
            className={`mb-4 ${
              msg.sender === "user" ? "text-right" : "text-left"
            }`}
          >
            <span
              className={`inline-block p-4 rounded-3xl shadow-sm ${
                msg.sender === "user"
                  ? "bg-[#bbc9a3] rounded-ee-none max-w-xl"
                  : "bg-[#8da465] text-white rounded-es-none"
              }`}
            >
              {msg.text}
            </span>
          </div>
        ))}

        {typing && (
          <div className="self-start text-left mb-2">
            <span className="inline-block p-3 bg-[#8da465] text-white rounded-3xl rounded-es-none shadow-sm">
              Typing...
            </span>
          </div>
        )}
      </div>

      {/* INPUT BAR */}
      <div className="p-6 bg-transparent pb-8 px-44">
        <div className="flex">
          <input
            type="text"
            value={input}
            maxLength={300}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 p-4 px-8 border border-gray-300 rounded-full bg-[#d1dbc1] text-base focus:outline-none focus:ring-2 focus:ring-[#769246]"
            placeholder="Type your message (guest limit: 5 messages)..."
          />

          <button
            onClick={handleSend}
            disabled={typing} // <-- disable when typing is true
            className={`ml-4 py-4 px-8 rounded-full shadow-sm font-semibold tracking-wide transition duration-300 
    ${
      typing
        ? "bg-gray-400 cursor-not-allowed"
        : "bg-[#769246] text-white hover:bg-[#627a3a]"
    }`}
          >
            {typing ? "..." : "Send"}
          </button>
        </div>

        <p className="text-center text-sm text-gray-600 mt-2">
          Messages used: {messages.filter((m) => m.sender === "user").length} /{" "}
          {MESSAGE_LIMIT}
        </p>
      </div>

      {/* LOGIN POPUP */}
      {showPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center font-custom tracking-tight">
          <div className="bg-white w-[350px] rounded-lg shadow-2xl p-6 relative">
            <button
              className="absolute top-2 right-2 text-gray-500 text-xl font-bold hover:text-black"
              onClick={() => setShowPopup(false)}
            >
              ✕
            </button>

            <h2 className="text-xl font-bold mb-2 text-[#3c581c] tracking-wide">
              Login Required
            </h2>

            <p className="mb-4 text-gray-700 leading-relaxed">
              You’ve reached the limit of 5 guest messages. Login to continue
              chatting without limits!
            </p>

            <button
              onClick={() => navigate("/login")}
              className="w-full py-2 bg-[#769246] text-white rounded-lg shadow-sm font-semibold hover:bg-[#5c7733]"
            >
              Login Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default ChatInitial;
