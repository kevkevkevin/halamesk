import { projects as staticProjects, galleryImage } from "./project-data.js";
import { projectArabic } from "./i18n.js";

const localized = (en, ar = en) => ({ en, ar });

const field = (id, label, type, selector, value, options = {}) => ({
  id,
  label,
  type,
  selector,
  value,
  ...options,
});

const projectSeed = staticProjects.map((project, index) => {
  const arabic = projectArabic[project.slug] || {};
  const gallery = Array.from({ length: project.galleryCount }, (_, imageIndex) => ({
    id: `${project.slug}-${imageIndex + 1}`,
    url: galleryImage(project.slug, imageIndex + 1),
    alt: localized(
      `${project.name} — selected view ${String(imageIndex + 1).padStart(2, "0")}`,
      `${arabic.name || project.name} — لقطة مختارة ${String(imageIndex + 1).padStart(2, "0")}`,
    ),
  }));

  return {
    id: project.slug,
    slug: project.slug,
    status: "published",
    order: index + 1,
    featured: ["restaurant", "alwaha-villa", "saptco-hub", "nwc-operation-control", "almalga-villa"].includes(project.slug),
    name: localized(project.name, arabic.name),
    category: localized(project.category, arabic.category),
    location: localized(project.location, arabic.location),
    scope: localized(project.scope, arabic.scope),
    description: localized(project.description, arabic.description),
    cover: gallery[0]?.url || "",
    coverAlt: localized(`${project.name} by Halamesk`, `${arabic.name || project.name} من هالامسك`),
    gallery,
  };
});

