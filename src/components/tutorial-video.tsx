"use client";

import { useEffect, useState } from "react";

import type { TutorialCover, TutorialVideoSources } from "@/lib/tutorials";

type Orientation = "vertical" | "landscape";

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

  useEffect(() => {
    if (chosenByUser) return;
    const query = window.matchMedia("(max-width: 700px) and (orientation: portrait)");
    const apply = () => setOrientation(query.matches ? "vertical" : "landscape");
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [chosenByUser]);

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
        style={{
          width: "100%",
          // El vertical se limita en alto (no más del 70% de la pantalla)
          // para que no obligue a hacer scroll para ver los controles.
          maxWidth: isVertical ? "min(100%, 340px)" : maxLandscapeWidth,
          aspectRatio: isVertical ? "9 / 16" : "16 / 9",
          maxHeight: isVertical ? "70vh" : undefined,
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
          <CoverButton cover={cover} title={title} vertical={isVertical} onPlay={() => setStarted(true)} />
        )}
      </div>
    </div>
  );
}

// Ilustraciones simples (no capturas del video, donde casi siempre sale
// la persona hablando): una plantilla con bloques para el tutorial de
// plantilla, y un documento con total y "enviar" para el de presupuesto.
function CoverIllustration({ kind, size }: { kind: TutorialCover["kind"]; size: number }) {
  const common = { width: size, height: size, viewBox: "0 0 120 120", fill: "none", "aria-hidden": true } as const;
  if (kind === "template") {
    return (
      <svg {...common}>
        <rect x="22" y="10" width="76" height="100" rx="8" fill="rgba(255,255,255,0.95)" />
        <rect x="32" y="20" width="22" height="14" rx="4" fill="currentColor" opacity="0.9" />
        <rect x="60" y="22" width="30" height="4" rx="2" fill="currentColor" opacity="0.35" />
        <rect x="60" y="30" width="20" height="4" rx="2" fill="currentColor" opacity="0.2" />
        <rect x="32" y="44" width="56" height="18" rx="4" fill="currentColor" opacity="0.14" />
        <rect x="32" y="68" width="56" height="18" rx="4" fill="currentColor" opacity="0.14" />
        <rect x="32" y="92" width="34" height="10" rx="5" fill="currentColor" />
        <circle cx="94" cy="26" r="14" fill="currentColor" />
        <path d="M94 19v14M87 26h14" stroke="white" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="22" y="10" width="76" height="100" rx="8" fill="rgba(255,255,255,0.95)" />
      <rect x="32" y="22" width="34" height="6" rx="3" fill="currentColor" opacity="0.5" />
      <rect x="32" y="36" width="56" height="5" rx="2.5" fill="currentColor" opacity="0.2" />
      <rect x="32" y="47" width="56" height="5" rx="2.5" fill="currentColor" opacity="0.2" />
      <rect x="32" y="58" width="44" height="5" rx="2.5" fill="currentColor" opacity="0.2" />
      <rect x="32" y="72" width="56" height="1.5" fill="currentColor" opacity="0.25" />
      <rect x="54" y="80" width="34" height="9" rx="3" fill="currentColor" opacity="0.9" />
      <circle cx="90" cy="100" r="15" fill="currentColor" />
      <path d="M83 100l5 5 9-10" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CoverButton({
  cover,
  title,
  vertical,
  onPlay,
}: {
  cover: TutorialCover;
  title: string;
  vertical: boolean;
  onPlay: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label={`Reproducir: ${title}`}
      style={{
        width: "100%",
        height: "100%",
        border: "none",
        cursor: "pointer",
        color: "#128040",
        background: "linear-gradient(135deg, #16a34a 0%, #0f6b35 100%)",
        display: "flex",
        flexDirection: vertical ? "column" : "row",
        alignItems: "center",
        justifyContent: "center",
        gap: vertical ? "1.25rem" : "clamp(1.25rem, 4vw, 3rem)",
        padding: vertical ? "1.5rem" : "1.5rem clamp(1.25rem, 5vw, 3.5rem)",
        textAlign: vertical ? "center" : "left",
        font: "inherit",
      }}
    >
      {/* Verdes fijos (no los tokens): en modo oscuro --accent-hover es un
          verde claro y el texto blanco de la portada perdería contraste. */}
      <span style={{ flex: "0 0 auto", color: "#128040", display: "flex", filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.25))" }}>
        <CoverIllustration kind={cover.kind} size={vertical ? 150 : 190} />
      </span>
      <span style={{ display: "flex", flexDirection: "column", gap: "0.6rem", alignItems: vertical ? "center" : "flex-start", color: "#fff", minWidth: 0 }}>
        <span style={{ fontSize: vertical ? "1.45rem" : "clamp(1.35rem, 3.4vw, 2rem)", fontWeight: 800, lineHeight: 1.15, letterSpacing: "-0.01em" }}>
          {cover.title}
        </span>
        <span style={{ fontSize: "0.95rem", opacity: 0.92, lineHeight: 1.4, maxWidth: 380 }}>{cover.subtitle}</span>
        <span
          style={{
            marginTop: "0.4rem",
            display: "inline-flex",
            alignItems: "center",
            gap: "0.55rem",
            background: "#fff",
            color: "#128040",
            borderRadius: 999,
            padding: "0.7rem 1.3rem 0.7rem 1rem",
            fontWeight: 800,
            fontSize: "0.95rem",
            boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden>
            <circle cx="12" cy="12" r="12" fill="currentColor" />
            <path d="M9.5 7.5v9l7.5-4.5z" fill="#fff" />
          </svg>
          Ver el video · {cover.duration}
        </span>
      </span>
    </button>
  );
}
