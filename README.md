# Chimer Share - AI生图分享卡片Chrome扩展

一键生成精美的AI生图分享卡片，展示你的创作过程和成果。

## 功能特点

### 已实现 (MVP)
- ✅ ChatGPT/DALL-E页面内容自动识别
- ✅ Google Gemini页面内容识别和支持（支持所有URL格式）
- ✅ 多平台智能检测和适配
- ✅ 悬浮按钮和右键菜单触发
- ✅ 原生UI集成（在平台原生按钮旁添加分享按钮）
- ✅ 智能内容解析（自动过滤"ChatGPT说"等噪音）
- ✅ 文本选择和图片选择支持
- ✅ 智能图片分类（参考图 vs 生成图）
- ✅ 一键智能生成分享卡
- ✅ 快速分享模式（减少编辑步骤）
- ✅ 卡片实时预览
- ✅ 简约风和科技风两种模板
- ✅ 提示词编辑功能
- ✅ 参考图片上传和管理
- ✅ PNG格式导出和复制到剪贴板
- ✅ 平台信息动态显示
- ✅ 完整的错误处理和调试日志

### 待开发
- 🔄 Midjourney支持
- 🔄 Claude支持
- 🔄 更多卡片模板
- 🔄 自定义配色和字体
- 🔄 多尺寸导出(Instagram/Twitter等)
- 🔄 团队Logo水印

## 安装方法

1. **下载代码**
   ```bash
   git clone [repository-url]
   cd chimer-share
   ```

2. **生成图标**
   - 打开 `icons/create-icons.html` 在浏览器中
   - 自动下载3个尺寸的图标
   - 将下载的图标文件移动到 `icons/` 目录

3. **加载扩展**
   - 打开Chrome浏览器
   - 访问 `chrome://extensions/`
   - 开启"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择 `chimer-share` 文件夹

## 使用方法

### 基本操作
1. **悬浮按钮**: 鼠标悬停在AI生成的图片上，点击出现的分享按钮
2. **右键菜单**: 右键点击图片，选择"生成分享卡片"
3. **文本选择**: 选中文本和图片后，点击出现的分享按钮
4. **快捷键**: 选中内容后按 `Ctrl+Shift+S`

### 编辑功能
- **修改提示词**: 在预览窗口左侧编辑提示词内容
- **上传参考图**: 点击"上传参考图"添加新的参考图片
- **切换模板**: 选择简约风或科技风模板
- **删除图片**: 悬停在图片上点击×删除

### 导出选项
- **复制图片**: 将卡片复制到剪贴板，可直接粘贴到其他应用
- **下载卡片**: 下载为PNG格式图片文件

## 项目结构

```
chimer-share/
├── manifest.json           # Chrome扩展配置
├── src/
│   ├── background/         # 后台服务
│   ├── content/           # 内容脚本
│   │   ├── detector.js    # ChatGPT页面检测
│   │   ├── gemini-detector.js # Gemini页面检测
│   │   ├── floating-button.js # 悬浮按钮
│   │   ├── selector.js    # 选区处理  
│   │   ├── native-integration.js # 原生UI集成
│   │   └── main.js        # 主入口 + 多平台适配
│   ├── popup/             # 预览窗口
│   │   ├── preview.html   # 预览页面
│   │   ├── preview.js     # 预览逻辑
│   │   └── preview.css    # 预览样式
│   ├── templates/         # 卡片模板
│   │   └── templates.js   # 模板渲染 + 平台适配
│   ├── utils/            # 工具函数
│   └── libs/             # 第三方库
├── icons/                # 扩展图标
└── README.md            # 说明文档
```

## 技术栈

- **核心**: 原生JavaScript (无框架依赖)
- **扩展**: Chrome Extension Manifest V3
- **图像处理**: html2canvas
- **样式**: 原生CSS with Flexbox/Grid

## 开发计划

### Phase 1: MVP (已完成) ✅
- 基础框架搭建
- ChatGPT内容识别
- Google Gemini内容识别
- 多平台适配系统
- 悬浮按钮交互
- 预览窗口UI
- 卡片生成引擎
- 两种基础模板
- 导出功能

### Phase 2: 优化
- 性能优化
- 错误处理完善
- 加载状态优化
- 更多模板选项

### Phase 3: 平台扩展
- Midjourney支持
- Claude支持
- Stable Diffusion支持

### Phase 4: 高级功能
- 自定义模板编辑器
- 批量导出
- 云端同步
- 团队协作功能

## 注意事项

- 扩展需要访问ChatGPT和Gemini网站的权限
- 首次使用可能需要刷新页面
- 确保浏览器允许剪贴板操作
- 大图片可能需要较长处理时间
- 不同平台的DOM结构可能发生变化，若无法识别请反馈

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！

## 联系方式

如有问题或建议，请提交Issue。