import { useState, useRef, useEffect } from "react";
import { Send, X, MessageCircle, MoreHorizontal } from "lucide-react";
import { Message, BookingState, getInitialMessage, processMessage } from "@/lib/chatbot";
import { submitBooking } from "@/lib/api";
import ReactMarkdown from "react-markdown";

/**
 * SaaS-style Quick Reply Button
 */
const QuickAction = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    onClick={onClick}
    className="px-4 py-2 rounded-xl text-sm font-medium border border-primary/20 bg-primary/5 text-primary hover:bg-primary hover:text-white transition-all active:scale-95 duration-200"
  >
    {label}
  </button>
);

/**
 * Premium Typing Indicator with smooth bounce
 */
const TypingIndicator = () => (
  <div className="flex animate-message justify-start">
    <div className="bg-white border border-border/60 text-foreground rounded-2xl rounded-bl-sm px-4 py-3.5 shadow-sm">
      <div className="flex gap-1.5 items-center h-4">
        <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce [animation-delay:-0.3s]" />
        <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce [animation-delay:-0.15s]" />
        <span className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" />
      </div>
    </div>
  </div>
);

export default function ChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([getInitialMessage()]);
  const [input, setInput] = useState("");
  const [booking, setBooking] = useState<BookingState>({ step: "idle" });
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom with high-end smoothness
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
         bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [messages, isTyping, isOpen]);

  const send = async (text: string) => {
    if (!text.trim()) return;
    
    // Add User Message
    const userMsg: Message = { id: crypto.randomUUID(), role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    // Natural SaaS delay
    await new Promise((resolve) => setTimeout(resolve, 800 + Math.random() * 700));

    const { reply, booking: newBooking, bookingData } = processMessage(text, booking);
    setBooking(newBooking);
    
    // Add Bot Message
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "bot", text: reply },
    ]);
    setIsTyping(false);

    // Backend submission if booking complete
    if (bookingData) {
      try {
        const result = await submitBooking(bookingData);
        const confirmMsg = result.success
          ? "🎉 **Appointment request sent!** Our team will contact you shortly to confirm. Thank you! 😊"
          : "⚠️ We're having trouble reaching the booking server. Please call us directly at **+353 XXXXXXXX**.";

        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: "bot", text: confirmMsg },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "bot",
            text: "⚠️ System connection issue. Please give us a quick call to confirm your appointment! 😊",
          },
        ]);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isTyping) return;
    send(input);
  };

  const showQuickActions = booking.step === "idle" && !isTyping;

  return (
    <>
      {/* 🚀 Floating Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 w-16 h-16 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 active:scale-90 z-50 ${
          isOpen ? "bg-white text-foreground rotate-90" : "bg-primary text-white hover:scale-105"
        }`}
      >
        {isOpen ? <X className="w-8 h-8" /> : <MessageCircle className="w-8 h-8 fill-current" />}
        {!isOpen && messages.length === 1 && (
           <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full border-2 border-white animate-pulse" />
        )}
      </button>

      {/* 🏙️ Chat Window Container */}
      <div
        className={`fixed bottom-24 right-6 w-[92vw] sm:w-[420px] h-[640px] max-h-[75vh] bg-white rounded-[2rem] shadow-2xl overflow-hidden flex flex-col transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] z-50 origin-bottom-right ${
          isOpen 
            ? "translate-y-0 opacity-100 scale-100" 
            : "translate-y-12 opacity-0 scale-90 pointer-events-none"
        }`}
      >
        {/* 🏥 Premium SaaS Header */}
        <header className="px-6 py-5 bg-white border-b border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-secondary flex items-center justify-center text-2xl shadow-inner ring-1 ring-primary/10">
                🦷
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white shadow-sm" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-foreground leading-tight tracking-tight">Smile Dental Bot</h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <p className="text-xs text-muted-foreground font-medium">Virtual Assistant</p>
                <span className="text-[10px] text-primary/60">•</span>
                <span className="text-[10px] text-primary font-bold uppercase tracking-wider">Online</span>
              </div>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-secondary rounded-xl transition-colors text-muted-foreground">
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* 💬 Messages Area */}
        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-6 bg-slate-50/30 hide-scrollbar">
          {messages.map((msg, i) => (
            <div
              key={msg.id}
              className={`flex animate-message ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[85%] rounded-[1.25rem] px-5 py-3.5 text-[0.9375rem] leading-relaxed shadow-sm transition-all duration-200 ${
                  msg.role === "user"
                    ? "bg-primary text-white rounded-br-sm"
                    : "bg-white border border-border/60 text-foreground rounded-bl-sm"
                }`}
              >
                <ReactMarkdown
                  components={{
                    p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                    strong: ({ children }) => <strong className="font-bold text-inherit">{children}</strong>,
                    ul: ({ children }) => <ul className="list-disc ml-4 mb-2 space-y-1">{children}</ul>,
                    li: ({ children }) => <li>{children}</li>,
                  }}
                >
                  {msg.text}
                </ReactMarkdown>
              </div>
            </div>
          ))}

          {isTyping && <TypingIndicator />}

          {showQuickActions && (
            <div className="flex flex-wrap gap-2 pt-2 pb-1 animate-message">
              <QuickAction label="🏥 View Services" onClick={() => send("Show services")} />
              <QuickAction label="📅 Book Appointment" onClick={() => send("Book appointment")} />
              <QuickAction label="💰 Price List" onClick={() => send("Check prices")} />
            </div>
          )}

          <div ref={bottomRef} className="pt-2" />
        </div>

        {/* ⌨️ Input Area */}
        <div className="px-6 py-5 bg-white border-t border-border/50">
          <form onSubmit={handleSubmit} className="flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="How can we help you?"
              disabled={isTyping}
              className="flex-1 px-5 py-3.5 rounded-2xl bg-secondary/50 border-none text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 text-[0.9375rem] transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center hover:shadow-[0_4px_12px_rgba(76,175,80,0.3)] transition-all active:scale-90 disabled:opacity-40 disabled:hover:shadow-none"
            >
              <Send className="w-5 h-5 fill-current" />
            </button>
          </form>
          <div className="mt-3 text-center">
            <p className="text-[10px] text-muted-foreground/60 tracking-wide font-medium">
              Powered by Smile Dental Clinic Team
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
