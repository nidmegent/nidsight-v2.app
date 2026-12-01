
/* =========================================
   NIDSIGHT 2.0
   MY PAGE SYSTEM
   VERSION 0.1.0
========================================= */

import { auth, db } from "./firebase-config.js";

import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

import {
  doc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";

import { logout } from "./auth-guard.js";


/* CONFIGURATION */

const CONFIG = {
  avatarSize: 256,
  maxUploadBytes: 5 * 1024 * 1024,
  maxAvatarBytes: 50 * 1024,
  minPasswordLength: 8,
  memberIdCooldownDays: 30
};

let currentMember = null;
let avatarData = null;
let pendingAvatar = null;
let initialized = false;
let busy = false;

const $ = (id) => document.getElementById(id);


/* =========================================
   MY PAGE HTML
========================================= */

const TEMPLATE = `

  <div class="mypage-heading">

    <div class="eyebrow">
      ACCOUNT MANAGEMENT
    </div>

    <h1>MY PAGE</h1>

    <p>プロフィール・アカウント設定</p>

  </div>


  <div id="mpMessage"
       class="mp-message"
       role="status"
       aria-live="polite"
       hidden></div>


  <!-- PROFILE HERO -->

  <section class="mp-profile-hero">

    <div id="mpAvatar"
         class="mp-avatar">--</div>

    <div class="mp-profile-info">

      <h2 id="mpDisplayName">---</h2>

      <div class="mp-profile-meta">

        <span id="mpRole"
              class="role-badge">---</span>

        <span id="mpHeroMemberId">---</span>

        <span>/</span>

        <span id="mpHeroDivision">---</span>

      </div>

    </div>

    <div class="mp-avatar-actions">

      <button id="mpChangeAvatar"
              class="mp-button"
              type="button">
        CHANGE AVATAR
      </button>

      <button id="mpRemoveAvatar"
              class="mp-button danger"
              type="button"
              disabled>
        REMOVE
      </button>

    </div>

    <input id="mpAvatarInput"
           type="file"
           accept="image/jpeg,image/png,image/webp"
           hidden>

  </section>


  <!-- TAB NAVIGATION -->

  <div class="mp-tabs">

    <button class="mp-tab active"
            data-mp-tab="profile"
            type="button">
      PROFILE
    </button>

    <button class="mp-tab"
            data-mp-tab="security"
            type="button">
      SECURITY
    </button>

    <button class="mp-tab"
            data-mp-tab="discord"
            type="button">
      DISCORD
    </button>

  </div>


  <!-- PROFILE TAB -->

  <section id="mpProfileTab">

    <div class="mp-panel">

      <div class="mp-panel-header">

        <h2>ACCOUNT INFORMATION</h2>

        <p>基本アカウント情報</p>

      </div>

      <div class="mp-panel-body">

        <div class="mp-form-grid">

          <div class="mp-field">

            <label>MEMBER ID</label>

            <div class="mp-value">
              <span id="mpMemberId">---</span>
              <small>EDITABLE</small>
            </div>

          </div>

          <div class="mp-field">

            <label>DISPLAY NAME</label>

            <div class="mp-value">
              <span id="mpName">---</span>
              <small>LOCKED</small>
            </div>

          </div>

          <div class="mp-field">

            <label>DIVISION</label>

            <div class="mp-value">
              <span id="mpDivision">---</span>
              <small>LOCKED</small>
            </div>

          </div>

          <div class="mp-field">

            <label>ROLE</label>

            <div class="mp-value">
              <span id="mpAccountRole">---</span>
              <small>LOCKED</small>
            </div>

          </div>

          <div class="mp-field">

            <label>STATUS</label>

            <div class="mp-value">
              <span id="mpStatus"
                    class="active-status">---</span>
              <small>LOCKED</small>
            </div>

          </div>

          <div class="mp-field">

            <label>REGISTERED DATE</label>

            <div class="mp-value">
              <span id="mpCreatedAt">---</span>
              <small>LOCKED</small>
            </div>

          </div>

        </div>

        <p class="mp-note">
          LOCKEDと表示されている項目は
          メンバー本人による変更ができません。
          変更が必要な場合は運営へお問い合わせください。
        </p>

      </div>

    </div>


    <!-- MEMBER ID CHANGE -->

    <div class="mp-panel">

      <div class="mp-panel-header">

        <h2>CHANGE MEMBER ID</h2>

        <p>ログイン用メンバーIDの変更</p>

      </div>

      <div class="mp-panel-body">

        <div class="mp-form-grid">

          <div class="mp-field">

            <label>LAST CHANGED</label>

            <div id="mpIdLastChanged"
                 class="mp-value">---</div>

          </div>

          <div class="mp-field">

            <label>NEXT AVAILABLE</label>

            <div id="mpIdNextAvailable"
                 class="mp-value">---</div>

          </div>

          <div class="mp-field">

            <label for="mpNewMemberId">
              NEW MEMBER ID
            </label>

            <input id="mpNewMemberId"
                   class="mp-input"
                   type="text"
                   maxlength="32"
                   placeholder="新しいメンバーID"
                   autocomplete="off"
                   disabled>

          </div>

          <div class="mp-field">

            <label for="mpIdPassword">
              CURRENT PASSWORD
            </label>

            <input id="mpIdPassword"
                   class="mp-input"
                   type="password"
                   autocomplete="current-password"
                   placeholder="現在のパスワード"
                   disabled>

          </div>

        </div>

        <p class="mp-note">
          メンバーIDは30日に1回変更できます。<br>
          半角英数字・ハイフン・アンダーバーの
          3〜32文字が使用できます。<br>
          ID変更後は新しいIDでの再ログインが必要です。
        </p>

        <div class="mp-form-actions">

          <button class="mp-button primary"
                  type="button"
                  disabled>
            CHANGE MEMBER ID
          </button>

        </div>

        <p class="mp-note">
          ※ サーバー側のID変更機能は現在開発中です。
        </p>

      </div>

    </div>

  </section>


  <!-- SECURITY TAB -->

  <section id="mpSecurityTab" hidden>

    <div class="mp-panel">

      <div class="mp-panel-header">

        <h2>CHANGE PASSWORD</h2>

        <p>ログインパスワードの変更</p>

      </div>

      <div class="mp-panel-body">

        <form id="mpPasswordForm"
              class="mp-security-form">

          <div class="mp-field">

            <label for="mpCurrentPassword">
              CURRENT PASSWORD
            </label>

            <div class="mp-password-wrapper">

              <input id="mpCurrentPassword"
                     class="mp-input"
                     type="password"
                     autocomplete="current-password"
                     placeholder="現在のパスワード"
                     required>

              <button class="mp-password-toggle"
                      data-password-target="mpCurrentPassword"
                      type="button">
                SHOW
              </button>

            </div>

          </div>

          <div class="mp-field">

            <label for="mpNewPassword">
              NEW PASSWORD
            </label>

            <div class="mp-password-wrapper">

              <input id="mpNewPassword"
                     class="mp-input"
                     type="password"
                     autocomplete="new-password"
                     minlength="8"
                     placeholder="新しいパスワード"
                     required>

              <button class="mp-password-toggle"
                      data-password-target="mpNewPassword"
                      type="button">
                SHOW
              </button>

            </div>

          </div>

          <div class="mp-field">

            <label for="mpConfirmPassword">
              CONFIRM PASSWORD
            </label>

            <div class="mp-password-wrapper">

              <input id="mpConfirmPassword"
                     class="mp-input"
                     type="password"
                     autocomplete="new-password"
                     minlength="8"
                     placeholder="新しいパスワードを再入力"
                     required>

              <button class="mp-password-toggle"
                      data-password-target="mpConfirmPassword"
                      type="button">
                SHOW
              </button>

            </div>

          </div>

          <p class="mp-note">
            パスワードは8文字以上で設定してください。
            安全性のため12文字以上を推奨します。<br>
            パスワード変更後は再ログインが必要です。
          </p>

          <div class="mp-form-actions">

            <button id="mpPasswordSubmit"
                    class="mp-button primary"
                    type="submit">
              CHANGE PASSWORD
            </button>

          </div>

        </form>

      </div>

    </div>

  </section>


  <!-- DISCORD TAB -->

  <section id="mpDiscordTab" hidden>

    <div class="mp-panel">

      <div class="mp-panel-header">

        <h2>CONNECTED ACCOUNTS</h2>

        <p>外部アカウントとの連携管理</p>

      </div>

      <div class="mp-panel-body">

        <div class="mp-discord-account">

          <div class="mp-discord-icon">

            <svg viewBox="0 0 24 24"
                 aria-hidden="true">

              <path d="M5 5l4-1 1 2h4l1-2 4 1
                       3 12-5 3-2-3H9l-2 3-5-3z"/>

              <circle cx="8.5" cy="12" r="1.5"
                      fill="#5865f2"/>

              <circle cx="15.5" cy="12" r="1.5"
                      fill="#5865f2"/>

            </svg>

          </div>

          <div class="mp-discord-info">

            <strong>Discord</strong>

            <span id="mpDiscordStatus">
              NOT CONNECTED
            </span>

          </div>

        </div>

        <p class="mp-note">
          Discordアカウントを連携すると、
          メンバーIDとパスワードを使用せずに
          Discordからログインできるようになります。
        </p>

        <div class="mp-form-actions">

          <button id="mpDiscordConnect"
                  class="mp-button discord"
                  type="button"
                  disabled>
            CONNECT DISCORD
          </button>

        </div>

        <p class="mp-note">
          ※ Discordアカウント連携機能は現在開発中です。
        </p>

      </div>

    </div>

  </section>


  <!-- AVATAR PREVIEW DIALOG -->

  <dialog id="mpAvatarDialog"
          class="mp-dialog">

    <div class="mp-panel-header">

      <h2>CHANGE AVATAR</h2>

      <p>プロフィール画像のプレビュー</p>

    </div>

    <div class="mp-dialog-body">

      <img id="mpPreviewImage"
           class="mp-preview-image"
           alt="プロフィール画像プレビュー">

      <p class="mp-note">
        画像は中央を正方形に切り抜き、
        256×256pxに圧縮して保存されます。
      </p>

      <div class="mp-form-actions">

        <button id="mpAvatarCancel"
                class="mp-button"
                type="button">
          CANCEL
        </button>

        <button id="mpAvatarSave"
                class="mp-button primary"
                type="button">
          SAVE AVATAR
        </button>

      </div>

    </div>

  </dialog>

`;


/* =========================================
   MESSAGE SYSTEM
========================================= */

function showMessage(message, type = "info") {

  const element = $("mpMessage");

  if (!element) return;

  element.textContent = message;

  element.className = `mp-message ${type}`;

  element.hidden = false;

  element.setAttribute(
    "role",
    type === "error" ? "alert" : "status"
  );

}

function clearMessage() {

  const element = $("mpMessage");

  if (!element) return;

  element.hidden = true;

  element.textContent = "";

}


/* =========================================
   UTILITIES
========================================= */

function getInitials(name) {

  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!words.length) return "--";

  if (words.length === 1) {

    return Array.from(words[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  }

  return words
    .slice(0, 2)
    .map(word => Array.from(word)[0])
    .join("")
    .toUpperCase();

}


function formatDate(value) {

  if (!value) return "未設定";

  const date = typeof value.toDate === "function"
    ? value.toDate()
    : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "未設定";
  }

  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);

}


