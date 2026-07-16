# 我们之间 · Between Us

仅服务两位固定用户的三方 AI 沟通应用。前端使用 Next.js App Router、TypeScript、Tailwind CSS 和 shadcn/ui 风格组件；生产数据使用 Turso（libSQL），服务端 Route Handlers 通过 `@libsql/client` 访问。认证继续使用数据库会话和 bcrypt 密码哈希。

AI 能力通过服务端 Provider 接口接入 DeepSeek，密钥只在服务器读取。

## Turso 配置

复制 `.env.example` 为 `.env.local`：

```bash
Copy-Item .env.example .env.local
```

在 `.env.local` 中填写真实的 `TURSO_DATABASE_URL`、`TURSO_AUTH_TOKEN`、随机 `SESSION_SECRET`，以及两个账户的强初始密码。`.env.local` 已被 `.gitignore` 忽略，不应提交。

数据库 URL 和 Token 只在带有 `server-only` 边界的 `src/server/db.ts` 及 Node.js 数据库脚本中读取。变量没有 `NEXT_PUBLIC_` 前缀，也不会通过 API 响应发送给浏览器。

## 建表与固定账户初始化

先创建现有数据表和索引，再初始化两个固定账户：

```bash
npm run db:migrate
npm run db:seed
```

迁移 SQL 位于 `migrations/001_initial.sql`，可重复执行。`db:seed` 要求两个初始密码非空且不是示例占位符，不限制字符或长度。完整密码会先经 SHA-256 处理，再使用 bcrypt（cost 12）哈希，避免 bcrypt 的 72 字节截断问题；旧版 bcrypt 密码仍可正常验证。脚本只补齐缺失账户，不覆盖已存在账户的名称或密码。

如果需要把项目原有的本地 SQLite 数据完整导入 Turso，请先建表，再运行：

```bash
npm run db:import-local -- data/between-us.sqlite
```

导入脚本保留原表结构、主键、密码哈希和业务 JSON；遇到相同主键时以本地 SQLite 数据更新 Turso。执行前应先备份已有 Turso 数据。

## 连接验证

```bash
npm run db:verify
```

命令会实际连接配置的数据库，检查 7 张现有业务表是否均可访问，并报告两个固定账户的存在数量；不会输出 URL、Token、密码哈希或业务内容。

## 开发与生产运行

```bash
npm install
npm run dev
```

访问 `http://localhost:3000`。生产运行：

```bash
npm run build
npm start
```

生产环境必须在部署平台的服务端环境变量中配置 Turso 连接信息与随机 `SESSION_SECRET`，并通过 HTTPS 访问，以便会话 Cookie 同时具备可靠签名与 `Secure` 属性。应用启动不会自动建表或写入默认账户，部署时应显式执行迁移和账户初始化命令。

## 本地数据迁移

旧版 localStorage 数据不会继续作为运行数据源。每个账户首次真实登录时，前端会把该账户作为作者创建的事项和共同记录提交到一次性迁移接口。服务器会再次校验作者身份，并为每个账户记录迁移完成标记。

旧数据迁移默认关闭。只有在确实需要导入旧版数据时，才临时设置 `ALLOW_LOCAL_DATA_MIGRATION=true`；完成后应重新关闭。迁移后所有刷新、退出和重新登录均从 Turso 读取。

## AI 配置

在 `.env.local` 或部署平台的服务端环境变量中填写 `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL` 和 `DEEPSEEK_MODEL`。密钥只由服务端 Route Handler 读取，不会进入浏览器包、数据库或应用日志。

聊天正文使用自然语言请求，侧栏摘要由独立的结构化请求生成。双方结束沟通时，AI 会基于双方实际发言起草共同结论；只有两个账户都确认后，才会写入共同记录。

## 主要后端结构

- `src/server/db.ts`：Turso 客户端和统一异步 SQL 访问层。
- `src/server/auth.ts`：密码验证、HttpOnly 会话、改名和改密码。
- `src/server/data.ts`：数据访问、服务端权限、DTO 脱敏和旧 localStorage 数据迁移。
- `migrations/001_initial.sql`：与原 SQLite 一致的数据表及索引。
- `scripts/`：建表、固定账户初始化、本地 SQLite 导入和连接验证脚本。
- `src/server/ai/provider.ts`：创建服务端 AI Provider。
- `src/app/api/*`：现有页面共用的服务端接口。

## 权限规则

- 私密草稿和未开放的 AI 对话只返回给作者。
- 对方只能获取已经分享的事项；未授权原文在服务端 DTO 中被清空。
- 三方 AI 对话只有在作者明确开放整个沟通室后才向对方返回消息。
- 每次数据库写入都会重新检查当前服务端会话和事项权限。
- 用户资料接口只能修改当前会话对应账户。
- 密码哈希和完整会话令牌不会返回客户端，也不会写入应用日志。

## 质量检查

```bash
npm run lint
npm run typecheck
npm run build
```

## GitHub 与 Vercel

上传和部署前请按 [DEPLOYMENT.md](./DEPLOYMENT.md) 完成敏感文件复核、环境变量配置、数据库初始化与部署后冒烟检查。项目不需要自定义 `vercel.json`；Vercel 可直接识别当前 Next.js 配置。
