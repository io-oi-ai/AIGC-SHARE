// 主入口文件 - 初始化所有模块

class ChimerShare {
  constructor() {
    this.initialized = false;
    this.modules = {};
    this.platform = this.detectPlatform();
  }

  // 初始化扩展
  async init() {
    if (this.initialized) return;
    
    // 如果是不支持的平台，静默退出
    if (this.platform === 'unknown') {
      return;
    }
    
    console.log(`[AI Art Share Card] Initializing on ${this.platform} platform...`);
    
    try {
      // 等待页面加载完成
      await this.waitForPageReady();
      
      // 初始化各个模块
      this.initModules();
      
      // 设置消息监听
      this.setupMessageListeners();
      
      // 初始化预览管理器
      this.initPreviewManager();
      
      this.initialized = true;
      console.log('[AI Art Share Card] Initialization complete');
      
    } catch (error) {
      console.error('[AI Art Share Card] Initialization failed:', error);
    }
  }

  // 等待页面准备就绪
  waitForPageReady() {
    return new Promise((resolve) => {
      if (document.readyState === 'complete') {
        resolve();
      } else {
        window.addEventListener('load', resolve);
      }
    });
  }

  // 检测平台
  detectPlatform() {
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;
    
    if (hostname.includes('chatgpt.com') || hostname.includes('chat.openai.com')) {
      return 'chatgpt';
    } else if (
      hostname.includes('gemini.google.com') || 
      hostname.includes('bard.google.com') ||
      (hostname.includes('google.com') && (
        pathname.includes('/app/') || 
        pathname.includes('/chat') || 
        pathname.includes('/share') ||
        document.title.toLowerCase().includes('gemini')
      ))
    ) {
      return 'gemini';
    } else if (hostname.includes('claude.ai')) {
      return 'claude';
    } else if (hostname.includes('bing.com') && pathname.includes('/images/create')) {
      return 'bing-create';
    } else if (hostname.includes('midjourney.com')) {
      return 'midjourney';
    } else if (hostname.includes('ideogram.ai')) {
      return 'ideogram';
    }
    return 'unknown';
  }

  // 初始化模块
  initModules() {
    // 根据平台初始化对应的检测器
    let detector = null;
    
    switch (this.platform) {
      case 'chatgpt':
        if (window.chatGPTDetector) {
          detector = window.chatGPTDetector;
          console.log('[Chimer Share] ChatGPT Detector initialized');
        }
        break;
        
      case 'gemini':
        if (window.geminiDetector) {
          detector = window.geminiDetector;
          console.log('[Chimer Share] Gemini Detector initialized');
        }
        break;
        
      case 'claude':
        if (window.claudeDetector) {
          detector = window.claudeDetector;
          console.log('[Chimer Share] Claude Detector initialized');
        }
        break;
        
      case 'bing-create':
        if (window.bingCreateDetector) {
          detector = window.bingCreateDetector;
          console.log('[Chimer Share] Bing Create Detector initialized');
        }
        break;
        
      case 'midjourney':
        if (window.midjourneyDetector) {
          detector = window.midjourneyDetector;
          console.log('[Chimer Share] Midjourney Detector initialized');
        }
        break;
        
      case 'ideogram':
        if (window.ideogramDetector) {
          detector = window.ideogramDetector;
          console.log('[Chimer Share] Ideogram Detector initialized');
        }
        break;
        
      default:
        // 对于不支持的平台，不显示警告，只记录调试信息
        if (this.platform !== 'unknown') {
          console.debug('[AI Art Share Card] Platform not yet supported:', this.platform);
        }
        return;
    }
    
    if (detector) {
      detector.init();
      this.modules.detector = detector;
    }
    
    // 悬浮按钮和选择处理器已移除，只保留右键菜单功能
  }

  // 初始化预览管理器
  initPreviewManager() {
    // 创建预览管理器实例
    window.previewManager = new PreviewManager();
  }

