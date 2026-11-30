/**
 * CodeStart — Enhanced Auth Logic
 * Firebase Auth with full signup fields + local fallback
 */

let isLogin = true;

// ── DOM Elements ──
const authForm = document.getElementById("authForm");
const title = document.getElementById("formTitle");
const subtitle = document.getElementById("formSubtitle");
const emailGroup = document.getElementById("emailGroup");
const fullnameGroup = document.getElementById("fullnameGroup");
const extraFieldsGroup = document.getElementById("extraFieldsGroup");
const emailInput = document.getElementById("email");
const fullnameInput = document.getElementById("fullname");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const ageInput = document.getElementById("age");
const levelSelect = document.getElementById("level");
const languageSelect = document.getElementById("preferredLanguage");
const submitBtn = document.getElementById("submitBtn");
const toggleQuestion = document.getElementById("toggleQuestion");
const toggleAction = document.getElementById("toggleAction");
const togglePasswordBtn = document.getElementById("togglePasswordBtn");
const strengthWrap = document.getElementById("passwordStrengthWrap");
const strengthFill = document.getElementById("passwordStrengthFill");
const strengthText = document.getElementById("passwordStrengthText");
const rememberMeCheckbox = document.getElementById("rememberMeCheckbox");
const forgotPasswordLink = document.getElementById("forgotPasswordLink");

// ── Remember Me Pre-fill ──
document.addEventListener("DOMContentLoaded", () => {
  const remembered = localStorage.getItem("codestart_remembered_user");
  if (remembered && usernameInput) {
    usernameInput.value = remembered;
  }

  // If already logged in, redirect to dashboard
  const currentUser = localStorage.getItem("currentUser");
  if (currentUser) {
    window.location.href = "dashboard.html";
    return;
  }
});

// ── Toggle Password Visibility ──
if (togglePasswordBtn) {
  togglePasswordBtn.addEventListener("click", () => {
    const isPass = passwordInput.type === "password";
    passwordInput.type = isPass ? "text" : "password";
    togglePasswordBtn.className = isPass
      ? "fa-regular fa-eye-slash toggle-password"
      : "fa-regular fa-eye toggle-password";
  });
}

// ── Password Strength Calculation ──
function evaluatePasswordStrength(pass) {
  if (!pass) return { score: 0, text: "Too short", color: "#64748b", pct: 0 };
  let score = 0;
  if (pass.length >= 6) score += 1;
  if (pass.length >= 10) score += 1;
  if (/[0-9]/.test(pass)) score += 1;
  if (/[a-z]/.test(pass) && /[A-Z]/.test(pass)) score += 1;
  if (/[^A-Za-z0-9]/.test(pass)) score += 1;

  if (score <= 2) {
    return { score, text: "Weak", color: "#ef4444", pct: 33 };
  } else if (score <= 3) {
    return { score, text: "Medium", color: "#f59e0b", pct: 66 };
  } else {
    return { score, text: "Strong 🔥", color: "#10b981", pct: 100 };
  }
}

if (passwordInput) {
  passwordInput.addEventListener("input", () => {
    if (isLogin) return;
    const strength = evaluatePasswordStrength(passwordInput.value);
    if (strengthFill) {
      strengthFill.style.width = strength.pct + "%";
      strengthFill.style.backgroundColor = strength.color;
    }
    if (strengthText) {
      strengthText.textContent = strength.text;
      strengthText.style.color = strength.color;
    }
  });
}

// ── Forgot Password ──
if (forgotPasswordLink) {
  forgotPasswordLink.addEventListener("click", async (e) => {
    e.preventDefault();
    const emailVal = usernameInput.value.trim();
    if (!emailVal.includes("@")) {
      showToast("Please enter your email address in the username field first.", "warning");
      usernameInput.focus();
      return;
    }

    try {
      if (window.CodeStart && window.CodeStart.isLiveCloud) {
        await window.CodeStart.resetPassword(emailVal);
        showToast("Password reset email sent! Check your inbox.", "success");
      } else {
        showToast("Password reset requires Firebase configuration. Please contact support.", "info");
      }
    } catch (err) {
      showToast(err.message || "Unable to send reset email.", "error");
    }
  });
}

