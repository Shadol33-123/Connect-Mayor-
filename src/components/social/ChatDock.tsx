import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAcceptedFriends } from '@/hooks/useAcceptedFriends';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import Button from '@/components/ui/Button';

interface MessageRow { id: string; sender_id: string; receiver_id: string; body: string; created_at: string; }
const PAGE_SIZE = 50;

function useConversation(otherId: string | null) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !otherId) return;
      setLoading(true);
      const { data, error } = await supabase
        .from('messages')
        .select('id,sender_id,receiver_id,body,created_at')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: false })
        .limit(PAGE_SIZE);
      if (!active) return;
      if (!error && data) {
        const rows = (data as MessageRow[]).slice().reverse();
        setMessages(rows);
        setHasMore((data as MessageRow[]).length === PAGE_SIZE);
      }
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [user, otherId]);

  useEffect(() => {
    if (!user || !otherId) return;
    const channel = supabase.channel(`conv-${user.id}-${otherId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => {
        const m = payload.new as MessageRow;
        if ((m.sender_id === user.id && m.receiver_id === otherId) || (m.receiver_id === user.id && m.sender_id === otherId)) {
          setMessages(prev => [...prev, m]);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, otherId]);

  async function send(body: string) {
    if (!user || !otherId || !body.trim()) return;
    const text = body.trim();
    // Optimistic local append
    const temp: MessageRow = { id: crypto.randomUUID(), sender_id: user.id, receiver_id: otherId, body: text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, temp]);
    const { error } = await supabase.from('messages').insert({ sender_id: user.id, receiver_id: otherId, body: text });
    if (error) console.error(error.message);
  }

  async function loadMore() {
    if (!user || !otherId || messages.length === 0) return;
    const oldest = messages[0];
    const { data, error } = await supabase
      .from('messages')
      .select('id,sender_id,receiver_id,body,created_at')
      .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${user.id})`)
      .lt('created_at', oldest.created_at)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);
    if (!error && data) {
      const older = (data as MessageRow[]).slice().reverse();
      setMessages(prev => [...older, ...prev]);
      setHasMore((data as MessageRow[]).length === PAGE_SIZE);
    }
  }

  return { messages, loading, send, hasMore, loadMore };
}

