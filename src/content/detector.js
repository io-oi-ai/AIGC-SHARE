// ChatGPT页面内容检测器

class ChatGPTDetector {
  constructor() {
    this.contentCache = new Map();
    this.observers = [];
  }

  // 初始化检测器
  init() {
    this.detectExistingContent();
    this.observeNewContent();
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

    const chatContainer = this.getChatContainer();
    if (chatContainer) {
      observer.observe(chatContainer, {
        childList: true,
        subtree: true
      });
      this.observers.push(observer);
    }
  }

  // 获取聊天容器
  getChatContainer() {
    // ChatGPT的主要对话容器选择器（需要根据实际页面调整）
    const selectors = [
      'main [role="presentation"]',
      'main .flex.flex-col',
      '[data-testid="conversation-turn"]',
      '.flex.flex-col.items-center'
    ];

    for (const selector of selectors) {
      const container = DOMHelper.querySelector(selector);
      if (container) return container;
    }
    
    return document.querySelector('main') || document.body;
  }

  // 查找所有对话
  findAllConversations() {
    const conversations = [];
    
    // 尝试不同的选择器来查找对话组
    const selectors = [
      '[data-message-author="user"]',
      '[data-message-author="assistant"]',
      '.group.w-full',
      '.text-base'
    ];

    selectors.forEach(selector => {
      const elements = DOMHelper.querySelectorAll(selector);
      elements.forEach(el => {
        const conv = this.extractConversationPair(el);
        if (conv) conversations.push(conv);
      });
    });

    return this.deduplicateConversations(conversations);
  }

  // 提取对话对（prompt + response）
  extractConversationPair(element) {
    const result = {
      id: this.generateId(),
      prompt: null,
      response: null,
      images: [],
      referenceImages: [],
      timestamp: Date.now()
    };

    // 查找用户消息（prompt）
    const userMessage = this.findUserMessage(element);
    if (userMessage) {
      result.prompt = this.extractPromptText(userMessage);
      result.referenceImages = this.extractUserImages(userMessage);
    }

    // 查找AI响应和生成的图片
    const aiResponse = this.findAIResponse(element);
    if (aiResponse) {
      result.response = this.extractResponseText(aiResponse);
      result.images = this.extractGeneratedImages(aiResponse);
    }

    // 只有当找到DALL-E生成的图片时才返回结果
    if (result.images.length > 0) {
      return result;
    }

    return null;
  }

  // 查找用户消息
  findUserMessage(element) {
    // 如果元素本身是用户消息
    if (element.getAttribute('data-message-author') === 'user') {
      return element;
    }

    // 向上查找父元素中的用户消息
    let parent = element.parentElement;
    while (parent && parent !== document.body) {
      const userMsg = parent.querySelector('[data-message-author="user"]');
      if (userMsg) return userMsg;
      
      // 检查前一个兄弟元素
      const prevSibling = parent.previousElementSibling;
      if (prevSibling) {
        const userMsg = prevSibling.querySelector('[data-message-author="user"]');
        if (userMsg) return userMsg;
      }
      
      parent = parent.parentElement;
    }

    return null;
  }

  // 查找AI响应
  findAIResponse(element) {
    // 如果元素本身是AI响应
    if (element.getAttribute('data-message-author') === 'assistant') {
      return element;
    }

    // 查找相邻的AI响应
    let current = element;
    while (current) {
      const nextSibling = current.nextElementSibling;
      if (nextSibling) {
        const aiMsg = nextSibling.querySelector('[data-message-author="assistant"]');
        if (aiMsg) return aiMsg;
        if (nextSibling.getAttribute('data-message-author') === 'assistant') {
          return nextSibling;
        }
      }
      current = nextSibling;
    }

    return null;
  }

  // 提取提示词文本
  extractPromptText(element) {
    const textElements = element.querySelectorAll('p, div[class*="text"]');
    let text = '';
    textElements.forEach(el => {
      // 排除包含图片的元素
      if (!el.querySelector('img')) {
        text += DOMHelper.getTextContent(el) + '\n';
      }
    });
    return text.trim();
  }

  // 提取响应文本
  extractResponseText(element) {
    const textElements = element.querySelectorAll('p, div[class*="text"]');
    let text = '';
    textElements.forEach(el => {
      if (!el.querySelector('img')) {
        text += DOMHelper.getTextContent(el) + '\n';
      }
    });
    return text.trim();
  }

  // 提取用户上传的图片
  extractUserImages(element) {
    const images = [];
    const imgElements = element.querySelectorAll('img');
    
    imgElements.forEach(img => {
      // 排除头像等非内容图片
      if (!img.src.includes('avatar') && !img.src.includes('icon')) {
        images.push({
          src: img.src,
          alt: img.alt || '',
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height
        });
      }
    });
    
    return images;
  }

  // 提取AI生成的图片
  extractGeneratedImages(element) {
    const images = [];
    
    // 查找DALL-E生成的图片
    const imgSelectors = [
      'img[alt*="DALL"]',
      'img[alt*="Generated"]',
      'img[src*="dalle"]',
      'img[src*="openai"]'
    ];

    imgSelectors.forEach(selector => {
      const imgElements = element.querySelectorAll(selector);
      imgElements.forEach(img => {
        // 验证是否为生成的图片（通常较大）
        if (img.naturalWidth > 200 || img.width > 200) {
          images.push({
            src: img.src,
            alt: img.alt || 'AI Generated Image',
            width: img.naturalWidth || img.width,
            height: img.naturalHeight || img.height,
            element: img
          });
        }
      });
    });

    // 去重
    const uniqueImages = [];
    const srcSet = new Set();
    images.forEach(img => {
      if (!srcSet.has(img.src)) {
        srcSet.add(img.src);
        uniqueImages.push(img);
      }
    });

    return uniqueImages;
  }

  // 检查新内容
  checkForNewContent(node) {
    const conversations = this.extractConversationPair(node);
    if (conversations) {
      this.processConversation(conversations);
    }
  }

  // 处理对话
  processConversation(conversation) {
    if (!conversation || !conversation.images.length) return;

    // 缓存对话数据
    this.contentCache.set(conversation.id, conversation);

    // 为每个生成的图片添加悬浮按钮
    conversation.images.forEach(image => {
      if (image.element) {
        window.floatingButton?.attachToImage(image.element, conversation);
      }
    });
  }

  // 去重对话
  deduplicateConversations(conversations) {
    const unique = new Map();
    conversations.forEach(conv => {
      const key = `${conv.prompt}-${conv.images.map(i => i.src).join(',')}`;
      if (!unique.has(key)) {
        unique.set(key, conv);
      }
    });
    return Array.from(unique.values());
  }

  // 生成唯一ID
  generateId() {
    return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 获取选中的内容
  getSelectedContent() {
    const selection = window.getSelection();
    if (!selection.rangeCount) return null;

    const range = selection.getRangeAt(0);
    const container = range.commonAncestorContainer;
    
    // 查找选中区域内的图片
    const selectedImages = [];
    const fragment = range.cloneContents();
    const images = fragment.querySelectorAll('img');
    images.forEach(img => {
      selectedImages.push({
        src: img.src,
        alt: img.alt || ''
      });
    });

    return {
      text: selection.toString().trim(),
      images: selectedImages,
      range: range
    };
  }

  // 清理
  destroy() {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
    this.contentCache.clear();
  }
}

// 创建全局实例
window.chatGPTDetector = new ChatGPTDetector();