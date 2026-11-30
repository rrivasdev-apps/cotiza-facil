export type TutorialVideoSources = {
  landscape: { src: string; poster: string };
  vertical: { src: string; poster: string };
};

export const FIRST_TEMPLATE_VIDEO: TutorialVideoSources = {
  landscape: {
    src: "/tutorials/primera-plantilla-landscape.mp4",
    poster: "/tutorials/primera-plantilla-landscape.jpg",
  },
  vertical: {
    src: "/tutorials/primera-plantilla-vertical.mp4",
    poster: "/tutorials/primera-plantilla-vertical.jpg",
  },
};

export const FIRST_BUDGET_VIDEO: TutorialVideoSources = {
  landscape: {
    src: "/tutorials/primer-presupuesto-landscape.mp4",
    poster: "/tutorials/primer-presupuesto-landscape.jpg",
  },
  vertical: {
    src: "/tutorials/primer-presupuesto-vertical.mp4",
    poster: "/tutorials/primer-presupuesto-vertical.jpg",
  },
};
