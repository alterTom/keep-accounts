---
name: keep-accounts-helper
description: Use when working in the keep-accounts project on bookkeeping features, account data modeling, transaction entry, expense categorization, reconciliation, reports, Electron/Vite UI changes, or project-specific code review and implementation tasks.
---

# Keep Accounts Helper

用于当前 `keep-accounts` 项目的记账、账户管理、交易流水、分类统计、报表展示和桌面端应用开发任务。

## 工作原则

- 优先理解现有代码结构，再做最小范围修改。
- 保持账务数据准确性，不随意改变金额、日期、币种、账户、分类等核心字段含义。
- 对涉及数据迁移、批量改写、删除记录、重置状态的操作，先说明风险并等待用户确认。
- UI 改动保持当前项目风格一致，避免引入不必要的新依赖。
- 若需求不明确，先基于现有产品语义做合理假设，并在结果中说明假设。

## 项目开发流程

1. 先查看 `package.json`、`src/`、`electron/` 和相关组件，确认技术栈与入口。
2. 定位与任务最相关的文件，避免大范围重构。
3. 修改时优先修复根因，不做表面补丁。
4. 涉及金额计算时，避免浮点误差；优先使用整数分、字符串 decimal 或项目已有金额工具。
5. 涉及日期时，明确区分交易日期、创建时间、更新时间和本地时区。
6. 完成后运行与改动相关的测试、类型检查或构建命令；若无法运行，说明原因。

## 账务语义约定

- `account` 表示资金账户，例如现金、银行卡、支付宝、微信、信用卡等。
- `transaction` 表示一条收支或转账流水。
- `category` 表示收入或支出分类。
- `transfer` 不应被重复计入收入或支出统计，除非用户明确要求。
- 退款、冲正、撤销等记录应保留可追溯关系，而不是直接覆盖原始流水。
- 报表统计应明确时间范围、账户范围、分类范围和是否包含转账。

## 实现偏好

- TypeScript 类型要尽量表达业务约束，避免使用宽泛的 `any`。
- React 组件保持小而清晰，业务计算逻辑优先抽到工具函数或状态层。
- Electron 主进程和渲染进程职责分离；文件系统、系统 API、数据库访问等能力不要直接暴露给 UI。
- 本地持久化逻辑要考虑备份、兼容旧数据和异常恢复。
- 表单输入要校验金额、日期、账户、分类和必填项。
- 对用户可见的错误信息使用中文，技术细节可记录在日志中。

## 交付要求

- 简要说明改了什么、为什么这样改。
- 列出关键文件路径。
- 说明已运行的验证命令和结果。
- 如果存在未覆盖的风险或后续建议，单独列出。
