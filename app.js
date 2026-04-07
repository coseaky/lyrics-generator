// ========== 歌词结构模板 ==========

const STRUCTURES = {
  v1: [
    { tag: '[Instrumental solo]', lines: 0 },
    { tag: '', lines: 4 },
    { tag: '[Verse]', lines: 4 },
    { tag: '[Verse]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Break]', lines: 0 },
    { tag: '[Bridge]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Fade to End]', lines: 0 },
    { tag: 'End', lines: 0 },
  ],
  v2: [
    { tag: '[Instrumental solo]', lines: 0 },
    { tag: '[Verse]', lines: 4 },
    { tag: '[Pre-Chorus]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Pre-Chorus]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Bridge]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Fade to end]', lines: 0 },
    { tag: 'End', lines: 0 },
    { tag: '', lines: 4 },
    { tag: '[Fade to End]', lines: 0 },
    { tag: 'End', lines: 0 },
  ],
  v3: [
    { tag: '[Instrumental solo]', lines: 0 },
    { tag: '', lines: 4 },
    { tag: '[Verse]', lines: 4 },
    { tag: '[Pre-Chorus]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Pre-Chorus]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Break]', lines: 0 },
    { tag: '', lines: 4 },
    { tag: '[Bridge]', lines: 4 },
    { tag: '[Chorus]', lines: 4 },
    { tag: '[Fade to end]', lines: 0 },
    { tag: 'End', lines: 0 },
  ],
};

// ========== DeepSeek API 配置 ==========

const API_CONFIG = {
  apiKey: localStorage.getItem('deepseek_api_key') || '',
  baseUrl: 'https://api.deepseek.com/v1/chat/completions',
  model: 'deepseek-chat',
};

// ========== API Key 设置 ==========

function toggleSettings() {
  const panel = document.getElementById('settingsPanel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  if (panel.style.display === 'block') {
    document.getElementById('apiKeyInput').value = API_CONFIG.apiKey;
  }
}

function saveApiKey() {
  const key = document.getElementById('apiKeyInput').value.trim();
  API_CONFIG.apiKey = key;
  localStorage.setItem('deepseek_api_key', key);
  document.getElementById('settingsPanel').style.display = 'none';
  showToast('✅ API Key 已保存');
}

// ========== 歌词数据状态 ==========

let lyricsState = {
  v1: { suno: '', mandarin: '', cantonese: '' },
  v2: { suno: '', mandarin: '', cantonese: '' },
  v3: { suno: '', mandarin: '', cantonese: '' },
};

let currentFormat = 'suno';   // suno | plain
let currentLang = 'mandarin'; // mandarin | cantonese

// ========== 主题快捷设置 ==========

function setTheme(theme) {
  document.getElementById('themeInput').value = theme;
  document.getElementById('themeInput').focus();
}

// ========== Tab 切换 ==========

function switchTab(version, btn) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.version-panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById(version).classList.add('active');
}

// ========== 格式切换 ==========

function switchFormat(fmt) {
  currentFormat = fmt;
  document.getElementById('fmt-suno').classList.toggle('active', fmt === 'suno');
  document.getElementById('fmt-plain').classList.toggle('active', fmt === 'plain');
  renderAllLyrics();
}

// ========== 语言切换 ==========

