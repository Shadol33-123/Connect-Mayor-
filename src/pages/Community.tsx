import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/hooks/useAuth';
import FriendCard from '@/components/social/FriendCard';
import Skeleton from '@/components/ui/Skeleton';
import Button from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Link } from 'react-router-dom';

interface ProfileLite { user_id: string; username: string | null; display_name: string | null; avatar_url: string | null; total_xp: number; bio: string | null; }
interface FriendRequest { id: string; requester_id: string; receiver_id: string; status: 'pending'|'accepted'|'rejected'; }
interface Post { id: string; user_id: string; title: string; content: string; created_at: string; username: string; display_name: string; avatar_url: string; likes_count: number; comments_count: number; is_liked: boolean; is_saved: boolean; }
interface Comment { id: string; post_id: string; user_id: string; content: string; created_at: string; username: string; display_name: string; avatar_url: string; }

interface ProfileLite { user_id: string; username: string | null; display_name: string | null; avatar_url: string | null; total_xp: number; bio: string | null; }
interface FriendRequest { id: string; requester_id: string; receiver_id: string; status: 'pending'|'accepted'|'rejected'; }

function getState(reqs: FriendRequest[], myId: string, otherId: string): 'self'|'none'|'outgoing'|'incoming'|'accepted'|'rejected' {
  if (myId === otherId) return 'self';
  const r = reqs.find(r => (r.requester_id === myId && r.receiver_id === otherId) || (r.receiver_id === myId && r.requester_id === otherId));
  if (!r) return 'none';
  if (r.status === 'accepted') return 'accepted';
  if (r.status === 'pending' && r.requester_id === myId) return 'outgoing';
  if (r.status === 'pending' && r.receiver_id === myId) return 'incoming';
  if (r.status === 'rejected') return 'rejected';
  return 'none';
}

