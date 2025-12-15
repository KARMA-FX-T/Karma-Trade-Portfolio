(function(){
  if (document.getElementById('sidebar-menu')) return;
  const nav = document.createElement('nav');
  nav.className = 'side-menu';
  nav.id = 'sidebar-menu';
  nav.setAttribute('aria-hidden','true');
  nav.innerHTML = `
    <style>
      .theme-toggle {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px;
        background: rgba(255, 215, 0, 0.08);
        border-radius: 6px;
        margin-bottom: 12px;
        cursor: pointer;
        transition: all 0.3s ease;
        border: none;
        width: 100%;
        color: #d4af37;
        font-weight: 600;
        font-size: 0.95rem;
      }
      .theme-toggle:hover {
        background: rgba(255, 215, 0, 0.15);
      }
      .theme-toggle-switch {
        position: relative;
        width: 35px;
        height: 18px;
        background: #555;
        border-radius: 9px;
        transition: background 0.3s ease;
        margin-left: auto;
      }
      .theme-toggle-switch.light {
        background: #ffd700;
      }
      .theme-toggle-switch::before {
        content: '';
        position: absolute;
        width: 14px;
        height: 14px;
        background: white;
        border-radius: 50%;
        top: 2px;
        left: 2px;
        transition: left 0.3s ease;
      }
      .theme-toggle-switch.light::before {
        left: 19px;
      }
    </style>
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:15px;padding-bottom:15px;border-bottom: 1px solid rgba(212, 175, 55, 0.1)">
      <img src="./images/karma-logo.jpg" alt="KARMA FX-T Logo" style="width:56px;height:56px;object-fit:contain;border-radius:8px;" onerror="this.style.display='none'"/>
      <div>
        <div style="font-weight:700;color:#FFD700;font-size:0.95rem">KARMA FX-T</div>
        <div id="userGreeting" style="font-size:0.75rem;color:rgba(212,175,55,0.7)">Welcome</div>
      </div>
    </div>
    
    <div style="padding-bottom: 12px; border-bottom: 1px solid rgba(212, 175, 55, 0.1); margin-bottom: 12px;">
      <a href="./index.html"><i class="fas fa-home"></i> Home</a>
      <a href="./dashboard.html"><i class="fas fa-chart-pie"></i> Dashboard</a>
      <a href="./login.html" id="authLink"><i class="fas fa-user"></i> <span id="authLinkText">Login</span></a>
    </div>

    <div style="padding: 12px 0; border-bottom: 1px solid rgba(212, 175, 55, 0.1); margin-bottom: 12px;">
      <h4 style="color: #d4af37; font-size: 0.75rem; letter-spacing: 1px; margin: 0 0 8px 0; text-transform: uppercase;">Trading</h4>
      <a href="./forex.html"><i class="fas fa-chart-line"></i> Forex Markets</a>
      <a href="./platform.html"><i class="fas fa-layer-group"></i> Platform</a>
      <a href="./platform-features.html"><i class="fas fa-star"></i> Platform Features</a>
      <a href="./platform-tools.html"><i class="fas fa-wrench"></i> Trading Tools</a>
      <a href="./analysis.html"><i class="fas fa-chart-bar"></i> Analysis</a>
      <a href="./bot.html"><i class="fas fa-robot"></i> Trading Bot</a>
    </div>

    <div style="padding: 12px 0; border-bottom: 1px solid rgba(212, 175, 55, 0.1); margin-bottom: 12px;">
      <h4 style="color: #d4af37; font-size: 0.75rem; letter-spacing: 1px; margin: 0 0 8px 0; text-transform: uppercase;">Education</h4>
      <a href="./education.html"><i class="fas fa-book-open"></i> Education Center</a>
      <a href="./education-basics.html"><i class="fas fa-seedling"></i> Trading Basics</a>
      <a href="./education-advanced.html"><i class="fas fa-rocket"></i> Advanced Strategies</a>
      <a href="./education-mentorship.html"><i class="fas fa-users"></i> Mentorship</a>
      <a href="./mentorship.html"><i class="fas fa-chalkboard-user"></i> Mentor Program</a>
    </div>

    <div style="padding: 12px 0; border-bottom: 1px solid rgba(212, 175, 55, 0.1); margin-bottom: 12px;">
      <h4 style="color: #d4af37; font-size: 0.75rem; letter-spacing: 1px; margin: 0 0 8px 0; text-transform: uppercase;">Community</h4>
      <a href="./community.html"><i class="fas fa-comments"></i> Community</a>
      <a href="./news.html"><i class="fas fa-newspaper"></i> News</a>
      <a href="./strategy-rooms.html"><i class="fas fa-users-cog"></i> Strategy Rooms</a>
    </div>

    <div style="padding: 12px 0; border-bottom: 1px solid rgba(212, 175, 55, 0.1); margin-bottom: 12px;">
      <h4 style="color: #d4af37; font-size: 0.75rem; letter-spacing: 1px; margin: 0 0 8px 0; text-transform: uppercase;">Trading Hub</h4>
      <a href="./trading-leaderboard.html"><i class="fas fa-trophy"></i> Leaderboard</a>
      <a href="./trading-challenge-register.html"><i class="fas fa-flag"></i> Trading Challenge</a>
      <a href="./trade-journal.html"><i class="fas fa-journal-whills"></i> Trade Journal</a>
    </div>

    

    <div style="padding: 12px 0; border-bottom: 1px solid rgba(212, 175, 55, 0.1); margin-bottom: 12px;">
      <h4 style="color: #d4af37; font-size: 0.75rem; letter-spacing: 1px; margin: 0 0 8px 0; text-transform: uppercase;">Account</h4>
      <a href="./settings.html"><i class="fas fa-cogs"></i> Settings</a>
      <a href="./luxury.html"><i class="fas fa-gem"></i> Premium</a>
    </div>

    <div style="padding: 12px 0; border-bottom: 1px solid rgba(212, 175, 55, 0.1); margin-bottom: 12px;">
      <button class="theme-toggle" id="sidebarThemeToggle" onclick="toggleThemeGlobal(event)">
        <i class="fas fa-palette"></i>
        <span>Theme</span>
        <div class="theme-toggle-switch" id="themeSwitch"></div>
      </button>
    </div>

    <div style="padding: 12px 0;">
      <h4 style="color: #d4af37; font-size: 0.75rem; letter-spacing: 1px; margin: 0 0 8px 0; text-transform: uppercase;">More</h4>
      <a href="./about.html"><i class="fas fa-info-circle"></i> About</a>
      <a href="./contact.html"><i class="fas fa-envelope"></i> Contact</a>
    </div>
  `;
  document.body.insertBefore(nav, document.body.firstChild);

  // Update auth link - use site-wide keys
  function updateAuthLink() {
    const token = localStorage.getItem('karma_user_token_v2');
    const userName = localStorage.getItem('karma_user_name');
    const authLink = document.getElementById('authLink');
    const authLinkText = document.getElementById('authLinkText');
    const greeting = document.getElementById('userGreeting');

    if (token && userName) {
      authLink.href = './settings.html';
      authLinkText.textContent = '@' + userName.split(' ')[0];
      greeting.textContent = 'Logged in as ' + userName.split(' ')[0];
    } else {
      authLink.href = './login.html';
      authLinkText.textContent = 'Login';
      greeting.textContent = 'Welcome';
    }
  }

  // Close sidebar when clicking a link
  function attachLinkHandlers() {
    const sidebar = document.getElementById('sidebar-menu');
    const menuToggle = document.getElementById('menuToggle');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (!sidebar) return;
    
    const links = sidebar.querySelectorAll('a');
    links.forEach(link => {
      link.addEventListener('click', function() {
        // Close sidebar and overlay
        sidebar.classList.remove('open');
        sidebar.setAttribute('aria-hidden', 'true');
        if (menuOverlay) {
          menuOverlay.classList.remove('open');
          menuOverlay.hidden = true;
        }
        if (menuToggle) {
          menuToggle.setAttribute('aria-expanded', 'false');
        }
        
        // Scroll to section if there's a hash
        const href = this.getAttribute('href');
        if (href && href.includes('#')) {
          setTimeout(() => {
            const sectionId = href.split('#')[1];
            const section = document.getElementById(sectionId);
            if (section) {
              section.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }, 100);
        }
      });
    });
  }

  // Global theme toggle - works everywhere
  window.toggleThemeGlobal = function(e) {
    if (e) e.preventDefault();
    const current = localStorage.getItem('theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', next);
    
    // Remove both theme classes first
    document.body.classList.remove('light-theme', 'dark-theme');
    
    // Add the appropriate theme class
    if (next === 'light') {
      document.body.classList.add('light-theme');
      // Load light theme stylesheet if not already loaded
      if (!document.getElementById('siteLightStylesheet')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = './light-theme.css';
        link.id = 'siteLightStylesheet';
        document.head.appendChild(link);
      }
    } else {
      document.body.classList.add('dark-theme');
      // Remove light theme stylesheet
      const lightSheet = document.getElementById('siteLightStylesheet');
      if (lightSheet) lightSheet.remove();
    }
    
    // Update switch indicator
    const sw = document.getElementById('themeSwitch');
    if (sw) {
      if (next === 'light') {
        sw.classList.add('light');
      } else {
        sw.classList.remove('light');
      }
    }
    
    // Update floating button if it exists
    const floatingBtn = document.getElementById('siteThemeToggle');
    if (floatingBtn) {
      floatingBtn.textContent = next === 'light' ? '🌙' : '☀️';
    }
  };

  // Alias for backward compatibility
  window.toggleTheme = window.toggleThemeGlobal;

  // Init theme
  function initTheme() {
    const theme = localStorage.getItem('theme') || 'dark';
    document.body.classList.add(theme === 'light' ? 'light-theme' : 'dark-theme');
    const sw = document.getElementById('themeSwitch');
    if (sw) sw.classList.toggle('light', theme === 'light');
  }

  updateAuthLink();
  initTheme();
  attachLinkHandlers();
  window.addEventListener('storage', updateAuthLink);
})();
