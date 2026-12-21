// WORKING LOGIN — do not replace with an extra page or email-only form.
// Admin: login from mayday_panel_get_admin_login (default Mayday) + admin password.
// Owner: email + account password on the same form.
// No overlay. Do not reset the input while the user is typing.
// Owner/Admin panel password gate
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

  function showLogin() {
    if (document.getElementById("mayday-login-modal")) return;
    const modal = document.createElement("div");
    modal.id = "mayday-login-modal";
    modal.innerHTML = `
      <div class="mayday-login-backdrop"></div>
      <div class="mayday-login-box">
        <h3>Вход в панель</h3>
        <input type="password" id="mayday-login-pw" placeholder="Пароль" autocomplete="current-password">
        <div class="mayday-login-actions">
          <button type="button" id="mayday-login-btn">Войти</button>
          <button type="button" id="mayday-login-cancel">Отмена</button>
        </div>
        <button type="button" id="mayday-login-forgot" style="margin-top:8px;background:none;border:0;color:#666;cursor:pointer">Забыли пароль?</button>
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
        if (role === "owner" || role === "admin") {
          setRole(role);
          close();
          renderControls();
        } else if (role === "locked") {
          msg.style.color = "#c00";
          msg.textContent = "Вход заблокирован";
          btn.disabled = false;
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
    
    const forgot = modal.querySelector("#mayday-login-forgot");
    if (forgot) forgot.onclick = async () => {
      const email = prompt("Почта владельца:");
      if (!email) return;
      const neu = prompt("Новый супер-пароль:");
      if (!neu) return;
      try {
        const ok = await rpc("mayday_panel_reset_owner_password", {
          p_email: email.trim(),
          p_new_password: neu
        });
        alert(ok ? "Пароль восстановлен. Войдите новым." : "Почта не совпадает");
      } catch (e) { alert("Ошибка: " + e.message); }
    };
    modal.querySelector("#mayday-login-pw").onkeydown = (e) => {
      if (e.key === "Enter") modal.querySelector("#mayday-login-btn").click();
    };
  }

  function renderControls() {
    const role = getRole();
    let bar = document.getElementById("mayday-panel-bar");
    if (!role) {
      if (bar) bar.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "mayday-panel-bar";
      document.body.appendChild(bar);
    }
    if (role === "owner") {
      bar.innerHTML = `
        <span>Владелец</span>
        <button type="button" id="md-editor">Редактор сайта</button>
        <button type="button" id="md-change-login">Сменить логин админа</button>
        <button type="button" id="md-change-admin">Сменить пароль админа</button>
        <button type="button" id="md-change-owner">Сменить супер-пароль</button>
        <button type="button" id="md-change-email">Сменить почту владельца</button>
        <button type="button" id="md-logout">Выйти</button>
      `;
      
    bar.querySelector("#md-editor").onclick = () => { window.open(location.pathname + "?page=admin", "_blank", "noopener"); };
    bar.querySelector("#md-change-login").onclick = async () => {
      const cur = prompt("Супер-пароль:");
      if (!cur) return;
      const neu = prompt("Новый логин админа:");
      if (!neu) return;
      try {
        const ok = await rpc("mayday_panel_set_admin_login", {
          p_owner_password: cur,
          p_new_login: neu.trim()
        });
        alert(ok ? "Логин изменён на " + neu.trim() : "Неверный супер-пароль");
      } catch (e) { alert("Ошибка: " + e.message); }
    };
    bar.querySelector("#md-change-admin").onclick = async () => {
        const cur = prompt("Текущий супер-пароль:");
        if (!cur) return;
        const neu = prompt("Новый пароль админа:");
        if (!neu) return;
        try {
          const ok = await rpc("mayday_panel_set_admin_password", {
            p_owner_password: cur,
            p_new_admin_password: neu
          });
          alert(ok ? "Пароль админа изменён" : "Неверный супер-пароль");
        } catch (e) { alert("Ошибка: " + e.message); }
      };
      
    bar.querySelector("#md-change-email").onclick = async () => {
      const cur = prompt("Супер-пароль:");
      if (!cur) return;
      const neu = prompt("Новая почта владельца:");
      if (!neu) return;
      try {
        const ok = await rpc("mayday_panel_set_owner_email", {
          p_owner_password: cur,
          p_new_email: neu.trim()
        });
        alert(ok ? "Почта изменена на " + neu.trim() : "Неверный супер-пароль");
      } catch (e) { alert("Ошибка: " + e.message); }
    };
    bar.querySelector("#md-change-owner").onclick = async () => {
        const cur = prompt("Текущий супер-пароль:");
        if (!cur) return;
        const neu = prompt("Новый супер-пароль:");
        if (!neu) return;
        try {
          const ok = await rpc("mayday_panel_set_owner_password", {
            p_current_owner_password: cur,
            p_new_owner_password: neu
          });
          if (ok) {
            alert("Супер-пароль изменён. Войди заново.");
            setRole(null);
            bar.remove();
          } else {
            alert("Неверный текущий супер-пароль");
          }
        } catch (e) { alert("Ошибка: " + e.message); }
      };
    } else {
      bar.innerHTML = `<span>Админ</span><button type="button" id="md-logout">Выйти</button>`;
    }
    const logout = bar.querySelector("#md-logout");
    if (logout) logout.onclick = () => { setRole(null); bar.remove(); };
  }

  function hookFooterLink() {
    const onEditor = location.search.includes("page=admin");
    const candidates = Array.from(document.querySelectorAll("a, button, span"));
    for (const el of candidates) {
      const t = (el.textContent || "").trim();
      if (!/^Панель владельца/i.test(t)) continue;
      if (!onEditor) {
        el.style.setProperty("display", "none", "important");
        continue;
      }
      el.style.removeProperty("display");
      if (!el.dataset.panelHooked) {
        el.dataset.panelHooked = "1";
        el.style.cursor = "pointer";
        el.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (getRole()) renderControls();
          else showLogin();
        });
      }
    }
    const oldBtn = document.getElementById("mayday-panel-login-btn");
    if (oldBtn) oldBtn.remove();
  }

  
  
  
  function setupEditorLogin() {
    if (!location.search.includes("page=admin")) return;
    const form = document.querySelector("form");
    const loginInput = form && form.querySelector('input[type="email"], input[type="text"]');
    const pwInput = form && form.querySelector('input[type="password"]');
    if (!form || !loginInput || !pwInput) return;
    form.noValidate = true;
    const typing = document.activeElement === loginInput || document.activeElement === pwInput;
    if (!typing && loginInput.type !== "text") loginInput.type = "text";
    if (!loginInput.dataset.mdDir) {
      loginInput.placeholder = "Логин";
      loginInput.dir = "ltr";
      loginInput.style.direction = "ltr";
      loginInput.style.textAlign = "left";
      loginInput.setAttribute("dir", "ltr");
      loginInput.dataset.mdDir = "1";
      form.querySelectorAll("label").forEach(l => {
        l.childNodes.forEach(n => {
          if (n.nodeType === 3 && /почт/i.test(n.textContent)) n.textContent = "Логин";
        });
      });
    }
    if (form.dataset.mdReady) return;
    form.dataset.mdReady = "1";
    form.addEventListener("submit", async (e) => {
      const login = loginInput.value.trim();
      const password = pwInput.value;
      if (!login || !password) return;
      e.preventDefault();
      e.stopPropagation();
      let msg = form.querySelector("#md-inline-msg");
      if (!msg) {
        msg = document.createElement("div");
        msg.id = "md-inline-msg";
        msg.style.marginTop = "12px";
        msg.style.fontSize = "16px";
        msg.style.fontWeight = "600";
        form.appendChild(msg);
      }
      msg.style.color = "#666";
      msg.textContent = "Проверка...";
      try {
        const role = await rpc("mayday_panel_login", { p_password: password });
        if (role === "locked") {
          msg.style.color = "#c00";
          msg.textContent = "Вход заблокирован на час";
          return;
        }
        let expected = "Mayday";
        try { expected = String(await rpc("mayday_panel_get_admin_login", {}) || "Mayday"); } catch (err) {}
        const isEmail = login.includes("@");
        const loginOk = !isEmail && login.toLowerCase() === expected.trim().toLowerCase();
        if (role === "owner" || (role === "admin" && loginOk)) {
          // success path continues below
        } else {
          if (role === "admin") await rpc("mayday_panel_login", { p_password: "___bad___" });
          let left = null;
          try { left = await rpc("mayday_panel_attempts", {}); } catch (err) {}
          const n = Number(left);
          msg.style.color = "#c00";
          if (n >= 5) msg.textContent = "Вход заблокирован на час";
          else if (Number.isFinite(n)) msg.textContent = "Неверный логин или пароль. Осталось попыток: " + (5 - n);
          else msg.textContent = "Неверный логин или пароль";
          return;
        }
        const res = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
          method: "POST",
          headers: { apikey: ANON_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({ email: login.includes("@") && role !== "owner" ? login : "mayday@mayday.local", password: login.includes("@") && role !== "owner" ? password : "MaydayAdmin2026" })
        });
        const data = await res.json();
        if (!data.access_token) { msg.style.color = "#c00"; msg.textContent = "Не удалось войти"; return; }
        const key = "sb-" + SUPABASE_URL.split("//")[1].split(".")[0] + "-auth-token";
        localStorage.setItem(key, JSON.stringify({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          expires_at: Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
          expires_in: data.expires_in,
          token_type: "bearer",
          user: data.user
        }));
        location.reload();
      } catch (err) {
        msg.style.color = "#c00";
        msg.textContent = "Ошибка входа";
      }
    }, true);
  }


  function hideSignup() {
    document.querySelectorAll("button, a").forEach(el => {
      const t = (el.textContent || "").trim();
      if (/создать учётн/i.test(t) || /sign up/i.test(t)) el.style.display = "none";
    });
  }

function init() {
    if (location.search.includes("page=admin")) document.documentElement.classList.add("mayday-editor");
    hideSignup();
    setupEditorLogin();
    
    
    
    hookFooterLink();
    if (getRole()) renderControls();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    setTimeout(init, 200);
  }
  const obs = new MutationObserver(() => { hookFooterLink(); setupEditorLogin(); hideSignup(); });
  obs.observe(document.body, { childList: true, subtree: true });
  setInterval(() => { setupEditorLogin(); hideSignup(); }, 1500);
})();