async function switchLang(lang) {
  if (lang === currentLang) return;

  const btnM = document.getElementById('lang-mandarin');
  const btnC = document.getElementById('lang-cantonese');

  // 检查是否有歌词
  if (!lyricsState.v1.suno) {
    showToast('⚠️ 请先生成歌词');
    return;
  }

  if (lang === 'cantonese') {
    // 检查是否已有缓存的粤语版本
    if (lyricsState.v1.cantonese) {
      currentLang = 'cantonese';
      btnM.classList.remove('active');
      btnC.classList.add('active');
      renderAllLyrics();
      return;
    }

    // 需要 API
    if (!API_CONFIG.apiKey) {
      showToast('⚠️ 粤语转换需要配置 DeepSeek API Key');
      return;
    }

    btnC.classList.add('loading');
    btnC.textContent = '转换中...';

    try {
      for (const ver of ['v1', 'v2', 'v3']) {
        const prompt = buildCantonesePrompt(lyricsState[ver].mandarin);
        const result = await callDeepSeekAPI(prompt);
        // 把粤语歌词按原来的结构重新组装
        lyricsState[ver].cantonese = result.trim();
      }
      currentLang = 'cantonese';
      btnM.classList.remove('active');
      btnC.classList.add('active');
      renderAllLyrics();
      showToast('🎉 粤语版本转换完成');
    } catch (err) {
      showToast('❌ 粤语转换失败: ' + err.message);
    } finally {
      btnC.classList.remove('loading');
      btnC.textContent = '粤语';
    }
  } else {
    // 切回普通话
    currentLang = 'mandarin';
    btnM.classList.add('active');
    btnC.classList.remove('active');
    renderAllLyrics();
  }
}

function buildCantonesePrompt(lyrics) {
  return `你是一位精通粤语歌词创作的填词人。请将以下普通话歌词翻译成地道的粤语歌词。

要求：
1. 保持原有的歌词结构标签（如 [Verse]、[Chorus] 等）不变
2. 粤语歌词要押韵、自然、适合演唱
3. 保持原歌词的情感和意境
4. 每句字数与原文尽量接近
5. 直接输出转换后的完整歌词，不要解释

原歌词：
${lyrics}`;
}

// ========== 渲染歌词 ==========

function renderAllLyrics() {
  ['v1', 'v2', 'v3'].forEach(ver => renderLyrics(ver));
}

function renderLyrics(ver) {
  const el = document.getElementById(`${ver}-content`);
  let text = '';

  if (currentLang === 'cantonese' && lyricsState[ver].cantonese) {
    text = lyricsState[ver].cantonese;
  } else {
    text = lyricsState[ver].suno;
  }

  if (!text) {
    el.textContent = '';
    return;
  }

  if (currentFormat === 'plain') {
    // 移除 Suno 标签和 End 行
    let lines = text.split('\n').filter(line => {
      const trimmed = line.trim();
      if (!trimmed) return false;
      if (/^\[.*\]$/.test(trimmed)) return false;
      if (trimmed === 'End') return false;
      return true;
    });

    // 重新组合，每4行一个段落，中间空一行
    let resultLines = [];
    for (let i = 0; i < lines.length; i += 4) {
      resultLines.push(lines.slice(i, i + 4).join('\n'));
    }
    text = resultLines.join('\n\n');
  }

  el.textContent = text;
}

// ========== 复制歌词 ==========

function copyLyrics(version) {
  const content = document.getElementById(`${version}-content`).textContent;
  if (!content) {
    showToast('⚠️ 还没有生成歌词');
    return;
  }
  navigator.clipboard.writeText(content).then(() => {
    showToast('✅ 歌词已复制到剪贴板');
  }).catch(() => {
    const textarea = document.createElement('textarea');
    textarea.value = content;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast('✅ 歌词已复制到剪贴板');
  });
}

// ========== Toast 提示 ==========

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2000);
}

// ========== 构建生成 Prompt ==========

function buildPrompt(theme, structure) {
  const paragraphCount = structure.filter(s => s.lines > 0).length;

  return `你是一位才华横溢的华语歌词创作者。请根据主题"${theme}"创作一首歌词。

要求：
1. 共需要 ${paragraphCount} 个歌词段落
2. 每个段落由 4 个小句子组成
3. 每个小句子最多 15 个字
4. 歌词内容和风格要贴合"${theme}"这个主题
5. 注意段落之间字面意思的连贯性和情感递进
6. Verse 部分偏叙事/铺陈，Pre-Chorus 部分做情感过渡，Chorus 部分是情感高潮/核心表达，Bridge 部分做转折或升华
7. 语言优美，有意境，适合演唱

请直接输出 ${paragraphCount} 个段落，每个段落 4 行，段落之间用一个空行分隔。不要输出任何标签、标记或解释，只输出纯歌词文本。`;
}

// ========== 解析 API 返回的歌词 ==========

