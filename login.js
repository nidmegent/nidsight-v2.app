
/* =========================================
   NIDSIGHT 2.0
   AUTHENTICATION SYSTEM
   VERSION 0.4.1
========================================= */

import { auth, db } from "./firebase-config.js";

import {
  signInWithEmailAndPassword,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

import {
  doc,
  getDocFromServer
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";


/* =========================================
   CONFIGURATION
========================================= */

const CONFIG = {

  memberLoginUrl:
    "https://nidsight-auth.lgs-esportsgames.workers.dev/auth/member/login",

  discordAuthUrl:
    "https://nidsight-auth.lgs-esportsgames.workers.dev/auth/discord",

  allowedRoles: [
    "OWNER",
    "ADMIN",
    "MEMBER"
  ]

};


/* =========================================
   DOM ELEMENTS
========================================= */

const loginForm =
  document.getElementById("loginForm");

const memberIdInput =
  document.getElementById("memberId");

const passwordInput =
  document.getElementById("password");

const togglePassword =
  document.getElementById("togglePassword");

const rememberMe =
  document.getElementById("rememberMe");

const loginMessage =
  document.getElementById("loginMessage");

const loginButton =
  document.querySelector(".login-button");

const discordLogin =
  document.getElementById("discordLogin");

const originalButtonHTML =
  loginButton.innerHTML;

let isLoggingIn = false;


/* =========================================
   LOGIN MESSAGE
========================================= */

function showMessage(message, type = "error") {

  loginMessage.textContent = message;

  loginMessage.classList.remove(
    "error",
    "success",
    "info"
  );

  loginMessage.classList.add(type);

  loginMessage.hidden = false;

  loginMessage.style.display = "block";

  loginMessage.setAttribute(
    "role",
    type === "error" ? "alert" : "status"
  );

}


function clearMessage() {

  loginMessage.textContent = "";

  loginMessage.hidden = true;

  loginMessage.style.display = "none";

  loginMessage.classList.remove(
    "error",
    "success",
    "info"
  );

}


/* =========================================
   LOADING STATE
========================================= */

function setLoading(loading) {

  isLoggingIn = loading;

  loginButton.disabled = loading;

  discordLogin.disabled = loading;

  memberIdInput.disabled = loading;

  passwordInput.disabled = loading;

  rememberMe.disabled = loading;

  loginButton.innerHTML = loading

    ? '<span class="login-spinner"></span> AUTHENTICATING...'

    : originalButtonHTML;

}


/* =========================================
   PASSWORD VISIBILITY
========================================= */

togglePassword.addEventListener("click", (event) => {

  event.preventDefault();

  const isHidden =
    passwordInput.type === "password";

  passwordInput.type =
    isHidden ? "text" : "password";

  togglePassword.classList.toggle(
    "active",
    isHidden
  );

  togglePassword.setAttribute(
    "aria-label",

    isHidden

      ? "パスワードを非表示"

      : "パスワードを表示"
  );

  togglePassword.setAttribute(
    "aria-pressed",
    String(isHidden)
  );

});


/* =========================================
   MEMBER ID NORMALIZATION
========================================= */

function normalizeMemberId(memberId) {

  return memberId.trim().toLowerCase();

}


/* =========================================
   SERVER-SIDE MEMBER ID AUTHENTICATION
========================================= */

async function resolveMemberLogin(
  memberId,
  password
) {

  let response;

  try {

    response = await fetch(

      CONFIG.memberLoginUrl,

      {

        method: "POST",

        headers: {

          "Content-Type":
            "application/json"

        },

        cache: "no-store",

        body: JSON.stringify({

          memberId,

          password

        })

      }

    );

  } catch {

    const error = new Error(
      "LOGIN_NETWORK_ERROR"
    );

    error.code = "LOGIN_NETWORK_ERROR";

    throw error;

  }

  const result = await response.json()
    .catch(() => null);

  if (
    !response.ok ||
    !result?.success ||
    typeof result.authEmail !== "string" ||
    !result.authEmail
  ) {

    const serverCode =
      result?.code || "LOGIN_SERVICE_ERROR";

    const error = new Error(serverCode);

    error.code =

      serverCode === "TOO_MANY_ATTEMPTS"

        ? "auth/too-many-requests"

        : serverCode === "INVALID_CREDENTIALS"

          ? "auth/invalid-credential"

          : "LOGIN_SERVICE_ERROR";

    console.error(
      "[NidSight Login API]",
      response.status,
      serverCode
    );

    throw error;

  }

  return result.authEmail;

}


/* =========================================
   MEMBER VERIFICATION
========================================= */

async function verifyMember(user, memberId) {

  const memberRef =
    doc(db, "members", user.uid);

  const memberSnapshot =
    await getDocFromServer(memberRef);

  if (!memberSnapshot.exists()) {

    throw new Error("MEMBER_NOT_FOUND");

  }

  const memberData =
    memberSnapshot.data();

  if (memberData.status !== "ACTIVE") {

    throw new Error("ACCOUNT_INACTIVE");

  }

  if (

    typeof memberData.memberId !== "string" ||

    normalizeMemberId(memberData.memberId)
      !== memberId

  ) {

    throw new Error("MEMBER_ID_MISMATCH");

  }

  if (
    !CONFIG.allowedRoles.includes(
      memberData.role
    )
  ) {

    throw new Error("INVALID_ROLE");

  }

  if (

    typeof memberData.displayName !== "string" ||

    !memberData.displayName.trim()

  ) {

    throw new Error("INVALID_PROFILE");

  }

  return memberData;

}


/* =========================================
   ERROR HANDLING
========================================= */

function getErrorMessage(error) {

  switch (error.code || error.message) {

    case "auth/invalid-credential":

    case "auth/invalid-login-credentials":

    case "auth/user-not-found":

    case "auth/wrong-password":

    case "auth/invalid-email":

      return "メンバーIDまたはパスワードが正しくありません。";


    case "auth/user-disabled":

      return "このアカウントは利用停止されています。";


    case "auth/too-many-requests":

      return "ログイン試行回数が上限に達しました。時間をおいて再試行してください。";


    case "auth/network-request-failed":

    case "unavailable":

    case "LOGIN_NETWORK_ERROR":

      return "通信エラーが発生しました。接続状況を確認してください。";


    case "LOGIN_SERVICE_ERROR":

      return "認証サーバーとの接続に失敗しました。時間をおいて再試行してください。";


    case "permission-denied":

    case "MEMBER_NOT_FOUND":

    case "ACCOUNT_INACTIVE":

    case "MEMBER_ID_MISMATCH":

    case "INVALID_ROLE":

    case "INVALID_PROFILE":

      return "アカウント情報を確認できません。運営へお問い合わせください。";


    default:

      return "認証処理中にエラーが発生しました。";

  }

}


/* =========================================
   MEMBER ID LOGIN
========================================= */

loginForm.addEventListener("submit", async (event) => {

  event.preventDefault();

  if (isLoggingIn) return;

  clearMessage();

  const memberId =
    normalizeMemberId(memberIdInput.value);

  const password =
    passwordInput.value;


  /* INPUT VALIDATION */

  if (!memberId || !password) {

    showMessage(
      "メンバーIDとパスワードを入力してください。"
    );

    return;

  }

  if (!/^[a-z0-9_-]{3,32}$/.test(memberId)) {

    showMessage(
      "メンバーIDの形式が正しくありません。"
    );

    return;

  }

  setLoading(true);

  try {

    /* LOGIN PERSISTENCE */

    await setPersistence(

      auth,

      rememberMe.checked

        ? browserLocalPersistence

        : browserSessionPersistence

    );


    /* SERVER-SIDE MEMBER ID LOOKUP */

    const email = await resolveMemberLogin(

      memberId,

      password

    );


    /* FIREBASE AUTHENTICATION */

    const credential =

      await signInWithEmailAndPassword(

        auth,

        email,

        password

      );


    /* FIRESTORE ACCOUNT VERIFICATION */

    const member = await verifyMember(

      credential.user,

      memberId

    );


    /* LOGIN SUCCESS */

    showMessage(

      `認証成功：${member.displayName} / ${member.role}`,

      "success"

    );

    passwordInput.value = "";


    /* REDIRECT TO DASHBOARD */

    window.location.replace(
      "./dashboard.html"
    );

    return;

  } catch (error) {

    console.error(

      "[NidSight Authentication]",

      error.code || error.message

    );

    try {

      await signOut(auth);

    } catch (signOutError) {

      console.error(

        "[NidSight SignOut]",

        signOutError.code

      );

    }

    showMessage(

      getErrorMessage(error),

      "error"

    );

  } finally {

    setLoading(false);

  }

});


/* =========================================
   DISCORD AUTHENTICATION
========================================= */

discordLogin.addEventListener("click", (event) => {

  event.preventDefault();

  if (isLoggingIn) return;

  window.location.href =
    CONFIG.discordAuthUrl;

});


/* =========================================
   END OF FILE

   NIDSIGHT 2.0
   AUTHENTICATION SYSTEM
   VERSION 0.4.1
========================================= */
