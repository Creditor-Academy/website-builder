import { v4 as uuidv4 } from 'uuid';
import canvasPlaceholderImg from '@/assets/canvas-placeholder.svg';

const createPlaceholderLogoUrl = (label: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="40" viewBox="0 0 160 40" fill="none"><rect x="1" y="1" width="158" height="38" rx="8" stroke="#CBD5E1" stroke-width="1.5" fill="#F8FAFC"/><text x="80" y="25" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="600" fill="#475569">${label}</text></svg>`,
  )}`;

// Import template-specific creators
export * from './templates/Business';
export * from './templates/Portfolio';
export * from './templates/Ecommerce';
export * from './templates/Consultant';
export * from './templates/Agencies';
export * from './templates/Coach';
export * from './templates/Restaurant';
export * from './templates/Blog';

// --- Default Sections (Shared/Fallback) ---

export const createDefaultHeroSection = (variant = 'split') => ({
  id: uuidv4(),
  type: 'hero',
  variant,
  name: 'Hero Section',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: 'transparent',
    backgroundGradient: variant === 'gradient' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)' : null,
    useGradient: variant === 'gradient',
    padding: variant === 'minimal' ? '15px 0' : '15px 0',
    minHeight: variant === 'minimal' ? '360px' : '480px',
  },
  content: {
    headline: 'Build Beautiful Websites Without Code',
    subheadline: 'Drag, drop, and design your dream website with our intuitive builder. No coding required.',
    ctaText: 'Get Started Free',
    ctaSecondaryText: 'Watch Demo',
    primaryRouteType: 'anchor',
    primaryRouteUrl: '#features-section',
    secondaryRouteType: 'anchor',
    secondaryRouteUrl: '#call-to-action',
    imageUrl: canvasPlaceholderImg,
    videoUrl: '',
  },
  components: [],
});

export const createDefaultFeaturesSection = (variant = 'grid') => ({
  id: uuidv4(),
  type: 'features',
  variant,
  name: 'Features Section',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: 'transparent',
    padding: '100px 0',
  },
  content: {
    headline: 'Powerful Features',
    subheadline: 'Everything you need to build stunning websites',
    features: [
      { id: uuidv4(), icon: 'Layers', title: 'Drag & Drop Builder', description: 'Intuitive drag and drop interface that makes building websites a breeze.' },
      { id: uuidv4(), icon: 'Palette', title: 'Beautiful Templates', description: 'Start with professionally designed templates and customize them to your needs.' },
      { id: uuidv4(), icon: 'Smartphone', title: 'Fully Responsive', description: 'Your website looks perfect on any device, from desktop to mobile.' },
      { id: uuidv4(), icon: 'Zap', title: 'Lightning Fast', description: 'Optimized for speed to ensure your visitors have the best experience.' },
      { id: uuidv4(), icon: 'Shield', title: 'Secure & Reliable', description: 'Enterprise-grade security to keep your website and data safe.' },
      { id: uuidv4(), icon: 'BarChart', title: 'Analytics Built-in', description: 'Track your website performance with integrated analytics tools.' },
    ],
  },
  components: [],
});

export const createDefaultServicesSection = () => ({
  id: uuidv4(),
  type: 'services',
  name: 'Services Section',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#f8fafc',
    padding: '100px 0',
  },
  content: {
    headline: 'Our Services',
    subheadline: 'Comprehensive solutions for your digital presence',
    services: [
      { id: uuidv4(), imageUrl: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'Web Design', description: 'Beautiful, custom designs that capture your brand identity and engage your audience.', link: '#features-section' },
      { id: uuidv4(), imageUrl: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'Development', description: 'Robust, scalable web applications built with modern technologies.', link: '#features-section' },
      { id: uuidv4(), imageUrl: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'SEO Optimization', description: 'Improve your search rankings and drive organic traffic to your website.', link: '#features-section' },
    ],
  },
  components: [],
});

export const createDefaultCTASection = (variant = 'simple') => ({
  id: uuidv4(),
  type: 'cta',
  variant,
  name: 'Call to Action',
  visible: true,
  locked: false,
  styles: {
    backgroundGradient: variant === 'banner'
      ? 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 100%)'
      : 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
    padding: variant === 'floating' ? '40px 0' : '80px 0',
  },
  content: {
    headline: 'Ready to Get Started?',
    subheadline: 'Join thousands of creators who are already building amazing websites.',
    ctaText: 'Start Building Now',
    ctaSecondaryText: 'Contact Sales',
    primaryRouteUrl: '#call-to-action',
    secondaryRouteUrl: '#features-section',
  },
  components: [],
});

export const createDefaultTestimonialsSection = () => ({
  id: uuidv4(),
  type: 'testimonials',
  name: 'Testimonials',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#ffffff',
    padding: '100px 0',
  },
  content: {
    headline: 'What Our Clients Say',
    subheadline: 'Trusted by thousands of happy customers worldwide',
    testimonials: [
      { id: uuidv4(), quote: 'This builder transformed how we create websites. Incredibly intuitive and powerful!', name: 'Sarah Johnson', role: 'CEO, TechStart', avatar: 'https://webstudio.lmsathena.com/defaults/cover.png', rating: 5 },
      { id: uuidv4(), quote: 'The best investment we made for our design workflow. Highly recommended!', name: 'Michael Chen', role: 'Design Lead, Creative Co', avatar: 'https://webstudio.lmsathena.com/defaults/cover.png', rating: 5 },
      { id: uuidv4(), quote: 'Finally a tool that lets me build professional sites without writing code.', name: 'Emily Davis', role: 'Freelancer', avatar: 'https://webstudio.lmsathena.com/defaults/cover.png', rating: 5 },
    ],
  },
  components: [],
});

export const createDefaultCaseStudiesSection = () => ({
  id: uuidv4(),
  type: 'casestudies',
  name: 'Case Studies',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#0f172a',
    padding: '110px 0',
    color: '#e2e8f0',
  },
  content: {
    headline: 'Proven Results',
    subheadline: 'Real transformations. Real numbers.',
    accentColor: '#d4af37',
    cases: [
      {
        id: uuidv4(),
        industry: 'Example Industry',
        client: 'Example Client',
        challenge: 'Describe the challenge here.',
        result: 'Describe the result here.',
        metric: 'Impact Metric',
      },
    ],
  },
  components: [],
});

export const createDefaultPricingSection = () => ({
  id: uuidv4(),
  type: 'pricing',
  name: 'Pricing',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#f8fafc',
    padding: '100px 0',
  },
  content: {
    headline: 'Simple, Transparent Pricing',
    subheadline: 'Choose the plan that works best for you',
    plans: [
      { id: uuidv4(), name: 'Starter', description: 'Perfect for individuals', price: 9, features: ['5 Projects', 'Basic Templates', 'Email Support', 'Custom Domain'], ctaText: 'Get Started', popular: false },
      { id: uuidv4(), name: 'Pro', description: 'Best for growing teams', price: 29, features: ['Unlimited Projects', 'Premium Templates', 'Priority Support', 'Custom Domain', 'Analytics', 'Team Collaboration'], ctaText: 'Get Started', popular: true },
      { id: uuidv4(), name: 'Enterprise', description: 'For large organizations', price: 99, features: ['Everything in Pro', 'Dedicated Support', 'SSO & Security', 'API Access', 'White Label'], ctaText: 'Contact Sales', popular: false },
    ],
  },
  components: [],
});

