import { cropIconSvg } from '../lib/icons.js';

/** Decorative crop icon. The SVG is generated from our own templates and validated colors (no user markup). */
export default function CropIcon({ crop, size = 32, className = '' }) {
  return <span className={`crop-icon ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: cropIconSvg(crop, size) }} />;
}
