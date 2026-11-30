# Consola de Presupuestos — Brief del Proyecto

Este archivo es el punto de partida para trabajar en este repo con Claude Code. Resume todo lo que se decidió en la fase de diseño/planificación (hecha fuera de este entorno) para que el trabajo de código pueda arrancar directo en el paso 1, sin tener que re-explicar el contexto.

## Qué es esto

Una consola donde cualquier cuenta configura su propia plantilla de presupuesto (branding, secciones, campos) y genera presupuestos en PDF para sus clientes, con envío por correo y confirmación de aprobación. Nace del caso de uso real de Luis Rivas (DJ), pero el modelo de datos está pensado multi-cuenta desde el principio — no específico a Luis.

## Modelo conceptual — tres niveles

1. **Catálogo** — campos y tipos de sección disponibles. No es global: cada cuenta arma el suyo (empezando por los campos que ya usa Luis, más los que cree).
2. **Plantilla** — lo que arma una cuenta: qué secciones eligió y con qué campos (**Estructura**), más su logo/acento/degradado/tipografía (**Tema**).
3. **Presupuesto** — una Plantilla ya rellenada con los datos de un cliente real. Esto es lo que se exporta a PDF y se envía.

## Flujo funcional (ya bocetado, ver sección "Documentos de referencia")

Configurar plantilla → guardar → elegir plantilla + llenar datos de un cliente (nuevo presupuesto) → vista previa → **exportar PDF** (en el servidor, no en el navegador del cliente) → **enviar por correo** → *después*, por separado, el cliente **aprueba** (esto solo actualiza el estado guardado — no condiciona ni dispara el envío del correo, que ya ocurrió antes).

Fase 2, explícitamente fuera de esta etapa: reportes (presupuestos por período, cliente que más pide, cliente que más aprueba).

## Decisiones de stack

| Pieza | Elección | Notas |
|---|---|---|
| Frontend | **Next.js**, desplegado en **Vercel** | app de configuración + flujo de nuevo presupuesto |
| Datos + auth | **Supabase** (Postgres + Auth + Storage) | Row Level Security hace el aislamiento por cuenta — ver `schema.sql` |
| PDF | Función serverless **dentro del mismo proyecto Next.js**, con `@sparticuz/chromium` + `puppeteer-core` | decisión de la etapa de prueba: gratis en Vercel Hobby, sin servicio aparte. **Revisar antes de cobrar en serio**: el plan Hobby de Vercel está pensado para uso no comercial |
| Correo | **Resend**, llamado directo desde el server action de Next.js (sin n8n en el medio — ver nota abajo) | gratis: 3.000/mes, 100/día, hasta 3 dominios. Necesita un dominio propio verificado (SPF/DKIM) para enviar a destinatarios reales — en sandbox solo llega a la cuenta propia. El PDF va como adjunto del correo, no como link, para que no dependa de que la URL firmada siga viva cuando el cliente lo abre |

**Cambio respecto al documento original:** el plan inicial tenía a n8n como orquestador entre "presupuesto listo" y Resend. Se descartó al implementar el paso 4: n8n aporta valor cuando hay orquestación real (reintentos, recordatorios automáticos, multi-canal), y ninguna de esas necesidades existe todavía — sumarlo ahora es un servicio más para correr/mantener a cambio de nada. Si más adelante aparece esa necesidad, migrar de "Resend directo" a "n8n en el medio" es un cambio chico y aislado (una función, no una reescritura), así que no se está perdiendo nada por elegir simple ahora.

## Cobro con Guaybo — regla de nombres de plan

El webhook (`src/lib/guaybo/process.ts`) decide qué plan activar **solo por el nombre del plan en Guaybo**: debe contener "Mensual" o "Anual". El precio no se usa a propósito — con cupones o cambios de precio de lista no es confiable. Si renombras un plan en Guaybo y el nombre ya no los contiene, las compras no activan nada y aparecen como "plan no reconocido" en Soporte (donde se pueden reprocesar). Un plan nuevo siempre requiere código: valor en `PaidPlan`/`PLAN_MONTHS`, el `check` de `plan_activations.plan` y los límites en `src/lib/plans.ts`.

## Esquema de datos

Ver **`schema.sql`** — listo para correr en el SQL editor de Supabase o como migración. Siete tablas: `accounts`, `users`, `field_catalog`, `templates`, `template_sections`, `template_section_fields`, `presupuestos`.

**Ajuste respecto al documento original:** `template_sections` y `template_section_fields` llevan `account_id` directo (denormalizado), no solo el id de su padre. El documento de arquitectura las tenía sin esa columna; se agregó al escribir el SQL porque simplifica y agiliza las políticas de RLS (evita joins anidados en cada policy) sin cambiar el modelo conceptual — mismo dato, alcanzable antes solo por join.