export const cmsSeed = {
  version: 1,
  updatedAt: null,
  settings: {
    siteName: "Halamesk",
    email: "info@halamesk.com",
    phoneDisplay: "+966 57 564 6693",
    phoneLink: "+966575646693",
    location: localized("Riyadh, Saudi Arabia", "الرياض، المملكة العربية السعودية"),
    instagramUrl: "https://www.instagram.com/halamesk_company/",
    instagramHandle: "@halamesk_company",
    whatsappNumber: "966575646693",
    whatsappMessage: localized(
      "Hello Halamesk, I'd like to start a project.",
      "مرحباً هالامسك، أود البدء بمشروع جديد.",
    ),
    seo: {
      title: localized("Halamesk — Interior, Architecture & Execution", "هالامسك — التصميم الداخلي والعمارة والتنفيذ"),
      description: localized(
        "Halamesk creates considered interiors, architecture, and turnkey spaces from concept to completion in Riyadh, Saudi Arabia.",
        "تصنع هالامسك مساحات داخلية ومعمارية وحلول تسليم مفتاح مدروسة من الفكرة إلى الإنجاز في الرياض، المملكة العربية السعودية.",
      ),
    },
  },
  pages: {
    home: {
      label: "Home",
      fields: [
        field("heroImage", "Hero image", "image", ".hero__media img", "/projects/_site/residential/obhor-villa.webp", { attribute: "src" }),
        field("heroEyebrow", "Hero eyebrow", "text", ".hero .eyebrow span", localized("Architecture, interior design & execution", "العمارة والتصميم الداخلي والتنفيذ")),
        field("heroTitleOne", "Hero title — line 1", "text", ".hero-line:nth-child(1) i", localized("We shape spaces", "نشكّل مساحات")),
        field("heroTitleTwo", "Hero title — line 2", "text", ".hero-line:nth-child(2) i", localized("that endure.", "تدوم.")),
        field("aboutHeading", "Who we are — heading", "textarea", ".manifesto .display-title", localized("Ideas become places when vision meets precision.", "تتحول الأفكار إلى أماكن حين تلتقي الرؤية بالدقة.")),
        field("aboutBodyOne", "Who we are — paragraph 1", "textarea", ".manifesto__copy p:nth-child(1)", localized("Halamesk is an interior, architecture and execution company delivering integrated, design-led solutions from concept to completion.", "هالامسك شركة متخصصة في التصميم الداخلي والعمارة والتنفيذ، تقدم حلولاً متكاملة يقودها التصميم من الفكرة وحتى الإنجاز.")),
        field("aboutBodyTwo", "Who we are — paragraph 2", "textarea", ".manifesto__copy p:nth-child(2)", localized("We combine creative vision with technical expertise and strong execution capabilities to create thoughtful, functional and timeless spaces.", "نجمع بين الرؤية الإبداعية والخبرة الفنية وقدرات التنفيذ المتقدمة لنصنع مساحات مدروسة وعملية تتجاوز الزمن.")),
        field("aboutImage", "Who we are — image", "image", ".expand-media img", "/projects/_site/residential/alnarjis-villa.webp", { attribute: "src" }),
        field("servicesHeading", "Services — heading", "textarea", ".services__head h2", localized("One integrated team.\nEvery stage considered.", "فريق واحد متكامل.\nكل مرحلة مدروسة.")),
        field("servicesIntro", "Services — introduction", "textarea", ".services__head p", localized("Design and delivery services that bring ideas to life with creativity, technical precision and execution excellence.", "خدمات تصميم وتنفيذ متكاملة تحول الأفكار إلى واقع بإبداع ودقة فنية وتميّز في التنفيذ.")),
        field("servicesImage", "Services — image", "image", ".services__visual img", "/projects/_site/commercial/alhammadi-hospital.webp", { attribute: "src" }),
        field("filmImageOne", "Scroll film — image 1", "image", ".film-frame:nth-child(1)", "/projects/_site/residential/alwaha-villa.webp", { attribute: "src" }),
        field("filmImageTwo", "Scroll film — image 2", "image", ".film-frame:nth-child(2)", "/projects/_site/hospitality/restaurant.webp", { attribute: "src" }),
        field("filmImageThree", "Scroll film — image 3", "image", ".film-frame:nth-child(3)", "/projects/_site/commercial/saptco-hub.webp", { attribute: "src" }),
        field("filmImageFour", "Scroll film — image 4", "image", ".film-frame:nth-child(4)", "/projects/_site/commercial/nwc-training-center.webp", { attribute: "src" }),
        field("filmImageFive", "Scroll film — image 5", "image", ".film-frame:nth-child(5)", "/projects/_site/residential/alyaqout-villa.webp", { attribute: "src" }),
        field("projectsHeading", "Selected projects — heading", "textarea", ".projects__intro .display-title", localized("Spaces with a quiet, lasting presence.", "مساحات بحضور هادئ يدوم.")),
        field("craftHeading", "Craft — heading", "textarea", ".craft .display-title", localized("Built with precision.\nDelivered with confidence.", "نُنفذ بدقة.\nونُسلّم بثقة.")),
        field("craftBody", "Craft — description", "textarea", ".craft__copy > p", localized("Our integrated execution team translates design intent into finished environments through technical coordination, on-site quality control and skilled craftsmanship.", "يحوّل فريق التنفيذ المتكامل لدينا رؤية التصميم إلى مساحات مكتملة عبر التنسيق الفني وضبط الجودة في الموقع والحرفية المتخصصة.")),
        field("contactImage", "Contact — background image", "image", ".contact__backdrop img", "/projects/_site/details/nwc-site.webp", { attribute: "src" }),
        field("contactTitle", "Contact — heading", "textarea", ".contact h2", localized("Let’s create\nwhat lasts.", "لنصنع معاً\nما يدوم.")),
      ],
    },
    about: {
      label: "About",
      fields: [
        field("heroImage", "Hero image", "image", ".about-hero__media img", "/projects/_site/residential/almalga-villa.webp", { attribute: "src" }),
        field("heroEyebrow", "Hero eyebrow", "text", ".about-hero .eyebrow", localized("Integrated by design", "تكامل يبدأ من التصميم")),
        field("heroTitleOne", "Hero title — line 1", "text", ".about-hero h1 span:nth-child(1) i", localized("One vision.", "رؤية واحدة.")),
        field("heroTitleTwo", "Hero title — line 2", "text", ".about-hero h1 span:nth-child(2) i", localized("From concept", "من الفكرة")),
        field("heroTitleThree", "Hero title — line 3", "text", ".about-hero h1 span:nth-child(3) i", localized("to completion.", "إلى الإنجاز.")),
        field("introHeading", "Story — heading", "textarea", ".about-intro .about-display", localized("A complete journey, held under one vision.", "رحلة متكاملة تقودها رؤية واحدة.")),
        field("introOne", "Story — paragraph 1", "textarea", ".about-intro__copy p:nth-child(1)", localized("Halamesk is an interior, architecture and execution company delivering integrated, design-led solutions from concept to completion.", "هالامسك شركة متخصصة في التصميم الداخلي والعمارة والتنفيذ، تقدم حلولاً متكاملة يقودها التصميم من الفكرة وحتى الإنجاز.")),
        field("introTwo", "Story — paragraph 2", "textarea", ".about-intro__copy p:nth-child(2)", localized("We combine creative vision with technical expertise and strong execution capabilities to create thoughtful, functional and timeless spaces for residential, commercial and hospitality projects.", "نجمع بين الرؤية الإبداعية والخبرة الفنية وقدرات التنفيذ المتقدمة لنصنع مساحات مدروسة وعملية تتجاوز الزمن للمشاريع السكنية والتجارية والضيافة.")),
        field("introThree", "Story — paragraph 3", "textarea", ".about-intro__copy p:nth-child(3)", localized("Our approach is built on a deep understanding of space, people and detail—ensuring every project carries quality, precision and lasting value.", "يرتكز نهجنا على فهم عميق للمكان والإنسان والتفاصيل، لضمان الجودة والدقة والقيمة المستدامة في كل مشروع.")),
        field("stageImage", "Story — feature image", "image", ".about-image-stage img", "/projects/_site/residential/alwaha-villa.webp", { attribute: "src" }),
        field("philosophyHeading", "Philosophy — heading", "textarea", ".about-philosophy h2", localized("Clarity, purpose and lasting value.", "وضوح وهدف وقيمة تدوم.")),
        field("philosophyImage", "Philosophy — image", "image", ".about-philosophy__visual img", "/projects/_site/hospitality/restaurant.webp", { attribute: "src" }),
        field("whyHeading", "Why Halamesk — heading", "textarea", ".about-why__head h2", localized("One partner.\nEvery detail accountable.", "شريك واحد.\nمسؤول عن كل تفصيل.")),
        field("factoryHeading", "Factory — heading", "textarea", ".about-factory__head h2", localized("Precision moves from drawing to material.", "تنتقل الدقة من الرسم إلى المادة.")),
        field("factoryImage", "Factory — image", "image", ".about-factory__media img", "/projects/_site/residential/alworood-villa.webp", { attribute: "src" }),
        field("closingImage", "Closing — image", "image", ".about-closing__media img", "/projects/_site/details/nwc-site.webp", { attribute: "src" }),
        field("closingTitle", "Closing — heading", "textarea", ".about-closing h2", localized("Spaces that work.\nDetails that endure.", "مساحات تعمل.\nوتفاصيل تدوم.")),
      ],
    },
    services: {
      label: "Services",
      fields: [
        field("heroImage", "Hero image", "image", ".services-hero__media img", "/projects/_site/commercial/saptco-hub.webp", { attribute: "src" }),
        field("heroEyebrow", "Hero eyebrow", "text", ".services-hero .eyebrow", localized("From first brief to final handover", "من المتطلبات الأولى حتى التسليم")),
        field("heroTitleOne", "Hero title — line 1", "text", ".services-hero h1 span:nth-child(1) i", localized("Every stage.", "كل مرحلة.")),
        field("heroTitleTwo", "Hero title — line 2", "text", ".services-hero h1 span:nth-child(2) i", localized("Considered.", "مدروسة.")),
        field("introHeading", "Introduction — heading", "textarea", ".services-intro h2", localized("Design, delivery, and every decision between.", "تصميم وتنفيذ، وكل قرار بينهما.")),
        field("introBody", "Introduction — paragraph", "textarea", ".services-intro__copy p", localized("We provide integrated design and delivery services that bring ideas to life with creativity, technical precision and execution excellence.", "نقدم خدمات تصميم وتنفيذ متكاملة تحوّل الأفكار إلى واقع بإبداع ودقة فنية وتميّز في التنفيذ.")),
        field("sectorsImage", "Environments — image", "image", ".service-sectors__visual img", "/projects/_site/commercial/saptco-hub.webp", { attribute: "src" }),
        field("sectorsHeading", "Environments — heading", "textarea", ".service-sectors h2", localized("One method.\nDifferent worlds.", "منهج واحد.\nوعوالم مختلفة.")),
        field("closingImage", "Closing — image", "image", ".service-closing__media img", "/projects/_site/residential/alwaha-villa.webp", { attribute: "src" }),
        field("closingTitle", "Closing — heading", "textarea", ".service-closing h2", localized("Your vision.\nOne accountable team.", "رؤيتك.\nوفريق واحد مسؤول.")),
      ],
    },
    projects: {
      label: "Projects",
      fields: [
        field("heroImage", "Hero image", "image", ".projects-hero__media img", "/projects/_site/hospitality/restaurant.webp", { attribute: "src" }),
        field("heroEyebrow", "Hero eyebrow", "text", ".projects-hero .eyebrow", localized("Spaces for people", "مساحات للإنسان")),
        field("heroTitleOne", "Hero title — line 1", "text", ".projects-hero h1 span:nth-child(1) i", localized("Places built", "أماكن مصممة")),
        field("heroTitleTwo", "Hero title — line 2", "text", ".projects-hero h1 span:nth-child(2) i", localized("to endure.", "لتدوم.")),
        field("introHeading", "Introduction — heading", "textarea", ".projects-intro h2", localized("Different needs. One standard of care.", "احتياجات مختلفة. ومعيار واحد للعناية.")),
        field("introOne", "Introduction — paragraph 1", "textarea", ".projects-intro__copy p:nth-child(1)", localized("From private residences to corporate workplaces and public environments, every project is shaped around function, identity and experience.", "من المساكن الخاصة إلى بيئات العمل المؤسسية والمرافق العامة، يتشكل كل مشروع حول الوظيفة والهوية والتجربة.")),
        field("introTwo", "Introduction — paragraph 2", "textarea", ".projects-intro__copy p:nth-child(2)", localized("Filter the archive by environment. Each project also shows the services carried by Halamesk from design through delivery.", "صفِّ المشاريع حسب نوع البيئة، واستكشف الخدمات التي قدمتها هالامسك من التصميم وحتى التسليم.")),
        field("closingImage", "Closing — image", "image", ".projects-closing__media img", "/projects/_site/residential/obhor-villa.webp", { attribute: "src" }),
        field("closingTitle", "Closing — heading", "textarea", ".projects-closing h2", localized("Let’s shape\nwhat comes next.", "لنصنع\nما هو قادم.")),
      ],
    },
  },
  services: [
    {
      id: "interior-design",
      order: 1,
      status: "published",
      name: localized("Interior Design", "التصميم الداخلي"),
      summary: localized("Thoughtful environments tailored to function, identity and experience.", "بيئات مدروسة تُصمم وفق الوظيفة والهوية والتجربة."),
      description: localized("Thoughtful interior environments tailored to function, identity and experience.", "بيئات داخلية مدروسة ومصممة وفق الوظيفة والهوية والتجربة."),
      image: "/projects/_site/hospitality/restaurant.webp",
      tags: [localized("Space planning", "تخطيط المساحات"), localized("Materiality", "اختيار المواد"), localized("User experience", "تجربة المستخدم")],
    },
    {
      id: "architecture",
      order: 2,
      status: "published",
      name: localized("Architecture", "الهندسة المعمارية"),
      summary: localized("Architectural solutions balancing vision, structure and context.", "حلول معمارية توازن بين الرؤية والبنية والسياق."),
      description: localized("Architectural solutions that balance vision, structure and context.", "حلول معمارية توازن بين الرؤية والبنية والسياق."),
      image: "/projects/_site/residential/albasatin-villa.webp",
      tags: [localized("Concept design", "التصميم المفاهيمي"), localized("Spatial planning", "التخطيط المكاني"), localized("Technical drawings", "المخططات الفنية")],
    },
    {
      id: "fit-out-execution",
      order: 3,
      status: "published",
      name: localized("Fit-Out & Execution", "التجهيز والتنفيذ"),
      summary: localized("Precise on-site delivery with craftsmanship and total detail control.", "تنفيذ دقيق في الموقع بحرفية وتحكم كامل في التفاصيل."),
      description: localized("Precise on-site execution with quality craftsmanship and complete detail control.", "تنفيذ دقيق في الموقع بحرفية عالية وتحكم كامل في التفاصيل."),
      image: "/projects/_site/details/nwc-site.webp",
      tags: [localized("Site execution", "التنفيذ في الموقع"), localized("Craftsmanship", "الحرفية"), localized("Quality control", "ضبط الجودة")],
    },
    {
      id: "project-management",
      order: 4,
      status: "published",
      name: localized("Project Management", "إدارة المشاريع"),
      summary: localized("Planning, scheduling and supervision from first brief to final handover.", "تخطيط وجدولة وإشراف من أول متطلب حتى التسليم النهائي."),
      description: localized("Coordinated planning, scheduling and supervision from start to finish.", "تخطيط وجدولة وإشراف منسق من البداية حتى النهاية."),
      image: "/projects/_site/residential/alworood-villa.webp",
      tags: [localized("Planning", "التخطيط"), localized("Scheduling", "الجدولة"), localized("Supervision", "الإشراف")],
    },
    {
      id: "turnkey-solutions",
      order: 5,
      status: "published",
      name: localized("Turnkey Solutions", "حلول تسليم مفتاح"),
      summary: localized("End-to-end delivery through one integrated responsibility.", "تنفيذ شامل من البداية إلى النهاية تحت مسؤولية متكاملة واحدة."),
      description: localized("End-to-end delivery through a single integrated responsibility.", "تنفيذ شامل من البداية إلى النهاية تحت مسؤولية متكاملة واحدة."),
      image: "/projects/_site/residential/alwaha-villa.webp",
      tags: [localized("One partner", "شريك واحد"), localized("Integrated delivery", "تنفيذ متكامل"), localized("Ready for use", "جاهز للاستخدام")],
    },
  ],
  projects: projectSeed,
};

export function freshCmsSeed() {
  return JSON.parse(JSON.stringify(cmsSeed));
}

export default cmsSeed;
