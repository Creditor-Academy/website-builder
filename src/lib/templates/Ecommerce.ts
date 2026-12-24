import { v4 as uuidv4 } from 'uuid';

export const createEcommerceNavbar = () => ({
  id: uuidv4(),
  type: 'navbar',
  name: 'Ecommerce Navbar',
  visible: true,
  logo: { text: 'EcoShop', imageUrl: '', font: 'Raleway', href: '/#hero' },
  links: [
    { id: uuidv4(), label: 'Home', href: '/#hero' },
    { id: uuidv4(), label: 'About', href: '/about' },
    { id: uuidv4(), label: 'Contact', href: '/contact' },
  ],
  styles: {
    backgroundColor: '#ffffff',
    textColor: '#0f172a',
    height: '80px',
    borderBottom: '1px solid #e2e8f0',
  },
});

export const createEcommerceHeroSection = () => ({
  id: 'hero',
  type: 'hero',
  name: 'Ecommerce Hero',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#4b5563',
    padding: '120px 0',
    minHeight: '80vh',
    color: '#ffffff',
    headingColor: '#ffffff',
    paragraphColor: '#e2e8f0',
  },
  content: {
    headline: 'Conscious Goods for the Modern Home',
    subheadline: 'Eco-friendly, ethically sourced, and designed to last a lifetime.',
    ctaText: 'Shop New Arrivals',
    imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=80',
  },
  components: [],
});

export const createEcommerceCategoriesSection = () => ({
  id: uuidv4(),
  type: 'features',
  name: 'Product Categories',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#f8fafc',
    padding: '80px 0',
  },
  content: {
    headline: 'Shop by Category',
    features: [
      { id: uuidv4(), icon: 'Home', title: 'Living Room', description: 'Eco-friendly furniture crafted from reclaimed woods' },
      { id: uuidv4(), icon: 'Smartphone', title: 'Accessories', description: 'Sustainable tech gear and recycled materials' },
      { id: uuidv4(), icon: 'Layers', title: 'Home Decor', description: 'Handcrafted artisan pieces with low footprint' },
      { id: uuidv4(), icon: 'Coffee', title: 'Kitchen & Dining', description: 'Zero-waste cookware and organic ceramics' },
      { id: uuidv4(), icon: 'ShoppingBag', title: 'Organic Apparel', description: 'Fair-trade garments made from certified cotton' },
      { id: uuidv4(), icon: 'Heart', title: 'Wellness & Care', description: 'Pure plant-based personal and home remedies' },
    ],
  },
  components: [],
});

export const createEcommerceProductsSection = () => ({
  id: uuidv4(),
  type: 'services',
  name: 'Featured Products',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#ffffff',
    padding: '80px 0',
  },
  content: {
    headline: 'Featured Collection',
    services: [
      {
        id: uuidv4(),
        imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
        title: 'Premium Headphones',
        price: 129,
        description: 'Recycled aluminum frame with 40-hour battery life.',
        ctaText: 'Add to Cart',
        href: '#contact',
      },
      {
        id: uuidv4(),
        imageUrl: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80',
        title: 'Retro Camera',
        price: 249,
        description: 'Refurbished classic body with modern optics.',
        ctaText: 'Add to Cart',
        href: '#contact',
      },
      {
        id: uuidv4(),
        imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
        title: 'Minimalist Watch',
        price: 179,
        description: 'Solar-powered movement with vegan leather strap.',
        ctaText: 'Add to Cart',
        href: '#contact',
      },
    ],
  },
  components: [],
});

export const createEcommerceOfferSection = () => ({
  id: uuidv4(),
  type: 'cta',
  name: 'Special Offer',
  visible: true,
  locked: false,
  styles: {
    padding: '80px 0',
    backgroundGradient: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
    color: '#ffffff'
  },
  content: {
    headline: 'Summer Sale: 40% OFF Everything',
    subheadline: 'Sustainable style at a better price — while supplies last.',
    ctaText: 'Claim Your Discount'
  },
  components: [],
});

export const createEcommerceTestimonialsSection = () => ({
  id: uuidv4(),
  type: 'testimonials',
  name: 'Customer Testimonials',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#f8fafc',
    padding: '100px 0',
  },
  content: {
    headline: 'What Our Customers Say',
    testimonials: [
      { id: uuidv4(), quote: 'The quality of these products is unmatched. Highly recommend!', name: 'Jane Doe' },
      { id: uuidv4(), quote: 'Fast shipping and great customer service. Will buy again.', name: 'John Smith' },
       { id: uuidv4(), quote: 'The quality of these products is unmatched. Highly recommend!', name: 'Doe' },
    ],
  },
  components: [],
});

export const createEcommerceContactSection = () => ({
  id: uuidv4(),
  type: 'contact',
  name: 'Get In Touch',
  visible: true,
  locked: false,
  styles: {
    backgroundColor: '#ffffff',
    padding: '100px 0',
  },
  content: {
    headline: 'Questions?',
    email: 'shop@ecoshop.com'
  },
  components: [],
});

export const createEcommerceFooter = () => ({
  id: uuidv4(),
  type: 'footer',
  name: 'Ecommerce Footer',
  visible: true,
  logo: { text: 'EcoShop', imageUrl: '' },
  description: 'Sustainable goods for a better planet. Shop conscious.',
  socialLinks: [
    { id: uuidv4(), platform: 'facebook', href: '#' },
    { id: uuidv4(), platform: 'instagram', href: '#' },
    { id: uuidv4(), platform: 'twitter', href: '#' },
  ],
  columns: [
    {
      id: uuidv4(),
      title: 'Legal',
      links: [
        { id: uuidv4(), label: 'Privacy Policy', href: '/privacy' },
        { id: uuidv4(), label: 'Terms of Service', href: '/terms' },
      ],
    },
  ],
  copyright: `© ${new Date().getFullYear()} EcoShop. All rights reserved.`,
  styles: {
    backgroundColor: '#0f172a',
    textColor: '#94a3b8',
    padding: '100px 0',
  },
});

export const getEcommercePage = () => ({
  id: uuidv4(),
  name: 'Home',
  slug: '/',
  meta: {
    title: 'EcoShop - Conscious Consumerism',
    description: 'Eco-friendly and ethically sourced goods for the modern home.'
  },
  navbar: createEcommerceNavbar(),
  sections: [
    createEcommerceHeroSection(),
    createEcommerceCategoriesSection(),
    createEcommerceProductsSection(),
    createEcommerceOfferSection(),
    createEcommerceTestimonialsSection(),
    createEcommerceContactSection(),
  ],
  footer: createEcommerceFooter(),
  globalStyles: {
    fontFamily: 'Inter',
    primaryColor: '#2563eb',
    backgroundColor: '#ffffff',
  },
});


