import { useState, useRef, useEffect } from "react";

// ── Mock Feed Data ────────────────────────────────────────────────────────────
const FEED = [
  {
    id: "p1",
    author: "jake_r",
    avatar: "J",
    time: "2h ago",
    content: "Lol did anyone see how Alex tripped in gym? 😂 Such a loser, no wonder nobody likes them.",
    likes: 14,
    isBullying: true,
    comments: [],
  },
  {
    id: "p2",
    author: "sunny_days",
    avatar: "S",
    time: "3h ago",
    content: "Just finished baking sourdough for the first time! Turned out pretty decent 🍞",
    likes: 42,
    isBullying: false,
    comments: ["looks amazing!", "recipe please 🙏"],
  },
  {
    id: "p3",
    author: "mike_t99",
    avatar: "M",
    time: "4h ago",
    content: "Spreading the word: nobody sit with @priya_k at lunch. She told Mrs. Davis about the party. Total snitch 🐀",
    likes: 8,
    isBullying: true,
    comments: [],
  },
  {
    id: "p4",
    author: "bookworm_ella",
    avatar: "E",
    time: "5h ago",
    content: "Just finished 'The Midnight Library' — highly recommend if you need a good cry 📚",
    likes: 67,
    isBullying: false,
    comments: ["One of my favorites!", "Adding to my list!"],
  },
  {
    id: "p5",
    author: "gamer_zach",
    avatar: "Z",
    time: "6h ago",
    content: "Let's all flood @new_kid_sam's account with comments. That freak doesn't belong here 🤡",
    likes: 3,
    isBullying: true,
    comments: [],
  },
];

const API = "http://localhost:4000";

