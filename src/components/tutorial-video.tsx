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

// La imagen de portada es siempre horizontal (16:9). En la versión
// vertical se muestra completa, centrada sobre una copia desenfocada de sí
// misma, para llenar el alto sin recortar el texto ni cambiar el tamaño
// del recuadro cuando arranca el video.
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
        position: "relative",
        width: "100%",
        height: "100%",
        border: "none",
        padding: 0,
        cursor: "pointer",
        overflow: "hidden",
        background: "#eef6ee",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {vertical && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: "-10%",
            backgroundImage: `url(${cover.image})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "blur(18px) saturate(1.1)",
            opacity: 0.85,
          }}
        />
      )}
      <span style={{ position: "relative", display: "block", width: "100%", aspectRatio: "16 / 9" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- imagen fija de public/, sin necesidad de next/image */}
        <img
          src={cover.image}
          alt=""
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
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
      </span>
    </button>
  );
}