export const createDefaultGallerySection = () => ({
  id: uuidv4(),
  type: 'gallery',
  name: 'Gallery',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#ffffff',
    padding: '100px 0',
  },
  content: {
    headline: 'Our Portfolio',
    subheadline: 'A showcase of our finest work',
    images: [
      { id: uuidv4(), url: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'Web App Dashboard', category: 'Web Design' },
      { id: uuidv4(), url: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'Team Collaboration', category: 'Branding' },
      { id: uuidv4(), url: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'Marketing Campaign', category: 'Marketing' },
      { id: uuidv4(), url: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'E-commerce Store', category: 'Web Design' },
      { id: uuidv4(), url: '/assets/monitor.webp', title: 'Mobile App', category: 'UI/UX' },
      { id: uuidv4(), url: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'Brand Identity', category: 'Branding' },
    ],
  },
  components: [],
});

export const createDefaultBlogListSection = () => ({
  id: uuidv4(),
  type: 'blog',
  name: 'Blog List',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#f8fafc',
    padding: '100px 0',
  },
  content: {
    headline: 'Latest Posts',
    subheadline: 'Read our latest insights',
    posts: [
      { id: uuidv4(), imageUrl: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'How we built our product', excerpt: 'An inside look at our design decisions and architecture.', author: 'Team', date: 'Jan 1, 2024' },
      { id: uuidv4(), imageUrl: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'Design trends 2024', excerpt: 'What\'s shaping design this year and beyond.', author: 'Design', date: 'Feb 15, 2024' },
    ],
  },
  components: [],
});

export const createDefaultStatsSection = () => ({
  id: uuidv4(),
  type: 'stats',
  name: 'Stats',
  visible: true,
  locked: false,
  styles: {
    backgroundGradient: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    backgroundColor: '#0f172a',
    headingColor: '#ffffff',
    paragraphColor: '#94a3b8',
    color: '#ffffff',
    accentColor: '#38bdf8',
    padding: '80px 0',
  },
  content: {
    stats: [
      { id: uuidv4(), value: '10K', suffix: '+', label: 'Active Users' },
      { id: uuidv4(), value: '50M', suffix: '+', label: 'Pages Built' },
      { id: uuidv4(), value: '99.9', suffix: '%', label: 'Uptime' },
      { id: uuidv4(), value: '24', suffix: '/7', label: 'Support' },
    ],
  },
  components: [],
});

export const createDefaultTeamSection = () => ({
  id: uuidv4(),
  type: 'team',
  name: 'Team',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#ffffff',
    padding: '100px 0',
  },
  content: {
    headline: 'Meet Our Team',
    subheadline: 'The talented people behind our success',
    members: [
      { id: uuidv4(), name: 'Alex Thompson', role: 'CEO & Founder', avatar: 'https://webstudio.lmsathena.com/defaults/cover.png', social: [{ platform: 'linkedin', url: 'https://linkedin.com' }, { platform: 'twitter', url: 'https://x.com' }] },
      { id: uuidv4(), name: 'Sarah Miller', role: 'Lead Designer', avatar: 'https://webstudio.lmsathena.com/defaults/cover.png', social: [{ platform: 'linkedin', url: 'https://linkedin.com' }, { platform: 'twitter', url: 'https://x.com' }] },
      { id: uuidv4(), name: 'James Wilson', role: 'Tech Lead', avatar: 'https://webstudio.lmsathena.com/defaults/cover.png', social: [{ platform: 'linkedin', url: 'https://linkedin.com' }, { platform: 'github', url: 'https://github.com' }] },
      { id: uuidv4(), name: 'Emma Davis', role: 'Product Manager', avatar: 'https://webstudio.lmsathena.com/defaults/cover.png', social: [{ platform: 'linkedin', url: 'https://linkedin.com' }, { platform: 'twitter', url: 'https://x.com' }] },
    ],
  },
  components: [],
});

export const createDefaultFAQSection = () => ({
  id: uuidv4(),
  type: 'faq',
  name: 'FAQ',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#f8fafc',
    padding: '100px 0',
  },
  content: {
    headline: 'Frequently Asked Questions',
    subheadline: 'Everything you need to know about our product',
    faqs: [
      { id: uuidv4(), question: 'How do I get started?', answer: 'Simply sign up for a free account and start building your first website in minutes. No credit card required.' },
      { id: uuidv4(), question: 'Can I use my own domain?', answer: 'Yes! You can connect your custom domain to any project. We also provide free subdomains.' },
      { id: uuidv4(), question: 'Is there a free plan?', answer: 'We offer a generous free plan with basic features. Upgrade anytime to unlock premium features.' },
      { id: uuidv4(), question: 'Do you offer refunds?', answer: 'Yes, we offer a 30-day money-back guarantee on all paid plans. No questions asked.' },
    ],
  },
  components: [],
});

export const createDefaultLogoCloudSection = () => ({
  id: uuidv4(),
  type: 'logocloud',
  variant: 'simple',
  name: 'Logo Cloud',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#ffffff',
    padding: '80px 0',
    headingColor: '#0f172a',
    paragraphColor: '#64748b',
    logoHeight: '40px',
  },
  content: {
    headline: 'Partner organizations',
    subheadline: 'Showcase partner, client, or sponsor logos here',
    logos: [
      { id: uuidv4(), name: 'Partner One', url: createPlaceholderLogoUrl('Partner One') },
      { id: uuidv4(), name: 'Partner Two', url: createPlaceholderLogoUrl('Partner Two') },
      { id: uuidv4(), name: 'Partner Three', url: createPlaceholderLogoUrl('Partner Three') },
      { id: uuidv4(), name: 'Partner Four', url: createPlaceholderLogoUrl('Partner Four') },
      { id: uuidv4(), name: 'Partner Five', url: createPlaceholderLogoUrl('Partner Five') },
    ],
  },
  components: [],
});

