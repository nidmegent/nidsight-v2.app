
/* =========================================
   NIDSIGHT 2.0
   DASHBOARD SYSTEM
   VERSION 0.1.0
========================================= */

import {
  requireAuth,
  monitorAccount,
  isAdmin,
  logout,
  redirectToLogin
} from "./auth-guard.js";

import {
  openMyPage,
  closeMyPage,
  updateMyPage,
  loadAccountAvatar
} from "./mypage.js";


/* =========================================
   DOM ELEMENTS
========================================= */

const $ = (id) => document.getElementById(id);

const app = $("app");

const loadingScreen = $("loadingScreen");

const sidebar = $("sidebar");

const sidebarOverlay = $("sidebarOverlay");

const menuToggle = $("menuToggle");

const dashboardView = $("dashboardView");

const featureView = $("featureView");

let currentMember = null;

let currentPage = "dashboard";

let stopAccountMonitor = null;

let clockTimer = null;


/* =========================================
   SVG ICON LIBRARY
========================================= */

const ICONS = {

  dashboard:
    '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',

  news:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',

  file:
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',

  trophy:
    '<path d="M8 21h8M12 17v4M7 4h10v7a5 5 0 0 1-10 0zM7 6H3v2a5 5 0 0 0 5 5M17 6h4v2a5 5 0 0 1-5 5"/>',

  activity:
    '<path d="M2 12h5l3-8 4 16 3-8h5"/>',

  bell:
    '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',

  user:
    '<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',

  discord:
    '<path d="M5 5l4-1 1 2h4l1-2 4 1 3 12-5 3-2-3H9l-2 3-5-3z"/><circle cx="8.5" cy="12" r="1"/><circle cx="15.5" cy="12" r="1"/>',

  shield:
    '<path d="M12 2l9 4v6c0 5-9 10-9 10S3 17 3 12V6z"/><path d="M8 12l3 3 5-6"/>',

  logout:
    '<path d="M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/>',

  menu:
    '<path d="M3 6h18M3 12h18M3 18h18"/>'

};


function createIcon(name) {

  return `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      ${ICONS[name] || ICONS.dashboard}
    </svg>
  `;

}


function initializeIcons() {

  document.querySelectorAll("[data-icon]")
    .forEach((element) => {

      element.innerHTML =
        createIcon(element.dataset.icon);

    });

}


/* =========================================
   PAGE DEFINITIONS
========================================= */

const PAGES = {

  dashboard: {

    title: "DASHBOARD"

  },

  news: {

    title: "NEWS",

    description:
      "お知らせ・運営からの連絡を確認できます。",

    icon: "news"

  },

  application: {

    title: "APPLICATION",

    description:
      "大会出場申請・企画提案・活動申請を管理します。",

    icon: "file"

  },

  activity: {

    title: "ACTIVITY",

    description:
      "メンバーの活動実績を確認できます。",

    icon: "activity"

  },

  notifications: {

    title: "NOTIFICATIONS",

    description:
      "個人通知や運営からの連絡を確認できます。",

    icon: "bell"

  },

  mypage: {

    title: "MY PAGE",

    description:
      "プロフィールやパスワードを管理します。",

    icon: "user"

  },

  discord: {

    title: "DISCORD",

    description:
      "Discordアカウントとの連携を管理します。",

    icon: "discord"

  },

  admin: {

    title: "ADMIN CONSOLE",

    description:
      "NidSight 2.0の運営専用管理システムです。",

    icon: "shield",

    adminOnly: true

  }

};


/* =========================================
   USER INFORMATION
========================================= */

function getInitials(name) {

  const words =
    String(name || "")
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
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

}



function renderMember(member) {

  currentMember = member;

  const name = member.displayName;

  const initials = getInitials(name);

  const role = member.role;

  $("sidebarName").textContent = name;

  $("sidebarRole").textContent = role;

  $("sidebarAvatar").textContent = initials;

  $("headerAvatar").textContent = initials;

  $("welcomeName").textContent = name;

  $("profileName").textContent = name;

  $("profileAvatar").textContent = initials;

  $("profileMemberId").textContent =
    member.memberId;

  $("profileDivision").textContent =
    member.division || "未所属";

  $("profileDiscord").textContent =
    member.discordId ? "連携済み" : "未連携";

  const roleBadge = $("profileRole");

  roleBadge.textContent = role;

  roleBadge.className =
    `role-badge ${role.toLowerCase()}`;

  $("adminSection").hidden =
    !isAdmin(member);

  /* MY PAGE・アバター情報の同期 */

  updateMyPage(member);

  /* 管理者権限の変更を反映 */

  if (
    currentPage === "admin" &&
    !isAdmin(member)
  ) {

    navigateTo("dashboard");

  }

}



/* =========================================
   DATE AND TIME
========================================= */

const dateFormatter = new Intl.DateTimeFormat(
  "ja-JP",
  {

    timeZone: "Asia/Tokyo",

    year: "numeric",

    month: "2-digit",

    day: "2-digit",

    weekday: "short"

  }
);