function getCurrentUser() {

  const user = auth.currentUser;

  if (
    !user ||
    !currentMember ||
    user.uid !== currentMember.uid
  ) {

    throw new Error("AUTH_REQUIRED");

  }

  return user;

}


/* =========================================
   AVATAR DISPLAY
========================================= */

function isValidAvatar(value) {

  return typeof value === "string"
    && value.length <= 68300
    && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/
      .test(value);

}


export function renderAccountAvatars(member) {

  if (!member) return;

  const initials = getInitials(member.displayName);

  const ids = [
    "mpAvatar",
    "sidebarAvatar",
    "headerAvatar",
    "profileAvatar"
  ];

  ids.forEach(id => {

    const element = $(id);

    if (!element) return;

    element.replaceChildren();

    if (isValidAvatar(avatarData)) {

      const img = document.createElement("img");

      img.src = avatarData;

      img.alt = "";

      img.addEventListener("error", () => {

        element.textContent = initials;

      }, { once: true });

      element.appendChild(img);

    } else {

      element.textContent = initials;

    }

  });

  if ($("mpRemoveAvatar")) {

    $("mpRemoveAvatar").disabled =
      busy || !avatarData;

  }

}


/* =========================================
   LOAD AVATAR
========================================= */

export async function loadAccountAvatar(member) {

  if (!member) return;

  currentMember = member;

  const uid = member.uid;

  try {

    const snapshot = await getDocFromServer(
      doc(db, "memberAvatars", uid)
    );

    if (auth.currentUser?.uid !== uid) return;

    const value = snapshot.exists()
      ? snapshot.data().image
      : null;

    avatarData = isValidAvatar(value)
      ? value
      : null;

  } catch (error) {

    console.error(
      "[NidSight Avatar]",
      error.code || error.message
    );

    avatarData = null;

  }

  renderAccountAvatars(member);

}