export default function ChatDock() {
  const { user } = useAuth();
  const friends = useAcceptedFriends();
  const [open, setOpen] = useState(false);
  const [activeFriend, setActiveFriend] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [friendSearch, setFriendSearch] = useState('');
  const { messages, send, hasMore, loadMore } = useConversation(activeFriend);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  // Persistencia de last_seen usando tabla message_reads
  const [reads, setReads] = useState<Record<string,string>>({});
  // Cargar registros de message_reads propios
  useEffect(() => {
    async function loadReads() {
      if (!user) return;
      const { data, error } = await supabase
        .from('message_reads')
        .select('other_id,last_seen_at')
        .eq('viewer_id', user.id);
      if (!error && data) {
        const map: Record<string,string> = {};
        for (const r of data as any[]) map[r.other_id] = r.last_seen_at;
        setReads(map);
      }
    }
    loadReads();
  }, [user]);

  // Actualizar last_seen al abrir conversación
  useEffect(() => {
    async function touch() {
      if (!user || !activeFriend) return;
      const now = new Date().toISOString();
      setReads(r => ({ ...r, [activeFriend]: now }));
      const { error } = await supabase.from('message_reads').upsert({ viewer_id: user.id, other_id: activeFriend, last_seen_at: now });
      if (error) console.error(error.message);
    }
    touch();
  }, [activeFriend, user]);

  // Unread: mensajes cuyo created_at > last_seen y cuyo sender sea el otro usuario.
  const unread = (otherId: string) => {
    const lastSeenAt = reads[otherId];
    // Buscar último mensaje de la pareja donde sender sea el otro
    const lastMsg = messages.filter(m => (m.sender_id === otherId && m.receiver_id === user?.id) || (m.receiver_id === otherId && m.sender_id === user?.id)).slice(-1)[0];
    if (!lastMsg) return false;
    // Si conversación activa y ya hemos actualizado el read, no mostrar
    if (activeFriend === otherId) return false;
    if (!lastSeenAt) return true; // no existe registro -> todo no leído
    return new Date(lastMsg.created_at) > new Date(lastSeenAt);
  };

  const filteredFriends = useMemo(() => {
    const q = friendSearch.trim().toLowerCase();
    const list = friends.data || [];
    if (!q) return list;
    return list.filter((f: any) => (f.username || '').toLowerCase().includes(q) || (f.display_name || '').toLowerCase().includes(q));
  }, [friends.data, friendSearch]);

  const unreadCount = useMemo(() => {
    return (friends.data || []).reduce((acc: number, f: any) => acc + (unread(f.user_id) ? 1 : 0), 0);
  }, [friends.data, reads, messages, activeFriend]);

  // Close on ESC
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!user) return null;

  return (
  <div className="fixed bottom-5 right-5 z-50" role="dialog" aria-label="Chat flotante">
    {!open && (
        <button
          onClick={()=>setOpen(true)}
      className="relative w-16 h-16 rounded-full bg-emerald-600 text-white shadow-2xl grid place-items-center hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300/60 transition-all duration-300"
          aria-label="Abrir chat"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M4 5h16v10a2 2 0 0 1-2 2H8l-4 3V7a2 2 0 0 1 2-2z" fill="currentColor"/>
          </svg>
      {unreadCount > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1.5 rounded-full bg-rose-600 text-[11px] font-semibold grid place-items-center shadow">{unreadCount}</span>}
        </button>
      )}
      {open && (
        <div
          className="w-[min(92vw,420px)] h-[min(70vh,560px)] md:w-[420px] md:h-[560px] rounded-2xl shadow-2xl flex flex-col border bg-white/85 backdrop-blur supports-[backdrop-filter]:bg-white/70 transition-all duration-300 ease-out"
          style={{ opacity: open ? 1 : 0, transform: open ? 'translateY(0) scale(1)' : 'translateY(8px) scale(0.98)' }}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-t-2xl">
            {(() => {
              const f = (friends.data || []).find((x: any) => x.user_id === activeFriend);
              if (f) {
                return (
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/20 grid place-items-center font-bold">
                      {(f.display_name?.[0] || f.username?.[0] || 'U').toUpperCase()}
                    </div>
                    <div className="leading-tight">
                      <div className="text-sm font-semibold">@{f.username}</div>
                      <div className="text-[10px] opacity-90">Amigos</div>
                    </div>
                  </div>
                );
              }
              return (
                <div className="text-sm font-semibold">Amigos ({(friends.data||[]).length})</div>
              );
            })()}
            <div className="flex items-center gap-2">
              {activeFriend && (
                <button onClick={()=>setActiveFriend(null)} className="px-2 py-1 text-[10px] rounded bg-white/10 hover:bg-white/20">← Amigos</button>
              )}
              <button onClick={()=>setOpen(false)} className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center focus-visible:ring-2 focus-visible:ring-white transition" aria-label="Cerrar chat">
                ✕
              </button>
            </div>
          </div>
          <div className="flex-1 flex">
            <aside className="w-44 border-r overflow-y-auto bg-slate-50/50">
              <div className="p-2 border-b bg-white/70">
                <input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Buscar amigos" className="w-full px-2 py-1 border rounded-lg text-[11px] focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              </div>
              <ul className="text-[11px]">
                {filteredFriends.map((f: any) => (
                  <li key={f.user_id} className="transition-all duration-300">
                    <button
                      onClick={()=>setActiveFriend(f.user_id)}
                      className={`w-full text-left px-2 py-3 hover:bg-white flex items-center gap-2 relative ${activeFriend===f.user_id?'bg-white shadow-inner':''} transition-colors duration-200`}
                    >
                      <div className="w-8 h-8 rounded-full bg-slate-200 grid place-items-center text-[11px] font-semibold text-slate-700 overflow-hidden transition-all duration-200">
                        {(f.display_name?.[0] || f.username?.[0] || 'U').toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold truncate">@{f.username}</div>
                        <div className="truncate text-[10px] text-slate-500">{f.display_name || '—'}</div>
                      </div>
                      {unread(f.user_id) && <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />}
                    </button>
                  </li>
                ))}
                {(filteredFriends||[]).length === 0 && <li className="px-2 py-2 text-[10px] text-slate-400">Sin amigos</li>}
              </ul>
            </aside>
            <section className="flex-1 flex flex-col">
              {!activeFriend && <div className="p-3 text-xs text-slate-500">Selecciona un amigo para conversar.</div>}
              {activeFriend && (
                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-sm">
                  {hasMore && (
                    <div className="flex justify-center">
                      <button onClick={loadMore} className="text-[11px] text-blue-600 hover:underline">Cargar mensajes anteriores</button>
                    </div>
                  )}
                  {messages.map(m => (
                    <div key={m.id} className={`max-w-[75%] px-3 py-2 rounded-2xl text-xs shadow-sm ${m.sender_id===user.id?'bg-emerald-600 text-white ml-auto':'bg-white text-slate-700 border'}`}>{m.body}</div>
                  ))}
                  <div ref={endRef} />
                </div>
              )}
              <form
                onSubmit={e=>{e.preventDefault(); send(input); setInput('');}}
                className="p-2 border-t flex gap-2 bg-white/70"
              >
                <input
                  value={input}
                  onChange={e=>setInput(e.target.value)}
                  placeholder={(() => {
                    const f = (friends.data || []).find((x: any) => x.user_id === activeFriend);
                    return f ? `Mensaje para @${f.username}` : 'Escribe un mensaje';
                  })()}
                  className="flex-1 px-3 py-2 border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  disabled={!activeFriend}
                />
                <Button type="submit" className="text-xs" disabled={!activeFriend || !input.trim()}>Enviar</Button>
              </form>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