export const createDefaultAboutSection = (variant = 'split') => ({
  id: uuidv4(),
  type: 'about',
  variant,
  name: 'About Us',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#ffffff',
    padding: '100px 0',
    headingColor: '#0f172a',
    paragraphColor: '#475569',
  },
  content: {
    badge: 'About Us',
    headline: 'We Build Digital Experiences That Matter',
    description: 'Founded with a vision to revolutionize how people create and manage their digital presence, we have grown from a small startup to a trusted platform serving thousands of creators worldwide. Our mission is to make professional website creation accessible to everyone.',
    imageUrl: 'https://webstudio.lmsathena.com/defaults/cover.png',
    imageAlt: 'Our team working together',
    imagePosition: 'right',
    storyTitle: 'Our Story',
    storyContent: 'We started with a simple idea: everyone deserves the tools to build their digital presence. Today, we help thousands of businesses and individuals create stunning websites without writing a single line of code.',
    values: [
      { id: uuidv4(), icon: 'Target', title: 'Our Mission', description: 'Empowering everyone to build beautiful websites without technical barriers.' },
      { id: uuidv4(), icon: 'Eye', title: 'Our Vision', description: 'A world where anyone can bring their digital ideas to life effortlessly.' },
      { id: uuidv4(), icon: 'Heart', title: 'Our Values', description: 'Innovation, accessibility, quality, and putting our users first in everything we do.' },
      { id: uuidv4(), icon: 'Award', title: 'Our Promise', description: 'Reliable, secure, and continuously improving tools for your success.' },
    ],
  },
  components: [],
});

export const createDefaultContactSection = () => ({
  id: uuidv4(),
  type: 'contact',
  name: 'Contact',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#f8fafc',
    padding: '100px 0',
  },
  content: {
    headline: 'Get In Touch',
    subheadline: "We'd love to hear from you. Send us a message!",
    email: 'hello@example.com',
    phone: '+1 (555) 123-4567',
    address: '123 Business Street, City, Country',
  },
  components: [],
});

// --- Re-adding Missing Sections for Build Fix ---

export const createDefaultMasonryGallerySection = () => ({
  id: uuidv4(),
  type: 'gallery-masonry',
  name: 'Gallery Masonry',
  visible: true,
  locked: false,
  styles: { backgroundColor: '#ffffff', padding: '80px 0' },
  content: { images: [{ id: uuidv4(), url: 'https://webstudio.lmsathena.com/defaults/cover.png', title: 'Masonry 1' }] },
  components: [],
});

// --- Fallback Global Creators ---

function navbarLink(label: string, href: string, isButton = false) {
  return { id: uuidv4(), label, href, isButton };
}

function navbarBase(style: string, styles: Record<string, unknown>, links: ReturnType<typeof navbarLink>[]) {
  return {
    id: uuidv4(),
    style,
    logo: { text: 'Web Studio' },
    links,
    styles: {
      sticky: true,
      buttonBg: '#0f172a',
      buttonText: '#ffffff',
      buttonRadius: '999px',
      ...styles,
    },
  };
}

/** Logo + links, outline Contact pill on the right. */
export const createSimpleNavbar = () =>
  navbarBase(
    'simple',
    {
      backgroundColor: 'transparent',
      textColor: '#0f172a',
      buttonBg: 'transparent',
      buttonText: '#0f172a',
      buttonBorder: '1.5px solid #0f172a',
      buttonRadius: '999px',
    },
    [
      navbarLink('Home', '/'),
      navbarLink('About', '/about'),
      navbarLink('Contact', '/contact', true),
    ]
  );

/** Solid bar with full nav and a Get Started pill. */
export const createClassicNavbar = () =>
  navbarBase(
    'classic',
    { backgroundColor: '#ffffff', textColor: '#0f172a', buttonRadius: '999px' },
    [
      navbarLink('Home', '/'),
      navbarLink('About', '/about'),
      navbarLink('Services', '/services'),
      navbarLink('Pricing', '/pricing'),
      navbarLink('Contact', '/contact'),
      navbarLink('Get Started', '/start', true),
    ]
  );

/** Links on the left, logo in the center, Contact pill on the right. */
export const createCenteredNavbar = () =>
  navbarBase(
    'centered',
    { backgroundColor: '#ffffff', textColor: '#0f172a', buttonRadius: '999px' },
    [
      navbarLink('Work', '/'),
      navbarLink('About', '/about'),
      navbarLink('Journal', '/blog'),
      navbarLink('Contact', '/contact', true),
    ]
  );

/** Dark bar: logo left, links centered, white pill CTA. */
export const createSplitNavbar = () =>
  navbarBase(
    'split',
    {
      backgroundColor: '#0f172a',
      textColor: '#ffffff',
      buttonBg: '#ffffff',
      buttonText: '#0f172a',
      buttonRadius: '999px',
    },
    [
      navbarLink('Home', '/'),
      navbarLink('Services', '/services'),
      navbarLink('Pricing', '/pricing'),
      navbarLink('Start', '/start', true),
    ]
  );

export const createDefaultNavbar = () => createClassicNavbar();

const GENERIC_FOOTER_BRANDS = new Set(['home', 'web studio', 'webstudio']);

export const siteFooterBrand = (brandName?: string | null) => {
  const brand = typeof brandName === 'string' ? brandName.trim() : '';
  return brand || 'Web Studio';
};

export const stampFooterBrand = <T extends { logo?: { text?: string } | string; copyright?: string }>(
  footer: T | null | undefined,
  brandName?: string | null,
): T | null | undefined => {
  if (!footer || typeof footer !== 'object') return footer;
  const current = typeof footer.logo === 'string' ? footer.logo : footer.logo?.text;
  if (current && !GENERIC_FOOTER_BRANDS.has(current.trim().toLowerCase())) return footer;
  const brand = siteFooterBrand(brandName);
  return {
    ...footer,
    logo: { ...(typeof footer.logo === 'object' && footer.logo ? footer.logo : {}), text: brand },
    copyright: `© ${new Date().getFullYear()} ${brand}. All rights reserved.`,
  };
};

export const createDefaultFooter = (brandName?: string) => ({
  id: uuidv4(),
  style: 'columns',
  logo: {
    text: siteFooterBrand(brandName),
  },
  columns: [
    {
      id: uuidv4(),
      title: 'Explore',
      links: [
        { id: uuidv4(), label: 'Home', href: '/' },
        { id: uuidv4(), label: 'Features', href: '#features-section' },
        { id: uuidv4(), label: 'Services', href: '#services-section' },
      ],
    },
    {
      id: uuidv4(),
      title: 'Quick Links',
      links: [
        { id: uuidv4(), label: 'Overview', href: '#hero-section' },
        { id: uuidv4(), label: 'Get Started', href: '#call-to-action' },
      ],
    },
    {
      id: uuidv4(),
      title: 'Connect',
      links: [
        { id: uuidv4(), label: 'Back to Top', href: '#top' },
        { id: uuidv4(), label: 'Contact', href: '#call-to-action' },
      ],
    },
  ],
  socialLinks: [
    { id: uuidv4(), platform: 'twitter', href: 'https://twitter.com' },
    { id: uuidv4(), platform: 'facebook', href: 'https://facebook.com' },
    { id: uuidv4(), platform: 'instagram', href: 'https://instagram.com' },
    { id: uuidv4(), platform: 'linkedin', href: 'https://linkedin.com' },
  ],
  copyright: `© ${new Date().getFullYear()} ${siteFooterBrand(brandName)}. All rights reserved.`,
  styles: {
    backgroundColor: '#0f172a',
    textColor: '#e2e8f0',
  },
});

