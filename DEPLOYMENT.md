# GitHub 安全上传与 Vercel 部署

## 上传前检查

当前项目根目录的 `.gitignore` 会排除所有本地环境文件（仅保留安全的 `.env.example`）、本地数据库及其 WAL/SHM 文件、数据导出和备份、日志、测试输出、构建缓存、IDE/系统文件和本地证书。`.vercelignore` 为 Vercel CLI 上传提供额外保护。

首次提交前执行：

```powershell
git init
git status --ignored
git add .
git status --short
```

在最后一个命令的输出中，不应出现 `.env.local`、`data/`、任何数据库或备份、日志、`.next/`、`.vercel/`、`node_modules/` 或 `*.tsbuildinfo`。确认后再提交和推送。

不要通过聊天、Issue、PR、构建日志或截图传递任何环境变量的真实值。不要使用会把密钥写入 shell 历史的命令行参数。

## 如果敏感文件已被 Git 跟踪

本目录整理时尚未初始化 Git，因此当前没有本地暂存区或历史需要清理。如果以后发现敏感文件已被跟踪，先立即在 Turso、DeepSeek 和应用侧吊销或轮换相关凭据；仅删除文件或重写历史不能使已泄露凭据重新安全。

只从下一次提交移除文件、但保留本地副本：

```powershell
git rm --cached --ignore-unmatch .env.local
git rm -r --cached --ignore-unmatch data
git add .gitignore
git commit -m "Remove local secrets and data from tracking"
```

如果文件已经进入历史或推送到远端，应在轮换凭据后使用 `git filter-repo` 按实际路径重写所有分支和标签，再协调所有协作者重新克隆并强制推送。示例仅适用于确实泄露了这两个路径的情况：

```powershell
git filter-repo --path .env.local --path data --invert-paths --force
git push --force --all
git push --force --tags
```

重写前应建立不含敏感内容的安全备份，并按实际泄露路径调整命令；不要机械执行示例。

## Vercel 环境变量

在 Vercel 项目 Settings → Environment Variables 中，为 Production（以及需要联网测试的 Preview）配置以下服务端变量：

```env
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
SESSION_SECRET=
DEEPSEEK_API_KEY=
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
ALLOW_LOCAL_DATA_MIGRATION=false
```

这些变量都不应添加 `NEXT_PUBLIC_` 前缀。环境变量变更只对之后的新部署生效，因此修改后需要重新部署。

`INITIAL_NAME_ME`、`INITIAL_NAME_PARTNER`、`INITIAL_PASSWORD_ME` 和 `INITIAL_PASSWORD_PARTNER` 只用于一次性运行 `npm run db:seed`，不要配置为 Vercel 的长期运行时变量。初始化完成后，从本地 `.env.local` 删除初始密码；账户后续密码存储在 Turso 的 bcrypt 哈希中。

`ALLOW_LOCAL_DATA_MIGRATION` 应保持 `false`。只有确实要导入旧版浏览器数据时才短暂启用，完成后立即改回 `false` 并重新部署。

## 数据库初始化与部署顺序

数据库迁移和固定账户初始化不会在应用启动或 Vercel 构建期间自动执行，避免 Preview/Production 构建意外修改同一个数据库。首次生产部署前，在受信任的本机使用目标 Turso 凭据执行：

```powershell
npm ci
npm run db:migrate
npm run db:seed
npm run db:verify
npm run lint
npm run typecheck
npm run build
```

随后把 GitHub 仓库导入 Vercel。Framework Preset 使用 Next.js；Install Command、Build Command 和 Output Directory 保持 Vercel 自动检测值即可，不需要 `vercel.json`。部署后进行以下冒烟检查：两个账户分别登录、读取各自数据、创建/分享一条测试事项、调用一次 AI、退出并重新登录。测试结束后删除测试内容。

Preview 环境不要直接连接生产 Turso 数据库；如需完整 Preview 测试，应使用独立数据库、独立 `SESSION_SECRET`，并根据成本和数据隔离要求使用独立 DeepSeek 配置。
