// Web Studio guides: plain-language how-to articles. Each one is prerendered at /guides/<slug>/.
// Facts about the product come from the Web Studio user guide and the templates in src/lib/templates.ts.
export type GuideSection = {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  numbered?: string[];
  image?: string;
  imageAlt?: string;
};

export type Guide = {
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  keyword: string;
  date: string;
  readTime: string;
  category: string;
  image: string;
  imageAlt: string;
  intro: string[];
  sections: GuideSection[];
  checklistHeading: string;
  checklist: string[];
  faq: { question: string; answer: string }[];
  cta: { text: string; href: string; label: string };
  related: string[];
};

export const GUIDES: Guide[] = [
  {
    "slug": "how-to-build-a-website-without-coding",
    "title": "How to Build a Website Without Coding: 7 Steps",
    "metaTitle": "How to Build a Website Without Coding: 7 Steps",
    "description": "A step-by-step guide to building and publishing a website without writing code: pick a starting point, edit on a visual canvas, check mobile and go live.",
    "keyword": "how to build a website without coding",
    "date": "2026-12-02",
    "readTime": "7 min read",
    "category": "Getting started",
    "image": "/images/guides/ws-visual-canvas.webp",
    "imageAlt": "Web Studio visual canvas showing a sample website with the Elements, Layers, Pages, Assets and Design rail on the left",
    "intro": [
      "You do not need to write code to put a clear, professional website online. A no-code website builder lets you place sections on a visual canvas, type directly onto the page and publish when you are happy with it. This guide walks through the seven steps in order, using Athena Web Studio as the worked example.",
      "The steps apply to most small sites: a business site, a portfolio, a coaching site or a simple landing page. The writing and the decisions take longer than the clicking, so the first step is not a tool at all."
    ],
    "sections": [
      {
        "heading": "1. Decide what the website has to do",
        "paragraphs": [
          "Write down one sentence: who the site is for and what you want a visitor to do. For example, \"visitors who need a consultant should send an enquiry\" or \"people who like my work should see samples and get in touch\".",
          "Then list the pages you need. Most first sites need only four: Home, About, Services (or Work) and Contact. Fewer pages that are finished beat many pages that are thin."
        ]
      },
      {
        "heading": "2. Choose a starting point: blank canvas or template",
        "paragraphs": [
          "In Web Studio you create a project and name it, then choose Blank to start from scratch or pick a pre-built template. The template library includes layouts for business, portfolio, e-commerce, consulting, agency, coaching, restaurant and blog sites.",
          "If you have no design experience, start from a template that is closest to your purpose and replace its content. If you already know the layout you want, start blank and add sections one by one."
        ],
        "image": "/images/guides/ws-templates-library.webp",
        "imageAlt": "Web Studio templates page with a blank canvas option and a library of ready-made website templates"
      },
      {
        "heading": "3. Set up your pages",
        "paragraphs": [
          "Open the Pages rail, choose Add Page and name each page you listed in step 1. New pages automatically inherit the site header and footer, so your navigation stays consistent without extra work.",
          "You can set any page as the homepage, rename it, duplicate it or delete it from the page menu."
        ]
      },
      {
        "heading": "4. Add sections and edit the text on the canvas",
        "paragraphs": [
          "Open Elements to browse headers, footers and ready-made sections such as Hero, Features, About, Services, Testimonials, Pricing, FAQ, Team, Gallery, Contact and CTA. Click one to insert it, or drag it onto the page.",
          "To change the words, click a text block and use the format bar, or double-click to type straight onto the canvas. Write for one reader and give every page one clear next step, such as a contact button."
        ],
        "bullets": [
          "Lead with what you offer and who it is for, not with your company history.",
          "Use button labels that say what happens next, such as \"Send an enquiry\", not \"Submit\".",
          "Add testimonials only if they are real and you have permission to use them."
        ]
      },
      {
        "heading": "5. Add your images and set your colours",
        "paragraphs": [
          "Open Assets to upload your own PNG, JPG, SVG or MP4 files, or to search royalty-free stock images. Real photos of your work or your team usually make a site feel more trustworthy than stock images.",
          "Open Design to pick a primary colour palette and a style preset for corner sharpness and shadow depth. The setting applies across every page, so you do not restyle each section by hand."
        ]
      },
      {
        "heading": "6. Check the tablet and mobile views",
        "paragraphs": [
          "Many visitors will arrive on a phone. Use the Desktop, Tablet and Mobile switches in the top bar to see each layout. Spacing and size adjustments you make in a viewport are saved for that screen size, so you can tidy the mobile view without disturbing the desktop layout.",
          "Use Preview mode (the eye icon) to hide the editing frames and see the page the way a visitor will."
        ],
        "image": "/images/guides/ws-mobile-view.webp",
        "imageAlt": "Web Studio home page shown at phone width with the navigation menu and call-to-action buttons stacked"
      },
      {
        "heading": "7. Publish and check the live site",
        "paragraphs": [
          "Click Publish Site, choose a subdomain and publish. The manual gives the form your-subdomain.webstudio.site. If you own a domain name, you can connect it later in Site Settings. Publishing includes an automatic SSL certificate, so the site loads over https.",
          "Open the live link and click through every page on your phone and on a computer. If you spot a typo, edit the page and click Publish Site again to update the live site."
        ]
      }
    ],
    "checklistHeading": "A short checklist before you publish",
    "checklist": [
      "Every page has one clear heading and one clear next step.",
      "Contact details and any forms work when you test them yourself.",
      "Images are your own or properly licensed, and the page text describes them.",
      "Tablet and mobile views look right in Preview mode.",
      "Page titles and descriptions make sense to someone who sees them in search results."
    ],
    "faq": [
      {
        "question": "Can I really build a website without coding?",
        "answer": "Yes. With a visual builder you add sections, edit text and images on the page and publish without writing code. Very custom features, such as a bespoke web application, still need a developer."
      },
      {
        "question": "Do I need to buy a domain name first?",
        "answer": "No. You can publish to a Web Studio subdomain first and connect your own domain name later if you want a branded address."
      },
      {
        "question": "What if I make a mistake?",
        "answer": "Use Undo and Redo in the top bar for recent edits. Web Studio also keeps timestamped revisions in History, and you can restore an earlier version of the site."
      },
      {
        "question": "Which pages should a first website have?",
        "answer": "Home, About, Services (or Work) and Contact cover most small sites. Add more pages only when you have something useful to put on them."
      }
    ],
    "cta": {
      "text": "Open the Web Studio templates and start with a blank canvas or a ready-made layout.",
      "href": "/templates/",
      "label": "Browse templates"
    },
    "related": [
      "connect-custom-domain-to-website",
      "coaching-website-pages-and-how-to-build-it"
    ]
  },
  {
    "slug": "coaching-website-pages-and-how-to-build-it",
    "title": "Coaching Website: Pages to Include and How to Build It",
    "metaTitle": "Coaching Website: Pages to Include and How to Build It",
    "description": "Which pages a coaching website needs, what to put on each one, and how to build and publish it with a coaching template and no code.",
    "keyword": "website builder for coaches",
    "date": "2026-12-02",
    "readTime": "7 min read",
    "category": "Coaching",
    "image": "/images/guides/ws-templates-library.webp",
    "imageAlt": "Web Studio templates page showing the library of ready-made layouts, including a coaching template",
    "intro": [
      "A coaching website has one job: help the right visitor understand how you work and take the next step, whether that is booking a call, joining a programme or signing up for your list. You can build one without code in an afternoon of layout work, but the pages and the words need some thought first.",
      "This guide lists the pages most coaching sites need, what each page should do, and how to build them in Athena Web Studio using the Coaching template as a starting point."
    ],
    "sections": [
      {
        "heading": "Start with the visitor's question",
        "paragraphs": [
          "Before you open any tool, finish this sentence: \"I help [who] to [outcome] through [how I work].\" Keep it specific and keep it honest. A visitor should know within a few seconds whether the page is for them.",
          "Describe the situation your client is in and the way you work with them. Avoid promising results you cannot guarantee."
        ]
      },
      {
        "heading": "The pages a coaching website needs",
        "paragraphs": [
          "You need fewer pages than you think to launch, and each one should have a single purpose."
        ],
        "bullets": [
          "Home: who you help, how you work in a few words, and one main button.",
          "About: your background as far as it explains your approach, how sessions run, and a real photo of you.",
          "Work with me (or Programmes): each offer in plain language, covering format, length, what is included and who it suits.",
          "Contact or Book a call: what happens on a first call and a simple form.",
          "Resources or Blog (optional): a few helpful articles or a free resource that suits people who are not ready to book yet."
        ]
      },
      {
        "heading": "Pick the Coaching template",
        "paragraphs": [
          "In Web Studio, create a project, choose a template and select Coaching. The template is a course and mentorship layout with a curriculum overview, a success section, an enrolment flow and a mentor profile.",
          "Treat every section as a draft. Replace the placeholder wording with yours and delete anything that does not apply to your offer."
        ]
      },
      {
        "heading": "Build the home page section by section",
        "paragraphs": [
          "Open Elements and add or reorder sections from the library. A simple order that works for many coaches is below. You can drag sections up or down the page until the story reads naturally."
        ],
        "numbered": [
          "Hero: who you help, one supporting sentence and one button such as \"Book a call\".",
          "The problem: two or three short sentences in your client's words.",
          "How it works: three simple steps from first call to finished programme.",
          "Your offers: two or three service or pricing cards that link to the details.",
          "About you: a short introduction with a photo and a link to the full About page.",
          "Proof: real testimonials only, used with the client's permission. If you have none yet, leave the section out.",
          "FAQ: the questions people ask before a first call.",
          "Final call to action: what happens when they click."
        ]
      },
      {
        "heading": "Add the details that build trust",
        "paragraphs": [
          "Use your own photos. Upload them in Assets, then apply them to the image blocks. State your qualifications and experience exactly as they are. Put your contact details where visitors expect them, in the header, the footer and on the Contact page.",
          "Use the Design panel to set one colour palette and style preset across the site so every page feels like the same brand."
        ]
      },
      {
        "heading": "Check mobile, then publish",
        "paragraphs": [
          "Many people will find you on a phone, so switch to the Tablet and Mobile views and check that buttons are easy to tap and text is easy to read. Use Preview mode to see the page without the editing frames.",
          "When you are ready, click Publish Site and choose a subdomain. You can connect your own domain name afterwards from Site Settings, which keeps your address consistent with your brand."
        ]
      },
      {
        "heading": "Selling a course or a programme",
        "paragraphs": [
          "Web Studio is part of Athena LMS, the all-in-one platform for building, selling and delivering online courses. If you plan to deliver lessons online as well as describe them on a website, see the Athena LMS site to learn how the products fit together."
        ]
      }
    ],
    "checklistHeading": "Coaching website checklist",
    "checklist": [
      "One sentence that says who you help and how.",
      "Home, About, Work with me and Contact pages are live.",
      "Every page has one clear button.",
      "Testimonials are real and used with permission.",
      "Contact form tested from your own phone.",
      "Mobile view checked before publishing."
    ],
    "faq": [
      {
        "question": "What pages should a coaching website have?",
        "answer": "Most coaches need Home, About, a page describing their offers, and a Contact or Book a call page. A resources or blog page is optional."
      },
      {
        "question": "Is there a coaching template in Web Studio?",
        "answer": "Yes. The template library includes a Coaching layout with a curriculum overview, a success section, an enrolment flow and a mentor profile that you can edit."
      },
      {
        "question": "Can I use my own domain name?",
        "answer": "Yes. Publish to a Web Studio subdomain first, then connect your own domain from Site Settings by adding the DNS records shown on screen at your registrar."
      },
      {
        "question": "Do I need testimonials to launch?",
        "answer": "No. Use only real testimonials that you have permission to publish. If you have none yet, leave that section out until you do."
      }
    ],
    "cta": {
      "text": "Create a project, choose the Coaching template and make it yours.",
      "href": "/templates/",
      "label": "See the templates"
    },
    "related": [
      "how-to-build-a-website-without-coding",
      "connect-custom-domain-to-website"
    ]
  },
  {
    "slug": "connect-custom-domain-to-website",
    "title": "How to Connect a Custom Domain to Your Website",
    "metaTitle": "How to Connect a Custom Domain to Your Website",
    "description": "Step-by-step: add your own domain name to a Web Studio site, copy the DNS records to your registrar, verify the domain and publish with SSL.",
    "keyword": "how to connect a custom domain to a website",
    "date": "2026-12-02",
    "readTime": "5 min read",
    "category": "Publishing",
    "image": "/images/guides/ws-visual-canvas.webp",
    "imageAlt": "Web Studio visual canvas with a sample website and a Published status badge",
    "intro": [
      "A custom domain is your own web address, such as yourbusiness.com, instead of a shared subdomain. Connecting one is a short job: you tell your website builder the address, then add the records it gives you at the company where you registered the domain.",
      "This guide covers the steps in Athena Web Studio and the general pattern that applies to most registrars."
    ],
    "sections": [
      {
        "heading": "Before you start",
        "bullets": [
          "You own a domain name and can sign in to the registrar account where it is managed.",
          "Your Web Studio site is ready to publish, with the pages checked on desktop, tablet and mobile.",
          "You know whether the domain currently runs an existing website or email. Changing DNS records can affect them, so write down the current records before you change anything."
        ]
      },
      {
        "heading": "Step 1: Add the domain in Site Settings",
        "paragraphs": [
          "Open your project and go to Site Settings. In the Custom Domain field, type your web address, for example mysite.com, and click Connect."
        ]
      },
      {
        "heading": "Step 2: Copy the DNS records",
        "paragraphs": [
          "Web Studio then shows the DNS records you need, an A record and a CNAME record. Keep this screen open or copy the values exactly as shown, including the record type, name and value."
        ]
      },
      {
        "heading": "Step 3: Add the records at your registrar",
        "paragraphs": [
          "Sign in to your registrar, open the DNS settings for the domain and add the records. Registrar screens use different words, such as DNS management, DNS zone or advanced DNS, but the fields are the same: type, host or name, and value.",
          "If an old record for the same name already exists, replace it rather than adding a second one."
        ]
      },
      {
        "heading": "Step 4: Verify the domain",
        "paragraphs": [
          "Return to Web Studio and click Verify Domain. The status shows Pending until DNS changes have spread across the internet. This can take a while, so if the status does not change straight away, wait and check again later."
        ]
      },
      {
        "heading": "Step 5: Publish to the custom domain",
        "paragraphs": [
          "Click Publish Site in the top bar. Under Publish Settings, enter a unique subdomain, then open the Domain tab and assign your verified custom domain. Click Publish Now and wait for the success message.",
          "Standard publishing includes automatic SSL certificate generation, so your site loads securely over https."
        ]
      },
      {
        "heading": "Step 6: Check the live site",
        "paragraphs": [
          "Open your domain in a browser on a computer and on a phone, and click through each page. If you change the site later, edit it on the canvas and click Publish Site again to update the live version."
        ]
      },
      {
        "heading": "If the domain does not verify",
        "bullets": [
          "Check that the record type, name and value match what Web Studio shows, with no extra spaces.",
          "Make sure there is only one record for that name.",
          "Wait and try again, because DNS changes are not always instant.",
          "Check that you edited DNS where the domain is actually managed. If it uses name servers at another provider, add the records there."
        ]
      }
    ],
    "checklistHeading": "Quick checklist",
    "checklist": [
      "Domain is registered and you can sign in to its DNS settings.",
      "Domain added in Site Settings and the records copied exactly.",
      "Old conflicting records removed or replaced.",
      "Domain shows as verified in Web Studio.",
      "Site published to the custom domain and checked on mobile."
    ],
    "faq": [
      {
        "question": "Do I need a custom domain to publish a Web Studio site?",
        "answer": "No. You can publish to a Web Studio subdomain first and connect your own domain later."
      },
      {
        "question": "Which DNS records does Web Studio use?",
        "answer": "The Custom Domain screen shows an A record and a CNAME record to add at your registrar."
      },
      {
        "question": "Why does the status say Pending?",
        "answer": "Pending means the DNS changes have not finished spreading yet. Wait and click Verify Domain again later."
      },
      {
        "question": "Is the connected domain secure?",
        "answer": "Standard publishing includes automatic SSL certificate generation, so the site is served over https."
      }
    ],
    "cta": {
      "text": "Build your site first, then publish it to a subdomain or your own domain.",
      "href": "/features/",
      "label": "See what Web Studio does"
    },
    "related": [
      "how-to-build-a-website-without-coding",
      "coaching-website-pages-and-how-to-build-it"
    ]
  }
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}
