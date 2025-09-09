// 卡片模板系统

window.CardTemplates = {
  // 简约风模板
  minimal: {
    async render(ctx, canvas, data) {
      const width = canvas.width;
      const height = canvas.height;
      const padding = 60;
      
      // 背景
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      
      // 顶部标题
      ctx.fillStyle = '#333333';
      ctx.font = 'bold 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎨 AI创作分享', width / 2, padding + 30);
      
      let currentY = padding + 80;
      
      // 参考图片区域
      if (data.referenceImages && data.referenceImages.length > 0) {
        currentY = await this.drawImageGrid(
          ctx, 
          data.referenceImages, 
          padding, 
          currentY, 
          width - padding * 2,
          200,
          '参考图片'
        );
        currentY += 30;
      }
      
      // 提示词区域
      if (data.prompt) {
        ctx.fillStyle = '#f8f8fa';
        ctx.fillRect(padding, currentY, width - padding * 2, 120);
        
        ctx.fillStyle = '#666666';
        ctx.font = '14px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('提示词:', padding + 20, currentY + 25);
        
        ctx.fillStyle = '#333333';
        ctx.font = '16px -apple-system, BlinkMacSystemFont, sans-serif';
        const promptLines = this.wrapText(data.prompt, width - padding * 2 - 40);
        promptLines.slice(0, 3).forEach((line, index) => {
          ctx.fillText(line, padding + 20, currentY + 50 + index * 24);
        });
        
        currentY += 140;
      }
      
      // 生成的图片
      if (data.images && data.images.length > 0) {
        const mainImageHeight = Math.min(400, height - currentY - padding - 60);
        currentY = await this.drawMainImage(
          ctx,
          data.images[0],
          padding,
          currentY,
          width - padding * 2,
          mainImageHeight
        );
        currentY += 20;
      }
      
      // 底部信息
      this.drawFooter(ctx, width, height, data.timestamp, data.platform);
    },
    
    // 绘制图片网格 - 保持高度一致，宽度自适应
    async drawImageGrid(ctx, images, x, y, maxWidth, maxHeight, label) {
      if (label) {
        ctx.fillStyle = '#666666';
        ctx.font = '14px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(label + ':', x, y);
        y += 25;
      }
      
      const gap = 10;
      const targetHeight = maxHeight; // 固定高度
      let currentX = x;
      let totalWidth = 0;
      const imagesToDraw = [];
      
      // 预加载图片并计算布局
      for (let i = 0; i < Math.min(4, images.length); i++) {
        const img = await this.loadImage(images[i].src);
        const aspectRatio = img.width / img.height;
        const width = targetHeight * aspectRatio; // 根据固定高度计算宽度
        
        imagesToDraw.push({
          img: img,
          width: width,
          height: targetHeight
        });
        
        totalWidth += width + (i > 0 ? gap : 0);
      }
      
      // 如果总宽度超过最大宽度，按比例缩放
      if (totalWidth > maxWidth) {
        const scale = maxWidth / totalWidth;
        imagesToDraw.forEach(item => {
          item.width *= scale;
          item.height *= scale;
        });
      }
      
      // 绘制图片
      const finalHeight = imagesToDraw[0]?.height || targetHeight;
      imagesToDraw.forEach((item, index) => {
        // 绘制图片边框
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        ctx.strokeRect(currentX, y, item.width, item.height);
        
        // 绘制图片（保持原始比例）
        ctx.drawImage(item.img, currentX, y, item.width, item.height);
        
        currentX += item.width + gap;
      });
      
      return y + finalHeight;
    },
    
    // 绘制主图
    async drawMainImage(ctx, imageData, x, y, maxWidth, maxHeight) {
      const img = await this.loadImage(imageData.src);
      
      // 计算图片显示尺寸
      const scale = Math.min(maxWidth / img.width, maxHeight / img.height);
      const width = img.width * scale;
      const height = img.height * scale;
      const imgX = x + (maxWidth - width) / 2;
      
      // 绘制阴影
      ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 10;
      
      // 绘制图片
      ctx.drawImage(img, imgX, y, width, height);
      
      // 重置阴影
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      
      return y + height;
    },
    
    // 绘制页脚
    drawFooter(ctx, width, height, timestamp, platform) {
      const footerY = height - 40;
      
      // 分隔线
      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(60, footerY - 20);
      ctx.lineTo(width - 60, footerY - 20);
      ctx.stroke();
      
      // 创建信息
      ctx.fillStyle = '#999999';
      ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      
      const platformText = platform === 'gemini' ? 'Google Gemini' : 'ChatGPT';
      ctx.fillText(`Created with ${platformText}`, 60, footerY);
      
      // 日期
      ctx.textAlign = 'right';
      const date = new Date(timestamp || Date.now());
      const dateStr = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
      ctx.fillText(dateStr, width - 60, footerY);
    },
    
    // 工具函数：加载图片
    loadImage(src) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
    },
    
    // 工具函数：文本换行
    wrapText(text, maxWidth) {
      const words = text.split(' ');
      const lines = [];
      let currentLine = '';
      
      words.forEach(word => {
        const testLine = currentLine + word + ' ';
        if (testLine.length > maxWidth / 10) { // 粗略估算
          lines.push(currentLine.trim());
          currentLine = word + ' ';
        } else {
          currentLine = testLine;
        }
      });
      
      if (currentLine) {
        lines.push(currentLine.trim());
      }
      
      return lines;
    },
    
    // 工具函数：Cover方式绘制图片
    drawImageCover(ctx, img, x, y, width, height) {
      const scale = Math.max(width / img.width, height / img.height);
      const scaledWidth = img.width * scale;
      const scaledHeight = img.height * scale;
      const sx = (scaledWidth - width) / 2 / scale;
      const sy = (scaledHeight - height) / 2 / scale;
      const sWidth = width / scale;
      const sHeight = height / scale;
      
      ctx.drawImage(img, sx, sy, sWidth, sHeight, x, y, width, height);
    }
  },
  
  // 科技风模板
  tech: {
    async render(ctx, canvas, data) {
      const width = canvas.width;
      const height = canvas.height;
      const padding = 60;
      
      // 渐变背景
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, '#667eea');
      gradient.addColorStop(1, '#764ba2');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);
      
      // 半透明白色卡片背景
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(padding, padding, width - padding * 2, height - padding * 2);
      
      // 顶部装饰条
      const decorGradient = ctx.createLinearGradient(padding, padding, width - padding, padding);
      decorGradient.addColorStop(0, '#667eea');
      decorGradient.addColorStop(1, '#764ba2');
      ctx.fillStyle = decorGradient;
      ctx.fillRect(padding, padding, width - padding * 2, 4);
      
      // 标题
      ctx.fillStyle = '#333333';
      ctx.font = 'bold 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AI CREATION', width / 2, padding + 50);
      
      let currentY = padding + 90;
      
      // 参考图片
      if (data.referenceImages && data.referenceImages.length > 0) {
        currentY = await this.drawTechImageGrid(
          ctx,
          data.referenceImages,
          padding + 40,
          currentY,
          width - padding * 2 - 80,
          180
        );
        currentY += 30;
      }
      
      // 提示词卡片
      if (data.prompt) {
        // 卡片背景
        ctx.fillStyle = 'rgba(102, 126, 234, 0.08)';
        ctx.fillRect(padding + 40, currentY, width - padding * 2 - 80, 100);
        
        // 左侧装饰条
        ctx.fillStyle = '#667eea';
        ctx.fillRect(padding + 40, currentY, 4, 100);
        
        // 提示词文本
        ctx.fillStyle = '#333333';
        ctx.font = '15px -apple-system, BlinkMacSystemFont, sans-serif';
        const promptLines = this.wrapText(data.prompt, width - padding * 2 - 120);
        promptLines.slice(0, 3).forEach((line, index) => {
          ctx.fillText(line, padding + 60, currentY + 30 + index * 24);
        });
        
        currentY += 120;
      }
      
      // 生成的图片
      if (data.images && data.images.length > 0) {
        const mainImageHeight = Math.min(380, height - currentY - padding - 80);
        currentY = await this.drawTechMainImage(
          ctx,
          data.images[0],
          padding + 40,
          currentY,
          width - padding * 2 - 80,
          mainImageHeight
        );
        currentY += 20;
      }
      
      // 底部信息
      this.drawTechFooter(ctx, width, height, padding, data.timestamp, data.platform);
    },
    
    // 科技风图片网格 - 保持高度一致，宽度自适应
    async drawTechImageGrid(ctx, images, x, y, maxWidth, maxHeight) {
      const gap = 15;
      const targetHeight = maxHeight; // 固定高度
      let currentX = x;
      let totalWidth = 0;
      const imagesToDraw = [];
      
      // 预加载图片并计算布局
      for (let i = 0; i < Math.min(4, images.length); i++) {
        const img = await this.loadImage(images[i].src);
        const aspectRatio = img.width / img.height;
        const width = targetHeight * aspectRatio; // 根据固定高度计算宽度
        
        imagesToDraw.push({
          img: img,
          width: width,
          height: targetHeight
        });
        
        totalWidth += width + (i > 0 ? gap : 0);
      }
      
      // 如果总宽度超过最大宽度，按比例缩放
      if (totalWidth > maxWidth) {
        const scale = maxWidth / totalWidth;
        imagesToDraw.forEach(item => {
          item.width *= scale;
          item.height *= scale;
        });
      }
      
      // 绘制图片
      const finalHeight = imagesToDraw[0]?.height || targetHeight;
      imagesToDraw.forEach((item, index) => {
        // 图片边框和阴影
        ctx.shadowColor = 'rgba(102, 126, 234, 0.3)';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        ctx.strokeRect(currentX, y, item.width, item.height);
        
        // 绘制图片（保持原始比例）
        ctx.drawImage(item.img, currentX + 2, y + 2, item.width - 4, item.height - 4);
        
        // 重置阴影
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        
        currentX += item.width + gap;
      });
      
      return y + finalHeight;
    },
    
    // 科技风主图
    async drawTechMainImage(ctx, imageData, x, y, maxWidth, maxHeight) {
      const img = await this.loadImage(imageData.src);
      
      // 计算尺寸
      const scale = Math.min(maxWidth / img.width, maxHeight / img.height);
      const width = img.width * scale;
      const height = img.height * scale;
      const imgX = x + (maxWidth - width) / 2;
      
      // 外框
      ctx.strokeStyle = '#667eea';
      ctx.lineWidth = 3;
      ctx.strokeRect(imgX - 5, y - 5, width + 10, height + 10);
      
      // 绘制图片
      ctx.drawImage(img, imgX, y, width, height);
      
      return y + height;
    },
    
    // 科技风页脚
    drawTechFooter(ctx, width, height, padding, timestamp, platform) {
      const footerY = height - padding - 20;
      
      // Logo区域背景
      ctx.fillStyle = 'rgba(102, 126, 234, 0.1)';
      ctx.fillRect(padding + 40, footerY - 15, width - padding * 2 - 80, 30);
      
      // 信息
      ctx.fillStyle = '#667eea';
      ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      
      const platformText = platform === 'gemini' ? 'GOOGLE GEMINI' : 'CHATGPT';
      ctx.fillText(`POWERED BY ${platformText}`, padding + 50, footerY);
      
      // 日期
      ctx.textAlign = 'right';
      const date = new Date(timestamp || Date.now());
      const dateStr = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
      ctx.fillText(dateStr, width - padding - 50, footerY);
    },
    
    // 工具函数（复制from minimal）
    loadImage: function(src) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
    },
    
    wrapText: function(text, maxWidth, lineHeight = 24) {
      const words = text.split(' ');
      const lines = [];
      let currentLine = words[0] || '';
      
      for (let i = 1; i < words.length; i++) {
        const word = words[i];
        const width = (currentLine + ' ' + word).length * 10; // 粗略计算
        if (width < maxWidth) {
          currentLine += ' ' + word;
        } else {
          lines.push(currentLine);
          currentLine = word;
        }
      }
      lines.push(currentLine);
      return lines;
    },
    
    drawImageCover: function(ctx, img, x, y, width, height) {
      const imgRatio = img.width / img.height;
      const boxRatio = width / height;
      
      let drawWidth, drawHeight, drawX, drawY;
      
      if (imgRatio > boxRatio) {
        drawHeight = height;
        drawWidth = drawHeight * imgRatio;
        drawX = x + (width - drawWidth) / 2;
        drawY = y;
      } else {
        drawWidth = width;
        drawHeight = drawWidth / imgRatio;
        drawX = x;
        drawY = y + (height - drawHeight) / 2;
      }
      
      ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
    }
  }
};

