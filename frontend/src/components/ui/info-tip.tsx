'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { GLOSSARY, type GlossaryKey } from '@/lib/glossary';

interface InfoTipProps {
  /** Entrée du glossaire (texte centralisé dans src/lib/glossary.ts). */
  term?: GlossaryKey;
  /** Ou un texte libre, si l'explication n'a de sens qu'à un seul endroit. */
  title?: string;
  text?: string;
  className?: string;
  /** Teinte du « i » : sombre sur fond clair (défaut) ou clair sur fond coloré. */
  tone?: 'default' | 'light';
}

const WIDTH = 280;
const MARGIN = 8;

/**
 * Petit « i » qui explique un terme. S'ouvre au toucher, au clic, au survol (souris)
 * et au clavier ; se ferme avec Échap, en touchant ailleurs ou en faisant défiler.
 * La bulle est rendue dans <body> en position fixe pour ne jamais être coupée
 * par un tableau ou une carte qui masque son débordement.
 */
export function InfoTip({ term, title, text, className, tone = 'default' }: InfoTipProps) {
  const entry = term ? GLOSSARY[term] : undefined;
  const heading = title ?? entry?.title;
  const body = text ?? entry?.text ?? '';

  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number; arrow: number; above: boolean } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pinned = useRef(false); // ouvert par un clic/toucher : ne pas refermer en sortant la souris
  const id = useId();

  const place = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(WIDTH, vw - MARGIN * 2);
    const center = r.left + r.width / 2;
    const left = Math.max(MARGIN, Math.min(center - width / 2, vw - width - MARGIN));
    const bubbleH = bubbleRef.current?.offsetHeight ?? 120;
    const above = r.bottom + 10 + bubbleH > vh - MARGIN && r.top - 10 - bubbleH > MARGIN;
    setPos({
      top: above ? r.top - 10 - bubbleH : r.bottom + 10,
      left,
      width,
      arrow: Math.max(12, Math.min(center - left, width - 12)),
      above,
    });
  }, []);

  const close = useCallback(() => {
    pinned.current = false;
    setOpen(false);
    setPos(null);
  }, []);

  // 1er rendu caché pour mesurer la bulle, puis placement.
  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (buttonRef.current?.contains(t) || bubbleRef.current?.contains(t)) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        buttonRef.current?.focus();
      }
    };
    const onMove = (e: Event) => {
      if (bubbleRef.current && e.target instanceof Node && bubbleRef.current.contains(e.target)) return;
      close();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open, close]);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  if (!body) return null;
  const label = heading ?? 'cette information';

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Explication : ${label}`}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={(e) => {
          // Dans un <label> ou une ligne cliquable, le « i » ne doit rien déclencher d'autre.
          e.preventDefault();
          e.stopPropagation();
          clearTimeout(hoverTimer.current);
          if (open && pinned.current) close();
          else {
            pinned.current = true;
            setOpen(true);
          }
        }}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          clearTimeout(hoverTimer.current);
          hoverTimer.current = setTimeout(() => setOpen(true), 150);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'mouse') return;
          clearTimeout(hoverTimer.current);
          if (!pinned.current) hoverTimer.current = setTimeout(() => setOpen(false), 150);
        }}
        className={cn(
          'relative inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full align-middle',
          'font-serif text-[10px] font-bold italic normal-case tracking-normal leading-none transition-colors',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand,#2563eb)] focus-visible:ring-offset-1',
          // zone de toucher élargie (≈ 36 px) sans grossir le rond
          'before:absolute before:-inset-2.5 before:content-[""]',
          tone === 'light'
            ? 'bg-white/25 text-white hover:bg-white/40'
            : open
              ? 'bg-slate-700 text-white'
              : 'bg-slate-200 text-slate-600 hover:bg-slate-300 hover:text-slate-800',
          className,
        )}
      >
        i
      </button>
      {open &&
        createPortal(
          <div
            ref={bubbleRef}
            id={id}
            role="tooltip"
            onPointerEnter={() => clearTimeout(hoverTimer.current)}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse' && !pinned.current) setOpen(false);
            }}
            style={{
              position: 'fixed',
              top: pos?.top ?? 0,
              left: pos?.left ?? 0,
              width: pos?.width ?? WIDTH,
              visibility: pos ? 'visible' : 'hidden',
            }}
            className="z-[1000] rounded-xl bg-slate-900 px-3.5 py-3 text-left text-[13px] font-normal normal-case leading-relaxed tracking-normal text-slate-200 shadow-xl shadow-slate-900/20"
          >
            {pos && (
              <span
                aria-hidden
                className={cn('absolute h-2.5 w-2.5 rotate-45 bg-slate-900', pos.above ? '-bottom-1' : '-top-1')}
                style={{ left: pos.arrow - 5 }}
              />
            )}
            {heading && <p className="mb-1 text-[13px] font-semibold text-white">{heading}</p>}
            <p className="relative whitespace-pre-line">{body}</p>
          </div>,
          document.body,
        )}
    </>
  );
}
