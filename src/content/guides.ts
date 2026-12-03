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
  },
  {
    "slug": "how-to-make-a-portfolio-website-without-coding",
    "title": "How to Make a Portfolio Website Without Coding",
    "metaTitle": "How to Make a Portfolio Website Without Coding: 6 Steps",
    "description": "Choose your best work, structure the pages, build on a visual canvas from a portfolio template, check mobile and publish. A no-code guide for freelancers.",
    "keyword": "how to make a portfolio website without coding",
    "date": "2026-12-08",
    "readTime": "6 min read",
    "category": "Templates",
    "image": "/images/guides/ws-templates-library.webp",
    "imageAlt": "Web Studio templates page showing the library of ready-made layouts, including a portfolio template",
    "intro": [
      "A portfolio website does one job: it shows the right people your best work and makes it easy for them to get in touch. You don't need to write code to build one. You need a clear selection of work, a simple structure and a builder that lets you arrange it visually. Here's how to do it in six steps, using Athena Web Studio as the worked example."
    ],
    "sections": [
      {
        "heading": "1. Choose your best work, not all of it",
        "paragraphs": [
          "Pick the projects that match the work you want more of. For most portfolios, six to ten strong pieces are plenty. For each one, note:",
          "A few well-explained projects tell a visitor more than a wall of thumbnails."
        ],
        "bullets": [
          "What the project was and who it was for (only name clients if you have permission)",
          "Your role, if others were involved",
          "The problem, your approach and what you delivered",
          "Two to five images or a short video"
        ]
      },
      {
        "heading": "2. Plan a simple structure",
        "paragraphs": [
          "Most portfolios need four pages:",
          "Add Services or Pricing only if visitors regularly ask."
        ],
        "bullets": [
          "Home: who you are, what you do and a selection of your work",
          "Work (or Projects): the full gallery, with a page or section for each project",
          "About: your background, how you work and a photo",
          "Contact: a short form and how soon you reply"
        ]
      },
      {
        "heading": "3. Start from a portfolio template",
        "paragraphs": [
          "In Web Studio, create a project, then choose a template instead of a blank canvas. The Creative Portfolio template is built for this: it includes gallery layouts, project showcases, an about section and a contact section. Replace the sample content with your own and delete any sections you don't need.",
          "If you'd rather design from scratch, start with a blank canvas and add sections from the Elements rail."
        ]
      },
      {
        "heading": "4. Build each project showcase on the canvas",
        "paragraphs": [
          "Work section by section on the visual canvas:",
          "Keep the text short: one line on the brief, two or three on what you did."
        ],
        "bullets": [
          "Drop in a media grid or gallery for each project's images",
          "Type the project description directly onto the page",
          "Use the Layers panel to reorder sections, and the Design panel for colours and fonts",
          "Upload images through Assets, sized for the web so pages load quickly"
        ]
      },
      {
        "heading": "5. Check tablet and mobile views",
        "paragraphs": [
          "Many visitors will see your portfolio on a phone first. Switch between desktop, tablet and mobile views and check that galleries stack neatly, text stays readable and the contact button is easy to tap."
        ]
      },
      {
        "heading": "6. Publish and share it",
        "paragraphs": [
          "Publish the site to its live address, then open it in a browser as a visitor would. If you have your own domain, follow our guide to connect a custom domain. Then add the link to your email signature, social profiles and job or freelance applications."
        ]
      },
      {
        "heading": "Build your portfolio with Web Studio",
        "paragraphs": [
          "Browse the templates and start from Creative Portfolio, see what else is in Web Studio's features, or read the full walkthrough: How to build a website without coding. Questions about your site? Contact our team."
        ]
      }
    ],
    "checklistHeading": "Checklist",
    "checklist": [
      "Six to ten projects chosen, each with a short explanation",
      "Permission to show any client work",
      "Home, Work, About and Contact pages",
      "Images resized for the web, with alt text",
      "Checked on mobile and tablet",
      "Contact form tested",
      "Custom domain connected (optional)"
    ],
    "faq": [
      {
        "question": "What should a portfolio website include?",
        "answer": "Your best work with a short explanation of each project, an About page, and a clear way to contact you."
      },
      {
        "question": "How many projects should I show?",
        "answer": "Usually six to ten strong pieces that match the work you want more of."
      },
      {
        "question": "Can I build a portfolio website without coding?",
        "answer": "Yes. A no-code builder lets you start from a portfolio template, arrange galleries on a visual canvas and publish without writing code."
      },
      {
        "question": "Do I need my own domain?",
        "answer": "It's optional, but a custom domain looks more professional and is easier to share."
      },
      {
        "question": "Can I show client work?",
        "answer": "Only with the client's permission. If you can't name them, describe the project without identifying details."
      }
    ],
    "cta": {
      "text": "Start from the Creative Portfolio template, or talk to us about your site.",
      "href": "/templates/",
      "label": "Browse templates"
    },
    "related": [
      "/templates/",
      "/features/",
      "how-to-build-a-website-without-coding",
      "connect-custom-domain-to-website",
      "/contact/"
    ]
  },
  {
    "slug": "consultant-website-pages-and-how-to-build-it",
    "title": "Consultant Website: The Pages You Need and How to Build Them",
    "metaTitle": "Consultant Website: Pages to Include and How to Build Them",
    "description": "What a consultant website needs: a clear offer, services, proof of expertise, booking and contact. Then build it without code from a consultant template.",
    "keyword": "consultant website",
    "date": "2026-12-15",
    "readTime": "6 min read",
    "category": "Templates",
    "image": "/images/guides/ws-templates-library.webp",
    "imageAlt": "Web Studio templates page showing the library of ready-made layouts, including a consultant template",
    "intro": [
      "Potential clients usually check a consultant's website before they book a call. In a few seconds they want to know what you help with, whether you understand their situation and how to talk to you. This guide covers the pages that answer those questions and how to build them without code in Athena Web Studio."
    ],
    "sections": [
      {
        "heading": "Start with a one-line offer",
        "paragraphs": [
          "Before you open any tool, finish this sentence: \"I help [type of client] with [problem] through [how you work].\" Be specific about who you serve. \"Operations consulting for small manufacturers\" is clearer than \"business consulting\". That line becomes your home page headline."
        ]
      },
      {
        "heading": "The pages a consultant website needs"
      },
      {
        "heading": "Home",
        "paragraphs": [
          "Your one-line offer, a short paragraph on the problems you solve, a summary of services and one clear button: Book a call or Get in touch."
        ]
      },
      {
        "heading": "Services",
        "paragraphs": [
          "One section per service. For each, explain who it's for, what's included, how it works (steps or phases) and what the client gets at the end. If you publish prices or starting fees, keep them current; if you don't, explain how pricing is agreed."
        ]
      },
      {
        "heading": "About",
        "paragraphs": [
          "Your background, the experience relevant to your clients and how you like to work. Add a professional photo. People hire people."
        ]
      },
      {
        "heading": "Proof of expertise",
        "paragraphs": [
          "Short case studies (problem, approach, result in plain words), articles you've written, talks or qualifications. Use client quotes only if they're real and the client has agreed to be quoted. Never invent testimonials or results."
        ]
      },
      {
        "heading": "Contact or booking",
        "paragraphs": [
          "A short form, or a booking form for an introductory call, plus how quickly you respond. Ask only for what you need: name, email, company and a line about the problem."
        ]
      },
      {
        "heading": "Legal pages",
        "paragraphs": [
          "A privacy policy, and terms if you sell anything online."
        ]
      },
      {
        "heading": "Build it with the Expert Consultant template",
        "numbered": [
          "Create a project in Web Studio and choose the Expert Consultant template. It includes a services section, a testimonials section, booking forms and an expert profile.",
          "Replace the sample text with your offer, services and bio by typing directly on the canvas.",
          "Remove what you don't need. If you don't have permitted client quotes yet, delete the testimonials section rather than leaving placeholders.",
          "Set your colours and fonts in the Design panel and upload your photo and logo through Assets.",
          "Check tablet and mobile views, especially the booking form.",
          "Publish, then connect your own domain."
        ]
      },
      {
        "heading": "Common mistakes to avoid",
        "bullets": [
          "Listing every service you could offer instead of the few you want to sell",
          "Writing about yourself before the client's problem",
          "Hiding the contact button at the bottom of long pages",
          "Placeholder testimonials or stock \"client logos\"",
          "A booking form that asks too many questions"
        ]
      },
      {
        "heading": "Build your consultant website with Web Studio",
        "paragraphs": [
          "Browse templates and start from Expert Consultant, see Web Studio's features, or read the pages a coaching website needs if you also coach. Need a hand? Contact our team."
        ]
      }
    ],
    "checklistHeading": "Checklist",
    "checklist": [
      "One-line offer as the home page headline",
      "A section for each core service",
      "About page with photo and relevant experience",
      "Real, permitted proof (or none yet)",
      "Short contact or booking form, tested",
      "Privacy policy",
      "Checked on mobile, published, domain connected"
    ],
    "faq": [
      {
        "question": "What should a consultant website include?",
        "answer": "A clear one-line offer, a services page, an About page, proof of expertise, a contact or booking form and a privacy policy."
      },
      {
        "question": "Should I put prices on my consulting website?",
        "answer": "It depends on how you sell. Some consultants publish starting prices; others explain how pricing is agreed after a first call. Either way, be clear."
      },
      {
        "question": "Do I need testimonials?",
        "answer": "They help, but only if they're real and the client agreed. Case studies, articles and qualifications are good proof too."
      },
      {
        "question": "Can I build a consulting website without coding?",
        "answer": "Yes. Start from a consultant template in a no-code builder, edit the text on the canvas and publish."
      },
      {
        "question": "How many pages does a consultant website need?",
        "answer": "Most can launch with five or six: Home, Services, About, proof (case studies), Contact and a privacy page."
      }
    ],
    "cta": {
      "text": "Start from the Expert Consultant template, or talk to us about your site.",
      "href": "/templates/",
      "label": "Browse templates"
    },
    "related": [
      "/templates/",
      "/features/",
      "coaching-website-pages-and-how-to-build-it",
      "how-to-build-a-website-without-coding",
      "connect-custom-domain-to-website",
      "/contact/"
    ]
  }
];

export function getGuide(slug: string): Guide | undefined {
  return GUIDES.find((guide) => guide.slug === slug);
}
