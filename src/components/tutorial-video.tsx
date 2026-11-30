"use client";

import { useEffect, useState } from "react";

import type { TutorialVideoSources } from "@/lib/tutorials";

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
  maxLandscapeWidth = 820,
}: {
  title: string;
  sources: TutorialVideoSources;
  maxLandscapeWidth?: number;
}) {
  // Arranca en horizontal para que el HTML del servidor y el primer render
  // del cliente coincidan; el efecto corrige enseguida si es un celular.
  const [orientation, setOrientation] = useState<Orientation>("landscape");
  const [chosenByUser, setChosenByUser] = useState(false);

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
        {/* key: al cambiar de versión se crea un <video> nuevo; si no,
            el navegador conserva el anterior y puede quedarse con el
            archivo viejo cargado. */}
        <video
          key={current.src}
          src={current.src}
          poster={current.poster}
          controls
          playsInline
          preload="metadata"
          aria-label={title}
          style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
        />
      </div>
    </div>
  );
}