export default function Community() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [postFilter, setPostFilter] = useState<'all'|'friends'|'saved'|'mine'>('all');
  const qc = useQueryClient();
  const term = useMemo(() => q.trim().toLowerCase(), [q]);

  const profiles = useQuery<ProfileLite[]>({
    queryKey: ['community-search', term],
    queryFn: async () => {
      if (!term) return [];
      const { data, error } = await supabase
        .from('users_profile')
        .select('user_id, username, display_name, avatar_url, total_xp, bio')
        .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
        .order('total_xp', { ascending: false })
        .limit(40);
      if (error) throw error;
      return (data || []) as ProfileLite[];
    }
  });

  const requests = useQuery<FriendRequest[]>({
    queryKey: ['community-requests'],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('friend_requests')
        .select('id, requester_id, receiver_id, status')
        .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`);
      if (error) throw error;
      return (data || []) as FriendRequest[];
    },
    enabled: !!user
  });
  const friendIds = useMemo(() => {
    const me = user?.id;
    const acc = new Set<string>();
    (requests.data||[]).forEach(r => {
      if (r.status !== 'accepted') return;
      if (r.requester_id === me) acc.add(r.receiver_id);
      if (r.receiver_id === me) acc.add(r.requester_id);
    });
    return acc;
  }, [requests.data, user?.id]);

  const sendRequest = useMutation({
    mutationFn: async (otherId: string) => {
      if (!user) throw new Error('No auth');
      const { error } = await supabase.from('friend_requests').insert({ requester_id: user.id, receiver_id: otherId, status: 'pending' });
      if (error) throw error;
      await supabase.from('notifications').insert({ title: 'Solicitud de amistad', body: `Has recibido una solicitud de @${user.email?.split('@')[0]}`, user_id: otherId });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['community-requests'] }); }
  });

  const acceptRequest = useMutation({
    mutationFn: async (id: string) => {
      const { data: req, error: fetchErr } = await supabase.from('friend_requests').select('requester_id').eq('id', id).single();
      if (fetchErr) throw fetchErr;
      const { error } = await supabase.from('friend_requests').update({ status: 'accepted' }).eq('id', id);
      if (error) throw error;
      if (req) await supabase.from('notifications').insert({ title: 'Amistad aceptada', body: '¡Ahora son amigos!', user_id: req.requester_id });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['community-requests'] }); }
  });

  const rejectRequest = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('friend_requests').update({ status: 'rejected' }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['community-requests'] }); }
  });

  // Posts
  const posts = useQuery<Post[]>({
    queryKey: ['community-posts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('id, user_id, title, content, created_at')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      const postsData = data || [];
      // Get profiles
      const userIds = [...new Set(postsData.map(p => p.user_id))];
      const { data: profiles, error: pErr } = await supabase
        .from('users_profile')
        .select('user_id, username, display_name, avatar_url')
        .in('user_id', userIds);
      if (pErr) throw pErr;
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
      // Add counts and user flags
      const enriched = await Promise.all(postsData.map(async (p) => {
        const profile = profileMap.get(p.user_id);
        const [likesRes, commentsRes, myLikeRes, mySaveRes] = await Promise.all([
          supabase.from('post_likes').select('id', { count: 'exact' }).eq('post_id', p.id),
          supabase.from('comments').select('id', { count: 'exact' }).eq('post_id', p.id),
          user ? supabase.from('post_likes').select('id').eq('post_id', p.id).eq('user_id', user.id).single() : Promise.resolve({ data: null }),
          user ? supabase.from('post_saves').select('id').eq('post_id', p.id).eq('user_id', user.id).single() : Promise.resolve({ data: null })
        ]);
        return {
          ...p,
          username: profile?.username || null,
          display_name: profile?.display_name || null,
          avatar_url: profile?.avatar_url || null,
          likes_count: likesRes.count || 0,
          comments_count: commentsRes.count || 0,
          is_liked: !!myLikeRes.data,
          is_saved: !!mySaveRes.data
        };
      }));
      return enriched;
    }
  });

  const createPost = useMutation({
    mutationFn: async ({ title, content }: { title: string; content: string }) => {
      if (!user) throw new Error('No auth');
      const { error } = await supabase.from('posts').insert({ user_id: user.id, title, content });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['community-posts'] }); }
  });

  const toggleLike = useMutation({
    mutationFn: async (postId: string) => {
      if (!user) throw new Error('No auth');
      const { data: existing } = await supabase.from('post_likes').select('id').eq('post_id', postId).eq('user_id', user.id).single();
      if (existing) {
        const { error } = await supabase.from('post_likes').delete().eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('post_likes').insert({ post_id: postId, user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['community-posts'] }); }
  });

  const toggleSave = useMutation({
    mutationFn: async (postId: string) => {
      if (!user) throw new Error('No auth');
      const { data: existing } = await supabase.from('post_saves').select('id').eq('post_id', postId).eq('user_id', user.id).single();
      if (existing) {
        const { error } = await supabase.from('post_saves').delete().eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('post_saves').insert({ post_id: postId, user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['community-posts'] }); }
  });

  const [newPostTitle, setNewPostTitle] = useState('');
  const [newPostContent, setNewPostContent] = useState('');
  const [showCreatePost, setShowCreatePost] = useState(false);

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-8">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl">
        <div className="absolute inset-0 bg-gradient-to-r from-sky-50 via-emerald-50 to-indigo-50" />
        <div className="relative p-6 space-y-3">
          <h1 className="text-3xl font-bold tracking-tight">Comunidad</h1>
          <p className="text-sm text-slate-600">Explora perfiles y expande tu red profesional. Construye conexiones de valor.</p>
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1">
              <input
                value={q}
                onChange={e=>setQ(e.target.value)}
                placeholder="Buscar por usuario (@username) o nombre completo"
                className="w-full px-4 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
              />
              {profiles.isFetching && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-500">Buscando...</span>}
            </div>
            <div className="flex bg-white border rounded-xl px-2 py-1 shadow-sm text-xs">
              {(['all','friends','saved','mine'] as const).map(v => (
                <button key={v} onClick={()=>setPostFilter(v)} className={`px-3 py-2 rounded-lg ${postFilter===v ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
                  {v==='all'?'Todos':v==='friends'?'Amigos':v==='saved'?'Guardados':'Míos'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Card className="rounded-2xl p-6">
        {profiles.isLoading && <Skeleton className="h-24 w-full rounded-xl" />}
        {!profiles.isLoading && (profiles.data?.length || 0) === 0 && term && (
          <div className="text-sm text-slate-500">Sin resultados para “{term}”.</div>
        )}
        <div
          className="grid gap-6"
          style={{
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            alignItems: 'stretch',
            minHeight: '100px',
          }}
        >
          {(profiles.data || []).map(p => {
            const state = getState(requests.data||[], user?.id||'', p.user_id);
            return (
              <FriendCard
                key={p.user_id}
                userId={p.user_id}
                username={p.username}
                displayName={p.display_name}
                avatarUrl={p.avatar_url}
                xp={p.total_xp}
                bio={undefined}
                hideBio
                state={user ? state : 'none'}
                onSend={state === 'none' ? () => sendRequest.mutate(p.user_id) : undefined}
                onAccept={state === 'incoming' ? () => { const r = (requests.data||[]).find(r=>r.requester_id===p.user_id && r.receiver_id===user?.id && r.status==='pending'); if (r) acceptRequest.mutate(r.id); } : undefined}
                onReject={state === 'incoming' ? () => { const r = (requests.data||[]).find(r=>r.requester_id===p.user_id && r.receiver_id===user?.id && r.status==='pending'); if (r) rejectRequest.mutate(r.id); } : undefined}
                link={`/u/${p.username}`}
                // @ts-ignore
                style={{ height: '100%' }}
              />
            );
          })}
        </div>
      </Card>

      {/* Posts de la Comunidad */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Preguntas y Posts</h2>
            <p className="text-sm text-slate-600">Comparte conocimientos, haz preguntas y conecta con la comunidad.</p>
          </div>
          {user && (
            <Button onClick={() => setShowCreatePost(!showCreatePost)} className="px-4 py-2">
              {showCreatePost ? 'Cancelar' : 'Crear Post'}
            </Button>
          )}
        </div>

        {showCreatePost && user && (
          <Card className="rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-semibold">Crear nuevo post</h3>
            <input
              value={newPostTitle}
              onChange={e => setNewPostTitle(e.target.value)}
              placeholder="Título del post o pregunta"
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <textarea
              value={newPostContent}
              onChange={e => setNewPostContent(e.target.value)}
              placeholder="Contenido..."
              rows={4}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  if (newPostTitle.trim() && newPostContent.trim()) {
                    createPost.mutate({ title: newPostTitle, content: newPostContent });
                    setNewPostTitle('');
                    setNewPostContent('');
                    setShowCreatePost(false);
                  }
                }}
                disabled={createPost.isPending}
              >
                Publicar
              </Button>
              <Button variant="ghost" onClick={() => setShowCreatePost(false)}>
                Cancelar
              </Button>
            </div>
          </Card>
        )}

  <div className="space-y-4 relative">
          {posts.isLoading && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
          {(() => {
            let list = posts.data || [];
            if (postFilter === 'friends' && user) list = list.filter(p => friendIds.has(p.user_id));
            if (postFilter === 'saved' && user) list = list.filter(p => p.is_saved);
            if (postFilter === 'mine' && user) list = list.filter(p => p.user_id === user.id);
            return list.length > 0 ? (
            <div className="relative max-h-96 overflow-y-auto scrollbar-hide" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              <div className="space-y-4">
                {list.map(post => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onLike={() => toggleLike.mutate(post.id)}
                    onSave={() => toggleSave.mutate(post.id)}
                    user={user}
                  />
                ))}
              </div>
            </div>
            ) : (
              !posts.isLoading && (
                <Card className="rounded-2xl p-8 text-center space-y-3">
                  <div className="text-2xl">🗨️</div>
                  <div className="text-slate-700 font-medium">Aún no hay publicaciones</div>
                  <div className="text-slate-500 text-sm">Inicia la conversación compartiendo una pregunta o experiencia.</div>
                  {user && (
                    <div>
                      <Button onClick={() => setShowCreatePost(true)}>Crear tu primer post</Button>
                    </div>
                  )}
                </Card>
              )
            );
          })()}
          {/* Floating create post removed per request */}
        </div>
      </div>
    </div>
  );
}

function PostCard({ post, onLike, onSave, user }: { post: Post; onLike: () => void; onSave: () => void; user: any }) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);

  const loadComments = async () => {
    if (comments.length > 0) return;
    setLoadingComments(true);
    const { data, error } = await supabase
      .from('comments')
      .select('id, post_id, user_id, content, created_at')
      .eq('post_id', post.id)
      .order('created_at', { ascending: true });
    if (!error && data) {
      const userIds = [...new Set(data.map(c => c.user_id))];
      const { data: profiles } = await supabase
        .from('users_profile')
        .select('user_id, username, display_name, avatar_url')
        .in('user_id', userIds);
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
      const enriched = data.map(c => ({
        ...c,
        username: profileMap.get(c.user_id)?.username || null,
        display_name: profileMap.get(c.user_id)?.display_name || null,
        avatar_url: profileMap.get(c.user_id)?.avatar_url || null
      }));
      setComments(enriched);
    }
    setLoadingComments(false);
  };

  const addComment = async () => {
    if (!user || !newComment.trim()) return;
    const { error } = await supabase.from('comments').insert({
      post_id: post.id,
      user_id: user.id,
      content: newComment
    });
    if (!error) {
      setNewComment('');
      // Reload comments
      const { data } = await supabase
        .from('comments')
        .select('id, post_id, user_id, content, created_at')
        .eq('post_id', post.id)
        .order('created_at', { ascending: true });
      if (data) {
        const userIds = [...new Set(data.map(c => c.user_id))];
        const { data: profiles } = await supabase
          .from('users_profile')
          .select('user_id, username, display_name, avatar_url')
          .in('user_id', userIds);
        const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
        const enriched = data.map(c => ({
          ...c,
          username: profileMap.get(c.user_id)?.username || null,
          display_name: profileMap.get(c.user_id)?.display_name || null,
          avatar_url: profileMap.get(c.user_id)?.avatar_url || null
        }));
        setComments(enriched);
      }
    }
  };

  return (
    <Card className="rounded-2xl p-6 space-y-4">
      <div className="flex items-start gap-3">
        <Link to={`/u/${post.username}`} className="flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden">
            {post.avatar_url ? (
              <img src={post.avatar_url} alt={post.display_name || ''} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-sm font-bold text-slate-600">
                {(post.display_name || 'U')[0].toUpperCase()}
              </div>
            )}
          </div>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Link to={`/u/${post.username}`} className="font-semibold hover:underline">
              {post.display_name || post.username}
            </Link>
            <span>•</span>
            <span>{new Date(post.created_at).toLocaleDateString()}</span>
          </div>
          <h3 className="text-lg font-semibold mt-1">{post.title}</h3>
          <p className="text-slate-700 mt-2 whitespace-pre-wrap">{post.content}</p>
          <div className="flex items-center gap-2 mt-4">
            <button
              onClick={onLike}
              className={`px-3 py-1 rounded-full text-sm border transition-colors ${post.is_liked ? 'bg-red-50 text-red-600 border-red-200' : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'}`}
            >
              <span className="mr-1">❤️</span> {post.likes_count}
            </button>
            <button
              onClick={() => {
                setShowComments(!showComments);
                if (!showComments) loadComments();
              }}
              className="px-3 py-1 rounded-full text-sm border bg-white text-slate-600 hover:bg-slate-50 border-slate-200"
            >
              <span className="mr-1">💬</span> {post.comments_count}
            </button>
            {user && (
              <button
                onClick={onSave}
                className={`px-3 py-1 rounded-full text-sm border transition-colors ${post.is_saved ? 'bg-yellow-50 text-amber-600 border-amber-200' : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'}`}
              >
                {post.is_saved ? '⭐ Guardado' : '☆ Guardar'}
              </button>
            )}
          </div>
        </div>
      </div>

      {showComments && (
        <div className="border-t pt-4 space-y-3">
          {loadingComments && <Skeleton className="h-16 w-full rounded" />}
          {comments.map(comment => (
            <div key={comment.id} className="flex gap-3">
              <Link to={`/u/${comment.username}`} className="flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden">
                  {comment.avatar_url ? (
                    <img src={comment.avatar_url} alt={comment.display_name || ''} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-600">
                      {(comment.display_name || 'U')[0].toUpperCase()}
                    </div>
                  )}
                </div>
              </Link>
              <div className="flex-1">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Link to={`/u/${comment.username}`} className="font-semibold hover:underline">
                    {comment.display_name || comment.username}
                  </Link>
                  <span>{new Date(comment.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-slate-700 mt-1">{comment.content}</p>
              </div>
            </div>
          ))}
          {user && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                {(user.email?.[0] || 'U').toUpperCase()}
              </div>
              <div className="flex-1 flex gap-2">
                <input
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  placeholder="Escribe un comentario..."
                  className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyDown={e => e.key === 'Enter' && addComment()}
                />
                <Button onClick={addComment} disabled={!newComment.trim()}>
                  Comentar
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
