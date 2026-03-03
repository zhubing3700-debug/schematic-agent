/**
 * 智能原理图检索与推荐工作台 - 交互逻辑
 */

// ============ 模拟数据 ============
const mockResults = [
  {
    id: 'LNA_5G_V3',
    title: '5G低噪声放大器模块',
    thumbnail: '01.jpg',
    matchScore: 98,
    reasoning: '该设计完全满足5G频段要求，增益达到16dB（超过您的15dB要求），噪声系数仅1.5dB，历史实测表现稳定，已在3个项目中成功应用。',
    specs: [
      { label: '工作频率', value: '3.3-4.2 GHz', status: 'match' },
      { label: '增益', value: '16 dB', status: 'exceed' },
      { label: '噪声系数', value: '1.5 dB', status: 'exceed' },
      { label: '供电电压', value: '3.3V', status: 'match' }
    ]
  },
  {
    id: 'LNA_SUB6_V2',
    title: 'Sub-6G频段放大器',
    thumbnail: '02.jpg',
    matchScore: 92,
    reasoning: '设计涵盖Sub-6G全频段，增益15.2dB满足要求，噪声系数稍高但在可接受范围内，元器件库存充足可快速量产。',
    specs: [
      { label: '工作频率', value: '2.5-6 GHz', status: 'match' },
      { label: '增益', value: '15.2 dB', status: 'match' },
      { label: '噪声系数', value: '1.8 dB', status: 'match' },
      { label: '供电电压', value: '5V', status: 'match' }
    ]
  },
  {
    id: 'LNA_WLAN_V4',
    title: 'WiFi6前端放大模块',
    thumbnail: '03.jpg',
    matchScore: 85,
    reasoning: '虽然主要针对WiFi6设计，但频段覆盖与5G NR有重叠，可作为备选方案。增益略低于要求，但稳定性极佳。',
    specs: [
      { label: '工作频率', value: '5.15-5.85 GHz', status: 'match' },
      { label: '增益', value: '14 dB', status: 'warning' },
      { label: '噪声系数', value: '1.6 dB', status: 'match' },
      { label: '供电电压', value: '3.3V', status: 'match' }
    ]
  },
  {
    id: 'RF_FEM_V1',
    title: '射频前端集成模块',
    thumbnail: '04.jpg',
    matchScore: 78,
    reasoning: '集成度高的射频前端方案，包含放大器、滤波器和开关。虽然单项指标略逊，但综合设计可大幅减少开发周期。',
    specs: [
      { label: '工作频率', value: '0.7-6 GHz', status: 'exceed' },
      { label: '增益', value: '13 dB', status: 'warning' },
      { label: '噪声系数', value: '2.0 dB', status: 'match' },
      { label: '集成度', value: '高', status: 'exceed' }
    ]
  }
];

// 模拟参数提取
const mockParamExtraction = {
  '5G': [
    { type: '场景', value: '5G通信' },
    { type: '器件', value: '低噪声放大器' },
    { type: '增益', value: '>15dB' },
    { type: '频段', value: '5G频段' }
  ],
  '电源': [
    { type: '场景', value: '电源管理' },
    { type: '器件', value: '滤波电路' },
    { type: '电压', value: '待指定' }
  ],
  '射频': [
    { type: '场景', value: '射频通信' },
    { type: '器件', value: '前端模块' },
    { type: '频段', value: '射频频段' }
  ],
  '电机': [
    { type: '场景', value: '电机控制' },
    { type: '器件', value: '驱动电路' },
    { type: '功率', value: '待指定' }
  ]
};

// ============ DOM 元素 ============
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const parsingSection = document.getElementById('parsingSection');
const parsingTags = document.getElementById('parsingTags');
const resultsGrid = document.getElementById('resultsGrid');
const emptyState = document.getElementById('emptyState');
const loadingState = document.getElementById('loadingState');
const cardsContainer = document.getElementById('cardsContainer');
const resultsCount = document.getElementById('resultsCount');
const cardTemplate = document.getElementById('cardTemplate');
const compareBar = document.getElementById('compareBar');
const compareItems = document.getElementById('compareItems');
const historyChips = document.querySelectorAll('.chip');
const filterBtns = document.querySelectorAll('.filter-btn');

// 状态
let selectedForCompare = [];
let currentResults = [];

// ============ 工具函数 ============

/**
 * 创建参数标签元素
 */
function createParamTag(type, value) {
  const tag = document.createElement('div');
  tag.className = 'param-tag';
  tag.innerHTML = `
    <span class="param-tag-label">${type}：</span>
    <span>${value}</span>
    <span class="param-tag-close">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </span>
  `;

  tag.querySelector('.param-tag-close').addEventListener('click', () => {
    tag.remove();
  });

  return tag;
}

/**
 * 创建结果卡片
 */
