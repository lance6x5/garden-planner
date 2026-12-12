import { cropIconSvg } from '../lib/icons.js';

/**
 * Decorative crop illustration. The SVG is generated from our own templates and validated colors (no user markup).
 * `seal` sets it on a small cream roundel, like the printed vignette on a seed packet, so the ink drawing
 * reads on any background (dark theme included).
 */
export default function CropIcon({ crop, size = 32, className = '', seal = false }) {
  const inner = seal ? Math.round(size * 0.74) : size;
  const icon = <span className={`crop-icon${seal ? '' : ` ${className}`}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: cropIconSvg(crop, inner) }} />;
  if (!seal) return icon;
  return (
    <span className={`seal ${className}`} style={{ width: `${size}px`, height: `${size}px` }} aria-hidden="true">
      {icon}
    </span>
  );
}
