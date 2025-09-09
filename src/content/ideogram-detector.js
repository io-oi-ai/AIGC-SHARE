// Ideogram.ai平台检测器

if (typeof IdeogramDetector === 'undefined') {
class IdeogramDetector extends BaseDetector {
  constructor() {
    super('ideogram');
  }

  // 获取Ideogram平台配置
  getConfig() {
    return {
      // 内容容器选择器
      containerSelectors: [
        '[data-testid="gallery-container"]',
        '.gallery-grid',
        'div[class*="Gallery"]',
        'div[class*="ImageGrid"]',
        'main[class*="main"]',
        '.results-container'
      ],
      
      // 图片卡片选择器
      conversationSelectors: [
        '[data-testid="image-card"]',
        'div[class*="ImageCard"]',
        '.image-result',
        'article[class*="result"]',
        'div[class*="generation"]',
        '.prompt-result'
      ],
      
      // 原生按钮位置选择器
      nativeButtonSelectors: [
        '[data-testid="image-toolbar"]',
        'div[class*="ImageActions"]',
        '.image-actions',
        'div[class*="toolbar"]',
        '.result-actions'
      ],
      
      // 按钮图标
      buttonIcon: '🎨',
      
      // 按钮样式
      buttonStyle: {
        position: 'absolute',
        top: '10px',
        right: '10px',
        background: 'white',
        border: '1px solid #e0e0e0',
        borderRadius: '8px',
        padding: '8px 12px',
        cursor: 'pointer',
        fontSize: '14px',
        color: '#333',
        zIndex: '100',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }
    };
  }

  // 提取提示词
  extractPrompt(element) {
    // 1. 从图片卡片中查找prompt
    const promptSelectors = [
      '[data-testid="prompt-text"]',
      'div[class*="PromptText"]',
      '.prompt-content',
      'p[class*="prompt"]',
      '.generation-prompt',
      'div[class*="description"]'
    ];
    
    for (const selector of promptSelectors) {
      const promptEl = element.querySelector(selector);
      if (promptEl) {
        return this.cleanIdeogramPrompt(promptEl.innerText);
      }
    }
    
    // 2. 从输入框获取
    const inputSelectors = [
      'textarea[placeholder*="Describe"]',
      'input[placeholder*="prompt"]',
      'textarea[name="prompt"]',
      '.prompt-input'
    ];
    
    for (const selector of inputSelectors) {
      const input = document.querySelector(selector);
      if (input && input.value) {
        return this.cleanIdeogramPrompt(input.value);
      }
    }
    
    // 3. 从图片详情模态框查找
    const modalSelectors = [
      '[role="dialog"] [class*="prompt"]',
      '.modal .prompt-section',
      '[data-testid="image-modal"] .prompt-text'
    ];
    
    for (const selector of modalSelectors) {
      const modalPrompt = document.querySelector(selector);
      if (modalPrompt) {
        return this.cleanIdeogramPrompt(modalPrompt.innerText);
      }
    }
    
    // 4. 从图片alt属性提取
    const img = element.querySelector('img[alt]');
    if (img && img.alt && img.alt.length > 20) {
      return this.cleanIdeogramPrompt(img.alt);
    }
    
    return null;
  }

  // 清理Ideogram提示词
  cleanIdeogramPrompt(text) {
    if (!text) return '';
    
    return text
      .replace(/^(Generate |Create |Make )/i, '')  // 移除动作词
      .replace(/\[.*?\]/g, '')  // 移除方括号内容
      .replace(/\(.*?\)/g, '')  // 移除圆括号内容（如果是参数）
      .replace(/\s+/g, ' ')     // 规范化空格
      .trim();
  }

  // 提取生成的图片
  extractGeneratedImages(element) {
    const images = [];
    
    // 1. 主图片选择器
    const imageSelectors = [
      'img[data-testid="generated-image"]',
      'img[class*="GeneratedImage"]',
      '.image-result img',
      'img[src*="ideogram"]',
      'div[class*="ImageWrapper"] img',
      '.result-image img'
    ];
    
    imageSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach(img => {
        if (this.isIdeogramImage(img)) {
          const imageInfo = {
            src: this.getIdeogramHighRes(img),
            alt: img.alt || 'Ideogram生成的图片',
            type: 'generated',
            width: img.naturalWidth || parseInt(img.getAttribute('width')) || 1024,
            height: img.naturalHeight || parseInt(img.getAttribute('height')) || 1024
          };
          
          // 提取Ideogram特有的信息
          const metadata = this.extractImageMetadata(element);
          if (metadata) {
            imageInfo.metadata = metadata;
          }
          
          if (!images.some(i => i.src === imageInfo.src)) {
            images.push(imageInfo);
          }
        }
      });
    });
    
    // 2. 处理多个变体（Ideogram通常生成4个变体）
    const variantSelectors = [
      '.image-variants img',
      'div[class*="Variations"] img',
      '.result-grid img'
    ];
    
    variantSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach((img, index) => {
        if (this.isIdeogramImage(img) && !images.some(i => i.src === img.src)) {
          images.push({
            src: this.getIdeogramHighRes(img),
            alt: `变体 ${index + 1}`,
            type: 'variant',
            width: img.naturalWidth || 512,
            height: img.naturalHeight || 512
          });
        }
      });
    });
    
    return images;
  }

  // 判断是否为Ideogram图片
  isIdeogramImage(img) {
    if (!img || !img.src) return false;
    
    const src = img.src.toLowerCase();
    const alt = (img.alt || '').toLowerCase();
    
    return (
      src.includes('ideogram') ||
      src.includes('ideo-') ||
      alt.includes('ideogram') ||
      // Ideogram使用的CDN
      src.includes('cloudinary') ||
      src.includes('imgix') ||
      // 排除头像和图标
      (!src.includes('avatar') && !src.includes('icon') && !src.includes('logo'))
    );
  }

  // 获取Ideogram高清图片
  getIdeogramHighRes(img) {
    let src = img.src;
    
    // 处理Cloudinary CDN的图片URL
    if (src.includes('cloudinary')) {
      // 确保获取最高质量
      src = src.replace(/q_\d+/, 'q_100')  // 质量100
               .replace(/w_\d+/, 'w_2048')   // 宽度2048
               .replace(/h_\d+/, 'h_2048')   // 高度2048
               .replace(/c_\w+/, 'c_scale'); // 缩放模式
    }
    
    // 处理imgix CDN
    if (src.includes('imgix')) {
      if (!src.includes('?')) {
        src += '?w=2048&h=2048&q=100&fit=max';
      } else {
        src = src.replace(/w=\d+/, 'w=2048')
                 .replace(/h=\d+/, 'h=2048')
                 .replace(/q=\d+/, 'q=100');
      }
    }
    
    // 移除缩略图标记
    src = src.replace(/_thumb/, '')
             .replace(/_small/, '')
             .replace(/_medium/, '');
    
    return this.cleanImageUrl(src);
  }

  // 提取图片元数据
  extractImageMetadata(element) {
    const metadata = {};
    
    // 提取风格信息
    const styleEl = element.querySelector('[class*="Style"], .image-style');
    if (styleEl) {
      metadata.style = styleEl.innerText;
    }
    
    // 提取尺寸信息
    const sizeEl = element.querySelector('[class*="Size"], .image-size');
    if (sizeEl) {
      metadata.size = sizeEl.innerText;
    }
    
    // 提取生成时间
    const timeEl = element.querySelector('time, [class*="Timestamp"]');
    if (timeEl) {
      metadata.timestamp = timeEl.getAttribute('datetime') || timeEl.innerText;
    }
    
    // 提取模型信息
    const modelEl = element.querySelector('[class*="Model"], .model-info');
    if (modelEl) {
      metadata.model = modelEl.innerText;
    }
    
    return Object.keys(metadata).length > 0 ? metadata : null;
  }

  // 提取参考图片（Ideogram支持参考图片功能）
  extractReferenceImages(element) {
    const images = [];
    
    const refSelectors = [
      '.reference-images img',
      '[data-testid="reference-image"]',
      'div[class*="ReferenceImage"] img',
      '.source-images img',
      '.input-images img'
    ];
    
    refSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach(img => {
        if (img.src && !this.isIdeogramImage(img)) {
          images.push({
            src: this.cleanImageUrl(img.src),
            alt: '参考图片',
            type: 'reference'
          });
        }
      });
    });
    
    return images;
  }

  // 重写原生按钮添加方法
  addNativeButton(container) {
    if (container.querySelector('.chimer-share-ideogram-btn')) {
      return;
    }
    
    const button = document.createElement('button');
    button.className = 'chimer-share-ideogram-btn';
    button.setAttribute('aria-label', '生成分享卡片');
    button.title = '生成分享卡片';
    
    // Ideogram风格的按钮
    button.innerHTML = `
      <span style="display: flex; align-items: center; gap: 6px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <path d="M12 8v8"/>
          <path d="M8 12h8"/>
        </svg>
        <span>分享</span>
      </span>
    `;
    
    button.style.cssText = `
      position: absolute;
      top: 10px;
      right: 10px;
      background: white;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 6px 12px;
      cursor: pointer;
      font-size: 13px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #333;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
      box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      z-index: 100;
    `;
    
    button.addEventListener('mouseenter', () => {
      button.style.background = '#f8f8f8';
      button.style.borderColor = '#ccc';
      button.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)';
    });
    
    button.addEventListener('mouseleave', () => {
      button.style.background = 'white';
      button.style.borderColor = '#e0e0e0';
      button.style.boxShadow = '0 2px 8px rgba(0,0,0,0.08)';
    });
    
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      
      const conversation = this.extractConversation(container);
      if (conversation && conversation.images.length > 0) {
        console.log('[Chimer Share] Ideogram share triggered:', conversation);
        window.previewManager?.showPreview(conversation);
      }
    });
    
    // 确保容器有相对定位
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    
    container.appendChild(button);
  }

  // 重写检测新内容方法
  checkForNewContent(node) {
    // Ideogram使用React，需要延迟检测
    setTimeout(() => {
      const images = node.querySelectorAll('.image-result img, div[class*="ImageCard"] img');
      if (images.length > 0) {
        const conversation = this.extractConversation(node);
        if (conversation && conversation.images.length > 0) {
          this.processConversation(conversation);
          
          // 为新加载的图片添加分享按钮
          const containers = node.querySelectorAll('.image-result, div[class*="ImageCard"]');
          containers.forEach(container => {
            this.addNativeButton(container);
          });
        }
      }
    }, 500);
  }
}

// 注册Ideogram检测器
window.ideogramDetector = new IdeogramDetector();
}