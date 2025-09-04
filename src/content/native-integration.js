// 原生UI集成 - 在平台原生界面中添加分享按钮

class NativeIntegration {
  constructor(platform) {
    this.platform = platform;
    this.injectedButtons = new Map();
    this.observers = [];
  }

  // 初始化
  init() {
    console.log(`[Chimer Share] Initializing native integration for ${this.platform}...`);
    
    if (this.platform === 'gemini') {
      this.initGeminiIntegration();
    } else if (this.platform === 'chatgpt') {
      this.initChatGPTIntegration();
    }
  }

  // Gemini集成
  initGeminiIntegration() {
    // 监听页面变化，在图片生成后添加分享按钮
    const observer = new MutationObserver(DOMHelper.debounce(() => {
      this.injectGeminiButtons();
    }, 500));

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    this.observers.push(observer);
    
    // 立即检查现有内容
    setTimeout(() => this.injectGeminiButtons(), 1000);
  }

  // ChatGPT集成
  initChatGPTIntegration() {
    // 监听页面变化，在图片生成后添加分享按钮
    const observer = new MutationObserver(DOMHelper.debounce(() => {
      this.injectChatGPTButtons();
    }, 500));

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    this.observers.push(observer);
    
    // 立即检查现有内容
    setTimeout(() => this.injectChatGPTButtons(), 1000);
  }

  // 注入Gemini按钮
  injectGeminiButtons() {
    // 查找Gemini生成的图片
    const imageContainers = document.querySelectorAll('img[src*="gstatic.com"]');
    
    imageContainers.forEach(img => {
      if (this.injectedButtons.has(img.src)) return;
      
      // 查找图片的操作按钮容器
      const actionContainer = this.findGeminiActionContainer(img);
      if (actionContainer) {
        this.addGeminiShareButton(actionContainer, img);
      }
    });
  }

  // 查找Gemini操作按钮容器
  findGeminiActionContainer(img) {
    // 向上查找包含操作按钮的容器
    let current = img.parentElement;
    let attempts = 0;
    
    while (current && attempts < 10) {
      // 查找包含按钮的容器
      const buttons = current.querySelectorAll('button, [role="button"]');
      if (buttons.length > 0) {
        // 检查是否有下载、复制等操作按钮
        const hasActionButtons = Array.from(buttons).some(btn => {
          const text = btn.textContent.toLowerCase();
          const ariaLabel = btn.getAttribute('aria-label')?.toLowerCase() || '';
          return text.includes('download') || text.includes('copy') || 
                 ariaLabel.includes('download') || ariaLabel.includes('copy') ||
                 btn.querySelector('svg');
        });
        
        if (hasActionButtons) {
          return current;
        }
      }
      
      current = current.parentElement;
      attempts++;
    }
    
    // 兜底：在图片父容器中创建操作区
    return img.parentElement;
  }

