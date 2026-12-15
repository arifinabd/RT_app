"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Send, Loader2, AlertCircle, RotateCcw } from "lucide-react";

type Message = {
  id: string;
  user_id: string;
  isi_pesan: string;
  channel: string;
  created_at: string;
  status?: "sending" | "sent" | "error";
  profiles?: {
    nama: string;
    blok_rumah: string | null;
  } | null;
};

const CHANNELS = [
  { id: "umum", label: "Obrolan Umum" },
  { id: "jual_beli", label: "Jual Beli" },
  { id: "keamanan", label: "Keamanan & Ronda" },
];

export default function ChatPage() {
  const router = useRouter();
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const supabase = createClient();
  const bottomRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [channel, setChannel] = useState("umum");
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);
      setLoading(false);
    }

    init();
  }, [router, supabase]);

  useEffect(() => {
    if (!userId) return;

    async function fetchMessages() {
      const { data } = await supabase
        .from("messages")
        .select("*, profiles(nama, blok_rumah)")
        .eq("channel", channel)
        .order("created_at", { ascending: true })
        .limit(100);

      if (data) {
        setMessages(data as Message[]);
        setTimeout(
          () => bottomRef.current?.scrollIntoView({ behavior: "smooth" }),
          100
        );
      }
    }

    fetchMessages();

    const subscription = supabase
      .channel(`chat-${channel}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `channel=eq.${channel}`,
        },
        async (payload) => {
          const { data: newMsg } = await supabase
            .from("messages")
            .select("*, profiles(nama, blok_rumah)")
            .eq("id", payload.new.id)
            .single();

          if (newMsg) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg as Message];
            });
            setTimeout(
              () => bottomRef.current?.scrollIntoView({ behavior: "smooth" }),
              100
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [channel, userId, supabase]);

  async function sendMessage(isiPesan: string, existingTempId?: string) {
    if (!userId || !isiPesan.trim()) return;

    const tempId = existingTempId || `temp-${Date.now()}`;
    const optimisticMsg: Message = {
      id: tempId,
      user_id: userId,
      isi_pesan: isiPesan.trim(),
      channel,
      created_at: new Date().toISOString(),
      status: "sending",
    };

    if (existingTempId) {
      setMessages((prev) =>
        prev.map((m) => (m.id === existingTempId ? optimisticMsg : m))
      );
    } else {
      setMessages((prev) => [...prev, optimisticMsg]);
      setText("");
      setTimeout(
        () => bottomRef.current?.scrollIntoView({ behavior: "smooth" }),
        50
      );
    }

    const { data, error } = await supabase
      .from("messages")
      .insert({
        user_id: userId,
        isi_pesan: isiPesan.trim(),
        channel,
      })
      .select("*, profiles(nama, blok_rumah)")
      .single();

    if (error || !data) {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, status: "error" } : m))
      );
    } else {
      setMessages((prev) => {
        const withoutDup = prev.filter((m) => m.id !== data.id);
        return withoutDup.map((m) =>
          m.id === tempId ? { ...(data as Message), status: "sent" } : m
        );
      });
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !text.trim() || sending) return;
    setSending(true);
    await sendMessage(text);
    setSending(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div
      className={
        isAdmin
          ? "max-w-4xl mx-auto my-4 h-[calc(100vh-7rem)] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
          : "h-screen flex flex-col bg-slate-50"
      }
    >
      <header className="bg-white border-b border-slate-200 shrink-0">
        {!isAdmin && (
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
            <Link
              href="/"
              className="p-2 -ml-2 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-slate-900">Chat Warga</h1>
              <p className="text-xs text-slate-500">
                Ruang interaksi & diskusi antar warga RT
              </p>
            </div>
          </div>
        )}

        <div
          className={`max-w-3xl mx-auto px-4 flex gap-2 overflow-x-auto ${
            isAdmin ? "py-3" : "pb-2"
          }`}
        >
          {CHANNELS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setChannel(c.id)}
              className={`text-xs font-medium px-3 py-1.5 rounded-full whitespace-nowrap transition ${
                channel === c.id
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-3xl mx-auto space-y-3">
          {messages.map((m) => {
            const isMe = m.user_id === userId;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${
                  isMe ? "items-end" : "items-start"
                }`}
              >
                {!isMe && (
                  <span className="text-[11px] text-slate-500 mb-0.5 px-1">
                    {m.profiles?.nama || "Warga"}{" "}
                    {m.profiles?.blok_rumah ? `(${m.profiles.blok_rumah})` : ""}
                  </span>
                )}
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                    isMe
                      ? "bg-emerald-600 text-white rounded-br-sm"
                      : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                  }`}
                >
                  <p className="whitespace-pre-line">{m.isi_pesan}</p>
                  <div
                    className={`flex items-center justify-end gap-1.5 text-[10px] mt-1 ${
                      isMe ? "text-emerald-100" : "text-slate-400"
                    }`}
                  >
                    {m.status === "sending" && (
                      <span className="inline-flex items-center gap-1">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Mengirim...
                      </span>
                    )}
                    {m.status === "error" && (
                      <button
                        type="button"
                        onClick={() => sendMessage(m.isi_pesan, m.id)}
                        className="inline-flex items-center gap-1 text-red-200 hover:text-white underline"
                      >
                        <AlertCircle className="w-3 h-3" />
                        Gagal, ketuk untuk ulangi
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>
                    )}
                    {(!m.status || m.status === "sent") && (
                      <span>
                        {new Date(m.created_at).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {messages.length === 0 && (
            <div className="text-center py-12 text-sm text-slate-400">
              Belum ada pesan di saluran ini. Mulai obrolan sekarang!
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 p-3 shrink-0">
        <form
          onSubmit={handleSend}
          className="max-w-3xl mx-auto flex items-center gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tulis pesan..."
            className="flex-1 px-4 py-2.5 bg-slate-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="p-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-full transition shrink-0"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </form>
      </footer>
    </div>
  );
}