/* =========================================
   PROFILE INFORMATION
========================================= */

export function updateMyPage(member) {

  if (!member) return;

  currentMember = member;

  renderAccountAvatars(member);

  if (!initialized) return;

  $("mpDisplayName").textContent =
    member.displayName;

  $("mpName").textContent =
    member.displayName;

  $("mpMemberId").textContent =
    member.memberId;

  $("mpHeroMemberId").textContent =
    member.memberId;

  $("mpDivision").textContent =
    member.division || "未所属";

  $("mpHeroDivision").textContent =
    member.division || "未所属";

  $("mpAccountRole").textContent =
    member.role;

  $("mpStatus").textContent =
    member.status;

  $("mpCreatedAt").textContent =
    formatDate(member.createdAt);

  $("mpRole").textContent =
    member.role;

  $("mpRole").className =
    `role-badge ${member.role.toLowerCase()}`;

  const lastChanged = member.memberIdChangedAt;

  $("mpIdLastChanged").textContent =
    lastChanged
      ? formatDate(lastChanged)
      : "変更履歴なし";

  if (lastChanged?.toDate) {

    const nextDate = new Date(
      lastChanged.toDate().getTime()
      + CONFIG.memberIdCooldownDays
      * 24 * 60 * 60 * 1000
    );

    $("mpIdNextAvailable").textContent =
      nextDate.getTime() <= Date.now()
        ? "変更可能"
        : formatDate(nextDate);

  } else {

    $("mpIdNextAvailable").textContent =
      "変更可能";

  }

  $("mpDiscordStatus").textContent =
    member.discordId
      ? "CONNECTED / 連携済み"
      : "NOT CONNECTED / 未連携";

  $("mpDiscordConnect").textContent =
    member.discordId
      ? "DISCONNECT DISCORD"
      : "CONNECT DISCORD";

}


