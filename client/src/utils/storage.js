const ADMIN_KEY_PREFIX = "waf_admin_"; // whisper anonymous feedback
const UPVOTED_KEY_PREFIX = "waf_upvoted_";

export function saveAdminKey(code, key) {
  try {
    localStorage.setItem(ADMIN_KEY_PREFIX + code, key);
  } catch {
    /* storage unavailable, ignore */
  }
}

export function getAdminKey(code) {
  try {
    return localStorage.getItem(ADMIN_KEY_PREFIX + code);
  } catch {
    return null;
  }
}

export function getUpvoted(code) {
  try {
    const raw = localStorage.getItem(UPVOTED_KEY_PREFIX + code);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

export function addUpvoted(code, feedbackId) {
  try {
    const set = getUpvoted(code);
    set.add(feedbackId);
    localStorage.setItem(UPVOTED_KEY_PREFIX + code, JSON.stringify([...set]));
  } catch {
    /* ignore */
  }
}