  // 设置消息监听
  setupMessageListeners() {
    // 监听来自background script的消息
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // 保持消息通道开放
    });
    
    // 监听来自页面的消息
    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'CHIMER_SHARE') {
        this.handleWindowMessage(event.data);
      }
    });
  }

  // 处理扩展消息
  handleMessage(request, sender, sendResponse) {
    console.log('[AI Art Share Card] Received message:', request);
    
    switch (request.action) {
      case 'ping':
        // 响应ping请求，确认content script已加载
        sendResponse({ success: true, platform: this.platform });
        return true;
        
      case 'generate-card':
        // 从右键菜单触发
        try {
          this.handleContextMenuAction(request.data);
          sendResponse({ success: true, message: 'Card generation initiated' });
        } catch (error) {
          console.error('[Chimer Share] Error handling context menu action:', error);
          sendResponse({ success: false, error: error.message });
        }
        break;
        
      case 'show-preview':
        // 显示预览窗口
        if (window.previewManager) {
          window.previewManager.openPreview(request.data);
        }
        sendResponse({ success: true });
        break;
        
      case 'get-page-data':
        // 获取页面数据
        const pageData = this.collectPageData();
        sendResponse({ success: true, data: pageData });
        break;
        
      default:
        sendResponse({ success: false, error: 'Unknown action' });
    }
  }

  // 处理窗口消息
  handleWindowMessage(message) {
    switch (message.action) {
      case 'preview-closed':
        // 预览窗口关闭
        console.log('[Chimer Share] Preview closed');
        break;
        
      case 'card-generated':
        // 卡片生成完成
        console.log('[Chimer Share] Card generated:', message.data);
        break;
    }
  }

  // 处理右键菜单操作
  handleContextMenuAction(data) {
    console.log('[Chimer Share] Context menu action:', data);
    
    // 智能分析选中的内容
    const selectedContent = this.analyzeSelectedContent(data);
    
    if (selectedContent) {
      // 直接生成卡片，简化交互
      window.previewManager?.generateCardDirectly(selectedContent);
    } else {
      // 兜底处理
      const fallbackData = this.createFallbackData(data);
      window.previewManager?.generateCardDirectly(fallbackData);
    }
  }

  // 智能分析选中内容
  analyzeSelectedContent(data) {
    console.log('[AI Art Share Card] Analyzing selected content:', data);
    
    try {
      const detector = this.modules.detector;
      
      // 获取当前选中的内容
      const selection = window.getSelection();
      const selectedText = data.selectionText || (selection ? selection.toString().trim() : '');
      
      console.log('[AI Art Share Card] Selected text:', selectedText);
      
      // 如果有选择范围，基于选择范围分析
      if (selection && selection.rangeCount > 0) {
        console.log('[AI Art Share Card] Analyzing based on selection range');
        return this.analyzeSelectionRange(selection, selectedText, data);
      }
      
      // 如果没有选中内容，尝试基础处理
      if (!selectedText && !selection) {
        console.log('[Chimer Share] No selection, using fallback');
        return this.createFallbackData(data);
      }

      const range = selection ? selection.getRangeAt(0) : null;
      const container = range ? range.commonAncestorContainer : document.body;
      
      // 查找包含的元素
      const parentElement = container.nodeType === Node.TEXT_NODE ? 
                           container.parentElement : container;
      
      // 智能提取对话信息
      const conversationData = this.extractSmartConversationData(parentElement, selectedText);
      
      console.log('[Chimer Share] Extracted conversation data:', conversationData);
      return conversationData;
      
    } catch (error) {
      console.error('[Chimer Share] Error analyzing content:', error);
      return this.createFallbackData(data);
    }
  }

  // 智能提取对话数据
  extractSmartConversationData(element, selectedText) {
    const result = {
      id: `smart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      prompt: '',
      response: '',
      images: [],
      referenceImages: [],
      timestamp: Date.now(),
      platform: this.platform,
      isSmartExtracted: true
    };

    // 查找最近的对话容器
    let conversationContainer = element;
    let attempts = 0;
    
    while (conversationContainer && attempts < 10) {
      if (this.isConversationContainer(conversationContainer)) {
        break;
      }
      conversationContainer = conversationContainer.parentElement;
      attempts++;
    }

    if (!conversationContainer) {
      conversationContainer = element;
    }

    // 智能提取提示词
    result.prompt = this.extractSmartPrompt(conversationContainer, selectedText);
    
    // 智能分类图片
    const imageClassification = this.classifyImages(conversationContainer);
    result.referenceImages = imageClassification.reference;
    result.images = imageClassification.generated;
    
    // 提取响应文本（可选）
    result.response = this.extractSmartResponse(conversationContainer);

    return result;
  }

  // 判断是否为对话容器
  isConversationContainer(element) {
    if (!element || !element.classList) return false;
    
    const containerSelectors = [
      'data-message-author',
      'group', 'conversation', 'chat',
      'turn', 'message', 'response'
    ];
    
    return containerSelectors.some(sel => 
      element.hasAttribute(sel) || 
      element.className.toLowerCase().includes(sel.toLowerCase())
    );
  }

  // 智能提取提示词
  extractSmartPrompt(container, selectedText) {
    // 1. 首先清理选中的文本，再判断是否有效
    const cleanedSelection = this.cleanPromptText(selectedText || '');
    if (cleanedSelection && cleanedSelection.length > 3) {
      return cleanedSelection;
    }

    // 2. 查找用户输入的提示词
    const userMessages = container.querySelectorAll('[data-message-author="user"]');
    for (const userMsg of userMessages) {
      const text = this.extractCleanText(userMsg);
      if (text && this.looksLikePrompt(text)) {
        return this.cleanPromptText(text);
      }
    }

    // 3. 兜底：使用清理后的选中文本或默认文本
    return cleanedSelection || 'Generate Share Card';
  }

  // 判断是否像提示词
  looksLikePrompt(text) {
    if (!text || text.length < 3 || text.length > 1000) return false;
    
    const invalidStartPatterns = [
      /^(ChatGPT说|ChatGPT|AI说|助手说|回答|回复)/i,
      /^(Sure|Of course|I'll|Here's|Let me)/i,
      /^(当然|好的|我来|让我|这里是)/,
      /^(https?:\/\/|www\.)/
    ];
    
    return !invalidStartPatterns.some(pattern => pattern.test(text.trim()));
  }

  // 清理提示词文本
  cleanPromptText(text) {
    if (!text) return '';
    
    console.log('%c🧹 FALLBACK CLEANING:', 'color: #FF5722');
    console.log('Input:', text.substring(0, 200));
    
    const cleaned = text
      // 清理ChatGPT相关前缀（开头）
      .replace(/^(ChatGPT\s*说|ChatGPT\s*回答|ChatGPT|AI\s*说|助手\s*说|回答|回复)[：:]\s*/gi, '')
      // 清理ChatGPT相关后缀（结尾）
      .replace(/\s*(ChatGPT\s*说|ChatGPT\s*回答|AI\s*说|助手\s*说|回答|回复)[：:]\s*$/gi, '')
      // 清理换行符后的ChatGPT说
      .replace(/\n+\s*(ChatGPT\s*说|AI\s*说|助手\s*说)[：:]\s*$/gi, '')
      // 清理英文礼貌用语
      .replace(/^(Sure|Of course|I'll|Here's|Let me)\s*,?\s*/i, '')
      // 清理中文礼貌用语
      .replace(/^(当然|好的|我来|让我|这里是)[：:，,]?\s*/, '')
      // 清理多余的冒号和标点
      .replace(/^[：:，,]\s*/, '')
      .replace(/\s*[：:，,]\s*$/, '')
      // 清理开头的引号
      .replace(/^["'「」]\s*/, '')
      // 清理AI回复相关内容
      .replace(/(\u56fe\u7247\u5df2\u521b\u5efa|\u56fe\u7247\u5df2\u751f\u6210|\u751f\u6210\u5b8c\u6210|Please hold on.*?)(\s|$)/gi, '')
      .replace(/(I'll create|I'll generate|\u6211\u6b63\u5728|\u6b63\u5728\u751f\u6210|\u6b63\u5728\u521b\u5efa).*?(\\.|\u3002|$)/gi, '')
      // 清理多余的换行符和空格
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      // 清理首尾空白
      .trim();
    
    console.log('Output:', cleaned.substring(0, 200));
    return cleaned;
  }

  // 分类图片 - 基于消息结构改进
  classifyImages(container) {
    const result = { reference: [], generated: [] };
    const images = container.querySelectorAll('img');
    
    console.log('[Chimer Share] Classifying', images.length, 'images in container');
    
    // 首先找到包含用户提示词的消息元素
    const promptElement = this.findPromptElement(container);
    console.log('[Chimer Share] Found prompt element:', !!promptElement);
    
    images.forEach((img, index) => {
      // 跳过小图标和头像
      if (this.isSystemIcon(img)) {
        console.log(`[Chimer Share] Skipping system icon ${index}:`, img.src);
        return;
      }
      
      // 首先尝试基于消息作者的分类（更准确）
      const messageContainer = this.findMessageContainer(img);
      let classification = 'unknown';
      
      if (messageContainer) {
        const messageAuthor = messageContainer.getAttribute('data-message-author');
        console.log(`[Chimer Share] Image ${index} - Message author:`, messageAuthor);
        
        // 对于ChatGPT：基于消息作者判断
        // user消息 = 参考图，assistant消息 = 生成图
        if (messageAuthor === 'user') {
          classification = 'reference';
          console.log(`[Chimer Share] -> Classified as REFERENCE (user message/before ChatGPT response)`);
        } else if (messageAuthor === 'assistant') {
          classification = 'generated';
          console.log(`[Chimer Share] -> Classified as GENERATED (assistant message/after ChatGPT response)`);
        }
      }
      
      // 如果基于消息作者分类失败，尝试基于"ChatGPT说"标记的位置
      if (classification === 'unknown') {
        classification = this.classifyByResponseMarker(img, container);
        console.log(`[Chimer Share] -> Classification by response marker:`, classification);
      }
      
      // 最后的回退：基于位置分类
      if (classification === 'unknown') {
        classification = this.classifyByMessagePosition(img, promptElement);
        console.log(`[Chimer Share] -> Final fallback classification:`, classification);
      }
      
      console.log(`[Chimer Share] Image ${index} final classification:`, classification, img.src);
      
      if (classification === 'generated') {
        result.generated.push({
          src: img.src,
          alt: img.alt || 'AI Generated Image',
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
          element: img
        });
      } else if (classification === 'reference') {
        result.reference.push({
          src: img.src,
          alt: img.alt || 'Reference Image',
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
          element: img
        });
      }
    });
    
    console.log('[Chimer Share] Classification result:', {
      reference: result.reference.length,
      generated: result.generated.length
    });
    
    return result;
  }

  // 判断是否为系统图标
  isSystemIcon(img) {
    const src = img.src.toLowerCase();
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    
    // 小尺寸图片通常是图标
    if (width < 50 && height < 50) return true;
    
    // 常见系统图片路径
    if (src.includes('avatar') || src.includes('icon') || src.includes('logo')) return true;
    
    return false;
  }
  
  // 分类单个图片
  classifySingleImage(img) {
    const src = img.src.toLowerCase();
    const alt = img.alt.toLowerCase();
    
    console.log('[Chimer Share] Classifying image:', {
      src: img.src,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height
    });
    
    // 查找图片在DOM中的位置上下文
    const messageContainer = this.findMessageContainer(img);
    console.log('[Chimer Share] Found message container:', !!messageContainer);
    
    if (messageContainer) {
      const messageAuthor = messageContainer.getAttribute('data-message-author');
      console.log('[Chimer Share] Message author for image:', messageAuthor);
      
      // 基于消息作者分类
      if (messageAuthor === 'user') {
        console.log('[Chimer Share] -> Classified as reference (user message)');
        return 'reference';
      } else if (messageAuthor === 'assistant') {
        console.log('[Chimer Share] -> Classified as generated (assistant message)');
        return 'generated';
      }
    }
    
    // 兜底：基于URL和内容特征判断
    console.log('[Chimer Share] Using fallback classification...');
    
    // ChatGPT生成的图片特征 - 优先级最高
    if (src.includes('dalle') || alt.includes('dall') || alt.includes('generated')) {
      console.log('[Chimer Share] -> Classified as generated (DALL-E)');
      return 'generated';
    }
    
    // Gemini生成的图片
    if (src.includes('gstatic.com') && !src.includes('avatar')) {
      console.log('[Chimer Share] -> Classified as generated (gstatic)');
      return 'generated';
    }
    
    // 基于页面位置的更智能分类
    const classification = this.classifyByPosition(img);
    if (classification !== 'unknown') {
      console.log('[Chimer Share] -> Classified by position:', classification);
      return classification;
    }
    
    // ChatGPT的文件API - 需要进一步区分
    if (src.includes('chatgpt.com/backend-api/estuary/content') || 
        src.includes('backend-api/conversation') ||
        src.includes('file-') ||
        src.includes('/estuary/')) {
      
      // 检查图片是否在用户提示的区域
      if (this.isInUserPromptArea(img)) {
        console.log('[Chimer Share] -> Classified as reference (in user prompt area)');
        return 'reference';
      } else {
        console.log('[Chimer Share] -> Classified as generated (AI response area)');
        return 'generated';
      }
    }
    
    // 默认较大的图片为生成图
    const isLargeImage = (img.naturalWidth > 200 || img.width > 200);
    const defaultClass = isLargeImage ? 'generated' : 'unknown';
    console.log('[Chimer Share] -> Fallback classification:', defaultClass);
    return defaultClass;
  }
  
  // 查找图片所属的消息容器
  findMessageContainer(img) {
    let element = img;
    let attempts = 0;
    const maxAttempts = 15;
    
    console.log('[Chimer Share] Searching for message container starting from:', element.tagName);
    
    while (element && attempts < maxAttempts) {
      console.log(`[Chimer Share] Attempt ${attempts}: checking element`, element.tagName, element.className);
      
      // 检查data-message-author属性
      if (element.hasAttribute && element.hasAttribute('data-message-author')) {
        const author = element.getAttribute('data-message-author');
        console.log('[Chimer Share] Found message container with author:', author);
        return element;
      }
      
      // 检查是否有消息相关的class或属性
      if (element.classList && (
        element.classList.contains('group') ||
        element.classList.contains('message') ||
        element.matches('[data-message-author]')
      )) {
        console.log('[Chimer Share] Found message container by class:', element.className);
        return element;
      }
      
      // 检查父元素是否有message相关属性
      if (element.querySelector && element.querySelector('[data-message-author]')) {
        const messageEl = element.querySelector('[data-message-author]');
        console.log('[Chimer Share] Found nested message element:', messageEl.getAttribute('data-message-author'));
        return messageEl;
      }
      
      element = element.parentElement;
      attempts++;
    }
    
    console.log('[Chimer Share] No message container found after', attempts, 'attempts');
    return null;
  }

  // 判断是否为生成的图片（保留兼容性）
  isGeneratedImage(img) {
    // 简单的兜底分类
    return this.fallbackClassification(img) === 'generated';
  }

  // 判断是否为参考图片（保留兼容性）
  isReferenceImage(img) {
    // 简单的兜底分类
    return this.fallbackClassification(img) === 'reference';
  }
  
  // 查找包含提示词的元素
  findPromptElement(container) {
    console.log('[Chimer Share] Searching for prompt element in container');
    
    // 首先尝试查找用户消息容器 (data-message-author="user")
    const userMessages = container.querySelectorAll('[data-message-author="user"]');
    console.log('[Chimer Share] Found', userMessages.length, 'user message containers');
    
    if (userMessages.length > 0) {
      // 返回最后一个用户消息（通常是最相关的提示）
      const lastUserMessage = userMessages[userMessages.length - 1];
      console.log('[Chimer Share] Using last user message as prompt element');
      return lastUserMessage;
    }
    
    // 如果没有找到用户消息容器，则查找包含特定关键词的文本元素
    const textElements = container.querySelectorAll('*');
    
    for (const element of textElements) {
      const text = element.textContent || '';
      
      // 扩展关键词匹配 - 更灵活的提示词检测
      if (text.length > 10 && (
          text.includes('图片') || text.includes('画') || text.includes('生成') || 
          text.includes('制作') || text.includes('创建') || text.includes('设计') ||
          text.includes('转换') || text.includes('风格') || text.includes('draw') ||
          text.includes('create') || text.includes('generate') || text.includes('make')
        )) {
        console.log('[Chimer Share] Found prompt by keywords in element:', text.substring(0, 100));
        return element;
      }
    }
    
    console.log('[Chimer Share] No specific prompt element found, using container itself');
    return container;
  }
  
  // 基于响应标记分类图片（ChatGPT说/AI回复标记）
  classifyByResponseMarker(img, container) {
    console.log('[Chimer Share] Trying to classify by response marker');
    
    // 查找响应标记（ChatGPT说、AI说、Assistant说等）
    const responseMarkers = [
      'ChatGPT说', 'ChatGPT 说', 'ChatGPT回答', 'ChatGPT 回答',
      'AI说', 'AI 说', 'Assistant说', 'Assistant 说',
      '助手说', '助手 说', '回答：', '回复：'
    ];
    
    // 获取容器中的所有文本节点
    const walker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );
    
    let responseMarkerNode = null;
    let markerPosition = null;
    
    // 查找响应标记
    while (walker.nextNode()) {
      const textNode = walker.currentNode;
      const text = textNode.textContent;
      
      for (const marker of responseMarkers) {
        if (text.includes(marker)) {
          responseMarkerNode = textNode;
          // 获取标记在页面中的位置
          const range = document.createRange();
          range.selectNode(textNode);
          const rect = range.getBoundingClientRect();
          markerPosition = rect.top;
          console.log('[Chimer Share] Found response marker:', marker, 'at Y position:', markerPosition);
          break;
        }
      }
      
      if (responseMarkerNode) break;
    }
    
    if (markerPosition !== null) {
      // 获取图片的位置
      const imgRect = img.getBoundingClientRect();
      const imgPosition = imgRect.top;
      
      console.log('[Chimer Share] Comparing positions - Image Y:', imgPosition, 'Marker Y:', markerPosition);
      
      // 如果图片在标记之前（上方），是参考图
      if (imgPosition < markerPosition - 10) { // 10px容差
        console.log('[Chimer Share] -> Image is BEFORE response marker (REFERENCE)');
        return 'reference';
      } else {
        console.log('[Chimer Share] -> Image is AFTER response marker (GENERATED)');
        return 'generated';
      }
    }
    
    console.log('[Chimer Share] No response marker found');
    return 'unknown';
  }
  
  // 基于消息位置分类图片
  classifyByMessagePosition(img, promptElement) {
    if (!promptElement) {
      // 如果没有找到提示词元素，使用兜底逻辑
      console.log('[Chimer Share] No prompt element found, using fallback');
      return this.fallbackClassification(img);
    }
    
    // 检查图片是否在提示词元素内部或同一个消息容器内
    const imgContainer = this.findImageContainer(img);
    const promptContainer = this.findImageContainer(promptElement);
    
    console.log('[Chimer Share] Comparing containers:');
    console.log('  - Image container found:', !!imgContainer);
    console.log('  - Prompt container found:', !!promptContainer);
    console.log('  - Image src:', img.src);
    
    // 检查是否在同一个消息容器内
    const sameContainer = imgContainer && promptContainer && 
        (imgContainer === promptContainer || imgContainer.contains(promptElement) || promptContainer.contains(img));
    
    // 检查图片是否在提示词附近（位置检测）
    const nearPrompt = this.isImageNearPrompt(img, promptElement);
    
    console.log('[Chimer Share] Classification checks:');
    console.log('  - Same container:', sameContainer);
    console.log('  - Near prompt:', nearPrompt);
    
    // 在ChatGPT中的逻辑：和用户提示词在一起的是参考图，分离的是生成图
    // 但注意：实际上基于message-author的分类已经很准确了
    if (sameContainer || nearPrompt) {
      console.log('[Chimer Share] -> Image is with user prompt (REFERENCE)');
      return 'reference';
    } else {
      console.log('[Chimer Share] -> Image is separate from prompt (GENERATED)');
      return 'generated';
    }
  }
  
  // 查找图片所属的容器
  findImageContainer(element) {
    let current = element;
    let attempts = 0;
    
    console.log('[Chimer Share] Looking for image container starting from:', element.tagName || element.nodeType);
    
    while (current && attempts < 15) {
      console.log(`[Chimer Share] Container search attempt ${attempts}:`, current.tagName, current.className);
      
      // 优先查找消息容器（data-message-author）
      if (current.hasAttribute && current.hasAttribute('data-message-author')) {
        const author = current.getAttribute('data-message-author');
        console.log('[Chimer Share] Found message container with author:', author);
        return current;
      }
      
      // 查找包含消息容器的父元素
      if (current.querySelector && current.querySelector('[data-message-author]')) {
        const msgElement = current.querySelector('[data-message-author]');
        console.log('[Chimer Share] Found nested message container');
        return msgElement;
      }
      
      // 查找其他有意义的容器
      if (current.tagName === 'ARTICLE' ||
          current.classList?.contains('group') ||
          current.classList?.contains('message') ||
          (current.textContent && current.textContent.length > 50)) {
        console.log('[Chimer Share] Found general container:', current.tagName, current.className);
        return current;
      }
      
      current = current.parentElement;
      attempts++;
    }
    
    console.log('[Chimer Share] No suitable container found after', attempts, 'attempts');
    return null;
  }
  
  // 检查图片是否靠近提示词（同一消息区域）
  isImageNearPrompt(img, promptElement) {
    try {
      const imgRect = img.getBoundingClientRect();
      const promptRect = promptElement.getBoundingClientRect();
      
      console.log('[Chimer Share] Position check:');
      console.log('  - Image Y:', imgRect.top, '-', imgRect.bottom);
      console.log('  - Prompt Y:', promptRect.top, '-', promptRect.bottom);
      
      // 如果图片和提示词在垂直方向上重叠或接近
      const verticalDistance = Math.min(
        Math.abs(imgRect.bottom - promptRect.top),
        Math.abs(promptRect.bottom - imgRect.top)
      );
      
      const isNear = verticalDistance < 100; // 在100px范围内认为是同一消息
      console.log('  - Vertical distance:', verticalDistance, 'isNear:', isNear);
      
      return isNear;
    } catch (error) {
      console.log('[Chimer Share] Error comparing positions:', error);
      return false;
    }
  }
  
  // 兜底分类逻辑
  fallbackClassification(img) {
    const src = img.src.toLowerCase();
    
    // DALL-E 生成的图片
    if (src.includes('dalle') || src.includes('generated')) {
      return 'generated';
    }
    
    // ChatGPT文件API通常是用户上传的参考图
    if (src.includes('backend-api/estuary/content') || src.includes('file-')) {
      return 'reference';
    }
    
    // Gemini生成的图片
    if (src.includes('gstatic.com') && !src.includes('avatar')) {
      return 'generated';
    }
    
    // 默认大图片为生成图
    const isLarge = (img.naturalWidth > 200 || img.width > 200);
    return isLarge ? 'generated' : 'unknown';
  }
  
  // 基于页面位置分类
  classifyByPosition(img) {
    // 查找图片前面的文本内容
    const beforeText = this.getTextBeforeImage(img);
    const afterText = this.getTextAfterImage(img);
    
    console.log('[Chimer Share] Text before image:', beforeText.substring(0, 100));
    console.log('[Chimer Share] Text after image:', afterText.substring(0, 100));
    
    // 如果图片前面有用户的提示词，通常是参考图
    if (beforeText.includes('图片') || beforeText.includes('照片') || beforeText.includes('参考') ||
        beforeText.includes('将') || beforeText.includes('转化') || beforeText.includes('风格')) {
      return 'reference';
    }
    
    // 如果图片前后有AI生成的特征文本，图片是生成的
    if (beforeText.includes('生成') || beforeText.includes('制作') || beforeText.includes('创建') ||
        afterText.includes('ChatGPT 说') || afterText.includes('这里是') || 
        afterText.includes('我为你') || afterText.includes('生成了') ||
        afterText.includes('生成功能制作') || afterText.includes('图片生成') ||
        afterText.includes('由') && (afterText.includes('生成') || afterText.includes('制作'))) {
      return 'generated';
    }
    
    return 'unknown';
  }
  
  // 检查图片是否在用户提示区域
  isInUserPromptArea(img) {
    // 查找图片周围的DOM结构
    let parent = img.parentElement;
    let attempts = 0;
    
    while (parent && attempts < 8) {
      const parentText = parent.textContent || '';
      
      // 如果周围有用户输入的特征文本
      if (parentText.includes('图片') || 
          parentText.includes('照片') ||
          parentText.includes('参考') ||
          parentText.includes('转化') ||
          parentText.includes('风格')) {
        return true;
      }
      
      // 如果发现AI回复的特征
      if (parentText.includes('ChatGPT 说') ||
          parentText.includes('我来') ||
          parentText.includes('这里是')) {
        return false;
      }
      
      parent = parent.parentElement;
      attempts++;
    }
    
    return false; // 默认不在用户提示区域
  }
  
  // 获取图片前面的文本（简化版本）
  getTextBeforeImage(img) {
    // 获取图片所在的对话容器
    let container = img;
    for (let i = 0; i < 10 && container; i++) {
      if (container.tagName === 'ARTICLE' || 
          container.classList?.contains('group') ||
          container.textContent?.length > 200) {
        break;
      }
      container = container.parentElement;
    }
    
    if (!container) container = document.body;
    
    // 在容器内查找图片前的文本
    const allText = container.textContent || '';
    const imgRect = img.getBoundingClientRect();
    
    // 查找图片前面的文本元素
    let beforeText = '';
    const textElements = container.querySelectorAll('p, div, span');
    
    for (const el of textElements) {
      const elRect = el.getBoundingClientRect();
      // 如果元素在图片上方或左侧，收集其文本
      if (elRect.bottom <= imgRect.top || 
          (elRect.top < imgRect.top && elRect.left < imgRect.left)) {
        const text = el.textContent?.trim();
        if (text && text.length > 5) {
          beforeText += ' ' + text;
          if (beforeText.length > 300) break;
        }
      }
    }
    
    return beforeText.trim();
  }
  
  // 获取图片后面的文本（简化版本）
  getTextAfterImage(img) {
    // 获取图片所在的对话容器
    let container = img;
    for (let i = 0; i < 10 && container; i++) {
      if (container.tagName === 'ARTICLE' || 
          container.classList?.contains('group') ||
          container.textContent?.length > 200) {
        break;
      }
      container = container.parentElement;
    }
    
    if (!container) container = document.body;
    
    const imgRect = img.getBoundingClientRect();
    
    // 查找图片后面的文本元素
    let afterText = '';
    const textElements = container.querySelectorAll('p, div, span');
    
    for (const el of textElements) {
      const elRect = el.getBoundingClientRect();
      // 如果元素在图片下方或右侧，收集其文本
      if (elRect.top >= imgRect.bottom || 
          (elRect.bottom > imgRect.bottom && elRect.left > imgRect.right)) {
        const text = el.textContent?.trim();
        if (text && text.length > 5) {
          afterText += ' ' + text;
          if (afterText.length > 200) break;
        }
      }
    }
    
    return afterText.trim();
  }
  
  // 检查文本节点是否在元素之前
  isNodeBeforeElement(textNode, element) {
    const range = document.createRange();
    range.setStart(textNode, 0);
    range.setEnd(textNode, 0);
    
    const elementRange = document.createRange();
    elementRange.selectNode(element);
    
    return range.compareBoundaryPoints(Range.START_TO_START, elementRange) < 0;
  }

  // 提取干净的文本
  extractCleanText(element) {
    const textElements = element.querySelectorAll('p, div, span');
    let text = '';
    
    textElements.forEach(el => {
      if (!el.querySelector('img, button, svg')) {
        text += el.textContent.trim() + ' ';
      }
    });
    
    return text.trim();
  }

  // 智能提取响应文本
  extractSmartResponse(container) {
    const aiMessages = container.querySelectorAll('[data-message-author="assistant"], [data-message-author="model"]');
    
    for (const aiMsg of aiMessages) {
      const text = this.extractCleanText(aiMsg);
      if (text && text.length > 10 && text.length < 500) {
        return text;
      }
    }
    
    return '';
  }

  // 基于选择范围分析内容（增强调试版）
  analyzeSelectionRange(selection, selectedText, data) {
    console.log('%c===== SELECTION ANALYSIS START =====', 'background: #4CAF50; color: white; padding: 5px;');
    console.log('%c📝 RAW SELECTED TEXT:', 'color: #2196F3; font-weight: bold');
    console.log(selectedText);
    console.log('%c📐 LENGTH:', 'color: #FF9800;', selectedText?.length || 0, 'characters');
    
    try {
      const range = selection.getRangeAt(0);
      const selectionContainer = range.commonAncestorContainer;
      
      console.log('[AI Art Share Card] Selection container:', {
        nodeType: selectionContainer.nodeType,
        nodeName: selectionContainer.nodeName,
        className: selectionContainer.className || 'N/A',
        textContent: selectionContainer.textContent?.substring(0, 100) || 'N/A'
      });
      
      // 找到选择范围的根容器元素
      let container = selectionContainer.nodeType === Node.TEXT_NODE ? 
                     selectionContainer.parentElement : selectionContainer;
      
      console.log('[AI Art Share Card] Initial container:', container?.tagName, container?.className);
      
      // 向上查找到合适的容器（消息或对话块）
      let searchDepth = 0;
      while (container && container !== document.body && searchDepth < 10) {
        console.log(`[AI Art Share Card] Checking container at depth ${searchDepth}:`, container.tagName, container.className);
        
        // Gemini特别处理：如果发现容器中有多张图但选择范围内只有一张，扩展容器范围
        if (this.platform === 'gemini' && container.classList && container.classList.contains('conversation-container')) {
          const allImages = container.querySelectorAll('img');
          const validImages = Array.from(allImages).filter(img => this.isValidContentImage(img));
          
          if (validImages.length >= 2) {
            console.log(`[AI Art Share Card] Gemini: Found conversation container with ${validImages.length} valid images`);
            break; // 使用这个容器，它包含了参考图和生成图
          }
        }
        
        if (container.classList && (
          container.classList.contains('message') ||
          container.classList.contains('conversation-turn') ||
          container.tagName === 'ARTICLE' ||
          container.getAttribute('role') === 'article' ||
          container.textContent.length > 100
        )) {
          break;
        }
        container = container.parentElement;
      }
      
      if (!container) {
        console.log('[AI Art Share Card] No suitable container found in selection');
        return this.createFallbackData(data);
      }
      
      console.log('[AI Art Share Card] ✓ Final selection container found:', {
        tagName: container.tagName,
        className: container.className,
        id: container.id || 'N/A',
        totalImages: container.querySelectorAll('img').length
      });
      
      // 获取选择范围内的所有图片
      const selectionImages = this.getImagesInSelectionRange(range, container);
      console.log(`[AI Art Share Card] ✓ Found ${selectionImages.length} images in selection range`);
      
      if (selectionImages.length === 0) {
        console.warn('[AI Art Share Card] ⚠️ No images found in selection - this may indicate the bug!');
      }
      
      // 分析选择范围内的图片
      const analysisResult = this.analyzeSelectionImages(selectionImages, container, selectedText);
      
      console.log('[AI Art Share Card] ✓ Image analysis result:', {
        reference: analysisResult.reference?.length || 0,
        generated: analysisResult.generated?.length || 0,
        total: (analysisResult.reference?.length || 0) + (analysisResult.generated?.length || 0)
      });
      
      // 智能提取用户提示词
      const userPrompt = this.extractUserPromptFromSelection(container, range, selectedText);
      
      console.log('%c🎯 EXTRACTED USER PROMPT:', 'color: #4CAF50; font-weight: bold');
      console.log(userPrompt);
      
      console.log('%c===== SELECTION ANALYSIS END =====', 'background: #4CAF50; color: white; padding: 5px;');
      
      return {
        id: `selection_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        prompt: userPrompt,
        response: this.extractResponseFromContainer(container),
        images: analysisResult.generated || [],
        referenceImages: analysisResult.reference || [],
        timestamp: Date.now(),
        platform: this.platform,
        isSelection: true,
        selectionContainer: container
      };
      
    } catch (error) {
      console.error('[AI Art Share Card] Error analyzing selection range:', error);
      return this.createFallbackData(data);
    }
  }

  // 获取选择范围内的图片（优化版）
  getImagesInSelectionRange(range, container) {
    const images = new Map(); // 使用Map避免重复
    
    console.log('[AI Art Share Card] Extracting images from selection range...');
    
    try {
      // 方法1: 从选择范围内直接提取图片
      const fragment = range.cloneContents();
      const rangeImages = fragment.querySelectorAll('img');
      rangeImages.forEach(img => {
        if (img.src && this.isValidContentImage(img)) {
          images.set(img.src, img);
          console.log('[AI Art Share Card] Found image in range fragment:', img.src.substring(0, 80));
        }
      });
      
      // 方法2: 检查容器中的所有图片是否与选择范围交叉
      const containerImages = container.querySelectorAll('img');
      console.log(`[AI Art Share Card] Checking ${containerImages.length} container images against selection`);
      
      containerImages.forEach((img, index) => {
        if (!this.isValidContentImage(img)) {
          return;
        }
        
        const isInRange = this.isImageInSelectionRange(img, range);
        console.log(`[AI Art Share Card] Image ${index + 1}: ${isInRange ? 'IN' : 'OUT'} of selection - ${img.src.substring(0, 60)}`);
        
        if (isInRange && !images.has(img.src)) {
          images.set(img.src, img);
        }
      });
      
      // 方法3: Gemini特殊处理 - 如果只找到一张图但容器有多张，尝试智能包含所有图片
      if (this.platform === 'gemini' && images.size === 1 && containerImages.length >= 2) {
        console.log('[AI Art Share Card] Gemini: Only 1 image in selection but container has', containerImages.length, 'images. Applying smart inclusion...');
        
        // 在同一个对话容器中，通常第一张是参考图，后面是生成图
        containerImages.forEach((img, index) => {
          if (this.isValidContentImage(img) && !images.has(img.src)) {
            images.set(img.src, img);
            console.log(`[AI Art Share Card] Gemini smart inclusion: Image ${index + 1} added - ${img.src.substring(0, 60)}`);
          }
        });
      }
      
      const resultImages = Array.from(images.values());
      
      console.log(`[AI Art Share Card] Final selection: ${resultImages.length} images found`);
      resultImages.forEach((img, index) => {
        console.log(`  ${index + 1}. ${img.src.substring(0, 80)}`);
      });
      
      return resultImages.length > 0 ? resultImages : this.getFallbackImagesFromContainer(container, 5);
      
    } catch (error) {
      console.warn('[AI Art Share Card] Error extracting images from selection:', error);
      
      // 降级处理：使用更安全的方法
      return this.getFallbackImagesFromContainer(container, 8); // 最多8张
    }
    
    // 最后检查：如果是Gemini且结果为空，强制包含容器中的所有有效图片
    if (this.platform === 'gemini' && resultImages.length === 0) {
      console.log('[AI Art Share Card] Gemini fallback: No images found in selection, using all container images');
      const containerImages = container.querySelectorAll('img');
      const fallbackImages = [];
      
      containerImages.forEach((img, index) => {
        if (this.isValidContentImage(img)) {
          fallbackImages.push(img);
          console.log(`[AI Art Share Card] Gemini fallback: Including image ${index + 1} - ${img.src.substring(0, 60)}`);
        }
      });
      
      return fallbackImages;
    }
  }
  
  // 降级方法：从容器获取图片
  getFallbackImagesFromContainer(container, maxImages = 5) {
    console.log('[AI Art Share Card] Using fallback image extraction');
    const images = [];
    
    try {
      const allImages = container.querySelectorAll('img');
      let addedCount = 0;
      
      allImages.forEach((img, index) => {
        if (addedCount >= maxImages) return;
        
        if (this.isValidContentImage(img)) {
          images.push(img);
          addedCount++;
          console.log(`[AI Art Share Card] Fallback image ${addedCount}: ${img.src.substring(0, 80)}`);
        }
      });
      
    } catch (error) {
      console.warn('[AI Art Share Card] Fallback extraction failed:', error);
    }
    
    return images;
  }

  // 检查图片是否在选择范围内
  isImageInSelectionRange(img, range) {
    try {
      const imgRange = document.createRange();
      imgRange.selectNode(img);
      
      // 检查图片范围是否与选择范围重叠
      const comparison = range.compareBoundaryPoints(Range.START_TO_START, imgRange);
      const comparison2 = range.compareBoundaryPoints(Range.END_TO_END, imgRange);
      
      // 如果图片在选择范围内或与其重叠
      return comparison <= 0 && comparison2 >= 0;
      
    } catch (error) {
      console.debug('[AI Art Share Card] Range comparison failed:', error);
      
      // 降级：基于位置判断
      try {
        const selectionRect = range.getBoundingClientRect();
        const imgRect = img.getBoundingClientRect();
        
        // 检查图片是否与选择区域在视觉上重叠
        return this.isImageVisuallyInSelection(img, range);
        
      } catch (visualError) {
        console.debug('[AI Art Share Card] Visual overlap check failed:', visualError);
        return false;
      }
    }
  }
  
  // 基于视觉位置检查图片是否在选择范围内
  isImageVisuallyInSelection(img, range) {
    try {
      const selectionRects = [];
      
      // 获取选择范围的所有矩形区域
      for (let i = 0; i < range.getClientRects().length; i++) {
        selectionRects.push(range.getClientRects()[i]);
      }
      
      // 如果没有矩形区域，使用整个范围
      if (selectionRects.length === 0) {
        const boundingRect = range.getBoundingClientRect();
        if (boundingRect.width > 0 && boundingRect.height > 0) {
          selectionRects.push(boundingRect);
        }
      }
      
      const imgRect = img.getBoundingClientRect();
      
      // 检查图片是否与任意一个选择矩形重叠
      for (const selectionRect of selectionRects) {
        const isOverlapping = !(
          imgRect.right < selectionRect.left ||
          imgRect.left > selectionRect.right ||
          imgRect.bottom < selectionRect.top ||
          imgRect.top > selectionRect.bottom
        );
        
        if (isOverlapping) {
          console.log('[AI Art Share Card] Image overlaps with selection rectangle:', {
            img: `${Math.round(imgRect.left)},${Math.round(imgRect.top)} ${Math.round(imgRect.width)}x${Math.round(imgRect.height)}`,
            selection: `${Math.round(selectionRect.left)},${Math.round(selectionRect.top)} ${Math.round(selectionRect.width)}x${Math.round(selectionRect.height)}`
          });
          return true;
        }
      }
      
      console.log('[AI Art Share Card] Image does not overlap with selection:', {
        img: `${Math.round(imgRect.left)},${Math.round(imgRect.top)} ${Math.round(imgRect.width)}x${Math.round(imgRect.height)}`,
        selectionRects: selectionRects.length
      });
      
      return false;
      
    } catch (error) {
      console.debug('[AI Art Share Card] Visual position check failed:', error);
      
      // 最后的降级：检查图片是否在整个选择容器内
      try {
        const commonAncestor = range.commonAncestorContainer;
        const ancestorElement = commonAncestor.nodeType === Node.ELEMENT_NODE ? 
          commonAncestor : commonAncestor.parentElement;
        
        return ancestorElement && ancestorElement.contains && ancestorElement.contains(img);
      } catch (finalError) {
        return false;
      }
    }
  }

  // 分析选择范围内的图片
  analyzeSelectionImages(images, container, selectedText) {
    const result = {
      reference: [],
      generated: []
    };
    
    if (images.length === 0) {
      console.log('[AI Art Share Card] No images to analyze');
      return result;
    }
    
    console.log('%c🖼️ ANALYZING SELECTED IMAGES:', 'color: #9C27B0; font-weight: bold');
    console.log('Total images:', images.length);
    
    // 对于选择范围内的图片，使用更严格的分类逻辑
    images.forEach((img, index) => {
      const classification = this.classifyImageInSelection(img, container, selectedText, index);
      
      const imageData = {
        src: this.cleanImageUrl(img.src),
        alt: img.alt || `Selected Image ${index + 1}`,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height
      };
      
      console.log(`%c[Image ${index + 1}] ${classification.toUpperCase()}`, 
        classification === 'generated' ? 'color: #4CAF50; font-weight: bold' : 'color: #2196F3; font-weight: bold');
      console.log('  URL:', img.src.substring(0, 80));
      console.log('  Alt:', img.alt || 'N/A');
      console.log('  Size:', `${imageData.width}x${imageData.height}`);
      
      if (classification === 'reference') {
        result.reference.push(imageData);
      } else if (classification === 'generated') {
        result.generated.push(imageData);
      }
    });
    
    console.log('%c🎉 CLASSIFICATION RESULT:', 'color: #FF5722; font-weight: bold');
    console.log(`  📷 Reference Images: ${result.reference.length}`);
    console.log(`  ✨ Generated Images: ${result.generated.length}`);
    
    // 警告：如果没有生成图
    if (result.generated.length === 0 && images.length > 0) {
      console.warn('%c⚠️ WARNING: No generated images found! This might be a classification error.', 'color: #FF9800; font-weight: bold');
    }
    
    return result;
  }

  // 在选择范围内对图片进行分类（优化版）
  classifyImageInSelection(img, container, selectedText, index) {
    const src = img.src.toLowerCase();
    const alt = (img.alt || '').toLowerCase();
    
    console.log(`[AI Art Share Card] Classifying image ${index + 1}:`, {
      src: src.substring(0, 80),
      alt: alt.substring(0, 50),
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height
    });
    
    // 1. 强分类：基于URL和alt特征
    
    // 特别处理ChatGPT的生成图片 - oaiusercontent.com 是OpenAI生成图片的CDN
    if (src.includes('oaiusercontent.com') || src.includes('oaidalleapiprodscus')) {
      console.log(`[AI Art Share Card] Strong classification: generated (OpenAI CDN)`);
      return 'generated';
    }
    
    // 特别处理ChatGPT的用户上传图片 - backend-api/estuary
    if (src.includes('backend-api/estuary') || (src.includes('chatgpt.com') && src.includes('content?id'))) {
      console.log(`[AI Art Share Card] Strong classification: reference (ChatGPT upload)`);
      return 'reference';
    }
    
    // 其他生成图片关键词
    const strongGeneratedKeywords = ['dalle', 'generated', 'create', 'gstatic.com/lamda', 'ai-generated'];
    for (const keyword of strongGeneratedKeywords) {
      if (src.includes(keyword) || alt.includes('已生成') || alt.includes('generated')) {
        console.log(`[AI Art Share Card] Strong classification: generated (${keyword})`);
        return 'generated';
      }
    }
    
    // 参考图关键词（注意：不要包含'user'，因为它可能在生成图的URL中出现）
    const strongReferenceKeywords = ['avatar', 'profile', 'upload', '已上传'];
    for (const keyword of strongReferenceKeywords) {
      if (src.includes(keyword) || alt.includes(keyword)) {
        console.log(`[AI Art Share Card] Strong classification: reference (${keyword})`);
        return 'reference';
      }
    }
    
    // 2. 基于图片位置和上下文分析
    // 如果在ChatGPT中，检查图片周围的文本
    if (this.platform === 'chatgpt') {
      const parent = img.closest('[data-message-author-role]');
      if (parent) {
        const role = parent.getAttribute('data-message-author-role');
        console.log(`[AI Art Share Card] Image in message with role: ${role}`);
        
        // 如果图片在assistant消息中，通常是生成的
        if (role === 'assistant') {
          // 但是如果是estuary API，还是参考图
          if (!src.includes('backend-api/estuary')) {
            console.log('[AI Art Share Card] Image in assistant message -> generated');
            return 'generated';
          }
        }
      }
    }
    
    // 3. 基于图片大小和比例
    const imageSize = this.analyzeImageSize(img);
    console.log(`[AI Art Share Card] Image size:`, `${imageSize.width}x${imageSize.height}`, imageSize.isLarge ? 'LARGE' : 'SMALL');
    
    // 4. 基于选择顺序（如果有多张图）
    const allImages = Array.from(container.querySelectorAll('img'));
    const imgIndex = allImages.indexOf(img);
    const totalImages = allImages.length;
    
    console.log(`[AI Art Share Card] Image position: ${imgIndex + 1}/${totalImages}`);
    
    // 综合判断逻辑
    // Gemini特殊处理：在Gemini中，通常第一张是参考图，后面的是生成图
    if (this.platform === 'gemini') {
      if (totalImages >= 2) {
        if (imgIndex === 0) {
          console.log('[AI Art Share Card] Gemini: First image -> reference');
          return 'reference';
        } else {
          console.log('[AI Art Share Card] Gemini: Later image -> generated');
          return 'generated';
        }
      }
    }
    
    // 通用逻辑：如果只有两张图，第一张通常是参考图，第二张是生成图
    if (totalImages === 2) {
      if (imgIndex === 0) {
        console.log('[AI Art Share Card] First of two images -> likely reference');
        return 'reference';
      } else {
        console.log('[AI Art Share Card] Second of two images -> likely generated');
        return 'generated';
      }
    }
    
    // 默认：大图且在后半部分的是生成图
    if (imageSize.isLarge && imgIndex >= totalImages / 2) {
      console.log('[AI Art Share Card] Large image in latter half -> generated');
      return 'generated';
    }
    
    console.log('[AI Art Share Card] Default -> reference');
    return 'reference';
  }

  // 分析图片的语义位置（相对于提示词）
  analyzeImageSemanticPosition(img, selectedText) {
    try {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) {
        return { isAfterPrompt: false, isBeforePrompt: false, isInPrompt: false };
      }
      
      const range = selection.getRangeAt(0);
      const imgRange = document.createRange();
      imgRange.selectNode(img);
      
      // 比较图片位置与选择范围的关系
      const startComparison = range.compareBoundaryPoints(Range.START_TO_START, imgRange);
      const endComparison = range.compareBoundaryPoints(Range.END_TO_END, imgRange);
      
      // 图片在选择范围之后 - 通常是生成的结果
      if (startComparison < 0 && endComparison < 0) {
        return { isAfterPrompt: true, isBeforePrompt: false, isInPrompt: false };
      }
      
      // 图片在选择范围之前 - 通常是参考图
      if (startComparison > 0 && endComparison > 0) {
        return { isBeforePrompt: true, isAfterPrompt: false, isInPrompt: false };
      }
      
      // 图片在选择范围内 - 需要进一步分析
      if (startComparison >= 0 && endComparison <= 0) {
        return { isInPrompt: true, isAfterPrompt: false, isBeforePrompt: false };
      }
      
      return { isAfterPrompt: false, isBeforePrompt: false, isInPrompt: false };
      
    } catch (error) {
      console.debug('[AI Art Share Card] Semantic position analysis failed:', error);
      return { isAfterPrompt: false, isBeforePrompt: false, isInPrompt: false };
    }
  }
  
  // 分析图片大小特征
  analyzeImageSize(img) {
    const width = img.naturalWidth || img.width || 0;
    const height = img.naturalHeight || img.height || 0;
    const aspectRatio = width / height;
    
    return {
      isLarge: width >= 400 || height >= 400,
      isMedium: width >= 200 && width < 400 && height >= 200 && height < 400,
      isSmall: width < 200 || height < 200,
      isSquareOrWide: aspectRatio >= 0.8, // 接近正方形或宽图
      isTall: aspectRatio < 0.8,
      width: width,
      height: height,
      aspectRatio: aspectRatio
    };
  }
  
  // 分析图片在选择范围中的相对位置
  analyzeRelativePositionInSelection(img, container, selectedText) {
    try {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) {
        return { isInLatterHalf: false, followsText: false };
      }
      
      const range = selection.getRangeAt(0);
      const selectionText = range.toString();
      
      // 检查图片是否在文本内容之后
      const imgElement = img;
      const textNodes = [];
      
      // 收集选择范围内的文本节点
      const walker = document.createTreeWalker(
        range.commonAncestorContainer,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode: function(node) {
            return range.intersectsNode(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          }
        }
      );
      
      let node;
      while (node = walker.nextNode()) {
        if (node.textContent.trim()) {
          textNodes.push(node);
        }
      }
      
      // 检查图片是否在主要文本内容之后
      const followsText = textNodes.some(textNode => {
        return textNode.compareDocumentPosition(imgElement) & Node.DOCUMENT_POSITION_FOLLOWING;
      });
      
      // 简单的位置分析
      const allSelectedElements = range.cloneContents().querySelectorAll('*');
      const allElements = Array.from(allSelectedElements);
      const imgIndex = allElements.findIndex(el => el === img || el.contains(img));
      const isInLatterHalf = imgIndex > allElements.length / 2;
      
      return {
        isInLatterHalf: isInLatterHalf,
        followsText: followsText,
        position: `${imgIndex + 1}/${allElements.length}`
      };
      
    } catch (error) {
      console.debug('[AI Art Share Card] Relative position analysis failed:', error);
      return { isInLatterHalf: false, followsText: false };
    }
  }
  
  // 智能提取用户提示词（基于DOM结构）
  extractUserPromptFromSelection(container, range, selectedText) {
    console.log('%c🔍 EXTRACTING USER PROMPT...', 'color: #9C27B0; font-weight: bold');
    
    // 方法1: 基于平台特定的DOM结构
    const userPrompt = this.extractUserPromptByPlatform(container, range);
    if (userPrompt) {
      console.log('%c✓ Found user prompt via DOM structure', 'color: green');
      return userPrompt;
    }
    
    // 方法2: 从选中文本中智能提取
    const extractedPrompt = this.intelligentPromptExtraction(selectedText);
    if (extractedPrompt) {
      console.log('%c✓ Extracted prompt from selected text', 'color: green');
      return extractedPrompt;
    }
    
    // 方法3: 降级到基本清理
    console.log('%c⚠ Using fallback cleaning', 'color: orange');
    return this.cleanPromptText(selectedText || 'Generate Share Card');
  }
  
  // 基于平台DOM结构提取用户提示词
  extractUserPromptByPlatform(container, range) {
    const platform = this.platform;
    console.log('Platform:', platform);
    
    // ChatGPT 特定选择器
    if (platform === 'chatgpt') {
      // 查找用户消息元素
      const userElements = container.querySelectorAll('[data-message-author-role="user"], .text-message-content[data-message-author="user"]');
      for (const el of userElements) {
        if (range.intersectsNode(el)) {
          const text = el.textContent?.trim();
          if (text && text.length > 5) {
            console.log('Found ChatGPT user message:', text.substring(0, 100));
            return text;
          }
        }
      }
    }
    
    // Gemini 特定选择器
    if (platform === 'gemini') {
      const userElements = container.querySelectorAll('.query-content, .user-query, [data-is-user="true"]');
      for (const el of userElements) {
        if (range.intersectsNode(el)) {
          const text = el.textContent?.trim();
          if (text && text.length > 5) {
            console.log('Found Gemini user query:', text.substring(0, 100));
            return text;
          }
        }
      }
    }
    
    // Claude 特定选择器
    if (platform === 'claude') {
      const userElements = container.querySelectorAll('.user-message, [data-role="user"]');
      for (const el of userElements) {
        if (range.intersectsNode(el)) {
          const text = el.textContent?.trim();
          if (text && text.length > 5) {
            console.log('Found Claude user message:', text.substring(0, 100));
            return text;
          }
        }
      }
    }
    
    // 通用选择器
    const genericSelectors = [
      '[class*="user-message"]',
      '[class*="user-input"]',
      '[class*="human-message"]',
      '[data-author="user"]',
      '[data-role="user"]'
    ];
    
    for (const selector of genericSelectors) {
      const elements = container.querySelectorAll(selector);
      for (const el of elements) {
        if (range.intersectsNode(el)) {
          const text = el.textContent?.trim();
          if (text && text.length > 5 && text.length < 2000) {
            console.log('Found user content via generic selector:', selector);
            return text;
          }
        }
      }
    }
    
    return null;
  }
  
  // 智能提取提示词
  intelligentPromptExtraction(text) {
    if (!text) return null;
    
    console.log('%c🤔 INTELLIGENT EXTRACTION:', 'color: #673AB7');
    
    // 分割文本为段落
    const paragraphs = text.split(/\n{2,}/);
    let userContent = [];
    let aiContent = [];
    
    for (const paragraph of paragraphs) {
      const trimmed = paragraph.trim();
      if (!trimmed) continue;
      
      // 判断是否为AI内容
      const isAI = this.isAIContent(trimmed);
      
      console.log(`Paragraph (${isAI ? 'AI' : 'USER'}):`, trimmed.substring(0, 50) + '...');
      
      if (isAI) {
        aiContent.push(trimmed);
      } else {
        userContent.push(trimmed);
      }
    }
    
    // 优先返回用户内容
    if (userContent.length > 0) {
      const result = userContent.join(' ').trim();
      console.log('%c✓ Extracted user content:', 'color: green', result.substring(0, 100));
      return result;
    }
    
    // 如果没有明确的用户内容，尝试从整个文本中提取
    const cleanedText = this.removeAIResponses(text);
    if (cleanedText && cleanedText.length > 5) {
      console.log('%c✓ Cleaned text:', 'color: green', cleanedText.substring(0, 100));
      return cleanedText;
    }
    
    return null;
  }
  
  // 判断是否为AI内容
  isAIContent(text) {
    if (!text) return false;
    
    // AI回复特征
    const aiPatterns = [
      // 中文AI回复
      /^(我将|我会|我正在|让我|我来)/,
      /(图片已|图像已|生成完成|创建完成)/,
      /(正在处理|正在生成|正在创建)/,
      
      // 英文AI回复
      /^(I'll|I will|I'm|I am|Let me|Here's|Here is)/i,
      /^(Sure|Certainly|Of course|Absolutely)/i,
      /(creating|generating|processing|analyzing)/i,
      /(has been created|has been generated|completed)/i,
      
      // 状态消息
      /Please wait|Please hold|Processing/i,
      /请稍候|请等待|处理中/
    ];
    
    return aiPatterns.some(pattern => pattern.test(text));
  }
  
  // 移除AI回复
  removeAIResponses(text) {
    if (!text) return '';
    
    // 分句处理
    const sentences = text.split(/[。\.!?]+/);
    const userSentences = [];
    
    for (const sentence of sentences) {
      const trimmed = sentence.trim();
      if (!trimmed) continue;
      
      // 跳过AI句子
      if (!this.isAIContent(trimmed)) {
        userSentences.push(trimmed);
      }
    }
    
    return userSentences.join('. ').trim();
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
  
  // 获取图片相关的文本上下文
  getImageTextContext(img, selectedText) {
    try {
      // 获取图片周围的文本
      const parent = img.closest('p, div, article') || img.parentElement;
      if (!parent) return selectedText || '';
      
      const contextText = parent.textContent || '';
      const combinedText = (selectedText + ' ' + contextText).toLowerCase();
      
      return combinedText;
      
    } catch (error) {
      return selectedText || '';
    }
  }

  // 从容器提取提示词
  extractPromptFromContainer(container) {
    // 查找用户消息或提示词相关的文本
    const promptSelectors = [
      '[data-message-author="user"]',
      '.user-message',
      'div[class*="user"]',
      'p', 'div'
    ];
    
    for (const selector of promptSelectors) {
      const elements = container.querySelectorAll(selector);
      for (const el of elements) {
        const text = el.textContent?.trim();
        if (text && text.length > 10 && text.length < 1000) {
          return text;
        }
      }
    }
    
    // 降级：使用容器的文本内容
    const containerText = container.textContent?.trim();
    if (containerText && containerText.length > 10) {
      return containerText.substring(0, 500); // 限制长度
    }
    
    return '';
  }

  // 从容器提取响应
  extractResponseFromContainer(container) {
    const responseSelectors = [
      '[data-message-author="assistant"]',
      '[data-message-author="model"]',
      '.assistant-message',
      'div[class*="assistant"]'
    ];
    
    for (const selector of responseSelectors) {
      const elements = container.querySelectorAll(selector);
      for (const el of elements) {
        const text = el.textContent?.trim();
        if (text && text.length > 10 && text.length < 500) {
          return text;
        }
      }
    }
    
    return '';
  }

  // 创建兜底数据
  createFallbackData(data) {
    console.log('[Chimer Share] Creating fallback data for:', data);
    
    const fallbackData = {
      id: `fallback_${Date.now()}`,
      prompt: this.cleanPromptText(data.selectionText || 'Generate Share Card'),
      response: '',
      images: data.srcUrl ? [{ 
        src: data.srcUrl, 
        alt: 'Selected Image',
        width: 1024,
        height: 1024
      }] : [],
      referenceImages: [],
      timestamp: Date.now(),
      platform: this.platform,
      isFallback: true
    };
    
    // 尝试从页面中找到一些图片作为内容
    if (fallbackData.images.length === 0) {
      const pageImages = this.findPageImages();
      if (pageImages.length > 0) {
        fallbackData.images = pageImages.slice(0, 2); // 最多取2张
      }
    }
    
    console.log('[Chimer Share] Fallback data created:', fallbackData);
    return fallbackData;
  }

  // 查找页面中的图片
  findPageImages() {
    const images = [];
    const imgElements = document.querySelectorAll('img');
    
    imgElements.forEach(img => {
      if (this.isValidContentImage(img)) {
        images.push({
          src: img.src,
          alt: img.alt || 'Page Image',
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height
        });
      }
    });
    
    return images;
  }

  // 判断是否为有效的内容图片
  isValidContentImage(img) {
    const src = img.src.toLowerCase();
    const alt = img.alt.toLowerCase();
    
    // 排除头像、图标等小图片
    if (src.includes('avatar') || src.includes('icon') || 
        alt.includes('avatar') || alt.includes('icon')) {
      return false;
    }
    
    // 确保图片有合理的尺寸
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    
    return width > 100 && height > 100;
  }

  // 通过图片查找对话
  findConversationByImage(imageSrc) {
    const detector = this.modules.detector;
    if (!detector || !detector.contentCache) return null;
    
    for (const [id, conversation] of detector.contentCache) {
      const hasImage = conversation.images.some(img => img.src === imageSrc);
      if (hasImage) {
        return conversation;
      }
    }
    
    return null;
  }

  // 收集页面数据
  collectPageData() {
    const data = {
      url: window.location.href,
      title: document.title,
      platform: this.platform,
      conversations: []
    };
    
    // 从对应平台的检测器获取数据
    const detector = this.modules.detector;
    if (detector && detector.contentCache) {
      data.conversations = Array.from(detector.contentCache.values());
    }
    
    return data;
  }

  // 清理
  destroy() {
    console.log('[Chimer Share] Cleaning up...');
    
    // 清理各模块
    Object.values(this.modules).forEach(module => {
      if (module && module.destroy) {
        module.destroy();
      }
    });
    
    // 清理预览管理器
    if (window.previewManager) {
      window.previewManager.destroy();
    }
    
    this.modules = {};
    this.initialized = false;
  }
}

// 预览管理器类
class PreviewManager {
  constructor() {
    this.previewWindow = null;
    this.currentData = null;
  }

  // 打开预览窗口
  openPreview(data) {
    console.log('[Chimer Share] Opening preview with data:', data);
    this.currentData = data;
    
    // 如果预览窗口已存在，先关闭
    if (this.previewWindow) {
      this.closePreview();
    }
    
    try {
      // 创建预览容器
      this.createPreviewContainer();
      
      // 加载预览内容
      this.loadPreviewContent();
    } catch (error) {
      console.error('[Chimer Share] Error opening preview:', error);
      this.showSimpleError('Preview window creation failed: ' + error.message);
    }
  }

  // 显示简单错误提示
  showSimpleError(message) {
    // 创建简单的错误提示
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: #dc3545;
      color: white;
      padding: 20px 30px;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 99999;
      max-width: 400px;
      text-align: center;
    `;
    
    errorDiv.innerHTML = `
      <div style="margin-bottom: 16px;">${message}</div>
      <button onclick="this.parentElement.remove()" 
              style="background: rgba(255,255,255,0.2); color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer;">
        Close
      </button>
    `;
    
    document.body.appendChild(errorDiv);
    
    // 3秒后自动关闭
    setTimeout(() => {
      if (errorDiv.parentNode) {
        errorDiv.remove();
      }
    }, 3000);
  }

  // 创建预览容器
  createPreviewContainer() {
    // 创建遮罩层
    const overlay = document.createElement('div');
    overlay.id = 'ai-share-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 99998;
      animation: fadeIn 0.2s ease;
    `;
    
    // 创建预览窗口
    const previewWindow = document.createElement('div');
    previewWindow.id = 'ai-share-preview';
    previewWindow.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 90%;
      max-width: 900px;
      height: 80vh;
      background: white;
      border-radius: 12px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      z-index: 99999;
      display: flex;
      flex-direction: column;
      animation: slideIn 0.3s ease;
    `;
    
    // 点击遮罩关闭
    overlay.addEventListener('click', () => {
      this.closePreview();
    });
    
    document.body.appendChild(overlay);
    document.body.appendChild(previewWindow);
    
    this.previewWindow = previewWindow;
    
    // 添加动画样式
    const animationStyles = `
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      
      @keyframes slideIn {
        from {
          opacity: 0;
          transform: translate(-50%, -45%);
        }
        to {
          opacity: 1;
          transform: translate(-50%, -50%);
        }
      }
    `;
    
    if (!document.querySelector('#ai-share-animations')) {
      const style = document.createElement('style');
      style.id = 'ai-share-animations';
      style.textContent = animationStyles;
      document.head.appendChild(style);
    }
  }

  // 加载预览内容
  loadPreviewContent() {
    console.log('[Chimer Share] Loading preview content...');
    
    // 检查扩展上下文是否有效
    if (!chrome.runtime || !chrome.runtime.getURL) {
      console.error('[Chimer Share] Extension context invalidated, creating fallback preview');
      this.createFallbackPreview();
      return;
    }
    
    try {
      // 创建iframe加载预览页面
      const iframe = document.createElement('iframe');
      iframe.style.cssText = `
        width: 100%;
        height: 100%;
        border: none;
        border-radius: 12px;
      `;
      
      // 获取预览页面URL
      const previewUrl = chrome.runtime.getURL('src/popup/preview.html');
      console.log('[Chimer Share] Preview URL:', previewUrl);
      iframe.src = previewUrl;
    
    let dataTransferred = false;
    
    // 等待iframe加载完成后传递数据
    iframe.onload = () => {
      console.log('[Chimer Share] Iframe loaded, preparing to send data...');
      
      // 延迟发送数据，确保iframe内容完全就绪
      setTimeout(() => {
        if (!dataTransferred) {
          console.log('[Chimer Share] Sending data to iframe:', this.currentData);
          iframe.contentWindow.postMessage({
            type: 'INIT_PREVIEW',
            data: this.currentData
          }, '*');
          dataTransferred = true;
        }
      }, 500);
    };
    
    iframe.onerror = (error) => {
      console.error('[Chimer Share] Iframe load error:', error);
      this.showPreviewError('预览页面加载失败');
    };
    
    this.previewWindow.appendChild(iframe);
    
    // 监听来自iframe的消息
    window.addEventListener('message', this.handleIframeMessage.bind(this));
    
    // 监听iframe就绪信号
    const handleReady = (event) => {
      if (event.data && event.data.type === 'PREVIEW_READY' && !dataTransferred) {
        console.log('[Chimer Share] Iframe ready, sending data...');
        iframe.contentWindow.postMessage({
          type: 'INIT_PREVIEW',
          data: this.currentData
        }, '*');
        dataTransferred = true;
        window.removeEventListener('message', handleReady);
      }
    };
    window.addEventListener('message', handleReady);
    
    } catch (error) {
      console.error('[Chimer Share] Error creating iframe preview:', error);
      this.createFallbackPreview();
    }
  }

  // 创建降级预览（不依赖扩展资源）
  createFallbackPreview() {
    console.log('[Chimer Share] Creating fallback preview...');
    
    const fallbackContent = this.createInlinePreview();
    this.previewWindow.appendChild(fallbackContent);
  }

  // 创建内联预览
  createInlinePreview() {
    const container = document.createElement('div');
    container.style.cssText = `
      width: 100%;
      height: 100%;
      background: #f8f9fa;
      display: flex;
      flex-direction: column;
      padding: 24px;
      border-radius: 12px;
    `;

    // 标题栏
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid #e9ecef;
    `;
    
    header.innerHTML = `
      <h2 style="margin: 0; color: #333; font-size: 20px;">🎨 Chimer Share Card</h2>
      <button onclick="this.closest('#ai-share-preview').remove(); document.getElementById('ai-share-overlay').remove();" 
              style="background: none; border: none; font-size: 24px; cursor: pointer; color: #666;">&times;</button>
    `;

    // 内容区
    const content = document.createElement('div');
    content.style.cssText = `
      flex: 1;
      display: flex;
      gap: 24px;
    `;

    // 左侧信息
    const leftPanel = document.createElement('div');
    leftPanel.style.cssText = `
      flex: 1;
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    `;

    const data = this.currentData || {};
    leftPanel.innerHTML = `
      <h3 style="margin: 0 0 16px 0; color: #333;">内容信息</h3>
      <div style="margin-bottom: 16px;">
        <label style="font-weight: bold; color: #666;">提示词:</label>
        <div style="margin-top: 8px; padding: 12px; background: #f8f9fa; border-radius: 4px; border: 1px solid #e9ecef;">
          ${data.prompt || '未检测到提示词'}
        </div>
      </div>
      <div style="margin-bottom: 16px;">
        <label style="font-weight: bold; color: #666;">Generated Images:</label>
        <div style="margin-top: 8px;">
          ${data.images && data.images.length > 0 ? 
            data.images.map(img => `<img src="${img.src}" style="max-width: 100px; max-height: 100px; object-fit: cover; margin-right: 8px; border-radius: 4px;">`).join('') :
            'No generated images detected'
          }
        </div>
      </div>
      <div>
        <label style="font-weight: bold; color: #666;">平台:</label>
        <span style="margin-left: 8px; color: #333;">${data.platform === 'chatgpt' ? 'ChatGPT' : data.platform === 'gemini' ? 'Google Gemini' : '未知'}</span>
      </div>
    `;

    // 右侧预览
    const rightPanel = document.createElement('div');
    rightPanel.style.cssText = `
      flex: 1;
      background: white;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    `;

    rightPanel.innerHTML = `
      <div style="text-align: center; color: #666; margin-bottom: 24px;">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <circle cx="8.5" cy="8.5" r="1.5"></circle>
          <polyline points="21 15 16 10 5 21"></polyline>
        </svg>
        <p style="margin: 16px 0 0 0;">扩展上下文已失效</p>
        <p style="margin: 8px 0 0 0; font-size: 14px;">请重新加载扩展后再试</p>
      </div>
      <div style="display: flex; gap: 12px;">
        <button onclick="this.disabled=true; this.textContent='已复制内容'; navigator.clipboard.writeText('${(data.prompt || '').replace(/'/g, "\\'")}');"
                style="padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;">
          Copy Prompt
        </button>
        <button onclick="window.open('chrome://extensions/', '_blank');"
                style="padding: 10px 20px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer;">
          Manage Extension
        </button>
      </div>
    `;

    content.appendChild(leftPanel);
    content.appendChild(rightPanel);
    container.appendChild(header);
    container.appendChild(content);

    return container;
  }

  // 显示预览错误
  showPreviewError(message) {
    if (this.previewWindow) {
      this.previewWindow.innerHTML = `
        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; color: #666;">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          <p style="margin-top: 16px;">${message}</p>
          <button onclick="this.parentElement.parentElement.querySelector('iframe').contentWindow.location.reload()" 
                  style="margin-top: 12px; padding: 8px 16px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer;">
            重试
          </button>
        </div>
      `;
    }
  }

  // 处理iframe消息
  handleIframeMessage(event) {
    if (event.data && event.data.type === 'PREVIEW_ACTION') {
      switch (event.data.action) {
        case 'close':
          this.closePreview();
          break;
          
        case 'download':
          this.downloadCard(event.data.data);
          break;
          
        case 'copy':
          this.copyCard(event.data.data);
          break;
      }
    }
  }

  // 关闭预览
  closePreview() {
    // 清理原有的预览界面
    const overlay = document.getElementById('ai-share-overlay');
    const preview = document.getElementById('ai-share-preview');
    
    // 清理新的直接生成界面
    const directOverlay = document.getElementById('chimer-share-overlay');
    const directGenerator = document.getElementById('chimer-share-direct-generator');
    
    if (overlay) overlay.remove();
    if (preview) preview.remove();
    if (directOverlay) directOverlay.remove();
    if (directGenerator) directGenerator.remove();
    
    this.previewWindow = null;
    this.currentData = null;
    this.currentCanvas = null;
  }

  // 下载卡片
  downloadCard(dataUrl) {
    chrome.runtime.sendMessage({
      action: 'download-image',
      url: dataUrl,
      filename: `ai-share-card-${Date.now()}.png`
    });
  }

  // 复制卡片
  async copyCard(dataUrl) {
    try {
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      
      const item = new ClipboardItem({
        'image/png': blob
      });
      
      await navigator.clipboard.write([item]);
      console.log('[AI Share Card] Card copied to clipboard');
    } catch (error) {
      console.error('[AI Share Card] Failed to copy card:', error);
    }
  }

  // 直接生成卡片（简化交互）
  async generateCardDirectly(data) {
    console.log('[Chimer Share] Generating card directly:', data);
    this.currentData = data;
    
    try {
      // 创建简化的生成界面
      this.createDirectGenerationUI();
      
      // 立即生成卡片
      await this.generateCardCanvas(data);
      
    } catch (error) {
      console.error('[Chimer Share] Error generating card directly:', error);
      this.showSimpleError('Card generation failed: ' + error.message);
    }
  }
  
  // 创建直接生成界面
  createDirectGenerationUI() {
    // 如果已存在窗口，先关闭
    if (this.previewWindow) {
      this.closePreview();
    }
    
    // 创建简化的生成容器
    this.previewWindow = document.createElement('div');
    this.previewWindow.id = 'chimer-share-direct-generator';
    this.previewWindow.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 600px;
      max-width: 90vw;
      max-height: 90vh;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2);
      z-index: 99999;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 24px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;

    // 添加标题和关闭按钮
    const header = document.createElement('div');
    header.style.cssText = `
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    `;
    
    const title = document.createElement('h2');
    title.textContent = 'Chimer Share Card';
    title.style.cssText = `margin: 0; color: #333; font-size: 18px;`;
    
    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '×';
    closeBtn.style.cssText = `
      width: 32px; height: 32px; border: none; background: #f5f5f5;
      border-radius: 50%; font-size: 18px; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
    `;
    closeBtn.onclick = () => this.closePreview();
    
    header.appendChild(title);
    header.appendChild(closeBtn);
    
    // 添加生成状态
    const status = document.createElement('div');
    status.id = 'generation-status';
    status.style.cssText = `
      text-align: center;
      color: #666;
      margin-bottom: 20px;
      font-size: 14px;
    `;
    status.textContent = 'Generating share card...';
    
    // 添加预览画布容器
    const canvasContainer = document.createElement('div');
    canvasContainer.id = 'direct-canvas-container';
    canvasContainer.style.cssText = `
      width: 100%;
      max-height: 400px;
      overflow: hidden;
      border-radius: 8px;
      background: #f9f9f9;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 20px;
    `;
    
    // 添加操作按钮
    const actions = document.createElement('div');
    actions.style.cssText = `
      display: flex;
      gap: 12px;
    `;
    
    const copyBtn = document.createElement('button');
    copyBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
      </svg>
      Copy Image
    `;
    copyBtn.style.cssText = `
      padding: 10px 20px; border: 1px solid #ddd; background: white;
      border-radius: 6px; cursor: pointer; display: flex; align-items: center;
      font-size: 14px; color: #333;
    `;
    copyBtn.onclick = () => this.copyCardDirectly();
    
    const downloadBtn = document.createElement('button');
    downloadBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 6px;">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </svg>
      Download Image
    `;
    downloadBtn.style.cssText = `
      padding: 10px 20px; background: #007bff; color: white;
      border: none; border-radius: 6px; cursor: pointer;
      display: flex; align-items: center; font-size: 14px;
    `;
    downloadBtn.onclick = () => this.downloadCardDirectly();
    
    actions.appendChild(copyBtn);
    actions.appendChild(downloadBtn);
    
    this.previewWindow.appendChild(header);
    this.previewWindow.appendChild(status);
    this.previewWindow.appendChild(canvasContainer);
    this.previewWindow.appendChild(actions);
    
    document.body.appendChild(this.previewWindow);
    
    // 添加背景遮罩
    const overlay = document.createElement('div');
    overlay.id = 'chimer-share-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(0,0,0,0.5);
      z-index: 99998;
    `;
    overlay.onclick = () => this.closePreview();
    document.body.appendChild(overlay);
  }
  
  // 生成卡片画布
  async generateCardCanvas(data) {
    try {
      // 先加载html2canvas（如果需要）
      if (typeof html2canvas === 'undefined') {
        const html2canvasUrl = chrome.runtime.getURL('src/libs/html2canvas.min.js');
        console.log('[Chimer Share] Loading html2canvas:', html2canvasUrl);
        await this.loadScript(html2canvasUrl);
        console.log('[Chimer Share] html2canvas loaded:', typeof html2canvas !== 'undefined');
      }
      
      // 加载模板系统
      await this.loadTemplateSystem();
      
      // 智能选择模板
      let templateName = 'minimal'; // 默认模板
      
      // 如果有2个参考图，使用双参考图模板
      if (data.referenceImages && data.referenceImages.length === 2) {
        templateName = 'geminiDualRef';
        console.log('[Chimer Share] Using geminiDualRef template for 2 reference images');
      }
      
      // 使用模板系统生成卡片
      console.log('[Chimer Share] Using template:', templateName);
      const canvas = await this.generateCardWithTemplate(data, templateName);
      
      // 显示生成的卡片
      const container = document.getElementById('direct-canvas-container');
      const status = document.getElementById('generation-status');
      
      if (container && canvas) {
        // 清空容器并添加画布
        container.innerHTML = '';
        canvas.style.maxWidth = '100%';
        canvas.style.height = 'auto';
        container.appendChild(canvas);
        
        // 更新状态
        if (status) {
          status.textContent = 'Card generation completed! You can copy or download';
          status.style.color = '#28a745';
        }
        
        // 保存画布引用
        this.currentCanvas = canvas;
        
      } else {
        throw new Error('卡片渲染失败');
      }
      
    } catch (error) {
      console.error('[Chimer Share] Canvas generation failed:', error);
      const status = document.getElementById('generation-status');
      if (status) {
        status.textContent = 'Card generation failed, please try again';
        status.style.color = '#dc3545';
      }
    }
  }
  
  // 直接复制卡片
  async copyCardDirectly() {
    if (!this.currentCanvas) {
      console.error('[Chimer Share] No canvas to copy');
      return;
    }
    
    try {
      this.currentCanvas.toBlob(async (blob) => {
        if (blob) {
          const item = new ClipboardItem({
            'image/png': blob
          });
          await navigator.clipboard.write([item]);
          
          // 显示成功提示
          this.showToast('Card copied to clipboard!');
        }
      });
    } catch (error) {
      console.error('[Chimer Share] Copy failed:', error);
      this.showToast('Copy failed, please try again', 'error');
    }
  }
  
  // 直接下载卡片
  downloadCardDirectly() {
    if (!this.currentCanvas) {
      console.error('[Chimer Share] No canvas to download');
      return;
    }
    
    try {
      const link = document.createElement('a');
      link.download = `ai-share-card-${Date.now()}.png`;
      link.href = this.currentCanvas.toDataURL();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      this.showToast('Card download started!');
    } catch (error) {
      console.error('[Chimer Share] Download failed:', error);
      this.showToast('Download failed, please try again', 'error');
    }
  }
  
  // 显示提示消息
  showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 24px;
      background: ${type === 'error' ? '#dc3545' : '#28a745'};
      color: white;
      border-radius: 6px;
      font-size: 14px;
      z-index: 100000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      if (toast.parentNode) {
        document.body.removeChild(toast);
      }
    }, 3000);
  }
  
  // 获取平台信息
  getPlatformInfo(platform) {
    // 获取当前网站的favicon
    const favicon = document.querySelector('link[rel*="icon"]')?.href || '/favicon.ico';
    
    const platformMap = {
      'gemini': {
        name: 'Google Gemini',
        url: 'creamoda.ai',
        favicon: favicon,
        colors: ['#217BFE', '#1485FC', '#548FFD', '#A190FF', '#BD99FE']
      },
      'chatgpt': {
        name: 'ChatGPT',
        url: 'creamoda.ai',
        favicon: favicon,
        colors: ['#10A37F', '#10A37F']
      }
    };
    
    return platformMap[platform] || {
      name: 'AI Platform',
      url: 'www.chimer.ai',
      favicon: favicon,
      colors: ['#667eea', '#764ba2']
    };
  }

  // 绘制SVG箭头（使用精确的SVG路径）
  drawArrow(ctx, x, y, width, height, color) {
    ctx.save();
    ctx.fillStyle = color;
    
    // 创建SVG路径
    const path = new Path2D("M20.2387 4.67661C21.7018 4.67661 23.1465 4.72144 24.5929 4.90173C25.2827 4.98773 27.1357 4.93737 27.538 5.49644C26.344 5.97203 25.0118 5.96944 23.8299 6.60444C23.3208 6.87792 22.6265 7.26226 22.5911 7.91553C22.5384 8.88651 23.3926 8.51317 24.0056 8.36836C25.3234 8.05699 26.7038 7.90777 28.0432 7.69759C29.0687 7.53669 31.5145 7.66865 31.9386 6.44356C32.3645 5.21351 30.4629 4.21546 29.6499 3.62385C28.332 2.665 27.0246 1.68732 25.6986 0.74101C25.3332 0.480219 24.6366 -0.149845 24.122 0.0326655C23.4034 0.287517 23.7343 0.944654 24.0504 1.39271C24.2545 1.68204 26.9983 4.29515 27.0041 4.29258C26.7828 4.39071 25.456 3.98174 25.2389 3.94079C24.3524 3.77353 23.4286 3.68018 22.5123 3.61156C20.1167 3.43218 17.6108 3.21275 15.2219 3.61175C14.1056 3.79817 13.3245 4.3019 12.3746 4.83264C11.4727 5.33659 10.5804 4.86071 9.55548 4.74242C7.43802 4.49798 5.26425 4.82998 3.28879 5.59898C1.93975 6.12409 -1.07698 7.75646 0.395292 9.60654C0.779631 10.0895 1.43601 10.369 1.32372 9.66225C1.24757 9.18309 0.880325 9.14739 1.02702 8.56938C1.13265 8.15312 1.4908 7.90005 1.82638 7.67818C3.49375 6.57584 5.99898 6.05213 7.95704 6.02418C8.70336 6.01352 10.1967 6.12097 10.8455 6.52344C11.4226 6.88143 11.1271 7.50089 11.3167 8.23709C11.8081 10.1457 14.2306 11.6804 16.2064 10.6899C19.0689 9.255 15.2026 6.47179 13.6993 5.85799C14.9728 4.42273 18.5504 4.67661 20.2387 4.67661ZM14.7257 9.48171C13.2152 9.41994 12.6688 8.54031 12.7116 7.17976C13.2165 7.41429 17.0581 9.48171 14.7257 9.48171C14.4666 9.47111 14.9311 9.48171 14.7257 9.48171Z");
    
    // 缩放和平移到指定位置
    const scaleX = width / 32; // 原始宽度32
    const scaleY = height / 11; // 原始高度11
    ctx.translate(x, y);
    ctx.scale(scaleX, scaleY);
    
    ctx.fill(path);
    ctx.restore();
  }

  // 内联模板引擎 - 适合AI生图分享的布局
  async generateCardWithInlineTemplate(data) {
    console.log('[Chimer Share] Starting professional card generation with data:', data);
    
    // 专业设计规范：精确的1200x675布局
    const scale = 3; // 3倍分辨率，确保超高清晰度
    const displayWidth = 1200; // 卡片宽度  
    const displayHeight = 675; // 卡片高度
    
    // 获取平台信息
    const platformInfo = this.getPlatformInfo(data.platform);
    
    // 布局参数（严格按照CSS设计规范）
    const layout = {
      // 主容器
      cardBorder: { color: '#AF94FE', width: 1, radius: 20 },
      mainContainer: { x: 19, y: 25, width: 1162, height: 625, gap: 24 },
      
      // 左侧内容区域
      leftColumn: { width: 246, height: 622 },
      topSection: { width: 246, height: 473, gap: 26 },
      
      // Logo区域
      logoArea: { width: 227, height: 40, gap: 17 },
      logoBackground: { width: 40, height: 40, radius: 5.33, color: '#F8F9FA', padding: 4 },
      logoIcon: { width: 32, height: 32, radius: 8 },
      
      // 提示词区域
      promptArea: { width: 246, height: 407, radius: 8, color: '#F8F9FA', padding: 10 },
      promptContent: { width: 225, height: 387, gap: 6 },
      promptTitle: { height: 21 },
      promptText: { height: 360 },
      
      // 品牌区域
      brandArea: { width: 134, height: 31, radius: 8, color: '#F8F9FA', border: '#BD99FE', padding: 10 },
      
      // 右侧图片区域 - 修改为支持参考图+箭头+生成图
      imageArea: { width: 892, height: 625, gap: 4 },
      referenceFrame: { width: 426, height: 625, radius: 8, color: '#D9D9D9' }, // 与生成图同样大小
      arrow: { width: 32, height: 11, x: 450, y: 307 }, // 箭头位置调整
      generatedFrame: { width: 426, height: 625, radius: 8, color: '#D9D9D9' }
    };
    
    // 创建高分辨率画布
    const canvas = document.createElement('canvas');
    canvas.width = displayWidth * scale;
    canvas.height = displayHeight * scale;
    
    // 设置CSS尺寸（用于显示时的缩放）
    canvas.style.width = displayWidth + 'px';
    canvas.style.height = displayHeight + 'px';
    
    const ctx = canvas.getContext('2d');
    
    // 缩放上下文以匹配高DPI
    ctx.scale(scale, scale);
    
    // 启用高质量渲染选项
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.textRendering = 'optimizeLegibility';
    
    // === 绘制卡片背景和边框 ===
    // 透明背景
    ctx.clearRect(0, 0, displayWidth, displayHeight);
    
    // 绘制白色圆角背景
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(0, 0, displayWidth, displayHeight, layout.cardBorder.radius);
    ctx.fill();
    
    // 绘制品牌紫色边框
    ctx.strokeStyle = layout.cardBorder.color;
    ctx.lineWidth = layout.cardBorder.width;
    ctx.beginPath();
    ctx.roundRect(0.5, 0.5, displayWidth - 1, displayHeight - 1, layout.cardBorder.radius);
    ctx.stroke();
    
    // === 左侧内容区域 ===
    const leftX = layout.mainContainer.x;
    const leftY = layout.mainContainer.y;
    
    // === Logo区域 ===
    const logoX = leftX;
    const logoY = leftY;
    
    // 绘制Logo背景
    ctx.fillStyle = layout.logoBackground.color;
    ctx.beginPath();
    ctx.roundRect(logoX, logoY, layout.logoBackground.width, layout.logoBackground.height, layout.logoBackground.radius);
    ctx.fill();
    
    // 绘制平台Logo（使用实际favicon）
    const logoIconX = logoX + layout.logoBackground.padding;
    const logoIconY = logoY + layout.logoBackground.padding;
    
    try {
      // 尝试加载并绘制favicon
      const faviconImg = await this.loadImageInline(platformInfo.favicon);
      if (faviconImg) {
        // 绘制白色背景
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(logoIconX, logoIconY, layout.logoIcon.width, layout.logoIcon.height, layout.logoIcon.radius);
        ctx.fill();
        
        // 剪切到圆角区域
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(logoIconX, logoIconY, layout.logoIcon.width, layout.logoIcon.height, layout.logoIcon.radius);
        ctx.clip();
        
        // 绘制favicon，保持比例居中
        const imgSize = Math.min(layout.logoIcon.width - 4, layout.logoIcon.height - 4);
        const imgX = logoIconX + (layout.logoIcon.width - imgSize) / 2;
        const imgY = logoIconY + (layout.logoIcon.height - imgSize) / 2;
        ctx.drawImage(faviconImg, imgX, imgY, imgSize, imgSize);
        
        ctx.restore();
      } else {
        // 降级：使用渐变色
        const gradient = ctx.createLinearGradient(
          logoIconX, logoIconY, 
          logoIconX + layout.logoIcon.width, logoIconY + layout.logoIcon.height
        );
        platformInfo.colors.forEach((color, index) => {
          const stop = platformInfo.colors.length > 1 ? index / (platformInfo.colors.length - 1) : 0;
          gradient.addColorStop(stop, color);
        });
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(logoIconX, logoIconY, layout.logoIcon.width, layout.logoIcon.height, layout.logoIcon.radius);
        ctx.fill();
      }
    } catch (error) {
      console.warn('[Chimer Share] Failed to load favicon, using gradient fallback:', error);
      // 降级：使用渐变色
      const gradient = ctx.createLinearGradient(
        logoIconX, logoIconY, 
        logoIconX + layout.logoIcon.width, logoIconY + layout.logoIcon.height
      );
      platformInfo.colors.forEach((color, index) => {
        const stop = platformInfo.colors.length > 1 ? index / (platformInfo.colors.length - 1) : 0;
        gradient.addColorStop(stop, color);
      });
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(logoIconX, logoIconY, layout.logoIcon.width, layout.logoIcon.height, layout.logoIcon.radius);
      ctx.fill();
    }
    
    // 平台名称文字
    ctx.fillStyle = '#000000';
    ctx.font = '600 24px Inter, -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(platformInfo.name, logoX + layout.logoBackground.width + 17, logoY + layout.logoBackground.height / 2);
    
    // === 提示词区域 ===
    const promptX = leftX;
    const promptY = logoY + layout.logoBackground.height + layout.topSection.gap;
    
    // 绘制提示词背景
    ctx.fillStyle = layout.promptArea.color;
    ctx.beginPath();
    ctx.roundRect(promptX, promptY, layout.promptArea.width, layout.promptArea.height, layout.promptArea.radius);
    ctx.fill();
    
    // 提示词标题（英文）
    ctx.fillStyle = '#666666';
    ctx.font = '600 14px Inter, -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('✨ Creative Prompt', promptX + layout.promptArea.padding, promptY + layout.promptArea.padding);
    
    // 提示词内容 - 自适应字号和间距
    if (data.prompt) {
      const maxWidth = layout.promptContent.width;
      const maxHeight = layout.promptText.height;
      const promptTextY = promptY + layout.promptArea.padding + layout.promptTitle.height + layout.promptContent.gap;
      
      // 自适应字号和行高计算
      const { fontSize, lineHeight, spacing } = this.calculateAdaptiveTextSize(data.prompt, maxWidth, maxHeight, ctx);
      
      ctx.fillStyle = '#333333';
      ctx.font = `400 ${fontSize}px Inter, -apple-system, system-ui, sans-serif`;
      
      const lines = this.wrapText(data.prompt, maxWidth, ctx);
      const maxLines = Math.floor(maxHeight / lineHeight);
      
      // 提示词内容置顶显示，不再居中
      lines.slice(0, maxLines).forEach((line, index) => {
        ctx.fillText(line, promptX + layout.promptArea.padding, promptTextY + index * lineHeight);
      });
    }
    
    // === 品牌区域（显示网址）===
    const brandX = leftX;
    const brandY = promptY + layout.promptArea.height + layout.topSection.gap;
    
    // 绘制品牌背景和边框
    ctx.fillStyle = layout.brandArea.color;
    ctx.beginPath();
    ctx.roundRect(brandX, brandY, layout.brandArea.width, layout.brandArea.height, layout.brandArea.radius);
    ctx.fill();
    
    ctx.strokeStyle = layout.brandArea.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(brandX + 0.5, brandY + 0.5, layout.brandArea.width - 1, layout.brandArea.height - 1, layout.brandArea.radius);
    ctx.stroke();
    
    // 显示平台网址
    ctx.fillStyle = '#666666';
    ctx.font = '500 12px Inter, -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(platformInfo.url, brandX + layout.brandArea.width / 2, brandY + layout.brandArea.height / 2);
    
    // === 右侧图片区域：参考图 + 箭头 + 生成图 ===
    const imageAreaX = leftX + layout.leftColumn.width + layout.mainContainer.gap;
    
    // 计算垂直居中对齐 - 与左侧模块居中
    const leftModuleHeight = layout.leftColumn.height;
    const imageFrameHeight = layout.referenceFrame.height;
    const imageAreaY = leftY + (leftModuleHeight - imageFrameHeight) / 2;
    
    // 检查是否有参考图
    const hasReferenceImages = data.referenceImages && data.referenceImages.length > 0;
    const hasGeneratedImages = data.images && data.images.length > 0;
    
    if (hasReferenceImages) {
      // 参考图框架
      const refFrameX = imageAreaX;
      const refFrameY = imageAreaY;
      
      ctx.fillStyle = layout.referenceFrame.color;
      ctx.beginPath();
      ctx.roundRect(refFrameX, refFrameY, layout.referenceFrame.width, layout.referenceFrame.height, layout.referenceFrame.radius);
      ctx.fill();
      
      // 绘制参考图
      try {
        const refImg = await this.loadImageInline(data.referenceImages[0].src);
        if (refImg) {
          this.drawImageWithBackground(ctx, refImg, refFrameX, refFrameY, layout.referenceFrame.width, layout.referenceFrame.height, layout.referenceFrame.radius);
        }
      } catch (error) {
        console.warn('[Chimer Share] Error loading reference image:', error);
      }
      
      // 箭头（两个图片框架之间）
      if (hasGeneratedImages) {
        const arrowX = imageAreaX + layout.referenceFrame.width + 12;
        const arrowY = imageAreaY + (layout.referenceFrame.height - layout.arrow.height) / 2;
        this.drawArrow(ctx, arrowX, arrowY, layout.arrow.width, layout.arrow.height, '#666666');
      }
      
      // 生成图框架（位置调整为右侧）
      if (hasGeneratedImages) {
        const genFrameX = imageAreaX + layout.referenceFrame.width + layout.arrow.width + 24;
        const genFrameY = imageAreaY;
        
        ctx.fillStyle = layout.generatedFrame.color;
        ctx.beginPath();
        ctx.roundRect(genFrameX, genFrameY, layout.generatedFrame.width, layout.generatedFrame.height, layout.generatedFrame.radius);
        ctx.fill();
        
        // 绘制生成图
        try {
          const genImg = await this.loadImageInline(data.images[0].src);
          if (genImg) {
            this.drawImageWithBackground(ctx, genImg, genFrameX, genFrameY, layout.generatedFrame.width, layout.generatedFrame.height, layout.generatedFrame.radius);
          }
        } catch (error) {
          console.warn('[Chimer Share] Error loading generated image:', error);
        }
      }
    } else if (hasGeneratedImages) {
      // 只有生成图时，居中显示
      const genFrameX = imageAreaX + (layout.imageArea.width - layout.generatedFrame.width) / 2;
      const genFrameY = imageAreaY;
      
      ctx.fillStyle = layout.generatedFrame.color;
      ctx.beginPath();
      ctx.roundRect(genFrameX, genFrameY, layout.generatedFrame.width, layout.generatedFrame.height, layout.generatedFrame.radius);
      ctx.fill();
      
      // 绘制生成图
      try {
        const genImg = await this.loadImageInline(data.images[0].src);
        if (genImg) {
          this.drawImageWithBackground(ctx, genImg, genFrameX, genFrameY, layout.generatedFrame.width, layout.generatedFrame.height, layout.generatedFrame.radius);
        }
      } catch (error) {
        console.warn('[Chimer Share] Error loading generated image:', error);
      }
    }
    
    console.log('[Chimer Share] Professional card generation completed');
    return canvas;
  }
  
  // 在圆角框架内绘制图片（保持原尺寸，背景填充）
  drawImageWithBackground(ctx, img, x, y, width, height, radius) {
    
    // 保存当前绘图状态
    ctx.save();
    
    // 创建圆角剪切路径 - 使用兼容性更好的方法
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, radius);
    } else {
      // 手动绘制圆角矩形路径
      this.drawRoundedRectPath(ctx, x, y, width, height, radius);
    }
    ctx.clip();
    
    // 填充背景色
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, width, height);
    
    // 计算图片显示尺寸（保持原比例，适应框架）
    const imgRatio = img.width / img.height;
    const frameRatio = width / height;
    
    let drawWidth, drawHeight, drawX, drawY;
    
    // 保持图片原比例，不裁切，居中显示
    if (imgRatio > frameRatio) {
      // 图片更宽，以宽度为准
      drawWidth = width;
      drawHeight = width / imgRatio;
      drawX = x;
      drawY = y + (height - drawHeight) / 2;
    } else {
      // 图片更高，以高度为准
      drawHeight = height;
      drawWidth = height * imgRatio;
      drawX = x + (width - drawWidth) / 2;
      drawY = y;
    }
    
    // 绘制图片
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
    
    // 恢复绘图状态
    ctx.restore();
  }

  // 手动绘制圆角矩形路径（兼容性方法）
  drawRoundedRectPath(ctx, x, y, width, height, radius) {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // 在圆角框架内绘制图片（旧方法，保持兼容）
  drawImageInFrame(ctx, img, x, y, width, height, radius) {
    return this.drawImageWithBackground(ctx, img, x, y, width, height, radius);
  }
  
  // 内联图片加载方法（增强CORS处理）
  loadImageInline(src) {
    return new Promise(async (resolve) => {
      let resolved = false;
      const self = this;
      
      // 检测是否是需要特殊处理的图片
      const isGeminiImage = src.includes('googleusercontent.com') || src.includes('gstatic.com');
      const isExternalImage = src.startsWith('http') && !src.includes(window.location.hostname);
      
      // 如果是外部图片（特别是Gemini图片），优先使用background script获取
      if (isExternalImage) {
        try {
          console.log('[Chimer Share] Trying background script fetch for:', src);
          
          const response = await chrome.runtime.sendMessage({
            action: 'fetch-image',
            url: src
          });
          
          if (response.success && response.dataUrl) {
            console.log('[Chimer Share] Successfully fetched image via background script');
            const img = new Image();
            img.onload = () => {
              if (!resolved) {
                resolved = true;
                resolve(img);
              }
            };
            img.onerror = () => {
              if (!resolved) {
                console.log('[Chimer Share] Background fetched image failed to load, trying direct load');
                self.tryDirectImageLoad(src, resolve, resolved);
              }
            };
            img.src = response.dataUrl;
            return;
          } else {
            console.log('[Chimer Share] Background script fetch failed:', response.error);
          }
        } catch (error) {
          console.log('[Chimer Share] Error with background script fetch:', error);
        }
      }
      
      // 备用：直接加载
      this.tryDirectImageLoad(src, resolve, resolved);
      
      // 超时处理 - 增加到30秒，针对ChatGPT的backend-api
      setTimeout(() => {
        if (!resolved) {
          console.log('[Chimer Share] Image load timeout, using placeholder for:', src);
          resolved = true;
          // 对于ChatGPT的参考图，尝试提取原始URL
          if (src.includes('backend-api/estuary')) {
            console.log('[Chimer Share] Attempting to extract original URL from ChatGPT backend-api');
          }
          resolve(self.createImagePlaceholder(src));
        }
      }, 30000); // 增加到30秒超时
    });
  }
  
  // 直接图片加载方法
  tryDirectImageLoad(src, resolve, resolved) {
    const self = this;
    
    const tryLoadWithCORS = (crossOriginMode, attempt = 1) => {
      if (resolved) return;
      
      console.log(`[Chimer Share] Direct load attempt ${attempt} with crossOrigin: ${crossOriginMode}`);
      const img = new Image();
      
      if (crossOriginMode !== null) {
        img.crossOrigin = crossOriginMode;
      }
      
      img.onload = () => {
        if (!resolved) {
          console.log('[Chimer Share] Successfully loaded image directly');
          resolved = true;
          resolve(img);
        }
      };
      
      img.onerror = () => {
        console.log(`[Chimer Share] Direct load failed with crossOrigin=${crossOriginMode}:`, src);
        
        if (!resolved) {
          if (crossOriginMode === 'anonymous' && attempt === 1) {
            setTimeout(() => tryLoadWithCORS('use-credentials', 2), 100);
          } else if (crossOriginMode === 'use-credentials' && attempt === 2) {
            setTimeout(() => tryLoadWithCORS(null, 3), 100);
          } else if (attempt === 3) {
            console.log('[Chimer Share] All direct load strategies failed, using placeholder');
            resolved = true;
            resolve(self.createImagePlaceholder(src));
          }
        }
      };
      
      img.src = src;
    };
    
    tryLoadWithCORS('anonymous', 1);
  }
  
  // 创建优化的占位图（显示原始尺寸信息）
  createOptimizedPlaceholder(originalSrc, originalWidth, originalHeight) {
    console.log('[Chimer Share] Creating optimized placeholder for:', originalSrc, originalWidth, 'x', originalHeight);
    
    // 创建一个canvas作为占位图
    const canvas = document.createElement('canvas');
    
    // 保持原始长宽比，但限制最大尺寸
    const maxWidth = 400;
    const maxHeight = 300;
    const scale = Math.min(maxWidth / originalWidth, maxHeight / originalHeight, 1);
    
    canvas.width = originalWidth * scale;
    canvas.height = originalHeight * scale;
    
    const ctx = canvas.getContext('2d');
    
    // 绘制渐变背景
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#f0f4f8');
    gradient.addColorStop(1, '#dae1e7');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制边框
    ctx.strokeStyle = '#cbd5e0';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
    
    // 绘制中心图标
    ctx.font = '48px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🖼️', canvas.width / 2, canvas.height / 2 - 20);
    
    // 绘制尺寸信息
    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText(`${originalWidth} × ${originalHeight}`, canvas.width / 2, canvas.height / 2 + 25);
    
    // 绘制来源提示
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#94a3b8';
    const source = originalSrc.includes('gemini') ? 'Gemini' : 'External';
    ctx.fillText(`来源: ${source}`, canvas.width / 2, canvas.height / 2 + 45);
    
    // 底部添加CORS提示
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fillRect(0, canvas.height - 30, canvas.width, 30);
    
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.fillText('🔒 CORS保护 - 占位显示', canvas.width / 2, canvas.height - 10);
    
    // 转换为Image对象
    const placeholderImg = new Image();
    placeholderImg.width = canvas.width;
    placeholderImg.height = canvas.height;
    
    try {
      placeholderImg.src = canvas.toDataURL('image/png');
    } catch (e) {
      console.error('[Chimer Share] Failed to create placeholder data URL:', e);
      return null;
    }
    
    return placeholderImg;
  }
  
  // 创建图片占位符
  createImagePlaceholder(originalSrc) {
    console.log('[Chimer Share] Creating placeholder for:', originalSrc);
    
    // 创建一个canvas作为占位图
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    
    // 绘制背景
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#f5f5f5');
    gradient.addColorStop(1, '#e0e0e0');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // 绘制边框
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, canvas.width - 2, canvas.height - 2);
    
    // 绘制图标
    ctx.font = '72px sans-serif';
    ctx.fillStyle = '#999';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🖼️', canvas.width / 2, canvas.height / 2 - 30);
    
    // 绘制提示文字
    ctx.font = '16px sans-serif';
    ctx.fillStyle = '#666';
    ctx.fillText('图片暂时无法加载', canvas.width / 2, canvas.height / 2 + 40);
    
    // 绘制URL提示（缩短显示）
    const shortUrl = originalSrc.length > 40 ? 
      originalSrc.substring(0, 20) + '...' + originalSrc.substring(originalSrc.length - 17) : 
      originalSrc;
    ctx.font = '10px monospace';
    ctx.fillStyle = '#aaa';
    ctx.fillText(shortUrl, canvas.width / 2, canvas.height - 20);
    
    // 转换为Image对象
    const placeholderImg = new Image();
    placeholderImg.width = canvas.width;
    placeholderImg.height = canvas.height;
    
    // 使用canvas的dataURL作为图片源
    try {
      placeholderImg.src = canvas.toDataURL('image/png');
    } catch (e) {
      console.error('[Chimer Share] Failed to create placeholder data URL:', e);
      return null;
    }
    
    return placeholderImg;
  }
  
  // 计算自适应文本大小
  calculateAdaptiveTextSize(text, maxWidth, maxHeight, ctx) {
    // 基础设置
    const baseFontSize = 14;
    const baseLineHeight = 20;
    const minFontSize = 10;
    const maxFontSize = 16;
    
    // 根据文本长度调整字号
    let fontSize = baseFontSize;
    
    if (text.length < 50) {
      fontSize = Math.min(maxFontSize, baseFontSize + 2); // 短文本用大字号
    } else if (text.length < 150) {
      fontSize = baseFontSize; // 中等文本用标准字号
    } else {
      fontSize = Math.max(minFontSize, baseFontSize - 2); // 长文本用小字号
    }
    
    // 计算对应的行高
    const lineHeight = fontSize * 1.4; // 行高为字号的1.4倍
    
    // 测试是否能在可用空间内显示完整
    ctx.save();
    ctx.font = `400 ${fontSize}px Inter, -apple-system, system-ui, sans-serif`;
    
    const lines = this.wrapTextWithFont(text, maxWidth, ctx);
    const requiredHeight = lines.length * lineHeight;
    
    // 如果需要的高度超过可用高度，适当减小字号
    if (requiredHeight > maxHeight && fontSize > minFontSize) {
      fontSize = Math.max(minFontSize, fontSize - 1);
      const newLineHeight = fontSize * 1.4;
      ctx.font = `400 ${fontSize}px Inter, -apple-system, system-ui, sans-serif`;
    }
    
    ctx.restore();
    
    return {
      fontSize,
      lineHeight: fontSize * 1.4,
      spacing: Math.max(2, Math.floor(fontSize * 0.15))
    };
  }
  
  // 基于特定字体的文本换行
  wrapTextWithFont(text, maxWidth, ctx) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = words[0] || '';
    
    for (let i = 1; i < words.length; i++) {
      const testLine = currentLine + ' ' + words[i];
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      
      if (testWidth > maxWidth && currentLine !== '') {
        lines.push(currentLine);
        currentLine = words[i];
      } else {
        currentLine = testLine;
      }
    }
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    return lines;
  }

  // 文本换行方法
  wrapText(text, maxWidth, ctx) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = words[0] || '';
    
    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      const testLine = currentLine + ' ' + word;
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    lines.push(currentLine);
    return lines;
  }
  
  // 图片覆盖绘制方法（保持比例，填充指定区域）
  drawImageCover(ctx, img, x, y, width, height) {
    const imgRatio = img.width / img.height;
    const boxRatio = width / height;
    
    let drawWidth, drawHeight, drawX, drawY;
    
    if (imgRatio > boxRatio) {
      // 图片更宽，以高度为准
      drawHeight = height;
      drawWidth = drawHeight * imgRatio;
      drawX = x + (width - drawWidth) / 2;
      drawY = y;
    } else {
      // 图片更高，以宽度为准
      drawWidth = width;
      drawHeight = drawWidth / imgRatio;
      drawX = x;
      drawY = y + (height - drawHeight) / 2;
    }
    
    // 裁剪区域
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    
    // 绘制图片
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
    
    ctx.restore();
  }

  // 加载脚本辅助函数
  loadScript(src) {
    return new Promise((resolve, reject) => {
      console.log('[Chimer Share] Loading script:', src);
      
      const script = document.createElement('script');
      script.onload = () => {
        console.log('[Chimer Share] Script loaded successfully:', src);
        resolve();
      };
      script.onerror = (error) => {
        console.error('[Chimer Share] Script loading failed:', src, error);
        reject(new Error(`Failed to load script: ${src}`));
      };
      script.src = src;
      document.head.appendChild(script);
    });
  }
  
  // 加载模板系统
  async loadTemplateSystem() {
    if (typeof window.CardTemplates !== 'undefined') {
      console.log('[Chimer Share] Template system already loaded');
      return;
    }
    
    try {
      const templatesUrl = chrome.runtime.getURL('src/templates/templates.js');
      console.log('[Chimer Share] Loading template system from:', templatesUrl);
      await this.loadScript(templatesUrl);
      
      // 等待一下确保脚本执行完成
      await new Promise(resolve => setTimeout(resolve, 100));
      
      console.log('[Chimer Share] Template system loaded:', typeof window.CardTemplates !== 'undefined');
      console.log('[Chimer Share] Available templates:', window.CardTemplates ? Object.keys(window.CardTemplates) : 'none');
      
      if (!window.CardTemplates) {
        throw new Error('CardTemplates not found after loading');
      }
    } catch (error) {
      console.error('[Chimer Share] Failed to load template system:', error);
      // 不抛出错误，使用回退方案
      console.log('[Chimer Share] Falling back to inline template');
    }
  }
  
  // 使用模板生成卡片
  async generateCardWithTemplate(data, templateName) {
    // 如果是双参考图模板，使用专门的实现
    if (templateName === 'geminiDualRef' && data.referenceImages && data.referenceImages.length === 2) {
      console.log('[Chimer Share] Using inline dual reference template');
      return await this.generateDualReferenceCard(data);
    }
    
    if (!window.CardTemplates || !window.CardTemplates[templateName]) {
      console.error('[Chimer Share] Template not found:', templateName);
      // 如果模板不存在，回退到内联模板
      return await this.generateCardWithInlineTemplate(data);
    }
    
    try {
      // 创建画布
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // 获取模板
      const template = window.CardTemplates[templateName];
      
      // 渲染模板
      await template.render(ctx, canvas, data);
      
      console.log('[Chimer Share] Card generated with template:', templateName);
      return canvas;
      
    } catch (error) {
      console.error('[Chimer Share] Template rendering failed:', error);
      // 回退到内联模板
      return await this.generateCardWithInlineTemplate(data);
    }
  }
  
  // 生成双参考图卡片（内联实现）
  async generateDualReferenceCard(data) {
    console.log('[Chimer Share] Generating dual reference card');
    console.log('[Chimer Share] Reference images count:', data.referenceImages?.length);
    console.log('[Chimer Share] Data:', {
      referenceImages: data.referenceImages?.map(img => img.alt),
      images: data.images?.map(img => img.alt),
      platform: data.platform
    });
    
    // 双参考图模板设计规范（按Figma CSS）
    const scale = 3; // 3倍分辨率，确保超高清晰度
    const displayWidth = 983; // 卡片宽度（Figma规范）
    const displayHeight = 675; // 卡片高度
    
    // 获取平台信息
    const platformInfo = this.getPlatformInfo(data.platform);
    
    // 布局参数（严格按照Figma CSS规范）
    const layout = {
      // 主容器 - 总宽度983px
      cardBorder: { color: '#AF94FE', width: 1, radius: 20 },
      mainContainer: { x: 19, y: 25, width: 945, height: 625, gap: 20 },
      
      // 左侧内容区域 - Frame 35234
      leftColumn: { width: 246, height: 622 },
      topSection: { width: 246, height: 473, gap: 26 },
      
      // Logo区域 - Frame 35227
      logoArea: { width: 227, height: 40, gap: 17 },
      logoBackground: { width: 40, height: 40, radius: 5.33, color: '#F8F9FA', padding: 4 },
      logoIcon: { width: 32, height: 32, radius: 8 },
      
      // 提示词区域 - Frame 35225
      promptArea: { width: 246, height: 407, radius: 8, color: '#F8F9FA', padding: 10 },
      promptContent: { width: 179, height: 387, gap: 6 },
      promptTitle: { height: 21 },
      promptText: { height: 360 },
      
      // 品牌区域 - Frame 35230
      brandArea: { width: 134, height: 31, radius: 8, color: '#F8F9FA', border: '#BD99FE', padding: 10 },
      
      // 右侧图片区域 - Frame 35226 (679px width)
      imageArea: { width: 679, height: 625, gap: 4 },
      referenceContainer: { width: 213, height: 625, gap: 8 }, // Frame 35233
      referenceFrame: { width: 213, height: 308.5, radius: 8, color: '#D9D9D9' }, // 按CSS规范调整
      arrow: { width: 32, height: 11 }, // Vector箭头
      generatedFrame: { width: 426, height: 625, radius: 8, color: '#D9D9D9' } // Frame 35220
    };
    
    
    // 创建高分辨率画布
    const canvas = document.createElement('canvas');
    canvas.width = displayWidth * scale;
    canvas.height = displayHeight * scale;
    
    // 设置CSS尺寸（用于显示时的缩放）
    canvas.style.width = displayWidth + 'px';
    canvas.style.height = displayHeight + 'px';
    
    const ctx = canvas.getContext('2d');
    
    // 缩放上下文以匹配高DPI
    ctx.scale(scale, scale);
    
    // 启用高质量渲染选项
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.textRendering = 'optimizeLegibility';
    
    // === 绘制卡片背景和边框 ===
    // 透明背景
    ctx.clearRect(0, 0, displayWidth, displayHeight);
    
    // 绘制白色圆角背景
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(0, 0, displayWidth, displayHeight, layout.cardBorder.radius);
    ctx.fill();
    
    // 绘制品牌紫色边框
    ctx.strokeStyle = layout.cardBorder.color;
    ctx.lineWidth = layout.cardBorder.width;
    ctx.beginPath();
    ctx.roundRect(0.5, 0.5, displayWidth - 1, displayHeight - 1, layout.cardBorder.radius);
    ctx.stroke();
    
    // === 左侧内容区域 ===
    const leftX = layout.mainContainer.x;
    const leftY = layout.mainContainer.y;
    
    // === Logo区域 ===
    const logoX = leftX;
    const logoY = leftY;
    
    // 绘制Logo背景
    ctx.fillStyle = layout.logoBackground.color;
    ctx.beginPath();
    ctx.roundRect(logoX, logoY, layout.logoBackground.width, layout.logoBackground.height, layout.logoBackground.radius);
    ctx.fill();
    
    // 绘制平台Logo（使用实际favicon）
    const logoIconX = logoX + layout.logoBackground.padding;
    const logoIconY = logoY + layout.logoBackground.padding;
    
    try {
      // 尝试加载并绘制favicon
      const faviconImg = await this.loadImageInline(platformInfo.favicon);
      if (faviconImg) {
        // 绘制白色背景
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(logoIconX, logoIconY, layout.logoIcon.width, layout.logoIcon.height, layout.logoIcon.radius);
        ctx.fill();
        
        // 剪切到圆角区域
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(logoIconX, logoIconY, layout.logoIcon.width, layout.logoIcon.height, layout.logoIcon.radius);
        ctx.clip();
        
        // 绘制favicon，保持比例居中
        const imgSize = Math.min(layout.logoIcon.width - 4, layout.logoIcon.height - 4);
        const imgX = logoIconX + (layout.logoIcon.width - imgSize) / 2;
        const imgY = logoIconY + (layout.logoIcon.height - imgSize) / 2;
        ctx.drawImage(faviconImg, imgX, imgY, imgSize, imgSize);
        
        ctx.restore();
      } else {
        // 降级：使用渐变色
        const gradient = ctx.createLinearGradient(
          logoIconX, logoIconY, 
          logoIconX + layout.logoIcon.width, logoIconY + layout.logoIcon.height
        );
        platformInfo.colors.forEach((color, index) => {
          const stop = platformInfo.colors.length > 1 ? index / (platformInfo.colors.length - 1) : 0;
          gradient.addColorStop(stop, color);
        });
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(logoIconX, logoIconY, layout.logoIcon.width, layout.logoIcon.height, layout.logoIcon.radius);
        ctx.fill();
      }
    } catch (error) {
      console.warn('[Chimer Share] Failed to load favicon, using gradient fallback:', error);
      // 降级：使用渐变色
      const gradient = ctx.createLinearGradient(
        logoIconX, logoIconY, 
        logoIconX + layout.logoIcon.width, logoIconY + layout.logoIcon.height
      );
      platformInfo.colors.forEach((color, index) => {
        const stop = platformInfo.colors.length > 1 ? index / (platformInfo.colors.length - 1) : 0;
        gradient.addColorStop(stop, color);
      });
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.roundRect(logoIconX, logoIconY, layout.logoIcon.width, layout.logoIcon.height, layout.logoIcon.radius);
      ctx.fill();
    }
    
    // 平台名称文字
    ctx.fillStyle = '#000000';
    ctx.font = '600 24px Inter, -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(platformInfo.name, logoX + layout.logoBackground.width + 17, logoY + layout.logoBackground.height / 2);
    
    // === 提示词区域 ===
    const promptX = leftX;
    const promptY = logoY + layout.logoBackground.height + layout.topSection.gap;
    
    // 绘制提示词背景
    ctx.fillStyle = layout.promptArea.color;
    ctx.beginPath();
    ctx.roundRect(promptX, promptY, layout.promptArea.width, layout.promptArea.height, layout.promptArea.radius);
    ctx.fill();
    
    // 提示词标题（英文）
    ctx.fillStyle = '#666666';
    ctx.font = '600 14px Inter, -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('✨ Creative Prompt', promptX + layout.promptArea.padding, promptY + layout.promptArea.padding);
    
    // 提示词内容 - 自适应字号和间距
    if (data.prompt) {
      const maxWidth = layout.promptContent.width;
      const maxHeight = layout.promptText.height;
      const promptTextY = promptY + layout.promptArea.padding + layout.promptTitle.height + layout.promptContent.gap;
      
      // 自适应字号和行高计算
      const { fontSize, lineHeight, spacing } = this.calculateAdaptiveTextSize(data.prompt, maxWidth, maxHeight, ctx);
      
      ctx.fillStyle = '#333333';
      ctx.font = `400 ${fontSize}px Inter, -apple-system, system-ui, sans-serif`;
      
      const lines = this.wrapText(data.prompt, maxWidth, ctx);
      const maxLines = Math.floor(maxHeight / lineHeight);
      
      // 提示词内容置顶显示，不再居中
      lines.slice(0, maxLines).forEach((line, index) => {
        ctx.fillText(line, promptX + layout.promptArea.padding, promptTextY + index * lineHeight);
      });
    }
    
    // === 品牌区域（显示网址）===
    const brandX = leftX;
    const brandY = promptY + layout.promptArea.height + layout.topSection.gap;
    
    // 绘制品牌背景和边框
    ctx.fillStyle = layout.brandArea.color;
    ctx.beginPath();
    ctx.roundRect(brandX, brandY, layout.brandArea.width, layout.brandArea.height, layout.brandArea.radius);
    ctx.fill();
    
    ctx.strokeStyle = layout.brandArea.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(brandX + 0.5, brandY + 0.5, layout.brandArea.width - 1, layout.brandArea.height - 1, layout.brandArea.radius);
    ctx.stroke();
    
    // 显示平台网址
    ctx.fillStyle = '#666666';
    ctx.font = '500 12px Inter, -apple-system, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(platformInfo.url, brandX + layout.brandArea.width / 2, brandY + layout.brandArea.height / 2);
    
    // === 右侧图片区域：双参考图 + 箭头 + 生成图 ===
    const imageAreaX = leftX + layout.leftColumn.width + layout.mainContainer.gap;
    const imageAreaY = leftY + (layout.leftColumn.height - layout.imageArea.height) / 2;
    
    
    // 检查图片数据
    const hasReferenceImages = data.referenceImages && data.referenceImages.length > 0;
    const hasGeneratedImages = data.images && data.images.length > 0;
    
    if (hasReferenceImages) {
      // 第一张参考图
      const ref1FrameX = imageAreaX;
      const ref1FrameY = imageAreaY;
      
      
      ctx.fillStyle = layout.referenceFrame.color;
      ctx.beginPath();
      ctx.roundRect(ref1FrameX, ref1FrameY, layout.referenceFrame.width, layout.referenceFrame.height, layout.referenceFrame.radius);
      ctx.fill();
      
      // 绘制第一张参考图
      try {
        const refImg1 = await this.loadImageInline(data.referenceImages[0].src);
        if (refImg1) {
          this.drawImageWithBackground(ctx, refImg1, ref1FrameX, ref1FrameY, layout.referenceFrame.width, layout.referenceFrame.height, layout.referenceFrame.radius);
        }
      } catch (error) {
        console.warn('[Chimer Share] Error loading reference image 1:', error);
      }
      
      
      // 第二张参考图（如果存在）
      if (data.referenceImages.length > 1) {
        const ref2FrameX = imageAreaX;
        const ref2FrameY = imageAreaY + layout.referenceFrame.height + layout.referenceContainer.gap;
        
        ctx.fillStyle = layout.referenceFrame.color;
        ctx.beginPath();
        ctx.roundRect(ref2FrameX, ref2FrameY, layout.referenceFrame.width, layout.referenceFrame.height, layout.referenceFrame.radius);
        ctx.fill();
        
        // 绘制第二张参考图
        try {
          const refImg2 = await this.loadImageInline(data.referenceImages[1].src);
          if (refImg2) {
            this.drawImageWithBackground(ctx, refImg2, ref2FrameX, ref2FrameY, layout.referenceFrame.width, layout.referenceFrame.height, layout.referenceFrame.radius);
          }
        } catch (error) {
          console.warn('[Chimer Share] Error loading reference image 2:', error);
        }
        
      }
      
      // 箭头（使用与单图模板完全相同的绘制方法）
      if (hasGeneratedImages) {
        const arrowX = imageAreaX + layout.referenceContainer.width + layout.imageArea.gap; // 按CSS规范间距
        const arrowY = imageAreaY + (layout.imageArea.height - layout.arrow.height) / 2;
        this.drawArrow(ctx, arrowX, arrowY, layout.arrow.width, layout.arrow.height, '#666666');
      }
      
      // 生成图框架
      if (hasGeneratedImages) {
        const genFrameX = imageAreaX + layout.referenceContainer.width + layout.imageArea.gap + layout.arrow.width + layout.imageArea.gap; // CSS规范位置
        const genFrameY = imageAreaY;
        
        
        ctx.fillStyle = layout.generatedFrame.color;
        ctx.beginPath();
        ctx.roundRect(genFrameX, genFrameY, layout.generatedFrame.width, layout.generatedFrame.height, layout.generatedFrame.radius);
        ctx.fill();
        
        // 绘制生成图
        try {
          const genImg = await this.loadImageInline(data.images[0].src);
          if (genImg) {
            this.drawImageWithBackground(ctx, genImg, genFrameX, genFrameY, layout.generatedFrame.width, layout.generatedFrame.height, layout.generatedFrame.radius);
          }
        } catch (error) {
          console.warn('[Chimer Share] Error loading generated image:', error);
        }
        
      }
    }
    
    return canvas;
  }
  
  // 清理
  destroy() {
    this.closePreview();
  }
}
// 检查扩展状态
function checkExtensionState() {
  if (!chrome.runtime || !chrome.runtime.getURL) {
    console.warn('[Chimer Share] Extension context invalidated, reinitializing...');
    return false;
  }
  return true;
}

// 初始化扩展
function initializeChimerShare() {
  if (!checkExtensionState()) {
    console.error('[Chimer Share] Cannot initialize - extension context invalid');
    return;
  }
  
  const chimerShare = new ChimerShare();
  window.chimerShare = chimerShare; // 暴露到全局以便其他模块使用
  chimerShare.init();
  
  // 定期检查扩展状态
  setInterval(() => {
    if (!checkExtensionState()) {
      console.warn('[Chimer Share] Extension context lost, destroying instance');
      chimerShare.destroy();
      delete window.chimerShare;
    }
  }, 10000); // 每10秒检查一次
}

// 启动
initializeChimerShare();

// 页面卸载时安全清理
window.addEventListener('beforeunload', () => {
  try {
    if (window.chimerShare) {
      window.chimerShare.destroy();
    }
  } catch (error) {
    // 静默处理错误，避免unload违规
    console.debug('[AI Art Share Card] Cleanup error:', error);
  }
}, { passive: true });

// 使用pagehide事件作为备用清理
window.addEventListener('pagehide', () => {
  try {
    if (window.chimerShare) {
      window.chimerShare.destroy();
    }
  } catch (error) {
    console.debug('[AI Art Share Card] Cleanup error:', error);
  }
}, { passive: true });