/* =========================================
   TAB NAVIGATION
========================================= */

function switchTab(tab) {

  const tabs = {
    profile: "mpProfileTab",
    security: "mpSecurityTab",
    discord: "mpDiscordTab"
  };

  if (!Object.hasOwn(tabs, tab)) return;

  Object.entries(tabs).forEach(([key, id]) => {

    $(id).hidden = key !== tab;

  });

  document.querySelectorAll("[data-mp-tab]")
    .forEach(button => {

      const active =
        button.dataset.mpTab === tab;

      button.classList.toggle("active", active);

      button.setAttribute(
        "aria-pressed",
        String(active)
      );

    });

  clearMessage();

  if (tab !== "security" && !busy) {

    $("mpPasswordForm").reset();

  }

}


/* =========================================
   IMAGE COMPRESSION
========================================= */

async function compressAvatar(file) {

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {

    throw new Error(
      "JPG・PNG・WebP形式の画像を選択してください。"
    );

  }

  if (file.size > CONFIG.maxUploadBytes) {

    throw new Error(
      "画像の容量は5MB以下にしてください。"
    );

  }

  const url = URL.createObjectURL(file);

  try {

    const image = new Image();

    image.src = url;

    await image.decode();

    const width = image.naturalWidth;

    const height = image.naturalHeight;

    if (
      !width ||
      !height ||
      width * height > 40000000
    ) {

      throw new Error(
        "画像の解像度が大きすぎるか、画像が無効です。"
      );

    }

    const cropSize = Math.min(width, height);

    const cropX = (width - cropSize) / 2;

    const cropY = (height - cropSize) / 2;

    const canvas = document.createElement("canvas");

    canvas.width = CONFIG.avatarSize;

    canvas.height = CONFIG.avatarSize;

    const ctx = canvas.getContext("2d");

    if (!ctx) {

      throw new Error("画像を処理できませんでした。");

    }

    ctx.fillStyle = "#141417";

    ctx.fillRect(
      0,
      0,
      canvas.width,
      canvas.height
    );

    ctx.drawImage(
      image,
      cropX,
      cropY,
      cropSize,
      cropSize,
      0,
      0,
      canvas.width,
      canvas.height
    );

    for (
      let quality = 0.9;
      quality >= 0.2;
      quality -= 0.1
    ) {

      const result = canvas.toDataURL(
        "image/jpeg",
        quality
      );

      const bytes = Math.floor(
        result.split(",")[1].length * 3 / 4
      );

      if (
        bytes <= CONFIG.maxAvatarBytes
        && isValidAvatar(result)
      ) {

        return result;

      }

    }

    throw new Error(
      "画像を50KB以下に圧縮できませんでした。"
    );

  } finally {

    URL.revokeObjectURL(url);

  }

}


