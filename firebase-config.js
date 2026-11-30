/**
 * CodeStart — Firebase Configuration & Unified Data Engine
 * 
 * SETUP INSTRUCTIONS:
 * 1. Create a project at https://console.firebase.google.com
 * 2. Enable Authentication → Email/Password
 * 3. Create a Firestore Database
 * 4. (Optional) Enable Firebase Storage for profile photos
 * 5. Replace the placeholder values below with your project credentials
 * 
 * If credentials are not set, CodeStart runs in local-only mode using
 * localStorage. All features work, but data is browser-local.
 */
(function () {
  "use strict";

  // ─────────────────────────────────────────────────────────
  // 1. Firebase Credentials — Replace with YOUR project config
  // ─────────────────────────────────────────────────────────
  const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
  };

  const isConfigured = firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY";

  let fbApp = null;
  let fbAuth = null;
  let fbDb = null;
  let fbStorage = null;

  if (isConfigured && typeof firebase !== "undefined") {
    try {
      if (!firebase.apps.length) {
        fbApp = firebase.initializeApp(firebaseConfig);
      } else {
        fbApp = firebase.app();
      }
      fbAuth = firebase.auth();
      fbDb = firebase.firestore();
      if (firebase.storage) {
        fbStorage = firebase.storage();
      }
      // Enable offline persistence for Firestore
      fbDb.enablePersistence({ synchronizeTabs: true }).catch(function (err) {
        if (err.code !== "failed-precondition" && err.code !== "unimplemented") {
          console.warn("[CodeStart] Firestore persistence error:", err);
        }
      });
      console.log("🔥 [CodeStart] Firebase connected successfully!");
    } catch (e) {
      console.warn("⚠️ [CodeStart] Firebase init error, running in local mode:", e);
    }
  } else {
    console.log("ℹ️ [CodeStart] Running in local mode (Firebase not configured)");
  }

  const isLive = isConfigured && !!fbDb && !!fbAuth;

  // ─────────────────────────────────────────────────────────
  // 2. Avatar & Color Utilities
  // ─────────────────────────────────────────────────────────
  const AVATAR_PALETTES = [
    { bg: "linear-gradient(135deg, #3b82f6, #1d4ed8)", color: "#fff" },
    { bg: "linear-gradient(135deg, #8b5cf6, #6d28d9)", color: "#fff" },
    { bg: "linear-gradient(135deg, #ec4899, #be185d)", color: "#fff" },
    { bg: "linear-gradient(135deg, #10b981, #047857)", color: "#fff" },
    { bg: "linear-gradient(135deg, #f59e0b, #b45309)", color: "#fff" },
    { bg: "linear-gradient(135deg, #06b6d4, #0e7490)", color: "#fff" },
    { bg: "linear-gradient(135deg, #ef4444, #b91c1c)", color: "#fff" },
    { bg: "linear-gradient(135deg, #6366f1, #4338ca)", color: "#fff" }
  ];

  function getAvatarStyle(name) {
    if (!name) name = "User";
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
  }

  function getInitials(name) {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function renderAvatarHtml(nameOrUrl, size, extraClass) {
    size = size || 40;
    extraClass = extraClass || "";
    // If nameOrUrl looks like a URL, render an image avatar
    if (nameOrUrl && (nameOrUrl.startsWith("http") || nameOrUrl.startsWith("data:"))) {
      return '<div class="user-avatar-circle ' + extraClass + '" style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;overflow:hidden;flex-shrink:0;box-shadow:0 2px 10px rgba(0,0,0,0.25);"><img src="' + escapeAttr(nameOrUrl) + '" alt="Avatar" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.innerHTML=\'' + getInitials("User") + '\';this.parentElement.style.display=\'flex\';this.parentElement.style.alignItems=\'center\';this.parentElement.style.justifyContent=\'center\';this.parentElement.style.fontWeight=\'700\';this.parentElement.style.background=\'linear-gradient(135deg,#3b82f6,#1d4ed8)\';this.parentElement.style.color=\'#fff\';"></div>';
    }
    var style = getAvatarStyle(nameOrUrl);
    var initials = getInitials(nameOrUrl);
    var fontSize = Math.round(size * 0.42);
    return '<div class="user-avatar-circle ' + extraClass + '" style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;background:' + style.bg + ';color:' + style.color + ';display:flex;align-items:center;justify-content:center;font-weight:700;font-size:' + fontSize + 'px;user-select:none;box-shadow:0 2px 10px rgba(0,0,0,0.25);flex-shrink:0;">' + initials + '</div>';
  }

  function escapeHtml(text) {
    if (!text) return "";
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function escapeAttr(text) {
    if (!text) return "";
    return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // ─────────────────────────────────────────────────────────
  // 3. Firebase Error Translations
  // ─────────────────────────────────────────────────────────
  const FIREBASE_ERROR_MAP = {
    "auth/email-already-in-use": "This email is already registered. Please login instead.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/user-not-found": "No account found with this email. Please sign up.",
    "auth/wrong-password": "Incorrect password. Please try again.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/user-disabled": "This account has been disabled. Please contact support.",
    "auth/invalid-credential": "Invalid email or password. Please check and try again.",
    "auth/network-request-failed": "Network error. Please check your connection.",
    "auth/popup-closed-by-user": "Sign-in popup was closed. Please try again.",
    "auth/requires-recent-login": "Please log out and log back in to perform this action."
  };

  function friendlyError(err) {
    if (!err) return "An unknown error occurred.";
    var code = err.code || "";
    return FIREBASE_ERROR_MAP[code] || err.message || "An error occurred. Please try again.";
  }

  // ─────────────────────────────────────────────────────────
  // 4. Time Formatting Utilities
  // ─────────────────────────────────────────────────────────
  function formatTimeAgo(timestamp) {
    if (!timestamp) return "Recently";
    var ts = timestamp;
    if (timestamp.toDate) ts = timestamp.toDate().getTime();
    else if (timestamp.seconds) ts = timestamp.seconds * 1000;
    var sec = Math.floor((Date.now() - ts) / 1000);
    if (sec < 0) return "Just now";
    if (sec < 60) return "Just now";
    var min = Math.floor(sec / 60);
    if (min < 60) return min + "m ago";
    var hr = Math.floor(min / 60);
    if (hr < 24) return hr + "h ago";
    var days = Math.floor(hr / 24);
    if (days < 7) return days + "d ago";
    if (days < 30) return Math.floor(days / 7) + "w ago";
    return new Date(ts).toLocaleDateString();
  }

  function formatLastSeen(timestamp) {
    if (!timestamp) return "Unknown";
    var ts = timestamp;
    if (timestamp.toDate) ts = timestamp.toDate().getTime();
    else if (timestamp.seconds) ts = timestamp.seconds * 1000;
    var sec = Math.floor((Date.now() - ts) / 1000);
    if (sec < 120) return "Online now";
    if (sec < 3600) return "Active " + Math.floor(sec / 60) + "m ago";
    if (sec < 86400) return "Active " + Math.floor(sec / 3600) + "h ago";
    return "Active " + Math.floor(sec / 86400) + "d ago";
  }

  // ─────────────────────────────────────────────────────────
  // 5. Local Storage Helpers (Fallback Mode)
  // ─────────────────────────────────────────────────────────
  function getLocalUsers() {
    try { return JSON.parse(localStorage.getItem("users")) || {}; }
    catch (e) { return {}; }
  }
  function saveLocalUsers(users) {
    localStorage.setItem("users", JSON.stringify(users));
  }

  // Seed mock data for local-only mode (first run only)
  function seedLocalDataIfNeeded() {
    if (localStorage.getItem("codestart_seeded_v2")) return;

    var users = getLocalUsers();
    var sampleUsers = {
      alex_dev: {
        email: "alex@codestart.dev",
        profile: {
          username: "alex_dev", fullname: "Alex Rivera", level: "Advanced",
          language: "Java", age: 22, bio: "Fullstack dev & Java enthusiast.",
          joinedAt: "Jan 2026", streak: 12
        },
        scores: { java_MCQ1: { score: 10, total: 10 }, java_MCQ2: { score: 10, total: 10 }, java_blank1: { score: 5, total: 5 }, python_MCQ1: { score: 9, total: 10 } }
      },
      sarah_code: {
        email: "sarah@codestart.dev",
        profile: {
          username: "sarah_code", fullname: "Sarah Chen", level: "Intermediate",
          language: "Python", age: 21, bio: "Data science explorer & Python lover.",
          joinedAt: "Feb 2026", streak: 9
        },
        scores: { python_MCQ1: { score: 10, total: 10 }, python_MCQ2: { score: 10, total: 10 }, python_blank1: { score: 5, total: 5 }, javascript_MCQ1: { score: 9, total: 10 } }
      },
      code_ninja: {
        email: "ninja@codestart.dev",
        profile: {
          username: "code_ninja", fullname: "Aarav Patel", level: "Advanced",
          language: "JavaScript", age: 23, bio: "Speed coder. React & Node architect.",
          joinedAt: "Dec 2025", streak: 15
        },
        scores: { javascript_MCQ1: { score: 10, total: 10 }, javascript_MCQ2: { score: 10, total: 10 }, javascript_blank1: { score: 5, total: 5 }, javascript_blank2: { score: 5, total: 5 } }
      },
      dev_vikram: {
        email: "vikram@codestart.dev",
        profile: {
          username: "dev_vikram", fullname: "Vikram Sharma", level: "Beginner",
          language: "C++", age: 20, bio: "CS student climbing the C++ mastery ladder.",
          joinedAt: "Feb 2026", streak: 5
        },
        scores: { "c++_MCQ1": { score: 9, total: 10 }, "c++_blank1": { score: 4, total: 5 }, C_MCQ1: { score: 8, total: 10 } }
      }
    };

    var updated = false;
    for (var u in sampleUsers) {
      if (!users[u]) { users[u] = sampleUsers[u]; updated = true; }
    }
    if (updated) saveLocalUsers(users);

    // Seed community posts
    if (!localStorage.getItem("codestart_posts")) {
      var posts = [
        { id: "post_1", authorUsername: "alex_dev", authorName: "Alex Rivera", badge: "Java Master ☕", language: "Java", score: 100, content: "Just completed the Java Advanced Quiz with a perfect 100%! 🔥🚀", createdAt: Date.now() - 1000 * 60 * 35, likes: ["sarah_code", "code_ninja"], comments: [{ id: "c_1", authorUsername: "sarah_code", authorName: "Sarah Chen", text: "Congrats Alex!", createdAt: Date.now() - 1000 * 60 * 18 }] },
        { id: "post_2", authorUsername: "sarah_code", authorName: "Sarah Chen", badge: "Python Prodigy 🐍", language: "Python", score: 95, content: "Built a real-time Fibonacci generator and tested it in the compiler!", createdAt: Date.now() - 1000 * 60 * 120, likes: ["alex_dev"], comments: [] },
        { id: "post_3", authorUsername: "code_ninja", authorName: "Aarav Patel", badge: "JavaScript Ninja 🥷", language: "JavaScript", score: 100, content: "7-day streak achieved! 🏆 Crushed all JavaScript exercises!", createdAt: Date.now() - 1000 * 60 * 60 * 14, likes: ["alex_dev", "sarah_code", "dev_vikram"], comments: [] }
      ];
      localStorage.setItem("codestart_posts", JSON.stringify(posts));
    }

    // Seed chat messages
    if (!localStorage.getItem("codestart_chats")) {
      var chats = { general: [
        { id: "m_1", sender: "sarah_code", senderName: "Sarah Chen", text: "Hey everyone! 👋 Welcome to CodeStart Chat!", timestamp: Date.now() - 1000 * 60 * 60 * 2 },
        { id: "m_2", sender: "alex_dev", senderName: "Alex Rivera", text: "Awesome to have real-time discussion here!", timestamp: Date.now() - 1000 * 60 * 50 },
        { id: "m_3", sender: "code_ninja", senderName: "Aarav Patel", text: "Working on async JS right now! 🚀", timestamp: Date.now() - 1000 * 60 * 20 }
      ]};
      localStorage.setItem("codestart_chats", JSON.stringify(chats));
    }

    localStorage.setItem("codestart_seeded_v2", "true");
  }

  // Only seed in local mode
  if (!isLive) seedLocalDataIfNeeded();

  // ─────────────────────────────────────────────────────────
  // 6. Unified CodeStart API
  // ─────────────────────────────────────────────────────────
  window.CodeStart = {
    isLiveCloud: isLive,
    firebase: { app: fbApp, auth: fbAuth, db: fbDb, storage: fbStorage },
    escapeHtml: escapeHtml,
    formatTimeAgo: formatTimeAgo,
    formatLastSeen: formatLastSeen,
    friendlyError: friendlyError,

    // ── Avatar helpers ──
    getAvatarStyle: getAvatarStyle,
    getInitials: getInitials,
    renderAvatarHtml: renderAvatarHtml,

    // ── Current user helpers ──
    getCurrentUsername: function () {
      return localStorage.getItem("currentUser") || null;
    },

    getCurrentUid: function () {
      if (isLive && fbAuth.currentUser) return fbAuth.currentUser.uid;
      return localStorage.getItem("codestart_uid") || this.getCurrentUsername();
    },

    getCurrentUserProfile: function () {
      var uname = this.getCurrentUsername();
      if (!uname) return null;
      var users = getLocalUsers();
      return users[uname] && users[uname].profile ? users[uname].profile : { username: uname, fullname: uname };
    },

    // ─────────────────────────────────────────────────────
    // AUTH: Login / Signup / Logout / Password Reset
    // ─────────────────────────────────────────────────────
    async login(emailOrUsername, password) {
      // Firebase Auth login
      if (isLive && emailOrUsername.includes("@")) {
        try {
          var cred = await fbAuth.signInWithEmailAndPassword(emailOrUsername, password);
          var uid = cred.user.uid;
          // Fetch user doc from Firestore
          var doc = await fbDb.collection("users").doc(uid).get();
          var data = doc.exists ? doc.data() : {};
          var username = data.username || emailOrUsername.split("@")[0];

          // Update lastActive & online status
          await fbDb.collection("users").doc(uid).update({
            isOnline: true,
            lastActive: firebase.firestore.FieldValue.serverTimestamp()
          }).catch(function () {});

          // Save to localStorage for quick access
          localStorage.setItem("currentUser", username);
          localStorage.setItem("codestart_uid", uid);
          
          // Sync profile locally
          var users = getLocalUsers();
          if (!users[username]) users[username] = { scores: {} };
          if (data.profile || data.fullname) {
            users[username].profile = data.profile || {
              username: username,
              fullname: data.fullname || username,
              level: data.level || "Beginner",
              language: data.language || "General",
              bio: data.bio || "",
              age: data.age || null,
              joinedAt: data.joinedAt || new Date().toLocaleDateString("en-US", { month: "short", year: "numeric" })
            };
          }
          users[username].firebaseUid = uid;
          saveLocalUsers(users);

          return { success: true, user: username, uid: uid };
        } catch (err) {
          throw new Error(friendlyError(err));
        }
      }

      // Firebase Auth login by username (lookup email first)
      if (isLive && !emailOrUsername.includes("@")) {
        try {
          var snap = await fbDb.collection("users")
            .where("username", "==", emailOrUsername.toLowerCase())
            .limit(1).get();
          if (!snap.empty) {
            var userDoc = snap.docs[0].data();
            if (userDoc.email) {
              return await this.login(userDoc.email, password);
            }
          }
        } catch (e) {
          // Fall through to local check
        }
      }

      // Local fallback login
      var users = getLocalUsers();
      var matchedUser = null;
      for (var u in users) {
        if (
          (u.toLowerCase() === emailOrUsername.toLowerCase() ||
           (users[u].email && users[u].email.toLowerCase() === emailOrUsername.toLowerCase())) &&
          users[u].password === password
        ) {
          matchedUser = u;
          break;
        }
      }

      if (matchedUser) {
        localStorage.setItem("currentUser", matchedUser);
        return { success: true, user: matchedUser };
      }

      throw new Error("Invalid username/email or password.");
    },

    async signup(formData) {
      // formData: { username, email, password, fullname, age, level, language }
      var username = (formData.username || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
      var email = (formData.email || "").trim();
      var password = formData.password || "";
      var fullname = (formData.fullname || username).trim();

      if (!username || username.length < 3) throw new Error("Username must be at least 3 characters.");
      if (!email || !email.includes("@")) throw new Error("Please enter a valid email address.");
      if (!password || password.length < 6) throw new Error("Password must be at least 6 characters.");

      // Check username uniqueness
      if (isLive) {
        var existCheck = await fbDb.collection("users")
          .where("username", "==", username).limit(1).get();
        if (!existCheck.empty) throw new Error("Username '" + username + "' is already taken.");
      } else {
        var localUsers = getLocalUsers();
        if (localUsers[username]) throw new Error("Username '" + username + "' is already taken.");
      }

      var uid = null;
      var now = new Date();
      var joinedAt = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });

      var profileData = {
        username: username,
        fullname: fullname,
        email: email,
        age: formData.age ? parseInt(formData.age, 10) : null,
        level: formData.level || "Beginner",
        language: formData.language || "General",
        bio: "",
        photoURL: "",
        joinedAt: joinedAt,
        lastActive: now.toISOString(),
        totalScore: 0,
        totalExercises: 0,
        totalMCQs: 0,
        totalQuizzes: 0,
        streak: 1,
        longestStreak: 1,
        isOnline: true,
        createdAt: now.toISOString()
      };

      // Firebase Auth signup
      if (isLive) {
        try {
          var cred = await fbAuth.createUserWithEmailAndPassword(email, password);
          uid = cred.user.uid;

          // Update display name
          await cred.user.updateProfile({ displayName: fullname });

          // Create Firestore user document
          profileData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
          profileData.lastActive = firebase.firestore.FieldValue.serverTimestamp();
          await fbDb.collection("users").doc(uid).set(profileData);
        } catch (err) {
          throw new Error(friendlyError(err));
        }
      }

      // Save locally
      var users = getLocalUsers();
      users[username] = {
        email: email,
        firebaseUid: uid,
        profile: { ...profileData, createdAt: now.toISOString(), lastActive: now.toISOString() },
        scores: {},
        gamification: {
          xp: 0,
          streak: { current: 1, longest: 1, lastActiveDate: "" },
          badges: [],
          codeRunCount: 0,
          languagesUsed: []
        }
      };
      // Do NOT store password in localStorage in live mode
      if (!isLive) {
        users[username].password = password;
      }
      saveLocalUsers(users);
      localStorage.setItem("currentUser", username);
      if (uid) localStorage.setItem("codestart_uid", uid);

      return { success: true, user: username, uid: uid };
    },

    logout: function () {
      var uid = this.getCurrentUid();
      if (isLive && fbAuth) {
        // Update online status before signing out
        if (uid && fbDb) {
          fbDb.collection("users").doc(uid).update({
            isOnline: false,
            lastActive: firebase.firestore.FieldValue.serverTimestamp()
          }).catch(function () {});
        }
        try { fbAuth.signOut(); } catch (e) {}
      }
      localStorage.removeItem("currentUser");
      localStorage.removeItem("codestart_uid");
      window.location.href = "Login.html";
    },

    async resetPassword(email) {
      if (!isLive) throw new Error("Password reset requires Firebase configuration.");
      try {
        await fbAuth.sendPasswordResetEmail(email);
        return { success: true };
      } catch (err) {
        throw new Error(friendlyError(err));
      }
    },

    // Auth state observer
    onAuthStateChanged: function (callback) {
      if (isLive && fbAuth) {
        return fbAuth.onAuthStateChanged(callback);
      }
      // Local fallback — call immediately with pseudo user
      var uname = this.getCurrentUsername();
      if (callback) callback(uname ? { uid: uname, displayName: uname } : null);
      return function () {}; // unsubscribe no-op
    },

    // ─────────────────────────────────────────────────────
    // PROFILE: Get / Save / Update / Photo Upload
    // ─────────────────────────────────────────────────────
    async getUser(usernameOrUid) {
      // Try local first
      var users = getLocalUsers();
      if (users[usernameOrUid]) return users[usernameOrUid];

      // Try Firestore by UID
      if (isLive) {
        try {
          var doc = await fbDb.collection("users").doc(usernameOrUid).get();
          if (doc.exists) {
            var data = doc.data();
            return { profile: data, scores: data.scores || {}, firebaseUid: doc.id };
          }
          // Try by username
          var snap = await fbDb.collection("users").where("username", "==", usernameOrUid).limit(1).get();
          if (!snap.empty) {
            var d = snap.docs[0].data();
            return { profile: d, scores: d.scores || {}, firebaseUid: snap.docs[0].id };
          }
        } catch (e) {
          console.warn("[CodeStart] getUser error:", e);
        }
      }

      return null;
    },

    async saveProfile(profileData) {
      var currentUser = this.getCurrentUsername();
      if (!currentUser) throw new Error("Not logged in");

      // Save locally
      var users = getLocalUsers();
      if (!users[currentUser]) users[currentUser] = { scores: {} };
      users[currentUser].profile = {
        ...(users[currentUser].profile || {}),
        ...profileData,
        username: currentUser
      };
      saveLocalUsers(users);

      // Sync to Firestore
      if (isLive && fbDb) {
        var uid = this.getCurrentUid();
        if (uid) {
          try {
            await fbDb.collection("users").doc(uid).set(
              { ...profileData, username: currentUser, lastActive: firebase.firestore.FieldValue.serverTimestamp() },
              { merge: true }
            );
          } catch (e) {
            console.warn("[CodeStart] Firestore saveProfile error:", e);
          }
        }
      }

      return users[currentUser].profile;
    },

    async uploadProfilePhoto(file) {
      if (!isLive || !fbStorage) throw new Error("Photo upload requires Firebase Storage configuration.");
      var uid = this.getCurrentUid();
      if (!uid) throw new Error("Not logged in");

      // Validate
      if (!file.type.startsWith("image/")) throw new Error("Please select an image file.");
      if (file.size > 5 * 1024 * 1024) throw new Error("Image must be under 5 MB.");

      var ref = fbStorage.ref("avatars/" + uid + "/profile." + file.name.split(".").pop());
      var snapshot = await ref.put(file);
      var downloadURL = await snapshot.ref.getDownloadURL();

      // Update Firestore
      await fbDb.collection("users").doc(uid).update({ photoURL: downloadURL });

      // Update local
      var username = this.getCurrentUsername();
      var users = getLocalUsers();
      if (users[username] && users[username].profile) {
        users[username].profile.photoURL = downloadURL;
        saveLocalUsers(users);
      }

      return downloadURL;
    },

    // Update lastActive (call on meaningful activity)
    async recordActivity() {
      if (isLive && fbDb) {
        var uid = this.getCurrentUid();
        if (uid) {
          fbDb.collection("users").doc(uid).update({
            lastActive: firebase.firestore.FieldValue.serverTimestamp(),
            isOnline: true
          }).catch(function () {});
        }
      }
    },

    // ─────────────────────────────────────────────────────
    // COMMUNITY: Posts / Likes / Comments
    // ─────────────────────────────────────────────────────
    async getPosts(filterLang, sortBy, limitCount) {
      filterLang = filterLang || "all";
      sortBy = sortBy || "latest";
      limitCount = limitCount || 50;

      if (isLive) {
        try {
          var query = fbDb.collection("posts").orderBy("createdAt", "desc").limit(limitCount);
          if (filterLang && filterLang !== "all") {
            query = fbDb.collection("posts")
              .where("language", "==", filterLang.charAt(0).toUpperCase() + filterLang.slice(1))
              .orderBy("createdAt", "desc").limit(limitCount);
          }
          var snap = await query.get();
          var posts = [];
          snap.forEach(function (doc) {
            posts.push({ id: doc.id, ...doc.data() });
          });

          if (sortBy === "popular") {
            posts.sort(function (a, b) { return (b.likeCount || 0) - (a.likeCount || 0); });
          }

          return posts;
        } catch (e) {
          console.warn("[CodeStart] Firestore getPosts error:", e);
        }
      }

      // Local fallback
      var posts = [];
      try { posts = JSON.parse(localStorage.getItem("codestart_posts")) || []; } catch (e) {}
      posts.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
      if (filterLang && filterLang !== "all") {
        posts = posts.filter(function (p) {
          return p.language && p.language.toLowerCase() === filterLang.toLowerCase();
        });
      }
      if (sortBy === "popular") {
        posts.sort(function (a, b) { return (b.likes ? b.likes.length : 0) - (a.likes ? a.likes.length : 0); });
      }
      return posts.slice(0, limitCount);
    },

    async createPost(postData) {
      var currentUser = this.getCurrentUsername();
      var uid = this.getCurrentUid();
      if (!currentUser) throw new Error("Please log in to post.");
      if (!postData.content || !postData.content.trim()) throw new Error("Post content cannot be empty.");
      if (postData.content.length > 1000) throw new Error("Post is too long (max 1000 characters).");

      var profile = this.getCurrentUserProfile();
      var authorName = profile.fullname || currentUser;

      var newPost = {
        authorUid: uid || currentUser,
        authorUsername: currentUser,
        authorName: authorName,
        authorPhotoURL: profile.photoURL || "",
        content: postData.content.trim(),
        language: postData.language || "General",
        score: postData.score || null,
        badge: postData.badge || (postData.language ? postData.language + " Coder" : "Developer"),
        createdAt: Date.now(),
        likes: [],
        likeCount: 0,
        commentCount: 0,
        comments: []
      };

      if (isLive) {
        try {
          newPost.createdAt = firebase.firestore.FieldValue.serverTimestamp();
          var docRef = await fbDb.collection("posts").add(newPost);
          newPost.id = docRef.id;
          newPost.createdAt = Date.now(); // for immediate UI
          return newPost;
        } catch (e) {
          console.warn("[CodeStart] Firestore createPost error:", e);
        }
      }

      // Local fallback
      newPost.id = "post_" + Date.now();
      var posts = [];
      try { posts = JSON.parse(localStorage.getItem("codestart_posts")) || []; } catch (e) {}
      posts.unshift(newPost);
      localStorage.setItem("codestart_posts", JSON.stringify(posts));
      return newPost;
    },

    async toggleLike(postId) {
      var currentUser = this.getCurrentUsername();
      var uid = this.getCurrentUid();
      if (!currentUser) throw new Error("Please log in to like posts.");

      if (isLive) {
        try {
          var likeRef = fbDb.collection("posts").doc(postId).collection("likes").doc(uid);
          var likeDoc = await likeRef.get();
          var isLiked;
          if (likeDoc.exists) {
            await likeRef.delete();
            await fbDb.collection("posts").doc(postId).update({
              likeCount: firebase.firestore.FieldValue.increment(-1)
            });
            isLiked = false;
          } else {
            await likeRef.set({ uid: uid, username: currentUser, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
            await fbDb.collection("posts").doc(postId).update({
              likeCount: firebase.firestore.FieldValue.increment(1)
            });
            isLiked = true;
          }
          var postDoc = await fbDb.collection("posts").doc(postId).get();
          var count = postDoc.exists ? (postDoc.data().likeCount || 0) : 0;
          return { isLiked: isLiked, count: count };
        } catch (e) {
          console.warn("[CodeStart] Firestore toggleLike error:", e);
        }
      }

      // Local fallback
      var posts = [];
      try { posts = JSON.parse(localStorage.getItem("codestart_posts")) || []; } catch (e) {}
      var post = posts.find(function (p) { return p.id === postId; });
      if (!post) throw new Error("Post not found");

      if (!post.likes) post.likes = [];
      var idx = post.likes.indexOf(currentUser);
      var isLikedLocal;
      if (idx > -1) { post.likes.splice(idx, 1); isLikedLocal = false; }
      else { post.likes.push(currentUser); isLikedLocal = true; }
      localStorage.setItem("codestart_posts", JSON.stringify(posts));
      return { isLiked: isLikedLocal, count: post.likes.length };
    },

    async addComment(postId, text) {
      var currentUser = this.getCurrentUsername();
      var uid = this.getCurrentUid();
      if (!currentUser) throw new Error("Please log in to comment.");
      if (!text || !text.trim()) throw new Error("Comment cannot be empty.");
      if (text.length > 500) throw new Error("Comment is too long (max 500 characters).");

      var profile = this.getCurrentUserProfile();
      var authorName = profile.fullname || currentUser;

      var comment = {
        authorUid: uid || currentUser,
        authorUsername: currentUser,
        authorName: authorName,
        text: text.trim(),
        createdAt: Date.now()
      };

      if (isLive) {
        try {
          comment.createdAt = firebase.firestore.FieldValue.serverTimestamp();
          var docRef = await fbDb.collection("posts").doc(postId).collection("comments").add(comment);
          comment.id = docRef.id;
          comment.createdAt = Date.now();
          await fbDb.collection("posts").doc(postId).update({
            commentCount: firebase.firestore.FieldValue.increment(1)
          });
          return comment;
        } catch (e) {
          console.warn("[CodeStart] Firestore addComment error:", e);
        }
      }

      // Local fallback
      comment.id = "c_" + Date.now();
      var posts = [];
      try { posts = JSON.parse(localStorage.getItem("codestart_posts")) || []; } catch (e) {}
      var post = posts.find(function (p) { return p.id === postId; });
      if (!post) throw new Error("Post not found");
      if (!post.comments) post.comments = [];
      post.comments.push(comment);
      localStorage.setItem("codestart_posts", JSON.stringify(posts));
      return comment;
    },

    async getComments(postId, limitCount) {
      limitCount = limitCount || 50;
      if (isLive) {
        try {
          var snap = await fbDb.collection("posts").doc(postId).collection("comments")
            .orderBy("createdAt", "asc").limit(limitCount).get();
          var comments = [];
          snap.forEach(function (doc) { comments.push({ id: doc.id, ...doc.data() }); });
          return comments;
        } catch (e) {}
      }
      // Local
      var posts = [];
      try { posts = JSON.parse(localStorage.getItem("codestart_posts")) || []; } catch (e) {}
      var post = posts.find(function (p) { return p.id === postId; });
      return post ? (post.comments || []) : [];
    },

    async deletePost(postId) {
      var currentUser = this.getCurrentUsername();
      var uid = this.getCurrentUid();

      if (isLive) {
        try {
          var doc = await fbDb.collection("posts").doc(postId).get();
          if (!doc.exists) throw new Error("Post not found");
          var data = doc.data();
          if (data.authorUid !== uid && data.authorUsername !== currentUser) {
            throw new Error("You can only delete your own posts.");
          }
          await fbDb.collection("posts").doc(postId).delete();
          return true;
        } catch (e) {
          if (e.message.includes("only delete")) throw e;
          console.warn("[CodeStart] Firestore deletePost error:", e);
        }
      }

      // Local fallback
      var posts = [];
      try { posts = JSON.parse(localStorage.getItem("codestart_posts")) || []; } catch (e) {}
      var post = posts.find(function (p) { return p.id === postId; });
      if (!post) throw new Error("Post not found");
      if (post.authorUsername !== currentUser && currentUser !== "admin") {
        throw new Error("You can only delete your own posts.");
      }
      posts = posts.filter(function (p) { return p.id !== postId; });
      localStorage.setItem("codestart_posts", JSON.stringify(posts));
      return true;
    },

    async deleteComment(postId, commentId) {
      var currentUser = this.getCurrentUsername();
      var uid = this.getCurrentUid();

      if (isLive) {
        try {
          var commentDoc = await fbDb.collection("posts").doc(postId).collection("comments").doc(commentId).get();
          if (!commentDoc.exists) throw new Error("Comment not found");
          var cData = commentDoc.data();
          if (cData.authorUid !== uid && cData.authorUsername !== currentUser) {
            throw new Error("You can only delete your own comments.");
          }
          await fbDb.collection("posts").doc(postId).collection("comments").doc(commentId).delete();
          await fbDb.collection("posts").doc(postId).update({ commentCount: firebase.firestore.FieldValue.increment(-1) });
          return true;
        } catch (e) { throw e; }
      }
      return false;
    },

    // Check if current user liked a post
    async hasLiked(postId) {
      var uid = this.getCurrentUid();
      if (!uid) return false;
      if (isLive) {
        try {
          var doc = await fbDb.collection("posts").doc(postId).collection("likes").doc(uid).get();
          return doc.exists;
        } catch (e) { return false; }
      }
      // Local
      var currentUser = this.getCurrentUsername();
      var posts = [];
      try { posts = JSON.parse(localStorage.getItem("codestart_posts")) || []; } catch (e) {}
      var post = posts.find(function (p) { return p.id === postId; });
      return post && post.likes ? post.likes.includes(currentUser) : false;
    },

    // ─────────────────────────────────────────────────────
    // CHAT: Real-time Private Messaging
    // ─────────────────────────────────────────────────────
    getChatId: function (uid1, uid2) {
      // Deterministic chat ID for two users
      var a = String(uid1).toLowerCase();
      var b = String(uid2).toLowerCase();
      return a < b ? a + "_" + b : b + "_" + a;
    },

    getChatMessages: function (channelId) {
      var chats = {};
      try { chats = JSON.parse(localStorage.getItem("codestart_chats")) || {}; } catch (e) {}
      return chats[channelId] || [];
    },

    async sendChatMessage(channelId, text) {
      var currentUser = this.getCurrentUsername();
      var uid = this.getCurrentUid();
      if (!currentUser) throw new Error("Please log in to chat.");
      if (!text || !text.trim()) throw new Error("Message cannot be empty.");
      if (text.length > 2000) throw new Error("Message is too long (max 2000 characters).");

      var profile = this.getCurrentUserProfile();
      var senderName = profile.fullname || currentUser;

      var msg = {
        senderId: uid || currentUser,
        sender: currentUser,
        senderName: senderName,
        text: text.trim(),
        timestamp: Date.now(),
        read: false
      };

      if (isLive) {
        try {
          msg.timestamp = firebase.firestore.FieldValue.serverTimestamp();
          await fbDb.collection("chats").doc(channelId).collection("messages").add(msg);
          // Update chat metadata
          await fbDb.collection("chats").doc(channelId).set({
            lastMessage: text.trim().substring(0, 100),
            lastMessageAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
          msg.timestamp = Date.now();
          msg.id = "m_" + Date.now();
          return msg;
        } catch (e) {
          console.warn("[CodeStart] Firestore sendMessage error:", e);
        }
      }

      // Local fallback
      msg.id = "m_" + Date.now();
      var chats = {};
      try { chats = JSON.parse(localStorage.getItem("codestart_chats")) || {}; } catch (e) {}
      if (!chats[channelId]) chats[channelId] = [];
      chats[channelId].push(msg);
      localStorage.setItem("codestart_chats", JSON.stringify(chats));

      window.dispatchEvent(new CustomEvent("codestart_new_message", { detail: { channelId: channelId, msg: msg } }));
      return msg;
    },

    // Listen to realtime chat messages (returns unsubscribe function)
    onChatMessages: function (channelId, callback) {
      if (isLive && fbDb) {
        return fbDb.collection("chats").doc(channelId).collection("messages")
          .orderBy("timestamp", "asc")
          .onSnapshot(function (snap) {
            var messages = [];
            snap.forEach(function (doc) { messages.push({ id: doc.id, ...doc.data() }); });
            callback(messages);
          });
      }
      // Local fallback — just call once
      callback(this.getChatMessages(channelId));
      return function () {};
    },

    // Mark messages as read
    async markChatRead(channelId) {
      if (!isLive) return;
      var uid = this.getCurrentUid();
      if (!uid) return;
      try {
        var snap = await fbDb.collection("chats").doc(channelId).collection("messages")
          .where("read", "==", false)
          .where("senderId", "!=", uid)
          .get();
        var batch = fbDb.batch();
        snap.forEach(function (doc) { batch.update(doc.ref, { read: true }); });
        if (!snap.empty) await batch.commit();
      } catch (e) {}
    },

    // Get unread count for a chat
    async getUnreadCount(channelId) {
      if (!isLive) return 0;
      var uid = this.getCurrentUid();
      if (!uid) return 0;
      try {
        var snap = await fbDb.collection("chats").doc(channelId).collection("messages")
          .where("read", "==", false)
          .where("senderId", "!=", uid)
          .get();
        return snap.size;
      } catch (e) { return 0; }
    },

    // ─────────────────────────────────────────────────────
    // USER SEARCH
    // ─────────────────────────────────────────────────────
    async searchUsers(searchTerm, limitCount) {
      searchTerm = (searchTerm || "").toLowerCase().trim();
      limitCount = limitCount || 20;
      if (!searchTerm) return [];

      if (isLive) {
        try {
          // Search by username prefix
          var snap = await fbDb.collection("users")
            .where("username", ">=", searchTerm)
            .where("username", "<=", searchTerm + "\uf8ff")
            .limit(limitCount).get();
          var results = [];
          snap.forEach(function (doc) {
            results.push({ uid: doc.id, ...doc.data() });
          });
          return results;
        } catch (e) {
          console.warn("[CodeStart] searchUsers error:", e);
        }
      }

      // Local fallback
      var users = getLocalUsers();
      var currentUser = this.getCurrentUsername();
      var results = [];
      for (var u in users) {
        if (u === currentUser) continue;
        var p = users[u].profile || {};
        if (u.toLowerCase().includes(searchTerm) || (p.fullname && p.fullname.toLowerCase().includes(searchTerm))) {
          results.push({ uid: u, username: u, fullname: p.fullname || u, language: p.language || "General", level: p.level || "Beginner", photoURL: p.photoURL || "" });
        }
      }
      return results.slice(0, limitCount);
    },

    // Get all users (for sidebar, leaderboard)
    async getAllUsers(limitCount) {
      limitCount = limitCount || 100;
      if (isLive) {
        try {
          var snap = await fbDb.collection("users").limit(limitCount).get();
          var results = [];
          snap.forEach(function (doc) { results.push({ uid: doc.id, ...doc.data() }); });
          return results;
        } catch (e) {}
      }
      // Local
      var users = getLocalUsers();
      var list = [];
      for (var u in users) {
        var p = users[u].profile || {};
        list.push({ uid: u, username: u, ...p, scores: users[u].scores || {} });
      }
      return list;
    },

    // ─────────────────────────────────────────────────────
    // LEADERBOARD
    // ─────────────────────────────────────────────────────
    getLeaderboard: function (filterLang) {
      filterLang = filterLang || "all";
      var users = getLocalUsers();
      var leaderboard = [];

      for (var username in users) {
        var u = users[username];
        var profile = u.profile || {};
        var scores = u.scores || {};

        var totalScore = 0, maxPossible = 0, exerciseCount = 0;

        for (var key in scores) {
          var s = scores[key];
          var parts = key.split("_");
          var lang = parts[0];

          if (filterLang === "all" || (lang && lang.toLowerCase() === filterLang.toLowerCase())) {
            totalScore += s.score || 0;
            maxPossible += s.total || 0;
            exerciseCount++;
          }
        }

        var avgPercent = maxPossible > 0 ? Math.round((totalScore / maxPossible) * 100) : 0;
        var totalXP = (exerciseCount * 45) + (totalScore * 10);

        leaderboard.push({
          username: username,
          fullname: profile.fullname || username,
          level: profile.level || "Beginner",
          language: profile.language || "General",
          streak: profile.streak || (u.gamification ? u.gamification.streak.current : 1),
          exercisesDone: exerciseCount,
          avgPercent: avgPercent,
          totalXP: totalXP,
          photoURL: profile.photoURL || ""
        });
      }

      leaderboard.sort(function (a, b) {
        if (b.avgPercent !== a.avgPercent) return b.avgPercent - a.avgPercent;
        return b.totalXP - a.totalXP;
      });

      return leaderboard;
    },

    // ─────────────────────────────────────────────────────
    // SCORES: Save / Read exercise scores
    // ─────────────────────────────────────────────────────
    saveScore: function (exerciseKey, score, total) {
      var currentUser = this.getCurrentUsername();
      if (!currentUser) return;

      var users = getLocalUsers();
      if (!users[currentUser]) users[currentUser] = { scores: {} };
      if (!users[currentUser].scores) users[currentUser].scores = {};
      users[currentUser].scores[exerciseKey] = { score: score, total: total, timestamp: Date.now() };
      saveLocalUsers(users);

      // Sync to Firestore
      if (isLive && fbDb) {
        var uid = this.getCurrentUid();
        if (uid) {
          var update = {};
          update["scores." + exerciseKey] = { score: score, total: total, timestamp: firebase.firestore.FieldValue.serverTimestamp() };
          fbDb.collection("users").doc(uid).update(update).catch(function () {});
        }
      }
    },

    // ─────────────────────────────────────────────────────
    // COMPILER RUN HISTORY
    // ─────────────────────────────────────────────────────
    saveCompilerRun: function (lang, code, output, execTime) {
      var currentUser = this.getCurrentUsername() || "guest";
      var key = "codestart_runs_" + currentUser + "_" + lang;
      var runs = [];
      try { runs = JSON.parse(localStorage.getItem(key)) || []; } catch (e) {}

      var newRun = {
        id: "run_" + Date.now(),
        lang: lang,
        code: code.trim().substring(0, 5000),
        output: (output || "").trim().substring(0, 300),
        execTime: execTime || "0ms",
        status: output && !output.includes("Error") ? "success" : "error",
        timestamp: Date.now()
      };

      runs.unshift(newRun);
      if (runs.length > 5) runs = runs.slice(0, 5);
      localStorage.setItem(key, JSON.stringify(runs));

      // Sync to Firestore (last 5 only)
      if (isLive && fbDb) {
        var uid = this.getCurrentUid();
        if (uid) {
          fbDb.collection("compilerRuns").add({
            uid: uid,
            username: currentUser,
            lang: lang,
            status: newRun.status,
            execTime: execTime || "0ms",
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
          }).catch(function () {});
        }
      }

      return runs;
    },

    getCompilerRuns: function (lang) {
      var currentUser = this.getCurrentUsername() || "guest";
      var key = "codestart_runs_" + currentUser + "_" + lang;
      try { return JSON.parse(localStorage.getItem(key)) || []; } catch (e) { return []; }
    },

    // Get all recent compiler runs across all languages
    getAllRecentRuns: function (maxCount) {
      maxCount = maxCount || 5;
      var currentUser = this.getCurrentUsername() || "guest";
      var langs = ["c", "cpp", "java", "javascript", "python"];
      var allRuns = [];
      langs.forEach(function (lang) {
        var key = "codestart_runs_" + currentUser + "_" + lang;
        try {
          var runs = JSON.parse(localStorage.getItem(key)) || [];
          runs.forEach(function (r) { r.lang = lang; allRuns.push(r); });
        } catch (e) {}
      });
      allRuns.sort(function (a, b) { return (b.timestamp || 0) - (a.timestamp || 0); });
      return allRuns.slice(0, maxCount);
    },

    // ─────────────────────────────────────────────────────
    // LOCALSTORAGE MIGRATION (old data → Firestore)
    // ─────────────────────────────────────────────────────
    async migrateLocalData() {
      if (!isLive) return;
      if (localStorage.getItem("codestart_migrated")) return;

      var currentUser = this.getCurrentUsername();
      var uid = this.getCurrentUid();
      if (!currentUser || !uid) return;

      var users = getLocalUsers();
      var userData = users[currentUser];
      if (!userData) return;

      try {
        // Migrate profile data
        if (userData.profile) {
          await fbDb.collection("users").doc(uid).set({
            ...userData.profile,
            username: currentUser,
            lastActive: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });
        }

        // Migrate scores
        if (userData.scores && Object.keys(userData.scores).length > 0) {
          var scoresUpdate = {};
          for (var key in userData.scores) {
            scoresUpdate["scores." + key] = userData.scores[key];
          }
          await fbDb.collection("users").doc(uid).update(scoresUpdate);
        }

        localStorage.setItem("codestart_migrated", "true");
        console.log("[CodeStart] Local data migrated to Firestore successfully.");
      } catch (e) {
        console.warn("[CodeStart] Migration error:", e);
      }
    }
  };

  // ─────────────────────────────────────────────────────────
  // 7. Auto-init: Auth state listener & migration
  // ─────────────────────────────────────────────────────────
  if (isLive && fbAuth) {
    fbAuth.onAuthStateChanged(function (user) {
      if (user) {
        localStorage.setItem("codestart_uid", user.uid);
        // Try migration
        window.CodeStart.migrateLocalData();
      }
    });
  }

})();
