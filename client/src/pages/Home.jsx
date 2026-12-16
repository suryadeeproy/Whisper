import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { ArrowRight, MessageSquareText, ShieldCheck, Sparkles, Zap } from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import ShareModal from "../components/ShareModal.jsx";
import api from "../utils/api.js";
import { saveAdminKey } from "../utils/storage.js";

export default function Home() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const [joinCode, setJoinCode] = useState("");

  const [newRoom, setNewRoom] = useState(null); // { code, adminKey }
  const [shareOpen, setShareOpen] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Give your room a title first");
      return;
    }
    setCreating(true);
    try {
      const room = await api.createRoom({ title: title.trim(), description: description.trim() });
      saveAdminKey(room.code, room.adminKey);
      setNewRoom(room);
      setShareOpen(true);
      toast.success("Room created!");
    } catch (err) {
      toast.error(err.message || "Couldn't create the room");
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = (e) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      toast.error("Enter a valid room code");
      return;
    }
    navigate(`/room/${code}`);
  };

  const enterRoom = () => {
    if (newRoom) navigate(`/room/${newRoom.code}`);
  };

  return (
    <div className="page">
      <Navbar />

      <section className="hero">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="hero-copy"
        >
          <span className="eyebrow">
            <Sparkles size={14} /> Honest feedback, zero friction
          </span>
          <h1>
            Hear what people <em>really</em> think.
          </h1>
          <p>
            Whisper spins up a private feedback room in seconds. Share a link or QR code,
            and watch categorized, anonymous responses roll in — live, with analytics built in.
          </p>

          <div className="hero-stats">
            <div>
              <Zap size={16} />
              <span>Live results</span>
            </div>
            <div>
              <ShieldCheck size={16} />
              <span>Fully anonymous</span>
            </div>
            <div>
              <MessageSquareText size={16} />
              <span>Smart spam filtering</span>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="hero-panels"
        >
          <form className="panel-card" onSubmit={handleCreate}>
            <h2>Create a room</h2>
            <p className="panel-sub">Perfect for events, classes, standups, or product launches.</p>

            <label className="field-label" htmlFor="room-title">
              Room title
            </label>
            <input
              id="room-title"
              placeholder="e.g. React Workshop — Day 2"
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
            />

            <label className="field-label" htmlFor="room-desc">
              Description <span className="optional">(optional)</span>
            </label>
            <input
              id="room-desc"
              placeholder="What should people give feedback on?"
              value={description}
              maxLength={200}
              onChange={(e) => setDescription(e.target.value)}
            />

            <button className="btn btn-primary" type="submit" disabled={creating}>
              {creating ? "Creating…" : "Create room"}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="panel-divider">
            <span>or</span>
          </div>

          <form className="panel-card panel-card-compact" onSubmit={handleJoin}>
            <h2>Join a room</h2>
            <p className="panel-sub">Have a code? Jump straight in.</p>
            <div className="join-row">
              <input
                placeholder="ROOM CODE"
                value={joinCode}
                maxLength={6}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                style={{ letterSpacing: "0.15em", fontWeight: 600 }}
              />
              <button className="btn btn-secondary" type="submit">
                Join
              </button>
            </div>
          </form>
        </motion.div>
      </section>

      <section className="features">
        <FeatureCard
          icon={<Zap size={20} />}
          title="Live by default"
          text="New feedback appears automatically — no refresh needed, with a pulsing live indicator."
        />
        <FeatureCard
          icon={<MessageSquareText size={20} />}
          title="Categorized responses"
          text="General, positive, negative, or suggestion tags make patterns easy to spot at a glance."
        />
        <FeatureCard
          icon={<ShieldCheck size={20} />}
          title="Built-in moderation"
          text="Gibberish, spam, and profanity are filtered automatically so your board stays clean."
        />
      </section>

      <footer className="footer">
        Built with React, Express &amp; a lot of care. No sign-up, no database setup required.
      </footer>

      <ShareModal
        open={shareOpen}
        onClose={() => {
          setShareOpen(false);
          enterRoom();
        }}
        code={newRoom?.code}
        adminKey={newRoom?.adminKey}
      />
    </div>
  );
}

function FeatureCard({ icon, title, text }) {
  return (
    <div className="feature-card">
      <div className="feature-icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
