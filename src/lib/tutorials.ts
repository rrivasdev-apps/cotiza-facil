export type TutorialVideoSources = {
  landscape: { src: string };
  vertical: { src: string };
};

export type TutorialCover = {
  kind: "template" | "budget";
  title: string;
  subtitle: string;
  duration: string;
};

export const FIRST_TEMPLATE_COVER: TutorialCover = {
  kind: "template",
  title: "Crea tu primera plantilla",
  subtitle: "Mira qué fácil es: eliges un diseño, pones tu marca y queda lista para usar.",
  duration: "5 min",
};

export const FIRST_BUDGET_COVER: TutorialCover = {
  kind: "budget",
  title: "Crea tu primer presupuesto",
  subtitle: "Elige tu plantilla, llena los datos del cliente y envíalo en minutos.",
  duration: "5 min",
};

export const FIRST_TEMPLATE_VIDEO: TutorialVideoSources = {
  landscape: {
    src: "/tutorials/primera-plantilla-landscape.mp4",
  },
  vertical: {
    src: "/tutorials/primera-plantilla-vertical.mp4",
  },
};

export const FIRST_BUDGET_VIDEO: TutorialVideoSources = {
  landscape: {
    src: "/tutorials/primer-presupuesto-landscape.mp4",
  },
  vertical: {
    src: "/tutorials/primer-presupuesto-vertical.mp4",
  },
};
