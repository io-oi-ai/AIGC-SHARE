// 卡片模板系统
(function() {
  'use strict';
  
  // 确保在正确的上下文中定义
  const CardTemplates = {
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
        // 使用圆角裁剪
        ctx.save();
        this.roundedRect(ctx, currentX, y, item.width, item.height, 12);
        ctx.clip();
        
        // 绘制图片（保持原始比例）
        ctx.drawImage(item.img, currentX, y, item.width, item.height);
        ctx.restore();
        
        // 绘制圆角边框
        ctx.strokeStyle = '#e0e0e0';
        ctx.lineWidth = 1;
        this.roundedRect(ctx, currentX, y, item.width, item.height, 12);
        ctx.stroke();
        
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
      
      // 使用圆角裁剪
      ctx.save();
      this.roundedRect(ctx, imgX, y, width, height, 12);
      ctx.clip();
      
      // 绘制图片
      ctx.drawImage(img, imgX, y, width, height);
      ctx.restore();
      
      // 重置阴影
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      
      // 绘制圆角边框
      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 1;
      this.roundedRect(ctx, imgX, y, width, height, 12);
      ctx.stroke();
      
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
    },
    
    // 创建圆角矩形路径
    roundedRect(ctx, x, y, width, height, radius) {
      ctx.beginPath();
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
        
        // 使用圆角裁剪
        ctx.save();
        this.roundedRect(ctx, currentX, y, item.width, item.height, 12);
        ctx.clip();
        
        // 绘制图片（保持原始比例）
        ctx.drawImage(item.img, currentX, y, item.width, item.height);
        ctx.restore();
        
        // 绘制圆角边框
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        this.roundedRect(ctx, currentX, y, item.width, item.height, 12);
        ctx.stroke();
        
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
      
      // 使用圆角裁剪
      ctx.save();
      this.roundedRect(ctx, imgX, y, width, height, 12);
      ctx.clip();
      
      // 绘制图片
      ctx.drawImage(img, imgX, y, width, height);
      ctx.restore();
      
      // 外框
      ctx.strokeStyle = '#667eea';
      ctx.lineWidth = 3;
      this.roundedRect(ctx, imgX - 5, y - 5, width + 10, height + 10, 12);
      ctx.stroke();
      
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
    },
    
    // 创建圆角矩形路径
    roundedRect: function(ctx, x, y, width, height, radius) {
      ctx.beginPath();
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
  },
  
  // Gemini双参考图模板
  geminiDualRef: {
    async render(ctx, canvas, data) {
      const width = 1200;
      const height = 675;
      canvas.width = width;
      canvas.height = height;
      
      // 背景
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      
      // 边框
      ctx.strokeStyle = '#AF94FE';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, 0, width, height);
      
      // 主容器布局 (19px padding from border)
      const mainX = 19;
      const mainY = 25;
      const mainWidth = 1162;
      const mainHeight = 625;
      
      // 左侧内容区域 (383px width)
      await this.drawLeftContent(ctx, mainX, mainY, 383, mainHeight, data);
      
      // 右侧图片区域 (679px width, gap 100px)
      const rightX = mainX + 383 + 100;
      await this.drawRightImages(ctx, rightX, mainY, 679, mainHeight, data);
    },
    
    // 绘制左侧内容
    async drawLeftContent(ctx, x, y, width, height, data) {
      // Gemini logo区域 (40px height)
      await this.drawGeminiHeader(ctx, x, y, width);
      
      // 提示词卡片区域 (473px height, gap 26px from header)
      const promptY = y + 40 + 26;
      await this.drawPromptCard(ctx, x, promptY, width, 473, data);
      
      // 底部品牌标识 (固定在底部，134px width, 31px height)
      const brandY = y + height - 31;
      const brandX = x + (width - 134) / 2; // 居中
      await this.drawBrandTag(ctx, brandX, brandY);
    },
    
    // 绘制Gemini头部
    async drawGeminiHeader(ctx, x, y, width) {
      // Logo容器 (40px x 40px)
      const logoSize = 40;
      const logoX = x;
      const logoY = y;
      
      // Logo背景
      ctx.fillStyle = '#F8F9FA';
      ctx.fillRect(logoX, logoY, logoSize, logoSize);
      
      // Gemini图标 (32px x 32px，4px padding)
      const iconSize = 32;
      const iconX = logoX + 4;
      const iconY = logoY + 4;
      
      // 绘制Gemini渐变图标
      const gradient = ctx.createLinearGradient(iconX, iconY, iconX + iconSize, iconY + iconSize);
      gradient.addColorStop(0, '#217BFE');
      gradient.addColorStop(0.3, '#078EFB');
      gradient.addColorStop(0.6, '#A190FF');
      gradient.addColorStop(1, '#BD99FE');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(iconX, iconY, iconSize, iconSize);
      
      // Google Gemini文字 (17px gap from logo)
      const textX = logoX + logoSize + 17;
      const textY = logoY + 29; // 垂直居中
      
      ctx.fillStyle = '#000000';
      ctx.font = '600 24px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Google Gemini', textX, textY);
    },
    
    // 绘制提示词卡片
    async drawPromptCard(ctx, x, y, width, height, data) {
      // 卡片背景
      ctx.fillStyle = '#F8F9FA';
      ctx.fillRect(x, y, width, height);
      
      // 内容区域 (10px padding)
      const contentX = x + 10;
      const contentY = y + 10;
      const contentWidth = width - 20;
      const contentHeight = height - 20;
      
      // Prompt标题
      ctx.fillStyle = '#000000';
      ctx.font = '600 16px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Prompt：', contentX, contentY + 21);
      
      // 提示词内容 (6px gap from title)
      const promptY = contentY + 21 + 6;
      const promptText = data.prompt || 'No prompt available';
      
      ctx.fillStyle = '#000000';
      ctx.font = '400 16px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
      
      // 文本换行处理
      const lines = this.wrapTextAdvanced(ctx, promptText, contentWidth, 16);
      const maxLines = Math.floor((contentHeight - 27) / 19); // 每行19px高度
      
      lines.slice(0, maxLines).forEach((line, index) => {
        ctx.fillText(line, contentX, promptY + index * 19);
      });
    },
    
    // 绘制品牌标签
    async drawBrandTag(ctx, x, y) {
      const tagWidth = 134;
      const tagHeight = 31;
      
      // 背景
      ctx.fillStyle = '#F8F9FA';
      ctx.fillRect(x, y, tagWidth, tagHeight);
      
      // 边框
      ctx.strokeStyle = '#BD99FE';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, tagWidth, tagHeight);
      
      // 文字
      const textY = y + tagHeight / 2 + 6; // 垂直居中
      ctx.fillStyle = '#000000';
      ctx.font = '600 16px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('creamoda.ai', x + tagWidth / 2, textY);
    },
    
    // 绘制右侧图片区域
    async drawRightImages(ctx, x, y, width, height, data) {
      // 参考图区域：左侧双图 (213px width, 4px gap between images)
      const refWidth = 213;
      const refGap = 4;
      const singleRefHeight = (height - refGap) / 2; // 每张参考图的高度
      
      await this.drawReferenceImages(ctx, x, y, refWidth, singleRefHeight, refGap, data);
      
      // 箭头 (32px width, 11px height, 在参考图区域右侧)
      const arrowX = x + refWidth + 20;
      const arrowY = y + height / 2 - 5.5; // 垂直居中
      this.drawArrow(ctx, arrowX, arrowY);
      
      // 生成图区域：右侧大图 (426px width)
      const genX = arrowX + 32 + 20; // 箭头后20px间距
      const genWidth = 426;
      
      await this.drawGeneratedImage(ctx, genX, y, genWidth, height, data);
    },
    
    // 绘制参考图片
    async drawReferenceImages(ctx, x, y, width, singleHeight, gap, data) {
      const refImages = data.referenceImages || [];
      
      console.log('[Chimer Share] Drawing reference images:', refImages.length);
      
      // 第一张参考图
      if (refImages.length > 0) {
        console.log('[Chimer Share] Drawing first reference image');
        await this.drawReferenceImageFrame(ctx, x, y, width, singleHeight, refImages[0], '参考图1');
      } else {
        this.drawPlaceholder(ctx, x, y, width, singleHeight, '参考图1');
      }
      
      // 第二张参考图
      const secondY = y + singleHeight + gap;
      if (refImages.length > 1) {
        console.log('[Chimer Share] Drawing second reference image');
        await this.drawReferenceImageFrame(ctx, x, secondY, width, singleHeight, refImages[1], '参考图2');
      } else {
        this.drawPlaceholder(ctx, x, secondY, width, singleHeight, '参考图2');
      }
    },
    
    // 绘制单个参考图框架
    async drawReferenceImageFrame(ctx, x, y, width, height, imageData, label) {
      try {
        const img = await this.loadImage(imageData.src);
        
        // 使用圆角裁剪
        ctx.save();
        this.roundedRect(ctx, x, y, width, height, 12);
        ctx.clip();
        
        // 绘制图片 (cover模式，保持比例填充)
        this.drawImageCover(ctx, img, x, y, width, height);
        ctx.restore();
        
        // 绘制圆角边框
        ctx.strokeStyle = '#E0E0E0';
        ctx.lineWidth = 1;
        this.roundedRect(ctx, x, y, width, height, 12);
        ctx.stroke();
        
      } catch (error) {
        console.warn('Failed to load reference image:', error);
        this.drawPlaceholder(ctx, x, y, width, height, label);
      }
    },
    
    // 绘制生成图片 - 保持与参考图相同高度
    async drawGeneratedImage(ctx, x, y, width, height, data) {
      const genImages = data.images || data.generatedImages || [];
      
      if (genImages.length > 0) {
        try {
          const img = await this.loadImage(genImages[0].src);
          
          // 使用圆角裁剪
          ctx.save();
          this.roundedRect(ctx, x, y, width, height, 12);
          ctx.clip();
          
          // 使用cover模式保持与参考图一致的显示方式
          this.drawImageCover(ctx, img, x, y, width, height);
          ctx.restore();
          
          // 绘制圆角边框
          ctx.strokeStyle = '#E0E0E0';
          ctx.lineWidth = 1;
          this.roundedRect(ctx, x, y, width, height, 12);
          ctx.stroke();
          
        } catch (error) {
          console.warn('Failed to load generated image:', error);
          this.drawPlaceholder(ctx, x, y, width, height, '生成图');
        }
      } else {
        this.drawPlaceholder(ctx, x, y, width, height, '生成图');
      }
    },
    
    // 创建圆角矩形路径
    roundedRect(ctx, x, y, width, height, radius) {
      ctx.beginPath();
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
    },
    
    // 绘制箭头
    drawArrow(ctx, x, y) {
      ctx.fillStyle = '#666666';
      ctx.beginPath();
      ctx.moveTo(x, y + 5.5);
      ctx.lineTo(x + 25, y + 5.5);
      ctx.lineTo(x + 20, y);
      ctx.lineTo(x + 32, y + 5.5);
      ctx.lineTo(x + 20, y + 11);
      ctx.lineTo(x + 25, y + 5.5);
      ctx.fill();
    },
    
    // 绘制占位符
    drawPlaceholder(ctx, x, y, width, height, text) {
      // 使用圆角裁剪
      ctx.save();
      this.roundedRect(ctx, x, y, width, height, 12);
      ctx.clip();
      
      // 背景
      ctx.fillStyle = '#D9D9D9';
      ctx.fillRect(x, y, width, height);
      
      // 文字
      ctx.fillStyle = '#666666';
      ctx.font = '400 24px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, x + width / 2, y + height / 2 + 8);
      
      ctx.restore();
      
      // 绘制圆角边框
      ctx.strokeStyle = '#E0E0E0';
      ctx.lineWidth = 1;
      this.roundedRect(ctx, x, y, width, height, 12);
      ctx.stroke();
    },
    
    // 高级文本换行
    wrapTextAdvanced(ctx, text, maxWidth, fontSize) {
      const words = text.split(/\s+/);
      const lines = [];
      let currentLine = '';
      
      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const testLine = currentLine + (currentLine ? ' ' : '') + word;
        const metrics = ctx.measureText(testLine);
        
        if (metrics.width <= maxWidth || !currentLine) {
          currentLine = testLine;
        } else {
          if (currentLine) {
            lines.push(currentLine);
            currentLine = word;
          } else {
            lines.push(word);
            currentLine = '';
          }
        }
      }
      
      if (currentLine) {
        lines.push(currentLine);
      }
      
      return lines;
    },
    
    // 工具函数
    loadImage(src) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
    },
    
    drawImageCover(ctx, img, x, y, width, height) {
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
const TemplateEngine = {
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
      images: [],  // 保持与模板一致的命名
      generatedImages: []
    };
    
    // 处理生成的图片数据
    if (data.images && Array.isArray(data.images)) {
      processed.images = data.images.map(img => ({
        src: img.src,
        alt: img.alt || '',
        width: img.width || 0,
        height: img.height || 0
      }));
      processed.generatedImages = processed.images; // 同时保留两个名称
    }
    
    // 处理参考图片数据
    if (data.referenceImages && Array.isArray(data.referenceImages)) {
      processed.referenceImages = data.referenceImages.map(img => ({
        src: img.src,
        alt: img.alt || '',
        width: img.width || 0,
        height: img.height || 0
      }));
    }
    
    console.log('[TemplateEngine] Processed data:', {
      referenceImages: processed.referenceImages.length,
      generatedImages: processed.images.length
    });
    
    return processed;
  }
};

  // 导出到全局window对象
  if (typeof window !== 'undefined') {
    window.CardTemplates = CardTemplates;
    window.TemplateEngine = TemplateEngine;
    console.log('[Templates] Templates system loaded successfully');
  }
  
  // 同时支持Chrome扩展的不同上下文
  if (typeof globalThis !== 'undefined') {
    globalThis.CardTemplates = CardTemplates;
    globalThis.TemplateEngine = TemplateEngine;
  }
})();