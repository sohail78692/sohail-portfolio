export interface Project {
  id: string;
  title: string;
  /** One short line shown under the title. */
  tagline: string;
  /** Two or three sentences: what it is, what you did, what's interesting. */
  description: string;
  year: string;
  /** Your role, e.g. "Solo build", "Frontend lead". */
  role?: string;
  tags: string[];
  links: {
    /** Live site URL. Without one, the "Live" button shows as unavailable. */
    live?: string;
    /** Repository URL. Without one, the "GitHub" button shows as unavailable. */
    code?: string;
  };
  /**
   * Screenshot in /public/projects/, e.g. '/projects/my-app.jpg'.
   * A 16:10 capture of the top of the site works best (1280×800).
   * Without one, the frame shows the title on a blank frame.
   */
  image?: string;
  /** Featured projects come first on the reel (in the order listed). */
  featured?: boolean;
  /** Marks a placeholder entry. */
  draft?: boolean;
}

// To add a project: put a screenshot in /public/projects/ and add an entry here.
const PUBLISHED: Project[] = [
  {
    id: 'qylora',
    title: 'Qylora',
    tagline: 'A living Dynamic Island for the top of Windows 10 and 11.',
    description:
      'Synced lyrics, offline AI, a text grabber, clipboard pins, weather and timers, all in one frosted pill at the top of the screen. Free, open source and zero telemetry.',
    year: '2026',
    tags: ['Windows', 'Desktop app'],
    links: {
      live: 'https://qylora.pages.dev/',
      code: 'https://github.com/sohail78692/Qylora-releases',
    },
    image: '/projects/qylora.jpg',
    featured: true,
  },
  {
    id: 'nimblu',
    title: 'Nimblu',
    tagline: 'A glass Dock and menu bar for Windows 11.',
    description:
      'One menu bar for every app, quick search, an app grid, Control Center, widgets and wallpapers. Free, with no ads and no account, and quitting puts Windows back as it was.',
    year: '2026',
    tags: ['Windows', 'Desktop app'],
    links: {
      live: 'https://nimblu.pages.dev/',
    },
    image: '/projects/nimblu.jpg',
    featured: true,
  },
  {
    id: 'railway-corporation',
    title: 'Railway Corporation',
    tagline: 'Build and run a 3D railway empire across a world of your own.',
    description:
      'Lay track, run passenger and cargo trains, link mines and factories, and balance demand and pricing across a living isometric 3D world. Includes cloud-saved companies, map overlays, research progression and online rankings, all free in the browser.',
    year: '2026',
    tags: ['WebGL', '3D Game', 'Full-Stack'],
    links: {
      live: 'https://railway-corporation.onrender.com/',
    },
    image: '/projects/railway-corporation.jpg',
    featured: true,
  },
  {
    id: 'luminub',
    title: 'Luminub',
    tagline: 'A tiny desktop pet whose face shows how your battery is doing.',
    description:
      'A glowing buddy for the corner of your Windows or Mac screen: cozy when charging, sleepy when low. Free, native and fully offline.',
    year: '2026',
    tags: ['Windows', 'macOS', 'Desktop app'],
    links: {
      live: 'https://luminub.pages.dev/',
      code: 'https://github.com/sohail78692/luminub-releases',
    },
    image: '/projects/luminub.jpg',
    featured: true,
  },
  {
    id: 'mechanical-heart',
    title: 'Mechanical Heart',
    tagline: 'A beating steampunk heart you can explore in 3D.',
    description:
      'Fourteen meshing gears, pistons and pressure gauges, all running from one clock. Every part is modelled in code with Three.js, with no 3D model files to download.',
    year: '2026',
    tags: ['Three.js', 'WebGL', 'JavaScript'],
    links: {
      live: 'https://mechanical-heart.pages.dev/',
      code: 'https://github.com/sohail78692/Mechanical-Heart',
    },
    image: '/projects/mechanical-heart.jpg',
    featured: true,
  },
  {
    id: 'anime-swordsman',
    title: 'Anime Swordsman',
    tagline: 'A 3D anime character you can turn, light and animate.',
    description:
      'Nine actions with blended transitions, four light moods, and cloth and hair that move. The character, his clothes and every animation are generated from code, with no 3D model to download.',
    year: '2026',
    tags: ['Three.js', 'TypeScript', 'WebGL'],
    links: {
      live: 'https://sohail-anime3d.pages.dev/',
      code: 'https://github.com/sohail78692/Sohail-anime3d',
    },
    image: '/projects/anime-swordsman.jpg',
    featured: true,
  },
  {
    id: 'samurai-keyboard',
    title: 'Samurai Keyboard',
    tagline: 'A 3D mechanical keyboard you can type on and hear.',
    description:
      'Click the 78 keys or use your own keyboard: each one moves, lights up and makes a sound. Eight lighting modes and three switch types, with every mesh, texture and key sound generated in code.',
    year: '2026',
    tags: ['Three.js', 'JavaScript', 'Web Audio'],
    links: {
      live: 'https://samurai3dkeyboard.pages.dev/',
      code: 'https://github.com/sohail78692/Samurai-Keyboard',
    },
    image: '/projects/samurai-keyboard.jpg',
    featured: true,
  },
  {
    id: 'celestial-armillary-orb',
    title: 'Celestial Armillary Orb',
    tagline: 'A glowing pearl inside five turning rings, in 3D.',
    description:
      'Gold and obsidian rings nested like a real gimbal, each turning at its own speed around an iridescent pearl. Orbit it, zoom in or pause it. Everything is generated in code, in a single HTML file.',
    year: '2026',
    tags: ['Three.js', 'JavaScript', 'WebGL'],
    links: {
      live: 'https://sohail78692.github.io/Celestial-Armillary-Orb/',
      code: 'https://github.com/sohail78692/Celestial-Armillary-Orb',
    },
    image: '/projects/celestial-armillary-orb.jpg',
    featured: true,
  },
  {
    id: 'tourbillon-watch',
    title: 'Tourbillon Watch',
    tagline: 'A luxury 3D watch that keeps your real time.',
    description:
      'Real gears, a working Swiss lever escapement, a flying tourbillon and a minute repeater that chimes the time. Wind it, set it or take it apart. Every part is generated in code, with no 3D models.',
    year: '2026',
    tags: ['Three.js', 'JavaScript', 'Web Audio'],
    links: {
      live: 'https://sohail78692.github.io/tourbillon-watch/',
      code: 'https://github.com/sohail78692/tourbillon-watch',
    },
    image: '/projects/tourbillon-watch.jpg',
    featured: true,
  },
  {
    id: 'portfolio',
    title: 'Interactive Portfolio',
    tagline: 'A single-screen portfolio with a mascot that watches you back.',
    description:
      'Hand-illustrated mascot with nine gaze angles, WebGL fluid ink typography, a pull-cord lamp theme switch and a physics-driven 3D lanyard card.',
    year: '2026',
    role: 'Design & build',
    tags: ['React', 'TypeScript', 'Three.js', 'WebGL', 'Tailwind'],
    links: {
      live: '/', // this site itself
      code: 'https://github.com/sohail78692/sohail-portfolio',
    },
    image: '/projects/portfolio.jpg',
  },
];

/** Featured first (in listed order), then the rest. */
export const VISIBLE_PROJECTS: Project[] = [...PUBLISHED].sort(
  (a, b) => Number(!!b.featured) - Number(!!a.featured)
);
