export interface FlowFilterSettings {
  invert: boolean;
  smartDarkSlide: boolean;
  whiteBackground: boolean;
  grayscale: boolean;
  blackAndWhite: boolean;
  bwThreshold: number; // 0..255
  brightness: number; // -100..100
  contrast: number; // -100..100
  exposure: number; // -100..100 (EV-like gain multiplier)
  sharpness: number; // 0..100
  backgroundClear: number; // 0..100 (pulls near-white grays to pure #FFFFFF)
}

export const DEFAULT_FLOW_FILTERS: FlowFilterSettings = {
  invert: false,
  smartDarkSlide: false,
  whiteBackground: false,
  grayscale: false,
  blackAndWhite: false,
  bwThreshold: 175,
  brightness: 0,
  contrast: 0,
  exposure: 0,
  sharpness: 0,
  backgroundClear: 0,
};

export interface FilterPreset {
  id: string;
  label: string;
  description: string;
  settings: FlowFilterSettings;
}

export const FLOW_FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'original',
    label: 'Original (Vector)',
    description: 'Preserves full vector text & sharpness without rasterising.',
    settings: { ...DEFAULT_FLOW_FILTERS },
  },
  {
    id: 'smart-dark-slide',
    label: 'Smart Dark-Slide',
    description: 'Auto-detects dark lecture slides, inverts cleanly, and brightens background.',
    settings: {
      ...DEFAULT_FLOW_FILTERS,
      smartDarkSlide: true,
      whiteBackground: true,
      contrast: 18,
      backgroundClear: 35,
    },
  },
  {
    id: 'ink-saver',
    label: 'Ink-Saver White',
    description: 'Clears light gray/tinted backgrounds to pure white for printing.',
    settings: {
      ...DEFAULT_FLOW_FILTERS,
      whiteBackground: true,
      backgroundClear: 55,
      contrast: 15,
    },
  },
  {
    id: 'crisp-bw',
    label: 'Crisp B&W',
    description: 'High-contrast pure black & white ideal for monochrome laser prints.',
    settings: {
      ...DEFAULT_FLOW_FILTERS,
      smartDarkSlide: true,
      blackAndWhite: true,
      bwThreshold: 180,
      contrast: 25,
    },
  },
  {
    id: 'soft-grayscale',
    label: 'Grayscale Study',
    description: 'Converts slides to balanced grayscale with subtle contrast boost.',
    settings: {
      ...DEFAULT_FLOW_FILTERS,
      grayscale: true,
      contrast: 12,
      backgroundClear: 20,
    },
  },
  {
    id: 'high-contrast',
    label: 'High-Contrast Notes',
    description: 'Boosts faint handwriting and scanned notes for readability.',
    settings: {
      ...DEFAULT_FLOW_FILTERS,
      contrast: 40,
      sharpness: 35,
      backgroundClear: 40,
      brightness: 10,
    },
  },
];

export function hasActiveFilters(s: FlowFilterSettings): boolean {
  return (
    s.invert ||
    s.smartDarkSlide ||
    s.whiteBackground ||
    s.grayscale ||
    s.blackAndWhite ||
    s.brightness !== 0 ||
    s.contrast !== 0 ||
    s.exposure !== 0 ||
    s.sharpness > 0 ||
    s.backgroundClear > 0
  );
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

/**
 * Estimates average pixel luminance to detect dark-background lecture slides.
 * Samples every 4th pixel for fast execution on large canvases.
 */
export function detectDarkSlideFromRgba(
  data: Uint8ClampedArray,
  darkLuminanceThreshold = 115
): { isDark: boolean; meanLuminance: number } {
  if (data.length < 4) return { isDark: false, meanLuminance: 255 };
  let sum = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 16) {
    const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    sum += lum;
    count += 1;
  }
  const mean = count > 0 ? sum / count : 255;
  return { isDark: mean < darkLuminanceThreshold, meanLuminance: Number(mean.toFixed(1)) };
}

