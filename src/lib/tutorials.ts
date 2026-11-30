export type TutorialVideoSources = {
  landscape: { src: string };
  vertical: { src: string };
};

export type TutorialCover = {
  title: string;
  image: string;
  // La imagen de la plantilla ya trae su botón de play dibujado; la del
  // presupuesto no, y el reproductor se lo agrega.
  hasPlayIcon: boolean;
};

export const FIRST_TEMPLATE_COVER: TutorialCover = {
  title: "Crea tu primera plantilla",
  image: "/tutorials/portada-primera-plantilla.jpg",
  hasPlayIcon: true,
};

export const FIRST_BUDGET_COVER: TutorialCover = {
  title: "Crea tu primer presupuesto",
  image: "/tutorials/portada-primer-presupuesto.jpg",
  hasPlayIcon: false,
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