// ── Toggle Form Mode (Login vs Sign Up) ──
function toggleForm() {
  const signupGroups = document.querySelectorAll(".signup-only");

  if (isLogin) {
    // Switch to Sign Up
    title.innerText = "Create Account";
    if (subtitle) subtitle.innerText = "Join the CodeStart social learning community";

    signupGroups.forEach(group => {
      group.style.display = "block";
      setTimeout(() => { group.style.opacity = "1"; }, 10);
    });

    if (emailInput) emailInput.setAttribute("required", "true");
    if (fullnameInput) fullnameInput.setAttribute("required", "true");
    if (strengthWrap) strengthWrap.style.display = "block";

    // Change username placeholder
    usernameInput.placeholder = "Choose a Username";
    passwordInput.autocomplete = "new-password";

    submitBtn.innerHTML = `Sign Up <i class="fa-solid fa-arrow-right"></i>`;
    toggleQuestion.innerText = "Already have an account?";
    toggleAction.innerText = "Login";
  } else {
    // Switch to Login
    title.innerText = "Welcome Back";
    if (subtitle) subtitle.innerText = "Login to continue your learning journey";

    signupGroups.forEach(group => {
      group.style.opacity = "0";
      setTimeout(() => { group.style.display = "none"; }, 300);
    });

    if (emailInput) emailInput.removeAttribute("required");
    if (fullnameInput) fullnameInput.removeAttribute("required");
    if (strengthWrap) strengthWrap.style.display = "none";

    usernameInput.placeholder = "Username or Email";
    passwordInput.autocomplete = "current-password";

    submitBtn.innerHTML = `Login <i class="fa-solid fa-arrow-right"></i>`;
    toggleQuestion.innerText = "Don't have an account?";
    toggleAction.innerText = "Sign Up";
  }

  isLogin = !isLogin;
}

// ── Submit Form Handler ──
authForm.addEventListener("submit", async function (e) {
  e.preventDefault();

  const userOrEmail = usernameInput.value.trim();
  const password = passwordInput.value;
  const email = emailInput ? emailInput.value.trim() : "";

  // Remember Me persistence
  if (rememberMeCheckbox && rememberMeCheckbox.checked) {
    localStorage.setItem("codestart_remembered_user", userOrEmail);
  } else {
    localStorage.removeItem("codestart_remembered_user");
  }

  // Prevent double submit
  if (submitBtn.disabled) return;

  // Visual loading state
  const origBtnHtml = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> ${isLogin ? "Signing in..." : "Creating account..."}`;

  try {
    if (isLogin) {
      // ── Login Flow ──
      const result = await window.CodeStart.login(userOrEmail, password);
      showToast(`Welcome back, ${result.user}! 🚀`, "success");

      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 700);
    } else {
      // ── Signup Flow ──
      // Validate
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters long.");
      }

      const username = userOrEmail.replace(/[^a-zA-Z0-9_]/g, "").toLowerCase();
      if (!username || username.length < 3) {
        throw new Error("Username must be at least 3 characters (letters, numbers, underscores).");
      }

      if (!email || !email.includes("@")) {
        throw new Error("Please enter a valid email address.");
      }

      const fullname = fullnameInput ? fullnameInput.value.trim() : username;
      if (!fullname) {
        throw new Error("Please enter your full name.");
      }

      const result = await window.CodeStart.signup({
        username: username,
        email: email,
        password: password,
        fullname: fullname,
        age: ageInput ? ageInput.value : null,
        level: levelSelect ? levelSelect.value : "Beginner",
        language: languageSelect ? languageSelect.value : "General"
      });

      showToast(`Account created! Welcome to CodeStart, ${fullname}! 🎉`, "success");

      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 800);
    }
  } catch (err) {
    showToast(err.message || "An error occurred. Please try again.", "error");
    submitBtn.disabled = false;
    submitBtn.innerHTML = origBtnHtml;
  }
});
