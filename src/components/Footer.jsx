import FeedbackMenu from './FeedbackMenu.jsx';
import VisitCounter from './VisitCounter.jsx';
import StudioCredit from './StudioCredit.jsx';
import { APP_VERSION } from '../lib/feedback.js';

export default function Footer() {
  return (
    <footer className="app-footer">
      <FeedbackMenu version={APP_VERSION} />
      <p className="small">
        Your garden plan, location, harvests, notes and photos stay in this browser. No accounts, no uploads; the only
        outside request is one anonymous visit count. <a href={`${import.meta.env.BASE_URL}grow/`}>Growing guides</a>
      </p>
      <p className="app-version small">Plotwise v{APP_VERSION}</p>
      <VisitCounter />
      <StudioCredit />
    </footer>
  );
}
