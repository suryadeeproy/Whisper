import { motion } from "framer-motion";
import { Heart, Trash2 } from "lucide-react";
import { categoryMeta } from "./CategoryPicker.jsx";

function timeAgo(iso) {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function FeedbackCard({ feedback, upvoted, onUpvote, isAdmin, onDelete }) {
  const cat = categoryMeta(feedback.category);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.25 }}
      className="feedback-card"
    >
      <div className="feedback-card-top">
        <div className="feedback-badges">
          <span className={`badge badge-${cat.id}`}>
            {cat.emoji} {cat.label}
          </span>
          <span className={`sentiment-badge sentiment-${feedback.sentiment || "neutral"}`}>
            {(feedback.sentiment || "neutral") === "positive" ? "Positive tone" :
              (feedback.sentiment || "neutral") === "negative" ? "Negative tone" : "Neutral tone"}
          </span>
        </div>
        <span className="feedback-time">{timeAgo(feedback.createdAt)}</span>
      </div>

      <p className="feedback-message">{feedback.message}</p>

      <div className="feedback-card-bottom">
        <button
          className={`upvote-btn ${upvoted ? "upvote-btn-active" : ""}`}
          onClick={() => onUpvote(feedback.id)}
          disabled={upvoted}
          aria-label="Upvote this feedback"
        >
          <Heart size={15} fill={upvoted ? "currentColor" : "none"} />
          <span>{feedback.upvotes}</span>
        </button>

        {isAdmin && (
          <button
            className="delete-btn"
            onClick={() => onDelete(feedback.id)}
            aria-label="Delete this feedback"
            title="Delete (admin)"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </motion.li>
  );
}
