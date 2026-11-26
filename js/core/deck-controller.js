/* ==========================================================================
   js/core/deck-controller.js
   Shared Keyboard & Slide Deck Controller for both:
     - index.html   (presentation/*.js sections)
     - attacks.html (attacks/*.js scenarios)
   ========================================================================== */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('stage-25d');
    const registry = window.RPLRegistry;
    if (!canvas || !window.RPLScene25D || !registry || !registry.steps.length) return;

    const steps = registry.steps;
    const sim = new window.RPLScene25D(canvas);

    const signalKey = document.getElementById('signal-key');
    const stageBanner = document.getElementById('stage-banner');
    const stageBannerTag = document.getElementById('stage-banner-tag');
    const stageBannerTitle = document.getElementById('stage-banner-title');
    const stageBannerText = document.getElementById('stage-banner-text');
    const slideStage = document.getElementById('slide-stage');
    const slideCard = document.getElementById('slide-card');

    const stepBadge = document.getElementById('step-badge');
    const dockCaption = document.getElementById('dock-caption');
    const nextActionLabel = document.getElementById('next-action-label');
    const nextKbd = document.getElementById('next-kbd');
    const btnPrev = document.getElementById('btn-prev');
    const btnReplay = document.getElementById('btn-replay');
    const btnToggleSlide = document.getElementById('btn-toggle-slide');
    const toggleSlideLabel = document.getElementById('toggle-slide-label');
    const btnNext = document.getElementById('btn-next');
    const btnGoAttacks = document.getElementById('btn-go-attacks');
    const timelineDots = document.getElementById('timeline-dots');
    const scenarioJumpBtns = document.querySelectorAll('[data-jump-step]');

    let currentIdx = 0;
    let slideTextHidden = false;

    function syncSlideVisibilityUI(isSplitStep) {
      if (!isSplitStep) {
        document.body.classList.remove('slide-hidden');
        btnToggleSlide.classList.add('hidden');
        return;
      }
      btnToggleSlide.classList.remove('hidden');
      document.body.classList.toggle('slide-hidden', slideTextHidden);
      btnToggleSlide.classList.toggle('active-show', slideTextHidden);
      toggleSlideLabel.textContent = slideTextHidden ? 'Show Text' : 'Hide Text';
      slideStage.setAttribute('aria-hidden', String(slideTextHidden));
      sim.setSlidePanelHidden(slideTextHidden);
    }

    function toggleSlideText() {
      const step = steps[currentIdx];
      if (!step || step.act !== 2) return;
      slideTextHidden = !slideTextHidden;
      syncSlideVisibilityUI(true);
    }

    // Build clickable timeline segments
    steps.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'tl-dot';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Jump to step ${idx + 1}`);
      dot.addEventListener('click', () => goToStep(idx));
      timelineDots.appendChild(dot);
    });

    function renderSlideHTML(slide, actionName) {
      if (!slide) return '';

      let html = `
        <div class="slide-enter">
          <div class="slide-kicker-row">
            <span class="slide-pill ${slide.pillClass}">${slide.pillText}</span>
            <div class="slide-kicker-actions">
              <button type="button" class="replay-chip" data-replay-action="${actionName}">
                Replay 2.5D &#8635;
              </button>
              <button type="button" class="replay-chip" data-hide-slide="true" title="Hide slide text and center 2.5D view (H)">
                Hide Text (H)
              </button>
            </div>
          </div>
          <h2>${slide.title}</h2>
      `;

      if (slide.quote) {
        html += `<blockquote class="slide-voice-quote" style="border-left-color: ${slide.quoteColor || '#38BDF8'}">${slide.quote}</blockquote>`;
      }

      if (slide.lead) {
        html += `<p class="slide-lead">${slide.lead}</p>`;
      }

      if (slide.points && slide.points.length) {
        html += `<div class="slide-points">`;
        for (const pt of slide.points) {
          html += `
            <div class="point-row">
              <strong>${pt.title}</strong>
              <span>${pt.body}</span>
            </div>
          `;
        }
        html += `</div>`;
      }

      if (slide.fields && slide.fields.length) {
        html += `<div class="slide-fields">`;
        for (const f of slide.fields) {
          html += `<div class="field-tag"><small>${f.sub}</small><b>${f.val}</b></div>`;
        }
        html += `</div>`;
      }

      if (slide.trickleBar) {
        html += `
          <div class="trickle-strip" aria-label="Trickle interval doubling vs reset">
            <span class="ts-step">0.5s</span>
            <span class="ts-arrow">&rarr;</span>
            <span class="ts-step">2s</span>
            <span class="ts-arrow">&rarr;</span>
            <span class="ts-step">16s</span>
            <span class="ts-arrow">&rarr;</span>
            <span class="ts-step">64s Sleep</span>
            <span class="ts-reset">DIS! &rarr; Reset 0.5s</span>
          </div>
        `;
      }

      if (slide.hashChainBar) {
        html += `
          <div class="trickle-strip" aria-label="VeRA one-way hash chain verification">
            <span class="ts-step">h2</span>
            <span class="ts-arrow">&rarr;H&rarr;</span>
            <span class="ts-step">h1 (v2)</span>
            <span class="ts-arrow">&rarr;H&rarr;</span>
            <span class="ts-step">h0 (v1)</span>
            <span class="ts-reset">H⁻¹ Impossible</span>
          </div>
        `;
      }

      if (slide.leashBar) {
        html += `
          <div class="trickle-strip" aria-label="Packet leash time-of-flight and distance check">
            <span class="ts-step">Root (t0)</span>
            <span class="ts-arrow">&rarr;Tunnel&rarr;</span>
            <span class="ts-step">Δt = 18ms</span>
            <span class="ts-reset">&gt; 2ms Leash ✗</span>
          </div>
        `;
      }

      if (slide.sybilBar) {
        html += `
          <div class="trickle-strip" aria-label="Sybil physical radio and hardware key verification">
            <span class="ts-step">Ghost #1..#3</span>
            <span class="ts-arrow">&rarr;</span>
            <span class="ts-step">RSSI -54dBm</span>
            <span class="ts-reset">1 Radio = 1 ID ✓</span>
          </div>
        `;
      }

      if (slide.daoQuotaBar) {
        html += `
          <div class="trickle-strip" aria-label="Per-child DAO quota and rate limit protection">
            <span class="ts-step">M: 50 DAOs</span>
            <span class="ts-arrow">&rarr;</span>
            <span class="ts-step">Quota ≤ 2/Child</span>
            <span class="ts-reset">SRAM 3/32 Safe ✓</span>
          </div>
        `;
      }

      if (slide.summaryTiles && slide.summaryTiles.length) {
        html += `<div class="summary-grid">`;
        for (const tile of slide.summaryTiles) {
          html += `
            <button type="button" class="summary-tile" data-demo-action="${tile.demo}">
              <div class="st-head">
                <strong style="color: ${tile.color}">${tile.code}</strong>
                <span class="st-play">Play &#9654;</span>
              </div>
              <p>${tile.desc}</p>
            </button>
          `;
        }
        html += `</div>`;
      }

      if (slide.resourcesList && slide.resourcesList.length) {
        html += `<div class="resources-grid">`;
        for (const item of slide.resourcesList) {
          const spanClass = item.fullWidth ? ' resource-card-wide' : '';
          let linksHtml = '';
          if (item.links && item.links.length) {
            linksHtml = `<div class="rc-links">` + item.links.map(
              (lk) => `<a href="${lk.url}" target="_blank" rel="noopener noreferrer" class="rc-link-pill">${lk.label} &#8599;</a>`
            ).join('') + `</div>`;
          }
          html += `
            <article class="resource-card${spanClass}">
              <div class="rc-head">
                <span class="rc-attack" style="color: ${item.color}">
                  <b class="rc-num">${item.num}</b> ${item.attack}
                </span>
                ${linksHtml}
              </div>
              <p class="rc-cite">${item.citation}</p>
              ${item.note ? `<p class="rc-sub">${item.note}</p>` : ''}
            </article>
          `;
        }
        html += `</div>`;
      }

      html += `</div>`;
      return html;
    }

    function bindSlideButtons() {
      const replayBtn = slideCard.querySelector('[data-replay-action]');
      if (replayBtn) {
        replayBtn.addEventListener('click', () => sim.runPresentationAction(replayBtn.dataset.replayAction));
      }

      const hideBtn = slideCard.querySelector('[data-hide-slide]');
      if (hideBtn) {
        hideBtn.addEventListener('click', toggleSlideText);
      }

      slideCard.querySelectorAll('[data-demo-action]').forEach((tile) => {
        tile.addEventListener('click', () => sim.runPresentationAction(tile.dataset.demoAction));
      });
    }

    function goToStep(idx) {
      currentIdx = Math.max(0, Math.min(steps.length - 1, idx));
      const step = steps[currentIdx];

      const isSplit = step.act === 2;
      if (!isSplit) {
        slideTextHidden = false;
        sim.setSlidePanelHidden(false);
      }
      document.body.classList.toggle('split-mode', isSplit);
      document.body.classList.toggle('wide-slide-mode', Boolean(isSplit && step.wideSlide));

      if (isSplit && step.slide) {
        slideCard.innerHTML = renderSlideHTML(step.slide, step.action);
        bindSlideButtons();
      }

      sim.runPresentationAction(step.action);
      syncSlideVisibilityUI(isSplit);

      signalKey.classList.toggle('hidden', !step.showKey);
      if (stageBanner) {
        if (step.banner) {
          stageBannerTag.textContent = step.banner.tag;
          stageBannerTitle.textContent = step.banner.title;
          stageBannerText.textContent = step.banner.text;
          stageBanner.classList.toggle('banner-defense', step.banner.kind === 'defense');
          stageBanner.classList.remove('hidden');
        } else {
          stageBanner.classList.add('hidden');
        }
      }

      if (scenarioJumpBtns.length && step.scenario) {
        scenarioJumpBtns.forEach((b, sIdx) => b.classList.toggle('active', step.scenario === sIdx + 1));
      }

      const isLastStep = currentIdx === steps.length - 1;
      const numStr = String(currentIdx + 1).padStart(2, '0');
      const totStr = String(steps.length).padStart(2, '0');
      stepBadge.textContent = `${numStr} / ${totStr}`;
      dockCaption.innerHTML = step.caption;
      btnPrev.disabled = currentIdx === 0;

      if (btnGoAttacks && isLastStep) {
        nextActionLabel.textContent = 'Restart';
        if (nextKbd) nextKbd.classList.add('hidden');
        btnNext.classList.add('secondary-mode');
        btnGoAttacks.classList.remove('hidden');
      } else {
        nextActionLabel.textContent = step.nextLabel;
        if (nextKbd) nextKbd.classList.remove('hidden');
        btnNext.classList.remove('secondary-mode');
        if (btnGoAttacks) btnGoAttacks.classList.add('hidden');
      }

      timelineDots.querySelectorAll('.tl-dot').forEach((d, i) => {
        d.className = `tl-dot ${i === currentIdx ? 'active' : i < currentIdx ? 'done' : ''}`;
        d.setAttribute('aria-selected', String(i === currentIdx));
      });
    }

    function advanceNext() {
      if (currentIdx < steps.length - 1) {
        goToStep(currentIdx + 1);
      } else if (btnGoAttacks) {
        window.location.href = btnGoAttacks.getAttribute('href');
      } else {
        goToStep(0);
      }
    }

    function goBack() {
      if (currentIdx > 0) goToStep(currentIdx - 1);
    }

    function replayCurrent() {
      const step = steps[currentIdx];
      if (step) sim.runPresentationAction(step.action);
    }

    scenarioJumpBtns.forEach((b) => {
      b.addEventListener('click', () => {
        b.blur();
        goToStep(parseInt(b.dataset.jumpStep, 10) || 0);
      });
    });

    btnNext.addEventListener('click', () => {
      btnNext.blur();
      if (currentIdx === steps.length - 1 && btnGoAttacks) goToStep(0);
      else advanceNext();
    });
    btnPrev.addEventListener('click', () => { btnPrev.blur(); goBack(); });
    btnReplay.addEventListener('click', () => { btnReplay.blur(); replayCurrent(); });
    btnToggleSlide.addEventListener('click', () => { btnToggleSlide.blur(); toggleSlideText(); });

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        advanceNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'Backspace' || e.key === 'PageUp') {
        e.preventDefault();
        goBack();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        replayCurrent();
      } else if (e.key === 'h' || e.key === 'H') {
        e.preventDefault();
        toggleSlideText();
      }
    });

    goToStep(0);
  });
})();
