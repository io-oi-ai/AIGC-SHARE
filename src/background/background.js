// Background service worker for Chimer Share extension

// 创建右键菜单
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "ai-share-card",
    title: "生成分享卡片",
    contexts: ["image", "selection"]
  });
});

// 处理右键菜单点击
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "ai-share-card") {
    console.log('[AI Art Share Card] Context menu clicked:', info);
    
    try {
      // 检查tab是否有效
      if (!tab || !tab.id) {
        console.error('[AI Art Share Card] Invalid tab:', tab);
        return;
      }
      
      // 先检查content script是否已加载
      const response = await chrome.tabs.sendMessage(tab.id, {
        action: "ping"
      }).catch(() => null);
      
      if (!response) {
        // 如果content script未加载，先注入
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: [
            'src/libs/html2canvas.min.js',
            'src/utils/dom-helper.js',
            'src/content/base-detector.js',
            'src/content/detector.js',
            'src/content/gemini-detector.js',
            'src/content/claude-detector.js',
            'src/content/bing-detector.js',
            'src/content/midjourney-detector.js',
            'src/content/ideogram-detector.js',
            'src/content/main.js'
          ]
        });
        
        // 等待一下让脚本初始化
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      // 发送消息
      const result = await chrome.tabs.sendMessage(tab.id, {
        action: "generate-card",
        type: info.selectionText ? "selection" : "image",
        data: {
          selectionText: info.selectionText,
          srcUrl: info.srcUrl,
          pageUrl: info.pageUrl,
          frameUrl: info.frameUrl
        }
      });
      
      console.log('[AI Art Share Card] Message sent successfully:', result);
      
    } catch (error) {
      console.error('[AI Art Share Card] Failed to send message:', error);
      
      // 显示错误通知
      chrome.notifications?.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'AI Art Share Card',
        message: 'Failed to generate share card. Please try again.'
      });
    }
  }
});

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case "open-preview":
      // 处理打开预览窗口的请求
      chrome.tabs.sendMessage(sender.tab.id, {
        action: "show-preview",
        data: request.data
      });
      break;
      
    case "download-image":
      // 处理下载图片的请求
      chrome.downloads.download({
        url: request.url,
        filename: request.filename || "ai-share-card.png",
        saveAs: true
      });
      break;
      
    case "log":
      // 调试日志
      console.log("[Chimer Share]", request.message, request.data);
      break;
      
    case "fetch-image":
      // 获取图片数据，绕过CORS
      fetchImageAsDataUrl(request.url)
        .then(dataUrl => {
          sendResponse({ success: true, dataUrl: dataUrl });
        })
        .catch(error => {
          console.error('[AI Art Share Card] Failed to fetch image:', error);
          // 尝试直接返回原URL作为fallback
          sendResponse({ success: true, dataUrl: request.url, fallback: true });
        });
      return true; // 保持消息通道开放以进行异步响应
  }
  
  sendResponse({ success: true });
  return true;
});

// 通过background script获取图片数据
async function fetchImageAsDataUrl(imageUrl) {
  console.log('[AI Art Share Card] Background fetching image:', imageUrl);
  
  // 如果是data URL，直接返回
  if (imageUrl.startsWith('data:')) {
    return imageUrl;
  }
  
  // 如果是blob URL，直接返回（无法跨域处理）
  if (imageUrl.startsWith('blob:')) {
    return imageUrl;
  }
  
  try {
    // 多种方式尝试获取图片
    const methods = [
      // 方法1: 标准fetch
      () => fetch(imageUrl, {
        method: 'GET',
        mode: 'cors',
        headers: {
          'Accept': 'image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
        }
      }),
      
      // 方法2: no-cors模式
      () => fetch(imageUrl, {
        method: 'GET',
        mode: 'no-cors'
      }),
      
      // 方法3: 带referer
      () => fetch(imageUrl, {
        method: 'GET',
        headers: {
          'Referer': getRefererForUrl(imageUrl),
          'Accept': 'image/*,*/*;q=0.8'
        }
      })
    ];
    
    let lastError;
    
    for (const fetchMethod of methods) {
      try {
        const response = await fetchMethod();
        
        if (!response.ok && response.status !== 0) {
          continue; // 尝试下一种方法
        }
        
        // 获取图片blob
        const blob = await response.blob();
        
        // 检查blob是否有效
        if (blob.size === 0) {
          continue;
        }
        
        // 转换为data URL
        const dataUrl = await blobToDataUrl(blob);
        console.log('[AI Art Share Card] Successfully converted image to data URL');
        return dataUrl;
        
      } catch (error) {
        lastError = error;
        console.warn('[AI Art Share Card] Fetch method failed:', error.message);
        continue;
      }
    }
    
    throw lastError || new Error('All fetch methods failed');
    
  } catch (error) {
    console.error('[AI Art Share Card] Error fetching image:', error);
    throw error;
  }
}

// 根据URL获取合适的Referer
function getRefererForUrl(url) {
  if (url.includes('gemini.google.com') || url.includes('googleusercontent.com')) {
    return 'https://gemini.google.com/';
  } else if (url.includes('openai.com') || url.includes('chatgpt.com')) {
    return 'https://chatgpt.com/';
  } else if (url.includes('claude.ai')) {
    return 'https://claude.ai/';
  } else if (url.includes('bing.com')) {
    return 'https://www.bing.com/';
  } else if (url.includes('midjourney.com') || url.includes('discord')) {
    return 'https://midjourney.com/';
  } else if (url.includes('ideogram.ai')) {
    return 'https://ideogram.ai/';
  }
  return url;
}

// Blob转DataURL的辅助函数
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to convert blob to data URL'));
    reader.readAsDataURL(blob);
  });
}