  // 添加Gemini分享按钮
  addGeminiShareButton(container, img) {
    // 创建分享按钮
    const shareBtn = document.createElement('button');
    shareBtn.className = 'chimer-share-native-btn';
    shareBtn.title = '生成分享卡片';
    shareBtn.setAttribute('aria-label', '生成分享卡片');
    
    // 使用与Gemini一致的样式
    shareBtn.style.cssText = `
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: 18px;
      border: none;
      background: transparent;
      cursor: pointer;
      color: #5f6368;
      transition: all 0.2s ease;
      margin: 0 4px;
    `;
    
    // 添加分享图标
    shareBtn.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <circle cx="8.5" cy="8.5" r="1.5"></circle>
        <polyline points="21 15 16 10 5 21"></polyline>
      </svg>
    `;
    
    // 悬停效果
    shareBtn.addEventListener('mouseenter', () => {
      shareBtn.style.backgroundColor = '#f1f3f4';
    });
    
    shareBtn.addEventListener('mouseleave', () => {
      shareBtn.style.backgroundColor = 'transparent';
    });
    
    // 点击事件
    shareBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handleNativeShare(img);
    });
    
    // 插入按钮
    this.insertButton(container, shareBtn);
    
    // 记录已注入
    this.injectedButtons.set(img.src, shareBtn);
    
    console.log('[Chimer Share] Gemini share button injected for:', img.src);
  }

  // 注入ChatGPT按钮
  injectChatGPTButtons() {
    // 查找ChatGPT生成的图片
    const imageContainers = document.querySelectorAll('img[alt*="DALL"], img[src*="dalle"]');
    
    imageContainers.forEach(img => {
      if (this.injectedButtons.has(img.src)) return;
      
      const actionContainer = this.findChatGPTActionContainer(img);
      if (actionContainer) {
        this.addChatGPTShareButton(actionContainer, img);
      }
    });
  }

  // 查找ChatGPT操作按钮容器
  findChatGPTActionContainer(img) {
    let current = img.parentElement;
    let attempts = 0;
    
    while (current && attempts < 10) {
      // 查找包含操作按钮的容器
      const buttons = current.querySelectorAll('button[aria-label]');
      if (buttons.length > 0) {
        return current;
      }
      
      current = current.parentElement;
      attempts++;
    }
    
    return img.parentElement;
  }

  // 添加ChatGPT分享按钮
  addChatGPTShareButton(container, img) {
    const shareBtn = document.createElement('button');
    shareBtn.className = 'chimer-share-native-btn';
    shareBtn.title = '生成分享卡片';
    
    // 使用ChatGPT风格的样式
    shareBtn.style.cssText = `
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border-radius: 6px;
      border: none;
      background: rgba(0, 0, 0, 0.1);
      cursor: pointer;
      color: #374151;
      transition: all 0.2s ease;
      margin: 0 2px;
    `;
    
    shareBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <circle cx="8.5" cy="8.5" r="1.5"></circle>
        <polyline points="21 15 16 10 5 21"></polyline>
      </svg>
    `;
    
    shareBtn.addEventListener('mouseenter', () => {
      shareBtn.style.backgroundColor = 'rgba(0, 0, 0, 0.2)';
    });
    
    shareBtn.addEventListener('mouseleave', () => {
      shareBtn.style.backgroundColor = 'rgba(0, 0, 0, 0.1)';
    });
    
    shareBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handleNativeShare(img);
    });
    
    this.insertButton(container, shareBtn);
    this.injectedButtons.set(img.src, shareBtn);
    
    console.log('[Chimer Share] ChatGPT share button injected for:', img.src);
  }

  // 插入按钮到合适的位置
  insertButton(container, button) {
    // 尝试找到最佳插入位置
    const existingButtons = container.querySelectorAll('button, [role="button"]');
    
    if (existingButtons.length > 0) {
      // 插入到最后一个按钮后面
      const lastButton = existingButtons[existingButtons.length - 1];
      lastButton.parentNode.insertBefore(button, lastButton.nextSibling);
    } else {
      // 如果没有找到按钮，创建一个操作容器
      let actionBar = container.querySelector('.chimer-action-bar');
      if (!actionBar) {
        actionBar = document.createElement('div');
        actionBar.className = 'chimer-action-bar';
        actionBar.style.cssText = `
          position: absolute;
          top: 8px;
          right: 8px;
          display: flex;
          gap: 4px;
          background: rgba(255, 255, 255, 0.9);
          border-radius: 8px;
          padding: 4px;
          backdrop-filter: blur(4px);
        `;
        
        // 确保容器有相对定位
        if (getComputedStyle(container).position === 'static') {
          container.style.position = 'relative';
        }
        
        container.appendChild(actionBar);
      }
      
      actionBar.appendChild(button);
    }
  }

  // 处理原生分享点击
  handleNativeShare(img) {
    console.log('[Chimer Share] Native share clicked for:', img.src);
    
    // 查找相关的对话数据
    let conversationData = null;
    
    if (window.chimerShare) {
      conversationData = window.chimerShare.findConversationByImage(img.src);
    }
    
    // 如果找不到对话数据，创建基础数据
    if (!conversationData) {
      conversationData = {
        id: `native_${Date.now()}`,
        prompt: '生成分享卡片',
        response: '',
        images: [{
          src: img.src,
          alt: img.alt || 'AI Generated Image',
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height
        }],
        referenceImages: [],
        timestamp: Date.now(),
        platform: this.platform,
        isNativeShare: true
      };
    }
    
    // 直接生成分享卡片
    if (window.previewManager) {
      window.previewManager.generateCardDirectly(conversationData);
    }
  }

  // 清理
  destroy() {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
    
    // 移除所有注入的按钮
    this.injectedButtons.forEach(button => {
      if (button && button.parentNode) {
        button.remove();
      }
    });
    this.injectedButtons.clear();
  }
}

// 导出到全局
window.NativeIntegration = NativeIntegration;