function parseLyricsFromResponse(text, structure) {
  let cleaned = text.replace(/\[.*?\]/g, '').trim();
  const rawParagraphs = cleaned.split(/\n\s*\n/).filter(p => p.trim());
  const neededCount = structure.filter(s => s.lines > 0).length;

  let paragraphs = rawParagraphs;
  if (paragraphs.length < neededCount) {
    const allLines = cleaned.split('\n').filter(l => l.trim());
    paragraphs = [];
    for (let i = 0; i < allLines.length; i += 4) {
      paragraphs.push(allLines.slice(i, i + 4).join('\n'));
    }
  }

  return paragraphs;
}

// ========== 组装最终歌词（Suno 格式） ==========

function assembleLyrics(paragraphs, structure) {
  let result = '';
  let pIdx = 0;

  for (const section of structure) {
    if (section.lines === 0) {
      result += section.tag + '\n';
    } else {
      if (section.tag) {
        result += section.tag + '\n';
      }
      if (pIdx < paragraphs.length) {
        result += paragraphs[pIdx].trim() + '\n';
      } else {
        result += '（待填充）\n';
      }
      result += '\n';
      pIdx++;
    }
  }

  return result.trim();
}

// ========== 调用 DeepSeek API ==========

async function callDeepSeekAPI(prompt) {
  if (!API_CONFIG.apiKey) {
    throw new Error('NO_API_KEY');
  }

  const response = await fetch(API_CONFIG.baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_CONFIG.apiKey}`,
    },
    body: JSON.stringify({
      model: API_CONFIG.model,
      messages: [
        { role: 'system', content: '你是一位专业的华语歌词创作者，擅长各种风格的歌词创作。' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.85,
      max_tokens: 2000,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API 请求失败: ${response.status} - ${err}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// ========== 本地备用生成（无 API Key 时） ==========

function generateLocalLyrics(theme, paragraphCount) {
  const themeLibrary = {
    '青春恋情': [
      '操场边的微风轻轻吹\n你的笑容像阳光般明媚\n那年夏天我们并肩走\n青春的故事才刚开了头',
      '课桌上刻着你的名字\n日记本写满心事无数\n偷偷看你的侧脸轮廓\n心跳声比铃声还急促',
      '毕业照定格那个瞬间\n你的眼里有星光闪烁\n说好以后还要再相见\n却不知离别就在眼前',
      '时光匆匆不等人\n回忆酿成一壶温\n那些说过的誓言\n在风中轻轻回旋',
      '我想回到那年的夏天\n和你手牵手走过校园\n青春是一场无悔的冒险\n爱过的人永远不会变',
      '让我再看你一眼\n穿过人海和时间\n青春给过我们的答案\n是心底最温柔的怀念',
      '也许我们都已不再年轻\n也许生活改变了曾经\n但每当想起那段时光\n嘴角还是忍不住上扬',
      '我们的故事没有终点\n在记忆里永远新鲜\n那些青涩的小心翼翼\n是我最珍贵的秘密',
      '年少的心不懂痛\n只知道追逐风中\n那些奔跑的日子\n是最美的相逢',
    ],
    '分手失恋': [
      '空荡荡的房间还有余温\n你的痕迹无处不在提醒\n那件外套还挂在门后\n却再没有人为我停留',
      '手机里的照片舍不得删\n每一张都是甜蜜的从前\n咖啡店还留着老位置\n只是对面少了你的笑脸',
      '下雨天你不再为我撑伞\n路灯下只剩影子作伴\n那些说好的未来蓝图\n如今变成散落的拼图',
      '以为忘记只是时间问题\n却发现越想越清晰\n你的声音你的表情\n都刻在心底最深处',
      '你走后的世界下着雨\n我撑不起一个人的天\n爱情碎成满地的玻璃\n每一片都是你的痕迹',
      '如果思念有回音\n你是否也在想起\n那些我们走过的路\n如今只剩我一个人',
      '终有一天我会释怀\n把你放在心的角落\n不再翻看不再期待\n只愿你也过得不错',
      '放不下也回不去\n这就是爱的结局\n最后一次说再见\n眼泪替我说了抱歉',
      '不是不想放手\n是回忆太重太久\n每个转角都怕遇见\n和你相似的温柔',
    ],
  };

  const defaultParagraphs = [
    `${theme}是一首无字的歌\n唱给每个追梦的旅人\n走过千山和万水\n才懂得什么是真`,
    `风吹过城市的街头\n带走了昨天的忧愁\n抬头望一望天空\n明天又是新的起头`,
    `记忆像翻旧的书页\n每一页都有你的脸\n故事写了很多章节\n最动人的是遇见`,
    `有些路只能一个人走\n有些话只能放在心头\n但只要还有一丝光\n黑夜也不会太长`,
    `在${theme}的世界里\n我找到了自己\n不完美也无所谓\n真实就是最美`,
    `带着${theme}的信念\n穿越所有的考验\n心中那团不灭的火\n照亮前行的路线`,
    `也许多年后回望今天\n会笑着感谢这一切\n那些眼泪那些欢笑\n都是生命最好的教材`,
    `${theme}教会我的事\n是永远不要放弃\n就算跌倒也要站起\n继续书写这传奇`,
    `不必害怕岁月匆匆\n每一步都算数其中\n回头看走过的路\n都是最好的礼物`,
  ];

  const pool = themeLibrary[theme] || defaultParagraphs;
  const paragraphs = [];
  for (let i = 0; i < paragraphCount; i++) {
    paragraphs.push(pool[i % pool.length]);
  }
  return paragraphs;
}

// ========== 主生成函数 ==========

async function generateLyrics() {
  const theme = document.getElementById('themeInput').value.trim();
  if (!theme) {
    showToast('⚠️ 请输入歌曲主题');
    return;
  }

  const btn = document.getElementById('generateBtn');
  const btnText = btn.querySelector('.btn-text');
  const btnLoading = btn.querySelector('.btn-loading');

  btn.disabled = true;
  btnText.style.display = 'none';
  btnLoading.style.display = 'inline';

  // 重置语言为普通话
  currentLang = 'mandarin';
  currentFormat = 'suno';
  document.getElementById('lang-mandarin').classList.add('active');
  document.getElementById('lang-cantonese').classList.remove('active');
  document.getElementById('fmt-suno').classList.add('active');
  document.getElementById('fmt-plain').classList.remove('active');

  try {
    const versions = ['v1', 'v2', 'v3'];

    for (const ver of versions) {
      const structure = STRUCTURES[ver];
      const paragraphCount = structure.filter(s => s.lines > 0).length;
      let paragraphs;

      if (API_CONFIG.apiKey) {
        const prompt = buildPrompt(theme, structure);
        const response = await callDeepSeekAPI(prompt);
        paragraphs = parseLyricsFromResponse(response, structure);
      } else {
        paragraphs = generateLocalLyrics(theme, paragraphCount);
      }

      const lyrics = assembleLyrics(paragraphs, structure);
      lyricsState[ver].suno = lyrics;
      lyricsState[ver].mandarin = lyrics;
      lyricsState[ver].cantonese = '';  // 清空粤语缓存
    }

    renderAllLyrics();

    // 激活第一个 tab
    document.querySelectorAll('.tab')[0].click();

    // 滚动到结果
    document.getElementById('results').scrollIntoView({ behavior: 'smooth', block: 'start' });

    if (!API_CONFIG.apiKey) {
      showToast('💡 本地模式，配置 API Key 可获得 AI 生成歌词');
    } else {
      showToast('🎉 三个版本歌词已生成');
    }
  } catch (err) {
    console.error('生成失败:', err);
    if (err.message === 'NO_API_KEY') {
      showToast('⚠️ 请配置 DeepSeek API Key');
    } else {
      showToast('❌ 生成失败: ' + err.message);
    }
  } finally {
    btn.disabled = false;
    btnText.style.display = 'inline';
    btnLoading.style.display = 'none';
  }
}

// ========== 回车触发 ==========

document.getElementById('themeInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    generateLyrics();
  }
});
