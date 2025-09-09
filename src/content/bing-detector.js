// Bing Create (DALL-E 3)平台检测器

if (typeof BingCreateDetector === 'undefined') {
class BingCreateDetector extends BaseDetector {
  constructor() {
    super('bing-create');
  }

  // 获取Bing Create平台配置
  getConfig() {
    return {
      // 内容容器选择器
      containerSelectors: [
        '#giric',  // 主容器
        '.gi_cont',
        '#b_results',
        '.crea-results-container',
        'main[role="main"]'
      ],
      
      // 生成结果选择器
      conversationSelectors: [
        '.gir_mmimg',  // 图片结果容器
        '.imgpt_container',
        '.crea-result-item',
        'div[data-ri]',  // 结果项
        '.gil_err_tc'  // 包含提示词的容器
      ],
      
      // 原生按钮位置选择器
      nativeButtonSelectors: [
        '.gir_mmimg .imgpt_container',
        '.crea-result-actions',
        '.iir_hdr'  // 图片标题栏
      ],
      
      // 按钮图标
      buttonIcon: '🎨',
      
      // 按钮样式
      buttonStyle: {
        position: 'absolute',
        top: '10px',
        right: '10px',
        background: 'rgba(255, 255, 255, 0.9)',
        border: '1px solid #ddd',
        borderRadius: '4px',
        padding: '6px 10px',
        cursor: 'pointer',
        fontSize: '14px',
        zIndex: '1000',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }
    };
  }

  // 提取提示词
  extractPrompt(element) {
    // 1. 从输入框获取
    const inputSelectors = [
      '#sb_form_q',  // Bing搜索框
      'input[name="q"]',
      'textarea[placeholder*="Describe"]',
      '.crea-prompt-input'
    ];
    
    for (const selector of inputSelectors) {
      const input = document.querySelector(selector);
      if (input && input.value) {
        return this.cleanPromptText(input.value);
      }
    }
    
    // 2. 从URL参数获取
    const urlParams = new URLSearchParams(window.location.search);
    const prompt = urlParams.get('q') || urlParams.get('prompt');
    if (prompt) {
      return this.cleanPromptText(decodeURIComponent(prompt));
    }
    
    // 3. 从页面元素获取
    const promptSelectors = [
      '.gil_err_tc',  // 提示词显示区域
      '.giric_pto',
      '.prompt-text',
      'h2.b_topTitle'
    ];
    
    for (const selector of promptSelectors) {
      const promptEl = element.querySelector(selector) || document.querySelector(selector);
      if (promptEl) {
        const text = promptEl.innerText || promptEl.textContent;
        if (text && text.length > 10) {
          return this.cleanPromptText(text);
        }
      }
    }
    
    return null;
  }

  // 提取生成的图片
  extractGeneratedImages(element) {
    const images = [];
    
    // 1. 主要图片选择器
    const imageSelectors = [
      '.gir_mmimg img',  // 主图片
      '.mimg img',
      '.imgpt img',
      'img.rms_img',
      '.crea-result-image img'
    ];
    
    imageSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector) || document.querySelectorAll(selector);
      imgs.forEach(img => {
        if (this.isGeneratedImage(img)) {
          const imageInfo = {
            src: this.getHighResImageUrl(img),
            alt: img.alt || 'Bing Create生成的图片',
            type: 'generated',
            width: img.naturalWidth || 1024,
            height: img.naturalHeight || 1024
          };
          
          // 避免重复
          if (!images.some(i => i.src === imageInfo.src)) {
            images.push(imageInfo);
          }
        }
      });
    });
    
    // 2. 处理懒加载图片
    const lazySelectors = [
      'img[data-src]',
      'img[data-bm]'
    ];
    
    lazySelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector) || document.querySelectorAll(selector);
      imgs.forEach(img => {
        const src = img.getAttribute('data-src') || img.getAttribute('data-bm');
        if (src && this.isDallE3Url(src)) {
          images.push({
            src: this.cleanImageUrl(src),
            alt: 'Bing Create生成的图片',
            type: 'generated',
            width: 1024,
            height: 1024
          });
        }
      });
    });
    
    return images;
  }

  // 判断是否为生成的图片
  isGeneratedImage(img) {
    if (!img || !img.src) return false;
    
    const src = img.src.toLowerCase();
    
    // 检查是否为DALL-E 3生成的图片URL特征
    return (
      src.includes('th.bing.com') ||
      src.includes('www.bing.com/images/create') ||
      src.includes('dalle') ||
      src.includes('openai') ||
      src.includes('/rp/') ||  // Bing的结果路径
      src.includes('/th?id=')  // Bing缩略图ID
    ) && !src.includes('favicon') && !src.includes('logo');
  }

  // 判断是否为DALL-E 3的URL
  isDallE3Url(url) {
    if (!url) return false;
    const lowerUrl = url.toLowerCase();
    return (
      lowerUrl.includes('dalle') ||
      lowerUrl.includes('openai') ||
      lowerUrl.includes('bing.com/images') ||
      lowerUrl.includes('th.bing.com')
    );
  }

  // 获取高清图片URL
  getHighResImageUrl(img) {
    let src = img.src;
    
    // 尝试获取高清版本
    if (img.dataset.src) {
      src = img.dataset.src;
    }
    
    // 处理Bing缩略图URL，转换为高清版本
    if (src.includes('&w=') || src.includes('&h=')) {
      src = src.replace(/&w=\d+/, '&w=1024')
               .replace(/&h=\d+/, '&h=1024')
               .replace(/&q=\d+/, '&q=100');
    }
    
    // 如果是缩略图URL，尝试获取原图
    if (src.includes('th?id=')) {
      const id = src.match(/th\?id=([^&]+)/);
      if (id && id[1]) {
        // 构建原图URL
        src = `https://th.bing.com/th?id=${id[1]}&w=1024&h=1024&c=7&r=0&o=5&pid=1.7`;
      }
    }
    
    return this.cleanImageUrl(src);
  }

  // 提取参考图片（Bing Create较少有参考图片功能）
  extractReferenceImages(element) {
    const images = [];
    
    // 查找可能的参考图片区域
    const refSelectors = [
      '.reference-images img',
      '.upload-preview img',
      '.source-image img'
    ];
    
    refSelectors.forEach(selector => {
      const imgs = element.querySelectorAll(selector);
      imgs.forEach(img => {
        if (img.src && !this.isGeneratedImage(img)) {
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

  // 清理提示词文本
  cleanPromptText(text) {
    if (!text) return '';
    
    return text
      .replace(/^create\s+/i, '')  // 移除"create"前缀
      .replace(/^generate\s+/i, '')  // 移除"generate"前缀
      .replace(/\s+-\s+Bing.*$/i, '')  // 移除Bing后缀
      .replace(/\s+-\s+Image Creator.*$/i, '')  // 移除Image Creator后缀
      .replace(/\n+/g, ' ')
      .trim();
  }

  // 重写原生按钮添加方法
  addNativeButton(container) {
    // 检查是否已存在按钮
    if (container.querySelector('.chimer-share-bing-btn')) {
      return;
    }
    
    const button = document.createElement('button');
    button.className = 'chimer-share-bing-btn';
    button.setAttribute('aria-label', '生成分享卡片');
    button.title = '生成分享卡片';
    
    // 使用Bing风格的按钮
    button.innerHTML = `
      <span style="display: flex; align-items: center; gap: 4px;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.11 0 2-.9 2-2V5c0-1.1-.89-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
        </svg>
        <span>分享</span>
      </span>
    `;
    
    button.style.cssText = `
      position: absolute;
      top: 10px;
      right: 10px;
      background: white;
      border: 1px solid #d0d0d0;
      border-radius: 20px;
      padding: 6px 12px;
      cursor: pointer;
      font-size: 13px;
      font-family: 'Segoe UI', system-ui, sans-serif;
      color: #444;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: all 0.2s;
      box-shadow: 0 1px 3px rgba(0,0,0,0.12);
      z-index: 1000;
    `;
    
    button.addEventListener('mouseenter', () => {
      button.style.background = '#f0f0f0';
      button.style.borderColor = '#b0b0b0';
    });
    
    button.addEventListener('mouseleave', () => {
      button.style.background = 'white';
      button.style.borderColor = '#d0d0d0';
    });
    
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      e.preventDefault();
      
      // 获取当前图片容器中的所有信息
      const conversation = this.extractConversation(container);
      if (conversation && conversation.images.length > 0) {
        console.log('[Chimer Share] Bing Create share triggered:', conversation);
        window.previewManager?.showPreview(conversation);
      }
    });
    
    // 确保容器有相对定位
    if (getComputedStyle(container).position === 'static') {
      container.style.position = 'relative';
    }
    
    container.appendChild(button);
  }

  // 重写检测新内容方法，适配Bing的动态加载
  checkForNewContent(node) {
    // Bing Create使用动态加载，需要延迟检测
    setTimeout(() => {
      const images = node.querySelectorAll('.gir_mmimg img, .mimg img');
      if (images.length > 0) {
        const conversation = this.extractConversation(node);
        if (conversation && conversation.images.length > 0) {
          this.processConversation(conversation);
          
          // 为新加载的图片添加分享按钮
          const containers = node.querySelectorAll('.gir_mmimg, .imgpt_container');
          containers.forEach(container => {
            this.addNativeButton(container);
          });
        }
      }
    }, 1000);
  }
}

// 注册Bing Create检测器
window.bingCreateDetector = new BingCreateDetector();
}