// 简化版AI分享模板
console.log('[SimpleTemplate] Loading...');

try {
  window.SimpleTemplate = {
    // 生成完整的卡片
    async generateCard(data) {
      console.log('[SimpleTemplate] Starting card generation with data:', data);
      
      // 检查html2canvas是否可用
      if (typeof html2canvas === 'undefined') {
        console.error('[SimpleTemplate] html2canvas not available');
        throw new Error('html2canvas未加载，无法生成卡片');
      }
      
      // 创建画布
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 600;
      const ctx = canvas.getContext('2d');
      
      // 绘制背景
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // 绘制标题
      ctx.fillStyle = '#333333';
      ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🤖 AI 创作分享', canvas.width / 2, 60);
      
      let currentY = 120;
      
      // 绘制提示词
      if (data.prompt) {
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(40, currentY - 20, canvas.width - 80, 80);
        
        ctx.fillStyle = '#666666';
        ctx.font = '14px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('✨ 创作提示:', 60, currentY);
        
        ctx.fillStyle = '#333333';
        ctx.font = '16px -apple-system, BlinkMacSystemFont, sans-serif';
        
        // 简单的文本换行
        const words = data.prompt.split(' ');
        let line = '';
        const maxWidth = canvas.width - 120;
        currentY += 25;
        
        for (let n = 0; n < words.length && currentY < 180; n++) {
          const testLine = line + words[n] + ' ';
          const metrics = ctx.measureText(testLine);
          const testWidth = metrics.width;
          
          if (testWidth > maxWidth && n > 0) {
            ctx.fillText(line, 60, currentY);
            line = words[n] + ' ';
            currentY += 20;
          } else {
            line = testLine;
          }
        }
        ctx.fillText(line, 60, currentY);
        currentY += 40;
      }
      
      // 绘制图片
      if (data.images && data.images.length > 0) {
        ctx.fillStyle = '#666666';
        ctx.font = '14px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('🎨 生成结果:', 60, currentY);
        currentY += 30;
        
        try {
          // 加载并绘制第一张图片
          const firstImage = data.images[0];
          if (firstImage && firstImage.src) {
            const img = await this.loadImage(firstImage.src);
            if (img) {
              // 计算图片显示尺寸
              const maxImgWidth = 300;
              const maxImgHeight = 200;
              let imgWidth = img.width;
              let imgHeight = img.height;
              
              if (imgWidth > maxImgWidth) {
                imgHeight = (imgHeight * maxImgWidth) / imgWidth;
                imgWidth = maxImgWidth;
              }
              if (imgHeight > maxImgHeight) {
                imgWidth = (imgWidth * maxImgHeight) / imgHeight;
                imgHeight = maxImgHeight;
              }
              
              const imgX = (canvas.width - imgWidth) / 2;
              ctx.drawImage(img, imgX, currentY, imgWidth, imgHeight);
              currentY += imgHeight + 20;
            }
          }
        } catch (error) {
          console.log('[SimpleTemplate] Error loading image:', error);
        }
      }
      
      // 绘制底部信息
      const bottomY = canvas.height - 40;
      ctx.fillStyle = '#999999';
      ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      
      const platformText = data.platform === 'gemini' ? 'Google Gemini' : 
                          data.platform === 'chatgpt' ? 'ChatGPT' : 'AI Platform';
      ctx.fillText(`Powered by ${platformText}`, 60, bottomY);
      
      ctx.textAlign = 'right';
      const date = new Date(data.timestamp || Date.now());
      const dateStr = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
      ctx.fillText(dateStr, canvas.width - 60, bottomY);
      
      console.log('[SimpleTemplate] Canvas generated successfully:', canvas.width, 'x', canvas.height);
      return canvas;
    },
    
    // 加载图片
    loadImage(src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
        
        // 超时处理
        setTimeout(() => resolve(null), 5000);
      });
    }
  };

  // 导出到全局
  window.TemplateEngine = window.SimpleTemplate;
  
  // 多重确保赋值成功
  if (!window.TemplateEngine) {
    window.TemplateEngine = window.SimpleTemplate;
  }
  
  console.log('[SimpleTemplate] Loaded successfully');
  console.log('  - window.SimpleTemplate available:', !!window.SimpleTemplate);
  console.log('  - window.TemplateEngine available:', !!window.TemplateEngine);
  console.log('  - TemplateEngine === SimpleTemplate:', window.TemplateEngine === window.SimpleTemplate);

} catch (error) {
  console.error('[SimpleTemplate] Error loading template:', error);
}