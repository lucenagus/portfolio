// Asset pipeline config.
// Originals live in /assets-src (git-ignored). Optimized files are written to /assets.
// Run `npm run optimize` after adding or changing anything here.
//
// images: one WebP per width -> assets/img/<out>-<width>.webp
//   widths are capped at the source width automatically.
//   mode: 'auto' (default) picks lossless when it is about as small as lossy
//         (flat graphics stay pixel-perfect), 'lossy' or 'lossless' to force.
// videos: H.264 MP4 without audio + first-frame WebP poster
//   -> assets/video/<out>.mp4 and assets/video/<out>-poster.webp
// copy: files copied as-is (favicons etc.)

// Full-bleed images: covers phones (3x) up to 1440 desktops at 2x.
const FULL = [800, 1280, 1920, 2880];
// Half-width / content images.
const HALF = [640, 1080, 1600, 2160];

export default {
  quality: 84, // WebP lossy quality (82–88 is visually lossless for most work)
  videoCrf: 23, // H.264 CRF (lower = better/larger). 20–26 is a sane range.

  images: [
    { src: 'shared/avatar.png', out: 'shared/avatar', widths: [96, 192] },
    { src: 'about/ufpe.png', out: 'about/ufpe', widths: [128] },

    // Home: full-screen covers (project icons are SVGs in /icons-src → sprite).
    // Covers that aren't listed here reuse the project page's first image.
    // Not on the site for now: { src: 'home/3d-scenes.jpg', out: 'home/3d-scenes', widths: FULL },

    { src: 'termoli/cover.webp', out: 'termoli/cover', widths: [800, 1280, 1920, 2000] }, // also the home cover; source is 2000px wide
    { src: 'termoli/01.png', out: 'termoli/01', widths: FULL },
    { src: 'termoli/02.png', out: 'termoli/02', widths: FULL },
    { src: 'termoli/03.png', out: 'termoli/03', widths: FULL },
    { src: 'termoli/04.png', out: 'termoli/04', widths: HALF },
    { src: 'termoli/pin.png', out: 'termoli/pin', widths: HALF },
    { src: 'termoli/06.png', out: 'termoli/06', widths: [800, 1073] },
    { src: 'termoli/07.png', out: 'termoli/07', widths: FULL },
    { src: 'termoli/08.png', out: 'termoli/08', widths: FULL },
    { src: 'termoli/09.png', out: 'termoli/09', widths: FULL },
    { src: 'termoli/10.png', out: 'termoli/10', widths: HALF },
    { src: 'termoli/11.png', out: 'termoli/11', widths: HALF },
    { src: 'termoli/12.png', out: 'termoli/12', widths: FULL },
    { src: 'termoli/13.png', out: 'termoli/13', widths: FULL },
    { src: 'termoli/14.png', out: 'termoli/14', widths: FULL },

    // The artwork (pills, mascot) is SVG, exported from the Figma deck straight
    // into assets/img/acaso-employee. The cover is also the home cover: on phones
    // it's shown at full screen height (≈1.8× the screen width, ×3 DPR), so it
    // also gets the source's full 3840 width.
    { src: 'acaso-employee/table/table-a.png', out: 'acaso-employee/cover', widths: [...FULL, 3840] },
    { src: 'acaso-employee/skillzito-pink.png', out: 'acaso-employee/skillzito-pink', widths: FULL },
    { src: 'acaso-employee/poster.png', out: 'acaso-employee/poster', widths: FULL },
    { src: 'acaso-employee/meeting-room.png', out: 'acaso-employee/meeting-room', widths: [800, 1280, 1672] },
    { src: 'acaso-employee/backpack-desk.png', out: 'acaso-employee/backpack', widths: [640, 1133] },
    { src: 'acaso-employee/bolo.png', out: 'acaso-employee/cake', widths: FULL },
    { src: 'acaso-employee/box-table.png', out: 'acaso-employee/box', widths: [640, 1080, 1448] },
    { src: 'acaso-employee/case-yellow.png', out: 'acaso-employee/phone', widths: HALF },
    { src: 'acaso-employee/tshirt-hanger.png', out: 'acaso-employee/tshirt-back', widths: [640, 1117] },
    { src: 'acaso-employee/cap-shelf.png', out: 'acaso-employee/cap', widths: [640, 1122] },
    { src: 'acaso-employee/coasters-table.png', out: 'acaso-employee/coasters', widths: [640, 1124] },
    { src: 'acaso-employee/bottle-gym.png', out: 'acaso-employee/bottle', widths: [640, 1080, 1536] },
    { src: 'acaso-employee/bookmark-concrete.png', out: 'acaso-employee/bookmark', widths: FULL },
    { src: 'acaso-employee/pin.png', out: 'acaso-employee/pin', widths: HALF },
    { src: 'acaso-employee/balao.png', out: 'acaso-employee/balloon', widths: HALF },
  ],

  videos: [
    // Full-screen covers (shown much larger than their 700px source): keep more detail
    { src: 'home/unleash.mp4', out: 'home/unleash', maxWidth: 700, crf: 18 },
    // Excerpt of the 2:22 film, cut on scene changes. Light denoise (film grain is
    // expensive) and extra bits for the dark scenes, which would band otherwise
    { src: 'home/acaso-o-ponto.mp4', out: 'home/acaso-o-ponto', maxWidth: 1920, crf: 28,
      start: 11.84, duration: 21.56, denoise: '3:0:6:0', x264: 'aq-mode=3:aq-strength=1.0:chroma-qp-offset=-4' },
    { src: 'termoli/motion-1.mp4', out: 'termoli/motion-1', maxWidth: 720 },
    { src: 'termoli/motion-2.mp4', out: 'termoli/motion-2', maxWidth: 720 },
    { src: 'termoli/motion-3.mp4', out: 'termoli/motion-3', maxWidth: 720 },
    { src: 'termoli/vertical.mp4', out: 'termoli/vertical', maxWidth: 720, audio: true }, // has a sound toggle
  ],

  copy: [
    { src: 'shared/favicon-light.png', out: 'img/favicon-light.png' },
    { src: 'shared/favicon-dark.png', out: 'img/favicon-dark.png' },
  ],
};
