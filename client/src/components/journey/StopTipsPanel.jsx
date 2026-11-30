import { useState, useEffect } from 'react';
import { MessageCircle, ThumbsUp, PlusCircle } from 'lucide-react';
import {
  fetchStopTips,
  createStopTip,
  markTipHelpful,
} from '../../services/apiClient';
import './StopTipsPanel.css';

export default function StopTipsPanel({ stop }) {
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tipInput, setTipInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!stop?.id) {
      setTips([]);
      return undefined;
    }

    let active = true;
    setLoading(true);
    fetchStopTips(stop.id)
      .then((list) => {
        if (active) setTips(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [stop?.id]);

  if (!stop) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = tipInput.trim();
    if (cleaned.length < 6) {
      setFeedback('Please enter at least 6 characters (e.g. landmark or gate side).');
      return;
    }

    setSubmitting(true);
    setFeedback('');
    try {
      const res = await createStopTip({
        stopId: stop.id,
        stopName: stop.name,
        city: stop.city || 'India',
        tipText: cleaned,
      });
      if (res?.tip) {
        setTips((prev) => [res.tip, ...prev]);
        setTipInput('');
        setFeedback('Exit tip saved to MongoDB!');
      }
    } catch (err) {
      setFeedback(err.message || 'Could not save tip (check backend connection).');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpful = async (tipId) => {
    try {
      const res = await markTipHelpful(tipId);
      if (res?.tip) {
        setTips((prev) =>
          prev.map((item) => (item._id === tipId ? res.tip : item))
        );
      }
    } catch {
      // Ignore network errors silently
    }
  };

  return (
    <div className="tips-panel">
      <div className="tips-header">
        <MessageCircle size={18} aria-hidden="true" />
        <h2 className="tips-title">Passenger Exit &amp; Landmark Tips</h2>
      </div>

      {loading ? (
        <p className="tips-muted">Loading stop tips...</p>
      ) : tips.length === 0 ? (
        <p className="tips-muted">
          No exit tips for {stop.name} yet. Add the first helpful landmark tip!
        </p>
      ) : (
        <ul className="tips-list">
          {tips.map((tip) => (
            <li key={tip._id} className="tip-row">
              <p className="tip-text">{tip.tipText}</p>
              <button
                type="button"
                className="tip-helpful-btn"
                onClick={() => handleHelpful(tip._id)}
              >
                <ThumbsUp size={14} aria-hidden="true" />
                <span>Helpful ({tip.helpfulCount || 0})</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <form className="tips-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={tipInput}
          onChange={(e) => setTipInput(e.target.value)}
          maxLength={220}
          placeholder="Add exit tip (e.g. Get down near Metro Gate 2, cross footbridge)"
          aria-label="Add exit or landmark tip"
          className="tips-input"
        />
        <button
          type="submit"
          className="btn btn-outline tips-submit-btn"
          disabled={submitting}
        >
          <PlusCircle size={16} aria-hidden="true" />
          <span>{submitting ? 'Saving...' : 'Add Tip'}</span>
        </button>
      </form>

      {feedback && (
        <p className="tips-feedback" role="status">
          {feedback}
        </p>
      )}
    </div>
  );
}
