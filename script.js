/**
 * Andreana Kennel — CMS Content Loader, Contacts & Photo Lightbox
 *
 * Контент, контакты и фотографии хранятся в content/site.json.
 * Номер телефона используется только в ссылке WhatsApp и не отображается на странице.
 */

function resolveAssetPath(basePath, value) {
  if (!value) return '';
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:')) return value;
  return basePath + value.replace(/^\/+/, '');
}

function applyContacts(contacts, prefillText) {
  if (!contacts) return;
  const digits = String(contacts.whatsappNumber || '').replace(/\D/g, '');
  if (digits.length >= 7) {
    const query = prefillText ? `?text=${encodeURIComponent(prefillText)}` : '';
    const waUrl = `https://wa.me/${digits}${query}`;
    document.querySelectorAll('[data-contact="whatsapp"]').forEach((link) => {
      link.setAttribute('href', waUrl);
      link.setAttribute('target', '_blank');
    });
  }

  const fbLink = document.querySelector('[data-contact="facebook"]');
  if (fbLink && contacts.facebookUrl) {
    fbLink.setAttribute('href', contacts.facebookUrl);
    fbLink.hidden = false;
  }

  const igLink = document.querySelector('[data-contact="instagram"]');
  if (igLink) {
    if (contacts.instagramUrl) {
      igLink.setAttribute('href', contacts.instagramUrl);
      igLink.hidden = false;
    } else {
      igLink.hidden = true;
    }
  }
}

function applyCmsContent(data) {
  const lang = document.documentElement.lang || 'he';
  const basePath = document.documentElement.dataset.base || '';
  const localized = data[lang];

  if (localized) {
    if (localized.title) document.title = localized.title;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && localized.description) {
      metaDesc.setAttribute('content', localized.description);
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (localized[key]) el.textContent = localized[key];
    });

    document.querySelectorAll('[data-i18n-alt]').forEach((img) => {
      const key = img.getAttribute('data-i18n-alt');
      if (localized[key]) img.setAttribute('alt', localized[key]);
    });
  }

  if (data.images) {
    document.querySelectorAll('[data-cms-img]').forEach((img) => {
      const key = img.getAttribute('data-cms-img');
      if (data.images[key]) {
        const nextSrc = resolveAssetPath(basePath, data.images[key]);
        if (img.getAttribute('src') !== nextSrc) {
          img.setAttribute('src', nextSrc);
        }
      }
    });
  }

  applyContacts(data.contacts, localized ? localized.whatsappPrefill : '');
}

async function loadCmsData() {
  const basePath = document.documentElement.dataset.base || '';
  try {
    const response = await fetch(`${basePath}content/site.json`, { cache: 'no-cache' });
    if (!response.ok) return;
    const data = await response.json();
    applyCmsContent(data);
  } catch (_) {
    // Graceful fallback: static HTML already contains full localized content & links
  }
}

function initLightbox() {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  const triggers = Array.from(document.querySelectorAll('.photo-trigger'));

  if (!lightbox || !lightboxImg || triggers.length === 0) return;

  let activeIndex = 0;
  let lastFocused = null;

  function showImage(index) {
    activeIndex = (index + triggers.length) % triggers.length;
    const sourceImg = triggers[activeIndex].querySelector('img');
    if (!sourceImg) return;
    lightboxImg.src = sourceImg.src;
    lightboxImg.alt = sourceImg.alt;
  }

  function openLightbox(index) {
    lastFocused = document.activeElement;
    showImage(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  triggers.forEach((btn, idx) => {
    btn.addEventListener('click', () => openLightbox(idx));
  });

  closeBtn.addEventListener('click', closeLightbox);
  prevBtn.addEventListener('click', () => showImage(activeIndex - 1));
  nextBtn.addEventListener('click', () => showImage(activeIndex + 1));

  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', (event) => {
    if (lightbox.hidden) return;
    if (event.key === 'Escape') closeLightbox();
    if (event.key === 'ArrowLeft') showImage(activeIndex - 1);
    if (event.key === 'ArrowRight') showImage(activeIndex + 1);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  initLightbox();
  loadCmsData();
});
