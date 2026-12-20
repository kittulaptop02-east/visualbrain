import architectureFocusImg from '../assets/images/vision_architecture_focus_1797770969309.jpg';
import coastalHorizonImg from '../assets/images/vision_coastal_horizon_1797770971003.jpg';
import compassNotebookImg from '../assets/images/vision_compass_notebook_1797770972747.jpg';
import studyDeskImg from '../assets/images/vision_study_desk_1797770970961.jpg';
import sunriseRidgeImg from '../assets/images/vision_sunrise_ridge_1797770969223.jpg';
import { VisionArtworkKey } from '../types';

export interface VisionArtworkOption {
  key: VisionArtworkKey;
  label: string;
  src: string;
  overlayClass: string;
}

export const VISION_ARTWORKS: Record<VisionArtworkKey, VisionArtworkOption> = {
  'sunrise-ridge': {
    key: 'sunrise-ridge',
    label: 'Sunrise Ridge',
    src: sunriseRidgeImg,
    overlayClass: 'from-slate-950/70 via-slate-950/20 to-transparent',
  },
  'study-desk': {
    key: 'study-desk',
    label: 'Calm Study Desk',
    src: studyDeskImg,
    overlayClass: 'from-stone-950/75 via-stone-950/20 to-transparent',
  },
  'coastal-horizon': {
    key: 'coastal-horizon',
    label: 'Coastal Horizon',
    src: coastalHorizonImg,
    overlayClass: 'from-slate-950/65 via-slate-950/15 to-transparent',
  },
  'architecture-focus': {
    key: 'architecture-focus',
    label: 'Quiet Courtyard',
    src: architectureFocusImg,
    overlayClass: 'from-slate-950/70 via-slate-950/20 to-transparent',
  },
  'compass-notebook': {
    key: 'compass-notebook',
    label: 'Brass Compass',
    src: compassNotebookImg,
    overlayClass: 'from-stone-950/75 via-stone-950/20 to-transparent',
  },
};

export const VISION_ARTWORK_LIST: VisionArtworkOption[] = Object.values(VISION_ARTWORKS);

export const TYPOGRAPHIC_THEME_STYLES: Record<
  'teal' | 'amber' | 'slate' | 'indigo' | 'emerald',
  { label: string; bgClass: string; textClass: string; subClass: string }
> = {
  teal: {
    label: 'Deep Teal',
    bgClass: 'bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900',
    textClass: 'text-white',
    subClass: 'text-teal-100/80',
  },
  amber: {
    label: 'Warm Amber',
    bgClass: 'bg-gradient-to-br from-amber-600 via-amber-700 to-stone-900',
    textClass: 'text-amber-50',
    subClass: 'text-amber-100/80',
  },
  slate: {
    label: 'Calm Slate',
    bgClass: 'bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950',
    textClass: 'text-white',
    subClass: 'text-slate-300',
  },
  indigo: {
    label: 'Night Indigo',
    bgClass: 'bg-gradient-to-br from-indigo-700 via-indigo-900 to-slate-950',
    textClass: 'text-indigo-50',
    subClass: 'text-indigo-200/80',
  },
  emerald: {
    label: 'Quiet Forest',
    bgClass: 'bg-gradient-to-br from-emerald-700 via-emerald-900 to-slate-950',
    textClass: 'text-emerald-50',
    subClass: 'text-emerald-100/80',
  },
};
