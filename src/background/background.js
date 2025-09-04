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
  }
  
  sendResponse({ success: true });
  return true;
});