// 选区处理器 - 处理用户选中的内容

class SelectionHandler {
  constructor() {
    this.isSelecting = false;
    this.selectionTimeout = null;
  }

  // 初始化
  init() {
    this.setupEventListeners();
  }

  // 设置事件监听
  setupEventListeners() {
    // 监听选择事件
    document.addEventListener('selectionchange', () => {
      this.handleSelectionChange();
    });

    // 监听鼠标抬起事件
    document.addEventListener('mouseup', (e) => {
      // 延迟检查，确保选择完成
      setTimeout(() => {
        this.checkSelection(e);
      }, 50);
    });

    // 监听键盘事件（Ctrl+Shift+S 快捷键）
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        this.handleShortcut();
      }
    });
  }

  // 处理选择变化
  handleSelectionChange() {
    clearTimeout(this.selectionTimeout);
    
    this.selectionTimeout = setTimeout(() => {
      const selection = window.getSelection();
      if (selection && selection.toString().trim()) {
        this.isSelecting = true;
      } else {
        this.isSelecting = false;
      }
    }, 200);
  }

  // 检查选择内容
  checkSelection(event) {
    const selection = window.getSelection();
    if (!selection || !selection.toString().trim()) return;

    // 获取选中内容的详细信息
    const selectedData = this.extractSelectedContent(selection);
    
    // 如果选中内容包含图片或在ChatGPT对话区域内
    if (selectedData && (selectedData.hasImages || selectedData.inChatArea)) {
      this.showSelectionButton(selection, selectedData);
    }
  }

  // 提取选中内容
  extractSelectedContent(selection) {
    if (!selection.rangeCount) return null;

    const range = selection.getRangeAt(0);
    const container = range.commonAncestorContainer;
    
    // 检查是否在ChatGPT对话区域
    const chatArea = this.findChatArea(container);
    if (!chatArea) return null;

    // 提取文本
    const text = selection.toString().trim();
    
    // 提取选中范围内的图片
    const images = this.extractImagesFromRange(range);
    
    // 查找相关的对话数据
    const conversationData = this.findRelatedConversation(container);

    return {
      text,
      images,
      hasImages: images.length > 0,
      inChatArea: true,
      range,
      container,
      conversationData
    };
  }

  // 查找聊天区域
  findChatArea(node) {
    let current = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    
    while (current && current !== document.body) {
      // 检查是否在对话容器内
      if (
        current.querySelector('[data-message-author]') ||
        current.getAttribute('data-message-author') ||
        current.classList.contains('group') ||
        current.role === 'presentation'
      ) {
        return current;
      }
      current = current.parentElement;
    }
    
    return null;
  }

  // 从选区提取图片
  extractImagesFromRange(range) {
    const images = [];
    const fragment = range.cloneContents();
    
    // 创建临时容器
    const tempDiv = document.createElement('div');
    tempDiv.appendChild(fragment);
    
    // 查找所有图片
    const imgElements = tempDiv.querySelectorAll('img');
    imgElements.forEach(img => {
      // 过滤掉头像和图标
      if (!img.src.includes('avatar') && !img.src.includes('icon')) {
        images.push({
          src: img.src,
          alt: img.alt || '',
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height
        });
      }
    });
    
    // 清理临时容器
    tempDiv.remove();
    
    return images;
  }

  // 查找相关对话
  findRelatedConversation(container) {
    // 从检测器获取缓存的对话数据
    if (!window.chatGPTDetector) return null;
    
    // 查找最近的消息容器
    let messageContainer = container;
    while (messageContainer && messageContainer !== document.body) {
      const messageAuthor = messageContainer.getAttribute('data-message-author');
      if (messageAuthor) {
        break;
      }
      messageContainer = messageContainer.parentElement;
    }
    
    // 在缓存中查找匹配的对话
    for (const [id, conversation] of window.chatGPTDetector.contentCache) {
      // 简单匹配逻辑，可以根据需要优化
      if (conversation.prompt && container.textContent.includes(conversation.prompt.substring(0, 50))) {
        return conversation;
      }
    }
    
    return null;
  }

  // 显示选择按钮
  showSelectionButton(selection, selectedData) {
    // 移除已存在的选择按钮
    this.removeSelectionButton();
    
    // 获取选区位置
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    // 创建按钮
    const button = this.createSelectionButton(selectedData);
    
    // 设置位置
    button.style.position = 'fixed';
    button.style.top = `${rect.bottom + 10}px`;
    button.style.left = `${rect.left + (rect.width / 2) - 20}px`;
    button.style.zIndex = '10001';
    
    document.body.appendChild(button);
    
    // 3秒后自动隐藏
    setTimeout(() => {
      this.removeSelectionButton();
    }, 3000);
  }

  // 创建选择按钮
  createSelectionButton(selectedData) {
    const button = DOMHelper.createElement('button', 'ai-share-selection-btn');
    
    button.style.cssText = `
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      animation: fadeIn 0.2s ease;
    `;
    
    button.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="9" y1="9" x2="15" y2="9"></line>
        <line x1="9" y1="13" x2="15" y2="13"></line>
        <line x1="9" y1="17" x2="11" y2="17"></line>
      </svg>
    `;
    
    button.title = '生成分享卡片';
    
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handleSelectionShare(selectedData);
      this.removeSelectionButton();
    });
    
    return button;
  }

  // 移除选择按钮
  removeSelectionButton() {
    const existingButton = document.querySelector('.ai-share-selection-btn');
    if (existingButton) {
      existingButton.remove();
    }
  }

  // 处理选择分享
  handleSelectionShare(selectedData) {
    // 使用主类的智能分析功能
    if (window.chimerShare && window.chimerShare.analyzeSelectedContent) {
      const smartData = window.chimerShare.analyzeSelectedContent({
        selectionText: selectedData.text,
        type: 'selection'
      });
      
      if (smartData) {
        window.previewManager?.generateCardDirectly(smartData);
        return;
      }
    }

    // 兜底处理：基础卡片数据
    const cardData = {
      prompt: this.cleanPromptText(selectedData.text || ''),
      images: this.classifySelectedImages(selectedData.images).generated,
      referenceImages: this.classifySelectedImages(selectedData.images).reference,
      response: '',
      timestamp: Date.now(),
      platform: this.detectPlatform(),
      isFromSelection: true
    };
    
    // 直接生成卡片
    window.previewManager?.generateCardDirectly(cardData);
  }

  // 清理提示词文本
  cleanPromptText(text) {
    if (!text) return '';
    
    return text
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
      // 清理多余的换行符和空格
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      // 清理首尾空白
      .trim();
  }

  // 分类选中的图片
  classifySelectedImages(images) {
    const result = { reference: [], generated: [] };
    
    if (!images || !Array.isArray(images)) return result;
    
    images.forEach(img => {
      if (this.isGeneratedImage(img.src)) {
        result.generated.push(img);
      } else {
        result.reference.push(img);
      }
    });
    
    return result;
  }

  // 判断是否为生成的图片
  isGeneratedImage(src) {
    if (!src) return false;
    
    const srcLower = src.toLowerCase();
    
    // ChatGPT/DALL-E
    if (srcLower.includes('dalle') || srcLower.includes('openai')) return true;
    
    // Gemini
    if (srcLower.includes('gstatic.com') && !srcLower.includes('avatar')) return true;
    
    return false;
  }

  // 检测平台
  detectPlatform() {
    const hostname = window.location.hostname;
    if (hostname.includes('chatgpt.com') || hostname.includes('chat.openai.com')) {
      return 'chatgpt';
    } else if (hostname.includes('gemini.google.com') || hostname.includes('bard.google.com')) {
      return 'gemini';
    }
    return 'unknown';
  }

  // 处理快捷键
  handleShortcut() {
    const selection = window.getSelection();
    if (!selection || !selection.toString().trim()) {
      console.log('No content selected');
      return;
    }
    
    const selectedData = this.extractSelectedContent(selection);
    if (selectedData) {
      this.handleSelectionShare(selectedData);
    }
  }

  // 清理
  destroy() {
    clearTimeout(this.selectionTimeout);
    this.removeSelectionButton();
  }
}

// 创建全局实例
window.selectionHandler = new SelectionHandler();