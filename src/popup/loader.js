// 预览页面脚本加载器
console.log('[Chimer Share] Preview page loading...');

// 动态加载资源以确保路径正确
function loadScript(src, callback) {
  const script = document.createElement('script');
  script.onload = callback;
  script.onerror = () => {
    console.error('[Chimer Share] Failed to load script:', src);
    // 尝试相对路径
    const altScript = document.createElement('script');
    altScript.src = src.replace('../', './');
    altScript.onload = callback;
    altScript.onerror = () => console.error('[Chimer Share] Alt path failed:', altScript.src);
    document.head.appendChild(altScript);
  };
  script.src = src;
  document.head.appendChild(script);
}

// 按顺序加载脚本
loadScript('../libs/html2canvas.min.js', () => {
  console.log('[Chimer Share] html2canvas loaded');
  loadScript('../templates/templates.js', () => {
    console.log('[Chimer Share] Templates loaded');
    loadScript('preview.js', () => {
      console.log('[Chimer Share] Preview.js loaded');
    });
  });
});