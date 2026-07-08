# Keep Accounts 记账 App

这是一个面向 Windows 的个人记账 App，首版 MVP 采用以下已确认技术方案：

- 桌面框架：Electron
- 前端界面：React
- 本地数据库：SQLite
- 项目脚手架：Vite + React + Electron Builder
- 包管理器：npm
- UI 组件：Ant Design
- 首版导出格式：CSV
- 首版打包方式：Portable EXE 便携版

## 开发命令

安装依赖：

```bash
npm install
```

运行测试：

```bash
npm test
```

构建项目：

```bash
npm run build
```

启动开发环境：

```bash
npm run dev
```

打包 Windows 便携版：

```bash
npm run dist
```

## 项目规范

- 后续所有项目文档统一使用中文编写。
- 任何新的技术决策都必须先列出可选方案，解释优缺点，并等待用户确认后再实施。