function footerLink(label: string, href: string) {
  return { id: uuidv4(), label, href };
}

function footerColumn(title: string, links: Array<[string, string]>) {
  return {
    id: uuidv4(),
    title,
    links: links.map(([label, href]) => footerLink(label, href)),
  };
}

function footerSocial(platform: string, href: string) {
  return { id: uuidv4(), platform, href };
}

/** Single row: logo, inline links, copyright. */
export const createMinimalFooter = () => ({
  id: uuidv4(),
  style: 'minimal',
  logo: { text: 'Northwind' },
  description: '',
  columns: [
    footerColumn('Explore', [
      ['Home', '/'],
      ['Features', '#features-section'],
      ['Services', '#services-section'],
      ['Get Started', '#call-to-action'],
    ]),
  ],
  socialLinks: [],
  copyright: '© 2026 Northwind',
  styles: {
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
  },
});

/** Stacked, centered brand with a short line and social icons. */
export const createCenteredFooter = () => ({
  id: uuidv4(),
  style: 'centered',
  logo: { text: 'Atelier' },
  description: 'A small studio for brands that want a quieter web.',
  columns: [
    footerColumn('Visit', [
      ['Home', '/'],
      ['Features', '#features-section'],
      ['Services', '#services-section'],
      ['Get Started', '#call-to-action'],
    ]),
  ],
  socialLinks: [
    footerSocial('instagram', 'https://instagram.com'),
    footerSocial('linkedin', 'https://linkedin.com'),
  ],
  copyright: '© 2026 Atelier Studio',
  styles: {
    backgroundColor: '#faf7f2',
    textColor: '#1c1917',
  },
});

/** Brand and subscribe action on the left, link columns on the right. */
export const createNewsletterFooter = () => ({
  id: uuidv4(),
  style: 'newsletter',
  logo: { text: 'Field Notes' },
  description: 'A short letter on design, product, and the work in between.',
  cta: { label: 'Subscribe', href: '#call-to-action' },
  columns: [
    footerColumn('Explore', [
      ['Home', '/'],
      ['Features', '#features-section'],
      ['Services', '#services-section'],
    ]),
    footerColumn('Connect', [
      ['Overview', '#hero-section'],
      ['Get Started', '#call-to-action'],
      ['Back to Top', '#top'],
    ]),
  ],
  socialLinks: [
    footerSocial('twitter', 'https://twitter.com'),
    footerSocial('linkedin', 'https://linkedin.com'),
  ],
  copyright: '© 2026 Field Notes',
  styles: {
    backgroundColor: '#111827',
    textColor: '#e5e7eb',
  },
});

/** Brand copy plus editable email, phone, and address. */
export const createContactFooter = () => ({
  id: uuidv4(),
  style: 'contact',
  logo: { text: 'Harbor & Co' },
  description: 'We reply within one business day.',
  columns: [
    footerColumn('Company', [
      ['Home', '/'],
      ['Features', '#features-section'],
      ['Services', '#services-section'],
      ['Contact', '#call-to-action'],
    ]),
  ],
  socialLinks: [
    footerSocial('email', 'hello@harbor.co'),
    footerSocial('phone', '+1 415 555 0198'),
    footerSocial('location', '88 Market Street, San Francisco'),
  ],
  copyright: '© 2026 Harbor & Co',
  styles: {
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
  },
});

/** Wide brand row, then four link columns. */
export const createMegaFooter = () => ({
  id: uuidv4(),
  style: 'mega',
  logo: { text: 'Lumen' },
  description: 'Tools for teams who publish every week.',
  columns: [
    footerColumn('Product', [
      ['Overview', '#hero-section'],
      ['Features', '#features-section'],
      ['Services', '#services-section'],
    ]),
    footerColumn('Quick Links', [
      ['Home', '/'],
      ['Highlights', '#features-section'],
      ['Solutions', '#services-section'],
    ]),
    footerColumn('Resources', [
      ['Get Started', '#call-to-action'],
      ['Back to Top', '#top'],
    ]),
  ],
  socialLinks: [
    footerSocial('twitter', 'https://twitter.com'),
    footerSocial('linkedin', 'https://linkedin.com'),
    footerSocial('youtube', 'https://youtube.com'),
  ],
  copyright: '© 2026 Lumen',
  styles: {
    backgroundColor: '#020617',
    textColor: '#cbd5e1',
  },
});

/** Dark rounded card on a light page. */
export const createBandFooter = () => ({
  id: uuidv4(),
  style: 'band',
  logo: { text: 'Your Brand' },
  description: 'Build, publish, and look after the site in one place.',
  columns: [
    footerColumn('Product', [
      ['Home', '/'],
      ['Features', '#features-section'],
      ['Services', '#services-section'],
    ]),
    footerColumn('Company', [
      ['Overview', '#hero-section'],
      ['Get Started', '#call-to-action'],
    ]),
  ],
  socialLinks: [
    footerSocial('instagram', 'https://instagram.com'),
    footerSocial('twitter', 'https://twitter.com'),
    footerSocial('linkedin', 'https://linkedin.com'),
  ],
  copyright: '© 2026 Your Brand',
  styles: {
    backgroundColor: '#0f172a',
    textColor: '#e2e8f0',
    surface: '#eef2f7',
  },
});

export const createFeaturesPage = () => ({
  id: uuidv4(),
  name: 'Features',
  slug: '/features',
  meta: {
    title: 'Features - My Website',
    description: 'Features page',
  },
  navbar: createDefaultNavbar(),
  sections: [
    createDefaultFeaturesSection(),
    createDefaultCTASection(),
  ],
  footer: createDefaultFooter(),
  globalStyles: {
    fontFamily: 'Inter, system-ui, sans-serif',
    primaryColor: '#3b82f6',
    secondaryColor: '#8b5cf6',
    accentColor: '#f59e0b',
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
    borderRadius: '12px',
    glassmorphism: false,
    animations: true,
    shadows: 'subtle',
  },
});

export const createServicesPage = () => ({
  id: uuidv4(),
  name: 'Services',
  slug: '/services',
  navbar: createDefaultNavbar(),
  sections: [createDefaultServicesSection(), createDefaultCTASection()],
  footer: createDefaultFooter(),
});

export const createPricingPage = () => ({
  id: uuidv4(),
  name: 'Pricing',
  slug: '/pricing',
  navbar: createDefaultNavbar(),
  sections: [createDefaultPricingSection(), createDefaultCTASection()],
  footer: createDefaultFooter(),
});

export const createContactPage = () => ({
  id: uuidv4(),
  name: 'Contact',
  slug: '/contact',
  navbar: createDefaultNavbar(),
  sections: [createDefaultContactSection(), createDefaultCTASection()],
  footer: createDefaultFooter(),
});

export const createStartPage = () => ({
  id: uuidv4(),
  name: 'Get Started',
  slug: '/start',
  navbar: createDefaultNavbar(),
  sections: [createDefaultCTASection()],
  footer: createDefaultFooter(),
});

