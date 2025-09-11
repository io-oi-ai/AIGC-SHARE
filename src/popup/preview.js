// 预览页面逻辑

class PreviewController {
  constructor() {
    this.cardData = null;
    this.currentTemplate = 'minimal';
    this.canvas = null;
    this.ctx = null;
    this.cardGenerator = null;
    this.initialized = false;
  }

  // 初始化
  init() {
    console.log('[Chimer Share] PreviewController initializing...');
    
    try {
      this.setupCanvas();
      this.setupEventListeners();
      this.listenForData();
      this.initCardGenerator();
      this.initialized = true;
      console.log('[Chimer Share] PreviewController initialized successfully');
    } catch (error) {
      console.error('[Chimer Share] PreviewController initialization failed:', error);
      this.showError('初始化失败：' + error.message);
    }
  }

  // 显示错误信息
  showError(message) {
    const placeholder = document.getElementById('preview-placeholder');
    if (placeholder) {
      placeholder.innerHTML = `
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="15" y1="9" x2="9" y2="15"></line>
          <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
        <p style="color: #dc3545;">${message}</p>
      `;
    }
  }

  // 设置画布
  setupCanvas() {
    this.canvas = document.getElementById('preview-canvas');
    this.ctx = this.canvas.getContext('2d');
    
    // 设置画布尺寸
    this.canvas.width = 1080;
    this.canvas.height = 1080;
  }

  // 初始化卡片生成器
  initCardGenerator() {
    if (window.CardGenerator) {
      this.cardGenerator = new window.CardGenerator(this.canvas, this.ctx);
    }
  }

