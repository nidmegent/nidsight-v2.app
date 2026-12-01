
"use strict";

/* ========================================
   NIDSIGHT 2.0
   MEMBER REGISTRY SYSTEM
   DEMO VERSION
======================================== */

const $ = (id) => document.getElementById(id);

/* サンプルデータ
   Firebase接続時に置き換える */

let members = [
  {
    id: "demo-001",
    activityName: "PLAYER A",
    realName: "山田 太郎",
    furigana: "やまだ たろう",
    address: "京都府〇〇市",
    email: "player-a@example.com",
    birthday: "2000-01-01",
    registrationNumber: "NID-0001",
    xId: "@player_a"
  },
  {
    id: "demo-002",
    activityName: "PLAYER B",
    realName: "佐藤 花子",
    furigana: "さとう はなこ",
    address: "大阪府〇〇市",
    email: "player-b@example.com",
    birthday: "2002-05-12",
    registrationNumber: "NID-0002",
    xId: "@player_b"
  },
  {
    id: "demo-003",
    activityName: "PLAYER C",
    realName: "鈴木 一郎",
    furigana: "すずき いちろう",
    address: "東京都〇〇区",
    email: "player-c@example.com",
    birthday: "2001-08-20",
    registrationNumber: "NID-0003",
    xId: "@player_c"
  }
];

const fields = [
  "activityName",
  "realName",
  "furigana",
  "address",
  "email",
  "birthday",
  "registrationNumber",
  "xId"
];

let editingMemberId = null;
let toastTimer = null;

/* ========================================
   TABLE RENDER
======================================== */

function renderMembers() {

  const tbody = $("memberTableBody");
  const keyword = $("searchInput")
    .value
    .trim()
    .toLowerCase();

  const filteredMembers = members.filter((member) => {

    const searchableText = fields
      .map((field) => member[field] || "")
      .join(" ")
      .toLowerCase();

    return searchableText.includes(keyword);

  });

  tbody.replaceChildren();

  if (filteredMembers.length === 0) {

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 10;
    cell.className = "empty-state";

    cell.textContent = keyword
      ? "該当するメンバーが見つかりません。"
      : "登録されているメンバーはいません。";

    row.appendChild(cell);
    tbody.appendChild(row);

  } else {

    filteredMembers.forEach((member, index) => {

      const row = document.createElement("tr");

      appendCell(row, index + 1);

      fields.forEach((field) => {

        let value = member[field];

        if (field === "birthday" && value) {
          value = value.replaceAll("-", "/");
        }

        appendCell(row, value || "—");

      });

      const actionCell = document.createElement("td");
      const editButton = document.createElement("button");

      editButton.type = "button";
      editButton.className = "btn btn-edit";
      editButton.textContent = "編集";

      editButton.addEventListener("click", () => {
        openEditModal(member.id);
      });

      actionCell.appendChild(editButton);
      row.appendChild(actionCell);

      tbody.appendChild(row);

    });

  }

  $("memberCount").textContent = members.length;

  $("resultCount").textContent =
    `${filteredMembers.length}件 / ${members.length}件`;

  $("tableCount").textContent =
    `TOTAL : ${members.length}`;

}

/* 安全なセル生成 */

function appendCell(row, value) {

  const cell = document.createElement("td");

  cell.textContent = String(value);

  row.appendChild(cell);

}

/* ========================================
   ADD MEMBER
======================================== */

function openAddModal() {

  editingMemberId = null;

  $("memberForm").reset();

  $("modalTitle").textContent = "新規メンバー登録";

  $("deleteMemberBtn").hidden = true;

  hideFormError();

  $("memberModal").showModal();

  $("activityName").focus();

}

/* ========================================
   EDIT MEMBER
======================================== */

function openEditModal(memberId) {

  const member = members.find(
    (item) => item.id === memberId
  );

  if (!member) {
    showToast("メンバー情報が見つかりません。");
    return;
  }

  editingMemberId = memberId;

  $("modalTitle").textContent = "メンバー情報編集";

  fields.forEach((field) => {
    $(field).value = member[field] || "";
  });

  $("deleteMemberBtn").hidden = false;

  hideFormError();

  $("memberModal").showModal();

}