export const createTemplatesPage = () => ({
  id: uuidv4(),
  name: 'Templates',
  slug: '/templates',
  navbar: createDefaultNavbar(),
  sections: [createDefaultGallerySection(), createDefaultCTASection()],
  footer: createDefaultFooter(),
});

export const createAboutPage = () => ({
  id: uuidv4(),
  name: 'About',
  slug: '/about',
  meta: {
    title: 'About Us - My Website',
    description: 'Learn more about our company, mission, and values',
  },
  navbar: createDefaultNavbar(),
  sections: [
    createDefaultAboutSection('split'),
    createDefaultTeamSection(),
    createDefaultCTASection(),
  ],
  footer: createDefaultFooter(),
  globalStyles: {
    fontFamily: 'Inter, system-ui, sans-serif',
    primaryColor: '#3b82f6',
    secondaryColor: '#8b5cf6',
    accentColor: '#f59e0b',
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
    borderRadius: '12px',
    glassmorphism: false,
    animations: true,
    shadows: 'subtle',
  },
});

export const createBlogPage = () => ({
  id: uuidv4(),
  name: 'Blog',
  slug: '/blog',
  navbar: createDefaultNavbar(),
  sections: [],
  footer: createDefaultFooter(),
});

export const createCareersPage = () => ({
  id: uuidv4(),
  name: 'Careers',
  slug: '/careers',
  navbar: createDefaultNavbar(),
  sections: [],
  footer: createDefaultFooter(),
});

export const createHelpPage = () => ({
  id: uuidv4(),
  name: 'Help',
  slug: '/help',
  navbar: createDefaultNavbar(),
  sections: [createDefaultFAQSection(), createDefaultContactSection()],
  footer: createDefaultFooter(),
});

export const createStatusPage = () => ({
  id: uuidv4(),
  name: 'Status',
  slug: '/status',
  navbar: createDefaultNavbar(),
  sections: [createDefaultStatsSection()],
  footer: createDefaultFooter(),
});

export const createDefaultContentSection = (title, content) => ({
  id: uuidv4(),
  type: 'content',
  name: 'Content',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#ffffff',
    padding: '80px 0',
    headingColor: '#0f172a',
    paragraphColor: '#475569',
  },
  content: {
    title,
    lastUpdated: 'Last updated: January 1, 2024',
    sections: content || [],
  },
  components: [],
});

export const createPrivacyPolicyPage = () => ({
  id: uuidv4(),
  name: 'Privacy Policy',
  slug: '/privacy',
  navbar: createDefaultNavbar(),
  sections: [
    createDefaultContentSection('Privacy Policy', [
      {
        id: uuidv4(),
        heading: 'Information We Collect',
        content: 'We collect information that you provide directly to us, such as when you create an account, make a purchase, or contact us for support. This may include your name, email address, phone number, and payment information.',
        listItems: [
          'Personal information you provide when creating an account',
          'Payment and billing information',
          'Communications with our support team',
          'Usage data and analytics',
        ],
      },
      {
        id: uuidv4(),
        heading: 'How We Use Your Information',
        content: 'We use the information we collect to provide, maintain, and improve our services, process transactions, send you technical notices and support messages, and respond to your comments and questions.',
        listItems: [
          'To provide and maintain our services',
          'To process your transactions',
          'To send you updates and support messages',
          'To improve our services and user experience',
        ],
      },
      {
        id: uuidv4(),
        heading: 'Information Sharing',
        content: 'We do not sell, trade, or rent your personal information to third parties. We may share your information only in the following circumstances:',
        listItems: [
          'With your consent',
          'To comply with legal obligations',
          'To protect our rights and safety',
          'With service providers who assist us in operating our services',
        ],
      },
      {
        id: uuidv4(),
        heading: 'Data Security',
        content: 'We implement appropriate technical and organizational security measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.',
      },
      {
        id: uuidv4(),
        heading: 'Your Rights',
        content: 'You have the right to access, update, or delete your personal information at any time. You can also opt-out of certain communications from us.',
      },
      {
        id: uuidv4(),
        heading: 'Contact Us',
        content: 'If you have any questions about this Privacy Policy, please contact us at privacy@example.com.',
      },
    ]),
  ],
  footer: createDefaultFooter(),
});

export const createTermsOfServicePage = () => ({
  id: uuidv4(),
  name: 'Terms of Service',
  slug: '/terms',
  navbar: createDefaultNavbar(),
  sections: [
    createDefaultContentSection('Terms of Service', [
      {
        id: uuidv4(),
        heading: 'Acceptance of Terms',
        content: 'By accessing and using this website, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to these terms, please do not use our services.',
      },
      {
        id: uuidv4(),
        heading: 'Use License',
        content: 'Permission is granted to temporarily access the materials on our website for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:',
        listItems: [
          'Modify or copy the materials',
          'Use the materials for any commercial purpose',
          'Attempt to reverse engineer any software',
          'Remove any copyright or proprietary notations',
        ],
      },
      {
        id: uuidv4(),
        heading: 'User Accounts',
        content: 'You are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility for all activities that occur under your account.',
        listItems: [
          'You must provide accurate and complete information',
          'You are responsible for maintaining account security',
          'You must notify us immediately of any unauthorized use',
          'We reserve the right to suspend or terminate accounts',
        ],
      },
      {
        id: uuidv4(),
        heading: 'Prohibited Uses',
        content: 'You may not use our services:',
        listItems: [
          'In any way that violates any applicable law',
          'To transmit any malicious code or viruses',
          'To collect or harvest information about other users',
          'To impersonate any person or entity',
        ],
      },
      {
        id: uuidv4(),
        heading: 'Intellectual Property',
        content: 'All content, features, and functionality of our services are owned by us and are protected by international copyright, trademark, and other intellectual property laws.',
      },
      {
        id: uuidv4(),
        heading: 'Limitation of Liability',
        content: 'In no event shall we be liable for any damages arising out of the use or inability to use our services, even if we have been advised of the possibility of such damages.',
      },
      {
        id: uuidv4(),
        heading: 'Changes to Terms',
        content: 'We reserve the right to modify these terms at any time. Your continued use of our services after any changes constitutes acceptance of the new terms.',
      },
      {
        id: uuidv4(),
        heading: 'Contact Information',
        content: 'If you have any questions about these Terms of Service, please contact us at legal@example.com.',
      },
    ]),
  ],
  footer: createDefaultFooter(),
});

const DEFAULT_GLOBAL_STYLES = {
  fontFamily: 'Inter, system-ui, sans-serif',
  primaryColor: '#3b82f6',
  secondaryColor: '#8b5cf6',
  accentColor: '#f59e0b',
  backgroundColor: '#ffffff',
  textColor: '#0f172a',
  borderRadius: '12px',
  glassmorphism: false,
  animations: true,
  shadows: 'subtle',
};