const timeFormatter = new Intl.DateTimeFormat(
  "ja-JP",
  {

    timeZone: "Asia/Tokyo",

    hour: "2-digit",

    minute: "2-digit",

    second: "2-digit",

    hourCycle: "h23"

  }
);


function updateClock() {

  const now = new Date();

  $("currentDate").textContent =
    dateFormatter.format(now);

  $("currentTime").textContent =
    timeFormatter.format(now);

}


/* =========================================
   MOBILE SIDEBAR
========================================= */

function openSidebar() {

  sidebar.classList.add("open");

  sidebarOverlay.classList.add("open");

  menuToggle.setAttribute(
    "aria-expanded",
    "true"
  );

}


function closeSidebar() {

  sidebar.classList.remove("open");

  sidebarOverlay.classList.remove("open");

  menuToggle.setAttribute(
    "aria-expanded",
    "false"
  );

}


menuToggle.addEventListener("click", () => {

  if (sidebar.classList.contains("open")) {

    closeSidebar();

  } else {

    openSidebar();

  }

});


sidebarOverlay.addEventListener(
  "click",
  closeSidebar
);


document.addEventListener("keydown", (event) => {

  if (event.key === "Escape") {

    closeSidebar();

  }

});


window.addEventListener("resize", () => {

  if (window.innerWidth > 1000) {

    closeSidebar();

  }

});


/* =========================================
   PAGE NAVIGATION
========================================= */


function navigateTo(page) {

  if (!currentMember) return;

  if (
    !Object.prototype.hasOwnProperty.call(
      PAGES,
      page
    )
  ) {

    page = "dashboard";

  }

  const config = PAGES[page];

  if (
    config.adminOnly &&
    !isAdmin(currentMember)
  ) {

    return;

  }

  currentPage = page;

  $("breadcrumbPage").textContent =
    config.title;

  document.title =
    `NidSight 2.0 | ${config.title}`;

  document.querySelectorAll(".nav-item")
    .forEach(element => {

      const active =
        element.dataset.page === page;

      element.classList.toggle(
        "active",
        active
      );

      if (active) {

        element.setAttribute(
          "aria-current",
          "page"
        );

      } else {

        element.removeAttribute(
          "aria-current"
        );

      }

    });


  /* CLOSE ALL VIEWS */

  dashboardView.hidden = true;

  featureView.hidden = true;

  closeMyPage();


  /* DASHBOARD */

  if (page === "dashboard") {

    dashboardView.hidden = false;

  }


  /* MY PAGE */

  else if (page === "mypage") {

    openMyPage(
      currentMember,
      "profile"
    );

  }


  /* DISCORD */

  else if (page === "discord") {

    openMyPage(
      currentMember,
      "discord"
    );

  }


  /* OTHER FEATURES */

  else {

    featureView.hidden = false;

    $("featureTitle").textContent =
      config.title;

    $("featureDescription").textContent =
      config.description;

    $("featureIcon").innerHTML =
      createIcon(config.icon);

  }

  closeSidebar();

  window.scrollTo({

    top: 0,

    behavior: "instant"

  });

}



document.addEventListener("click", (event) => {

  const target =
    event.target.closest("[data-page]");

  if (!target) return;

  event.preventDefault();

  navigateTo(target.dataset.page);

});


/* =========================================
   LOGOUT
========================================= */

$("logoutBtn").addEventListener(
  "click",
  async () => {

    const confirmed = window.confirm(
      "NidSight 2.0からログアウトしますか？"
    );

    if (!confirmed) return;

    $("logoutBtn").disabled = true;

    app.hidden = true;

    loadingScreen.hidden = false;

    if (stopAccountMonitor) {

      stopAccountMonitor();

    }

    if (clockTimer) {

      clearInterval(clockTimer);

    }

    await logout();

  }
);


/* =========================================
   APPLICATION INITIALIZATION
========================================= */



async function initializeDashboard() {

  initializeIcons();

  try {

    /* VERIFY AUTHENTICATION */

    const member = await requireAuth();


    /* RENDER MEMBER INFORMATION */

    renderMember(member);


    /* LOAD PROFILE AVATAR */

    await loadAccountAvatar(member);


    /* MONITOR ACCOUNT STATUS */

    stopAccountMonitor = monitorAccount(

      member.uid,

      updatedMember => {

        renderMember(updatedMember);

      }

    );


    /* INITIALIZE CLOCK */

    updateClock();

    clockTimer =
      setInterval(updateClock, 1000);


    /* INITIALIZE PAGE */

    navigateTo("dashboard");


    /* DISPLAY APPLICATION */

    loadingScreen.hidden = true;

    app.hidden = false;

  } catch (error) {

    console.error(
      "[NidSight Dashboard]",
      error.code || error.message
    );

    await redirectToLogin();

  }

}




/* =========================================
   START
========================================= */

initializeDashboard();
