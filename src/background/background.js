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
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "ai-share-card") {
    console.log('[Chimer Share] Context menu clicked:', info);
    
    chrome.tabs.sendMessage(tab.id, {
      action: "generate-card",
      type: info.selectionText ? "selection" : "image",
      data: {
        selectionText: info.selectionText,
        srcUrl: info.srcUrl,
        pageUrl: info.pageUrl,
        frameUrl: info.frameUrl
      }
    }).then(response => {
      console.log('[Chimer Share] Message sent successfully:', response);
    }).catch(error => {
      console.error('[Chimer Share] Failed to send message:', error);
    });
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
          console.error('[Chimer Share] Failed to fetch image:', error);
          sendResponse({ success: false, error: error.message });
        });
      return true; // 保持消息通道开放以进行异步响应
  }
  
  sendResponse({ success: true });
  return true;

// 通过background script获取图片数据
async function fetchImageAsDataUrl(imageUrl) {
  try {
    console.log('[Chimer Share] Background fetching image:', imageUrl);
    
    // 使用fetch API获取图片
    const response = await fetch(imageUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://gemini.google.com/',
        'Sec-Fetch-Dest': 'image',
        'Sec-Fetch-Mode': 'no-cors',
        'Sec-Fetch-Site': 'cross-site'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    // 获取图片blob
    const blob = await response.blob();
    
    // 转换为data URL
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        console.log('[Chimer Share] Successfully converted image to data URL');
        resolve(reader.result);
      };
      reader.onerror = () => {
        reject(new Error('Failed to convert blob to data URL'));
      };
      reader.readAsDataURL(blob);
    });
    
  } catch (error) {
    console.error('[Chimer Share] Error fetching image:', error);
    throw error;
  }
}
});