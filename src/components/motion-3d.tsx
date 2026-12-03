/**
 * FarmShield AI 2.0 — Nike-inspired 3D motion primitives.
 *
 * A small library of reusable Framer Motion components that give the app
 * a kinetic, athletic, premium feel:
 *   - <Tilt3D>           perspective + mouse-tracked rotateX/Y
 *   - <KineticHeading>   character-by-character entrance with depth
 *   - <ParallaxLayer>    scroll-linked vertical parallax
 *   - <MagneticButton>   button that follows the cursor slightly
 *   - <RevealOnScroll>   fade + rise + 3D rotateX on enter
 *   - <MarqueeStrip>     infinite horizontal scroller for stats
 */

"use client";

import {
  motion,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
  AnimatePresence,
} from "framer-motion";
import {
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
  type CSSProperties,
} from "react";

// ---------------------------------------------------------------------------

export function Tilt3D({
  children,
  className = "",
  intensity = 12,
  style,
}: {
  children: ReactNode;
  className?: string;
  intensity?: number;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 200, damping: 18 });
  const sry = useSpring(ry, { stiffness: 200, damping: 18 });

  function onMove(e: MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    ry.set(px * intensity);
    rx.set(-py * intensity);
  }
  function onLeave() {
    rx.set(0);
    ry.set(0);
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{
        rotateX: srx,
        rotateY: sry,
        transformStyle: "preserve-3d",
        transformPerspective: 800,
        ...style,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------

export function KineticHeading({
  text,
  className = "",
  delay = 0,
  as: Tag = "h1",
}: {
  text: string;
  className?: string;
  delay?: number;
  as?: keyof JSX.IntrinsicElements;
}) {
  const words = text.split(" ");
  return (
    <Tag className={className} style={{ perspective: 800 } as CSSProperties}>
      {words.map((word, wi) => (
        <span
          key={wi}
          style={{ display: "inline-block", marginRight: "0.25em", transformStyle: "preserve-3d" }}
        >
          {Array.from(word).map((ch, ci) => (
            <motion.span
              key={ci}
              style={{ display: "inline-block", transformStyle: "preserve-3d" }}
              initial={{ opacity: 0, y: 40, rotateX: -90 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{
                duration: 0.5,
                delay: delay + (wi * 4 + ci) * 0.025,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {ch}
            </motion.span>
          ))}
        </span>
      ))}
    </Tag>
  );
}

// ---------------------------------------------------------------------------

export function ParallaxLayer({
  children,
  className = "",
  distance = 80,
}: {
  children: ReactNode;
  className?: string;
  distance?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-distance, distance]);
  return (
    <motion.div ref={ref} style={{ y }} className={className}>
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------

export function MagneticButton({
  children,
  onClick,
  className = "",
  strength = 0.3,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  strength?: number;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 250, damping: 15 });
  const sy = useSpring(y, { stiffness: 250, damping: 15 });

  function onMove(e: MouseEvent<HTMLButtonElement>) {
    if (disabled) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
  }
  function onLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <motion.button
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onClick}
      style={{ x: sx, y: sy }}
      disabled={disabled}
      className={className}
      whileTap={{ scale: 0.96 }}
    >
      {children}
    </motion.button>
  );
}

// ---------------------------------------------------------------------------

export function RevealOnScroll({
  children,
  className = "",
  delay = 0,
  y = 30,
  rotateX = 6,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  rotateX?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, rotateX }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{ transformStyle: "preserve-3d", transformPerspective: 1000 }}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------

export function MarqueeStrip({
  items,
  className = "",
}: {
  items: string[];
  className?: string;
}) {
  const doubled = [...items, ...items];
  return (
    <div className={"overflow-hidden " + className}>
      <motion.div
        className="flex gap-8 whitespace-nowrap"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
      >
        {doubled.map((item, i) => (
          <span key={i} className="text-xs uppercase tracking-[0.2em] font-semibold text-muted-foreground/70">
            {item}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

// ---------------------------------------------------------------------------

/** A floating 3D badge with continuous subtle motion. */
export function FloatingBadge({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      animate={{
        y: [0, -6, 0],
        rotateX: [0, 4, 0],
        rotateY: [0, -3, 0],
      }}
      transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      style={{ transformStyle: "preserve-3d", transformPerspective: 600 }}
    >
      {children}
    </motion.div>
  );
}

// ---------------------------------------------------------------------------

/** Pulsing ring used around the mic button. */
export function PulseRing({
  active,
  color = "rgb(239 68 68)",
  children,
}: {
  active: boolean;
  color?: string;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <AnimatePresence>
        {active && (
          <motion.span
            className="absolute inset-0 rounded-full"
            style={{ background: color, opacity: 0.4 }}
            initial={{ scale: 1, opacity: 0.5 }}
            animate={{ scale: [1, 1.6, 1], opacity: [0.5, 0, 0.5] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
          />
        )}
      </AnimatePresence>
      {children}
    </div>
  );
}