Todas las tablas tienen RLS activado con una función `current_account_id()` que resuelve la cuenta del usuario autenticado; cada policy compara `account_id = current_account_id()`.

**Antes de dar por buena esta etapa**: crear dos cuentas de prueba y confirmar explícitamente que ninguna puede leer ni un dato de la otra — no basta con que las policies "se vean bien".

## Staging y migraciones — regla

**Ninguna migración llega a producción sin haber corrido antes en staging.** Staging es un segundo proyecto de Supabase, y los despliegues Preview de Vercel (rama `staging`) apuntan a él en vez de a producción.

```
npm run db:staging   # aplica las pendientes a staging
npm run db:status    # qué falta en staging y en producción, sin aplicar nada
npm run db:prod      # aplica a producción — se niega si staging no las tiene
```

`scripts/db-push.mjs` hace cumplir el orden y se niega a seguir si `STAGING_DB_URL` (en `.env.staging`, ver `.env.staging.example`) contiene el id del proyecto de producción. No uses `supabase db push` suelto contra producción: se salta esa guarda.

Variables de entorno de Vercel con alcance **Preview** (todas distintas de las de producción): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (las de staging), `APP_URL` (el subdominio de staging), `INTEGRATIONS_ENC_KEY` (otra clave), `GUAYBO_WEBHOOK_TOKEN` (otro token). Los Cron Jobs solo corren en producción. Sentry separa los entornos solo (`VERCEL_ENV`).

Staging no recibe datos reales de clientes: se prueba con cuentas de prueba.

## Cómo desplegar un cambio sin afectar a clientes activos — regla

Todo cambio pasa por staging antes de producción:

1. **Local:** typecheck y tests. Si el cambio toca políticas RLS, `npm run verify:rls`.
2. **Staging:** `git push --force-with-lease origin main:staging` (la rama `staging` es descartable, se puede forzar). Probar en `staging.cotiza.facilylisto.com` con cuentas de prueba.
3. **Producción:** `git push origin main`. Vercel construye aparte y cambia al despliegue nuevo cuando está listo, sin caída.
4. **Después:** revisar `/api/health` y Sentry unos minutos, y probar lo que cambió.
5. **Si sale mal:** Vercel → Deployments → despliegue anterior → Instant Rollback. Revierte solo el código, no la base de datos.

**Migraciones (el riesgo real):**
- Staging antes de producción (`db:staging`, probar, `db:prod`).
- Aplicar la migración a producción **antes** de desplegar el código que la usa, para que el código viejo siga funcionando con la base ya migrada.
- Compatibles hacia atrás: columnas nuevas opcionales o con valor por defecto. Borrar o renombrar se hace en dos entregas: primero el código deja de usarlo, y después se borra de la base.
- Nunca borrar ni sobrescribir datos de clientes en una migración sin un respaldo previo.

**Variables de entorno:** un cambio de variables en Vercel solo aplica a despliegues **nuevos**; hay que redesplegar. Las `NEXT_PUBLIC_*` van como tipo Config (son públicas por diseño); `SUPABASE_SERVICE_ROLE_KEY` siempre como Secret. Nunca una variable con alcance "Production and Preview" si su valor difiere entre entornos.

**Desarrollo local:** `.env.local` apunta a **staging**; las llaves de producción están en `.env.prod.backup` y solo se usan a propósito (`node --env-file=.env.prod.backup …`). Un script que escriba datos (`seed:account` y similares) corre con `.env.local`; contra producción solo con permiso explícito, después de probarlo en staging y con respaldo previo. Staging se pausa si está inactivo: si su dirección no responde (NXDOMAIN), restáuralo en el panel de Supabase. Tampoco tiene claves de Resend, así que ahí no se prueba el envío de correos.

**Galería de plantillas:** vive en la base de datos de cada entorno (`gallery_templates`), no en el código. Una plantilla que se agrega a la galería en producción no aparece sola en staging; hay que copiarla. Las dos plantillas de código (`ejecutivo-formal`, `pasteleria-dulce`) están ocultas en ambos entornos mediante `gallery_template_hidden_keys`.

**Reparar datos existentes:** `scripts/repair-field-placeholders.mjs` arregla líneas con `{{FIELD:…}}` literal en plantillas ya creadas. Por defecto solo muestra qué cambiaría (`--apply` escribe, con respaldo en `.repair-backups/`); contra producción exige `--allow-prod`.

**Pendiente antes del primer cliente de pago:** respaldo semanal con `pg_dump` (falta decidir dónde guardarlo y cómo manejar el secreto de conexión) y confirmar que el plan de Supabase incluye backups automáticos.

## Tutoriales en video

Dos tutoriales, cada uno en versión vertical (celular) y horizontal (computadora): "primera plantilla" y "primer presupuesto". Se ven en dos sitios: la tarjeta "Empieza aquí" arriba de la pantalla vacía de Plantillas (`onboarding.tsx`, a donde llega toda cuenta nueva) y la página `/tutoriales` (pestaña del menú, también para colaboradores; a ellos solo se les muestra el de presupuesto).

