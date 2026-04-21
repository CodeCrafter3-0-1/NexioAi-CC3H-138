"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const starterPrompts = [
  "Improve my resume summary for a frontend role",
  "Give me 5 React interview questions",
  "Draft a short cover letter opening",
];

export default function LandingChatbot() {
  const [open, setOpen] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [messages, setMessages] = React.useState([
    {
      role: "assistant",
      content:
        "Hi, I am NEXIO AI. Ask anything about resume, interview prep, or cover letters.",
    },
  ]);
  const scrollRef = React.useRef(null);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function handleSend(customText) {
    const text = String(customText ?? input).trim();
    if (!text || loading) return;

    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data?.reply || "Please try again." },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Connection issue. Please try again." },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-[70] md:bottom-6 md:right-6">
      <AnimatePresence>
        {open ? (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="w-[calc(100vw-2rem)] max-w-sm overflow-hidden rounded-2xl border border-border/80 bg-background/95 shadow-2xl shadow-blue-900/25 backdrop-blur"
          >
            <div className="flex items-center justify-between border-b border-border/70 bg-gradient-to-r from-blue-500/15 via-cyan-500/10 to-transparent px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="rounded-lg border border-blue-300/30 bg-blue-300/10 p-1.5">
                  <Bot className="h-4 w-4 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold">NEXIO AI Assistant</p>
                  <p className="text-xs text-muted-foreground">Live career help</p>
                </div>
              </div>
              <Button size="icon-sm" variant="ghost" onClick={() => setOpen(false)} aria-label="Close chat">
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div ref={scrollRef} className="max-h-72 space-y-3 overflow-y-auto px-3 py-3">
              {messages.map((item, idx) => (
                <div
                  key={idx}
                  className={
                    item.role === "user"
                      ? "ml-8 rounded-xl rounded-br-sm border border-blue-300/30 bg-blue-400/15 px-3 py-2 text-sm"
                      : "mr-8 rounded-xl rounded-bl-sm border border-border/70 bg-card/85 px-3 py-2 text-sm"
                  }
                >
                  {item.content}
                </div>
              ))}
              {loading ? (
                <div className="mr-8 flex items-center gap-2 rounded-xl rounded-bl-sm border border-border/70 bg-card/85 px-3 py-2 text-sm text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-blue-500" />
                  Thinking...
                </div>
              ) : null}
            </div>

            <div className="border-t border-border/70 px-3 py-3">
              <div className="mb-2 flex flex-wrap gap-2">
                {starterPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="rounded-full border border-border/80 bg-card/80 px-3 py-1 text-xs text-muted-foreground transition hover:border-blue-300/40 hover:text-foreground"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="flex items-end gap-2">
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask for resume, interview, or cover letter help..."
                  className="min-h-10 resize-none bg-background/70"
                  rows={1}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />
                <Button
                  size="icon"
                  className="bg-blue-500 text-slate-950 hover:bg-blue-400"
                  disabled={loading || !input.trim()}
                  onClick={() => handleSend()}
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {!open ? (
        <motion.button
          type="button"
          whileHover={{ y: -2, scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2 rounded-full border border-blue-300/40 bg-blue-400/90 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-xl shadow-blue-900/35"
        >
          <MessageCircle className="h-4 w-4" />
          Chat with AI
        </motion.button>
      ) : null}
    </div>
  );
}
