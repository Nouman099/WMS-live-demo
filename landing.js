/* =====================================================
   WMS — Landing Page Logic | landing.js
   ===================================================== */

'use strict';

// ── On Load: check if already logged in ──────────────
(function checkSession() {
  const session = getSession();
  if (session) {
    // Update navbar button
    const navBtn = document.getElementById('openLoginBtn');
    if (navBtn) {
      navBtn.innerHTML = '<span>📊</span> Go to Portal';
      navBtn.onclick = () => redirectToPortal(session.role);
    }
    // Update hero button
    const heroBtn = document.querySelector('.hero-actions .btn-primary');
    if (heroBtn) {
      heroBtn.innerHTML = '<span>🚀</span> Go to Portal';
      heroBtn.onclick = () => redirectToPortal(session.role);
    }
  }
})();

// ── Navbar Scroll Effect ──────────────────────────────
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// ── Hamburger Toggle ──────────────────────────────────
function toggleNav() {
  document.getElementById('navLinks').classList.toggle('open');
}

// ── Login Modal ───────────────────────────────────────
function openLogin() {
  document.getElementById('loginModal').classList.add('active');
  setTimeout(() => document.getElementById('loginUsername').focus(), 300);
}
function closeLogin() {
  document.getElementById('loginModal').classList.remove('active');
  document.getElementById('loginForm').reset();
  document.getElementById('loginError').classList.add('hidden');
}

// Close modal on overlay click
document.getElementById('loginModal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('loginModal')) closeLogin();
});

// Escape key closes modal
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLogin();
});

// ── Toggle Password Visibility ────────────────────────
function togglePassword() {
  const input = document.getElementById('loginPassword');
  const btn   = document.getElementById('togglePw');
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁️';
  }
}

// ── Handle Login Form Submit ──────────────────────────
function handleLogin(e) {
  e.preventDefault();
  const username  = document.getElementById('loginUsername').value.trim();
  const password  = document.getElementById('loginPassword').value;
  const loginBtn  = document.getElementById('loginBtn');
  const loginErr  = document.getElementById('loginError');
  const btnText   = document.getElementById('loginBtnText');

  // Loading state
  loginBtn.disabled = true;
  btnText.textContent = 'Signing in…';

  setTimeout(() => {
    const user = loginUser(username, password);
    if (user) {
      saveSession(user);
      showToast(`Welcome back, ${user.fullName}! 👋`, 'success');
      setTimeout(() => redirectToPortal(user.role), 800);
    } else {
      loginErr.classList.remove('hidden');
      loginBtn.disabled = false;
      btnText.textContent = 'Sign In';
      // Shake animation
      document.querySelector('.login-modal').style.animation = 'shake 0.4s ease';
      setTimeout(() => document.querySelector('.login-modal').style.animation = '', 400);
    }
  }, 600);
}

// ── Quick Demo Login ──────────────────────────────────
function quickLogin(username, password) {
  document.getElementById('loginUsername').value = username;
  document.getElementById('loginPassword').value = password;
  openLogin();
  setTimeout(() => {
    const user = loginUser(username, password);
    if (user) {
      saveSession(user);
      showToast(`Logging in as ${user.fullName}… 🚀`, 'success');
      setTimeout(() => redirectToPortal(user.role), 800);
    }
  }, 300);
}

// ── Particle Background ───────────────────────────────
(function createParticles() {
  const container = document.getElementById('bgParticles');
  if (!container) return;
  const count = window.innerWidth > 768 ? 18 : 8;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 6 + 2;
    p.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${Math.random() * 100}%;
      animation-duration: ${Math.random() * 15 + 10}s;
      animation-delay: ${Math.random() * 10}s;
      opacity: ${Math.random() * 0.6 + 0.1};
    `;
    container.appendChild(p);
  }
})();

// ── Smooth Scroll for Nav Links ───────────────────────
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      document.getElementById('navLinks').classList.remove('open');
    }
  });
});

// ── Intersection Observer for Animations ──────────────
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.animation = 'fadeIn 0.5s ease forwards';
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.feature-card, .role-card, .tech-card, .team-card, .rule-item').forEach(el => {
  el.style.opacity = '0';
  observer.observe(el);
});

// Add shake keyframe dynamically
const shakeStyle = document.createElement('style');
shakeStyle.textContent = `
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    20%       { transform: translateX(-8px); }
    40%       { transform: translateX(8px); }
    60%       { transform: translateX(-5px); }
    80%       { transform: translateX(5px); }
  }
`;
document.head.appendChild(shakeStyle);
