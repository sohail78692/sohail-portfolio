export interface SocialLink {
  id: 'github' | 'linkedin' | 'x';
  label: string;
  handle: string;
  href: string;
}

export const PROFILE = {
  name: 'Sohail Akhtar',
  role: 'Creative & Full-Stack Developer',
  location: 'India · Open to remote',
  availability: 'Available',
  email: 'sohail786akh@gmail.com',
  buyMeACoffee: 'https://buymeacoffee.com/sohail786akh',
  bio: 'Crafting expressive web interfaces, interactive WebGL motion, and resilient full-stack applications with an obsession for speed and tactile detail.',
  stack: [
    'React',
    'TypeScript',
    'Next.js',
    'Node.js',
    'Tailwind CSS',
    'WebGL / Three.js',
  ],
  // Drop your resume PDF in `public/resume.pdf` and set `'/resume.pdf'`, or paste a hosted URL.
  resumeUrl: '',
  socials: [
    {
      id: 'github',
      label: 'GitHub',
      handle: '@sohail78692',
      href: 'https://github.com/sohail78692',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      handle: '/in/sohail-akhtar-49229032a',
      href: 'https://www.linkedin.com/in/sohail-akhtar-49229032a/',
    },
    {
      id: 'x',
      label: 'X / Twitter',
      handle: '@sohail786akh',
      href: 'https://x.com/sohail786akh',
    },
  ] as SocialLink[],
};
