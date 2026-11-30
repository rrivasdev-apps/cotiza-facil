"use client";

import { useEffect, useId, useRef, useState } from "react";

import type { TutorialCover, TutorialVideoSources } from "@/lib/tutorials";

type Orientation = "vertical" | "landscape";

const FRAME_TRANSITION_MS = 350;
// Aviso entre reproductores de la misma página: cuando uno arranca, los
// demás vuelven a su portada (y su <video> se desmonta, o sea, se detiene).
const START_EVENT = "tutorial-video-start";

const toggleBase: React.CSSProperties = {
  border: "none",
  borderRadius: 999,
  padding: "0.4rem 0.9rem",
  font: "inherit",
  fontWeight: 700,
  fontSize: "0.8rem",
  cursor: "pointer",
  whiteSpace: "nowrap",
};

// El video vertical es para quien entra desde el celular y el horizontal
// para quien entra desde una computadora. Se elige solo según la forma
// de la pantalla (más alta que ancha = celular), pero la persona puede
// cambiarlo a mano: una tablet o una ventana angosta en el computador
// podrían caer del lado equivocado.
export function TutorialVideo({
  title,
  sources,
  cover,
  maxLandscapeWidth = 820,
}: {
  title: string;
  sources: TutorialVideoSources;
  cover: TutorialCover;
  maxLandscapeWidth?: number;
}) {
  // Arranca en horizontal para que el HTML del servidor y el primer render
  // del cliente coincidan; el efecto corrige enseguida si es un celular.
  const [orientation, setOrientation] = useState<Orientation>("landscape");
  const [chosenByUser, setChosenByUser] = useState(false);
  // Hasta que la persona toca la portada no se monta el <video>: así
  // tampoco se descargan los ~12 MB de quien solo pasa por la pantalla.
  const [started, setStarted] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const playerId = useId();

  useEffect(() => {
    const onOtherStarted = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== playerId) setStarted(false);
    };
    // Al volver con "atrás" el navegador puede restaurar la página tal como
    // se dejó (bfcache), con el video ya en marcha; se pide la portada de nuevo.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setStarted(false);
    };
    window.addEventListener(START_EVENT, onOtherStarted);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener(START_EVENT, onOtherStarted);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [playerId]);

  function play() {
    setStarted(true);
    window.dispatchEvent(new CustomEvent(START_EVENT, { detail: playerId }));
  }

  useEffect(() => {
    if (chosenByUser) return;
    const query = window.matchMedia("(max-width: 700px) and (orientation: portrait)");
    const apply = () => setOrientation(query.matches ? "vertical" : "landscape");
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [chosenByUser]);

  // El video vertical es más alto que la portada: al arrancar, el recuadro
  // crece hacia abajo y los controles podrían quedar fuera de la pantalla
  // del celular. Se espera a que termine la animación para centrarlo.
  useEffect(() => {
    if (!started || orientation !== "vertical") return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => {
      frameRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    }, FRAME_TRANSITION_MS + 50);
    return () => clearTimeout(timer);
    // Solo al primer arranque; cambiar de versión después no debe mover la página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  function choose(next: Orientation) {
    if (next === orientation) return;
    setChosenByUser(true);
    setOrientation(next);
  }

  const current = sources[orientation];
  const isVertical = orientation === "vertical";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", alignItems: "center" }}>
      <div
        role="group"
        aria-label="Versión del video"
        style={{
          display: "flex",
          gap: 2,
          padding: 3,
          background: "var(--bg)",
          border: "1px solid var(--line)",
          borderRadius: 999,
        }}
      >
        {(
          [
            ["vertical", "📱 Celular"],
            ["landscape", "💻 Computadora"],
          ] as const
        ).map(([value, label]) => {
          const active = orientation === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => choose(value)}
              style={{
                ...toggleBase,
                background: active ? "var(--card)" : "transparent",
                color: active ? "var(--ink)" : "var(--ink-dim)",
                boxShadow: active ? "var(--sh-soft)" : "none",
              }}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div
        ref={frameRef}
        style={{
          width: "100%",
          // En vertical, la portada (imagen horizontal) ocupa un recuadro
          // 16:9 y, al tocarla, el recuadro se alarga a 9:16 para el
          // video. El video vertical se limita en alto (70% de la
          // pantalla) para que no obligue a hacer scroll para ver los
          // controles.
          maxWidth: isVertical ? (started ? "min(100%, 340px)" : "min(100%, 520px)") : maxLandscapeWidth,
          aspectRatio: isVertical && started ? "9 / 16" : "16 / 9",
          maxHeight: isVertical && started ? "70vh" : undefined,
          transition: `max-width ${FRAME_TRANSITION_MS}ms ease, aspect-ratio ${FRAME_TRANSITION_MS}ms ease`,
          background: "#000",
          borderRadius: "var(--radius-lg)",
          overflow: "hidden",
          boxShadow: "var(--sh-soft)",
        }}
      >
        {started ? (
          // key: al cambiar de versión se crea un <video> nuevo; si no,
          // el navegador conserva el anterior y puede quedarse con el
          // archivo viejo cargado. autoPlay: la persona ya tocó "play"
          // en la portada, no tiene que tocarlo dos veces.
          <video
            key={current.src}
            src={current.src}
            controls
            autoPlay
            playsInline
            aria-label={title}
            style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
          />
        ) : (
          <CoverButton cover={cover} title={title} onPlay={play} />
        )}
      </div>
    </div>
  );
}

// La imagen de portada es horizontal (16:9) y el recuadro que la contiene
// también, así que se ve entera en cualquier pantalla.
function CoverButton({ cover, title, onPlay }: { cover: TutorialCover; title: string; onPlay: () => void }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`Reproducir: ${title}`}
      style={{
        position: "relative",
        display: "block",
        width: "100%",
        height: "100%",
        border: "none",
        padding: 0,
        cursor: "pointer",
        overflow: "hidden",
        background: "#eef6ee",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- imagen fija de public/, sin necesidad de next/image */}
      <img src={cover.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
      {/* Una de las dos imágenes ya trae el botón de play dibujado; a la
          otra se lo ponemos en el mismo sitio para que sean iguales. */}
      {!cover.hasPlayIcon && (
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          style={{
            position: "absolute",
            left: "63.5%",
            top: "51%",
            width: "10%",
            transform: "translate(-50%, -50%)",
            filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.3))",
          }}
        >
          <circle cx="12" cy="12" r="12" fill="#fff" />
          <circle cx="12" cy="12" r="10.2" fill="#16a34a" />
          <path d="M9.6 7.6v8.8l7-4.4z" fill="#fff" />
        </svg>
      )}
    </button>
  );
}
