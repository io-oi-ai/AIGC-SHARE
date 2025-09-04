// 悬浮按钮组件

class FloatingButton {
  constructor() {
    this.buttons = new Map();
    this.currentButton = null;
    this.hideTimeout = null;
  }

  // 初始化
  init() {
    this.createStyles();
    this.setupEventListeners();
  }

  // 创建样式
  createStyles() {
    const styles = `
      .ai-share-floating-btn {
        position: absolute;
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
        z-index: 10000;
        opacity: 0;
        transform: scale(0.8);
        transition: all 0.2s ease;
        font-size: 20px;
      }

      .ai-share-floating-btn:hover {
        transform: scale(1.1);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      }

      .ai-share-floating-btn.visible {
        opacity: 1;
        transform: scale(1);
      }

      .ai-share-floating-btn svg {
        width: 20px;
        height: 20px;
      }

      .ai-share-tooltip {
        position: absolute;
        bottom: 48px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 6px 12px;
        border-radius: 4px;
        font-size: 12px;
        white-space: nowrap;
        pointer-events: none;
        opacity: 0;
        transition: opacity 0.2s ease;
      }

      .ai-share-floating-btn:hover .ai-share-tooltip {
        opacity: 1;
      }
    `;

    DOMHelper.injectStyles(styles);
  }

  // 设置事件监听
  setupEventListeners() {
    // 监听鼠标移动，用于显示/隐藏按钮
    document.addEventListener('mousemove', DOMHelper.throttle((e) => {
      this.handleMouseMove(e);
    }, 100));

    // 监听滚动，更新按钮位置
    window.addEventListener('scroll', DOMHelper.throttle(() => {
      this.updateButtonPositions();
    }, 100));

    // 监听窗口大小变化
    window.addEventListener('resize', DOMHelper.debounce(() => {
      this.updateButtonPositions();
    }, 200));
  }

  // 为图片添加悬浮按钮
  attachToImage(imageElement, conversationData) {
    if (this.buttons.has(imageElement)) return;

    const button = this.createButton(conversationData);
    this.buttons.set(imageElement, {
      element: button,
      image: imageElement,
      data: conversationData
    });

    // 设置图片的hover事件
    imageElement.addEventListener('mouseenter', () => {
      this.showButton(imageElement);
    });

    imageElement.addEventListener('mouseleave', (e) => {
      // 检查鼠标是否移到了按钮上
      const toElement = e.relatedTarget;
      if (toElement !== button) {
        this.scheduleHideButton();
      }
    });
  }

  // 创建按钮元素
  createButton(conversationData) {
    const button = DOMHelper.createElement('button', 'ai-share-floating-btn');
    
    // 添加分享图标
    button.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8"></path>
        <polyline points="16 6 12 2 8 6"></polyline>
        <line x1="12" y1="2" x2="12" y2="15"></line>
      </svg>
      <span class="ai-share-tooltip">生成分享卡片</span>
    `;

    // 点击事件
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.handleButtonClick(conversationData);
    });

    // 鼠标事件
    button.addEventListener('mouseenter', () => {
      clearTimeout(this.hideTimeout);
    });

    button.addEventListener('mouseleave', () => {
      this.scheduleHideButton();
    });

    document.body.appendChild(button);
    return button;
  }

  // 显示按钮
  showButton(imageElement) {
    const buttonInfo = this.buttons.get(imageElement);
    if (!buttonInfo) return;

    // 隐藏当前显示的按钮
    if (this.currentButton && this.currentButton !== buttonInfo.element) {
      this.currentButton.classList.remove('visible');
    }

    // 更新按钮位置
    const position = DOMHelper.getElementPosition(imageElement);
    buttonInfo.element.style.top = `${position.top + 10}px`;
    buttonInfo.element.style.left = `${position.right - 50}px`;

    // 显示新按钮
    setTimeout(() => {
      buttonInfo.element.classList.add('visible');
    }, 10);

    this.currentButton = buttonInfo.element;
    clearTimeout(this.hideTimeout);
  }

  // 计划隐藏按钮
  scheduleHideButton() {
    clearTimeout(this.hideTimeout);
    this.hideTimeout = setTimeout(() => {
      this.hideCurrentButton();
    }, 300);
  }

  // 隐藏当前按钮
  hideCurrentButton() {
    if (this.currentButton) {
      this.currentButton.classList.remove('visible');
      this.currentButton = null;
    }
  }

  // 处理鼠标移动
  handleMouseMove(e) {
    // 检查鼠标是否在任何已注册的图片上
    for (const [image, buttonInfo] of this.buttons) {
      const rect = image.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        this.showButton(image);
        return;
      }
    }
  }

  // 更新按钮位置
  updateButtonPositions() {
    for (const [image, buttonInfo] of this.buttons) {
      if (buttonInfo.element.classList.contains('visible')) {
        const position = DOMHelper.getElementPosition(image);
        buttonInfo.element.style.top = `${position.top + 10}px`;
        buttonInfo.element.style.left = `${position.right - 50}px`;
      }
    }
  }

  // 处理按钮点击
  handleButtonClick(conversationData) {
    // 检查是否有选中内容
    const selectedContent = window.chatGPTDetector?.getSelectedContent();
    
    // 合并数据
    const cardData = {
      ...conversationData,
      selectedText: selectedContent?.text || null,
      selectedImages: selectedContent?.images || []
    };

    // 如果有选中文本，替换原prompt
    if (cardData.selectedText) {
      cardData.prompt = cardData.selectedText;
    }

    // 直接生成分享卡片
    window.previewManager?.generateCardDirectly(cardData);
  }

  // 清理
  destroy() {
    // 移除所有按钮
    for (const [_, buttonInfo] of this.buttons) {
      buttonInfo.element.remove();
    }
    this.buttons.clear();
    
    clearTimeout(this.hideTimeout);
    this.currentButton = null;
  }
}

// 创建全局实例
window.floatingButton = new FloatingButton();