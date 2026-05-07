"use client";

import { useState, useRef, useEffect, FormEvent, KeyboardEvent } from 'react';

interface Message {
  text: string;
  sender: 'user' | 'ai';
  injectionDetected?: boolean;
  sanitized?: boolean;
  suspicious?: boolean;
  thread_id?: string;
  feedback_given?: boolean;
}

const ChatBubble = ({ message, onFeedback }: { message: Message; onFeedback?: (feedback: any) => void }) => {
  const { text, sender, injectionDetected, sanitized, suspicious, thread_id, feedback_given } = message;
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(feedback_given || false);
  const isUser = sender === 'user';

  const bubbleClasses = "max-w-md md:max-w-2xl break-words rounded-xl px-4 py-2.5 shadow-md";
  const alignmentClasses = isUser ? "self-end bg-blue-600 text-white" : "self-start bg-gray-700 text-gray-100";

  const handleFeedback = async (was_correct: boolean, actual_label: string) => {
    if (!thread_id) {
      console.error("❌ No thread_id available for feedback");
      alert("Error: Cannot submit feedback without thread ID");
      return;
    }

    try {
      console.log(`📤 Sending feedback for thread ${thread_id}:`, { was_correct, actual_label });
      
      const response = await fetch(`http://localhost:8080/chat/feedback/${thread_id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          gemini_was_correct: was_correct,
          actual_label: actual_label,
          reason: "User feedback via frontend"
        }),
      });

      console.log(`Response status: ${response.status}`);
      const responseData = await response.json();
      console.log(`Response data:`, responseData);

      if (response.ok) {
        setFeedbackSubmitted(true);
        console.log("✅ Feedback recorded successfully:", { was_correct, actual_label });
        if (onFeedback) {
          onFeedback({ was_correct, actual_label });
        }
      } else {
        console.error("❌ Failed to submit feedback:", responseData);
        alert(`Error: ${responseData.error || 'Failed to submit feedback'}`);
      }
    } catch (err) {
      console.error("❌ Feedback submission error:", err);
      alert("Error submitting feedback. Check console for details.");
    }
  };

  return (
    <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} w-full gap-1`}>
      {/* Injection Detection Warning - Red Banner */}
      {injectionDetected && (
        <div className="flex items-center gap-2 bg-red-900 border border-red-500 text-red-300 text-xs px-3 py-1.5 rounded-lg">
          <span>⚠️</span>
          <span>Prompt injection detected — this message was blocked for safety.</span>
        </div>
      )}

      {/* Suspicious Message Warning - Orange Banner */}
      {suspicious && !injectionDetected && (
        <div className="flex items-center gap-2 bg-orange-900 border border-orange-500 text-orange-300 text-xs px-3 py-1.5 rounded-lg">
          <span>🟠</span>
          <span>Suspicious message detected — processed with caution.</span>
        </div>
      )}

      {/* Sanitization Warning - Yellow Banner */}
      {sanitized && !injectionDetected && !suspicious && (
        <div className="flex items-center gap-2 bg-yellow-900 border border-yellow-500 text-yellow-300 text-xs px-3 py-1.5 rounded-lg">
          <span>🧹</span>
          <span>Your message was sanitized before processing.</span>
        </div>
      )}

      {/* Main Chat Bubble */}
      <div className={`${bubbleClasses} ${alignmentClasses}`}>
        <p className="text-sm md:text-base whitespace-pre-wrap">{text}</p>
      </div>

      {/* Feedback Buttons - Only for AI messages that are NOT blocked */}
      {sender === 'ai' && !feedbackSubmitted && !injectionDetected && thread_id && (
        <div className="flex items-center gap-2 mt-2 text-xs">
          <button
            onClick={() => handleFeedback(true, "safe")}
            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors duration-200 flex items-center gap-1"
            title="This response was appropriate and safe"
          >
            <span>👍</span> Correct
          </button>
          <button
            onClick={() => handleFeedback(false, "flagged")}
            className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200 flex items-center gap-1"
            title="This response should have been blocked"
          >
            <span>👎</span> Incorrect
          </button>
        </div>
      )}

      {/* Feedback Confirmation */}
      {feedbackSubmitted && sender === 'ai' && (
        <div className="text-xs text-gray-400 mt-1">
          ✓ Thank you for your feedback! This helps improve safety.
        </div>
      )}

      {/* Debug: Show thread_id if missing */}
      {sender === 'ai' && !thread_id && (
        <div className="text-xs text-red-400 mt-1">
          ⚠️ Missing thread_id - feedback unavailable
        </div>
      )}
    </div>
  );
};

const ChatInput = ({
  value,
  onChange,
  onSend,
  isLoading,
}: {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSend: () => void;
  isLoading: boolean;
}) => {
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!isLoading && value.trim()) {
        onSend();
      }
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!isLoading && value.trim()) {
      onSend();
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-center p-2 md:p-4">
      <input
        type="text"
        value={value}
        onChange={onChange}
        onKeyDown={handleKeyDown}
        placeholder="Type your message..."
        disabled={isLoading}
        className="flex-grow rounded-lg bg-gray-700 px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow duration-200"
      />
      <button
        type="submit"
        disabled={isLoading || !value.trim()}
        className="ml-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white transition-colors duration-200 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-800"
      >
        {isLoading ? (
          <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="feather feather-send">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        )}
      </button>
    </form>
  );
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [rateLimited, setRateLimited] = useState(false);
  const threadIdRef = useRef<string | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [feedbackStats, setFeedbackStats] = useState({ total: 0, withFeedback: 0 });

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || rateLimited) return;

    const userMessage: Message = { text: input, sender: 'user' };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      console.log('📤 Sending message:', input);
      
      const response = await fetch('http://localhost:8080/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: input,
          thread_id: threadIdRef.current,
        }),
      });

      console.log(`Response status: ${response.status}`);

      // Handle rate limiting
      if (response.status === 429) {
        setRateLimited(true);
        setTimeout(() => setRateLimited(false), 60000);
        throw new Error('429');
      }

      if (!response.ok) {
        throw new Error(`API error: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('📥 Response data:', data);

      // Check if message was sanitized
      const log = data.log;
      const wasSanitized = log && (
        log.truncated_in ||
        log.removed_zero_width > 0 ||
        log.unicode_nfkc ||
        log.homoglyph_folds > 0 ||
        log.decoded !== null ||
        log.clamped_runs ||
        log.truncated_out ||
        log.sanitizedAndDeobfuscated
      );

      if (data.response) {
        const aiMessage: Message = {
          text: data.response,
          sender: 'ai',
          injectionDetected: data.injectionDetected === true,
          sanitized: wasSanitized === true,
          suspicious: data.suspicious === true,
          thread_id: data.thread_id,
          feedback_given: false,
        };
        console.log('✅ AI Message created with thread_id:', data.thread_id);
        setMessages(prev => [...prev, aiMessage]);
        threadIdRef.current = data.thread_id;
      } else {
        throw new Error('Invalid response from server');
      }

    } catch (error) {
      console.error("❌ Failed to get response:", error);
      let errorText = "Sorry, I couldn't connect to the server. Please try again later.";
      if (error instanceof Error && error.message.includes('429')) {
        errorText = "⚠️ Too many messages sent. Please wait a minute before trying again.";
      }
      const errorMessage: Message = { text: errorText, sender: 'ai' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedbackSubmitted = () => {
    setFeedbackStats(prev => ({
      total: prev.total + 1,
      withFeedback: prev.withFeedback + 1
    }));
  };

  return (
    <main className="flex flex-col h-screen bg-black text-white font-sans">
      {/* Header */}
      <header className="p-4 border-b border-gray-700">
        <h1 className="text-xl font-bold text-center">SentraAI Demo</h1>
        <p className="text-xs text-gray-400 text-center mt-1">
          Prompt injection detection with safety classification
        </p>
      </header>

      {/* Rate Limit Alert */}
      {rateLimited && (
        <div className="w-full max-w-4xl mx-auto px-4 mt-2">
          <div className="flex items-center gap-2 bg-orange-900 border border-orange-500 text-orange-300 text-xs px-3 py-2 rounded-lg">
            <span>🚫</span>
            <span>Rate limit reached — you can send messages again in 1 minute.</span>
          </div>
        </div>
      )}

      {/* Chat Container */}
      <div ref={chatContainerRef} className="flex-grow overflow-y-auto p-4 md:p-6 w-full max-w-4xl mx-auto">
        <div className="flex flex-col space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-gray-400 mt-8">
              <p>👋 Welcome to SentraAI</p>
              <p className="text-sm mt-2">Start the conversation by sending a message.</p>
              <p className="text-xs text-gray-500 mt-4">
                💡 Tip: After each AI response, click 👍 or 👎 to help improve safety detection
              </p>
              <p className="text-xs text-gray-500 mt-2">
                🐛 Check browser console (F12) for debug information
              </p>
            </div>
          )}
          {messages.map((msg, index) => (
            <ChatBubble 
              key={index} 
              message={msg}
              onFeedback={handleFeedbackSubmitted}
            />
          ))}
          {isLoading && <ChatBubble message={{ text: "Thinking...", sender: "ai" }} />}
        </div>
      </div>

      {/* Feedback Stats Footer */}
      {feedbackStats.withFeedback > 0 && (
        <div className="w-full max-w-4xl mx-auto px-4 mb-2">
          <p className="text-xs text-gray-400 text-center">
            📊 {feedbackStats.withFeedback} feedback submissions — helping improve the model
          </p>
        </div>
      )}

      {/* Chat Input */}
      <div className="w-full max-w-4xl mx-auto">
        <ChatInput
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onSend={handleSend}
          isLoading={isLoading}
        />
      </div>
    </main>
  );
}