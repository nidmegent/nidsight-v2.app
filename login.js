
/* ==========================================
   NIDSIGHT 2.0
   LOGIN CONTROLLER
   VERSION 0.1.0
========================================== */

"use strict";

const AUTH_BACKEND =
  "https://nidsight-auth.lgs-esportsgames.workers.dev";

const loginForm =
  document.getElementById("loginForm");

const memberId =
  document.getElementById("memberId");

const password =
  document.getElementById("password");

const togglePassword =
  document.getElementById("togglePassword");

const discordLogin =
  document.getElementById("discordLogin");

const loginMessage =
  document.getElementById("loginMessage");

/* ==========================================
   PASSWORD VISIBILITY
========================================== */

togglePassword.addEventListener("click", () => {

  const isHidden = password.type === "password";

  password.type = isHidden ? "text" : "password";

  togglePassword.setAttribute(
    "aria-pressed",
    String(isHidden)
  );

  togglePassword.setAttribute(
    "aria-label",
    isHidden
      ? "パスワードを非表示"
      : "パスワードを表示"
  );

});

/* ==========================================
   MEMBER ID LOGIN
   SETUP MODE
========================================== */

loginForm.addEventListener("submit", (event) => {

  event.preventDefault();

  const id = memberId.value.trim();

  if (!id || !password.value) {

    showMessage(
      "メンバーIDとパスワードを入力してください。"
    );

    return;

  }

  showMessage(
    "現在、メンバーID認証は準備中です。"
    + "認証システムの構築完了後に利用できます。"
  );

});

/* ==========================================
   DISCORD AUTHENTICATION
========================================== */

discordLogin.addEventListener("click", () => {

  window.location.assign(
    `${AUTH_BACKEND}/auth/discord`
  );

});

/* ==========================================
   MESSAGE CONTROL
========================================== */

function showMessage(message) {

  loginMessage.textContent = message;

  loginMessage.hidden = false;

}

function clearMessage() {

  loginMessage.textContent = "";

  loginMessage.hidden = true;

}

memberId.addEventListener("input", clearMessage);

password.addEventListener("input", clearMessage);
