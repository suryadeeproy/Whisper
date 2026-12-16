import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Check, X } from "lucide-react";
import toast from "react-hot-toast";

export default function ShareModal({ open, onClose, code, adminKey }) {
  const [copied, setCopied] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  if (!open) return null;

  const roomUrl = `${window.location.origin}/room/${code}`;

  const copy = async (text, which) => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "link") {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } else {
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 1800);
      }
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Couldn't copy — copy it manually");
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="modal-card"
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          transition={{ type: "spring", damping: 22, stiffness: 300 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button className="icon-btn modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>

          <h2>Share this room</h2>
          <p className="modal-sub">Anyone with this link or QR code can leave anonymous feedback.</p>

          <div className="qr-wrap">
            <QRCodeSVG value={roomUrl} size={168} bgColor="transparent" fgColor="currentColor" />
          </div>

          <div className="copy-row">
            <input readOnly value={roomUrl} onFocus={(e) => e.target.select()} />
            <button className="btn btn-secondary" onClick={() => copy(roomUrl, "link")}>
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          {adminKey && (
            <>
              <div className="divider" />
              <p className="modal-sub">
                Your <strong>admin key</strong> — save it to moderate or close this room later.
                It won't be shown again.
              </p>
              <div className="copy-row">
                <input readOnly value={adminKey} />
                <button className="btn btn-secondary" onClick={() => copy(adminKey, "key")}>
                  {copiedKey ? <Check size={16} /> : <Copy size={16} />}
                  {copiedKey ? "Copied" : "Copy"}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
