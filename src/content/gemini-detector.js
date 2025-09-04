// Gemini页面内容检测器

class GeminiDetector {
  constructor() {
    this.contentCache = new Map();
    this.observers = [];
  }

  // 初始化检测器
  init() {
    console.log('[Chimer Share] Initializing Gemini detector...');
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
    // Gemini的对话容器选择器
    const selectors = [
      '[data-test-id="conversation-turn"]',
      '[jsname="r4nke"]', // Gemini主容器
      'main',
      '.conversation-container',
      '[role="main"]'
    ];

    for (const selector of selectors) {
      const container = DOMHelper.querySelector(selector);
      if (container) {
        console.log('[Chimer Share] Found Gemini chat container:', selector);
        return container;
      }
    }
    
    return document.querySelector('main') || document.body;
  }

  // 查找所有对话
  findAllConversations() {
    const conversations = [];
    
    // 尝试从window.WIZ_global_data获取结构化数据
    if (window.WIZ_global_data) {
      const structuredConvs = this.extractFromWizData();
      conversations.push(...structuredConvs);
    }
    
    // 备用：DOM元素选择器
    const selectors = [
      '[data-test-id="user-input"]',
      '[data-test-id="model-response"]',
      '[jsname="r4nke"] > div',
      '.conversation-turn',
      '[role="article"]'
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

  // 从WIZ_global_data提取对话
  extractFromWizData() {
    const conversations = [];
    
    try {
      // 查找包含图片生成数据的结构
      const wizData = JSON.stringify(window.WIZ_global_data);
      
      // 查找图片URL模式
      const imageUrlPattern = /https:\/\/.*?\.gstatic\.com\/.*?\.(jpg|png|webp)/g;
      const imageUrls = wizData.match(imageUrlPattern) || [];
      
      // 查找分隔符"∞"分割的内容
      const contentPattern = /([^∞]+)∞\[(.*?)\]∞([^∞]*)/g;
      let match;
      
      while ((match = contentPattern.exec(wizData)) !== null) {
        const [_, prompt, imageData, response] = match;
        
        if (imageUrls.length > 0) {
          conversations.push({
            id: this.generateId(),
            prompt: this.cleanText(prompt),
            response: this.cleanText(response),
            images: imageUrls.map(url => ({
              src: url,
              alt: 'Gemini Generated Image',
              width: 1024,
              height: 1024
            })),
            referenceImages: [],
            timestamp: Date.now(),
            platform: 'gemini'
          });
        }
      }
    } catch (error) {
      console.warn('[Chimer Share] Failed to extract from WIZ_global_data:', error);
    }
    
    return conversations;
  }

  // 提取对话对（DOM方式）
  extractConversationPair(element) {
    const result = {
      id: this.generateId(),
      prompt: null,
      response: null,
      images: [],
      referenceImages: [],
      timestamp: Date.now(),
      platform: 'gemini'
    };

    // 查找用户消息
    const userMessage = this.findUserMessage(element);
    if (userMessage) {
      result.prompt = this.extractPromptText(userMessage);
      result.referenceImages = this.extractUserImages(userMessage);
    }

    // 查找Gemini响应和生成的图片
    const modelResponse = this.findModelResponse(element);
    if (modelResponse) {
      result.response = this.extractResponseText(modelResponse);
      result.images = this.extractGeneratedImages(modelResponse);
    }

    // 只有当找到生成的图片时才返回结果
    if (result.images.length > 0) {
      return result;
    }

    return null;
  }

  // 查找用户消息
  findUserMessage(element) {
    // 查找用户输入相关的元素
    const selectors = [
      '[data-test-id="user-input"]',
      '.user-message',
      '.prompt-input',
      '[data-author="user"]'
    ];

    for (const selector of selectors) {
      const userMsg = element.querySelector(selector) || 
                     (element.matches && element.matches(selector) ? element : null);
      if (userMsg) return userMsg;
    }

    // 查找包含用户输入文本的元素
    const textElements = element.querySelectorAll('p, div, span');
    for (const el of textElements) {
      const text = DOMHelper.getTextContent(el);
      if (text.length > 10 && this.looksLikePrompt(text)) {
        return el;
      }
    }

    return null;
  }

  // 查找模型响应
  findModelResponse(element) {
    const selectors = [
      '[data-test-id="model-response"]',
      '.model-response',
      '.gemini-response',
      '[data-author="model"]'
    ];

    for (const selector of selectors) {
      const modelMsg = element.querySelector(selector) ||
                      (element.matches && element.matches(selector) ? element : null);
      if (modelMsg) return modelMsg;
    }

    // 查找包含图片的响应元素
    const imgContainers = element.querySelectorAll('div, section');
    for (const container of imgContainers) {
      if (container.querySelector('img[src*="gstatic"]')) {
        return container;
      }
    }

    return element;
  }

  // 提取提示词文本
  extractPromptText(element) {
    // 优先从aria-label或title获取
    if (element.getAttribute('aria-label')) {
      return element.getAttribute('aria-label');
    }
    
    if (element.getAttribute('title')) {
      return element.getAttribute('title');
    }

    // 从文本内容获取
    const textElements = element.querySelectorAll('p, div, span');
    let text = '';
    textElements.forEach(el => {
      if (!el.querySelector('img')) {
        text += DOMHelper.getTextContent(el) + ' ';
      }
    });

    return this.cleanText(text.trim());
  }

  // 提取响应文本
  extractResponseText(element) {
    const textElements = element.querySelectorAll('p, div, span');
    let text = '';
    textElements.forEach(el => {
      if (!el.querySelector('img') && !el.querySelector('button')) {
        const content = DOMHelper.getTextContent(el);
        if (content && !content.startsWith('http')) {
          text += content + ' ';
        }
      }
    });
    return this.cleanText(text.trim());
  }

  // 提取用户上传的图片
  extractUserImages(element) {
    const images = [];
    const imgElements = element.querySelectorAll('img');
    
    imgElements.forEach(img => {
      // Gemini用户上传的图片通常不在gstatic域名
      if (!img.src.includes('gstatic') && 
          !img.src.includes('avatar') && 
          !img.src.includes('icon')) {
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

  // 提取生成的图片
  extractGeneratedImages(element) {
    const images = [];
    
    // 查找Gemini生成的图片（通常在gstatic.com域名）
    const imgSelectors = [
      'img[src*="gstatic.com"]',
      'img[src*="googleusercontent.com"]',
      'img[alt*="Generated"]',
      'img[alt*="AI"]'
    ];

    imgSelectors.forEach(selector => {
      const imgElements = element.querySelectorAll(selector);
      imgElements.forEach(img => {
        // 验证是否为生成的图片（通常较大）
        if ((img.naturalWidth > 200 || img.width > 200) && 
            !img.src.includes('avatar')) {
          images.push({
            src: img.src,
            alt: img.alt || 'Gemini Generated Image',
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
    const conversation = this.extractConversationPair(node);
    if (conversation) {
      this.processConversation(conversation);
    }
  }

  // 处理对话
  processConversation(conversation) {
    if (!conversation || !conversation.images.length) return;

    console.log('[Chimer Share] Found Gemini conversation:', conversation);

    // 缓存对话数据
    this.contentCache.set(conversation.id, conversation);

    // 为每个生成的图片添加悬浮按钮
    conversation.images.forEach(image => {
      if (image.element) {
        window.floatingButton?.attachToImage(image.element, conversation);
      }
    });
  }

  // 工具函数：清理文本
  cleanText(text) {
    return text.replace(/\s+/g, ' ')
              .replace(/[∞\[\]]/g, '')
              .replace(/https?:\/\/[^\s]+/g, '')
              .trim();
  }

  // 工具函数：判断是否像提示词
  looksLikePrompt(text) {
    // 简单启发式规则
    const keywords = ['generate', 'create', 'draw', 'image', 'picture', '生成', '创建', '画'];
    const lowerText = text.toLowerCase();
    return keywords.some(keyword => lowerText.includes(keyword)) ||
           (text.length > 20 && text.length < 500);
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
    return `gemini_conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // 获取选中的内容
  getSelectedContent() {
    const selection = window.getSelection();
    if (!selection.rangeCount) return null;

    const range = selection.getRangeAt(0);
    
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
window.geminiDetector = new GeminiDetector();