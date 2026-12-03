/**
 * WPIRONMAN Command Palette (Cmd/Ctrl + K) & Terminal Easter Egg
 * Replaces the floating bottom-left button with a zero-clutter keyboard & rightside-docked palette.
 */
(function () {
  'use strict';

  function runWhenIdle(task, timeout = 1200) {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => task(), { timeout });
      return;
    }
    setTimeout(task, 500);
  }

  const COMMANDS = [
    { group: '快捷操作', id: 'search', title: '搜索全站文章', desc: '打开本地全文检索面板', keywords: 'search find post article 搜索 文章', icon: 'fas fa-search', action: 'search' },
    { group: '快捷操作', id: 'theme', title: '切换亮色 / 暗色模式', desc: '同步全站明暗外观', keywords: 'dark light theme mode 暗色 亮色 夜间', icon: 'fas fa-adjust', action: 'theme' },
    { group: '快捷操作', id: 'top', title: '回到页面顶部', desc: '平滑滚动至页面顶端', keywords: 'top up scroll 顶部', icon: 'fas fa-arrow-up', action: 'top' },
    { group: '博客导航', id: 'home', title: '首页', desc: 'WPIRONMAN 博客主站', keywords: 'home index blog 首页 博客', icon: 'fas fa-home', href: '/', pjax: true },
    { group: '博客导航', id: 'categories', title: '文章分类', desc: '按领域浏览技术文章', keywords: 'categories category 分类', icon: 'fas fa-folder-open', href: '/categories/', pjax: true },
    { group: '博客导航', id: 'tags', title: '标签索引', desc: '按主题与文章数检索全部标签', keywords: 'tags tag index 标签', icon: 'fas fa-tags', href: '/tags/', pjax: true },
    { group: '博客导航', id: 'archives', title: '时间归档', desc: '按发布时间线浏览全部文章', keywords: 'archives timeline 归档', icon: 'fas fa-archive', href: '/archives/', pjax: true },
    { group: '博客导航', id: 'link', title: '友情链接', desc: '独立技术博客与知识站点索引', keywords: 'link friends 友链 博客', icon: 'fas fa-circle-user', href: '/link/', pjax: true },
    { group: '博客导航', id: 'about', title: '关于我', desc: '个人介绍、研究方向与联系方式', keywords: 'about me profile 关于', icon: 'fas fa-circle-user', href: '/about/', pjax: false },
    { group: '项目与子站', id: 'projects', title: '项目主页', desc: '浏览全部公开项目与真实系统界面', keywords: 'projects portfolio 项目', icon: 'fas fa-layer-group', href: '/projects/', pjax: false },
    { group: '项目与子站', id: 'academic-sub', title: '学术助手 Academic Submission', desc: 'CCF/XR 截稿倒计时、选刊与顶会前沿论文', keywords: 'academic submission deadline ccf 学术助手 截稿', icon: 'fas fa-book-open', href: '/projects/academic-submission/', pjax: false },
    { group: '项目与子站', id: 'skills', title: 'WPIRONMAN Skills 目录', desc: '可下载科研、文档与工程 AI Skill 市场', keywords: 'skills marketplace agent 技能集', icon: 'fas fa-layer-group', href: '/skills/', pjax: false },
    { group: '项目与子站', id: 'academic', title: '学术主页', desc: '中英双语科研简历、发表论文与荣誉', keywords: 'academic homepage paper cv 学术主页 论文', icon: 'fas fa-book-open', href: '/academic/', pjax: false },
    { group: '项目与子站', id: 'meetingmind', title: '智会助手 MeetingMind', desc: 'Android 全场景 AI 会议智能体', keywords: 'meetingmind android 智会助手 会议', icon: 'fas fa-video', href: '/projects/meetingmind/', pjax: false },
    { group: '项目与子站', id: 'codex-pwa', title: 'Codex Remote PWA', desc: '移动端远程 Codex 会话控制台', keywords: 'codex pwa remote 远程', icon: 'fas fa-code', href: '/projects/codex-remote-pwa/', pjax: false },
    { group: '项目与子站', id: 'construction', title: '工地安全检测工作台', desc: 'Qwen2.5-VL 施工安全隐患视觉检测', keywords: 'construction detection vision 工地 检测', icon: 'fas fa-search', href: '/construction-detection/', pjax: false },
    { group: '项目与子站', id: 'galaxy', title: 'AI 知识星系', desc: '3D 交互式 AI 知识图谱', keywords: 'galaxy 3d 星系', icon: 'fas fa-layer-group', href: '/galaxy/', pjax: false },
    { group: '外部服务', id: 'api', title: 'AI 中转控制台', desc: 'api.wpironman.top', keywords: 'api gateway console 中转 控制台', icon: 'fas fa-terminal', href: 'https://api.wpironman.top', external: true },
    { group: '外部服务', id: 'chat', title: 'WPIRONMAN Chat', desc: 'chat.wpironman.top', keywords: 'chat llm 对话', icon: 'fas fa-comments', href: 'https://chat.wpironman.top/', external: true }
  ];

  let overlay = null;
  let inputEl = null;
  let listEl = null;
  let statusEl = null;
  let filtered = COMMANDS.slice();
  let activeIndex = 0;

  function navigateTo(item) {
    closePalette();
    if (item.action === 'search') {
      const searchBtn = document.querySelector('#search-button .search, #search-button');
      if (searchBtn) searchBtn.click();
      return;
    }
    if (item.action === 'theme') {
      const darkBtn = document.getElementById('darkmode');
      if (darkBtn) darkBtn.click();
      return;
    }
    if (item.action === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (item.external) {
      window.open(item.href, '_blank', 'noopener,noreferrer');
      return;
    }
    if (item.pjax && window.pjax && typeof window.pjax.loadUrl === 'function') {
      window.pjax.loadUrl(item.href);
      return;
    }
    window.location.href = item.href;
  }

  function runTerminalShortcut(raw) {
    const cmd = raw.replace(/^>\s*/, '').trim().toLowerCase();
    const routes = {
      home: '/',
      projects: '/projects/',
      skills: '/skills/',
      academic: '/academic/',
      about: '/about/',
      tags: '/tags/',
      categories: '/categories/',
      link: '/link/'
    };
    if (!cmd || cmd === 'help') {
      statusEl.textContent = '终端快捷命令：> home | projects | skills | academic | tags | categories | about | dark';
      return true;
    }
    if (cmd === 'dark' || cmd === 'light' || cmd === 'theme') {
      navigateTo({ action: 'theme' });
      return true;
    }
    if (cmd === 'clear') {
      inputEl.value = '';
      renderList('');
      return true;
    }
    if (cmd.includes('rm') && cmd.includes('-rf')) {
      statusEl.textContent = '⚠️ 安全拦截：禁止在本站执行破坏性命令。';
      return true;
    }
    if (routes[cmd]) {
      closePalette();
      window.location.href = routes[cmd];
      return true;
    }
    statusEl.textContent = `未识别终端命令：${cmd}（输入 > help 查看列表）`;
    return true;
  }

  function renderList(query) {
    const q = query.trim().toLowerCase();
    if (q.startsWith('>')) {
      filtered = [];
      listEl.innerHTML = '<div class="wp-cmd__hint">极客终端模式：按 Enter 执行（支持 <code>home</code> / <code>projects</code> / <code>skills</code> / <code>academic</code> / <code>about</code> / <code>dark</code> / <code>help</code>）</div>';
      statusEl.textContent = '终端模式 · Enter 执行';
      return;
    }

    filtered = !q
      ? COMMANDS.slice()
      : COMMANDS.filter((item) =>
          `${item.title} ${item.desc} ${item.keywords} ${item.group}`.toLowerCase().includes(q)
        );

    activeIndex = 0;

    if (!filtered.length) {
      listEl.innerHTML = '<div class="wp-cmd__hint">未找到匹配指令，试试直接打开「搜索全站文章」或输入 <code>&gt; help</code>。</div>';
      statusEl.textContent = '0 个结果';
      return;
    }

    let html = '';
    let lastGroup = '';
    filtered.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        html += `<div class="wp-cmd__group">${item.group}</div>`;
      }
      html += `
        <button type="button" class="wp-cmd__item${idx === 0 ? ' is-active' : ''}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === 0 ? 'true' : 'false'}">
          <span class="wp-cmd__icon"><i class="${item.icon}" aria-hidden="true"></i></span>
          <span class="wp-cmd__meta">
            <strong>${item.title}</strong>
            <span>${item.desc}</span>
          </span>
          <span class="wp-cmd__badge">${item.external ? '↗' : '↵'}</span>
        </button>
      `;
    });

    listEl.innerHTML = html;
    statusEl.textContent = `${filtered.length} 条指令 · ↑↓ 选择 · Enter 跳转 · 输入 > 进入终端`;
  }

  function setActive(index) {
    if (!filtered.length) return;
    activeIndex = (index + filtered.length) % filtered.length;
    const buttons = listEl.querySelectorAll('.wp-cmd__item');
    buttons.forEach((btn, idx) => {
      const active = idx === activeIndex;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
      if (active) btn.scrollIntoView({ block: 'nearest' });
    });
  }

  function ensurePalette() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.id = 'wp-cmd-palette';
    overlay.className = 'wp-cmd-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'WPIRONMAN 快捷命令面板');
    overlay.hidden = true;

    overlay.innerHTML = `
      <div class="wp-cmd-dialog">
        <div class="wp-cmd__bar">
          <i class="fas fa-terminal wp-cmd__prompt" aria-hidden="true"></i>
          <input type="search" class="wp-cmd__input" placeholder="跳转到页面、项目或动作…（输入 > 使用终端命令）" autocomplete="off" spellcheck="false" aria-label="快捷命令搜索">
          <kbd class="wp-cmd__esc">ESC</kbd>
        </div>
        <div class="wp-cmd__list" role="listbox"></div>
        <div class="wp-cmd__foot">
          <span class="wp-cmd__status"></span>
          <span class="wp-cmd__kbd">⌘K / Ctrl+K</span>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    inputEl = overlay.querySelector('.wp-cmd__input');
    listEl = overlay.querySelector('.wp-cmd__list');
    statusEl = overlay.querySelector('.wp-cmd__status');

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closePalette();
      const btn = e.target.closest('.wp-cmd__item');
      if (btn) {
        const idx = Number(btn.dataset.cmdIdx);
        if (filtered[idx]) navigateTo(filtered[idx]);
      }
    });

    inputEl.addEventListener('input', () => renderList(inputEl.value));
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive(activeIndex - 1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (inputEl.value.trim().startsWith('>')) {
          runTerminalShortcut(inputEl.value);
        } else if (filtered[activeIndex]) {
          navigateTo(filtered[activeIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closePalette();
      }
    });
  }

  function openPalette() {
    ensurePalette();
    overlay.hidden = false;
    inputEl.value = '';
    renderList('');
    requestAnimationFrame(() => inputEl.focus());
  }

  function closePalette() {
    if (!overlay) return;
    overlay.hidden = true;
  }

  function mountRightsideTrigger() {
    const dock = document.getElementById('rightside-config-show');
    if (!dock || document.getElementById('wp-cmd-trigger')) return;
    const btn = document.createElement('button');
    btn.id = 'wp-cmd-trigger';
    btn.type = 'button';
    btn.title = '快捷命令面板 (⌘K / Ctrl+K)';
    btn.setAttribute('aria-label', '打开快捷命令面板');
    btn.innerHTML = '<i class="fas fa-terminal" aria-hidden="true"></i>';
    btn.addEventListener('click', openPalette);
    dock.insertBefore(btn, dock.firstChild);
  }

  function bindGlobalShortcut() {
    if (window.__wpCmdPaletteBound) return;
    window.__wpCmdPaletteBound = true;

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (overlay && !overlay.hidden) closePalette();
        else openPalette();
      } else if (e.key === 'Escape' && overlay && !overlay.hidden) {
        closePalette();
      }
    });
  }

  function init() {
    bindGlobalShortcut();
    mountRightsideTrigger();
  }

  document.addEventListener('DOMContentLoaded', () => {
    runWhenIdle(init);
  });

  document.addEventListener('pjax:complete', () => {
    runWhenIdle(mountRightsideTrigger, 800);
  });
})();
