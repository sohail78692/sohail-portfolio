export interface SocialLink {
  id: 'github' | 'linkedin' | 'x';
  label: string;
  handle: string;
  href: string;
}

export const PROFILE = {
  email: 'sohail786akh@gmail.com',
  availability: 'Available',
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
