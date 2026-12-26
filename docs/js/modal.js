/**
 * Composant Modale AstroHub
 * Usage : AstroHubModal.open({ icon, title, subtitle, content, accent, href, ctaLabel })
 */
const AstroHubModal = (() => {
  let backdrop = null;
  let els = {};

  function ensureDOM() {
    if (backdrop) return;

    backdrop = document.createElement("div");
    backdrop.className = "astro-modal-backdrop";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-hidden", "true");

    backdrop.innerHTML = `
      <div class="astro-modal" role="document">
        <div class="astro-modal-handle" aria-hidden="true"></div>
        <header class="astro-modal-header">
          <div class="astro-modal-title-group">
            <div class="astro-modal-icon" id="astro-modal-icon">✨</div>
            <div>
              <h2 class="astro-modal-title" id="astro-modal-title"></h2>
              <p class="astro-modal-subtitle" id="astro-modal-subtitle"></p>
            </div>
          </div>
          <button type="button" class="astro-modal-close" aria-label="Fermer la fenêtre">×</button>
        </header>
        <div class="astro-modal-body" id="astro-modal-body"></div>
        <footer class="astro-modal-footer">
          <button type="button" class="astro-modal-btn" id="astro-modal-cancel">Fermer</button>
          <a href="#" class="astro-modal-btn astro-modal-btn-primary" id="astro-modal-cta">Ouvrir →</a>
        </footer>
      </div>
    `;

    document.body.appendChild(backdrop);

    els = {
      modal: backdrop.querySelector(".astro-modal"),
      icon: backdrop.querySelector("#astro-modal-icon"),
      title: backdrop.querySelector("#astro-modal-title"),
      subtitle: backdrop.querySelector("#astro-modal-subtitle"),
      body: backdrop.querySelector("#astro-modal-body"),
      closeBtn: backdrop.querySelector(".astro-modal-close"),
      cancelBtn: backdrop.querySelector("#astro-modal-cancel"),
      cta: backdrop.querySelector("#astro-modal-cta")
    };

    // Fermeture via boutons, fond ou touche Échap
    els.closeBtn.addEventListener("click", close);
    els.cancelBtn.addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && backdrop.classList.contains("is-open")) close();
    });
  }

  function open({
    icon = "✨",
    title = "",
    subtitle = "",
    content = "",
    accent = "#ffd166",
    href = "",
    ctaLabel = "Ouvrir la page →"
  } = {}) {
    ensureDOM();

    els.modal.style.setProperty("--modal-accent", accent);
    els.icon.textContent = icon;
    els.title.textContent = title;
    els.subtitle.textContent = subtitle;
    els.subtitle.style.display = subtitle ? "block" : "none";
    els.body.innerHTML = content;

    if (href) {
      els.cta.href = href;
      els.cta.textContent = ctaLabel;
      els.cta.style.display = "inline-flex";
    } else {
      els.cta.style.display = "none";
    }

    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    els.closeBtn.focus();
  }

  function close() {
    if (!backdrop) return;
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  /**
   * Branche automatiquement tous les éléments portant [data-modal-trigger]
   */
  function bindTriggers(itemsMap = {}) {
    document.querySelectorAll("[data-modal-trigger]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.modalTrigger;
        if (itemsMap[key]) open(itemsMap[key]);
      });
    });
  }

  return { open, close, bindTriggers };
})();

window.AstroHubModal = AstroHubModal;