function createResultCard(data, index) {
  const clone = cardTemplate.content.cloneNode(true);
  const card = clone.querySelector('.result-card');

  // 设置标题
  card.querySelector('.title-text').textContent = data.title;
  card.querySelector('.card-id').textContent = `#${data.id}`;

  // 设置缩略图图片
  if (data.thumbnail) {
    const thumbnailContainer = card.querySelector('.card-thumbnail-placeholder');
    thumbnailContainer.innerHTML = `<img src="${data.thumbnail}" alt="${data.title}" style="width: 100%; height: 100%; object-fit: contain;" />`;
  }

  // 设置匹配度
  const matchScore = card.querySelector('.match-score');
  const ringProgress = card.querySelector('.ring-progress');
  const circumference = 2 * Math.PI * 15;
  const offset = circumference - (data.matchScore / 100) * circumference;

  matchScore.textContent = `${data.matchScore}%`;

  // 根据分数设置颜色
  if (data.matchScore >= 90) {
    matchScore.style.color = 'var(--color-success)';
    ringProgress.style.stroke = 'var(--color-success)';
  } else if (data.matchScore >= 80) {
    matchScore.style.color = 'var(--color-primary)';
    ringProgress.style.stroke = 'var(--color-primary)';
  } else {
    matchScore.style.color = 'var(--color-warning)';
    ringProgress.style.stroke = 'var(--color-warning)';
  }

  // 动画延迟
  setTimeout(() => {
    ringProgress.style.strokeDashoffset = offset;
  }, 100 + index * 150);

  // 设置推荐理由
  card.querySelector('.reasoning-text').textContent = data.reasoning;

  // 设置参数表格
  const tbody = card.querySelector('.specs-table tbody');
  data.specs.forEach(spec => {
    const tr = document.createElement('tr');
    let valueClass = '';
    if (spec.status === 'exceed') valueClass = 'spec-exceed';
    else if (spec.status === 'match') valueClass = 'spec-match';

    tr.innerHTML = `
      <th>${spec.label}</th>
      <td class="${valueClass}">${spec.value}</td>
    `;
    tbody.appendChild(tr);
  });

  // 绑定按钮事件
  card.querySelector('.reuse-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    alert(`已选择复用设计：${data.title}\n\n系统将自动导入该设计到您的项目中...`);
  });

  card.querySelector('.detail-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    alert(`查看详情：${data.title}\n\n编号：${data.id}\n匹配度：${data.matchScore}%`);
  });

  card.querySelector('.download-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    alert(`开始下载：${data.title}\n\n文件将保存到您的下载目录...`);
  });

  return card;
}

/**
 * 提取关键词并获取参数
 */
function extractParams(query) {
  for (const [keyword, params] of Object.entries(mockParamExtraction)) {
    if (query.includes(keyword)) {
      return params;
    }
  }
  // 默认返回通用参数
  return [
    { type: '场景', value: '电路设计' },
    { type: '需求', value: query.substring(0, 20) + (query.length > 20 ? '...' : '') }
  ];
}

/**
 * 显示解析状态
 */
function showParsing(query) {
  parsingSection.style.display = 'block';
  parsingTags.innerHTML = '';

  const params = extractParams(query);

  // 逐个显示标签（模拟解析过程）
  params.forEach((param, index) => {
    setTimeout(() => {
      parsingTags.appendChild(createParamTag(param.type, param.value));
    }, 300 + index * 200);
  });

  // 更新解析状态文字
  setTimeout(() => {
    const indicator = parsingSection.querySelector('.parsing-text');
    indicator.textContent = '参数解析完成，正在检索匹配方案...';
  }, 300 + params.length * 200);
}

/**
 * 显示结果
 */
function showResults(results) {
  loadingState.style.display = 'none';
  emptyState.style.display = 'none';
  cardsContainer.innerHTML = '';

  currentResults = results;
  resultsCount.textContent = `共找到 ${results.length} 个匹配方案`;

  results.forEach((result, index) => {
    const card = createResultCard(result, index);
    cardsContainer.appendChild(card);
  });
}

/**
 * 执行搜索
 */
function performSearch(query) {
  if (!query.trim()) return;

  // 显示解析状态
  showParsing(query);

  // 显示加载状态
  emptyState.style.display = 'none';
  loadingState.style.display = 'flex';
  cardsContainer.innerHTML = '';
  resultsCount.textContent = '';

  // 模拟API调用延迟
  setTimeout(() => {
    showResults(mockResults);

    // 更新解析状态
    const indicator = parsingSection.querySelector('.parsing-text');
    indicator.textContent = '检索完成';
    parsingSection.querySelector('.pulse-dot').style.animation = 'none';
    parsingSection.querySelector('.pulse-dot').style.background = 'var(--color-success)';
  }, 2000);
}

// ============ 事件绑定 ============

// 搜索按钮点击
searchBtn.addEventListener('click', () => {
  performSearch(searchInput.value);
});

// 回车搜索
searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    performSearch(searchInput.value);
  }
});

// 历史标签点击
historyChips.forEach(chip => {
  chip.addEventListener('click', () => {
    const query = chip.dataset.query;
    searchInput.value = query;
    performSearch(query);
  });
});

// 筛选按钮切换
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// 输入框自动调整高度
searchInput.addEventListener('input', () => {
  searchInput.style.height = 'auto';
  searchInput.style.height = Math.min(searchInput.scrollHeight, 200) + 'px';
});

// ============ 初始化 ============
document.addEventListener('DOMContentLoaded', () => {
  // 可以在这里添加初始化逻辑
  console.log('智能原理图检索工作台已初始化');
});
