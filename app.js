'use strict';

/* ==========================================================================
   THE ARTISANS PROJECTS AND DESIGNS — Hardened Production Script (concept demo)
   - Zero unsafe HTML injection (strict textContent / DOM builders + escaper)
   - Strict input sanitization & safe tel:/mailto:/https://wa.me/ URL validation
   - Responsive WebP <picture> srcset + JPG fallback + Lightbox preloading
   - Accessible focus trapping & keyboard navigation across all modals
   - Quote form validation + invisible honeypot + double-submit cooldown
   ========================================================================== */

(function () {
  /* ------------------------------------------------------------------------
     1. SITE CONFIGURATION — Update these 6 fields before deploying live
     ------------------------------------------------------------------------ */
  const DEFAULT_CONFIG = Object.freeze({
    brandName: 'The Artisans Projects and Designs',
    brandShort: 'The Artisans Projects',
    founderName: 'The Artisans Projects Team',
    whatsappRaw: '27834947832',
    phoneDisplay: '083 494 7832',
    email: 'admin@artisansprojects.co.za',
    address: 'Mahikeng (Mafikeng), North West'
  });

  const STORAGE_KEY = 'artisans_projects_cfg_v1';
  const EMAIL_RE = /^[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,190}\.[a-zA-Z]{2,24}$/;

  function sanitizeText(val, maxLen, fallback) {
    if (typeof val !== 'string') return fallback;
    const cleaned = val
      .replace(/[\u0000-\u001F\u007F<>`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
    return cleaned || fallback;
  }

  function sanitizeMultiline(val, maxLen) {
    if (typeof val !== 'string') return '';
    return val
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F<>`]/g, '')
      .trim()
      .slice(0, maxLen);
  }

  function sanitizeEmail(val, fallback) {
    if (typeof val !== 'string') return fallback;
    const cleaned = val.trim().slice(0, 120);
    return EMAIL_RE.test(cleaned) ? cleaned : fallback;
  }

  function normalizeSaPhone(input) {
    const digits = String(input || '').replace(/\D/g, '').slice(0, 15);
    if (!digits) return '';
    if (digits.startsWith('27') && digits.length === 11) return digits;
    if (digits.startsWith('0') && digits.length === 10) return '27' + digits.slice(1);
    if (digits.length >= 10 && digits.length <= 15) return digits;
    return '';
  }

  function formatSaDisplay(raw) {
    const d = normalizeSaPhone(raw);
    if (d.startsWith('27') && d.length === 11) {
      const local = '0' + d.slice(2);
      return local.slice(0, 3) + ' ' + local.slice(3, 6) + ' ' + local.slice(6);
    }
    if (d) return '+' + d;
    return '0XX XXX XXXX';
  }

  function sanitizeConfig(obj) {
    const src = obj && typeof obj === 'object' ? obj : {};
    const waNorm = normalizeSaPhone(src.whatsappRaw);
    const rawPhone = sanitizeText(src.phoneDisplay, 24, '');
    return {
      brandName: sanitizeText(src.brandName, 50, DEFAULT_CONFIG.brandName),
      brandShort: sanitizeText(src.brandShort, 50, DEFAULT_CONFIG.brandShort),
      founderName: sanitizeText(src.founderName, 50, DEFAULT_CONFIG.founderName),
      whatsappRaw: waNorm,
      phoneDisplay: rawPhone || (waNorm ? formatSaDisplay(waNorm) : DEFAULT_CONFIG.phoneDisplay),
      email: sanitizeEmail(src.email, DEFAULT_CONFIG.email),
      address: sanitizeText(src.address, 90, DEFAULT_CONFIG.address)
    };
  }

  let SITE_CONFIG = { ...DEFAULT_CONFIG };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw && raw.length < 2048) {
      SITE_CONFIG = sanitizeConfig(JSON.parse(raw));
    }
  } catch (_) {
    SITE_CONFIG = { ...DEFAULT_CONFIG };
  }

  /* Detect embedded single-file preview bank (offline portable file) */
  const IMG_BANK = (typeof window !== 'undefined' && window.__IMG_BANK__ && typeof window.__IMG_BANK__ === 'object')
    ? window.__IMG_BANK__
    : null;

  /* Lightweight WebP support check for Lightbox image selection */
  let supportsWebP = true;
  (function checkWebP() {
    try {
      const canvas = document.createElement('canvas');
      if (canvas.getContext && canvas.getContext('2d')) {
        supportsWebP = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
      }
    } catch (_) {
      supportsWebP = true;
    }
  })();

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(k => {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'className') node.className = v;
        else if (k === 'textContent') node.textContent = v;
        else if (k === 'dataset') {
          Object.keys(v).forEach(dk => { node.dataset[dk] = v[dk]; });
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach(ch => {
        if (ch === null || ch === undefined) return;
        node.appendChild(typeof ch === 'string' ? document.createTextNode(ch) : ch);
      });
    }
    return node;
  }

  function createExpandSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '12');
    svg.setAttribute('height', '12');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.4');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7');
    svg.appendChild(path);
    return svg;
  }

  function applySiteConfig() {
    const waNorm = normalizeSaPhone(SITE_CONFIG.whatsappRaw);
    const waPretty = waNorm ? formatSaDisplay(waNorm) : '0XX XXX XXXX';
    const phonePretty = SITE_CONFIG.phoneDisplay || waPretty;

    document.querySelectorAll('[data-bind="brandName"]').forEach(n => { n.textContent = SITE_CONFIG.brandName; });
    document.querySelectorAll('[data-bind="brandShort"]').forEach(n => { n.textContent = SITE_CONFIG.brandShort; });
    document.querySelectorAll('[data-bind="founderName"]').forEach(n => { n.textContent = SITE_CONFIG.founderName; });
    document.querySelectorAll('[data-bind="whatsappDisplay"]').forEach(n => { n.textContent = waPretty + ' · Tap to chat'; });
    document.querySelectorAll('[data-bind="whatsappShort"]').forEach(n => { n.textContent = waPretty; });
    document.querySelectorAll('[data-bind="phoneDisplay"]').forEach(n => { n.textContent = phonePretty; });
    document.querySelectorAll('[data-bind="emailDisplay"]').forEach(n => { n.textContent = SITE_CONFIG.email; });
    document.querySelectorAll('[data-bind="addressDisplay"]').forEach(n => { n.textContent = SITE_CONFIG.address; });

    const phoneLink = document.getElementById('phoneLink');
    const phoneNorm = normalizeSaPhone(phonePretty);
    if (phoneLink) {
      if (phoneNorm) {
        phoneLink.setAttribute('href', 'tel:+' + phoneNorm);
        phoneLink.dataset.unset = '0';
      } else {
        phoneLink.setAttribute('href', '#quote');
        phoneLink.dataset.unset = '1';
      }
    }

    const emailLink = document.getElementById('emailLink');
    if (emailLink && EMAIL_RE.test(SITE_CONFIG.email)) {
      emailLink.setAttribute('href', 'mailto:' + SITE_CONFIG.email);
    }
  }

  /* ------------------------------------------------------------------------
     2. PORTFOLIO DATA — 18 Real EXIF-Stripped SEO-Named Photos
     ------------------------------------------------------------------------ */
  const PROJECTS = [
    {
      ref: 'AP-K01',
      cat: 'kitchens',
      catLabel: 'Fitted Kitchen',
      title: 'White Gloss Kitchen & Fluted Oak Island',
      slug: 'white-gloss-kitchen-fluted-oak-island-mahikeng',
      w: 720, h: 960,
      alt: 'White high-gloss fitted kitchen with fluted oak waterfall island, gas stove, and warm LED glass display cabinet in Mahikeng',
      summary: 'Handleless white high-gloss cabinetry paired with a statement fluted oak center island, waterfall white stone top, tall black-framed warm LED glass display tower, overhead transoms, and freestanding gas range housing.',
      specs: ['High-Gloss White', 'Fluted Oak Slats', 'Waterfall Quartz', 'Black Glass + LED', 'Gas Stove Housing'],
      range: 'R85,000 – R145,000',
      quoteCat: 'Fitted Kitchen / Island'
    },
    {
      ref: 'AP-K02',
      cat: 'kitchens',
      catLabel: 'Fitted Kitchen',
      title: 'Dove-Grey Kitchen & Slatted Ceiling Island',
      slug: 'dove-grey-modern-kitchen-fluted-island-mahikeng',
      w: 720, h: 960,
      alt: 'Dove-grey modern high-gloss kitchen with fluted oak waterfall island and matching timber ceiling slats in Mahikeng',
      summary: 'Open-plan dove-grey acrylic kitchen anchored by a waterfall stone island with vertical oak panelling and a matching suspended wood-slat ceiling detail above gold globe pendants.',
      specs: ['Dove-Grey Gloss', 'Fluted Island', 'Ceiling Slat Feature', 'Double Fridge Fit', 'Waterfall Stone'],
      range: 'R75,000 – R135,000',
      quoteCat: 'Fitted Kitchen / Island'
    },
    {
      ref: 'AP-K03',
      cat: 'kitchens',
      catLabel: 'Fitted Kitchen',
      title: 'High-Gloss Grey Wall & Twin LED Towers',
      slug: 'high-gloss-grey-kitchen-led-towers-mmabatho',
      w: 720, h: 960,
      alt: 'Close-up of floor-to-ceiling high-gloss grey kitchen wall with twin recessed oak LED shelving towers and stacked oven in Mmabatho',
      summary: 'Detail view of the full-height appliance wall featuring symmetrical oak-lined open shelving with vertical diffused LED strips flanking a built-in eye-level oven, microwave stack, and four-door fridge surround.',
      specs: ['Floor-to-Ceiling', 'Twin LED Towers', 'Eye-Level Oven', 'Built-In Microwave', 'Soft-Close Doors'],
      range: 'R48,000 – R88,000',
      quoteCat: 'Fitted Kitchen / Island'
    },
    {
      ref: 'AP-K04',
      cat: 'kitchens',
      catLabel: 'Luxury Kitchen',
      title: 'Anthracite Gloss Pantry & Gas Island',
      slug: 'anthracite-gloss-pantry-gas-island-kitchen-mahikeng',
      w: 960, h: 1280,
      alt: 'Anthracite high-gloss full-height pantry cabinet with gold pull handle and gas hob island kitchen in Mahikeng',
      summary: 'Moody luxury specification combining ultra-gloss anthracite tall pantry units, brushed-gold feature handles, deep pot-drawer gas hob island, custom bottle wine rack, and dark glass double-oven wall.',
      specs: ['Anthracite Gloss', 'Island Gas Hob', 'Built-In Wine Rack', 'Double Oven Stack', 'Deep Pot Drawers'],
      range: 'R95,000 – R165,000',
      quoteCat: 'Fitted Kitchen / Island'
    },
    {
      ref: 'AP-K05',
      cat: 'kitchens',
      catLabel: 'Fitted Kitchen',
      title: 'Two-Tone Charcoal Kitchen & Smoked Glass',
      slug: 'two-tone-charcoal-kitchen-recessed-led-ceiling-north-west',
      w: 720, h: 960,
      alt: 'Two-tone charcoal and light-grey high-gloss kitchen with bronze LED upper glass cabinets and double fridge in North West',
      summary: 'Balanced L-shaped family kitchen blending light-grey base cupboards with deep charcoal tall enclosures, amber-lit smoked-glass wall cabinets, integrated dishwasher bay, and gas hob with angled hood.',
      specs: ['Two-Tone Gloss', 'Bronze Glass Uppers', 'Dishwasher Bay', 'Under-Cabinet LED', 'Full Fridge Wall'],
      range: 'R68,000 – R125,000',
      quoteCat: 'Fitted Kitchen / Island'
    },
    {
      ref: 'AP-K06',
      cat: 'kitchens',
      catLabel: 'Wet Bar / Nook',
      title: 'Fluted Wood Wrap Bar & Quartz Peninsula',
      slug: 'fluted-wood-wet-bar-kitchenette-quartz-mafikeng',
      w: 720, h: 960,
      alt: 'Fluted wood slat L-shaped wet bar and kitchenette wrapping seamlessly up onto ceiling with grey quartz peninsula in Mafikeng',
      summary: 'Captured right at final silicone completion: continuous vertical oak slats running up the back wall and across the ceiling over a curved grey quartz peninsula, black gooseneck mixer, and tall smoked-glass bar cabinet.',
      specs: ['Wall-to-Ceiling Slats', 'Curved Grey Quartz', 'Tall Glass Bar Unit', 'Black Sink & Mixer', 'On-Site Install'],
      range: 'R28,000 – R55,000',
      quoteCat: 'Wet Bar / Kitchenette'
    },
    {
      ref: 'AP-K07',
      cat: 'kitchens',
      catLabel: 'Fitted Kitchen',
      title: 'Storm-Grey Gloss Galley Kitchen',
      slug: 'grey-gloss-galley-kitchen-gas-hob-mafikeng',
      w: 540, h: 720,
      alt: 'Storm-grey high-gloss galley kitchen with handleless drawers, black glass display unit, gas hob and mesh pendant lights in Mafikeng',
      summary: 'Smart parallel layout maximising storage in narrower footprints — featuring clean handleless drawer fronts, black glass feature cupboards, tall broom/pantry unit, 5-burner gas hob, and angled extractor.',
      specs: ['Handleless Storm Grey', 'Tall Pantry Tower', '5-Burner Gas Cutout', 'Black Glass Accents', 'Quartz Worktops'],
      range: 'R38,000 – R72,000',
      quoteCat: 'Fitted Kitchen / Island'
    },
    {
      ref: 'AP-K08',
      cat: 'kitchens',
      catLabel: 'Display / Server',
      title: 'Twin Amber Glass Display & Server Nook',
      slug: 'smoked-glass-display-kitchen-server-nook-mahikeng',
      w: 542, h: 720,
      alt: 'Twin tall warm-lit glass display cabinets flanking a white three-drawer server unit with black granite top in Mahikeng',
      summary: 'Custom dining-side crockery and coffee nook pairing two full-height amber-lit aluminium glass display towers with a glossy 3-drawer server, black stone counter, and upper mirror cabinet.',
      specs: ['Twin Glass Towers', 'Warm Strip LED', '3-Drawer Server', 'Black Granite Top', 'Mirror Cabinet'],
      range: 'R19,500 – R34,000',
      quoteCat: 'Wet Bar / Kitchenette'
    },
    {
      ref: 'AP-T01',
      cat: 'tv-units',
      catLabel: 'TV Wall Unit',
      title: 'Charcoal Fluted Wall & Twin Amber Towers',
      slug: 'charcoal-fluted-tv-wall-unit-amber-led-mahikeng',
      w: 960, h: 1280,
      alt: 'Charcoal fluted wood slat floating TV wall unit with twin tall black-frame amber LED glass cabinets in Mahikeng',
      summary: 'Architectural living-room centrepiece with full-height charcoal fluted wall cladding, smooth grey floating TV backing, twin black aluminium amber-lit glass display towers, and a 6-door white handleless console.',
      specs: ['Charcoal Wood Slats', 'Twin LED Display Towers', 'Floating 6-Door Base', 'Hidden Cable Chase', 'Matte Grey Backing'],
      range: 'R20,000 – R36,000',
      quoteCat: 'Fluted TV Wall Unit'
    },
    {
      ref: 'AP-T02',
      cat: 'tv-units',
      catLabel: 'TV Wall Unit',
      title: 'Oak Fluted Wall & Backlit Marble Panel',
      slug: 'oak-fluted-marble-backlit-tv-wall-unit-mafikeng',
      w: 720, h: 897,
      alt: 'Oak fluted wood slat TV wall unit with backlit gold-veined white marble UV panel and LED shelving tower in Mafikeng',
      summary: 'Warm luxury blend of a gold-veined white marble UV centre sheet floating on warm halo LED lighting, asymmetric oak slat cladding, twin-column illuminated oak display tower, and fireplace-ready glass console.',
      specs: ['Marble UV Sheet', 'Halo Backlit LED', 'Natural Oak Slats', 'Twin Display Tower', 'Glass Feature Console'],
      range: 'R18,500 – R34,000',
      quoteCat: 'Fluted TV Wall Unit'
    },
    {
      ref: 'AP-T03',
      cat: 'tv-units',
      catLabel: 'TV Wall Unit',
      title: 'Warm Oak Slat Floating Wall & Under-Glow',
      slug: 'warm-oak-slat-floating-tv-stand-led-north-west',
      w: 960, h: 1280,
      alt: 'Warm oak fluted slat floating TV wall unit with matte grey panel, floating left shelves and warm floor LED in North West home',
      summary: 'Full-width warm oak slat lounge wall with floating matte-grey TV panel, three open backlit shelves on the left, tall side tower on the right, and a stepped dual-tier floating console with floor-wash LED.',
      specs: ['Full-Wall Oak Slats', 'Under-Console LED', 'Stepped Dual Console', 'Floating Left Shelves', 'Tall Side Unit'],
      range: 'R16,500 – R30,000',
      quoteCat: 'Fluted TV Wall Unit'
    },
    {
      ref: 'AP-T04',
      cat: 'tv-units',
      catLabel: 'TV Wall Unit',
      title: 'Dark Fluted Marble Feature Wall',
      slug: 'dark-fluted-marble-tv-feature-wall-mmabatho',
      w: 960, h: 1280,
      alt: 'Dark charcoal fluted TV wall unit with backlit marble panel and tall open black shelving freshly installed in Mmabatho',
      summary: 'Freshly handed-over wide lounge install featuring dark espresso-charcoal slats, marble UV TV mount board, matte-black right-hand bookcase tower, stepped shelf ledge, and crisp white drop-front doors.',
      specs: ['Wide Feature Wall', 'Marble Mount Panel', 'Matte-Black Bookcase', 'Drop-Front Drawers', 'Concealed TV Mount'],
      range: 'R17,500 – R32,000',
      quoteCat: 'Fluted TV Wall Unit'
    },
    {
      ref: 'AP-W01',
      cat: 'wardrobes',
      catLabel: 'Built-In Wardrobe (BIC)',
      title: 'High-Gloss Grey Corner BIC & Vanity Dresser',
      slug: 'high-gloss-grey-corner-built-in-wardrobe-dresser-mahikeng',
      w: 715, h: 953,
      alt: 'High-gloss stone-grey L-shaped floor-to-ceiling built-in bedroom wardrobe with matching 4-drawer dressing table and mirror in Mahikeng',
      summary: 'Sleek floor-to-ceiling L-shaped master bedroom wardrobe finished in high-gloss stone grey with black vertical shadow-line handles, closed bulkhead top, plus matching 4-drawer dressing table and fluted-frame tall mirror.',
      specs: ['High-Gloss Stone Grey', 'L-Shape Corner Fit', 'Recessed Black Pulls', '4-Drawer Vanity', 'Full-Height Mirror'],
      range: 'R18,500 – R36,000',
      quoteCat: 'Built-In Wardrobe (BIC)'
    },
    {
      ref: 'AP-F01',
      cat: 'furniture',
      catLabel: 'Dining Suite',
      title: 'White Tufted 6-Seater Wingback Dining Suite',
      slug: 'white-tufted-wingback-dining-suite-mmabatho',
      w: 715, h: 953,
      alt: 'White button-tufted wingback 6-seater dining chairs with patterned feature back and white gloss glass-inlay dining table in Mmabatho',
      summary: 'Statement cream/white button-tufted dining chairs accented with chrome nailhead stud trim and custom graphic outer backs, paired with a high-gloss white dining table featuring a recessed glass centre panel.',
      specs: ['6-Seater Custom Set', 'Deep Button Tufting', 'Studded Wingbacks', 'White Gloss Table', 'Glass Centre Inlay'],
      range: 'R14,500 – R24,000',
      quoteCat: 'Dining Suite / Headboard'
    },
    {
      ref: 'AP-F04',
      cat: 'furniture',
      catLabel: 'Bedroom Suite',
      title: 'Tall Channel Headboard & Steel-Leg Pedestals',
      slug: 'cream-channel-upholstered-headboard-pedestals-mahikeng',
      w: 715, h: 723,
      alt: 'Extra-tall cream vertical-channel upholstered headboard with two matching three-drawer cream bedside pedestals on black metal legs in Mahikeng',
      summary: 'Extra-tall floor-standing vertical-channel upholstered headboard in warm stone-cream velvet paired with twin custom 3-drawer bedside pedestals featuring matte-black edge pulls and welded black steel bases.',
      specs: ['Queen / King Sizes', 'Vertical Channel Velvet', 'Pair of 3-Drawer Units', 'Black Edge Pulls', 'Steel Frame Legs'],
      range: 'R6,500 – R12,500',
      quoteCat: 'Dining Suite / Headboard'
    },
    {
      ref: 'AP-F02',
      cat: 'furniture',
      catLabel: 'Dining Suite',
      title: 'Grey Velvet Tufted Set & Ring Pedestal Table',
      slug: 'grey-tufted-velvet-dining-suite-mahikeng',
      w: 715, h: 513,
      layout: 'landscape',
      alt: 'Grey velvet button-tufted dining chairs with sculptural white circular pedestal dining table on workshop floor in Mahikeng',
      summary: 'Plush charcoal-grey velvet upholstered armchairs with damask-patterned outer backs and studded wings surrounding a sculptural white circular-pedestal dining table (wrapped ready for client delivery).',
      specs: ['6-Seater Velvet', 'Sculptural Ring Base', 'Studded Armchairs', 'Choice of Fabrics', 'Made to Order'],
      range: 'R15,500 – R26,000',
      quoteCat: 'Dining Suite / Headboard'
    },
    {
      ref: 'AP-F03',
      cat: 'furniture',
      catLabel: 'Dining Suite',
      title: 'Royal Blue Velvet Set & Gloss Inlay Table',
      slug: 'royal-blue-tufted-dining-table-set-mafikeng',
      w: 720, h: 449,
      layout: 'landscape',
      alt: 'Royal blue velvet button-tufted dining chairs with abstract patterned backs and white gloss glass-inlay table in Mafikeng',
      summary: 'Bold royal-blue high-back button-tufted chairs upholstered with contrasting abstract jacquard rear panels and white legs, matched to a crisp high-gloss white dining table with decorative glass insert.',
      specs: ['Royal Blue Velvet', 'Jacquard Rear Panel', 'High-Gloss Table', 'Custom Colourways', 'Workshop Direct'],
      range: 'R13,500 – R22,000',
      quoteCat: 'Dining Suite / Headboard'
    },
    {
      ref: 'AP-C01',
      cat: 'ceilings',
      catLabel: 'Modern Ceiling · Sample',
      title: 'Recessed LED Cove Ceiling',
      slug: 'sample-modern-suspended-ceiling-led-cove',
      w: 1280, h: 698,
      layout: 'landscape',
      alt: 'Modern living room with a suspended ceiling, recessed warm LED cove and shadow-line cornice (sample image)',
      summary: 'Sample reference: flat suspended ceiling with a recessed warm LED cove, clean shadow-line cornice and a flush finish around the room perimeter.',
      specs: ['Suspended Ceiling', 'Warm LED Cove', 'Shadow-Line Cornice', 'Flush Skim Finish'],
      range: 'R12,500 – R24,000',
      quoteCat: 'Modern Ceilings'
    },
    {
      ref: 'AP-P01',
      cat: 'ceilings',
      catLabel: 'Partitioning · Sample',
      title: 'Glass-Fronted Office Partitioning',
      slug: 'sample-office-drywall-partitioning',
      w: 1280, h: 698,
      layout: 'landscape',
      alt: 'Newly completed office corridor with drywall partitioning, aluminium glass fronts and a suspended ceiling (sample image)',
      summary: 'Sample reference: drywall partitioning with aluminium glass-fronted rooms, a suspended ceiling grid and recessed downlights for a clean commercial fit-out.',
      specs: ['Drywall Partitioning', 'Aluminium Glass Fronts', 'Suspended Ceiling', 'Recessed Downlights'],
      range: 'R12,000 – R25,000',
      quoteCat: 'Partitioning / Drywalling'
    }
  ];

  function fullImgUrl(p) {
    if (IMG_BANK && IMG_BANK[p.slug]) return IMG_BANK[p.slug];
    return 'assets/images/' + p.slug + (supportsWebP ? '.webp' : '.jpg');
  }

  function buildResponsivePicture(p) {
    if (IMG_BANK && IMG_BANK[p.slug]) {
      return el('img', {
        src: IMG_BANK[p.slug],
        width: p.w,
        height: p.h,
        loading: 'lazy',
        decoding: 'async',
        alt: p.alt
      });
    }
    const base = 'assets/images/' + p.slug;
    const srcsetParts = [base + '-480w.webp 480w'];
    if (p.midW) srcsetParts.push(base + '-' + p.midW + 'w.webp ' + p.midW + 'w');
    srcsetParts.push(base + '.webp ' + p.w + 'w');

    const sizes = p.layout === 'wide-span'
      ? '(max-width: 900px) 94vw, 64vw'
      : p.layout === 'landscape'
        ? '(max-width: 600px) 94vw, 47vw'
        : '(max-width: 600px) 94vw, (max-width: 900px) 46vw, 31vw';

    const img = el('img', {
      src: base + '.jpg',
      width: p.w,
      height: p.h,
      loading: 'lazy',
      decoding: 'async',
      alt: p.alt,
      className: 'js-fade-img is-loading'
    });
    const reveal = () => img.classList.remove('is-loading');
    img.addEventListener('load', reveal, { once: true });
    img.addEventListener('error', reveal, { once: true });

    const picture = el('picture', null, [
      el('source', { type: 'image/webp', srcset: srcsetParts.join(', '), sizes: sizes }),
      img
    ]);
    return picture;
  }

  /* Hydrate static <img data-bank-slug="..."> in offline single-file preview */
  function hydrateOfflineImages() {
    if (!IMG_BANK) return;
    document.querySelectorAll('source[data-strip-offline]').forEach(s => s.remove());
    document.querySelectorAll('img[data-bank-slug]').forEach(img => {
      const slug = img.getAttribute('data-bank-slug');
      if (IMG_BANK[slug]) img.src = IMG_BANK[slug];
    });
  }

  /* Reveal any static lazy fade images once loaded / already cached */
  function bindStaticFadeImages() {
    document.querySelectorAll('img.js-fade-img').forEach(img => {
      if (img.complete && img.naturalWidth > 0) {
        img.classList.remove('is-loading');
      } else {
        const done = () => img.classList.remove('is-loading');
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. RENDER PORTFOLIO + SAFE FILTERING (Pure DOM, zero innerHTML)
     ------------------------------------------------------------------------ */
  const portfolioGrid = document.getElementById('portfolioGrid');
  let currentFilter = 'all';
  let pinnedProject = null;

  function renderPortfolio() {
    portfolioGrid.dataset.activeFilter = currentFilter;
    const frag = document.createDocumentFragment();

    PROJECTS.forEach((p, idx) => {
      const cls = 'proj-card' + (p.layout ? ' ' + p.layout : '');
      const mediaBox = el('div', {
        className: 'proj-media media-shimmer--dark js-open-lb',
        role: 'button',
        tabindex: '0',
        'aria-label': 'View ' + p.title + ' full screen',
        dataset: { index: String(idx) }
      }, [
        buildResponsivePicture(p),
        el('div', { className: 'proj-badges' }, [
          el('span', { className: 'proj-cat-badge', textContent: p.catLabel }),
          el('span', { className: 'proj-ref-badge', textContent: p.ref })
        ]),
        el('span', { className: 'proj-zoom-hint' }, [createExpandSvg(), 'Inspect'])
      ]);

      const infoChildren = [
        el('h3', { textContent: p.title }),
        el('p', { className: 'proj-tags', textContent: p.specs.slice(0, 3).join(' · ') })
      ];
      if (p.layout === 'wide-span') {
        infoChildren.push(el('p', { className: 'proj-wide-summary', textContent: p.summary }));
      }
      infoChildren.push(
        el('div', { className: 'proj-actions' }, [
          el('div', { className: 'proj-range tabular' }, [
            el('small', { textContent: 'Guide range' }),
            p.range
          ]),
          el('button', {
            type: 'button',
            className: 'btn-quote-style js-quote-style',
            textContent: 'Quote This Style →',
            dataset: { index: String(idx) }
          })
        ])
      );

      const card = el('article', {
        className: cls,
        dataset: { cat: p.cat, ref: p.ref, index: String(idx) }
      }, [mediaBox, el('div', { className: 'proj-info' }, infoChildren)]);

      frag.appendChild(card);
    });

    portfolioGrid.replaceChildren(frag);
  }

  function applyFilter(cat) {
    currentFilter = cat;
    portfolioGrid.dataset.activeFilter = cat;
    document.querySelectorAll('.filter-btn').forEach(btn => {
      const isActive = btn.dataset.filter === cat;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
    portfolioGrid.querySelectorAll('.proj-card').forEach(card => {
      const match = cat === 'all' || card.dataset.cat === cat;
      card.classList.toggle('is-hidden', !match);
    });
  }

  function pinStyleToQuote(idx, scrollNow) {
    const p = PROJECTS[idx];
    if (!p) return;
    pinnedProject = p;
    document.getElementById('selectedRefLabel').textContent = p.ref + ' — ' + p.title;
    document.getElementById('selectedRefBanner').classList.add('show');
    const catSel = document.getElementById('qCategory');
    if (catSel) catSel.value = p.quoteCat;
    showToast('Attached ' + p.ref + ' to quote form');
    if (scrollNow) {
      document.getElementById('quote').scrollIntoView({ behavior: 'smooth' });
    }
  }

  document.getElementById('clearRefBtn').addEventListener('click', () => {
    pinnedProject = null;
    document.getElementById('selectedRefBanner').classList.remove('show');
  });

  /* ------------------------------------------------------------------------
     4. ACCESSIBLE MODAL MANAGER (Focus Trap + Return Focus + Scroll Lock)
     ------------------------------------------------------------------------ */
  let activeModal = null;
  let lastFocusedEl = null;

  function getFocusable(container) {
    return Array.from(container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(n => n.offsetParent !== null && !n.classList.contains('is-hidden'));
  }

  /* Lock the root scroller (html) as well as body: overflow on body alone
     makes body the sticky header's scroll container, so the header unsticks. */
  function setScrollLock(locked) {
    document.documentElement.classList.toggle('scroll-locked', locked);
    document.body.classList.toggle('scroll-locked', locked);
  }

  function openModal(modalEl, focusTarget) {
    if (activeModal && activeModal !== modalEl) {
      activeModal.classList.remove('open');
    } else if (!activeModal) {
      lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    activeModal = modalEl;
    modalEl.classList.add('open');
    setScrollLock(true);
    const target = focusTarget || getFocusable(modalEl)[0];
    if (target) setTimeout(() => target.focus(), 10);
  }

  function closeModal(modalEl) {
    if (!modalEl) return;
    modalEl.classList.remove('open');
    if (activeModal === modalEl) {
      activeModal = null;
      setScrollLock(false);
      if (lastFocusedEl && document.contains(lastFocusedEl)) {
        lastFocusedEl.focus();
      }
      lastFocusedEl = null;
    }
  }

  /* ------------------------------------------------------------------------
     5. LIGHTBOX MODAL (WebP Preload + Swipe + Keyboard)
     ------------------------------------------------------------------------ */
  const lbModal = document.getElementById('lightboxModal');
  const preloadedSet = new Set();
  let lbIndex = 0;
  let lbVisibleIndices = PROJECTS.map((_, i) => i);

  function preloadProjectImg(idx) {
    const p = PROJECTS[idx];
    if (!p || IMG_BANK) return;
    const url = fullImgUrl(p);
    if (preloadedSet.has(url)) return;
    preloadedSet.add(url);
    const im = new Image();
    im.decoding = 'async';
    im.src = url;
  }

  function openLightbox(idx) {
    if (!Number.isInteger(idx) || idx < 0 || idx >= PROJECTS.length) return;
    const matching = PROJECTS.map((p, i) => ({ p, i }))
      .filter(item => currentFilter === 'all' || item.p.cat === currentFilter)
      .map(item => item.i);
    lbVisibleIndices = matching.includes(idx) ? matching : PROJECTS.map((_, i) => i);
    lbIndex = idx;
    updateLightboxView();
    openModal(lbModal, document.getElementById('lbClose'));
  }

  function stepLightbox(dir) {
    const pos = lbVisibleIndices.indexOf(lbIndex);
    const nextPos = (pos + dir + lbVisibleIndices.length) % lbVisibleIndices.length;
    lbIndex = lbVisibleIndices[nextPos];
    updateLightboxView();
  }

  function updateLightboxView() {
    const p = PROJECTS[lbIndex];
    const pos = lbVisibleIndices.indexOf(lbIndex);
    const img = document.getElementById('lbImg');
    img.src = fullImgUrl(p);
    img.alt = p.alt;
    img.width = p.w;
    img.height = p.h;
    document.getElementById('lbCat').textContent = p.catLabel;
    document.getElementById('lbRef').textContent = p.ref;
    document.getElementById('lbCounter').textContent = (pos + 1) + ' / ' + lbVisibleIndices.length;
    document.getElementById('lbTitle').textContent = p.title;
    document.getElementById('lbDesc').textContent = p.summary;
    document.getElementById('lbPrice').textContent = p.range;

    const specsWrap = document.getElementById('lbSpecs');
    specsWrap.replaceChildren(...p.specs.map(s => el('span', { className: 'lb-spec-pill', textContent: s })));

    /* Silently preload next & previous full WebP images for instant navigation */
    if (lbVisibleIndices.length > 1) {
      preloadProjectImg(lbVisibleIndices[(pos + 1) % lbVisibleIndices.length]);
      preloadProjectImg(lbVisibleIndices[(pos - 1 + lbVisibleIndices.length) % lbVisibleIndices.length]);
    }
  }

  document.getElementById('lbClose').addEventListener('click', () => closeModal(lbModal));
  document.getElementById('lbPrev').addEventListener('click', () => stepLightbox(-1));
  document.getElementById('lbNext').addEventListener('click', () => stepLightbox(1));
  lbModal.addEventListener('click', e => { if (e.target === lbModal) closeModal(lbModal); });

  document.getElementById('lbQuoteBtn').addEventListener('click', () => {
    const chosen = lbIndex;
    closeModal(lbModal);
    pinStyleToQuote(chosen, true);
  });

  document.getElementById('lbWaBtn').addEventListener('click', () => {
    const p = PROJECTS[lbIndex];
    const msg = [
      'Hi ' + SITE_CONFIG.brandName + ' team,',
      'I would like a quote similar to design *' + p.ref + ' — ' + p.title + '* (' + p.catLabel + ').',
      'Website guide range shown: ' + p.range + '.',
      '',
      'My suburb/town:',
      'Approximate measurements:'
    ].join('\n');
    openWhatsAppFlow(msg);
  });

  /* Touch swipe inside lightbox */
  let touchStartX = 0;
  let touchStartY = 0;
  const lbMedia = document.querySelector('.lb-media');
  lbMedia.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].screenX;
    touchStartY = e.changedTouches[0].screenY;
  }, { passive: true });
  lbMedia.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    const dy = e.changedTouches[0].screenY - touchStartY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      stepLightbox(dx > 0 ? -1 : 1);
    }
  }, { passive: true });

  /* ------------------------------------------------------------------------
     6. INTERACTIVE 2026 NORTH WEST COST ESTIMATOR (Pure DOM)
     ------------------------------------------------------------------------ */
  const EST_MODELS = {
    kitchen: {
      label: 'Fitted Kitchen',
      lead: ['7–12 working days', '2–3 weeks', '3–4 weeks'],
      sizes: [
        { id: 'sm', name: 'Compact Straight', desc: '2.5m – 3.5m run', min: 15500, max: 28000 },
        { id: 'md', name: 'Standard L / U-Shape', desc: '4.0m – 5.5m run', min: 34000, max: 56000 },
        { id: 'lg', name: 'Large Open-Plan', desc: '6.0m+ tall walls', min: 58000, max: 96000 }
      ],
      finishes: [
        { id: 'mel', name: 'Melamine', desc: 'Durable & budget-smart', mult: 1.0 },
        { id: 'wrap', name: 'Matte Supawood', desc: 'Smooth modern wrap', mult: 1.24 },
        { id: 'gloss', name: 'High-Gloss Acrylic', desc: 'Mirror showroom finish', mult: 1.42 }
      ],
      addons: [
        { id: 'quartz', name: 'Quartz / Granite Tops', min: 9500, max: 24000, defaultOn: true },
        { id: 'island', name: 'Waterfall Fluted Island', min: 12000, max: 26000, defaultOn: false },
        { id: 'glass', name: 'Smoked-Glass LED Towers', min: 4500, max: 11500, defaultOn: true },
        { id: 'led', name: 'Under-Cabinet 3000K LED', min: 1800, max: 4200, defaultOn: false },
        { id: 'oven', name: 'Eye-Level Oven & Microwave Stack', min: 3200, max: 6500, defaultOn: false },
        { id: 'soft', name: 'Full Soft-Close Pack', min: 2200, max: 5200, defaultOn: true }
      ]
    },
    tv: {
      label: 'Fluted TV Wall Unit',
      lead: ['4–6 working days', '5–7 working days', '7–10 working days'],
      sizes: [
        { id: 'sm', name: 'Compact Wall', desc: '2.0m – 2.6m wide', min: 7500, max: 12000 },
        { id: 'md', name: 'Standard Lounge', desc: '2.8m – 3.8m wide', min: 12500, max: 19500 },
        { id: 'lg', name: 'Full Feature Wall', desc: '4.0m – 5.5m wide', min: 19000, max: 28500 }
      ],
      finishes: [
        { id: 'mel', name: 'Matte / Woodgrain', desc: 'Clean everyday finish', mult: 1.0 },
        { id: 'wrap', name: 'Matte Supawood', desc: 'Seamless painted look', mult: 1.16 },
        { id: 'gloss', name: 'High-Gloss Acrylic', desc: 'Reflective luxury fronts', mult: 1.28 }
      ],
      addons: [
        { id: 'slats', name: 'Vertical Fluted Wood Slats', min: 2800, max: 6800, defaultOn: true },
        { id: 'marble', name: 'Backlit Marble UV Panel', min: 2600, max: 5500, defaultOn: true },
        { id: 'towers', name: 'Twin Glass Display Towers', min: 4800, max: 9800, defaultOn: false },
        { id: 'led', name: 'Halo & Floor-Wash LED', min: 1500, max: 3500, defaultOn: true }
      ]
    },
    wardrobe: {
      label: 'Built-In Wardrobe (BIC)',
      lead: ['4–6 working days', '5–8 working days', '8–12 working days'],
      sizes: [
        { id: 'sm', name: 'Single Bedroom', desc: '1.8m – 2.4m wide', min: 7500, max: 12500 },
        { id: 'md', name: 'Main Wall / Large', desc: '2.8m – 3.8m wide', min: 13500, max: 22000 },
        { id: 'lg', name: 'Corner L-Shape / Walk-In', desc: '4.0m+ full height', min: 21500, max: 35000 }
      ],
      finishes: [
        { id: 'mel', name: 'Textured Melamine', desc: 'Best for bedrooms & res', mult: 1.0 },
        { id: 'wrap', name: 'Matte Wrap', desc: 'Refined architectural look', mult: 1.22 },
        { id: 'gloss', name: 'High-Gloss Grey/White', desc: 'Sleek shadow-line look', mult: 1.38 }
      ],
      addons: [
        { id: 'vanity', name: 'Matching Dressing Table + Mirror', min: 3800, max: 7500, defaultOn: true },
        { id: 'drawers', name: 'Extra Deep Drawer Bank', min: 1600, max: 3400, defaultOn: false },
        { id: 'led', name: 'Internal Sensor LED Strips', min: 1400, max: 3200, defaultOn: false },
        { id: 'soft', name: 'Soft-Close Hinges & Runners', min: 1200, max: 2800, defaultOn: true }
      ]
    },
    bar: {
      label: 'Wet Bar / Server Nook',
      lead: ['5–8 working days', '7–12 working days', '10–14 working days'],
      sizes: [
        { id: 'sm', name: 'Coffee / Server Nook', desc: '1.8m – 2.4m alcove', min: 12000, max: 20000 },
        { id: 'md', name: 'L-Shape Wet Bar', desc: '2.6m – 3.6m peninsula', min: 22000, max: 36000 },
        { id: 'lg', name: 'Entertainment Bar Wall', desc: '4.0m+ full feature', min: 36000, max: 58000 }
      ],
      finishes: [
        { id: 'mel', name: 'Melamine & Oak Grain', desc: 'Hard-wearing finish', mult: 1.0 },
        { id: 'wrap', name: 'Matte Wrap', desc: 'Contemporary texture', mult: 1.2 },
        { id: 'gloss', name: 'High-Gloss Acrylic', desc: 'Reflective bar shine', mult: 1.35 }
      ],
      addons: [
        { id: 'slats', name: 'Fluted Wall-to-Ceiling Slats', min: 4500, max: 10500, defaultOn: true },
        { id: 'quartz', name: 'Quartz / Granite Countertop', min: 5500, max: 13500, defaultOn: true },
        { id: 'glass', name: 'Smoked-Glass Display Doors + LED', min: 3800, max: 8500, defaultOn: true },
        { id: 'wine', name: 'Built-In Wine Rack', min: 1800, max: 3800, defaultOn: false }
      ]
    },
    furniture: {
      label: 'Custom Dining / Headboard',
      lead: ['5–8 working days', '7–12 working days', '10–14 working days'],
      sizes: [
        { id: 'sm', name: 'Headboard + 2 Pedestals', desc: 'Queen or King channel', min: 6500, max: 11500 },
        { id: 'md', name: '6-Seater Dining Suite', desc: 'Table + 6 tufted chairs', min: 13500, max: 21500 },
        { id: 'lg', name: '8-Seater Dining Suite', desc: 'Table + 8 tufted chairs', min: 17500, max: 28500 }
      ],
      finishes: [
        { id: 'std', name: 'Standard Velvet / Linen', desc: 'Wide choice of shades', mult: 1.0 },
        { id: 'dual', name: 'Two-Tone Jacquard Back', desc: 'Patterned rear panels', mult: 1.12 },
        { id: 'lux', name: 'Premium Wingback + Studs', desc: 'Nailhead & deep tufting', mult: 1.22 }
      ],
      addons: [
        { id: 'glass', name: 'Glass Inlay High-Gloss Table', min: 1800, max: 3600, defaultOn: false },
        { id: 'ring', name: 'Sculptural Ring Pedestal Base', min: 1500, max: 3200, defaultOn: false },
        { id: 'steel', name: 'Black Steel Pedestal Frames', min: 900, max: 1800, defaultOn: false }
      ]
    },
    ceiling: {
      label: 'Modern Ceiling',
      lead: ['2–4 working days', '3–6 working days', '5–8 working days'],
      sizes: [
        { id: 'sm', name: 'Single Room', desc: 'Up to 20 m²', min: 6500, max: 12000 },
        { id: 'md', name: 'Open-Plan / Lounge', desc: '20 – 45 m²', min: 12500, max: 24000 },
        { id: 'lg', name: 'Full Home / Office', desc: '45 m²+', min: 26000, max: 48000 }
      ],
      finishes: [
        { id: 'std', name: 'Standard Skimmed', desc: 'Clean flat ceiling', mult: 1.0 },
        { id: 'sus', name: 'Suspended / Shadow-Line', desc: 'Modern recessed look', mult: 1.18 },
        { id: 'led', name: 'Designer + LED Cove', desc: 'Feature ceiling with lighting', mult: 1.38 }
      ],
      addons: [
        { id: 'cove', name: 'Warm LED Cove Lighting', min: 2800, max: 6500, defaultOn: true },
        { id: 'cornice', name: 'Shadow-Line Cornice', min: 1500, max: 3800, defaultOn: true },
        { id: 'down', name: 'Recessed Downlights', min: 2200, max: 5500, defaultOn: false },
        { id: 'insul', name: 'Ceiling Insulation', min: 2500, max: 6000, defaultOn: false }
      ]
    },
    partition: {
      label: 'Partitioning / Drywalling',
      lead: ['2–4 working days', '4–7 working days', '7–12 working days'],
      sizes: [
        { id: 'sm', name: 'Single Wall / Divider', desc: 'Up to 10 m²', min: 5500, max: 10500 },
        { id: 'md', name: 'Office / Flat Layout', desc: '10 – 30 m²', min: 12000, max: 25000 },
        { id: 'lg', name: 'Full Commercial Fit-Out', desc: '30 m²+', min: 28000, max: 55000 }
      ],
      finishes: [
        { id: 'std', name: 'Standard Drywall', desc: 'Skimmed & painted', mult: 1.0 },
        { id: 'sound', name: 'Sound-Insulated', desc: 'Quieter rooms', mult: 1.2 },
        { id: 'glass', name: 'Glass-Fronted', desc: 'Aluminium & glass frames', mult: 1.45 }
      ],
      addons: [
        { id: 'door', name: 'Door & Frame', min: 2500, max: 5500, defaultOn: true },
        { id: 'glazing', name: 'Aluminium Glass Panels', min: 4200, max: 9800, defaultOn: false },
        { id: 'ceil', name: 'Matching Suspended Ceiling', min: 6500, max: 14000, defaultOn: false },
        { id: 'paint', name: 'Paint Finish', min: 1800, max: 4500, defaultOn: true }
      ]
    }
  };

  const estState = { type: 'wardrobe', sizeIdx: 1, finishIdx: 1, addons: new Set() };

  function zar(n) {
    const rounded = Math.round(n / 500) * 500;
    return 'R' + rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function initEstDefaults(type) {
    if (!Object.prototype.hasOwnProperty.call(EST_MODELS, type)) return;
    estState.type = type;
    estState.sizeIdx = 1;
    estState.finishIdx = (type === 'wardrobe' || type === 'ceiling' || type === 'partition') ? 1 : 2;
    estState.addons = new Set(EST_MODELS[type].addons.filter(a => a.defaultOn).map(a => a.id));
    renderEstimatorControls();
    computeEstimate();
  }

  function renderEstimatorControls() {
    const m = EST_MODELS[estState.type];
    document.querySelectorAll('#estTypeTabs .est-tab').forEach(btn => {
      const on = btn.dataset.type === estState.type;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });

    document.getElementById('estSizeGrid').replaceChildren(
      ...m.sizes.map((s, i) => el('button', {
        type: 'button',
        className: 'est-card' + (estState.sizeIdx === i ? ' active' : ''),
        'aria-pressed': String(estState.sizeIdx === i),
        dataset: { size: String(i) }
      }, [el('strong', { textContent: s.name }), el('span', { textContent: s.desc })]))
    );

    document.getElementById('estFinishGrid').replaceChildren(
      ...m.finishes.map((f, i) => el('button', {
        type: 'button',
        className: 'est-card' + (estState.finishIdx === i ? ' active' : ''),
        'aria-pressed': String(estState.finishIdx === i),
        dataset: { finish: String(i) }
      }, [el('strong', { textContent: f.name }), el('span', { textContent: f.desc })]))
    );

    document.getElementById('estAddonsGrid').replaceChildren(
      ...m.addons.map(a => {
        const checked = estState.addons.has(a.id);
        const cb = el('input', { type: 'checkbox', dataset: { addon: a.id } });
        cb.checked = checked;
        return el('label', { className: 'addon-toggle' + (checked ? ' checked' : '') }, [
          cb,
          el('span', null, [
            el('strong', { textContent: a.name }),
            el('small', { className: 'tabular', textContent: '+' + zar(a.min) + ' – ' + zar(a.max) })
          ])
        ]);
      })
    );
  }

  function getEstimatePayload() {
    const m = EST_MODELS[estState.type];
    const sz = m.sizes[estState.sizeIdx];
    const fn = m.finishes[estState.finishIdx];
    let min = sz.min * fn.mult;
    let max = sz.max * fn.mult;
    const chosenAddons = [];
    m.addons.forEach(a => {
      if (estState.addons.has(a.id)) {
        min += a.min;
        max += a.max;
        chosenAddons.push(a);
      }
    });
    const area = document.getElementById('estArea').value;
    const name = sanitizeText(document.getElementById('estName').value, 60, '');
    return { m, sz, fn, chosenAddons, min, max, area, name, lead: m.lead[estState.sizeIdx] };
  }

  function computeEstimate() {
    const { m, sz, fn, chosenAddons, min, max, area, lead } = getEstimatePayload();
    document.getElementById('estTotalRange').textContent = zar(min) + ' – ' + zar(max);
    document.getElementById('estLeadText').textContent = 'Est. build & install: ' + lead;

    const row = (label, val, extraClass) => el('li', null, [
      el('span', { textContent: label }),
      el('strong', { className: extraClass || '', textContent: val })
    ]);

    const items = [
      row('Project', m.label),
      row('Scope', sz.name + ' (' + sz.desc + ')'),
      row('Finish', fn.name),
      row('Base Build', zar(sz.min * fn.mult) + ' – ' + zar(sz.max * fn.mult), 'tabular')
    ];
    chosenAddons.forEach(a => {
      items.push(row('+ ' + a.name, zar(a.min) + ' – ' + zar(a.max), 'tabular'));
    });
    items.push(row('Site Visit', 'Confirmed on WhatsApp', ''));
    document.getElementById('estBreakdown').replaceChildren(...items);
  }

  document.getElementById('estTypeTabs').addEventListener('click', e => {
    const btn = e.target.closest('[data-type]');
    if (btn) initEstDefaults(btn.dataset.type);
  });
  document.getElementById('estSizeGrid').addEventListener('click', e => {
    const btn = e.target.closest('[data-size]');
    if (!btn) return;
    estState.sizeIdx = Number(btn.dataset.size);
    renderEstimatorControls();
    computeEstimate();
  });
  document.getElementById('estFinishGrid').addEventListener('click', e => {
    const btn = e.target.closest('[data-finish]');
    if (!btn) return;
    estState.finishIdx = Number(btn.dataset.finish);
    renderEstimatorControls();
    computeEstimate();
  });
  document.getElementById('estAddonsGrid').addEventListener('change', e => {
    const cb = e.target.closest('[data-addon]');
    if (!cb) return;
    if (cb.checked) estState.addons.add(cb.dataset.addon);
    else estState.addons.delete(cb.dataset.addon);
    cb.closest('.addon-toggle').classList.toggle('checked', cb.checked);
    computeEstimate();
  });
  document.getElementById('estArea').addEventListener('change', computeEstimate);

  function formatEstimateMessage() {
    const { m, sz, fn, chosenAddons, min, max, area, name } = getEstimatePayload();
    const lines = [
      'Hi ' + SITE_CONFIG.brandName + ' team,',
      'I used your website estimator and would like to book a measurement / formal quote:',
      '',
      '• Project: ' + m.label,
      '• Size: ' + sz.name + ' (' + sz.desc + ')',
      '• Finish: ' + fn.name,
      '• Upgrades: ' + (chosenAddons.length ? chosenAddons.map(a => a.name).join(', ') : 'Standard build'),
      '• Area: ' + area,
      '• Est. Guide Shown: ' + zar(min) + ' – ' + zar(max)
    ];
    if (name) lines.push('• Name: ' + name);
    lines.push('', 'Please let me know your next available slot for a site quote.');
    return lines.join('\n');
  }

  document.getElementById('btnSendEstimateWa').addEventListener('click', () => {
    openWhatsAppFlow(formatEstimateMessage());
  });

  document.getElementById('btnCopyEstToForm').addEventListener('click', () => {
    const { sz, fn, chosenAddons, min, max, area, name } = getEstimatePayload();
    if (name) document.getElementById('qName').value = name;
    document.getElementById('qSuburb').value = area.replace(/\s*\(Free Measure\)/g, '').replace(/\s*—\s*Free.*$/g, '');
    const mapCat = {
      kitchen: 'Fitted Kitchen / Island',
      tv: 'Fluted TV Wall Unit',
      wardrobe: 'Built-In Wardrobe (BIC)',
      bar: 'Wet Bar / Kitchenette',
      furniture: 'Dining Suite / Headboard'
    };
    document.getElementById('qCategory').value = mapCat[estState.type] || 'Fitted Kitchen / Island';
    document.getElementById('qNotes').value =
      'Estimator Spec: ' + sz.name + ' (' + sz.desc + '), ' + fn.name + '. ' +
      'Upgrades: ' + (chosenAddons.length ? chosenAddons.map(a => a.name).join(', ') : 'None') + '. ' +
      'Guide range shown: ' + zar(min) + ' – ' + zar(max) + '.';
    clearFieldError('qSuburb');
    showToast('Estimator summary copied into the quote form');
    document.getElementById('quote').scrollIntoView({ behavior: 'smooth' });
  });

  /* ------------------------------------------------------------------------
     7. WHATSAPP FLOW (Safe URL + Safe DOM Notice — Zero innerHTML XSS!)
     ------------------------------------------------------------------------ */
  const waModal = document.getElementById('waModal');
  const waLaunchBtn = document.getElementById('waLaunchBtn');
  let latestWaMessage = '';
  let latestWaUrl = '';

  function openWhatsAppFlow(message) {
    latestWaMessage = String(message || '').slice(0, 1800);
    const waNorm = normalizeSaPhone(SITE_CONFIG.whatsappRaw);
    document.getElementById('waPreviewText').textContent = latestWaMessage;

    const notice = document.getElementById('waSetupNotice');
    if (waNorm && /^\d{10,15}$/.test(waNorm)) {
      latestWaUrl = 'https://wa.me/' + waNorm + '?text=' + encodeURIComponent(latestWaMessage);
      waLaunchBtn.classList.remove('is-hidden');
      notice.replaceChildren(
        el('strong', { textContent: 'Connected: ' }),
        'Ready to send directly to ',
        el('strong', { textContent: formatSaDisplay(waNorm) }),
        ' via WhatsApp.'
      );
      window.open(latestWaUrl, '_blank', 'noopener,noreferrer');
    } else {
      latestWaUrl = '';
      waLaunchBtn.classList.add('is-hidden');
      notice.replaceChildren(
        el('strong', { textContent: 'Preview mode: ' }),
        'No live WhatsApp number is saved yet. Copy the formatted brief above, or tap ',
        el('strong', { textContent: 'Set Live Number' }),
        ' to connect ' + SITE_CONFIG.brandName + '\u2019s real WhatsApp.'
      );
    }
    openModal(waModal, document.getElementById('waCopyBtn'));
  }

  waLaunchBtn.addEventListener('click', () => {
    if (latestWaUrl && latestWaUrl.startsWith('https://wa.me/')) {
      window.open(latestWaUrl, '_blank', 'noopener,noreferrer');
    }
  });
  document.getElementById('waModalClose').addEventListener('click', () => closeModal(waModal));
  waModal.addEventListener('click', e => { if (e.target === waModal) closeModal(waModal); });
  document.getElementById('waCopyBtn').addEventListener('click', () => copyText(latestWaMessage, 'WhatsApp message copied!'));
  document.getElementById('waGoConfigBtn').addEventListener('click', () => openConfigModal());

  /* ------------------------------------------------------------------------
     8. QUOTE FORM VALIDATION + HONEYPOT + COOLDOWN
     ------------------------------------------------------------------------ */
  let lastSubmitTs = 0;

  function setFieldError(id, msg) {
    const input = document.getElementById(id);
    if (!input) return;
    const wrap = input.closest('.field');
    const err = wrap ? wrap.querySelector('.field-error') : null;
    if (wrap) wrap.classList.add('invalid');
    input.setAttribute('aria-invalid', 'true');
    if (err && msg) err.textContent = msg;
  }

  function clearFieldError(id) {
    const input = document.getElementById(id);
    if (!input) return;
    const wrap = input.closest('.field');
    if (wrap) wrap.classList.remove('invalid');
    input.removeAttribute('aria-invalid');
  }

  ['qName', 'qPhone', 'qSuburb'].forEach(id => {
    const node = document.getElementById(id);
    if (node) node.addEventListener('input', () => clearFieldError(id));
  });

  function buildFormBrief() {
    const name = sanitizeText(document.getElementById('qName').value, 80, '');
    const phone = sanitizeText(document.getElementById('qPhone').value, 24, '');
    const suburb = sanitizeText(document.getElementById('qSuburb').value, 80, '');
    const category = sanitizeText(document.getElementById('qCategory').value, 60, 'Custom Joinery');
    const timeline = sanitizeText(document.getElementById('qTimeline').value, 60, '');
    const notes = sanitizeMultiline(document.getElementById('qNotes').value, 600);

    const lines = [
      'Hi ' + SITE_CONFIG.brandName + ' team,',
      'New website quote enquiry:',
      '',
      '• Name: ' + (name || '(Not entered)'),
      '• Phone/WhatsApp: ' + (phone || '(Not entered)'),
      '• Suburb/Town: ' + (suburb || 'Mahikeng / North West'),
      '• Project: ' + category,
      '• Target Timeline: ' + timeline
    ];
    if (pinnedProject) {
      lines.push('• Reference Design: ' + pinnedProject.ref + ' — ' + pinnedProject.title);
    }
    if (notes) lines.push('• Measurements / Notes: ' + notes);
    lines.push('', 'Please confirm availability for a site measurement / quote.');
    return lines.join('\n');
  }

  document.getElementById('quoteForm').addEventListener('submit', e => {
    e.preventDefault();

    /* Silent honeypot spam check */
    const hp = document.getElementById('qCompanyHp');
    if (hp && hp.value.trim() !== '') {
      showToast('Thank you — submission received.');
      return;
    }

    /* Rate-limit accidental rapid double-submit */
    const now = Date.now();
    if (now - lastSubmitTs < 1800) return;

    const name = sanitizeText(document.getElementById('qName').value, 80, '');
    const phoneDigits = document.getElementById('qPhone').value.replace(/\D/g, '');
    const suburb = sanitizeText(document.getElementById('qSuburb').value, 80, '');

    let firstBad = null;
    if (name.length < 2) {
      setFieldError('qName', 'Please enter your name (at least 2 letters).');
      firstBad = firstBad || 'qName';
    } else clearFieldError('qName');

    if (phoneDigits.length < 9 || phoneDigits.length > 15) {
      setFieldError('qPhone', 'Please enter a valid 10-digit SA phone or WhatsApp number.');
      firstBad = firstBad || 'qPhone';
    } else clearFieldError('qPhone');

    if (suburb.length < 2) {
      setFieldError('qSuburb', 'Please enter your suburb or town (e.g. Golf View, Mahikeng).');
      firstBad = firstBad || 'qSuburb';
    } else clearFieldError('qSuburb');

    if (firstBad) {
      showToast('Please check the highlighted fields.');
      document.getElementById(firstBad).focus();
      return;
    }

    lastSubmitTs = now;
    openWhatsAppFlow(buildFormBrief());
  });

  document.getElementById('btnCopyBrief').addEventListener('click', () => {
    copyText(buildFormBrief(), 'Quote brief copied to clipboard!');
  });

  /* ------------------------------------------------------------------------
     9. QUICK CONTACT CUSTOMIZER & POPIA PRIVACY MODAL
     ------------------------------------------------------------------------ */
  const configModal = document.getElementById('configModal');
  const privacyModal = document.getElementById('privacyModal');

  function openConfigModal() {
    document.getElementById('cfgBrand').value = SITE_CONFIG.brandName;
    document.getElementById('cfgFounder').value = SITE_CONFIG.founderName;
    document.getElementById('cfgWhatsapp').value = SITE_CONFIG.whatsappRaw ? formatSaDisplay(SITE_CONFIG.whatsappRaw) : '';
    document.getElementById('cfgPhone').value = SITE_CONFIG.phoneDisplay === '0XX XXX XXXX' ? '' : SITE_CONFIG.phoneDisplay;
    document.getElementById('cfgEmail').value = SITE_CONFIG.email;
    document.getElementById('cfgAddress').value = SITE_CONFIG.address;
    openModal(configModal, document.getElementById('cfgBrand'));
  }

  document.getElementById('openConfigBtn').addEventListener('click', openConfigModal);
  document.getElementById('cfgClose').addEventListener('click', () => closeModal(configModal));
  configModal.addEventListener('click', e => { if (e.target === configModal) closeModal(configModal); });

  document.getElementById('cfgForm').addEventListener('submit', e => {
    e.preventDefault();
    const waInput = document.getElementById('cfgWhatsapp').value.trim();
    const emailInput = document.getElementById('cfgEmail').value.trim();
    if (waInput && !normalizeSaPhone(waInput)) {
      showToast('Enter a valid SA number, e.g. 078 123 4567.');
      document.getElementById('cfgWhatsapp').focus();
      return;
    }
    if (emailInput && !EMAIL_RE.test(emailInput)) {
      showToast('Enter a valid email address.');
      document.getElementById('cfgEmail').focus();
      return;
    }
    SITE_CONFIG = sanitizeConfig({
      brandName: document.getElementById('cfgBrand').value,
      founderName: document.getElementById('cfgFounder').value,
      whatsappRaw: waInput,
      phoneDisplay: document.getElementById('cfgPhone').value,
      email: emailInput,
      address: document.getElementById('cfgAddress').value
    });
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(SITE_CONFIG)); } catch (_) {}
    applySiteConfig();
    closeModal(configModal);
    showToast('Client contact details updated live!');
  });

  document.getElementById('cfgResetBtn').addEventListener('click', () => {
    SITE_CONFIG = { ...DEFAULT_CONFIG };
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    applySiteConfig();
    closeModal(configModal);
    showToast('Reset to default preview details.');
  });

  document.getElementById('privacyClose').addEventListener('click', () => closeModal(privacyModal));
  privacyModal.addEventListener('click', e => { if (e.target === privacyModal) closeModal(privacyModal); });

  /* ------------------------------------------------------------------------
     10. FAQ ACCORDION, MOBILE DRAWER, DELEGATION & HELPERS
     ------------------------------------------------------------------------ */
  document.getElementById('faqList').addEventListener('click', e => {
    const trigger = e.target.closest('.faq-trigger');
    if (!trigger) return;
    const item = trigger.closest('.faq-item');
    const wasOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach(elItem => {
      elItem.classList.remove('open');
      elItem.querySelector('.faq-trigger').setAttribute('aria-expanded', 'false');
    });
    if (!wasOpen) {
      item.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
    }
  });

  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  /* Keep the drawer anchored to the header's real bottom (the demo banner can push the header down) */
  function syncDrawerTop() {
    const header = document.getElementById('siteHeader');
    if (!header) return;
    mobileDrawer.style.top = Math.max(0, Math.round(header.getBoundingClientRect().bottom)) + 'px';
  }

  function setDrawer(open) {
    if (open) syncDrawerTop();
    mobileDrawer.classList.toggle('open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!activeModal) setScrollLock(open);
  }
  menuToggle.addEventListener('click', () => setDrawer(!mobileDrawer.classList.contains('open')));
  document.querySelectorAll('.js-close-drawer').forEach(node => {
    node.addEventListener('click', () => setDrawer(false));
  });

  /* Auto-close mobile drawer if viewport expands past breakpoint */
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1080 && mobileDrawer.classList.contains('open')) {
      setDrawer(false);
    } else if (mobileDrawer.classList.contains('open')) {
      syncDrawerTop();
    }
  }, { passive: true });

  /* Keep the open drawer glued to the header if the page is scrolled programmatically */
  window.addEventListener('scroll', () => {
    if (mobileDrawer.classList.contains('open')) syncDrawerTop();
  }, { passive: true });

  /* Intercept unset phone link cleanly (no inline onclick) */
  const phoneLinkEl = document.getElementById('phoneLink');
  if (phoneLinkEl) {
    phoneLinkEl.addEventListener('click', e => {
      if (phoneLinkEl.dataset.unset === '1') {
        e.preventDefault();
        showToast('Set a live phone number via "Customize Contact Details" in the footer.');
      }
    });
  }

  /* Global event delegation (zero inline onclick attributes anywhere!) */
  document.addEventListener('click', e => {
    const filterBtn = e.target.closest('.filter-btn');
    if (filterBtn) {
      applyFilter(filterBtn.dataset.filter);
      return;
    }
    const jumpFilter = e.target.closest('.js-jump-filter');
    if (jumpFilter) {
      e.preventDefault();
      applyFilter(jumpFilter.dataset.filter);
      document.getElementById('portfolio').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    const quoteStyle = e.target.closest('.js-quote-style');
    if (quoteStyle) {
      pinStyleToQuote(Number(quoteStyle.dataset.index), true);
      return;
    }
    const lbOpen = e.target.closest('.js-open-lb');
    if (lbOpen) {
      openLightbox(Number(lbOpen.dataset.index));
      return;
    }
    const openPrivacy = e.target.closest('.js-open-privacy');
    if (openPrivacy) {
      e.preventDefault();
      openModal(privacyModal, document.getElementById('privacyClose'));
      return;
    }
    const faqAsk = e.target.closest('.js-faq-wa');
    if (faqAsk) {
      openWhatsAppFlow(
        'Hi ' + SITE_CONFIG.founderName + ' / ' + SITE_CONFIG.brandName + ',\n' +
        'I have a quick question about a custom joinery project in Mahikeng / North West:\n'
      );
      return;
    }
    const waBtn = e.target.closest('.js-open-wa');
    if (waBtn) {
      const refLine = pinnedProject ? ('\nReference style: ' + pinnedProject.ref + ' — ' + pinnedProject.title + '.') : '';
      openWhatsAppFlow(
        'Hi ' + SITE_CONFIG.founderName + ' / ' + SITE_CONFIG.brandName + ',\n' +
        'I found your website and would like a free quote for a project in Mahikeng / North West.' + refLine + '\n\n' +
        'What I need (Kitchen / TV Unit / Wardrobe / Dining): \nMy suburb / town: '
      );
    }
  });

  /* Keyboard navigation & modal focus trap */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (activeModal) closeModal(activeModal);
      else if (mobileDrawer.classList.contains('open')) setDrawer(false);
      return;
    }
    if (activeModal && e.key === 'Tab') {
      const focusables = getFocusable(activeModal);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (activeModal === lbModal) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target instanceof HTMLElement && e.target.classList.contains('js-open-lb')) {
      e.preventDefault();
      openLightbox(Number(e.target.dataset.index));
    }
  });

  /* Header shadow on scroll */
  const siteHeader = document.getElementById('siteHeader');
  window.addEventListener('scroll', () => {
    siteHeader.classList.toggle('scrolled', window.scrollY > 18);
  }, { passive: true });

  /* Toast & Clipboard */
  let toastTimer = null;
  function showToast(text) {
    const node = document.getElementById('toast');
    node.textContent = String(text || '');
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 2900);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(() => showToast(okMsg)).catch(() => fallbackCopy(text, okMsg));
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'hp-field';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(okMsg);
    } catch (_) {
      showToast('Please select and copy the text manually.');
    }
    document.body.removeChild(ta);
  }

  /* Demo concept notice (delete together with the #demoBanner block in index.html) */
  (function initDemoBanner() {
    const banner = document.getElementById('demoBanner');
    const closeBtn = document.getElementById('demoBannerClose');
    if (banner && closeBtn) closeBtn.addEventListener('click', () => banner.remove());
  })();

  /* Boot */
  document.getElementById('yearNow').textContent = String(new Date().getFullYear());
  hydrateOfflineImages();
  applySiteConfig();
  renderPortfolio();
  bindStaticFadeImages();
  initEstDefaults('wardrobe');
})();
