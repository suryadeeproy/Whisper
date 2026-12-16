import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { BarChart3, Activity, MessageSquareText } from "lucide-react";

const CATEGORY_COLORS = {
  general: "#7c5cff",
  positive: "#22c55e",
  negative: "#f87171",
  suggestion: "#fbbf24",
};

const CATEGORY_LABELS = {
  general: "General",
  positive: "Positive",
  negative: "Negative",
  suggestion: "Suggestion",
};

const SENTIMENTS = [
  { key: "positive", label: "Positive", color: "#22c55e" },
  { key: "neutral", label: "Neutral", color: "#f59e0b" },
  { key: "negative", label: "Negative", color: "#ef4444" },
];

export default function StatsPanel({ stats }) {
  if (!stats) return null;

  const total = Number(stats.total || 0);
  const bySentiment = stats.bySentiment || {};
  const positive = Number(bySentiment.positive || 0);
  const neutral = Number(bySentiment.neutral || 0);
  const negative = Number(bySentiment.negative || 0);
  const sentimentTotal = positive + neutral + negative;
  const pct = (value) => sentimentTotal ? Math.round((value / sentimentTotal) * 100) : 0;
  const sentimentScore = sentimentTotal
    ? Math.round(((positive - negative) / sentimentTotal) * 100)
    : 0;

  const categoryData = Object.entries(stats.byCategory || {}).map(([key, value]) => ({
    name: CATEGORY_LABELS[key] || key,
    value,
    key,
  }));

  return (
    <div className="stats-panel">
      <div className="stats-header">
        <Activity size={17} />
        <h3>Live sentiment analysis</h3>
        <span className="live-analysis-indicator"><i /> LIVE</span>
      </div>

      <div className="stats-summary">
        <div className="stats-metric">
          <span className="stats-metric-value">{total}</span>
          <span className="stats-metric-label">Responses</span>
        </div>
        <div className="stats-metric">
          <span className="stats-metric-value">{stats.totalUpvotes || 0}</span>
          <span className="stats-metric-label">Upvotes</span>
        </div>
        <div className="stats-metric">
          <span className="stats-metric-value" style={{ color: sentimentScore > 0 ? "#22c55e" : sentimentScore < 0 ? "#ef4444" : "var(--text)" }}>
            {sentimentTotal ? `${sentimentScore > 0 ? "+" : ""}${sentimentScore}` : "—"}
          </span>
          <span className="stats-metric-label">Sentiment score</span>
        </div>
      </div>

      <section className="sentiment-section" aria-label="Sentiment distribution">
        <div className="stats-section-heading">
          <h4>Audience mood</h4>
          <span>{sentimentTotal} analysed</span>
        </div>
        {SENTIMENTS.map(({ key, label, color }) => {
          const value = Number(bySentiment[key] || 0);
          return (
            <div className="sentiment-row" key={key}>
              <div className="sentiment-row-label">
                <span><i style={{ background: color }} />{label}</span>
                <strong>{value} <small>({pct(value)}%)</small></strong>
              </div>
              <div className="sentiment-track">
                <div className="sentiment-fill" style={{ width: `${pct(value)}%`, background: color }} />
              </div>
            </div>
          );
        })}
        {!total && <p className="stats-empty">Submit feedback to see audience sentiment.</p>}
      </section>

     
    </div>
  );
}
