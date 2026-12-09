'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './wrapped.module.css';

function Counter({ value }) {
  const element = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start = performance.now();
    let frame;
    function advance(now) {
      const progress = Math.min((now - start) / 680, 1);
      if (element.current) element.current.textContent = Math.round(value * (1 - (1 - progress) ** 3)).toLocaleString('en-GB');
      if (progress < 1) frame = requestAnimationFrame(advance);
    }
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span ref={element} aria-hidden="true">{value.toLocaleString('en-GB')}</span>;
}

async function summaryFile(summary) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  context.fillStyle = '#151012';
  context.fillRect(0, 0, 1080, 1350);
  context.fillStyle = '#b4112b';
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(1080, 0);
  context.lineTo(1080, 520);
  context.lineTo(0, 765);
  context.fill();
  const crest = new Image();
  crest.src = '/icons/bcfc-192.png';
  await crest.decode();
  context.drawImage(crest, 80, 80, 128, 128);
  context.fillStyle = '#fff7ea';
  context.font = 'bold 36px system-ui';
  context.fillText('BCFC LONDON  /  WRAPPED', 80, 282, 920);
  context.font = '900 138px system-ui';
  context.fillText(summary.title, 75, 449, 930);
  context.font = '500 32px system-ui';
  context.fillText(summary.period ?? '', 80, 522, 920);
  for (const [index, { label, value }] of (summary.metrics ?? []).slice(0, 6).entries()) {
    const x = index % 2 === 0 ? 80 : 580;
    const y = 790 + Math.floor(index / 2) * 170;
    context.font = '900 92px system-ui';
    context.fillText(String(value), x, y, 390);
    context.font = '600 32px system-ui';
    context.fillText(label, x, y + 50, 390);
  }
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG export unavailable');
  return new File([blob], 'bcfc-london-wrapped-2026.png', { type: 'image/png' });
}