/* =========================================
   AVATAR PREVIEW
========================================= */

async function handleAvatarSelection(event) {

  const file = event.target.files?.[0];

  event.target.value = "";

  if (!file || busy) return;

  clearMessage();

  try {

    pendingAvatar = await compressAvatar(file);

    $("mpPreviewImage").src = pendingAvatar;

    $("mpAvatarDialog").showModal();

  } catch (error) {

    pendingAvatar = null;

    showMessage(
      error.message || "画像を読み込めませんでした。",
      "error"
    );

  }

}


/* =========================================
   SAVE AVATAR
========================================= */

async function saveAvatar() {

  if (busy || !isValidAvatar(pendingAvatar)) {
    return;
  }

  busy = true;

  $("mpAvatarSave").disabled = true;

  $("mpAvatarCancel").disabled = true;

  const image = pendingAvatar;

  try {

    const user = getCurrentUser();

    await setDoc(
      doc(db, "memberAvatars", user.uid),
      {
        image,
        updatedAt: serverTimestamp()
      }
    );

    avatarData = image;

    $("mpAvatarDialog").close();

    renderAccountAvatars(currentMember);

    showMessage(
      "プロフィール画像を更新しました。",
      "success"
    );

  } catch (error) {

    console.error(
      "[NidSight Avatar Save]",
      error.code || error.message
    );

    $("mpAvatarDialog").close();

    showMessage(
      "画像の保存に失敗しました。",
      "error"
    );

  } finally {

    busy = false;

    pendingAvatar = null;

    $("mpAvatarSave").disabled = false;

    $("mpAvatarCancel").disabled = false;

    renderAccountAvatars(currentMember);

  }

}


/* =========================================
   REMOVE AVATAR
========================================= */

async function removeAvatar() {

  if (busy || !avatarData) return;

  if (!window.confirm(
    "プロフィール画像を削除しますか？"
  )) return;

  busy = true;

  $("mpRemoveAvatar").disabled = true;

  try {

    const user = getCurrentUser();

    await deleteDoc(
      doc(db, "memberAvatars", user.uid)
    );

    avatarData = null;

    renderAccountAvatars(currentMember);

    showMessage(
      "プロフィール画像を削除しました。",
      "success"
    );

  } catch (error) {

    showMessage(
      "プロフィール画像を削除できませんでした。",
      "error"
    );

  } finally {

    busy = false;

    renderAccountAvatars(currentMember);

  }

}


/* =========================================
   CHANGE PASSWORD
========================================= */

