// 平台检测器基类 - 所有平台检测器的父类

if (typeof BaseDetector === 'undefined') {
class BaseDetector {
  constructor(platformName) {
    this.platform = platformName;
    this.contentCache = new Map();
    this.observers = [];
    this.config = this.getConfig();
  }

  // 初始化检测器
  init() {
    console.log(`[Chimer Share] Initializing ${this.platform} detector...`);
    this.detectExistingContent();
    this.observeNewContent();
    this.setupNativeIntegration();
  }

  // 获取平台配置 - 子类必须实现
  getConfig() {
    throw new Error('getConfig() must be implemented by subclass');
  }

  // 检测现有内容
  detectExistingContent() {
    const conversations = this.findAllConversations();
    conversations.forEach(conv => this.processConversation(conv));
  }

  // 监听新内容
  observeNewContent() {
    const observer = new MutationObserver(
      DOMHelper.debounce((mutations) => {
        mutations.forEach(mutation => {
          if (mutation.addedNodes.length) {
            mutation.addedNodes.forEach(node => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                this.checkForNewContent(node);
              }
            });
          }
        });
      }, 500)
    );

    const container = this.getContentContainer();
    if (container) {
      observer.observe(container, {
        childList: true,
        subtree: true
      });
      this.observers.push(observer);
    }
  }

  // 获取内容容器 - 使用配置中的选择器
  getContentContainer() {
    const selectors = this.config.containerSelectors || [];
    
    for (const selector of selectors) {
      const container = DOMHelper.querySelector(selector);
      if (container) return container;
    }
    
    return document.querySelector('main') || document.body;
  }

  // 查找所有对话/生成记录
  findAllConversations() {
    const conversations = [];
    const selectors = this.config.conversationSelectors || [];

    selectors.forEach(selector => {
      const elements = DOMHelper.querySelectorAll(selector);
      elements.forEach(el => {
        const conv = this.extractConversation(el);
        if (conv && conv.images && conv.images.length > 0) {
          conversations.push(conv);
        }
      });
    });

    return this.deduplicateConversations(conversations);
  }

  // 提取对话内容 - 子类可以重写
  extractConversation(element) {
    const result = {
      id: this.generateId(),
      platform: this.platform,
      prompt: null,
      response: null,
      images: [],
      referenceImages: [],
      timestamp: Date.now()
    };

    // 提取提示词
    result.prompt = this.extractPrompt(element);
    
    // 提取参考图片
    result.referenceImages = this.extractReferenceImages(element);
    
    // 提取生成的图片
    result.images = this.extractGeneratedImages(element);
    
    // 提取响应文本
    result.response = this.extractResponse(element);

    return result;
  }

  // 提取提示词 - 子类必须实现
  extractPrompt(element) {
    throw new Error('extractPrompt() must be implemented by subclass');
  }

  // 提取生成的图片 - 子类必须实现
  extractGeneratedImages(element) {
    throw new Error('extractGeneratedImages() must be implemented by subclass');
  }

  // 提取参考图片 - 子类可以重写
  extractReferenceImages(element) {
    return [];
  }

  // 提取响应文本 - 子类可以重写
  extractResponse(element) {
    return '';
  }

  // 设置原生UI集成
  setupNativeIntegration() {
    if (this.config.nativeButtonSelectors) {
      this.injectNativeButtons();
    }
  }

  // 注入原生按钮
  injectNativeButtons() {
    const selectors = this.config.nativeButtonSelectors || [];
    
    selectors.forEach(selector => {
      const elements = DOMHelper.querySelectorAll(selector);
      elements.forEach(el => {
        if (!el.querySelector('.chimer-share-native-btn')) {
          this.addNativeButton(el);
        }
      });
    });
  }

  // 添加原生按钮
  addNativeButton(container) {
    const button = document.createElement('button');
    button.className = 'chimer-share-native-btn';
    button.innerHTML = this.config.buttonIcon || '🎨';
    button.title = '生成分享卡片';
    
    // 应用平台特定的样式
    if (this.config.buttonStyle) {
      Object.assign(button.style, this.config.buttonStyle);
    }
    
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleShareButtonClick(container);
    });
    
    container.appendChild(button);
  }

  // 处理分享按钮点击
  handleShareButtonClick(container) {
    const conversation = this.extractConversation(container);
    if (conversation) {
      window.previewManager?.showPreview(conversation);
    }
  }

  // 检查新内容
  checkForNewContent(node) {
    const conversation = this.extractConversation(node);
    if (conversation && conversation.images && conversation.images.length > 0) {
      this.processConversation(conversation);
    }
  }

  // 处理对话
  processConversation(conversation) {
    if (!this.contentCache.has(conversation.id)) {
      this.contentCache.set(conversation.id, conversation);
      console.log(`[Chimer Share] New ${this.platform} content detected:`, conversation);
    }
  }

  // 去重对话
  deduplicateConversations(conversations) {
    const seen = new Set();
    return conversations.filter(conv => {
      const key = `${conv.prompt}-${conv.images.length}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // 生成唯一ID
  generateId() {
    return `${this.platform}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // 清理图片URL
  cleanImageUrl(url) {
    if (!url) return null;
    
    // 处理相对路径
    if (url.startsWith('/')) {
      url = window.location.origin + url;
    }
    
    // 处理data URL
    if (url.startsWith('data:')) {
      return url;
    }
    
    // 处理blob URL
    if (url.startsWith('blob:')) {
      return url;
    }
    
    return url;
  }

  // 销毁检测器
  destroy() {
    try {
      this.observers.forEach(observer => {
        try {
          observer.disconnect();
        } catch (e) {
          console.debug('[AI Art Share Card] Observer disconnect error:', e);
        }
      });
      this.observers = [];
      this.contentCache.clear();
    } catch (error) {
      console.debug('[AI Art Share Card] Destroy error:', error);
    }
  }
}

// 导出基类
window.BaseDetector = BaseDetector;
}