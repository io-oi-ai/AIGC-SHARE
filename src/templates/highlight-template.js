// 基于 HighlightShare 设计的 AI 生图分享模板
window.HighlightTemplate = {
  // 生成卡片HTML
  generateCardHTML(data) {
    const { prompt, images = [], platform = 'unknown', timestamp } = data;
    const platformText = platform === 'gemini' ? 'Google Gemini' : 
                        platform === 'chatgpt' ? 'ChatGPT' : 'AI Platform';
    const date = new Date(timestamp || Date.now());
    const dateStr = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
    
    return `
      <div class="highlight-card" data-theme="light">
        <!-- 头部信息 -->
        <div class="card-header">
          <div class="platform-info">
            <div class="platform-icon">🤖</div>
            <div class="platform-details">
              <div class="platform-name">${platformText}</div>
              <div class="generation-date">${dateStr}</div>
            </div>
          </div>
          <div class="ai-badge">AI 创作</div>
        </div>
        
        <!-- 内容区 -->
        <div class="card-content">
          ${prompt ? `
            <div class="prompt-section">
              <div class="section-label">✨ 创作提示</div>
              <div class="prompt-text">${this.escapeHtml(prompt)}</div>
            </div>
          ` : ''}
          
          ${images.length > 0 ? `
            <div class="images-section">
              <div class="section-label">🎨 生成结果</div>
              <div class="images-grid">
                ${images.map(img => `
                  <div class="image-item">
                    <img src="${img.src}" alt="${this.escapeHtml(img.alt || '')}" crossorigin="anonymous">
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </div>
        
        <!-- 底部标识 -->
        <div class="card-footer">
          <div class="powered-by">
            <span class="chimer-logo">⚡</span>
            <span>Powered by Chimer Share</span>
          </div>
          <div class="theme-toggle" onclick="this.parentElement.parentElement.setAttribute('data-theme', this.parentElement.parentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light')">
            🌙
          </div>
        </div>
      </div>
    `;
  },
  
  // 生成CSS样式
  generateCardCSS() {
    return `
      <style>
        .highlight-card {
          width: 600px;
          max-width: 90vw;
          background: #ffffff;
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.1);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
          overflow: hidden;
          transition: all 0.3s ease;
        }
        
        .highlight-card[data-theme="dark"] {
          background: #2c2c2c;
          color: #ffffff;
        }
        
        .card-header {
          padding: 20px 24px 16px;
          border-bottom: 1px solid #f0f0f0;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .highlight-card[data-theme="dark"] .card-header {
          border-bottom-color: #404040;
        }
        
        .platform-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .platform-icon {
          width: 40px;
          height: 40px;
          border-radius: 8px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
        }
        
        .platform-name {
          font-weight: 600;
          font-size: 16px;
          color: #333;
          margin-bottom: 2px;
        }
        
        .highlight-card[data-theme="dark"] .platform-name {
          color: #ffffff;
        }
        
        .generation-date {
          font-size: 12px;
          color: #666;
        }
        
        .highlight-card[data-theme="dark"] .generation-date {
          color: #999;
        }
        
        .ai-badge {
          padding: 6px 12px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 500;
        }
        
        .card-content {
          padding: 20px 24px;
        }
        
        .prompt-section, .images-section {
          margin-bottom: 20px;
        }
        
        .prompt-section:last-child, .images-section:last-child {
          margin-bottom: 0;
        }
        
        .section-label {
          font-size: 13px;
          font-weight: 600;
          color: #666;
          margin-bottom: 12px;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        
        .highlight-card[data-theme="dark"] .section-label {
          color: #999;
        }
        
        .prompt-text {
          font-size: 15px;
          line-height: 1.6;
          color: #333;
          background: #f8f9fa;
          padding: 16px;
          border-radius: 8px;
          word-break: break-word;
          white-space: pre-wrap;
        }
        
        .highlight-card[data-theme="dark"] .prompt-text {
          color: #ffffff;
          background: #3c3c3c;
        }
        
        .images-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 12px;
        }
        
        .image-item {
          position: relative;
          border-radius: 8px;
          overflow: hidden;
          background: #f0f0f0;
        }
        
        .image-item img {
          width: 100%;
          height: auto;
          display: block;
          border-radius: 8px;
        }
        
        .card-footer {
          padding: 16px 24px;
          border-top: 1px solid #f0f0f0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          background: #fafafa;
        }
        
        .highlight-card[data-theme="dark"] .card-footer {
          border-top-color: #404040;
          background: #353535;
        }
        
        .powered-by {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #666;
        }
        
        .highlight-card[data-theme="dark"] .powered-by {
          color: #999;
        }
        
        .chimer-logo {
          font-size: 14px;
        }
        
        .theme-toggle {
          cursor: pointer;
          padding: 8px;
          border-radius: 6px;
          transition: background 0.2s;
          user-select: none;
        }
        
        .theme-toggle:hover {
          background: rgba(0,0,0,0.1);
        }
        
        .highlight-card[data-theme="dark"] .theme-toggle:hover {
          background: rgba(255,255,255,0.1);
        }
        
        /* 响应式设计 */
        @media (max-width: 640px) {
          .highlight-card {
            width: 95vw;
          }
          
          .card-header, .card-content, .card-footer {
            padding-left: 16px;
            padding-right: 16px;
          }
          
          .images-grid {
            grid-template-columns: 1fr;
          }
        }
      </style>
    `;
  },
  
  // HTML转义
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },
  
  // 生成完整的卡片
  async generateCard(data) {
    console.log('[HighlightTemplate] Starting card generation with data:', data);
    
    // 检查html2canvas是否可用
    if (typeof html2canvas === 'undefined') {
      console.error('[HighlightTemplate] html2canvas not available');
      throw new Error('html2canvas未加载，无法生成卡片');
    }
    
    const html = this.generateCardHTML(data);
    const css = this.generateCardCSS();
    
    // 创建一个临时容器
    const container = document.createElement('div');
    container.innerHTML = css + html;
    container.style.cssText = `
      position: fixed;
      top: -9999px;
      left: -9999px;
      z-index: -1;
      background: transparent;
    `;
    
    document.body.appendChild(container);
    
    try {
      // 等待一下确保DOM渲染
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // 等待图片加载
      const images = container.querySelectorAll('img');
      if (images.length > 0) {
        console.log('[HighlightTemplate] Loading', images.length, 'images...');
        await Promise.all(Array.from(images).map(img => this.loadImage(img.src)));
      }
      
      // 使用 html2canvas 生成图片
      console.log('[HighlightTemplate] Generating canvas...');
      const canvas = await html2canvas(container.querySelector('.highlight-card'), {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
        allowTaint: false,
        width: 600,
        logging: false
      });
      
      console.log('[HighlightTemplate] Canvas generated successfully:', canvas.width, 'x', canvas.height);
      return canvas;
    } catch (error) {
      console.error('[HighlightTemplate] Error generating canvas:', error);
      throw error;
    } finally {
      // 清理临时容器
      document.body.removeChild(container);
    }
  },
  
  // 加载图片
  loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null); // 图片加载失败时也继续
      img.src = src;
    });
  }
};

// 导出到全局
window.TemplateEngine = window.HighlightTemplate;