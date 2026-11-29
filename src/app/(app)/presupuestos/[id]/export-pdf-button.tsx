"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getPresupuestoPdfUrl, sendPresupuesto, sendPresupuestoHtml, shareWhatsApp } from "@/lib/presupuestos/actions";

const buttonStyle: React.CSSProperties = {
  background: "var(--btn-primary-bg)",
  color: "var(--btn-primary-fg)",
  border: "none",
  borderRadius: 8,
  padding: "0.6rem 1.25rem",
  font: "inherit",
  fontWeight: 600,
  cursor: "pointer",
};

const accentButtonStyle: React.CSSProperties = {
  ...buttonStyle,
  background: "var(--accent)",
};

const secondaryButtonStyle: React.CSSProperties = {
  ...buttonStyle,
  background: "transparent",
  color: "var(--ink-dim)",
  boxShadow: "var(--sh-soft)",
};

// iPadOS se identifica como Macintosh, de ahí el chequeo de touch.
function isMobileDevice() {
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1;
}

export function ExportPdfButton({
  presupuestoId,
  hasPdf,
  clientEmail,
  emailConfigured,
  hasSenderEmail,
  isOwner,
}: {
  presupuestoId: string;
  hasPdf: boolean;
  clientEmail: string;
  emailConfigured: boolean;
  hasSenderEmail: boolean;
  isOwner: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<"export" | "view" | "send" | "send-html" | "whatsapp" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const openUrl = (u: string) => {
    setUrl(u);
    window.open(u, "_blank", "noopener,noreferrer");
  };

  const exportPdf = async () => {
    setPending("export");
    setError(null);
    try {
      const res = await fetch(`/api/presupuestos/${presupuestoId}/export`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "No se pudo exportar el PDF.");
      openUrl(body.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ocurrió un error.");
    } finally {
      setPending(null);
    }
  };

  const viewLastPdf = async () => {
    setPending("view");
    setError(null);
    try {
      const u = await getPresupuestoPdfUrl(presupuestoId);
      openUrl(u);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ocurrió un error.");
    } finally {
      setPending(null);
    }
  };

  const send = async () => {
    setPending("send");
    setError(null);
    const result = await sendPresupuesto(presupuestoId);
    if (result.error) {
      setError(result.error);
    } else {
      setSent(true);
      router.refresh();
    }
    setPending(null);
  };

  const sendHtml = async () => {
    setPending("send-html");
    setError(null);
    const result = await sendPresupuestoHtml(presupuestoId);
    if (result.error) {
      setError(result.error);
    } else {
      setSent(true);
      router.refresh();
    }
    setPending(null);
  };

  const shareOnWhatsApp = async () => {
    setPending("whatsapp");
    setError(null);
    // En computadora, WhatsApp Web abre en una pestaña aparte para que
    // la app siga en el presupuesto al terminar de enviar. La pestaña se
    // abre ya (dentro del clic) y se le asigna la URL después del await:
    // abrirla después del await la bloquearía el navegador como popup.
    const whatsappTab = isMobileDevice() ? null : window.open("", "_blank");
    // try/finally: si algo lanza (Safari puede rechazar asignarle la URL a
    // la pestaña pre-abierta), el botón no puede quedarse en "Abriendo..."
    // deshabilitado para siempre.
    try {
      const result = await shareWhatsApp(presupuestoId);
      if (result.error) {
        whatsappTab?.close();
        setError(result.error);
      } else {
        router.refresh();
        if (result.url) {
          // Enlace visible de respaldo: si el navegador bloquea la
          // apertura automática, un toque directo siempre funciona.
          setWhatsappUrl(result.url);
          if (whatsappTab) {
            whatsappTab.location.href = result.url;
          } else {
            // Móvil: misma pestaña. En iPhone, window.open después de un
            // await no cuenta como gesto del usuario y WhatsApp abre la
            // app sin el texto precargado.
            window.location.href = result.url;
          }
        } else {
          whatsappTab?.close();
        }
      }
    } catch {
      whatsappTab?.close();
      setError("No se pudo abrir WhatsApp automáticamente. Usa el enlace de abajo.");
    } finally {
      setPending(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxWidth: 816 }}>
      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button type="button" onClick={exportPdf} disabled={pending !== null} style={buttonStyle}>
          {pending === "export" ? "Generando..." : "Exportar PDF"}
        </button>
        {hasPdf && (
          <button type="button" onClick={viewLastPdf} disabled={pending !== null} style={secondaryButtonStyle}>
            {pending === "view" ? "Abriendo..." : "Ver último PDF"}
          </button>
        )}
        <button type="button" onClick={shareOnWhatsApp} disabled={pending !== null} style={secondaryButtonStyle}>
          {pending === "whatsapp" ? "Abriendo..." : "Compartir por WhatsApp"}
        </button>
        {emailConfigured ? (
          <>
            <button type="button" onClick={send} disabled={pending !== null} style={accentButtonStyle}>
              {pending === "send" ? "Enviando..." : `Enviar a ${clientEmail}`}
            </button>
            <button type="button" onClick={sendHtml} disabled={pending !== null} style={secondaryButtonStyle}>
              {pending === "send-html" ? "Enviando..." : "Enviar con diseño (HTML)"}
            </button>
          </>
        ) : hasSenderEmail ? (
          <span style={{ fontSize: "0.8rem", color: "var(--ink-faint)", alignSelf: "center" }}>
            Envío por correo no configurado todavía.
          </span>
        ) : (
          <span style={{ fontSize: "0.8rem", color: "var(--ink-faint)", alignSelf: "center" }}>
            Falta configurar tu{" "}
            {isOwner ? (
              <Link href="/cuenta" style={{ color: "var(--accent)", fontWeight: 600 }}>
                correo remitente
              </Link>
            ) : (
              "correo remitente (lo configura el propietario del workspace)"
            )}
            .
          </span>
        )}
      </div>
      {sent && <p style={{ color: "var(--accent)", fontSize: "0.85rem" }}>Enviado a {clientEmail}.</p>}
      {error && <p style={{ color: "#c0392b", fontSize: "0.85rem" }}>{error}</p>}
      {whatsappUrl && (
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)", fontSize: "0.85rem" }}>
          Si WhatsApp no se abrió, toca aquí para abrirlo
        </a>
      )}
      {url && (
        <a href={url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)", fontSize: "0.85rem" }}>
          Abrir PDF en una pestaña nueva
        </a>
      )}
    </div>
  );
}