async function changePassword(event) {

  event.preventDefault();

  if (busy) return;

  clearMessage();

  const current = $("mpCurrentPassword").value;

  const next = $("mpNewPassword").value;

  const confirm = $("mpConfirmPassword").value;

  if (next.length < CONFIG.minPasswordLength) {

    showMessage(
      "新しいパスワードは8文字以上にしてください。",
      "error"
    );

    return;

  }

  if (next !== confirm) {

    showMessage(
      "新しいパスワードが一致していません。",
      "error"
    );

    return;

  }

  if (current === next) {

    showMessage(
      "現在とは異なるパスワードを設定してください。",
      "error"
    );

    return;

  }

  if (!window.confirm(
    "パスワードを変更しますか？変更後は再ログインが必要です。"
  )) return;

  busy = true;

  const submit = $("mpPasswordSubmit");

  submit.disabled = true;

  submit.textContent = "UPDATING...";

  const inputs = $("mpPasswordForm")
    .querySelectorAll("input");

  inputs.forEach(input => {
    input.disabled = true;
  });

  try {

    const user = getCurrentUser();

    if (!user.email) {

      throw new Error("EMAIL_NOT_FOUND");

    }

    const credential = EmailAuthProvider.credential(
      user.email,
      current
    );

    await reauthenticateWithCredential(
      user,
      credential
    );

    await updatePassword(user, next);

    $("mpPasswordForm").reset();

    window.alert(
      "パスワードを変更しました。新しいパスワードでログインしてください。"
    );

    await logout();

  } catch (error) {

    const messages = {

      "auth/wrong-password":
        "現在のパスワードが正しくありません。",

      "auth/invalid-credential":
        "現在のパスワードが正しくありません。",

      "auth/weak-password":
        "より安全なパスワードを設定してください。",

      "auth/password-does-not-meet-requirements":
        "パスワードが設定条件を満たしていません。",

      "auth/too-many-requests":
        "時間をおいて再試行してください。",

      "auth/network-request-failed":
        "通信エラーが発生しました。"

    };

    showMessage(
      messages[error.code]
        || "パスワードの変更に失敗しました。",
      "error"
    );

  } finally {

    busy = false;

    $("mpPasswordForm").reset();

    inputs.forEach(input => {

      input.disabled = false;

      input.type = "password";

    });

    document
      .querySelectorAll("[data-password-target]")
      .forEach(button => {

        button.textContent = "SHOW";

      });

    submit.disabled = false;

    submit.textContent = "CHANGE PASSWORD";

  }

}


/* =========================================
   EVENT INITIALIZATION
========================================= */

function initializeEvents() {

  document.querySelectorAll("[data-mp-tab]")
    .forEach(button => {

      button.addEventListener("click", () => {

        switchTab(button.dataset.mpTab);

      });

    });

  document.querySelectorAll("[data-password-target]")
    .forEach(button => {

      button.addEventListener("click", () => {

        const input = $(
          button.dataset.passwordTarget
        );

        const hidden = input.type === "password";

        input.type = hidden
          ? "text"
          : "password";

        button.textContent = hidden
          ? "HIDE"
          : "SHOW";

      });

    });

  $("mpChangeAvatar").addEventListener(
    "click",
    () => {

      if (!busy) $("mpAvatarInput").click();

    }
  );

  $("mpAvatarInput").addEventListener(
    "change",
    handleAvatarSelection
  );

  $("mpAvatarSave").addEventListener(
    "click",
    saveAvatar
  );

  $("mpAvatarCancel").addEventListener(
    "click",
    () => {

      if (busy) return;

      pendingAvatar = null;

      $("mpAvatarDialog").close();

    }
  );

  $("mpAvatarDialog").addEventListener(
    "cancel",
    event => {

      if (busy) {

        event.preventDefault();

      } else {

        pendingAvatar = null;

      }

    }
  );

  $("mpAvatarDialog").addEventListener(
    "close",
    () => {

      $("mpPreviewImage").removeAttribute("src");

    }
  );

  $("mpRemoveAvatar").addEventListener(
    "click",
    removeAvatar
  );

  $("mpPasswordForm").addEventListener(
    "submit",
    changePassword
  );

}


/* =========================================
   OPEN MY PAGE
========================================= */

export function openMyPage(member, tab = "profile") {

  const view = $("myPageView");

  if (!initialized) {

    view.innerHTML = TEMPLATE;

    initializeEvents();

    initialized = true;

  }

  updateMyPage(member);

  switchTab(tab);

  view.hidden = false;

}


/* =========================================
   CLOSE MY PAGE
========================================= */

export function closeMyPage() {

  const view = $("myPageView");

  if (view) view.hidden = true;

  if (!initialized) return;

  if (!busy) {

    $("mpPasswordForm").reset();

    pendingAvatar = null;

    if ($("mpAvatarDialog").open) {

      $("mpAvatarDialog").close();

    }

  }

  clearMessage();

}
