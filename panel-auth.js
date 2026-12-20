// Owner panel + site editor password gate
(function () {
  const SUPABASE_URL = "https://uxrdbkdvlxvfpqhpwqnz.supabase.co";
  const ANON_KEY = "sb_publishable_REEIJ0K1LPvBwZ_tu-9w7Q_sBQENfmx";

  async function rpc(name, body) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, {
        method: "POST",
        headers: {
          "apikey": ANON_KEY,
          "Authorization": "Bearer " + ANON_KEY,
          "Content-Type": "application/json",
          "Prefer": "return=representation"
        },
        body: JSON.stringify(body || {}),
        signal: ctrl.signal
      });
      clearTimeout(timer);
      const text = await res.text();
      if (!res.ok) throw new Error(res.status + " " + text.slice(0, 200));
      try { return JSON.parse(text); } catch (e) { return text; }
    } catch (e) {
      clearTimeout(timer);
      if (e.name === "AbortError") throw new Error("Таймаут запроса (12с)");
      throw e;
    }
  }

  function getRole() {
    try { return sessionStorage.getItem("mayday-panel-role"); } catch (e) { return null; }
  }
  function setRole(role) {
    try {
      if (role) sessionStorage.setItem("mayday-panel-role", role);
      else sessionStorage.removeItem("mayday-panel-role");
    } catch (e) {}
  }

  function showLogin(opts) {
    opts = opts || {};
    if (document.getElementById("mayday-login-modal")) return;
    const modal = document.createElement("div");
    modal.id = "mayday-login-modal";
    modal.innerHTML = `
      <div class="mayday-login-backdrop"></div>
      <div class="mayday-login-box">
        <h3>${opts.title || "Вход"}</h3>
        <input type="password" id="mayday-login-pw" placeholder="${opts.placeholder || "Пароль"}" autocomplete="current-password">
        <div class="mayday-login-actions">
          <button type="button" id="mayday-login-btn">Войти</button>
          <button type="button" id="mayday-login-cancel">Отмена</button>
        </div>
        <div id="mayday-login-msg"></div>
      </div>
    `;
    document.body.appendChild(modal);

    const close = () => modal.remove();
    modal.querySelector(".mayday-login-backdrop").onclick = close;
    modal.querySelector("#mayday-login-cancel").onclick = close;

    modal.querySelector("#mayday-login-btn").onclick = async () => {
      const pw = modal.querySelector("#mayday-login-pw").value;
      const msg = modal.querySelector("#mayday-login-msg");
      const btn = modal.querySelector("#mayday-login-btn");
      if (!pw) { msg.textContent = "Введите пароль"; return; }
      btn.disabled = true;
      msg.textContent = "Проверка...";
      msg.style.color = "#666";
      try {
        const role = await rpc("mayday_panel_login", { p_password: pw });
        if (role === "locked") {
          msg.style.color = "#c00";
          msg.textContent = "Вход заблокирован";
          btn.disabled = false;
          return;
        }
        if (opts.ownerOnly && role !== "owner") {
          msg.style.color = "#c00";
          msg.textContent = role === "admin" ? "Неверный пароль" : "Неверный пароль";
          btn.disabled = false;
          return;
        }
        if (role === "owner" || role === "admin") {
          setRole(role);
          close();
          if (opts.onSuccess) opts.onSuccess(role);
        } else {
          msg.style.color = "#c00";
          msg.textContent = "Неверный пароль";
          btn.disabled = false;
        }
      } catch (e) {
        msg.style.color = "#c00";
        msg.textContent = "Ошибка: " + (e.message || e);
        btn.disabled = false;
      }
    };
    modal.querySelector("#mayday-login-pw").onkeydown = (e) => {
      if (e.key === "Enter") modal.querySelector("#mayday-login-btn").click();
    };
  }

  function renderOwnerPanel() {
    if (getRole() !== "owner") return;
    let bar = document.getElementById("mayday-panel-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "mayday-panel-bar";
      document.body.appendChild(bar);
    }
    bar.innerHTML = `
      <span>Панель владельца</span>
      <button type="button" id="md-change-login">Сменить логин админа</button>
      <button type="button" id="md-change-admin">Сменить пароль админа</button>
      <button type="button" id="md-change-owner">Сменить пароль владельца</button>
      <button type="button" id="md-logout">Выйти</button>
    `;
    
    bar.querySelector("#md-change-login").onclick = async () => {
      const cur = prompt("Пароль владельца:");
      if (!cur) return;
      const neu = prompt("Новый логин админа (любое слово или цифры):");
      if (!neu) return;
      try {
        const ok = await rpc("mayday_panel_set_admin_login", {
          p_owner_password: cur,
          p_new_login: neu.trim()
        });
        alert(ok ? "Логин изменён на " + neu.trim() : "Неверный пароль");
      } catch (e) { alert("Ошибка: " + e.message); }
    };
    bar.querySelector("#md-change-admin").onclick = async () => {
      const cur = prompt("Пароль владельца:");
      if (!cur) return;
      const neu = prompt("Новый пароль админа:");
      if (!neu) return;
      try {
        const ok = await rpc("mayday_panel_set_admin_password", {
          p_owner_password: cur,
          p_new_admin_password: neu
        });
        alert(ok ? "Пароль админа изменён" : "Неверный пароль");
      } catch (e) { alert("Ошибка: " + e.message); }
    };
    bar.querySelector("#md-change-owner").onclick = async () => {
      const cur = prompt("Текущий пароль владельца:");
      if (!cur) return;
      const neu = prompt("Новый пароль владельца:");
      if (!neu) return;
      try {
        const ok = await rpc("mayday_panel_set_owner_password", {
          p_current_owner_password: cur,
          p_new_owner_password: neu
        });
        if (ok) {
          alert("Пароль изменён. Войдите заново.");
          setRole(null);
          bar.remove();
        } else alert("Неверный пароль");
      } catch (e) { alert("Ошибка: " + e.message); }
    };
    bar.querySelector("#md-logout").onclick = () => { setRole(null); bar.remove(); };
  }

  function hookFooterLink() {
    const candidates = Array.from(document.querySelectorAll("a, button, span"));
    for (const el of candidates) {
      const t = (el.textContent || "").trim();
      if (/^Панель владельца$/i.test(t) && !el.dataset.panelHooked) {
        el.dataset.panelHooked = "1";
        el.style.cursor = "pointer";
        el.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (getRole() === "owner") {
            renderOwnerPanel();
          } else {
            showLogin({
              title: "Панель владельца",
              ownerOnly: true,
              onSuccess: () => renderOwnerPanel()
            });
          }
        });
      }
    }
  }

  
  
  
  function setupMaydayLogin() {
    if (!location.search.includes("page=admin")) return;
    const emailInput = document.querySelector('input[type="email"], input[autocomplete="username"], input[name="email"]');
    const form = document.querySelector("form");
    if (!emailInput || !form || emailInput.dataset.maydayReady) return;
    emailInput.dataset.maydayReady = "1";
    emailInput.type = "text";
    emailInput.placeholder = "Mayday";
    emailInput.autocomplete = "username";
    const label = emailInput.closest("label");
    if (label) {
      const textNode = Array.from(label.childNodes).find(n => n.nodeType === 3 || (n.tagName !== "INPUT"));
      // replace visible label text
      label.childNodes.forEach(n => {
        if (n.nodeType === 3 && n.textContent.trim()) n.textContent = "Логин";
      });
      const spans = label.querySelectorAll("span, div");
      spans.forEach(s => {
        if (/почт/i.test(s.textContent)) s.textContent = "Логин";
      });
    }
    // broader label fix
    document.querySelectorAll("label").forEach(l => {
      if (/электронная почта/i.test(l.textContent) && l.querySelector("input")) {
        l.childNodes.forEach(n => {
          if (n.nodeType === 3) n.textContent = n.textContent.replace(/Электронная почта/i, "Логин");
        });
      }
    });
    form.addEventListener("submit", () => {
      const v = emailInput.value.trim();
      if (v.toLowerCase() === "mayday") {
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
        setter.call(emailInput, "mayday@mayday.local");
        emailInput.dispatchEvent(new Event("input", { bubbles: true }));
        emailInput.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }, true);
  }


  
  
  
  
  function fixEditorForm() {
    if (!location.search.includes("page=admin")) return;
    document.querySelectorAll("form").forEach(form => {
      form.noValidate = true;
      form.setAttribute("novalidate", "novalidate");
    });
    document.querySelectorAll("input").forEach(input => {
      if (input.type === "password") return;
      input.type = "text";
      input.removeAttribute("pattern");
      input.removeAttribute("required");
      input.setCustomValidity("");
      if (!input.placeholder || /почт|email/i.test(input.placeholder)) input.placeholder = "Логин";
    });
    document.querySelectorAll("label").forEach(l => {
      l.childNodes.forEach(n => {
        if (n.nodeType === 3 && /почт/i.test(n.textContent)) {
          n.textContent = n.textContent.replace(/Электронная почта/ig, "Логин");
        }
      });
    });
  }


  function hookEditorAuth() {
    if (!location.search.includes("page=admin")) return;
    const form = document.querySelector("form");
    if (!form || form.dataset.mdAuth) return;
    form.dataset.mdAuth = "1";
    form.addEventListener("submit", async (e) => {
      const inputs = form.querySelectorAll("input");
      const login = (inputs[0]?.value || "").trim();
      const pw = inputs[1]?.value || "";
      if (!login || !pw) return;
      e.preventDefault();
      e.stopPropagation();
      let msg = form.querySelector("#md-auth-msg");
      if (!msg) {
        msg = document.createElement("div");
        msg.id = "md-auth-msg";
        msg.style.marginTop = "10px";
        msg.style.fontSize = "14px";
        form.appendChild(msg);
      }
      msg.style.color = "#666";
      msg.textContent = "Проверка...";
      try {
        const role = await rpc("mayday_panel_login", { p_password: pw });
        if (role === "locked") {
          msg.style.color = "#c00";
          msg.textContent = "Вход заблокирован";
          return;
        }
        if (role === "owner") {
          msg.style.color = "#080";
          msg.textContent = "Вход выполнен";
          sessionStorage.setItem("mayday-panel-role", "owner");
          return;
        }
        if (role === "admin") {
          let expected = "Mayday";
          try { expected = String(await rpc("mayday_panel_get_admin_login", {}) || "Mayday"); } catch (err) {}
          if (login.toLowerCase() !== String(expected).trim().toLowerCase()) {
            msg.style.color = "#c00";
            msg.textContent = "Неверный логин";
            return;
          }
          msg.style.color = "#080";
          msg.textContent = "Вход выполнен";
          sessionStorage.setItem("mayday-panel-role", "admin");
          return;
        }
        msg.style.color = "#c00";
        msg.textContent = "Неверный пароль";
      } catch (err) {
        msg.style.color = "#c00";
        msg.textContent = "Ошибка: " + (err.message || err);
      }
    }, true);
  }

function init() {
    hookEditorAuth();
    lockPublicSignup();
    fixEditorForm();
    
    
    hookFooterLink();
    
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    setTimeout(init, 200);
  }
  new MutationObserver(() => {
    hookFooterLink();
    fixEditorForm();
    lockPublicSignup();
    hookEditorAuth();
  }).observe(document.body, { childList: true, subtree: true });
  setInterval(() => { fixEditorForm(); lockPublicSignup(); }, 500);
})();
