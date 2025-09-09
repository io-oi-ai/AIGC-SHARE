// Claude.ai平台检测器

if (typeof ClaudeDetector === 'undefined') {
class ClaudeDetector extends BaseDetector {
  constructor() {
    super('claude');
  }

  // 获取Claude平台配置
  getConfig() {
    return {
      // 内容容器选择器
      containerSelectors: [
        '[data-testid="conversation-content"]',
        '.flex.flex-col.items-center',
        'main .flex.flex-col',
        '[role="main"]'
      ],
      
      // 对话选择器
      conversationSelectors: [
        '[data-testid="user-message"]',
        '[data-testid="assistant-message"]',
        '.group[data-is-streaming]',
        'div[class*="ConversationItem"]',
        'div[class*="Message"]'
      ],
      
      // 原生按钮位置选择器
      nativeButtonSelectors: [
        '[data-testid="message-actions"]',
        'div[class*="MessageActions"]',
        '.flex.items-center.gap-2'
      ],
      
      // 按钮图标
      buttonIcon: '🎨',
      
      // 按钮样式
      buttonStyle: {
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        padding: '4px 8px',
        fontSize: '16px',
        opacity: '0.7',
        transition: 'opacity 0.2s'
      }
    };
  }

  // 提取提示词
  extractPrompt(element) {
    // 查找用户消息
    const userSelectors = [
      '[data-testid="user-message"]',
      '[data-is-user="true"]',
      '.user-message',
      'div[class*="UserMessage"]'
    ];
    
    for (const selector of userSelectors) {
      const userMsg = element.querySelector(selector) || element.closest(selector);
      if (userMsg) {
        const textElement = userMsg.querySelector('p, div[class*="text"], .prose');
        if (textElement) {
          return this.cleanPromptText(textElement.innerText);
        }
      }
    }
    
    // 查找Artifacts中的prompt
    const artifactPrompt = this.findArtifactPrompt(element);
    if (artifactPrompt) return artifactPrompt;
    
    return null;
  }

  // 查找Artifact相关的提示词
  findArtifactPrompt(element) {
    // Claude的Artifacts功能包含SVG图表、设计等
    const artifactSelectors = [
      '[data-testid="artifact-container"]',
      'div[class*="Artifact"]',
      '.artifact-content'
    ];
    
    for (const selector of artifactSelectors) {
      const artifact = element.querySelector(selector);
      if (artifact) {
        // 查找相关的用户消息
        const parent = artifact.closest('[data-testid="conversation-turn"]');
        if (parent) {
          const userMsg = parent.querySelector('[data-testid="user-message"]');
          if (userMsg) {
            return this.cleanPromptText(userMsg.innerText);
          }
        }
      }
    }
    
    return null;
  }

  // 提取生成的图片
  extractGeneratedImages(element) {
    const images = [];
    
    // 1. 查找Artifacts中的SVG图表
    const svgSelectors = [
      '[data-testid="artifact-container"] svg',
      'div[class*="Artifact"] svg',
      '.artifact-content svg'
    ];
    
    svgSelectors.forEach(selector => {
      const svgs = element.querySelectorAll(selector);
      svgs.forEach(svg => {
        // 将SVG转换为图片数据
        const svgData = this.svgToDataUrl(svg);
        if (svgData) {
          images.push({
            src: svgData,
            alt: 'Claude生成的图表',
            type: 'svg',
            width: svg.getAttribute('width') || 800,
            height: svg.getAttribute('height') || 600
          });
        }
      });
    });
    
    // 2. 查找Canvas内容（如果有）
    const canvasSelectors = [
      '[data-testid="artifact-container"] canvas',
      'div[class*="Artifact"] canvas'
    ];
    
    canvasSelectors.forEach(selector => {
      const canvases = element.querySelectorAll(selector);
      canvases.forEach(canvas => {
        try {
          const dataUrl = canvas.toDataURL('image/png');
          images.push({
            src: dataUrl,
            alt: 'Claude生成的图像',
            type: 'canvas',
            width: canvas.width,
            height: canvas.height
          });
        } catch (e) {
          console.error('[Chimer Share] Cannot extract canvas:', e);
        }
      });
    });
    
    // 3. 查找常规图片
    const imgSelectors = [
      '[data-testid="assistant-message"] img',
      'div[class*="AssistantMessage"] img',
      '.assistant-message img'
    ];
    
    imgSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach(img => {
        if (img.src && !img.src.includes('avatar') && !img.src.includes('icon')) {
          images.push({
            src: this.cleanImageUrl(img.src),
            alt: img.alt || 'Claude生成的图片',
            type: 'image',
            width: img.naturalWidth,
            height: img.naturalHeight
          });
        }
      });
    });
    
    return images;
  }

  // 提取参考图片
  extractReferenceImages(element) {
    const images = [];
    
    // 查找用户上传的图片
    const uploadSelectors = [
      '[data-testid="user-message"] img',
      '[data-is-user="true"] img',
      '.user-message img',
      'div[class*="UserMessage"] img'
    ];
    
    uploadSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach(img => {
        if (img.src && !img.src.includes('avatar')) {
          images.push({
            src: this.cleanImageUrl(img.src),
            alt: img.alt || '参考图片',
            type: 'reference'
          });
        }
      });
    });
    
    return images;
  }

  // 提取响应文本
  extractResponse(element) {
    const assistantSelectors = [
      '[data-testid="assistant-message"]',
      '[data-is-assistant="true"]',
      '.assistant-message',
      'div[class*="AssistantMessage"]'
    ];
    
    for (const selector of assistantSelectors) {
      const assistantMsg = element.querySelector(selector) || element.closest(selector);
      if (assistantMsg) {
        const textElement = assistantMsg.querySelector('p, div[class*="text"], .prose');
        if (textElement) {
          return this.cleanResponseText(textElement.innerText);
        }
      }
    }
    
    return '';
  }

  // 清理提示词文本
  cleanPromptText(text) {
    if (!text) return '';
    
    return text
      .replace(/^(Please |Can you |Could you |I want |I need )/i, '')
      .replace(/\n+/g, ' ')
      .trim();
  }

  // 清理响应文本
  cleanResponseText(text) {
    if (!text) return '';
    
    return text
      .replace(/^(Here's |Here is |I've created |I've generated )/i, '')
      .replace(/\n+/g, ' ')
      .trim()
      .substring(0, 200); // 限制长度
  }

  // SVG转换为Data URL
  svgToDataUrl(svg) {
    try {
      const svgString = new XMLSerializer().serializeToString(svg);
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      
      // 创建一个临时canvas来转换SVG
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      return new Promise((resolve) => {
        img.onload = function() {
          canvas.width = img.width;
          canvas.height = img.height;
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL('image/png');
          URL.revokeObjectURL(url);
          resolve(dataUrl);
        };
        img.src = url;
        
        // 设置超时
        setTimeout(() => {
          URL.revokeObjectURL(url);
          resolve(null);
        }, 5000);
      });
    } catch (e) {
      console.error('[Chimer Share] SVG conversion failed:', e);
      return null;
    }
  }

  // 重写原生按钮添加方法
  addNativeButton(container) {
    const button = document.createElement('button');
    button.className = 'chimer-share-native-btn';
    button.setAttribute('aria-label', '生成分享卡片');
    
    // 使用Claude的原生按钮样式
    button.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <circle cx="8.5" cy="8.5" r="1.5"></circle>
        <polyline points="21 15 16 10 5 21"></polyline>
      </svg>
    `;
    
    button.style.cssText = `
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border-radius: 6px;
      background: transparent;
      border: none;
      cursor: pointer;
      color: var(--text-secondary, #666);
      transition: all 0.2s;
    `;
    
    button.addEventListener('mouseenter', () => {
      button.style.background = 'var(--bg-secondary, rgba(0,0,0,0.05))';
      button.style.color = 'var(--text-primary, #000)';
    });
    
    button.addEventListener('mouseleave', () => {
      button.style.background = 'transparent';
      button.style.color = 'var(--text-secondary, #666)';
    });
    
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleShareButtonClick(container);
    });
    
    container.appendChild(button);
  }
}

// 注册Claude检测器
window.claudeDetector = new ClaudeDetector();
}