  // 设置事件监听
  setupEventListeners() {
    // 关闭按钮
    document.getElementById('close-btn').addEventListener('click', () => {
      this.close();
    });

    // ESC键关闭
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.close();
      }
    });

    // 提示词输入
    document.getElementById('prompt-input').addEventListener('input', (e) => {
      if (this.cardData) {
        this.cardData.prompt = e.target.value;
        this.updatePreview();
      }
    });

    // 上传参考图
    document.getElementById('upload-ref-btn').addEventListener('click', () => {
      document.getElementById('ref-image-input').click();
    });

    document.getElementById('ref-image-input').addEventListener('change', (e) => {
      this.handleImageUpload(e.target.files);
    });

    // 模板切换
    document.querySelectorAll('.template-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.switchTemplate(btn.dataset.template);
      });
    });

    // 复制按钮
    document.getElementById('copy-btn').addEventListener('click', () => {
      this.copyCard();
    });

    // 下载按钮
    document.getElementById('download-btn').addEventListener('click', () => {
      this.downloadCard();
    });
  }

  // 监听数据
  listenForData() {
    console.log('[Chimer Share] Setting up data listener...');
    
    window.addEventListener('message', (event) => {
      console.log('[Chimer Share] Received message:', event.data);
      
      if (event.data && event.data.type === 'INIT_PREVIEW') {
        console.log('[Chimer Share] Loading preview data:', event.data.data);
        this.loadData(event.data.data);
      }
    });
    
    // 向父窗口发送就绪信号
    setTimeout(() => {
      console.log('[Chimer Share] Sending ready signal to parent...');
      window.parent.postMessage({
        type: 'PREVIEW_READY'
      }, '*');
    }, 100);
  }

  // 加载数据
  loadData(data) {
    this.cardData = data;
    console.log('Loading card data:', data);

    // 填充提示词
    if (data.prompt) {
      document.getElementById('prompt-input').value = data.prompt;
    }

    // 加载参考图片
    if (data.referenceImages && data.referenceImages.length > 0) {
      this.loadReferenceImages(data.referenceImages);
    }

    // 加载生成的图片
    if (data.images && data.images.length > 0) {
      this.loadGeneratedImages(data.images);
    }

    // 如果是智能提取的数据，隐藏编辑区，直接显示卡片
    if (data.isSmartExtracted || data.isFallback) {
      this.showQuickShareMode();
    }

    // 生成预览
    this.updatePreview();
  }

  // 快速分享模式 - 隐藏编辑面板，突出分享操作
  showQuickShareMode() {
    const editorPanel = document.querySelector('.editor-panel');
    const previewPanel = document.querySelector('.preview-panel');
    
    if (editorPanel && previewPanel) {
      // 隐藏编辑面板
      editorPanel.style.display = 'none';
      
      // 预览面板占满
      previewPanel.style.width = '100%';
      
      // 添加编辑按钮
      this.addEditButton();
      
      // 突出操作按钮
      const actionButtons = document.querySelector('.action-buttons');
      if (actionButtons) {
        actionButtons.style.marginTop = '32px';
        
        // 添加成功提示
        const tip = document.createElement('div');
        tip.className = 'quick-tip';
        tip.innerHTML = '✨ 卡片已智能生成，可直接分享或点击编辑按钮进行调整';
        tip.style.cssText = `
          background: rgba(102, 126, 234, 0.1);
          color: #667eea;
          padding: 12px 16px;
          border-radius: 8px;
          font-size: 14px;
          text-align: center;
          margin-bottom: 20px;
          border: 1px solid rgba(102, 126, 234, 0.2);
        `;
        actionButtons.parentNode.insertBefore(tip, actionButtons);
      }
    }
  }

  // 添加编辑按钮
  addEditButton() {
    const toolbar = document.querySelector('.toolbar');
    if (!toolbar) return;
    
    const editBtn = document.createElement('button');
    editBtn.id = 'edit-btn';
    editBtn.className = 'icon-btn';
    editBtn.title = '编辑卡片';
    editBtn.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
      </svg>
    `;
    
    editBtn.addEventListener('click', () => {
      this.showEditMode();
    });
    
    // 插入到关闭按钮之前
    const closeBtn = document.getElementById('close-btn');
    toolbar.insertBefore(editBtn, closeBtn);
  }

  // 显示编辑模式
  showEditMode() {
    const editorPanel = document.querySelector('.editor-panel');
    const previewPanel = document.querySelector('.preview-panel');
    const editBtn = document.getElementById('edit-btn');
    const quickTip = document.querySelector('.quick-tip');
    
    // 恢复原始布局
    if (editorPanel) editorPanel.style.display = 'block';
    if (previewPanel) previewPanel.style.width = '';
    if (editBtn) editBtn.remove();
    if (quickTip) quickTip.remove();
    
    // 重置操作按钮样式
    const actionButtons = document.querySelector('.action-buttons');
    if (actionButtons) {
      actionButtons.style.marginTop = '24px';
    }
  }

  // 加载参考图片
  loadReferenceImages(images) {
    const container = document.getElementById('reference-images');
    container.innerHTML = '';

    images.forEach((img, index) => {
      const item = this.createImageItem(img.src, 'reference', index);
      container.appendChild(item);
    });
  }

  // 加载生成的图片
  loadGeneratedImages(images) {
    const container = document.getElementById('generated-images');
    container.innerHTML = '';

    images.forEach((img, index) => {
      const item = this.createImageItem(img.src, 'generated', index);
      container.appendChild(item);
    });
  }

  // 创建图片项
  createImageItem(src, type, index) {
    const item = document.createElement('div');
    item.className = 'image-item';
    
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.innerHTML = '×';
    removeBtn.onclick = () => this.removeImage(type, index);
    
    item.appendChild(img);
    item.appendChild(removeBtn);
    
    return item;
  }

  // 移除图片
  removeImage(type, index) {
    if (type === 'reference') {
      this.cardData.referenceImages.splice(index, 1);
      this.loadReferenceImages(this.cardData.referenceImages);
    } else {
      this.cardData.images.splice(index, 1);
      this.loadGeneratedImages(this.cardData.images);
    }
    this.updatePreview();
  }

  // 处理图片上传
  handleImageUpload(files) {
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (!this.cardData.referenceImages) {
          this.cardData.referenceImages = [];
        }
        this.cardData.referenceImages.push({
          src: e.target.result,
          alt: file.name
        });
        this.loadReferenceImages(this.cardData.referenceImages);
        this.updatePreview();
      };
      reader.readAsDataURL(file);
    });
  }

  // 切换模板
  switchTemplate(templateName) {
    this.currentTemplate = templateName;
    
    // 更新按钮状态
    document.querySelectorAll('.template-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.template === templateName);
    });
    
    // 更新预览
    this.updatePreview();
  }

  // 更新预览
  async updatePreview() {
    if (!this.cardData || !this.cardGenerator) return;

    // 隐藏占位符
    document.getElementById('preview-placeholder').style.display = 'none';
    
    // 智能选择模板
    const smartTemplate = this.selectSmartTemplate();
    
    // 生成卡片
    await this.cardGenerator.generateCard(this.cardData, smartTemplate);
  }

  // 智能选择模板
  selectSmartTemplate() {
    // 如果有2张参考图，使用Gemini双参考图模板
    if (this.cardData.referenceImages && this.cardData.referenceImages.length === 2) {
      console.log('[Chimer Share] Using geminiDualRef template for 2 reference images');
      return 'geminiDualRef';
    }
    
    // 否则使用当前选择的模板
    return this.currentTemplate;
  }

  // 复制卡片
  async copyCard() {
    try {
      // 转换canvas为blob
      const blob = await new Promise(resolve => {
        this.canvas.toBlob(resolve, 'image/png');
      });

      // 复制到剪贴板
      const item = new ClipboardItem({ 'image/png': blob });
      await navigator.clipboard.write([item]);
      
      this.showToast('卡片已复制到剪贴板');
      
      // 通知父窗口
      window.parent.postMessage({
        type: 'PREVIEW_ACTION',
        action: 'copy',
        data: this.canvas.toDataURL('image/png')
      }, '*');
    } catch (error) {
      console.error('Failed to copy card:', error);
      this.showToast('复制失败，请重试');
    }
  }

  // 下载卡片
  downloadCard() {
    const dataUrl = this.canvas.toDataURL('image/png');
    
    // 创建下载链接
    const link = document.createElement('a');
    link.download = `ai-share-card-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    
    this.showToast('卡片已下载');
    
    // 通知父窗口
    window.parent.postMessage({
      type: 'PREVIEW_ACTION',
      action: 'download',
      data: dataUrl
    }, '*');
  }

  // 显示提示
  showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
      toast.classList.remove('show');
    }, 2000);
  }

  // 关闭预览
  close() {
    window.parent.postMessage({
      type: 'PREVIEW_ACTION',
      action: 'close'
    }, '*');
  }
}

// 卡片生成器类
class CardGenerator {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this.templates = window.CardTemplates || {};
  }

  // 生成卡片
  async generateCard(data, templateName) {
    const template = this.templates[templateName] || this.templates.minimal;
    
    // 清空画布
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // 应用模板
    await template.render(this.ctx, this.canvas, data);
  }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
  const controller = new PreviewController();
  controller.init();
});