/* ========================================
   CLOSE MODAL
======================================== */

function closeModal() {

  $("memberModal").close();

  $("memberForm").reset();

  editingMemberId = null;

  hideFormError();

}

/* ========================================
   SAVE MEMBER
======================================== */

function saveMember(event) {

  event.preventDefault();

  hideFormError();

  const data = {};

  fields.forEach((field) => {
    data[field] = $(field).value.trim();
  });

  data.registrationNumber =
    data.registrationNumber.toUpperCase();

  if (!data.activityName) {
    showFormError("活動名を入力してください。");
    return;
  }

  if (!data.registrationNumber) {
    showFormError("登録番号を入力してください。");
    return;
  }

  /* 登録番号の重複確認 */

  const duplicate = members.some((member) => {

    return (
      member.registrationNumber.toUpperCase() ===
      data.registrationNumber &&
      member.id !== editingMemberId
    );

  });

  if (duplicate) {

    showFormError(
      "この登録番号は既に使用されています。"
    );

    return;

  }

  /* 誕生日チェック */

  if (data.birthday) {

    const birthday = new Date(
      data.birthday + "T00:00:00"
    );

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    if (
      Number.isNaN(birthday.getTime()) ||
      birthday > today
    ) {
      showFormError("誕生日を正しく入力してください。");
      return;
    }

  }

  /* X IDチェック */

  if (data.xId) {

    if (!data.xId.startsWith("@")) {
      data.xId = "@" + data.xId;
    }

    if (!/^@[A-Za-z0-9_]{1,15}$/.test(data.xId)) {

      showFormError(
        "X IDは半角英数字とアンダーバーで入力してください。"
      );

      return;

    }

  }

  /* 編集または新規登録 */

  if (editingMemberId) {

    const index = members.findIndex(
      (member) => member.id === editingMemberId
    );

    if (index === -1) {
      showFormError("編集対象が見つかりません。");
      return;
    }

    members[index] = {
      ...members[index],
      ...data
    };

    showToast("メンバー情報を更新しました。");

  } else {

    members.push({
      id: crypto.randomUUID(),
      ...data
    });

    showToast("新規メンバーを登録しました。");

  }

  closeModal();

  renderMembers();

}

/* ========================================
   DELETE MEMBER
======================================== */

function deleteMember() {

  if (!editingMemberId) {
    return;
  }

  const member = members.find(
    (item) => item.id === editingMemberId
  );

  if (!member) {
    showFormError("削除対象が見つかりません。");
    return;
  }

  const confirmed = window.confirm(
    `${member.activityName} の登録情報を削除しますか？\n\n` +
    "この操作は取り消せません。"
  );

  if (!confirmed) {
    return;
  }

  members = members.filter(
    (item) => item.id !== editingMemberId
  );

  closeModal();

  renderMembers();

  showToast("メンバー登録情報を削除しました。");

}

/* ========================================
   FORM ERROR
======================================== */

function showFormError(message) {

  $("formError").textContent = message;
  $("formError").hidden = false;

}

function hideFormError() {

  $("formError").textContent = "";
  $("formError").hidden = true;

}

/* ========================================
   TOAST
======================================== */

function showToast(message) {

  const toast = $("toast");

  clearTimeout(toastTimer);

  toast.textContent = message;
  toast.classList.add("show");

  toastTimer = setTimeout(() => {

    toast.classList.remove("show");

  }, 3000);

}

/* ========================================
   EVENT LISTENERS
======================================== */

$("addMemberBtn").addEventListener(
  "click",
  openAddModal
);

$("closeModalBtn").addEventListener(
  "click",
  closeModal
);

$("cancelBtn").addEventListener(
  "click",
  closeModal
);

$("memberForm").addEventListener(
  "submit",
  saveMember
);

$("deleteMemberBtn").addEventListener(
  "click",
  deleteMember
);

$("searchInput").addEventListener(
  "input",
  renderMembers
);

$("memberModal").addEventListener(
  "cancel",
  (event) => {
    event.preventDefault();
    closeModal();
  }
);

/* ========================================
   INITIALIZE
======================================== */

renderMembers();
