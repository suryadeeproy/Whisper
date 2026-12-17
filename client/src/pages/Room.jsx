import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Share2,
  Loader2,
  Lock,
  TrendingUp,
  Clock,
  ArrowLeft,
  XCircle
} from "lucide-react";

import Navbar from "../components/Navbar.jsx";
import CategoryPicker from "../components/CategoryPicker.jsx";
import FeedbackCard from "../components/FeedbackCard.jsx";
import StatsPanel from "../components/StatsPanel.jsx";
import ShareModal from "../components/ShareModal.jsx";
import api from "../utils/api.js";
import {
  downloadFeedbackPDF,
  downloadFeedbackExcel
} from "../utils/reportGenerator.js";
import { getAdminKey, getUpvoted, addUpvoted } from "../utils/storage.js";

const POLL_INTERVAL_MS = 4000;
const MAX_LENGTH = 500;

export default function Room() {
  const { code } = useParams();
  const roomCode = (code || "").toUpperCase();
  const navigate = useNavigate();

  const [room, setRoom] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [feeds, setFeeds] = useState([]);
  const [stats, setStats] = useState(null);
  const [sort, setSort] = useState("new");

  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("general");
  const [submitting, setSubmitting] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [upvoted, setUpvoted] = useState(() => getUpvoted(roomCode));

  const adminKey = getAdminKey(roomCode);
  const isAdmin = Boolean(adminKey);

  const pollRef = useRef(null);

  const loadAll = useCallback(async () => {
    try {
      const [roomData, feedbackData, statsData] = await Promise.all([
        api.getRoom(roomCode),
        api.listFeedback(roomCode, sort),
        api.getStats(roomCode),
      ]);
      setRoom(roomData);
      setFeeds(feedbackData);
      setStats(statsData);
      setNotFound(false);
    } catch {
      setNotFound(true);
    }
  }, [roomCode, sort]);

  useEffect(() => {
    loadAll();
    pollRef.current = setInterval(loadAll, POLL_INTERVAL_MS);
    return () => clearInterval(pollRef.current);
  }, [loadAll]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (room?.isActive === false) {
  toast.error("This meeting has already ended.");
  return;
}
    const trimmed = message.trim();
    if (!trimmed) {
      toast.error("Write something before submitting");
      return;
    }

    setSubmitting(true);
    try {
      await api.submitFeedback(roomCode, { message: trimmed, category });
      setMessage("");
      setCategory("general");
      toast.success("Feedback submitted anonymously ✨");
      loadAll();
    } catch (err) {
      toast.error(err.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (id) => {
    if (upvoted.has(id)) return;
    setFeeds((prev) => prev.map((f) => (f.id === id ? { ...f, upvotes: f.upvotes + 1 } : f)));
    setUpvoted((prev) => new Set(prev).add(id));
    addUpvoted(roomCode, id);
    try {
      await api.upvote(roomCode, id);
    } catch {
      /* optimistic update stands; will resync on next poll */
    }
  };

  const handleDelete = async (id) => {
  if (!adminKey) return;

  if (!window.confirm("Delete this feedback permanently?")) return;

  try {
    await api.deleteFeedback(roomCode, id, adminKey);
    setFeeds((prev) => prev.filter((f) => f.id !== id));
    toast.success("Feedback deleted");
  } catch (err) {
    toast.error(err.message || "Couldn't delete feedback");
  }
};

  const handleCloseRoom = async () => {
  if (!adminKey) {
    toast.error("Only the room admin can end this meeting.");
    return;
  }

  const confirmed = window.confirm(
    "Are you sure you want to end this meeting? No new feedback will be accepted."
  );

  if (!confirmed) return;

  try {
    await api.closeRoom(roomCode, adminKey);

    setRoom((previousRoom) => ({
      ...previousRoom,
      isActive: false,
    }));

    toast.success("Meeting ended successfully.");
  } catch (err) {
    toast.error(err.message || "Could not end the meeting.");
  }
};

const handleDownloadPDF = () => {
  if (!isAdmin) {
    toast.error("Only the admin can download the report.");
    return;
  }

  if (room?.isActive !== false) {
    toast.error("End the meeting first.");
    return;
  }

  try {
    downloadFeedbackPDF(
      { ...room, code: roomCode },
      feeds,
      stats
    );

    toast.success("PDF report downloaded successfully.");
  } catch (err) {
    console.error("PDF generation error:", err);
    toast.error("Could not generate PDF report.");
  }
};

const handleDownloadExcel = () => {
  try {
    downloadFeedbackExcel(
      { ...room, code: roomCode },
      feeds,
      stats
    );

    toast.success("Excel report downloaded successfully.");
  } catch (err) {
    console.error("Excel generation error:", err);
    toast.error("Could not generate Excel report.");
  }
};

const handleGoHome = () => {
  navigate("/");
};

const handleLeaveMeeting = () => {
  const confirmed = window.confirm(
    "Are you sure you want to leave this meeting?"
  );

  if (!confirmed) return;

  navigate("/");
  toast.success("You have left the meeting.");
};

  if (notFound) {
    return (
      <div className="page">
        <Navbar />
        <div className="empty-page">
          <h2>Room not found</h2>
          <p>Double-check the code, or create a new room.</p>
          <Link className="btn btn-primary" to="/">
            <ArrowLeft size={16} /> Back home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <Navbar
  right={
    <div className="room-nav-actions">

      {isAdmin && room?.isActive && (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleCloseRoom}
        >
          <XCircle size={15} />
          <span>End Meeting</span>
        </button>
      )}

      {!isAdmin && room?.isActive && (
        <button
          type="button"
          className="btn btn-leave-meeting btn-sm"
          onClick={handleLeaveMeeting}
        >
          <ArrowLeft size={15} />
          <span>Leave Meeting</span>
        </button>
      )}

      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => setShareOpen(true)}
      >
        <Share2 size={15} />
        <span>Share</span>
      </button>

    </div>
  }
/>

      <div className="room-header">
        <div>
          <div className="room-title-row">
            <h1>{room?.title || "Loading…"}</h1>
            {isAdmin && (
              <span className="admin-badge">
                <Lock size={12} /> Admin
              </span>
            )}
          </div>
          {room?.description && <p className="room-desc">{room.description}</p>}
          <div className="room-meta">
  {room?.isActive === false ? (
    <strong>Meeting Ended</strong>
  ) : (
    <>
      <span className="live-dot" /> Live
    </>
  )}

  <span className="dot-sep">•</span>
  Room code <strong>{roomCode}</strong>
</div>
        </div>
      </div>

      <div className="room-grid">
        <div className="room-main">
       {room?.isActive === false ? (
  <div className="panel-card meeting-ended-panel">

    <div className="meeting-ended-content">
      <XCircle size={42} />

      <h2>Meeting Successfully Ended</h2>

      <p>
        This meeting has been closed by the administrator.
        No new feedback can be submitted.
      </p>

      <p>
        Total feedback received: <strong>{feeds.length}</strong>
      </p>
    </div>

    {isAdmin ? (
      <div className="meeting-ended-actions">

        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={handleDownloadPDF}
        >
          Download PDF Report
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-block"
          onClick={handleDownloadExcel}
        >
          Download Excel Report
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-block"
          onClick={handleGoHome}
        >
          Create Another Meeting
        </button>

      </div>
    ) : (
      <div className="meeting-ended-actions">

        <button
          type="button"
          className="btn btn-primary btn-block"
          onClick={handleGoHome}
        >
          Back to Home
        </button>

      </div>
    )}

  </div>
) : (
  <form className="panel-card" onSubmit={handleSubmit}>
            <h2>Share your feedback</h2>
            <CategoryPicker value={category} onChange={setCategory} />
            <textarea
              placeholder="Write your feedback honestly — nobody will know it's you…"
              value={message}
              maxLength={MAX_LENGTH}
              onChange={(e) => setMessage(e.target.value)}
            />
            <div className="textarea-meta">
              {message.length}/{MAX_LENGTH} characters
            </div>
            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={submitting || !message.trim()}
            >
              {submitting ? (
                <>
                  <Loader2 className="spin" size={16} /> Posting…
                </>
              ) : (
                "Post anonymously"
              )}
            </button>
          </form>
)}

          <div className="feed-header">
            <h2>{feeds.length} response{feeds.length === 1 ? "" : "s"}</h2>
            <div className="sort-toggle">
              <button
                className={sort === "new" ? "active" : ""}
                onClick={() => setSort("new")}
              >
                <Clock size={14} /> Newest
              </button>
              <button
                className={sort === "top" ? "active" : ""}
                onClick={() => setSort("top")}
              >
                <TrendingUp size={14} /> Top
              </button>
            </div>
          </div>

          {feeds.length === 0 ? (
            <p className="empty">No feedback yet. Be the first to share something.</p>
          ) : (
            <ul className="feedback-list">
              <AnimatePresence initial={false}>
                {feeds.map((f) => (
                  <FeedbackCard
                    key={f.id}
                    feedback={f}
                    upvoted={upvoted.has(f.id)}
                    onUpvote={handleUpvote}
                    isAdmin={isAdmin}
                    onDelete={handleDelete}
                  />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>

        <aside className="room-aside">
          <StatsPanel stats={stats} />
        </aside>
      </div>

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        code={roomCode}
        adminKey={null}
      />
    </div>
  );
}
