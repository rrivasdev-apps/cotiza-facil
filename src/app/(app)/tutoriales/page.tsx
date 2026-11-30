import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentAccount } from "@/lib/account";
import { TutorialVideo } from "@/components/tutorial-video";
import { FIRST_BUDGET_COVER, FIRST_BUDGET_VIDEO, FIRST_TEMPLATE_COVER, FIRST_TEMPLATE_VIDEO } from "@/lib/tutorials";

const sectionStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "1rem",
  background: "var(--card)",
  borderRadius: "var(--radius-lg)",
  boxShadow: "var(--sh-soft)",
  padding: "1.5rem",
};

const stepBadgeStyle: React.CSSProperties = {
  fontFamily: "var(--font-mono)",
  fontSize: "0.7rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: "var(--accent)",
  fontWeight: 700,
};

const linkButtonStyle: React.CSSProperties = {
  alignSelf: "flex-start",
  background: "var(--btn-primary-bg)",
  color: "var(--btn-primary-fg)",
  borderRadius: "var(--radius-md)",
  padding: "0.65rem 1.1rem",
  fontWeight: 700,
  fontSize: "0.9rem",
};

// Los videos en orden de uso: primero la plantilla (que solo arma el
// dueño de la cuenta), después el presupuesto (que también hace un
// colaborador). Por eso a un colaborador solo se le muestra el segundo.
export default async function TutorialesPage() {
  const supabase = await createClient();
  const account = await getCurrentAccount(supabase);
  const isOwner = account?.isOwner ?? false;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", maxWidth: 880, margin: "0 auto" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        <h1 style={{ fontSize: "1.5rem", fontWeight: 800 }}>Tutoriales</h1>
        <p style={{ color: "var(--ink-dim)", fontSize: "0.95rem" }}>
          Dos videos cortos para sacarle provecho a Cotiza Fácil desde el primer día. Elige la versión para
          celular o para computadora.
        </p>
      </div>

      {isOwner && (
        <section style={sectionStyle} aria-labelledby="tutorial-plantilla">
          <div>
            <div style={stepBadgeStyle}>Paso 1</div>
            <h2 id="tutorial-plantilla" style={{ fontSize: "1.15rem", fontWeight: 700 }}>
              Tu primera plantilla
            </h2>
            <p style={{ color: "var(--ink-dim)", fontSize: "0.9rem" }}>
              Desde la galería hasta una plantilla lista con tu marca.
            </p>
          </div>
          <TutorialVideo title="Tutorial: tu primera plantilla" sources={FIRST_TEMPLATE_VIDEO} cover={FIRST_TEMPLATE_COVER} />
          <Link href="/plantillas/galeria" style={linkButtonStyle}>
            Ir a la galería de plantillas
          </Link>
        </section>
      )}

      <section style={sectionStyle} aria-labelledby="tutorial-presupuesto">
        <div>
          <div style={stepBadgeStyle}>{isOwner ? "Paso 2" : "Tutorial"}</div>
          <h2 id="tutorial-presupuesto" style={{ fontSize: "1.15rem", fontWeight: 700 }}>
            Tu primer presupuesto
          </h2>
          <p style={{ color: "var(--ink-dim)", fontSize: "0.9rem" }}>
            Elegir la plantilla, llenar los datos del cliente, exportar el PDF y enviarlo.
          </p>
        </div>
        <TutorialVideo title="Tutorial: tu primer presupuesto" sources={FIRST_BUDGET_VIDEO} cover={FIRST_BUDGET_COVER} />
        <Link href="/presupuestos/new" style={linkButtonStyle}>
          Crear un presupuesto
        </Link>
      </section>
    </div>
  );
}
