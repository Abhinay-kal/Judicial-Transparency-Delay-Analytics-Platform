"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, X, Send, Bot, User, Loader2 } from "lucide-react";
import { ErrorBoundary } from "./ErrorBoundary";

type Message = {
  id: string;
  sender: "user" | "bot";
  text: string;
  isChart?: boolean;
};

function LegalCopilotContent() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      sender: "bot",
      text: "Hello! I am your Legal Copilot. Ask me anything about judges, advocates, or case delays.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: "user",
      text: input,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    // Simulate API response
    setTimeout(() => {
      setIsTyping(false);
      let botMessage: Message = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: "I found 45 cases related to that query. The average delay is 120 days.",
      };

      if (userMessage.text.toLowerCase().includes("chart") || userMessage.text.toLowerCase().includes("visual")) {
        botMessage = {
          id: (Date.now() + 1).toString(),
          sender: "bot",
          text: "Here is a breakdown of the adjournments for that specific judge.",
          isChart: true,
        };
      }

      setMessages((prev) => [...prev, botMessage]);
    }, 1500);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="absolute bottom-16 right-0 w-[350px] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-ink/10 dark:border-white/10 overflow-hidden flex flex-col tour-copilot"
            style={{ height: "500px" }}
          >
            {/* Header */}
            <div className="bg-ocean p-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Bot size={20} />
                <h3 className="font-bold font-display">Legal Copilot</h3>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white/80 hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-gray-950">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 ${
                      msg.sender === "user"
                        ? "bg-ocean text-white rounded-tr-sm"
                        : "bg-white dark:bg-gray-800 border border-ink/5 dark:border-white/5 shadow-sm rounded-tl-sm text-ink dark:text-white"
                    }`}
                  >
                    <p className="text-sm">{msg.text}</p>
                    {msg.isChart && (
                      <div className="mt-3 h-24 bg-slate-100 dark:bg-gray-700 rounded border border-ink/10 dark:border-white/10 flex items-end justify-around p-2 gap-1">
                        <div className="w-full bg-blue-400 rounded-t h-[40%]"></div>
                        <div className="w-full bg-blue-500 rounded-t h-[70%]"></div>
                        <div className="w-full bg-blue-600 rounded-t h-[30%]"></div>
                        <div className="w-full bg-blue-700 rounded-t h-[90%]"></div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-gray-800 border border-ink/5 dark:border-white/5 shadow-sm rounded-2xl rounded-tl-sm p-4 text-ink/50 dark:text-white/50">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 bg-white dark:bg-gray-900 border-t border-ink/10 dark:border-white/10">
              <form onSubmit={handleSend} className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a question..."
                  className="flex-1 bg-slate-100 dark:bg-gray-800 rounded-full px-4 py-2 text-sm text-ink dark:text-white focus:outline-none focus:ring-2 focus:ring-ocean border border-transparent"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isTyping}
                  className="bg-ocean text-white p-2 rounded-full hover:bg-ocean/90 transition-colors disabled:opacity-50"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 bg-ocean rounded-full shadow-lg flex items-center justify-center text-white hover:scale-105 transition-transform tour-copilot-trigger"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>
    </div>
  );
}

export function LegalCopilot() {
  return (
    <ErrorBoundary>
      <LegalCopilotContent />
    </ErrorBoundary>
  );
}
