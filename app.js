(function () {
  'use strict';

  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };
  var toastTimer;

  function toast(message) {
    var node = $('#toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.remove('show'); }, 1800);
  }

  // 深浅色切换
  $('#themeButton').addEventListener('click', function () {
    document.body.classList.toggle('dark');
    var dark = document.body.classList.contains('dark');
    this.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
  });

  // 锚点跳转与当前导航
  $$('[data-scroll]').forEach(function (button) {
    button.addEventListener('click', function () {
      $(button.dataset.scroll).scrollIntoView({ behavior: 'smooth' });
    });
  });

  var navLinks = $$('.topbar nav a');
  var sections = navLinks.map(function (link) { return $(link.getAttribute('href')); }).filter(Boolean);
  if ('IntersectionObserver' in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (link) {
          link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-42% 0px -50% 0px' });
    sections.forEach(function (section) { sectionObserver.observe(section); });
  }

  // 四步流程切换。对话内容全部使用原生 HTML/CSS 绘制，避免位图缩放造成模糊。
  var stepData = [
    {
      name: '每日自动打招呼', skill: 'skill-kb-miner',
      autoGreet: true,
      title: '到店餐饮 · 神券包退款 — 今日知识挖掘报告',
      lines: [
        '早上好！今天我已自动完成到店餐饮 · 神券包退款场景的工单挖掘，以下是今日摘要。',
        '候选 QA 1：团购订单退款后，神券包不会自动退款。建议补充：两条链路独立，需单独发起退款申请。',
        '候选 QA 2：神券包部分使用后退款金额如何计算。建议补充：已使用张数按面值扣除，剩余金额原路退回。',
        '候选 QA 3：神券包过期后能否申请退款。建议补充：过期后不支持退款，请在有效期内使用或提前申请。',
        '完整挖掘报告已同步至学城，可回复"审核排序"开始下一步。'
      ],
      action: '查看完整挖掘报告 ↗'
    },
    {
      name: '知识挖掘', skill: 'skill-kb-miner',
      prompt: '帮我挖掘最近一周一级 FAQ 到店餐饮、二级 FAQ 神券包退款的知识问题',
      title: '神券包退款问题 — 知识缺口挖掘报告',
      lines: ['已完成最近一周相关工单分析，初筛出 3 组候选 QA。', '候选 QA 1：团购订单退款后，神券包不会自动退款。', '建议补充：神券包与团购订单为两条独立链路，需要单独发起退款。'],
      action: '查看完整报告详情 ↗'
    },
    {
      name: '审核排序', skill: 'skill-kb-reviewer',
      prompt: '请对刚才生成的候选知识做审核排序，并说明评分和排序依据',
      title: '候选知识审核排序报告',
      lines: ['已按影响范围、出现频次与现有知识覆盖度完成评分。', 'P0：神券包退款路径说明；P1：团购退款与神券包退款的边界说明。', '排序依据已写入审核报告，等待 BPI 确认。'],
      action: '打开审核排序报告 ↗'
    },
    {
      name: '生成发布预览', skill: 'skill-kb-publisher',
      prompt: '优先级为x的缺口审核通过，请对应生成知识初稿与发布预览',
      title: '知识初稿与发布预览',
      lines: ['已将审核通过的候选知识转为配置台可用格式。', '包含：问题描述、用户诉求、补充位置、标准话术与操作指引。', '关键字段均引用知识库原文，内容校验已通过。'],
      action: '查看发布预览 ↗'
    },
    {
      name: 'BPI 确认发布', skill: 'skill-kb-publisher',
      prompt: '内容确认无误，提交最终发布确认',
      title: '发布动作等待人工确认',
      lines: ['内容校验与敏感词扫描已完成。', '关键发布动作仍由 BPI 人工确认；确认后进入知识库发布。', '发布完成后，本次新增知识将回流下一轮检索。'],
      action: '确认并发布 ↗'
    }
  ];
  var stepButtons = $$('.flow-step');
  var currentStep = 0;

  function escapeHTML(value) {
    return value.replace(/[&<>'"]/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character];
    });
  }

  function renderConversation(data) {
    var lines = data.lines.map(function (line) { return '<p>' + escapeHTML(line) + '</p>'; }).join('');
    var conversation = $('#chatConversation');
    var userRow = data.autoGreet ? '' :
      '<div class="chat-user-row"><div class="chat-user-bubble">' + escapeHTML(data.prompt) + '</div><span class="chat-user-avatar">BI</span></div>';
    conversation.innerHTML =
      '<div class="chat-system"><span>' + (data.autoGreet ? '每日自动触发　<code>08:30</code>' : '新会话已开始　<code>/new</code>') + '</span></div>' +
      userRow +
      '<div class="chat-agent-row"><span class="chat-avatar"><img src="assets/数字员工头像生成需求.png" alt=""></span>' +
      '<div class="chat-agent-content"><div class="chat-agent-name">奥分莱　<code>' + escapeHTML(data.skill) + ' ↗</code></div>' +
      '<div class="chat-report"><h4>' + escapeHTML(data.title) + '</h4>' + lines + '<button type="button">' + escapeHTML(data.action) + '</button></div>' +
      '<small>数字员工小圆</small></div></div>';
    conversation.classList.remove('is-changing');
    void conversation.offsetWidth;
    conversation.classList.add('is-changing');
  }

  function selectStep(index) {
    currentStep = (index + stepData.length) % stepData.length;
    stepButtons.forEach(function (button, i) { button.classList.toggle('active', i === currentStep); });
    var label = currentStep === 0 ? 'STEP 00' : 'STEP 0' + currentStep;
    $('#stepNumber').textContent = label;
    $('#stepName').textContent = stepData[currentStep].name;
    $('#pageNumber').textContent = (currentStep + 1) + ' / 5';
    renderConversation(stepData[currentStep]);
  }
  stepButtons.forEach(function (button, index) {
    button.addEventListener('click', function () { selectStep(index); });
  });
  $('#prevStep').addEventListener('click', function () { selectStep(currentStep - 1); });
  $('#nextStep').addEventListener('click', function () { selectStep(currentStep + 1); });

  // 复制任务指令。无真实工作台 URL，因此复制完成后给予明确反馈。
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var field = document.createElement('textarea');
      field.value = text;
      field.style.position = 'fixed';
      field.style.left = '-9999px';
      document.body.appendChild(field);
      field.select();
      try { document.execCommand('copy') ? resolve() : reject(); }
      catch (error) { reject(error); }
      document.body.removeChild(field);
    });
  }

  $$('.copy-action').forEach(function (button) {
    button.addEventListener('click', function () {
      copyText(button.dataset.prompt).then(function () {
        toast('指令已复制，可粘贴到工作台执行');
      }).catch(function () {
        toast('复制失败，请手动复制指令');
      });
    });
  });
  $$('.elephant-action').forEach(function (button) {
    button.addEventListener('click', function () { toast('请在工作台中打开“数字员工小圆”'); });
  });
  $('#openCases').addEventListener('click', function () { toast('完整案例库链接待接入'); });

  // Skill 详情弹窗
  var modal = $('#modal');
  var skillDescriptions = {
    'skill-kb-miner': '从工单中识别知识缺口或执行冲突。可在独立会话中调用，也可接续上一步结果。',
    'skill-kb-reviewer': '判断优先级并生成审核报告。可在独立会话中调用，也可接续上一步结果。',
    'skill-kb-publisher': '根据审核结果生成知识初稿。可在独立会话中调用，也可接续上一步结果。'
  };
  function openModal(name) {
    $('#modalTitle').textContent = name;
    $('#modalText').textContent = skillDescriptions[name] || skillDescriptions['skill-kb-miner'];
    modal.hidden = false;
    $('.modal-close').focus();
  }
  function closeModal() { modal.hidden = true; }

  $$('.skill-list article').forEach(function (article) {
    var name = $('code', article).textContent.trim();
    $$('.skill-links button', article).forEach(function (button) {
      button.addEventListener('click', function () { openModal(name); });
    });
  });
  $('#skillDetail').addEventListener('click', function () { openModal(['skill-kb-miner', 'skill-kb-miner', 'skill-kb-reviewer', 'skill-kb-publisher', 'skill-kb-publisher'][currentStep]); });
  $('.modal-close').addEventListener('click', closeModal);
  $('.modal-backdrop').addEventListener('click', closeModal);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !modal.hidden) closeModal();
  });
})();