// 模板引擎类 - 用于直接生成卡片
window.TemplateEngine = {
  // 生成卡片
  async generateCard(options) {
    const { template = 'minimal', data } = options;
    
    try {
      // 创建画布
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 800;
      const ctx = canvas.getContext('2d');
      
      // 获取模板
      const templateObj = window.CardTemplates[template];
      if (!templateObj) {
        throw new Error(`Template '${template}' not found`);
      }
      
      // 处理数据格式，兼容不同的数据结构
      const processedData = this.processData(data);
      
      // 渲染模板
      await templateObj.render(ctx, canvas, processedData);
      
      return canvas;
      
    } catch (error) {
      console.error('[TemplateEngine] Generation failed:', error);
      throw error;
    }
  },
  
  // 处理数据格式
  processData(data) {
    // 确保数据格式正确
    const processed = {
      prompt: data.prompt || '',
      platform: data.platform || 'unknown',
      timestamp: data.timestamp || Date.now(),
      referenceImages: [],
      generatedImages: []
    };
    
    // 处理图片数据
    if (data.images && Array.isArray(data.images)) {
      // 如果有分类的图片数据
      processed.generatedImages = data.images.map(img => ({
        src: img.src,
        alt: img.alt || '',
        width: img.width || 0,
        height: img.height || 0
      }));
    }
    
    if (data.referenceImages && Array.isArray(data.referenceImages)) {
      processed.referenceImages = data.referenceImages.map(img => ({
        src: img.src,
        alt: img.alt || '',
        width: img.width || 0,
        height: img.height || 0
      }));
    }
    
    return processed;
  }
};