export const getBlankPage = () => ({
  id: uuidv4(),
  name: 'Home',
  slug: '/',
  meta: {
    title: 'Home',
    description: '',
  },
  navbar: null,
  sections: [],
  footer: null,
  globalStyles: { ...DEFAULT_GLOBAL_STYLES },
});

const cloneJson = <T>(value: T): T =>
  value == null ? value : (JSON.parse(JSON.stringify(value)) as T);

export const normalizeInternalSlug = (href?: string): string | null => {
  const raw = String(href || '').trim();
  if (!raw || raw.startsWith('#') || /^(https?:|mailto:|tel:)/i.test(raw)) return null;
  const path = raw.split(/[?#]/)[0].trim();
  if (!path || path === '/') return '/';
  const normalized = (path.startsWith('/') ? path : `/${path}`).replace(/\/+$/, '');
  return normalized.toLowerCase() || '/';
};

export const createPageForSlug = (
  slugInput: string,
  label?: string,
  chrome?: { navbar?: any; footer?: any; globalStyles?: any }
) => {
  const slug = normalizeInternalSlug(slugInput) || `/${String(label || 'page').trim().toLowerCase().replace(/\s+/g, '-')}`;
  let base: any;
  switch (slug) {
    case '/features': base = createFeaturesPage(); break;
    case '/services': base = createServicesPage(); break;
    case '/pricing': base = createPricingPage(); break;
    case '/contact': base = createContactPage(); break;
    case '/start': base = createStartPage(); break;
    case '/templates': base = createTemplatesPage(); break;
    case '/about': base = createAboutPage(); break;
    case '/blog': base = createBlogPage(); break;
    case '/careers': base = createCareersPage(); break;
    case '/help': base = createHelpPage(); break;
    case '/status': base = createStatusPage(); break;
    case '/privacy': base = createPrivacyPolicyPage(); break;
    case '/terms': base = createTermsOfServicePage(); break;
    default: {
      const cleanName = String(label || slug.replace(/^\//, '').replace(/-/g, ' ') || 'New Page').trim();
      const title = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
      base = {
        id: uuidv4(),
        name: title,
        slug,
        meta: { title, description: '' },
        navbar: createDefaultNavbar(),
        sections: [
          {
            ...createDefaultHeroSection('minimal'),
            content: {
              ...createDefaultHeroSection('minimal').content,
              headline: title,
              subheadline: `Learn more about ${title.toLowerCase()} and how we can help.`,
            },
          },
          createDefaultCTASection(),
        ],
        footer: createDefaultFooter(),
        globalStyles: { ...DEFAULT_GLOBAL_STYLES },
      };
    }
  }

  return {
    ...base,
    slug,
    name: label?.trim() || base.name,
    meta: {
      ...(base.meta || { title: label?.trim() || base.name, description: '' }),
      title: base.meta?.title || label?.trim() || base.name,
      description: base.meta?.description || '',
    },
    ...(chrome && 'navbar' in chrome ? { navbar: cloneJson(chrome.navbar) } : {}),
    ...(chrome && 'footer' in chrome ? { footer: cloneJson(chrome.footer) } : {}),
    ...(chrome?.globalStyles ? { globalStyles: cloneJson(chrome.globalStyles) } : {}),
    ...(base.globalStyles ? {} : { globalStyles: { ...DEFAULT_GLOBAL_STYLES } }),
  };
};

export const countPlaceholderLinks = (
  pages: Array<{
    navbar?: { ctaText?: string; ctaUrl?: string; links?: Array<{ href?: string }> } | null;
    footer?: {
      links?: Array<{ href?: string; url?: string }>;
      socialLinks?: Array<{ platform?: string; href?: string; url?: string }>;
      columns?: Array<{ links?: Array<{ href?: string; url?: string }> }>;
    } | null;
    sections?: Array<{
      content?: Record<string, any>;
      children?: Array<{ children?: Array<{ type?: string; content?: Record<string, any> }> }>;
    }>;
  }> = []
): number => {
  if (!Array.isArray(pages)) return 0;
  let count = 0;
  const isHashOnly = (val: unknown) => typeof val === 'string' && val.trim() === '#';
  for (const page of pages) {
    for (const l of page.navbar?.links || []) {
      if (isHashOnly(l?.href)) count += 1;
    }
    if (isHashOnly(page.navbar?.ctaUrl)) count += 1;
    for (const l of page.footer?.links || []) {
      if (isHashOnly(l?.href ?? l?.url)) count += 1;
    }
    for (const s of page.footer?.socialLinks || []) {
      if (isHashOnly(s?.href ?? s?.url)) count += 1;
    }
    for (const col of page.footer?.columns || []) {
      for (const l of col?.links || []) {
        if (isHashOnly(l?.href ?? l?.url)) count += 1;
      }
    }
    for (const sec of page.sections || []) {
      if (isHashOnly(sec?.content?.primaryRouteUrl)) count += 1;
      if (isHashOnly(sec?.content?.secondaryRouteUrl)) count += 1;
      for (const container of sec?.children || []) {
        for (const el of container?.children || []) {
          if (el?.type === 'button' && isHashOnly(el?.content?.href ?? el?.content?.url)) {
            count += 1;
          }
        }
      }
    }
  }
  return count;
};

/** Link fields the server reads inside page sections before it publishes (website-dead-links.ts). */
const SECTION_LINK_KEYS = new Set([
  'href',
  'ctaUrl',
  'primaryRouteUrl',
  'secondaryRouteUrl',
  'ctaSecondaryUrl',
  'buttonUrl',
]);

const slugAnchor = (value: unknown): string =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/** Anchors a published page actually exposes, matching the static site generator. */
export const collectPageAnchorIds = (page: { sections?: Array<{ id?: string; name?: string; type?: string; visible?: boolean }> } | null | undefined): Set<string> => {
  const anchors = new Set(['top', 'site-footer', 'main-content']);
  const sections = Array.isArray(page?.sections) ? page.sections : [];
  sections.forEach((sec, index) => {
    if (!sec || sec.visible === false) return;
    for (const candidate of [sec.name, sec.type, `canvas-${index}`]) {
      const slugged = slugAnchor(candidate);
      if (slugged) anchors.add(slugged);
    }
    if (typeof sec.id === 'string' && sec.id.trim()) anchors.add(sec.id.trim().toLowerCase());
  });
  return anchors;
};

const hashIdFromHref = (href: string): string | null => {
  const trimmed = href.trim();
  if (!trimmed.startsWith('#') || trimmed === '#') return null;
  return trimmed.slice(1).trim().toLowerCase() || null;
};

export const fallbackSectionHref = (
  page: { slug?: string; sections?: Array<{ id?: string; name?: string; type?: string; visible?: boolean }> } | null | undefined,
  pages: Array<{ slug?: string }> = [],
): string => {
  const anchors = collectPageAnchorIds(page);
  if (anchors.has('contact')) return '#contact';
  if (anchors.has('call-to-action')) return '#call-to-action';
  if (anchors.has('cta')) return '#cta';
  const hasContactPage = pages.some((item) => normalizeInternalSlug(item?.slug) === '/contact');
  if (hasContactPage) return '/contact';
  return '#site-footer';
};

const isUnresolvedSectionHref = (
  href: string,
  page: { sections?: Array<{ id?: string; name?: string; type?: string; visible?: boolean }> },
): boolean => {
  const trimmed = href.trim();
  if (trimmed === '#') return true;
  const hashId = hashIdFromHref(trimmed);
  if (!hashId) return false;
  return !collectPageAnchorIds(page).has(hashId);
};

/**
 * WS-NEW-12 / WS-RT-016: "#" links and hash links with no matching section block publish.
 * "#" links in the navbar, footer and social icons do nothing when clicked but do not stop a publish.
 */
export const countBlockingPlaceholderLinks = (
  pages: Array<{ sections?: unknown; slug?: string }> = [],
): number => {
  if (!Array.isArray(pages)) return 0;
  const walk = (node: unknown, page: { sections?: unknown }): number => {
    if (Array.isArray(node)) return node.reduce<number>((sum, item) => sum + walk(item, page), 0);
    if (!node || typeof node !== 'object') return 0;
    return Object.entries(node).reduce((sum, [key, value]) => {
      if (SECTION_LINK_KEYS.has(key) && typeof value === 'string') {
        return sum + (isUnresolvedSectionHref(value, page as { sections?: Array<{ id?: string; name?: string; type?: string; visible?: boolean }> }) ? 1 : 0);
      }
      return key === 'pages' || key === 'socialLinks' ? sum : sum + walk(value, page);
    }, 0);
  };
  return pages.reduce((sum, page) => sum + walk(page?.sections, page), 0);
};

/** Point every remaining "#" or dead hash link inside a section at a real target. */
const fixSectionPlaceholderLinks = <T,>(node: T, fallback: string, page: { sections?: Array<{ id?: string; name?: string; type?: string; visible?: boolean }> }): T => {
  if (Array.isArray(node)) return node.map((item) => fixSectionPlaceholderLinks(item, fallback, page)) as unknown as T;
  if (!node || typeof node !== 'object') return node;
  return Object.fromEntries(
    Object.entries(node).map(([key, value]) => {
      if (SECTION_LINK_KEYS.has(key) && typeof value === 'string' && isUnresolvedSectionHref(value, page)) {
        return [key, fallback];
      }
      return [key, key === 'pages' || key === 'socialLinks' ? value : fixSectionPlaceholderLinks(value, fallback, page)];
    })
  ) as T;
};

export const fixPlaceholderLinksInPages = <
  T extends {
    navbar?: { ctaText?: string; ctaUrl?: string; links?: Array<{ label?: string; text?: string; href?: string }> } | null;
    footer?: {
      links?: Array<{ label?: string; text?: string; href?: string; url?: string }>;
      socialLinks?: Array<{ platform?: string; href?: string; url?: string }>;
      columns?: Array<{ links?: Array<{ label?: string; text?: string; href?: string; url?: string }> }>;
    } | null;
    sections?: Array<{
      content?: Record<string, any>;
      children?: Array<{ children?: Array<{ type?: string; content?: Record<string, any> }> }>;
    }>;
  }
>(pages: T[]): T[] => {
  if (!Array.isArray(pages) || pages.length === 0) return pages;
  const isHashOnly = (val: unknown) => typeof val === 'string' && val.trim() === '#';
  const existingSlugs = new Set(
    pages.map((p: any) => normalizeInternalSlug(p?.slug)).filter((s): s is string => Boolean(s))
  );

  const resolveByLabel = (label?: unknown, fallback = '#main-content'): string => {
    const clean = String(label || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (clean === 'home') return '/';
    if (clean === 'top' || clean === 'back-to-top') return '#top';
    if (clean && existingSlugs.has(`/${clean}`)) return `/${clean}`;
    if (clean && ['about', 'services', 'pricing', 'contact', 'features', 'start'].includes(clean)) {
      return `/${clean}`;
    }
    return fallback;
  };

  return pages.map((page) => {
    let nextPage: any = page;

    if (page.navbar?.links?.some((l) => isHashOnly(l?.href)) || isHashOnly(page.navbar?.ctaUrl)) {
      nextPage = {
        ...nextPage,
        navbar: {
          ...page.navbar,
          ...(isHashOnly(page.navbar?.ctaUrl)
            ? { ctaUrl: resolveByLabel(page.navbar?.ctaText, fallbackSectionHref(page, pages)) }
            : {}),
          ...(Array.isArray(page.navbar?.links)
            ? {
              links: page.navbar.links.map((l) =>
                isHashOnly(l?.href) ? { ...l, href: resolveByLabel(l?.label ?? l?.text, '#top') } : l
              ),
            }
            : {}),
        },
      };
    }

    if (page.footer) {
      const socialPlatformUrls: Record<string, string> = {
        linkedin: 'https://linkedin.com',
        twitter: 'https://x.com',
        x: 'https://x.com',
        instagram: 'https://instagram.com',
        facebook: 'https://facebook.com',
        youtube: 'https://youtube.com',
        github: 'https://github.com',
      };
      const fixSocialLink = (s: any) => {
        if (!isHashOnly(s?.href ?? s?.url)) return s;
        const platform = String(s?.platform || '').trim().toLowerCase();
        const nextHref = socialPlatformUrls[platform] || 'https://linkedin.com';
        return { ...s, ...(s?.url !== undefined ? { url: nextHref } : {}), href: nextHref };
      };
      const fixFooterLink = (l: any) => {
        if (!isHashOnly(l?.href ?? l?.url)) return l;
        const nextHref = resolveByLabel(l?.label ?? l?.text, '#site-footer');
        return { ...l, ...(l?.url !== undefined ? { url: nextHref } : {}), href: nextHref };
      };
      nextPage = {
        ...nextPage,
        footer: {
          ...page.footer,
          ...(Array.isArray(page.footer.links) ? { links: page.footer.links.map(fixFooterLink) } : {}),
          ...(Array.isArray(page.footer.socialLinks) ? { socialLinks: page.footer.socialLinks.map(fixSocialLink) } : {}),
          ...(Array.isArray(page.footer.columns)
            ? {
              columns: page.footer.columns.map((col) => ({
                ...col,
                links: Array.isArray(col?.links) ? col.links.map(fixFooterLink) : col?.links,
              })),
            }
            : {}),
        },
      };
    }

    if (Array.isArray(page.sections)) {
      const fallback = fallbackSectionHref(page, pages);
      nextPage = {
        ...nextPage,
        sections: page.sections.map((sec) => {
          const content = sec?.content || {};
          const nextContent = {
            ...content,
            ...(isHashOnly(content.primaryRouteUrl) ? { primaryRouteUrl: '#features-section' } : {}),
            ...(isHashOnly(content.secondaryRouteUrl) ? { secondaryRouteUrl: fallback } : {}),
            ...(!content.primaryRouteUrl && (content.ctaText || sec?.type === 'cta')
              ? { primaryRouteUrl: fallback }
              : {}),
            ...(!content.secondaryRouteUrl && content.ctaSecondaryText
              ? { secondaryRouteUrl: fallback }
              : {}),
          };
          const nextChildren = Array.isArray(sec?.children)
            ? sec.children.map((c: any) => ({
              ...c,
              children: Array.isArray(c?.children)
                ? c.children.map((el: any) =>
                  el?.type === 'button' && isUnresolvedSectionHref(String(el?.content?.href ?? el?.content?.url ?? ''), page)
                    ? { ...el, content: { ...el.content, href: fallback } }
                    : el
                )
                : c?.children,
            }))
            : sec?.children;
          return fixSectionPlaceholderLinks({
            ...sec,
            content: nextContent,
            ...(nextChildren ? { children: nextChildren } : {}),
          }, fallback, page);
        }),
      };
    }

    return nextPage as T;
  });
};

export const getMissingNavLinkedSlugs = (
  pages: Array<{ slug: string; navbar?: { links?: Array<{ href?: string }> } | null }>
): string[] => {
  if (!Array.isArray(pages) || pages.length === 0) return [];
  const existingSlugs = new Set(
    pages.map((p) => normalizeInternalSlug(p.slug)).filter((s): s is string => Boolean(s))
  );
  const missing: string[] = [];
  for (const page of pages) {
    const links = Array.isArray(page.navbar?.links) ? page.navbar.links : [];
    for (const link of links) {
      const slug = normalizeInternalSlug(link?.href);
      if (!slug || slug === '/' || existingSlugs.has(slug)) continue;
      existingSlugs.add(slug);
      missing.push(slug);
    }
  }
  return missing;
};

export const ensureNavLinkedPages = <T extends { id: string; slug: string; navbar?: any; footer?: any; globalStyles?: any }>(
  pages: T[]
): T[] => {
  if (!Array.isArray(pages) || pages.length === 0) return pages;
  const existingSlugs = new Set(
    pages.map((p) => normalizeInternalSlug(p.slug)).filter((s): s is string => Boolean(s))
  );
  const templatePage = pages.find((p) => normalizeInternalSlug(p.slug) === '/') || pages[0];
  const added: T[] = [];

  for (const page of pages) {
    const links = Array.isArray(page.navbar?.links) ? page.navbar.links : [];
    for (const link of links) {
      const slug = normalizeInternalSlug(link?.href);
      if (!slug || slug === '/' || existingSlugs.has(slug)) continue;
      existingSlugs.add(slug);
      added.push(
        createPageForSlug(slug, link?.label, {
          navbar: templatePage.navbar ?? null,
          footer: templatePage.footer ?? null,
          globalStyles: templatePage.globalStyles,
        }) as T
      );
    }
  }

  return added.length > 0 ? [...pages, ...added] : pages;
};

export const getDefaultPage = () => ({
  id: uuidv4(),
  name: 'Home',
  slug: '/',
  meta: {
    title: 'My Website - Built with Web Studio',
    description: 'A beautiful website created with the no-code website builder.',
  },
  navbar: createDefaultNavbar(),
  sections: [
    createDefaultHeroSection(),
    createDefaultFeaturesSection(),
    createDefaultServicesSection(),
    createDefaultCTASection(),
  ],
  footer: createDefaultFooter(),
  globalStyles: { ...DEFAULT_GLOBAL_STYLES },
});

// Layout Sections
export const createDefaultTextOnlySection = () => ({
  id: uuidv4(),
  type: 'layout',
  name: 'Text Only Layout',
  variant: 'text-only',
  visible: true,
  content: {
    text: 'This is a sample text paragraph that can be edited to include your own content. You can add multiple paragraphs, lists, or any other text content you need for your website.',
  },
  styles: {
    padding: '60px 0',
    textAlign: 'left',
    fontSize: '16px',
    lineHeight: '1.6',
  },
});

export const createDefaultImageTextLeftSection = () => ({
  id: uuidv4(),
  type: 'layout',
  name: 'Image + Text (Left)',
  variant: 'image-text-left',
  visible: true,
  content: {
    imageUrl: 'https://webstudio.lmsathena.com/defaults/cover.png',
    imageAlt: 'Sample image',
    heading: 'Beautiful Design',
    text: 'This layout features an image on the left side with text content on the right. Perfect for showcasing products, services, or any content that benefits from visual support.',
  },
  styles: {
    padding: '80px 0',
    backgroundColor: '#ffffff',
  },
});

export const createDefaultImageTextRightSection = () => ({
  id: uuidv4(),
  type: 'layout',
  name: 'Image + Text (Right)',
  variant: 'image-text-right',
  visible: true,
  content: {
    imageUrl: 'https://webstudio.lmsathena.com/defaults/cover.png',
    imageAlt: 'Sample image',
    heading: 'Flexible Layout',
    text: 'This layout places text on the left side with an image on the right. Great for creating visual interest while maintaining readability and professional appearance.',
  },
  styles: {
    padding: '80px 0',
    backgroundColor: '#f8fafc',
  },
});

export const createDefaultTextButtonSection = () => ({
  id: uuidv4(),
  type: 'layout',
  name: 'Text + Button',
  variant: 'text-button',
  visible: true,
  content: {
    text: 'This is a text-only layout with a call-to-action button. Perfect for simple announcements, newsletter signups, or directing users to important content.',
    buttonText: 'Learn More',
    buttonHref: '/learn-more',
  },
  styles: {
    padding: '60px 0',
    textAlign: 'center',
    backgroundColor: '#ffffff',
  },
});

export const createDefaultHeadingTextButtonSection = () => ({
  id: uuidv4(),
  type: 'layout',
  name: 'Heading + Text + Button',
  variant: 'heading-text-button',
  visible: true,
  content: {
    heading: 'Complete Layout Solution',
    text: 'This comprehensive layout includes a compelling heading, descriptive text, and a clear call-to-action button. It\'s perfect for landing pages, feature sections, or any content that needs to drive user action.',
    buttonText: 'Get Started',
    buttonHref: '/get-started',
  },
  styles: {
    padding: '80px 0',
    textAlign: 'center',
    backgroundColor: '#ffffff',
  },
});

export const createDefaultTwoColumnSection = () => ({
  id: uuidv4(),
  type: 'layout',
  name: 'Two Column Layout',
  variant: 'two-column',
  visible: true,
  content: {
    leftColumn: {
      heading: 'Left Column',
      text: 'This is the left column content. You can add text, images, or any other content here. Perfect for comparing features or showing related information.',
    },
    rightColumn: {
      heading: 'Right Column',
      text: 'This is the right column content. It mirrors the left column structure and can be used for complementary information or additional details.',
    },
  },
  styles: {
    padding: '80px 0',
    backgroundColor: '#ffffff',
    minHeight: '360px',
    gap: '40px',
  },
});