// ── Chatbot Component ─────────────────────────────────────────────────────────
function Chatbot({ post, onClose, onSendDraftToPost }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [finalComment, setFinalComment] = useState(null);
  const bottomRef = useRef(null);

  // Initiate conversation on mount
  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: [], postContext: post.content }),
        });
        const data = await res.json();
        setMessages([{ role: "assistant", content: data.message.content }]);
      } catch {
        setMessages([{ role: "assistant", content: "⚠️ Could not connect to server. Make sure the Express backend is running." }]);
      }
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = { role: "user", content: input.trim() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updated, postContext: post.content }),
      });
      const data = await res.json();
      const assistantMsg = { role: "assistant", content: data.message.content };
      setMessages((prev) => [...prev, assistantMsg]);

      // Extract the final comment from the AI's structured FINAL_COMMENT: output
      if (data.message.content.includes("✅ Comment ready to post!")) {
        const match = data.message.content.match(/FINAL_COMMENT:\s*(.+?)(?=\n✅|\n\n|✅|$)/s);
        if (match) {
          setFinalComment(match[1].trim());
        } else {
          // Fallback: scan history for the last real draft (>20 chars, not a short confirmation)
          const lastDraft = [...updated]
            .reverse()
            .find((m) => m.role === "user" && m.content.trim().length > 20);
          setFinalComment(lastDraft ? lastDraft.content.trim() : userMsg.content);
        }
      }
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "⚠️ Error reaching server." }]);
    }
    setLoading(false);
  };

  const handleUseDraft = () => {
    onSendDraftToPost(post.id, finalComment);
    onClose();
  };

  return (
    <div style={styles.overlay}>
      <div style={styles.chatModal}>
        {/* Header */}
        <div style={styles.chatHeader}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={styles.botAvatar}>🤝</div>
            <div>
              <div style={styles.botName}>Comment Coach</div>
              <div style={styles.botSub}>Helping you respond to cyberbullying</div>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        {/* Context pill */}
        <div style={styles.contextPill}>
          <span style={{ opacity: 0.6, fontSize: 11 }}>Responding to post by </span>
          <strong style={{ fontSize: 11 }}>@{post.author}</strong>
        </div>

        {/* Messages */}
        <div style={styles.chatBody}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 12 }}>
              {m.role === "assistant" && <div style={styles.avatarSmall}>🤝</div>}
              <div style={m.role === "user" ? styles.userBubble : styles.botBubble}>
                {m.content}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: "flex", gap: 4, padding: "8px 0" }}>
              <div style={styles.avatarSmall}>🤝</div>
              <div style={styles.typingDot}>
                <span>●</span><span>●</span><span>●</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div style={styles.inputRow}>
          <textarea
            style={styles.textarea}
            placeholder="Type your draft comment…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            rows={2}
          />
          <button onClick={sendMessage} disabled={loading || !input.trim()} style={styles.sendBtn}>→</button>
        </div>

        {/* Post button appears when comment is ready */}
        {finalComment && (
          <div style={styles.postBanner}>
            <span style={{ fontSize: 13 }}>Comment ready! Review &amp; post it yourself ↓</span>
            <button onClick={handleUseDraft} style={styles.postBtn}>Use this comment</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Post Card Component ───────────────────────────────────────────────────────
function PostCard({ post, onOpenChat, onCommentPosted, pendingDraft, onClearDraft }) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const commentInputRef = useRef(null);

  // When a draft arrives from the chatbot, populate the input and scroll to it
  useEffect(() => {
    if (pendingDraft) {
      setCommentText(pendingDraft);
      setShowComments(true);
      setTimeout(() => commentInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
    }
  }, [pendingDraft]);

  const handlePost = async () => {
    if (!commentText.trim()) return;
    try {
      await fetch(`${API}/api/post-comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: post.id, comment: commentText.trim() }),
      });
      onCommentPosted(post.id, commentText.trim());
      setCommentText("");
      onClearDraft(post.id);
    } catch {
      alert("Failed to post comment. Check your server connection.");
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <div style={styles.avatar}>{post.avatar}</div>
        <div>
          <div style={styles.authorName}>@{post.author}</div>
          <div style={styles.postTime}>{post.time}</div>
        </div>
        {post.isBullying && <div style={styles.flagBadge}>⚠️ Flagged</div>}
      </div>

      <p style={styles.postContent}>{post.content}</p>

      <div style={styles.cardActions}>
        <button style={styles.actionBtn}>♡ {post.likes}</button>
        <button style={styles.actionBtn} onClick={() => setShowComments((v) => !v)}>
          💬 {post.comments.length}
        </button>
        {post.isBullying && (
          <button style={styles.coachBtn} onClick={() => onOpenChat(post)}>
            🤝 Comment Coach
          </button>
        )}
      </div>

      {showComments && post.comments.length > 0 && (
        <div style={styles.commentsSection}>
          {post.comments.map((c, i) => (
            <div key={i} style={styles.commentItem}>💬 {c}</div>
          ))}
        </div>
      )}

      {/* Comment input — always visible on flagged posts, shown on others when expanded */}
      {(post.isBullying || showComments) && (
        <div style={styles.commentInputArea} ref={commentInputRef}>
          {pendingDraft && (
            <div style={styles.draftLabel}>✏️ Suggested by Comment Coach — edit if you'd like, then post</div>
          )}
          <div style={styles.commentInputRow}>
            <textarea
              style={styles.commentTextarea}
              placeholder="Write a comment…"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              rows={2}
            />
            <button
              onClick={handlePost}
              disabled={!commentText.trim()}
              style={{ ...styles.postBtn, opacity: commentText.trim() ? 1 : 0.4, cursor: commentText.trim() ? "pointer" : "default" }}
            >
              Post
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [feed, setFeed] = useState(FEED);
  const [activeChatPost, setActiveChatPost] = useState(null);
  const [pendingDrafts, setPendingDrafts] = useState({}); // { postId: draftText }

  const handleCommentPosted = (postId, comment) => {
    setFeed((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, comment] } : p))
    );
  };

  const handleSendDraftToPost = (postId, draft) => {
    setPendingDrafts((prev) => ({ ...prev, [postId]: draft }));
  };

  const handleClearDraft = (postId) => {
    setPendingDrafts((prev) => { const next = { ...prev }; delete next[postId]; return next; });
  };

  return (
    <div style={styles.root}>
      {/* Topbar */}
      <header style={styles.topbar}>
        <div style={styles.topbarInner}>
          <div style={styles.logo}>Safer Social</div>
          <div style={styles.tagline}>A cyberbullying upstanding copilot</div>
        </div>
      </header>

      {/* Feed */}
      <main style={styles.main}>
        <div style={styles.feedHeader}>
          <h2 style={styles.feedTitle}>Your Feed</h2>
          <div style={styles.legend}>
            <span style={styles.legendDot} />
            Posts with <strong>⚠️ Flagged</strong> contain cyberbullying — click <strong>🤝 Comment Coach</strong> to respond
          </div>
        </div>
        {feed.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onOpenChat={setActiveChatPost}
            onCommentPosted={handleCommentPosted}
            pendingDraft={pendingDrafts[post.id] || null}
            onClearDraft={handleClearDraft}
          />
        ))}
      </main>

      {/* Chatbot Modal */}
      {activeChatPost && (
        <Chatbot
          post={activeChatPost}
          onClose={() => setActiveChatPost(null)}
          onSendDraftToPost={handleSendDraftToPost}
        />
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = {
  root: {
    fontFamily: "'Georgia', serif",
    background: "#0f1117",
    minHeight: "100vh",
    color: "#e8e6e1",
  },
  topbar: {
    background: "linear-gradient(135deg, #1a1d2e 0%, #0f1117 100%)",
    borderBottom: "1px solid #2a2d3e",
    padding: "0 20px",
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  topbarInner: {
    maxWidth: 640,
    margin: "0 auto",
    display: "flex",
    alignItems: "center",
    gap: 16,
    height: 56,
  },
  logo: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#a78bfa",
    letterSpacing: "-0.5px",
  },
  tagline: {
    fontSize: 12,
    color: "#6b7280",
    fontStyle: "italic",
  },
  main: {
    maxWidth: 640,
    margin: "0 auto",
    padding: "24px 16px",
  },
  feedHeader: {
    marginBottom: 20,
  },
  feedTitle: {
    fontSize: 20,
    fontWeight: "bold",
    margin: "0 0 8px",
    color: "#e8e6e1",
  },
  legend: {
    fontSize: 12,
    color: "#9ca3af",
    background: "#1a1d2e",
    border: "1px solid #2a2d3e",
    borderRadius: 8,
    padding: "8px 12px",
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: "#f59e0b",
    flexShrink: 0,
  },
  card: {
    background: "#1a1d2e",
    border: "1px solid #2a2d3e",
    borderRadius: 14,
    padding: "18px 20px",
    marginBottom: 16,
    transition: "border-color 0.2s",
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: "bold",
    fontSize: 16,
    flexShrink: 0,
  },
  authorName: {
    fontWeight: "600",
    fontSize: 14,
    color: "#e8e6e1",
  },
  postTime: {
    fontSize: 11,
    color: "#6b7280",
    marginTop: 2,
  },
  flagBadge: {
    marginLeft: "auto",
    background: "rgba(245,158,11,0.15)",
    border: "1px solid rgba(245,158,11,0.4)",
    color: "#f59e0b",
    fontSize: 11,
    fontWeight: "600",
    padding: "3px 10px",
    borderRadius: 20,
  },
  postContent: {
    fontSize: 15,
    lineHeight: 1.6,
    color: "#d1d5db",
    margin: "0 0 14px",
  },
  cardActions: {
    display: "flex",
    gap: 8,
    alignItems: "center",
  },
  actionBtn: {
    background: "transparent",
    border: "1px solid #2a2d3e",
    color: "#9ca3af",
    borderRadius: 20,
    padding: "5px 14px",
    fontSize: 13,
    cursor: "pointer",
  },
  coachBtn: {
    marginLeft: "auto",
    background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
    border: "none",
    color: "#fff",
    borderRadius: 20,
    padding: "6px 16px",
    fontSize: 13,
    fontWeight: "600",
    cursor: "pointer",
    boxShadow: "0 2px 12px rgba(167,139,250,0.3)",
  },
  commentsSection: {
    marginTop: 12,
    borderTop: "1px solid #2a2d3e",
    paddingTop: 12,
  },
  commentItem: {
    fontSize: 13,
    color: "#9ca3af",
    marginBottom: 6,
    background: "#0f1117",
    borderRadius: 8,
    padding: "6px 10px",
  },

  // Chatbot
  overlay: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.7)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    zIndex: 200,
    padding: "0 0 0 0",
  },
  chatModal: {
    width: "100%",
    maxWidth: 560,
    background: "#1a1d2e",
    borderRadius: "20px 20px 0 0",
    border: "1px solid #2a2d3e",
    display: "flex",
    flexDirection: "column",
    maxHeight: "80vh",
    boxShadow: "0 -8px 40px rgba(0,0,0,0.6)",
  },
  chatHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "16px 20px",
    borderBottom: "1px solid #2a2d3e",
  },
  botAvatar: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 20,
  },
  botName: {
    fontWeight: "700",
    fontSize: 15,
    color: "#e8e6e1",
  },
  botSub: {
    fontSize: 11,
    color: "#6b7280",
  },
  closeBtn: {
    background: "transparent",
    border: "1px solid #2a2d3e",
    color: "#9ca3af",
    borderRadius: "50%",
    width: 32,
    height: 32,
    cursor: "pointer",
    fontSize: 14,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  contextPill: {
    background: "rgba(245,158,11,0.08)",
    borderBottom: "1px solid rgba(245,158,11,0.2)",
    padding: "6px 20px",
    fontSize: 12,
    color: "#f59e0b",
  },
  chatBody: {
    flex: 1,
    overflowY: "auto",
    padding: "16px 20px",
  },
  avatarSmall: {
    width: 28,
    height: 28,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 14,
    flexShrink: 0,
    marginRight: 8,
    marginTop: 2,
  },
  botBubble: {
    background: "#0f1117",
    border: "1px solid #2a2d3e",
    borderRadius: "4px 16px 16px 16px",
    padding: "10px 14px",
    fontSize: 14,
    lineHeight: 1.6,
    color: "#d1d5db",
    maxWidth: "80%",
  },
  userBubble: {
    background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
    borderRadius: "16px 4px 16px 16px",
    padding: "10px 14px",
    fontSize: 14,
    lineHeight: 1.6,
    color: "#fff",
    maxWidth: "80%",
  },
  typingDot: {
    display: "flex",
    gap: 4,
    padding: "10px 14px",
    background: "#0f1117",
    border: "1px solid #2a2d3e",
    borderRadius: "4px 16px 16px 16px",
    color: "#a78bfa",
    fontSize: 10,
    animation: "pulse 1.2s infinite",
  },
  inputRow: {
    display: "flex",
    gap: 8,
    padding: "12px 16px",
    borderTop: "1px solid #2a2d3e",
    alignItems: "flex-end",
  },
  textarea: {
    flex: 1,
    background: "#0f1117",
    border: "1px solid #2a2d3e",
    borderRadius: 12,
    color: "#e8e6e1",
    padding: "10px 14px",
    fontSize: 14,
    resize: "none",
    fontFamily: "Georgia, serif",
    outline: "none",
    lineHeight: 1.5,
  },
  sendBtn: {
    background: "linear-gradient(135deg, #7c3aed, #a78bfa)",
    border: "none",
    color: "#fff",
    borderRadius: "50%",
    width: 40,
    height: 40,
    fontSize: 18,
    cursor: "pointer",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  postBanner: {
    background: "rgba(167,139,250,0.1)",
    borderTop: "1px solid rgba(167,139,250,0.3)",
    padding: "10px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  postBtn: {
    background: "#7c3aed",
    border: "none",
    color: "#fff",
    borderRadius: 20,
    padding: "6px 18px",
    fontWeight: "bold",
    fontSize: 13,
    cursor: "pointer",
  },
  commentInputArea: {
    marginTop: 12,
    borderTop: "1px solid #2a2d3e",
    paddingTop: 12,
  },
  draftLabel: {
    fontSize: 11,
    color: "#a78bfa",
    marginBottom: 8,
    fontStyle: "italic",
  },
  commentInputRow: {
    display: "flex",
    gap: 8,
    alignItems: "flex-end",
  },
  commentTextarea: {
    flex: 1,
    background: "#0f1117",
    border: "1px solid #3b3f5c",
    borderRadius: 10,
    color: "#e8e6e1",
    padding: "8px 12px",
    fontSize: 13,
    resize: "none",
    fontFamily: "Georgia, serif",
    outline: "none",
    lineHeight: 1.5,
  },
};