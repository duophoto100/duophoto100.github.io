/* =========================================================
   DUO_STUDIO — main.js
   - Header scroll state / mobile menu / active nav
   - Portfolio filter + lightbox
   - Packages tab switching
   - Inquiry form: mailto / sms / clipboard copy / phone / DM
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     SITE CONFIG — 연락처·링크·폼 엔드포인트는 여기서만 바꾸면 됩니다.
     --------------------------------------------------------- */
  var CONFIG = {
    email: 'duophoto100@gmail.com',
    phoneDisplay: '010-5497-7140',
    phoneE164: '+821054977140',
    instagramSnap: 'duo_snapshots',
    instagramWedding: 'duo_wedding_',
    blog: 'https://blog.naver.com/duo_photo',
    linktree: 'http://linktr.ee/duo_photo_100',

    /* 추후 Formspree / 자체 서버 연동 시 아래에 엔드포인트 URL을 넣으면
       "문의 내용 정리하기" 제출 시 JSON으로 함께 전송됩니다.
       예) formEndpoint: 'https://formspree.io/f/xxxxxxxx'
       비어 있으면 메일 앱(mailto) · 문자(sms) · 복사 방식만 사용합니다. */
    formEndpoint: ''
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------------------------------------------------------
     Header scroll state
     --------------------------------------------------------- */
  var header = $('#siteHeader');
  function onScrollHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  }
  onScrollHeader();
  window.addEventListener('scroll', onScrollHeader, { passive: true });

  /* ---------------------------------------------------------
     Mobile menu
     --------------------------------------------------------- */
  var menuToggle = $('#menuToggle');
  var mobileMenu = $('#mobileMenu');

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mobileMenu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    document.body.classList.toggle('no-scroll', open);
  }
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', mobileMenu).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
        setMenu(false);
        menuToggle.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 899 && document.body.classList.contains('menu-open')) setMenu(false);
    });
  }

  /* ---------------------------------------------------------
     Active nav highlight
     --------------------------------------------------------- */
  var navLinks = $$('.nav-link');
  var navSections = ['portfolio', 'packages', 'reserve'].map(function (id) { return document.getElementById(id); }).filter(Boolean);

  function updateActiveNav() {
    var pos = window.scrollY + window.innerHeight * 0.35;
    var current = '';
    navSections.forEach(function (sec) {
      if (pos >= sec.offsetTop) current = sec.id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      current = 'contact';
    }
    navLinks.forEach(function (a) {
      var isActive = a.getAttribute('href') === '#' + current;
      a.classList.toggle('is-active', isActive);
      if (isActive) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  updateActiveNav();
  window.addEventListener('scroll', updateActiveNav, { passive: true });
  window.addEventListener('resize', updateActiveNav);

  /* ---------------------------------------------------------
     Reveal on scroll
     --------------------------------------------------------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && revealEls.length) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------------------------------------------------------
     Portfolio filter
     --------------------------------------------------------- */
  var filterBtns = $$('.filter-btn');
  var galleryItems = $$('.gallery .gallery-item[data-category]');
  var galleryEl = $('#gallery');
  var moreCard = $('.gallery-more');
  var emptyBlocks = $$('.filter-empty');

  function applyFilter(filter) {
    var hasAny = false;

    filterBtns.forEach(function (btn) {
      var active = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    galleryItems.forEach(function (item) {
      var show = filter === 'all' || item.dataset.category === filter;
      item.hidden = !show;
      if (show) hasAny = true;
    });

    if (moreCard) moreCard.hidden = filter !== 'all';
    if (galleryEl) galleryEl.hidden = !hasAny;

    emptyBlocks.forEach(function (block) {
      block.hidden = !(!hasAny && block.dataset.empty === filter);
    });
  }

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyFilter(btn.dataset.filter);
    });
  });

  /* ---------------------------------------------------------
     Lightbox
     --------------------------------------------------------- */
  var lightbox = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCaption = $('#lbCaption');
  var lbIndex = $('#lbIndex');
  var lbClose = $('#lbClose');
  var lbPrev = $('#lbPrev');
  var lbNext = $('#lbNext');
  var lbList = [];
  var lbPos = 0;
  var lbLastFocus = null;
  var touchStartX = null;
  var touchStartY = null;

  function visibleGalleryItems() {
    return galleryItems.filter(function (item) { return !item.hidden; });
  }

  function renderLightbox() {
    if (!lbList.length) return;
    var item = lbList[lbPos];
    var img = $('img', item);
    if (!img) return;
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt || '';
    lbCaption.textContent = item.dataset.caption || img.alt || '';
    lbIndex.textContent = pad2(lbPos + 1) + ' / ' + pad2(lbList.length);
  }

  function openLightbox(item) {
    if (!lightbox) return;
    lbList = visibleGalleryItems();
    lbPos = lbList.indexOf(item);
    if (lbPos < 0) return;
    lbLastFocus = document.activeElement;
    renderLightbox();
    lightbox.hidden = false;
    document.body.classList.add('no-scroll');
    lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove('no-scroll');
    if (lbLastFocus && typeof lbLastFocus.focus === 'function') lbLastFocus.focus();
  }

  function stepLightbox(dir) {
    if (!lbList.length) return;
    lbPos = (lbPos + dir + lbList.length) % lbList.length;
    renderLightbox();
  }

  galleryItems.forEach(function (item) {
    var btn = $('.gallery-btn', item);
    if (!btn) return;
    btn.addEventListener('click', function () { openLightbox(item); });
  });

  if (lightbox) {
    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', function () { stepLightbox(-1); });
    lbNext.addEventListener('click', function () { stepLightbox(1); });

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') { closeLightbox(); return; }
      if (e.key === 'ArrowLeft') { stepLightbox(-1); return; }
      if (e.key === 'ArrowRight') { stepLightbox(1); return; }
      if (e.key === 'Tab') {
        var focusables = [lbClose, lbPrev, lbNext];
        var idx = focusables.indexOf(document.activeElement);
        e.preventDefault();
        var nextIdx = e.shiftKey ? (idx <= 0 ? focusables.length - 1 : idx - 1) : (idx === -1 || idx === focusables.length - 1 ? 0 : idx + 1);
        focusables[nextIdx].focus();
      }
    });

    lightbox.addEventListener('touchstart', function (e) {
      if (!e.changedTouches || !e.changedTouches.length) return;
      touchStartX = e.changedTouches[0].clientX;
      touchStartY = e.changedTouches[0].clientY;
    }, { passive: true });

    lightbox.addEventListener('touchend', function (e) {
      if (touchStartX === null || !e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
        stepLightbox(dx < 0 ? 1 : -1);
      }
      touchStartX = null;
      touchStartY = null;
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     Packages — category tabs
     --------------------------------------------------------- */
  var pkgTabs = $$('.pkg-tab');
  var pkgPanels = $$('.pkg-panel');
  var pkgTabsBar = $('.pkg-tabs');

  function scrollTabIntoView(tab) {
    if (!pkgTabsBar) return;
    if (pkgTabsBar.scrollWidth <= pkgTabsBar.clientWidth + 1) return; // 데스크톱 세로 레일은 스크롤 없음
    var r = tab.getBoundingClientRect();
    var rr = pkgTabsBar.getBoundingClientRect();
    if (r.left < rr.left) pkgTabsBar.scrollLeft -= (rr.left - r.left) + 16;
    else if (r.right > rr.right) pkgTabsBar.scrollLeft += (r.right - rr.right) + 16;
  }

  function activateTab(panelId) {
    var found = false;
    pkgTabs.forEach(function (tab) {
      var selected = tab.dataset.tab === panelId;
      if (selected) found = true;
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
      tab.tabIndex = selected ? 0 : -1;
      if (selected) scrollTabIntoView(tab);
    });
    if (!found) return;
    pkgPanels.forEach(function (panel) {
      panel.hidden = panel.id !== panelId;
    });
  }

  pkgTabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { activateTab(tab.dataset.tab); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = pkgTabs[(i + 1) % pkgTabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = pkgTabs[(i - 1 + pkgTabs.length) % pkgTabs.length];
      else if (e.key === 'Home') next = pkgTabs[0];
      else if (e.key === 'End') next = pkgTabs[pkgTabs.length - 1];
      if (next) {
        e.preventDefault();
        activateTab(next.dataset.tab);
        next.focus();
      }
    });
  });

  if (pkgTabs.length) activateTab(pkgTabs[0].dataset.tab);

  /* ---------------------------------------------------------
     Inquiry form
     --------------------------------------------------------- */
  var form = $('#inquiryForm');
  var typeSelect = $('#fType');
  var priceLink = $('#priceLink');
  var resultBox = $('#inquiryResult');
  var previewEl = $('#inquiryPreview');
  var toastEl = $('#toast');
  var toastTimer = null;
  var lastMessage = '';

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2600);
  }

  // 촬영 종류 선택 → 해당 가격표 탭으로 바로가기 링크 표시
  function syncPriceLink() {
    if (!typeSelect || !priceLink) return;
    var opt = typeSelect.options[typeSelect.selectedIndex];
    var tabId = opt ? opt.getAttribute('data-tab') : '';
    if (tabId) {
      priceLink.dataset.tab = tabId;
      priceLink.classList.add('is-visible');
    } else {
      priceLink.classList.remove('is-visible');
      priceLink.dataset.tab = '';
    }
  }
  if (typeSelect) {
    typeSelect.addEventListener('change', function () {
      syncPriceLink();
      clearError(typeSelect);
    });
  }
  if (priceLink) {
    priceLink.addEventListener('click', function () {
      var tabId = priceLink.dataset.tab;
      if (!tabId) return;
      activateTab(tabId);
      var pkgSection = document.getElementById('packages');
      if (pkgSection) pkgSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function fieldOf(el) { return el.closest('.field'); }
  function setError(el, message) {
    var field = fieldOf(el);
    if (!field) return;
    field.classList.add('is-invalid');
    var err = $('.field-error', field);
    if (err && message) err.textContent = message;
    el.setAttribute('aria-invalid', 'true');
  }
  function clearError(el) {
    var field = fieldOf(el);
    if (!field) return;
    field.classList.remove('is-invalid');
    el.removeAttribute('aria-invalid');
  }

  function validate() {
    var ok = true;
    var firstInvalid = null;
    var name = $('#fName');
    var phone = $('#fPhone');

    clearError(name); clearError(phone); clearError(typeSelect);

    if (!name.value.trim()) {
      setError(name, '이름을 입력해 주세요.');
      ok = false; firstInvalid = firstInvalid || name;
    }
    var digits = phone.value.replace(/[^0-9]/g, '');
    if (!phone.value.trim()) {
      setError(phone, '연락처를 입력해 주세요.');
      ok = false; firstInvalid = firstInvalid || phone;
    } else if (digits.length < 9) {
      setError(phone, '연락처를 정확히 입력해 주세요. (예: 010-0000-0000)');
      ok = false; firstInvalid = firstInvalid || phone;
    }
    if (!typeSelect.value) {
      setError(typeSelect, '촬영 종류를 선택해 주세요.');
      ok = false; firstInvalid = firstInvalid || typeSelect;
    }
    if (firstInvalid) firstInvalid.focus();
    return ok;
  }

  function buildMessage(data) {
    return [
      '[DUO_STUDIO 촬영 문의]',
      '이름: ' + data.name,
      '연락처: ' + data.phone,
      '촬영 종류: ' + data.type,
      '희망 날짜: ' + (data.date || '미정'),
      '희망 장소: ' + (data.place || '미정'),
      '인원: ' + (data.people ? data.people + '명' : '미정'),
      '요청사항: ' + (data.memo || '없음')
    ].join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (err) { reject(err); }
    });
  }

  if (form) {
    // 입력 시 에러 표시 해제
    $$('input, select, textarea', form).forEach(function (el) {
      el.addEventListener('input', function () { clearError(el); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) return;

      var data = {
        name: $('#fName').value.trim(),
        phone: $('#fPhone').value.trim(),
        type: typeSelect.value,
        date: $('#fDate').value,
        place: $('#fPlace').value.trim(),
        people: $('#fPeople').value.trim(),
        memo: $('#fMemo').value.trim()
      };

      var message = buildMessage(data);
      lastMessage = message;

      var subject = '[DUO_STUDIO 촬영 문의] ' + data.name + ' · ' + data.type;
      var mailHref = 'mailto:' + CONFIG.email +
        '?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(message);
      var smsHref = 'sms:' + CONFIG.phoneE164 + '?body=' + encodeURIComponent(message);

      var mailLink = $('#mailLink');
      var smsLink = $('#smsLink');
      if (mailLink) mailLink.setAttribute('href', mailHref);
      if (smsLink) smsLink.setAttribute('href', smsHref);

      previewEl.textContent = message;
      resultBox.classList.add('is-open');

      // 추후 백엔드(Formspree 등) 연동 — formEndpoint가 있을 때만 전송
      if (CONFIG.formEndpoint) {
        fetch(CONFIG.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data)
        }).catch(function () { /* 전송 실패해도 mailto/sms/복사 경로는 그대로 사용 가능 */ });
      }

      // 결과 영역이 화면에 보이도록 부드럽게 이동
      if (typeof resultBox.scrollIntoView === 'function') {
        resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      var copyBtn = $('#copyBtn');
      if (copyBtn) {
        copyBtn.textContent = '내용 복사';
      }
    });
  }

  var copyBtn = $('#copyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      if (!lastMessage) return;
      copyText(lastMessage).then(function () {
        showToast('문의 내용이 복사되었습니다. 문자·인스타 DM·메일에 붙여넣어 주세요.');
        copyBtn.textContent = '복사됨 ✓';
        setTimeout(function () { copyBtn.textContent = '내용 복사'; }, 2200);
      }).catch(function () {
        showToast('복사가 어렵습니다. 미리보기 내용을 길게 눌러 복사해 주세요.');
      });
    });
  }

  // 연도 표기
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
