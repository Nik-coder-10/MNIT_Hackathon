'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Send, X } from 'lucide-react';
import { api } from '@/lib/api-client';
import { useAuth } from './providers';

interface ChatMsg {
  role: 'user' | 'bot';
  text: string;
  quickReplies?: string[];
}

const WELCOME: ChatMsg = {
  role: 'bot',
  text: 'Hi! I can help with product search, cart, order tracking, cancellation, refunds, delivery, complaints, returns, payments and account questions.',
  quickReplies: ['Track my order', 'Request a refund', 'Talk to a human'],
};

export function ChatbotWidget() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let sid = window.sessionStorage.getItem('shopverse_chat_session');
    if (!sid) {
      sid = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem('shopverse_chat_session', sid);
    }
    setSessionId(sid);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setMessages((m) => [...m, { role: 'user', text: trimmed }]);
    setInput('');
    setSending(true);
    try {
      const data = await api<{ response: string; quickReplies: string[] }>('/api/chatbot/message', {
        method: 'POST',
        body: JSON.stringify({ message: trimmed, sessionId }),
      });
      setMessages((m) => [...m, { role: 'bot', text: data.response, quickReplies: data.quickReplies }]);
    } catch {
      setMessages((m) => [
        ...m,
        {
          role: 'bot',
          text: 'Sorry, I could not reach the support service right now. Please try again, or create a support ticket from Customer Support.',
          quickReplies: ['Talk to a human'],
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open ? (
        <section
          className="flex h-[480px] max-h-[75vh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl"
          aria-label="Shopverse assistant chat"
        >
          <header className="flex items-center justify-between bg-gray-900 px-4 py-3 text-white">
            <div>
              <p className="text-sm font-semibold">Shopverse Assistant</p>
              <p className="text-xs text-gray-400">Rule-based help · no real actions taken</p>
            </div>
            <button onClick={() => setOpen(false)} className="rounded p-1 hover:bg-gray-800" aria-label="Close chat">
              <X className="h-5 w-5" />
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-gray-50 px-3 py-3">
            {messages.map((m, i) => (
              <div key={i}>
                <div
                  className={
                    m.role === 'user'
                      ? 'ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand-600 px-3 py-2 text-sm text-white'
                      : 'mr-auto w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-sm text-ink shadow-card'
                  }
                >
                  {m.text}
                </div>
                {m.role === 'bot' && m.quickReplies?.length ? (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.quickReplies.map((q) => (
                      <button
                        key={q}
                        onClick={() => void send(q)}
                        className="rounded-full border border-brand-600 bg-white px-2.5 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {sending ? <p className="text-xs text-gray-400">Assistant is typing…</p> : null}
          </div>

          <div className="border-t border-gray-200 px-3 py-2">
            <Link
              href={user ? '/account/support' : '/login?next=/account/support'}
              className="block text-center text-xs font-medium text-brand-700 hover:underline"
              onClick={() => setOpen(false)}
            >
              {user ? 'Create a support ticket →' : 'Sign in to create a support ticket →'}
            </Link>
          </div>

          <form onSubmit={onSubmit} className="flex gap-2 border-t border-gray-200 p-3">
            <label htmlFor="chat-input" className="sr-only">Ask a question</label>
            <input
              id="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about orders, refunds…"
              className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              maxLength={500}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="rounded-md bg-brand-600 px-3 py-2 text-white hover:bg-brand-700 disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      ) : null}

      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg hover:bg-brand-700"
        aria-label={open ? 'Close assistant chat' : 'Open assistant chat'}
        aria-expanded={open}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
