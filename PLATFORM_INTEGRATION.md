# Chimer Share 平台集成文档

## 已支持的AI生图平台

### 第一批平台（已完成）

1. **ChatGPT/DALL-E 3**
   - URL: chatgpt.com, chat.openai.com
   - 检测器: detector.js
   - 功能: 自动检测DALL-E生成的图片，提取提示词

2. **Google Gemini**
   - URL: gemini.google.com, bard.google.com
   - 检测器: gemini-detector.js
   - 功能: 支持所有URL格式，智能识别生成内容

3. **Claude.ai**
   - URL: claude.ai
   - 检测器: claude-detector.js
   - 功能: 支持Artifacts中的SVG图表、Canvas内容提取

4. **Bing Create (DALL-E 3)**
   - URL: bing.com/images/create
   - 检测器: bing-detector.js
   - 功能: 自动获取高清版本，支持多变体

5. **Midjourney Web**
   - URL: midjourney.com
   - 检测器: midjourney-detector.js
   - 功能: 支持参数解析，Job ID提取，Discord CDN图片处理

6. **Ideogram.ai**
   - URL: ideogram.ai
   - 检测器: ideogram-detector.js
   - 功能: 支持4变体生成，风格和模型信息提取

## 技术架构

### 基类设计
- `base-detector.js`: 所有平台检测器的父类
- 提供通用功能：内容检测、DOM监听、按钮注入、图片处理

### 平台检测流程
1. URL匹配 → 平台识别
2. 加载对应检测器
3. 初始化DOM监听
4. 智能内容提取
5. 原生UI集成

### 卡片模板优化
- 参考图和生成图高度统一
- 宽度根据原始比例自适应
- 支持最多4张图片并排显示

## 测试指南

### Chrome扩展加载
```bash
1. 打开 chrome://extensions/
2. 开启"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择 chimer-share 文件夹
5. 刷新目标网站页面
```

### 各平台测试要点

#### ChatGPT
- 访问 https://chatgpt.com
- 使用DALL-E 3生成图片
- 检查悬浮按钮和右键菜单

#### Claude.ai
- 访问 https://claude.ai
- 生成SVG图表或设计
- 测试Artifacts内容提取

#### Bing Create
- 访问 https://www.bing.com/images/create
- 输入提示词生成图片
- 验证高清图片获取

#### Midjourney
- 访问 https://midjourney.com
- 查看生成的图片
- 测试参数过滤功能

#### Ideogram
- 访问 https://ideogram.ai
- 生成带文字的图片
- 检查变体识别

## 常见问题

### 图片无法加载
- 检查host_permissions配置
- 确认CDN域名已添加
- 查看Console错误日志

### 检测器未初始化
- 确认content_scripts加载顺序
- 检查平台URL匹配规则
- 验证检测器文件引入

### 分享按钮不显示
- 检查DOM选择器是否正确
- 确认容器position设置
- 查看z-index层级问题

## 后续开发计划

### 第二批平台
- Leonardo.ai
- Stable Diffusion WebUI
- Playground AI
- 文心一格

### 功能增强
- 批量图片导出
- 历史记录管理
- 云端同步
- 更多卡片模板

## 调试技巧

1. **开启详细日志**
   - Console中过滤"[Chimer Share]"
   - 查看各阶段执行状态

2. **DOM检查**
   - 使用Elements面板
   - 搜索"chimer-share"相关类名
   - 检查注入的按钮元素

3. **网络请求**
   - Network面板查看图片加载
   - 确认CORS处理正确

4. **消息传递**
   - 使用chrome.runtime.sendMessage测试
   - 检查background script日志

## 贡献指南

欢迎添加新平台支持！

1. 继承BaseDetector类
2. 实现必要的抽象方法
3. 添加平台特定的逻辑
4. 更新manifest.json权限
5. 在main.js中注册检测器
6. 提交Pull Request

---

*最后更新: 2024*