export default function Story({ slides, summary, preview, exitTo }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [shareMessage, setShareMessage] = useState('');
  const [file, setFile] = useState(null);
  const [sharing, setSharing] = useState(false);
  const touchStart = useRef(null);
  const header = useRef(null);
  const slide = slides[index];
  const last = index === slides.length - 1;

  function go(next) {
    if (next < 0 || next >= slides.length || next === index) return;
    setRevealed(false);
    setShareMessage('');
    setIndex(next);
  }

  useEffect(() => {
    header.current?.focus({ preventScroll: true });
  }, [index, revealed]);

  function reveal() {
    setRevealed(true);
  }

  useEffect(() => {
    if (!slide?.summary || !summary || preview) return;
    let active = true;
    summaryFile(summary).then((graphic) => {
      if (active) setFile(graphic);
    }).catch(() => {
      if (active) setShareMessage('The summary graphic could not be created.');
    });
    return () => { active = false; };
  }, [slide?.summary, summary, preview]);

  async function share() {
    setSharing(true);
    setShareMessage('');
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'BCFC London Wrapped 2026' });
      } else {
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
        setShareMessage('Summary downloaded.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setShareMessage('The summary could not be shared. Please try again.');
    } finally {
      setSharing(false);
    }
  }

  function finishSwipe(event) {
    if (!touchStart.current) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) go(index + (dx < 0 ? 1 : -1));
  }

  if (!slide) return null;
  const show = !slide.reveal || revealed;
  const media = show ? slide.media : null;
  const photo = media?.type === 'image' && (slide.theme === 'photo' || slide.theme === 'cover');
  const layout = ['award', 'leaderboard', 'dispatch', 'scoreline', 'screens', 'feature-stat', 'panic-stat'].includes(slide.layout) ? slide.layout : '';
  const exit = preview ? '/dashboard' : exitTo;
  const theme = styles[slide.theme] ?? styles.black;

  return (
    <main
      className={`${styles.shell} ${theme}`}
      onKeyDown={(event) => {
        if (event.target.closest('video, a, button')) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          go(index + (event.key === 'ArrowRight' ? 1 : -1));
        }
      }}
    >
      <header className={styles.top}>
        <div className={styles.progress} role="progressbar" aria-label="Story progress" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={slides.length}>
          {Array.from({ length: slides.length }, (_, step) => <span key={step} data-active={step <= index} />)}
        </div>
        <div className={styles.masthead}>
          <img src="/icons/bcfc-192.png" alt="" width="38" height="38" />
          <span>{preview ? 'Manager preview' : 'BCFC London'}</span>
          <a href={exit} aria-label="Exit Wrapped">×</a>
        </div>
      </header>

      <section
        key={index}
        className={`${styles.slide} ${photo ? styles.withPhoto : ''}`}
        data-layout={layout}
        data-photo-framing={photo && media.framing === 'full' ? 'full' : undefined}
        data-reveal={slide.reveal ? (show ? 'open' : 'closed') : undefined}
        onTouchStart={(event) => {
          if (event.touches.length !== 1 || event.target.closest('video, a, button')) return;
          const { clientX: x, clientY: y } = event.touches[0];
          touchStart.current = { x, y };
        }}
        onTouchEnd={finishSwipe}
        onTouchCancel={() => { touchStart.current = null; }}
      >
        {photo && media.src && <img className={styles.background} src={media.src} alt={media.alt || ''} />}
        <div className={styles.panel}>
          {layout === 'panic-stat' && <span className={styles.ringingPhone} aria-hidden="true">☎</span>}
          {slide.label && <p className={styles.label}>{slide.label}</p>}
          <h1 ref={header} tabIndex={-1} className={show && slide.reveal ? styles.revealed : undefined}>
            {show ? slide.title : slide.prompt || 'And the winner is…'}
          </h1>
          {!show && <button type="button" className={styles.action} onClick={reveal}>{slide.revealLabel || 'Reveal'}</button>}
          {show && <>
            {slide.score && <p className={styles.score}>{slide.score}</p>}
            {slide.body && <p className={styles.body}>{slide.body}</p>}
            {slide.metrics?.length > 0 && <dl className={styles.metrics}>
              {slide.metrics.map(({ value, label }) => <div key={label}>
                <dt>{label}</dt>
                <dd aria-label={slide.metricPrefix ? `${slide.metricPrefix} ${value}` : String(value)}>
                  {slide.metricPrefix && <span className={styles.metricPrefix} aria-hidden="true">{slide.metricPrefix}</span>}
                  <Counter value={value} />
                </dd>
              </div>)}
            </dl>}
            {media?.type === 'video' && media.src && <video className={styles.media} src={media.src} controls playsInline preload="metadata" aria-label={media.alt || slide.title} />}
            {media?.type === 'image' && !photo && media.src && <a className={styles.document} href={media.src} target="_blank" rel="noreferrer">
              <img className={styles.media} src={media.src} alt={media.alt || ''} />
              {media.caption || 'Open full image'} ↗
            </a>}
            {slide.gallery?.length > 0 && <div className={styles.gallery}>
              {slide.gallery.filter(({ src }) => src).map(({ src, alt, caption }) => (
                <a key={src} href={src} target="_blank" rel="noreferrer">
                  <img src={src} alt={caption ? '' : alt} loading="lazy" />
                  {caption && <span>{caption} ↗</span>}
                </a>
              ))}
            </div>}
            {media && !media.src && <p>Media unavailable.</p>}
            {slide.links?.map(({ href, label }) => <a className={styles.action} key={href} href={href} target="_blank" rel="noreferrer">{label} ↗</a>)}
            {slide.summary && summary && !preview && <button className={styles.action} type="button" onClick={share} disabled={sharing || !file}>Share summary</button>}
            {shareMessage && <p role="status">{shareMessage}</p>}
          </>}
        </div>
      </section>

      <footer className={styles.controls}>
        <button type="button" disabled={index === 0} onClick={() => go(index - 1)} aria-label="Previous slide">←</button>
        <span aria-live="polite">{index + 1} / {slides.length}</span>
        {last
          ? <button type="button" onClick={() => go(0)}>Replay</button>
          : <button type="button" onClick={() => show ? go(index + 1) : reveal()} aria-label={show ? 'Next slide' : 'Reveal'}>{show ? '→' : 'Reveal'}</button>}
      </footer>
    </main>
  );
}