- **Archivos:** `public/tutorials/primera-plantilla-{vertical,landscape}.mp4`, `primer-presupuesto-{vertical,landscape}.mp4` y las portadas `portada-primera-plantilla.jpg` / `portada-primer-presupuesto.jpg`. Las rutas y portadas viven en `src/lib/tutorials.ts`; el reproductor en `src/components/tutorial-video.tsx`.
- **Originales:** `/Volumes/DatosRERS/Documentos RERS/Cotiza Facil/Tutoriales App` (~120 MB cada uno, no caben en el repo). Los de `public/` son copias comprimidas a 720p (~11–13 MB): `ffmpeg -vf scale=1280:-2` (horizontal) o `scale=-2:1280` (vertical), `-c:v libx264 -crf 29 -preset slow -pix_fmt yuv420p -c:a aac -b:a 80k -ac 1 -movflags +faststart`. Si se regraba un video, recomprimirlo igual y reemplazar el archivo.
- **Portada, no primer cuadro:** el primer cuadro casi siempre es la persona hablando, así que se muestra una imagen de diseño (horizontal, 16:9) y el `<video>` no se monta hasta que se toca (no se descargan los MB a quien solo pasa por la pantalla). La imagen de la plantilla trae su botón de play dibujado; a la del presupuesto el reproductor se lo superpone (`hasPlayIcon` en `tutorials.ts`).
- **Comportamiento:** elige solo vertical u horizontal según la pantalla (con selector manual Celular/Computadora). En vertical el recuadro mide 16:9 con la portada y al tocar crece a 9:16 y se centra en pantalla. Al arrancar un video, los demás de la página vuelven a su portada; al volver con "atrás" (bfcache) también.
- **Tutorial nuevo:** comprimir los videos a `public/tutorials/`, agregar sus fuentes y portada en `src/lib/tutorials.ts` y sumar un `<TutorialVideo>` en `/tutoriales`. Las constantes van en `src/lib/` y no en el archivo `"use client"`, porque un componente de servidor no puede leerlas desde ahí.
- `.mp4`/`.jpg` están excluidos del proxy de sesión (`src/proxy.ts`), así que se sirven sin pasar por el login.

## Dirección visual — "D" (elegida)

Ver **`design-tokens.css`**. Resumen del lenguaje visual: base clara y directa (tipografía como protagonista, sin bordes duros entre secciones), con las tarjetas (secciones, chips, botones) ligeramente elevadas por una sola sombra suave — no el relieve fuerte de un neumorfismo clásico, solo lo justo para que se sientan "flotando". Paleta neutra (grises "plomo", nunca negro puro) con un verde vivo como único acento. Incluye also la variante oscura y un patrón de selector claro/oscuro para el header.

Tipografías: **Manrope** (UI) + **JetBrains Mono** (etiquetas/mono). Cargarlas vía Google Fonts o self-hosted.

## Orden de implementación sugerido

1. **Tablas y RLS** — correr `schema.sql`, probar aislamiento con dos cuentas de prueba.
2. **CRUD de plantillas** — la pantalla de Estructura + Tema, contra Supabase real.
3. **Nuevo presupuesto + vista previa** — elegir plantilla, llenar datos de cliente, ver resultado (sin exportar todavía).
4. **Exportar y enviar** — función serverless de PDF, guardado en Storage, envío directo por Resend. ✅ hecho.
5. **Aprobación del cliente** — enlace/botón que solo actualiza `status` y `approved_at`.

## Documentos de referencia (fase de diseño, fuera de este repo)

- **Plano de la Consola** — arquitectura conceptual, los tres niveles, el diagrama de ciclo de vida del presupuesto (configurar → PDF → correo → aprobación).
- **Editor de Plantilla** (canvas de diseño) — boceto funcional completo de "Estructura", "Agregar sección" y "Agregar campo" ya en la Dirección D, más las alternativas de estilo descartadas (A/B/C) para referencia.
- **Stack y Esquema de Datos** — el documento del que sale este brief, con el diagrama de componentes (fig. 3) y el detalle columna por columna de cada tabla.

Si hace falta releer el razonamiento detrás de alguna decisión (por qué RLS y no otra cosa, por qué el PDF se mueve al servidor, etc.), esos tres documentos tienen el detalle completo — este brief es el resumen operativo.

## Qué falta decidir / validar

- Confirmar que el plan Hobby de Vercel es aceptable para esta etapa (no comercial) y definir cuándo pasar a Pro.
- Verificar el dominio en Resend antes de que un presupuesto real necesite llegarle a un cliente.
- La prueba de aislamiento de RLS con dos cuentas (paso 1) no es opcional — es la pieza que reemplaza el aislamiento que faltaba cuando esto era un artifact de Claude.
