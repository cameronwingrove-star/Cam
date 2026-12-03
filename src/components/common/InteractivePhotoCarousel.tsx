import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Camera,
  CheckCircle2,
  Sparkles,
  Ruler,
} from 'lucide-react';
import { GalleryImageItem } from '../../types';
import { mobileAudio } from '../../services/mobileAudio';
import { mobileHaptics } from '../../services/mobileHaptics';

interface InteractivePhotoCarouselProps {
  gallery: GalleryImageItem[];
  fallbackImageUrl: string;
  title: string;
  subtitle?: string;
  priceBadge?: string;
  secondaryBadge?: string;
  accentColor?: 'amber' | 'sky' | 'emerald' | 'cyan';
  extraSpecs?: { label: string; value: string }[];
  portalBadge?: string;
}

export const InteractivePhotoCarousel: React.FC<InteractivePhotoCarouselProps> = ({
  gallery,
  fallbackImageUrl,
  title,
  subtitle,
  priceBadge,
  secondaryBadge,
  accentColor = 'amber',
  extraSpecs = [],
  portalBadge,
}) => {
  const detectedPortal =
    portalBadge ||
    (subtitle?.includes('Rightmove') || title?.includes('Rightmove')
      ? 'Rightmove'
      : subtitle?.includes('Zoopla') || title?.includes('Zoopla')
      ? 'Zoopla'
      : subtitle?.includes('AutoTrader') || title?.includes('AutoTrader') || title?.includes('Yaris') || title?.includes('Jazz')
      ? 'AutoTrader'
      : null);
  const slides: GalleryImageItem[] =
    Array.isArray(gallery) && gallery.length > 0
      ? gallery
      : [
          {
            id: 'fallback-1',
            label: 'Primary View',
            caption: title,
            roomOrAngle: 'Exterior',
            imageUrl: fallbackImageUrl,
          },
        ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeIndex = activeIndex >= slides.length ? 0 : activeIndex;
  const currentSlide = slides[safeIndex];

  const handlePrev = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    mobileAudio.click();
    mobileHaptics.tap();
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    mobileAudio.click();
    mobileHaptics.tap();
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const selectSlide = (idx: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    mobileAudio.click();
    mobileHaptics.tap();
    setActiveIndex(idx);
  };

  const borderAccent =
    accentColor === 'sky'
      ? 'border-sky-400/50 text-sky-300 bg-sky-500/15'
      : accentColor === 'emerald'
      ? 'border-emerald-400/50 text-emerald-300 bg-emerald-500/15'
      : accentColor === 'cyan'
      ? 'border-cyan-400/50 text-cyan-300 bg-cyan-500/15'
      : 'border-amber-400/50 text-amber-300 bg-amber-500/15';

  const thumbActiveRing =
    accentColor === 'sky'
      ? 'ring-2 ring-sky-400 border-sky-400'
      : accentColor === 'emerald'
      ? 'ring-2 ring-emerald-400 border-emerald-400'
      : accentColor === 'cyan'
      ? 'ring-2 ring-cyan-400 border-cyan-400'
      : 'ring-2 ring-amber-400 border-amber-400';

  return (
    <>
      <div className="relative select-none group">
        {/* Main Carousel Viewport */}
        <div
          onClick={() => {
            mobileAudio.click();
            setLightboxOpen(true);
          }}
          className="relative h-56 sm:h-64 xl:h-72 w-full overflow-hidden bg-slate-950 cursor-pointer"
        >
          <img
            src={currentSlide.imageUrl}
            alt={`${title} - ${currentSlide.label}`}
            className="w-full h-full object-cover transition-all duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-slate-950/30 pointer-events-none" />

          {/* Top Left: Room / Angle Pill & Photo Count */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
            {detectedPortal === 'Rightmove' && (
              <span className="px-2 py-1 rounded-lg bg-[#00deb6] text-[#002f34] text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg">
                <span className="font-extrabold lowercase">rightmove</span>
                <span className="text-[9px] font-bold opacity-90">✓ Real Listing</span>
              </span>
            )}
            {detectedPortal === 'Zoopla' && (
              <span className="px-2 py-1 rounded-lg bg-[#54005b] text-[#fbbf24] text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg border border-purple-400/40">
                <span className="font-extrabold">Zoopla</span>
                <span className="text-[9px] font-bold text-white opacity-90">✓ Real Listing</span>
              </span>
            )}
            {detectedPortal === 'AutoTrader' && (
              <span className="px-2 py-1 rounded-lg bg-[#e00000] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-lg">
                <span className="font-extrabold">AutoTrader</span>
                <span className="text-[9px] font-bold opacity-90">✓ Real Listing</span>
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-slate-950/90 backdrop-blur-md border border-slate-700/80 text-[10px] font-black uppercase tracking-wider text-white flex items-center gap-1.5 shadow-lg">
              <Camera className="w-3 h-3 text-cyan-400" />
              {safeIndex + 1} / {slides.length} · {currentSlide.roomOrAngle}
            </span>
            {currentSlide.dimensionsOrSpec && (
              <span className="hidden sm:inline-flex px-2 py-1 rounded-lg bg-slate-900/90 backdrop-blur-md border border-slate-700/70 text-[10px] font-mono font-bold text-slate-200 items-center gap-1">
                <Ruler className="w-2.5 h-2.5 text-amber-400" />
                {currentSlide.dimensionsOrSpec}
              </span>
            )}
          </div>

          {/* Top Right: Expand Gallery Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              mobileAudio.click();
              setLightboxOpen(true);
            }}
            className="absolute top-3 right-3 z-10 px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-900 text-slate-200 border border-slate-700/80 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg transition-all"
            title="Inspect all photos in high resolution"
          >
            <Maximize2 className="w-3 h-3 text-cyan-400" />
            <span className="hidden sm:inline">Inspect {slides.length} Photos</span>
          </button>

          {/* Left / Right Navigation Arrows */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous photo"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-slate-950/85 hover:bg-slate-900 text-white border border-slate-700/80 flex items-center justify-center shadow-lg transition-transform active:scale-90"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next photo"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-slate-950/85 hover:bg-slate-900 text-white border border-slate-700/80 flex items-center justify-center shadow-lg transition-transform active:scale-90"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          {/* Bottom Overlay Info */}
          <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2 z-10 pointer-events-none">
            <div className="min-w-0 bg-slate-950/85 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-slate-800/90 max-w-[70%]">
              <p className="text-[11px] font-black text-white truncate">{currentSlide.label}</p>
              <p className="text-[10px] text-slate-300 truncate">{currentSlide.caption}</p>
            </div>
            {priceBadge && (
              <div className="text-right shrink-0 bg-slate-950/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-slate-700/80 shadow-lg">
                <div className="text-base sm:text-lg font-black font-mono text-white leading-none">
                  {priceBadge}
                </div>
                {secondaryBadge && (
                  <div className="text-[10px] font-mono font-bold text-emerald-400 mt-0.5">
                    {secondaryBadge}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Thumbnail Strip (Allows 1-tap switching through all 6-7 photos) */}
        {slides.length > 1 && (
          <div className="bg-slate-950/95 border-y border-slate-800/90 px-3 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {slides.map((slide, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={(e) => selectSlide(idx, e)}
                  className={`relative shrink-0 group/thumb rounded-lg overflow-hidden border transition-all ${
                    isSelected
                      ? `${thumbActiveRing} scale-[1.03] opacity-100`
                      : 'border-slate-800 opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={slide.imageUrl}
                    alt={slide.roomOrAngle}
                    className="w-14 h-10 sm:w-16 sm:h-11 object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-slate-950/85 px-1 py-0.5 text-[8px] font-bold text-slate-200 truncate text-center">
                    {slide.roomOrAngle}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Screen / Tablet Split-View Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[220] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-2 sm:p-6 overflow-y-auto"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="w-full max-w-5xl bg-slate-900 border border-slate-700/80 rounded-2xl overflow-hidden shadow-2xl my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2.5 py-0.5 rounded-md border text-[10px] font-black uppercase tracking-wider ${borderAccent}`}>
                    Photo {safeIndex + 1} of {slides.length} · {currentSlide.roomOrAngle}
                  </span>
                  {priceBadge && (
                    <span className="text-sm font-black font-mono text-white">{priceBadge}</span>
                  )}
                  {secondaryBadge && (
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      ({secondaryBadge})
                    </span>
                  )}
                </div>
                <h4 className="text-sm sm:text-base font-black text-white truncate mt-1">
                  {title}
                </h4>
                {subtitle && <p className="text-xs text-slate-400 truncate">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: Large Image + Side/Bottom Details */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-8 relative bg-slate-950 flex items-center justify-center min-h-[280px] sm:min-h-[420px]">
                <img
                  src={currentSlide.imageUrl}
                  alt={currentSlide.label}
                  className="w-full max-h-[520px] object-contain"
                />
                {slides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700 flex items-center justify-center shadow-xl"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNext}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-900/90 hover:bg-slate-800 text-white border border-slate-700 flex items-center justify-center shadow-xl"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                )}
              </div>

              <div className="lg:col-span-4 p-4 sm:p-5 bg-slate-900/95 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 mb-1">
                      Current View ({safeIndex + 1}/{slides.length})
                    </div>
                    <div className="text-sm font-black text-white">{currentSlide.label}</div>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {currentSlide.caption}
                    </p>
                    {currentSlide.dimensionsOrSpec && (
                      <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Dimensions / Spec:</span>
                        <span className="font-mono font-bold text-amber-300">
                          {currentSlide.dimensionsOrSpec}
                        </span>
                      </div>
                    )}
                  </div>

                  {extraSpecs.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-amber-400" /> Verified Key Specifications
                      </div>
                      {extraSpecs.map((sp, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-0"
                        >
                          <span className="text-slate-400">{sp.label}</span>
                          <span className="font-mono font-bold text-white text-right">
                            {sp.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* All Room / Angle Buttons */}
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      All {slides.length} Verified Angles & Rooms
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {slides.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => selectSlide(idx)}
                          className={`px-2.5 py-2 rounded-lg text-left border text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                            idx === safeIndex
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              idx === safeIndex ? 'text-cyan-400' : 'text-slate-600'
                            }`}
                          />
                          <span className="truncate">{s.roomOrAngle}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs uppercase tracking-wider border border-slate-700 transition-colors"
                >
                  Close Photo Inspector
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
