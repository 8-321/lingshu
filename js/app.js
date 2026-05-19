// ============================================
// 灵枢 - LingShu - 中文 AI Skill 中枢
// App Logic
// ============================================

// === State ===
let currentView = 'home';
let advancedMode = false;
let favorites = JSON.parse(localStorage.getItem('lingshu_favorites') || '[]');
let searchResults = [];
let quizAnswers = [];
let quizStep = 0;
let carouselTimer = null;
let carouselIndex = 0;

const placeholders = [
  '我想做一个小红书选题助手',
  '我想把视频拆成爆款脚本',
  '我想生成一个设计灵感板',
  '我想整理我的日记和复盘',
  '我想做公众号封面',
  '我想快速做一个副业方案',
  '输入你的想法...'
];

// === Init ===
document.addEventListener('DOMContentLoaded', () => {
  renderHome();
  startCarousel();
});

// === View Switching ===
function showView(view) {
  currentView = view;
  document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
  const target = document.getElementById('view-' + view);
  if (target) target.style.display = 'block';

  // Update nav active state
  document.querySelectorAll('.nav-link').forEach(l => {
    l.classList.remove('active');
    if (l.dataset.view === view) l.classList.add('active');
  });

  // Render view content
  switch(view) {
    case 'home': renderHome(); break;
    case 'quiz': startQuiz(); break;
    case 'favorites': renderFavorites(); break;
    case 'kb': renderKB('all'); break;
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// === Home Render ===
function renderHome() {
  // Today's picks
  const picksContainer = document.getElementById('todayPicks');
  if (picksContainer) {
    picksContainer.innerHTML = TODAY_PICKS.map(id => {
      const skill = SKILLS.find(s => s.id === id);
      if (!skill) return '';
      return `
        <div class="pick-card" onclick="openDetail('${skill.id}')">
          <div class="pick-card-title">${skill.title}</div>
          <div class="pick-card-summary">${skill.summary}</div>
        </div>
      `;
    }).join('');
  }

  // Scene entries
  const sceneContainer = document.getElementById('sceneGrid');
  if (sceneContainer) {
    sceneContainer.innerHTML = SCENE_ENTRIES.map(entry => `
      <div class="scene-entry" onclick="searchByIntent('${entry.intent}')">
        <span class="scene-entry-icon">${entry.icon}</span>
        <span class="scene-entry-label">${entry.label}</span>
      </div>
    `).join('');
  }

  // Beginner skills
  const beginnerContainer = document.getElementById('beginnerSkills');
  if (beginnerContainer) {
    const beginnerSkills = SKILLS.filter(s => s.difficulty === '小白可用').slice(0, 6);
    beginnerContainer.innerHTML = beginnerSkills.map(s => renderSkillCard(s)).join('');
  }
}

// === Skill Card HTML ===
function renderSkillCard(skill, showActions = true) {
  const isFav = favorites.includes(skill.id);
  const tagsHtml = skill.tags.map(t => {
    let cls = '';
    if (t === '小白可用') cls = 'beginner';
    else if (t === '设计') cls = 'design';
    else if (t === '自媒体') cls = 'creator';
    else if (t === '高级模式') cls = 'advanced';
    return `<span class="tag ${cls}">${t}</span>`;
  }).join('');

  const importBtn = skill.importMethod === 'zip'
    ? `<button class="btn-sm primary" onclick="event.stopPropagation();importSkill('${skill.id}')">⬇ 下载 Skill</button>`
    : `<button class="btn-sm primary" onclick="event.stopPropagation();importSkill('${skill.id}')">📋 复制 Skill</button>`;

  return `
    <div class="skill-card" onclick="openDetail('${skill.id}')">
      <div class="skill-card-header">
        <div>
          <div class="skill-card-title">${skill.title}</div>
          <div class="skill-card-summary">${skill.summary}</div>
          <div class="skill-card-tags">${tagsHtml}</div>
        </div>
        <div style="font-size:0.75rem;color:var(--text-tertiary);white-space:nowrap;">${skill.time || skill.difficulty}</div>
      </div>
      ${showActions ? `
      <div class="skill-card-actions">
        ${importBtn}
        <button class="btn-sm" onclick="event.stopPropagation();openDetail('${skill.id}')">👁 先预览</button>
        <button class="btn-sm" onclick="event.stopPropagation();toggleFavorite('${skill.id}')">
          ${isFav ? '💛 已收藏' : '🤍 收藏'}
        </button>
      </div>
      ` : ''}
    </div>
  `;
}

// === Detail Panel ===
function openDetail(skillId) {
  const skill = SKILLS.find(s => s.id === skillId);
  if (!skill) return;

  const isFav = favorites.includes(skill.id);
  const advancedInfo = advancedMode ? `
    <div class="advanced-drawer" style="margin-top:16px;">
      <button class="advanced-trigger" onclick="toggleAdvancedDrawer(this)">查看高级信息</button>
      <div class="advanced-content">
        <div class="advanced-inner">
<b>ID:</b> ${skill.id}
<b>分类:</b> ${skill.category || '未分类'}
<b>场景:</b> ${skill.scene || skill.intent || '通用'}
<b>导入方式:</b> ${skill.importMethod || 'copy'}
<b>原始来源:</b> ${skill.source_url || '社区贡献'}
<b>Skill 类型:</b> ${skill.source_type || 'Prompt / SKILL.md'}

${skill.risk ? '<b>风险提示:</b> ' + skill.risk : ''}
        </div>
      </div>
    </div>
  ` : '';

  const content = `
    <h2 class="detail-title">${skill.title}</h2>
    <p class="detail-summary">${skill.summary}</p>

    <div class="detail-section">
      <div class="detail-section-title">适合谁</div>
      <div class="detail-section-content">${skill.who}</div>
    </div>

    <div class="detail-section">
      <div class="detail-section-title">你需要输入</div>
      <div class="detail-section-content">${skill.input}</div>
    </div>

    <div class="detail-section">
      <div class="detail-section-title">它会输出</div>
      <div class="detail-section-content">${skill.output}</div>
    </div>

    <div class="detail-section">
      <div class="detail-section-title">示例输入</div>
      <div class="detail-section-content">${skill.exampleIn}</div>
    </div>

    <div class="detail-section">
      <div class="detail-section-title">示例输出</div>
      <div class="detail-section-content" style="white-space:pre-wrap;">${skill.exampleOut}</div>
    </div>

    ${advancedInfo}

    ${!advancedMode ? `
    <button class="btn btn-ghost" style="margin-top:8px;width:100%;text-align:left;font-size:0.82rem;" onclick="openAdvancedInDetail('${skill.id}')">
      查看高级信息 ▸
    </button>
    ` : ''}

    <div class="detail-actions">
      <button class="btn btn-primary" onclick="importSkill('${skill.id}')">
        ${skill.importMethod === 'zip' ? '⬇ 下载 Skill' : '📋 复制 Skill'}
      </button>
      <button class="btn btn-outline" onclick="toggleFavorite('${skill.id}')">
        ${isFav ? '💛 已收藏' : '🤍 收藏'}
      </button>
    </div>
  `;

  document.getElementById('detailContent').innerHTML = content;
  document.getElementById('detailOverlay').classList.add('active');
  document.getElementById('detailPanel').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeDetail() {
  document.getElementById('detailOverlay').classList.remove('active');
  document.getElementById('detailPanel').classList.remove('active');
  document.body.style.overflow = '';
}

function openAdvancedInDetail(skillId) {
  const skill = SKILLS.find(s => s.id === skillId);
  if (!skill) return;
  const detailContent = document.getElementById('detailContent');

  const advancedHTML = `
    <div class="advanced-drawer">
      <button class="advanced-trigger open" onclick="toggleAdvancedDrawer(this)">查看高级信息</button>
      <div class="advanced-content open">
        <div class="advanced-inner">
<b>ID:</b> ${skill.id}
<b>分类:</b> ${skill.category || '未分类'}
<b>场景:</b> ${skill.scene || skill.intent || '通用'}
<b>导入方式:</b> ${skill.importMethod || 'copy'}
<b>原始来源:</b> ${skill.source_url || '社区贡献'}
<b>Skill 类型:</b> ${skill.source_type || 'Prompt / SKILL.md'}

${skill.risk ? '<b>风险提示:</b> ' + skill.risk : ''}
        </div>
      </div>
    </div>
  `;
  detailContent.insertAdjacentHTML('beforeend', advancedHTML);
  // Remove the trigger button
  const btns = detailContent.querySelectorAll('.btn-ghost');
  btns.forEach(b => { if (b.textContent.includes('查看高级信息')) b.remove(); });
}

function toggleAdvancedDrawer(btn) {
  btn.classList.toggle('open');
  btn.nextElementSibling.classList.toggle('open');
}

// === Import Skill ===
function importSkill(skillId) {
  const skill = SKILLS.find(s => s.id === skillId);
  if (!skill) return;

  if (skill.importMethod === 'zip') {
    showToast('⬇ Skill 文件已准备好，请下载后导入你的 AI 工具。');
  } else {
    const text = `【${skill.title}】\n${skill.summary}\n\n你输入：${skill.input}\n它输出：${skill.output}\n\n示例输入：${skill.exampleIn}\n\n示例输出：\n${skill.exampleOut}\n\n${skill.risk ? '⚠ ' + skill.risk : ''}`;
    navigator.clipboard.writeText(text).then(() => {
      showToast('✅ 已复制到剪贴板！直接粘贴到你的 AI 工具中即可使用。');
    }).catch(() => {
      showToast('✅ Skill 已准备好，请手动复制使用。');
    });
  }
}

// === Favorites ===
function toggleFavorite(skillId) {
  const idx = favorites.indexOf(skillId);
  if (idx > -1) {
    favorites.splice(idx, 1);
    showToast('已取消收藏');
  } else {
    favorites.push(skillId);
    showToast('💛 已收藏');
  }
  localStorage.setItem('lingshu_favorites', JSON.stringify(favorites));
  // Refresh current view
  if (currentView === 'favorites') renderFavorites();
  // Refresh detail panel if open
  if (document.getElementById('detailPanel').classList.contains('active')) {
    openDetail(skillId);
  }
  if (currentView === 'home') renderHome();
}

function clearFavorites() {
  favorites = [];
  localStorage.setItem('lingshu_favorites', JSON.stringify(favorites));
  renderFavorites();
  showToast('收藏已清空');
}

function renderFavorites() {
  const container = document.getElementById('favoritesList');
  const empty = document.getElementById('favoritesEmpty');
  if (!container) return;

  const favSkills = SKILLS.filter(s => favorites.includes(s.id));
  if (favSkills.length === 0) {
    container.innerHTML = '';
    if (empty) empty.style.display = 'block';
  } else {
    if (empty) empty.style.display = 'none';
    container.innerHTML = favSkills.map(s => renderSkillCard(s)).join('');
  }
}

// === Search ===
function doSearch() {
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  if (!query) {
    showToast('请输入你想做什么');
    return;
  }

  // Simple matching: check title, summary, tags, who, input, output, category, intent, scene, exampleIn
  searchResults = SKILLS.filter(s => {
    const text = (s.title + s.summary + s.who + s.input + s.output + s.tags.join(' ') + s.category + s.intent + s.scene + s.exampleIn).toLowerCase();
    return text.includes(query) || fuzzyMatch(query, text);
  });

  if (searchResults.length === 0) {
    // Try broader matching
    const keywords = query.split(/\s+/);
    searchResults = SKILLS.filter(s => {
      const text = (s.title + s.summary + s.who + s.input + s.output + s.tags.join(' ') + s.category + s.intent + s.scene + s.exampleIn).toLowerCase();
      return keywords.some(kw => text.includes(kw));
    });
  }

  showView('search');
  renderSearchResults('all');
}

function fuzzyMatch(query, text) {
  // Simple fuzzy: check if most characters of query appear in order in text
  if (query.length < 2) return false;
  let qi = 0;
  for (let ti = 0; ti < text.length && qi < query.length; ti++) {
    if (text[ti] === query[qi]) qi++;
  }
  return qi >= Math.ceil(query.length * 0.7);
}

function renderSearchResults(filter) {
  const container = document.getElementById('searchResults');
  const empty = document.getElementById('searchEmpty');
  const queryDisplay = document.getElementById('searchQueryDisplay');
  const query = document.getElementById('searchInput').value.trim();

  if (queryDisplay) queryDisplay.textContent = `"${query}"`;

  let results = searchResults;
  if (filter !== 'all') {
    results = results.filter(s => s.tags.includes(filter) || s.difficulty === filter || s.category === filter);
  }

  if (results.length === 0) {
    container.innerHTML = '';
    if (empty) empty.style.display = 'block';
  } else {
    if (empty) empty.style.display = 'none';
    container.innerHTML = results.map(s => renderSkillCard(s)).join('');
  }

  // Update filter pills
  document.querySelectorAll('#searchFilters .filter-pill').forEach(p => {
    p.classList.toggle('active', p.textContent === filter || (filter === 'all' && p.textContent === '全部'));
  });
}

function filterSearch(filter) {
  renderSearchResults(filter);
}

function searchByIntent(intent) {
  searchResults = SKILLS.filter(s => s.intent === intent);
  document.getElementById('searchInput').value = intent;
  showView('search');
  document.getElementById('searchQueryDisplay').textContent = `"${intent}"`;
  renderSearchResults('all');
}

// === Placeholder Carousel ===
function startCarousel() {
  stopCarousel();
  const input = document.getElementById('searchInput');
  if (!input || document.activeElement === input) return;
  carouselTimer = setInterval(() => {
    carouselIndex = (carouselIndex + 1) % placeholders.length;
    input.placeholder = placeholders[carouselIndex];
  }, 3000);
}

function stopCarousel() {
  if (carouselTimer) clearInterval(carouselTimer);
  carouselTimer = null;
}

// === Quiz Flow ===
function startQuiz() {
  quizAnswers = [];
  quizStep = 0;
  renderQuizStep();
}

function renderQuizStep() {
  const area = document.getElementById('quizArea');
  if (!area) return;

  if (quizStep >= QUIZ_QUESTIONS.length) {
    finishQuiz();
    return;
  }

  const question = QUIZ_QUESTIONS[quizStep];

  const dotsHtml = QUIZ_QUESTIONS.map((_, i) => {
    let cls = '';
    if (i < quizStep) cls = 'done';
    else if (i === quizStep) cls = 'current';
    return `<span class="quiz-dot ${cls}"></span>`;
  }).join('');

  area.innerHTML = `
    <div class="quiz-card">
      <div class="quiz-progress">${dotsHtml}</div>
      <div class="quiz-question">${question.q}</div>
      <div class="quiz-options">
        ${question.options.map((opt, i) => `
          <button class="quiz-option" onclick="selectQuizOption('${opt.value}', '${opt.label}', this)" style="animation-delay:${i * 0.06}s">
            ${opt.label}
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

function selectQuizOption(value, label, btn) {
  // Visual feedback
  btn.classList.add('selected');

  quizAnswers.push({ value, label });
  quizStep++;

  setTimeout(() => {
    if (quizStep >= QUIZ_QUESTIONS.length) {
      finishQuiz();
    } else {
      renderQuizStep();
    }
  }, 300);
}

function finishQuiz() {
  const area = document.getElementById('quizArea');
  if (!area) return;

  // Match skills based on quiz answers
  const intentAnswer = quizAnswers[0];
  const outputAnswer = quizAnswers[2];
  const levelAnswer = quizAnswers[3];

  // Scoring system
  let scored = SKILLS.map(s => {
    let score = 0;
    const text = (s.intent + ' ' + s.category + ' ' + s.title + ' ' + s.summary + ' ' + s.tags.join(' ') + ' ' + s.scene + ' ' + s.who + ' ' + s.output).toLowerCase();

    // Intent match
    if (intentAnswer && text.includes(intentAnswer.value)) score += 30;
    if (intentAnswer && text.includes(intentAnswer.label)) score += 20;

    // Output type match
    if (outputAnswer && outputAnswer.value === 'copy' && s.importMethod === 'copy') score += 15;
    if (outputAnswer && outputAnswer.value === 'try' && s.difficulty === '小白可用') score += 20;
    if (outputAnswer && outputAnswer.value === 'process' && (text.includes('流程') || text.includes('计划') || text.includes('步骤'))) score += 15;
    if (outputAnswer && outputAnswer.value === 'design' && s.category === '设计') score += 25;
    if (outputAnswer && outputAnswer.value === 'web' && s.importMethod === 'zip') score += 15;

    // Level match
    if (levelAnswer && levelAnswer.value === 'beginner' && s.difficulty === '小白可用') score += 15;
    if (levelAnswer && levelAnswer.value === 'advanced' && s.difficulty === '需要配置') score += 10;

    // Diversity boost - add some randomness for variety
    score += Math.random() * 8;

    return { skill: s, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top3 = scored.slice(0, 3).map(item => item.skill);

  // If all top scores are too close, shuffle a bit
  if (top3.length > 1 && scored[0].score - scored[2].score < 5) {
    // Keep the top ones but shuffle slightly
  }

  area.innerHTML = `
    <div class="quiz-card">
      <div class="quiz-question" style="font-size:1.1rem;margin-bottom:8px;">推荐给你的 3 个中文 Skill</div>
      <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:24px;">根据你的回答，这些最适合你</p>
      <div class="card-grid">
        ${top3.map((s, i) => `
          <div class="skill-card" onclick="openDetail('${s.id}')" style="animation:fadeUpSlide 0.5s var(--transition-smooth) ${i * 0.1}s both;">
            <div style="display:flex;align-items:flex-start;gap:12px;">
              <span style="font-size:1.5rem;">${['🥇','🥈','🥉'][i]}</span>
              <div style="flex:1;">
                <div class="skill-card-title">${s.title}</div>
                <div class="skill-card-summary">${s.summary}</div>
                <div style="font-size:0.8rem;color:var(--text-tertiary);margin-top:4px;">
                  适合：${s.who.split('。')[0]}
                </div>
              </div>
            </div>
            <div class="skill-card-actions" style="margin-top:12px;">
              <button class="btn-sm primary" onclick="event.stopPropagation();importSkill('${s.id}')">
                ${s.importMethod === 'zip' ? '⬇ 下载' : '📋 复制'}
              </button>
              <button class="btn-sm" onclick="event.stopPropagation();openDetail('${s.id}')">预览</button>
              <button class="btn-sm" onclick="event.stopPropagation();toggleFavorite('${s.id}')">
                ${favorites.includes(s.id) ? '💛' : '🤍'}
              </button>
            </div>
          </div>
        `).join('')}
      </div>
      <div style="margin-top:20px;display:flex;gap:10px;justify-content:center;">
        <button class="btn btn-outline" onclick="startQuiz()">重新回答</button>
        <button class="btn btn-ghost" onclick="showView('home')">返回首页</button>
      </div>
    </div>
  `;
}

// === Publisher Flow ===
function processPublish() {
  const input = document.getElementById('publisherInput').value.trim();
  if (!input) {
    showToast('请先粘贴或上传 Skill 内容');
    return;
  }

  // AI-simulated auto-analysis
  const preview = document.getElementById('publisherPreview');
  preview.style.display = 'block';

  // Extract key info from input
  const titleMatch = input.match(/(?:标题|名称|name|title)[：:]\s*(.+)/i);
  const whoMatch = input.match(/(?:适合|适用|用户|for)[：:]\s*(.+)/i);
  const sceneMatch = input.match(/(?:场景|用途|场景|use[ -]?case)[：:]\s*(.+)/i);

  const title = titleMatch ? titleMatch[1] : '未命名 Skill';
  const who = whoMatch ? whoMatch[1] : '通用用户';
  const scene = sceneMatch ? sceneMatch[1] : '通用场景';

  // Auto-determine tags
  const tags = [];
  const text = input.toLowerCase();
  if (text.includes('小白') || text.includes('简单') || text.includes('新手') || text.includes('容易')) tags.push('小白可用');
  if (text.includes('自媒体') || text.includes('小红书') || text.includes('抖音') || text.includes('视频') || text.includes('公众号')) tags.push('自媒体');
  if (text.includes('设计') || text.includes('配色') || text.includes('海报') || text.includes('排版')) tags.push('设计');
  if (text.includes('效率') || text.includes('整理') || text.includes('自动化') || text.includes('工作流')) tags.push('提效');
  tags.push('中文优化', '有示例');

  const difficulty = (text.includes('高级') || text.includes('配置') || text.includes('代码')) ? '需要配置' : '小白可用';

  preview.innerHTML = `
    <h3 style="color:var(--text-primary);font-family:var(--font-title);margin-bottom:4px;">📋 AI 自动整理预览</h3>
    <p style="color:var(--text-tertiary);font-size:0.8rem;margin-bottom:20px;">确认无误后即可发布</p>

    <div style="background:var(--bg-input);border-radius:var(--radius-md);padding:20px;">
      <div style="margin-bottom:12px;">
        <span style="color:var(--text-tertiary);font-size:0.75rem;">Skill 名称</span>
        <p style="color:var(--text-primary);font-weight:600;font-family:var(--font-title);">${escapeHtml(title)}</p>
      </div>
      <div style="margin-bottom:12px;">
        <span style="color:var(--text-tertiary);font-size:0.75rem;">一句话说明</span>
        <p style="color:var(--text-secondary);">${escapeHtml(input.substring(0, 120))}...</p>
      </div>
      <div style="margin-bottom:12px;">
        <span style="color:var(--text-tertiary);font-size:0.75rem;">适合人群</span>
        <p style="color:var(--text-secondary);">${escapeHtml(who)}</p>
      </div>
      <div style="margin-bottom:12px;">
        <span style="color:var(--text-tertiary);font-size:0.75rem;">使用场景</span>
        <p style="color:var(--text-secondary);">${escapeHtml(scene)}</p>
      </div>
      <div style="margin-bottom:12px;">
        <span style="color:var(--text-tertiary);font-size:0.75rem;">自动标签</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
          ${tags.map(t => `<span class="tag">${t}</span>`).join('')}
        </div>
      </div>
      <div>
        <span style="color:var(--text-tertiary);font-size:0.75rem;">难度</span>
        <span class="tag ${difficulty === '小白可用' ? 'beginner' : ''}" style="margin-left:8px;">${difficulty}</span>
      </div>
    </div>

    <div style="margin-top:20px;display:flex;gap:10px;">
      <button class="btn btn-primary" onclick="confirmPublish()">发布到 Skill 库</button>
      <button class="btn btn-outline" onclick="saveDraft()">存为草稿</button>
      <button class="btn btn-ghost" onclick="clearPublisher()">取消</button>
    </div>
  `;

  preview.scrollIntoView({ behavior: 'smooth' });
}

function confirmPublish() {
  showToast('✅ Skill 已发布到中文 Skill 库！');
  clearPublisher();
  setTimeout(() => showView('home'), 500);
}

function saveDraft() {
  showToast('📝 已存为草稿');
}

function clearPublisher() {
  document.getElementById('publisherInput').value = '';
  document.getElementById('publisherPreview').style.display = 'none';
}

function simulateUpload(type) {
  const input = document.getElementById('publisherInput');
  const messages = {
    'zip': '# 请在此粘贴 zip 文件内容或描述你的 Skill\n\n',
    'html': '<!-- 请在此粘贴 HTML 内容或描述你的 Skill -->\n\n',
    'SKILL.md': '# SKILL.md\n\n## 标题\n\n## 描述\n\n## 适用场景\n\n## 使用说明\n\n',
    'github': '# GitHub 链接或内容\n\nhttps://github.com/\n\n'
  };
  if (!input.value.trim()) {
    input.value = messages[type];
  }
  input.focus();
}

// === Knowledge Base ===
function renderKB(filter) {
  let skills = SKILLS;
  if (filter !== 'all') {
    skills = SKILLS.filter(s => s.intent === filter);
  }

  const container = document.getElementById('kbList');
  if (container) {
    container.innerHTML = skills.map(s => renderSkillCard(s)).join('');
  }

  document.querySelectorAll('#kbFilters .filter-pill').forEach(p => {
    p.classList.toggle('active', p.textContent === filter || (filter === 'all' && p.textContent === '全部'));
  });
}

function filterKB(filter) {
  renderKB(filter);
}

// === Advanced Mode ===
function toggleAdvanced() {
  advancedMode = document.getElementById('advancedToggle').checked;
  // Refresh current view if needed
  if (document.getElementById('detailPanel').classList.contains('active')) {
    const skillId = document.querySelector('.detail-title')?.textContent;
    // Can't easily get skillId from title, just close and reopen approach
  }
}

// === Toast ===
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 2500);
}

// === Helpers ===
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// === Keyboard Shortcuts ===
document.addEventListener('keydown', (e) => {
  // Escape to close detail
  if (e.key === 'Escape') {
    if (document.getElementById('detailPanel').classList.contains('active')) {
      closeDetail();
    }
  }
  // Ctrl+K / Cmd+K to focus search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('searchInput')?.focus();
    showView('home');
  }
});
