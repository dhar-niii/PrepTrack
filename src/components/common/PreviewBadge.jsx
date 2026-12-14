import { Sparkles } from 'lucide-react';
import './PreviewBadge.css';

/**
 * Small transparent indicator reminding the user that displayed numbers
 * are sample UI previews rather than live Firestore data.
 */
export default function PreviewBadge({ label = 'Sample Preview' }) {
  return (
    <span className="preview-badge" title="Illustrative preview data only">
      <Sparkles size={12} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
