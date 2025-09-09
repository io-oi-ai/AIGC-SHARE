// Midjourney Web平台检测器

if (typeof MidjourneyDetector === 'undefined') {
class MidjourneyDetector extends BaseDetector {
  constructor() {
    super('midjourney');
  }

  // 获取Midjourney平台配置
  getConfig() {
    return {
      // 内容容器选择器
      containerSelectors: [
        '[data-testid="image-grid"]',
        '.image-gallery',
        'div[class*="Gallery"]',
        'div[class*="ImageGrid"]',
        'main[class*="explore"]',
        '.feed-container'
      ],
      
      // 图片卡片选择器
      conversationSelectors: [
        '[data-testid="image-card"]',
        'div[class*="ImageCard"]',
        '.image-item',
        'article[class*="Card"]',
        'div[class*="JobCard"]',
        '.generation-item'
      ],
      
      // 原生按钮位置选择器
      nativeButtonSelectors: [
        '[data-testid="image-actions"]',
        'div[class*="ImageActions"]',
        '.image-toolbar',
        'div[class*="ActionBar"]'
      ],
      
      // 按钮图标
      buttonIcon: '🎨',
      
      // 按钮样式
      buttonStyle: {
        position: 'absolute',
        top: '8px',
        right: '8px',
        background: 'rgba(0, 0, 0, 0.7)',
        border: 'none',
        borderRadius: '8px',
        padding: '8px',
        cursor: 'pointer',
        fontSize: '16px',
        color: 'white',
        zIndex: '10',
        backdropFilter: 'blur(10px)'
      }
    };
  }

  // 提取提示词
  extractPrompt(element) {
    // 1. 从图片卡片中查找prompt
    const promptSelectors = [
      '[data-testid="prompt-text"]',
      'div[class*="PromptText"]',
      '.image-prompt',
      'p[class*="prompt"]',
      '.generation-prompt',
      'span[class*="JobPrompt"]'
    ];
    
    for (const selector of promptSelectors) {
      const promptEl = element.querySelector(selector);
      if (promptEl) {
        return this.cleanMidjourneyPrompt(promptEl.innerText);
      }
    }
    
    // 2. 从图片详情模态框查找
    const modalSelectors = [
      '[role="dialog"] [class*="prompt"]',
      '.modal-content .prompt-section',
      '[data-testid="image-modal"] .prompt'
    ];
    
    for (const selector of modalSelectors) {
      const modalPrompt = document.querySelector(selector);
      if (modalPrompt) {
        return this.cleanMidjourneyPrompt(modalPrompt.innerText);
      }
    }
    
    // 3. 从图片元数据提取
    const img = element.querySelector('img[alt*="--"], img[title*="--"]');
    if (img) {
      const altText = img.alt || img.title;
      if (altText && altText.includes('--')) {
        return this.extractPromptFromAlt(altText);
      }
    }
    
    // 4. 从Discord集成数据提取（如果是Discord版本）
    const discordData = element.querySelector('[data-discord-prompt]');
    if (discordData) {
      return this.cleanMidjourneyPrompt(discordData.getAttribute('data-discord-prompt'));
    }
    
    return null;
  }

  // 从alt文本提取prompt
  extractPromptFromAlt(altText) {
    // Midjourney的alt文本通常包含完整prompt
    // 格式：prompt --参数1 --参数2
    const promptMatch = altText.match(/^([^-]+)(?:--.*)?$/);
    if (promptMatch) {
      return this.cleanMidjourneyPrompt(promptMatch[1]);
    }
    return this.cleanMidjourneyPrompt(altText);
  }

  // 清理Midjourney提示词
  cleanMidjourneyPrompt(text) {
    if (!text) return '';
    
    return text
      .replace(/--ar\s+\d+:\d+/gi, '')  // 移除宽高比参数
      .replace(/--v\s+[\d.]+/gi, '')     // 移除版本参数
      .replace(/--s\s+\d+/gi, '')        // 移除风格化参数
      .replace(/--q\s+[\d.]+/gi, '')     // 移除质量参数
      .replace(/--chaos\s+\d+/gi, '')    // 移除混沌参数
      .replace(/--no\s+[^\s-]+/gi, '')   // 移除负面提示词
      .replace(/--niji/gi, '')           // 移除niji模式
      .replace(/--style\s+\w+/gi, '')    // 移除风格参数
      .replace(/--seed\s+\d+/gi, '')     // 移除种子参数
      .replace(/--iw\s+[\d.]+/gi, '')    // 移除图片权重
      .replace(/\*\*([^*]+)\*\*/g, '$1') // 移除加粗标记
      .replace(/\s+/g, ' ')              // 规范化空格
      .trim();
  }

  // 提取生成的图片
  extractGeneratedImages(element) {
    const images = [];
    
    // 1. 主图片选择器
    const imageSelectors = [
      'img[data-testid="generated-image"]',
      'img[class*="GeneratedImage"]',
      '.image-container img',
      'img[src*="cdn.midjourney.com"]',
      'img[src*="media.discordapp.net"]',
      'div[class*="ImageWrapper"] img'
    ];
    
    imageSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach(img => {
        if (this.isMidjourneyImage(img)) {
          const imageInfo = {
            src: this.getMidjourneyHighRes(img),
            alt: img.alt || 'Midjourney生成的图片',
            type: 'generated',
            width: img.naturalWidth || parseInt(img.getAttribute('width')) || 1024,
            height: img.naturalHeight || parseInt(img.getAttribute('height')) || 1024,
            metadata: this.extractImageMetadata(img)
          };
          
          // 提取Midjourney特有的信息
          const jobId = this.extractJobId(element);
          if (jobId) {
            imageInfo.jobId = jobId;
          }
          
          if (!images.some(i => i.src === imageInfo.src)) {
            images.push(imageInfo);
          }
        }
      });
    });
    
    // 2. 处理upscale后的图片（通常是4个变体）
    const variantSelectors = [
      '.image-variants img',
      'div[class*="Variations"] img',
      '.upscale-grid img'
    ];
    
    variantSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach((img, index) => {
        if (this.isMidjourneyImage(img)) {
          images.push({
            src: this.getMidjourneyHighRes(img),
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

  // 判断是否为Midjourney图片
  isMidjourneyImage(img) {
    if (!img || !img.src) return false;
    
    const src = img.src.toLowerCase();
    return (
      src.includes('midjourney.com') ||
      src.includes('discordapp.net') ||
      src.includes('discord.com') ||
      src.includes('mj-cdn') ||
      (img.alt && img.alt.includes('--'))  // Midjourney特有的参数标记
    );
  }

  // 获取Midjourney高清图片
  getMidjourneyHighRes(img) {
    let src = img.src;
    
    // 处理Discord CDN的图片URL
    if (src.includes('media.discordapp.net') || src.includes('cdn.discordapp.com')) {
      // 确保获取最高质量
      if (!src.includes('?')) {
        src += '?width=2048&height=2048';
      } else {
        src = src.replace(/width=\d+/, 'width=2048')
                 .replace(/height=\d+/, 'height=2048');
      }
    }
    
    // 处理Midjourney CDN
    if (src.includes('cdn.midjourney.com')) {
      // 移除缩略图参数
      src = src.replace(/_thumb\d+/, '')
               .replace(/\?.*$/, '');
    }
    
    return this.cleanImageUrl(src);
  }

  // 提取Job ID
  extractJobId(element) {
    // Midjourney的Job ID用于标识生成任务
    const jobSelectors = [
      '[data-job-id]',
      '[data-testid*="job-"]',
      'div[class*="JobId"]'
    ];
    
    for (const selector of jobSelectors) {
      const jobEl = element.querySelector(selector);
      if (jobEl) {
        return jobEl.getAttribute('data-job-id') || 
               jobEl.getAttribute('data-testid')?.replace('job-', '') ||
               jobEl.innerText;
      }
    }
    
    return null;
  }

  // 提取图片元数据
  extractImageMetadata(img) {
    const metadata = {};
    
    // 从父元素提取信息
    const parent = img.closest('[data-testid="image-card"], div[class*="ImageCard"]');
    if (parent) {
      // 提取参数
      const params = parent.querySelector('[class*="Parameters"], .image-params');
      if (params) {
        metadata.parameters = params.innerText;
      }
      
      // 提取时间
      const time = parent.querySelector('time, [class*="Timestamp"]');
      if (time) {
        metadata.timestamp = time.getAttribute('datetime') || time.innerText;
      }
      
      // 提取用户
      const user = parent.querySelector('[class*="Username"], .author-name');
      if (user) {
        metadata.author = user.innerText;
      }
    }
    
    return metadata;
  }

  // 提取参考图片
  extractReferenceImages(element) {
    const images = [];
    
    // Midjourney的参考图片通常在prompt中通过URL引用
    const refSelectors = [
      '.reference-images img',
      '[data-testid="reference-image"]',
      'div[class*="ReferenceImage"] img',
      '.image-prompt img'  // prompt区域的图片
    ];
    
    refSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach(img => {
        if (img.src && !this.isMidjourneyImage(img)) {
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
    if (container.querySelector('.chimer-share-mj-btn')) {
      return;
    }
    
    const button = document.createElement('button');
    button.className = 'chimer-share-mj-btn';
    button.setAttribute('aria-label', '生成分享卡片');
    button.title = '生成分享卡片';
    
    // Midjourney风格的按钮
    button.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z"/>
        <path d="M12 22V2"/>
        <path d="M2 7h20"/>
      </svg>
    `;
    
    button.style.cssText = `
      position: absolute;
      top: 12px;
      right: 12px;
      width: 36px;
      height: 36px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border: none;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: white;
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
      transition: all 0.3s ease;
      z-index: 100;
    `;
    
    button.addEventListener('mouseenter', () => {
      button.style.transform = 'scale(1.1)';
      button.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.6)';
    });
    
    button.addEventListener('mouseleave', () => {
      button.style.transform = 'scale(1)';
      button.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
    });
    
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      
      const conversation = this.extractConversation(container);
      if (conversation && conversation.images.length > 0) {
        console.log('[Chimer Share] Midjourney share triggered:', conversation);
        window.previewManager?.showPreview(conversation);
      }
    });
    
    // 确保容器有相对定位
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    
    container.appendChild(button);
  }
}

// 注册Midjourney检测器
window.midjourneyDetector = new MidjourneyDetector();
}