/**
 * Detects whether a rendered page is effectively blank (all near-white).
 */
export function detectBlankPageFromRgba(
  data: Uint8ClampedArray,
  nonWhiteThreshold = 242,
  maxInkRatio = 0.004
): { isBlank: boolean; inkRatio: number } {
  if (data.length < 4) return { isBlank: true, inkRatio: 0 };
  let inkPixels = 0;
  let sampled = 0;
  for (let i = 0; i < data.length; i += 16) {
    const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    if (lum < nonWhiteThreshold) inkPixels += 1;
    sampled += 1;
  }
  const inkRatio = sampled > 0 ? inkPixels / sampled : 0;
  return { isBlank: inkRatio <= maxInkRatio, inkRatio: Number(inkRatio.toFixed(5)) };
}

/**
 * Applies the modular Flow pixel pipeline to an RGBA image buffer in place.
 * Pure JS (works identically in browser ImageData and Node Vitest unit tests).
 */
export function applyImageFiltersToRgba(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  settings: FlowFilterSettings
): { appliedInvert: boolean } {
  const autoDark = settings.smartDarkSlide ? detectDarkSlideFromRgba(rgba).isDark : false;
  const shouldInvert = settings.invert || autoDark;

  const brightnessOffset = (settings.brightness / 100) * 255;
  const exposureFactor = settings.exposure !== 0 ? Math.pow(2, settings.exposure / 60) : 1;
  const cVal = Math.max(-99, Math.min(99, settings.contrast)) * 2.55;
  const contrastFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));
  const bgClearStart = settings.backgroundClear > 0 ? 255 - settings.backgroundClear * 1.15 : 256;

  for (let i = 0; i < rgba.length; i += 4) {
    let r = rgba[i];
    let g = rgba[i + 1];
    let b = rgba[i + 2];

    if (shouldInvert) {
      r = 255 - r;
      g = 255 - g;
      b = 255 - b;
    }

    if (settings.exposure !== 0) {
      r *= exposureFactor;
      g *= exposureFactor;
      b *= exposureFactor;
    }

    if (settings.brightness !== 0) {
      r += brightnessOffset;
      g += brightnessOffset;
      b += brightnessOffset;
    }

    if (settings.contrast !== 0) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      b = contrastFactor * (b - 128) + 128;
    }

    if (settings.whiteBackground) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (lum > 195) {
        const push = Math.min(1, (lum - 195) / 45);
        r = r + (255 - r) * push;
        g = g + (255 - g) * push;
        b = b + (255 - b) * push;
      }
    }

    if (settings.backgroundClear > 0) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (lum >= bgClearStart) {
        r = 255;
        g = 255;
        b = 255;
      }
    }

    if (settings.blackAndWhite) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const bw = lum >= settings.bwThreshold ? 255 : 0;
      r = bw;
      g = bw;
      b = bw;
    } else if (settings.grayscale) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = lum;
      g = lum;
      b = lum;
    }

    rgba[i] = clampByte(r);
    rgba[i + 1] = clampByte(g);
    rgba[i + 2] = clampByte(b);
  }

  // Optional 3x3 unsharp-mask sharpness convolution
  if (settings.sharpness > 0 && width >= 3 && height >= 3) {
    const amount = (settings.sharpness / 100) * 1.1;
    const copy = new Uint8ClampedArray(rgba);
    const rowStride = width * 4;

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * rowStride + x * 4;
        for (let ch = 0; ch < 3; ch++) {
          const center = copy[idx + ch];
          const avg =
            (copy[idx - rowStride + ch] +
              copy[idx + rowStride + ch] +
              copy[idx - 4 + ch] +
              copy[idx + 4 + ch]) *
            0.25;
          rgba[idx + ch] = clampByte(center + (center - avg) * amount);
        }
      }
    }
  }

  return { appliedInvert: shouldInvert };
}
