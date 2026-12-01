
/* =========================================
   NIDSIGHT 2.0
   AUTH GUARD
   VERSION 0.1.0
========================================= */

import { auth, db } from "./firebase-config.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-auth.js";

import {
  doc,
  getDocFromServer,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.0.0/firebase-firestore.js";


/* =========================================
   CONFIGURATION
========================================= */

const VALID_ROLES = [
  "OWNER",
  "ADMIN",
  "MEMBER"
];

let redirecting = false;


/* =========================================
   REDIRECT TO LOGIN
========================================= */

export async function redirectToLogin() {

  if (redirecting) return;

  redirecting = true;

  try {

    await signOut(auth);

  } catch (error) {

    console.error("[NidSight SignOut]", error.code);

  } finally {

    window.location.replace("./index.html");

  }

}


/* =========================================
   VALIDATE MEMBER
========================================= */

function validateMember(user, member) {

  if (!user || !member) return false;

  if (member.status !== "ACTIVE") return false;

  if (!VALID_ROLES.includes(member.role)) return false;

  if (
    typeof member.memberId !== "string" ||
    !member.memberId.trim()
  ) return false;

  if (
    typeof member.displayName !== "string" ||
    !member.displayName.trim()
  ) return false;

  return true;

}


/* =========================================
   AUTHENTICATION GUARD
========================================= */

export function requireAuth(options = {}) {

  const allowedRoles =
    options.roles || VALID_ROLES;

  return new Promise((resolve, reject) => {

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {

        unsubscribe();

        if (!user) {

          await redirectToLogin();

          reject(new Error("NOT_AUTHENTICATED"));

          return;

        }

        try {

          const memberRef =
            doc(db, "members", user.uid);

          const snapshot =
            await getDocFromServer(memberRef);

          if (!snapshot.exists()) {

            throw new Error("MEMBER_NOT_FOUND");

          }

          const member = snapshot.data();

          if (!validateMember(user, member)) {

            throw new Error("INVALID_MEMBER");

          }

          if (!allowedRoles.includes(member.role)) {

            throw new Error("ACCESS_DENIED");

          }

          resolve({

            ...member,

            uid: user.uid

          });

        } catch (error) {

          console.error(
            "[NidSight Auth Guard]",
            error.code || error.message
          );

          await redirectToLogin();

          reject(error);

        }

      },

      async (error) => {

        await redirectToLogin();

        reject(error);

      }

    );

  });

}


/* =========================================
   LIVE ACCOUNT MONITOR
========================================= */

export function monitorAccount(
  uid,
  onUpdate,
  allowedRoles = VALID_ROLES
) {

  const memberRef =
    doc(db, "members", uid);

  const stopMemberMonitor = onSnapshot(

    memberRef,

    (snapshot) => {

      const user = auth.currentUser;

      if (
        !user ||
        user.uid !== uid ||
        !snapshot.exists()
      ) {

        redirectToLogin();

        return;

      }

      const member = snapshot.data();

      if (
        !validateMember(user, member) ||
        !allowedRoles.includes(member.role)
      ) {

        redirectToLogin();

        return;

      }

      onUpdate({

        ...member,

        uid

      });

    },

    (error) => {

      console.error(
        "[NidSight Account Monitor]",
        error.code
      );

      redirectToLogin();

    }

  );

  const stopAuthMonitor = onAuthStateChanged(
    auth,
    (user) => {

      if (!user || user.uid !== uid) {

        redirectToLogin();

      }

    }
  );

  return () => {

    stopMemberMonitor();

    stopAuthMonitor();

  };

}


/* =========================================
   ROLE CHECK
========================================= */

export function isAdmin(member) {

  return ["OWNER", "ADMIN"].includes(
    member?.role
  );

}


export function isOwner(member) {

  return member?.role === "OWNER";

}


/* =========================================
   LOGOUT
========================================= */

export async function logout() {

  await redirectToLogin();

}
