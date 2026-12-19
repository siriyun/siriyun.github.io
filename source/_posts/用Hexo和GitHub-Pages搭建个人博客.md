---
title: 用 Hexo 和 GitHub Pages 搭建个人博客
date: 2026-12-18 23:46:11
collection: 个人博客搭建记录
collection_order: 1
categories:
  - 技术教程
tags:
  - Hexo
  - GitHub Pages
  - GitHub Actions
  - Git
---

[本站](https://siriyun.github.io/)使用 Hexo 生成静态网页，采用 NexT 的 Gemini 布局。将 Markdown 文章推送到[源码仓库](https://github.com/siriyun/siriyun.github.io)的 `main` 分支后，GitHub Actions 自动构建站点，将 `public/` 目录发布到 GitHub Pages。

以下步骤适用于 Windows PowerShell，涵盖站点初始化、主题与搜索配置、合集导航和自动部署。

## 一、创建站点

在 GitHub 创建名为 `用户名.github.io` 的公开仓库。本站的用户名为 `siriyun`，对应的仓库名为 `siriyun.github.io`。新建仓库时跳过 README、许可证和 `.gitignore`，可避免本地和远程各自产生一次初始提交。

安装 Git 和 Node.js 24，打开 PowerShell，在项目的上级目录执行以下命令。

```powershell
node -v
npm -v
git --version
npm install -g hexo-cli
hexo init my-blog
Set-Location my-blog
npm install
npm install --save-exact hexo-theme-next@8.29.0
npm install "hexo-generator-searchdb@^1.5.0"
```

**已有博客源码时，跳过初始化和插件安装。** 进入包含 `package.json` 和 `package-lock.json` 的项目根目录，执行 `npm ci` 即可按锁文件安装依赖。本站当前使用 Hexo 8.1.2 和 NexT 8.29.0。

## 二、配置 NexT 主题和本地搜索

### 站点配置

编辑根目录的 [`_config.yml`](https://github.com/siriyun/siriyun.github.io/blob/main/_config.yml)。以下节选保留了本站的实际配置值。搭建其他站点时，替换站名、作者和网址，已有的同名字段直接修改。

```yaml
title: Siri's Blog
author: siriyun
language: zh-CN
timezone: Asia/Shanghai
url: https://siriyun.github.io
root: /
permalink: :year/:month/:day/:title/

index_generator:
  path: ''
  per_page: 4
  order_by: -date

per_page: 5
archive_generator:
  per_page: 12

theme: next

search:
  path: search.json
  field: all
```

`theme: next` 指定当前主题。首页按发布日期倒序排列，每页 4 篇，归档页每页 12 篇。文章地址包含发布日期和文件名，修改这两项可能导致原链接失效。

### 主题配置

在根目录创建 `_config.next.yml`，设置 Gemini 布局、深色模式和本地搜索。

```yaml
scheme: Gemini
darkmode: true
local_search:
  enable: true
  top_n_per_article: 1
```

搜索功能分两步完成。构建时，`hexo-generator-searchdb` 根据站点配置生成 `public/search.json`。访问页面时，NexT 根据 `local_search` 配置加载索引并展示结果。

### 分类页和标签页

新项目执行以下命令。已有对应文件时，直接修改文件头部。

```powershell
npx hexo new page categories
npx hexo new page tags
```

将 `source/categories/index.md` 的头部设为以下内容。

```yaml
---
title: 分类
type: categories
---
```

`source/tags/index.md` 使用对应的标签页类型。

```yaml
---
title: 标签
type: tags
---
```

归档页由 `hexo-generator-archive` 自动生成，无需创建 `source/archives/index.md`。

## 三、添加合集导航

本站把同一系列的文章按阅读顺序编排在[合集](/collections/)中。分类用于按主题查找文章，合集则可以指定先读哪一篇。

要在新项目中启用这项功能，从本站仓库复制以下文件到相同路径。

| 文件 | 作用 |
| --- | --- |
| [`scripts/collections.js`](https://github.com/siriyun/siriyun.github.io/blob/main/scripts/collections.js) | 生成合集首页和各合集目录，计算文章顺序 |
| [`source/_data/collection.njk`](https://github.com/siriyun/siriyun.github.io/blob/main/source/_data/collection.njk) | 在文末显示合集名称、阅读进度和下一篇链接 |
| [`source/_data/styles.styl`](https://github.com/siriyun/siriyun.github.io/blob/main/source/_data/styles.styl) | 设置合集卡片和文末导航样式 |
| [`scaffolds/post.md`](https://github.com/siriyun/siriyun.github.io/blob/main/scaffolds/post.md) | 在新文章模板中预留合集名称和序号 |

在 `_config.next.yml` 中添加导航菜单、样式和文末模板。已有同名配置时，合并对应字段。

```yaml
menu:
  home: / || fa fa-bell
  合集: /collections/ || fa fa-layer-group
  categories: /categories/ || fa fa-book
  tags: /tags/ || fa fa-flask
  archives: /archives/ || fa fa-archive
menu_settings:
  icons: true
  badges: true

custom_file_path:
  style: source/_data/styles.styl
  postBodyEnd: source/_data/collection.njk
```

本站的[完整主题配置](https://github.com/siriyun/siriyun.github.io/blob/main/_config.next.yml)还引用了 `source/_data/variables.styl`、`source/_data/footer.njk` 和头像文件 `source/images/profile/avatar.png`。复用整份配置时，需同时准备这些文件，并将 `social.GitHub`、`post_edit.url` 和 `github_banner.permalink` 改为目标账号和仓库的地址。

## 四、创建文章并验证构建

在项目根目录创建文章。

```powershell
npx hexo new "本地预览指南"
```

打开 `source/_posts/本地预览指南.md`，保留模板生成的日期，填写合集、顺序和标签，手动补充 `categories`。两行 `---` 之间是文章元数据（Front Matter），下方是正文。

```markdown
---
title: 本地预览指南
date: 2026-12-19 10:00:00
collection: Hexo 使用指南
collection_order: 1
categories:
  - 技术教程
tags:
  - Hexo
  - NexT
---

## 启动预览服务

在项目根目录执行 `npm run server`，打开 http://localhost:4000/ 查看首页。
```

`collection` 相同的文章归入同一合集，按 `collection_order` 从小到大排列。未填写序号的文章排在最后，同序号按发布时间从早到晚排列。独立文章可留空这两个字段。

执行 [`package.json`](https://github.com/siriyun/siriyun.github.io/blob/main/package.json) 中定义的构建和预览命令。

```powershell
npm run build
npm run server
```

打开 [本地首页](http://localhost:4000/)，按以下顺序检查。

1. 打开文章，确认标题、代码块和目录显示正常。
2. 在分类页查找“技术教程”，在标签页查找“Hexo”，确认两处都能进入文章。
3. 在合集页打开“Hexo 使用指南”，确认文章排在第一位。只有一篇时，文末不显示下一篇链接。
4. 搜索“本地预览指南”。若搜索入口可见但没有结果，先检查 `public/search.json` 是否包含文章标题。

按 `Ctrl + C` 停止预览。修改主题或生成脚本后若仍看到旧页面，可先执行 `npm run clean`，再重新构建。

## 五、配置 GitHub Pages 自动部署

在仓库的 **Settings → Pages → Build and deployment** 中，将 **Source** 设为 **GitHub Actions**。打开本站的 [`pages.yml`](https://github.com/siriyun/siriyun.github.io/blob/main/.github/workflows/pages.yml)，复制完整内容并保存到新项目的 `.github/workflows/pages.yml`。

工作流由推送到 `main` 分支的事件触发，依次执行两个任务。

| 任务 | 执行内容 |
| --- | --- |
| `build` | 下载源码，配置 Node.js 24，恢复依赖缓存，执行 `npm install` 和 `npm run build`，上传 `./public` |
| `deploy` | 等待构建成功，使用 `actions/deploy-pages@v4` 将构建产物发布到 GitHub Pages |

首次提交前，打开 [GitHub 邮箱设置](https://github.com/settings/emails)，复制账号对应的 `noreply` 邮箱。将下方的用户名、邮箱和仓库地址替换为实际值。已克隆的仓库可跳过初始化和关联远程仓库的步骤。

```powershell
git init -b main
git remote add origin https://github.com/用户名/用户名.github.io.git
git config user.name "用户名"
git config user.email "数字ID+用户名@users.noreply.github.com"
git remote -v
git add .
git diff --cached --name-status
```

确认暂存清单包含 `package-lock.json`、工作流、主题配置、脚本和文章，且 `.gitignore` 已排除 `node_modules/`、`public/` 和 `db.json`。远程仓库为空时，直接提交并推送。

```powershell
git commit -m "初始化 Hexo 博客并配置 Pages 部署"
git push -u origin main
```

在仓库的 **Actions → Pages** 中找到本次提交，确认 `build` 和 `deploy` 均成功，再打开部署地址检查首页和文章。后续更新只需将源码变更推送到 `main`，无需提交 `public/` 或执行 `hexo deploy`。

## 六、首次推送常见问题

### 当前目录没有 Git 仓库

出现 `fatal: not a git repository` 时，先用 `Get-Location` 和 `Get-ChildItem -Force` 确认当前目录。新项目应在包含 `_config.yml` 和 `package.json` 的根目录执行 `git init -b main`。已有仓库应切回原项目目录。

### 远程仓库已有初始提交

如果创建仓库时生成了 README，且本地也已独立完成首次提交，先用 `git remote -v` 核对仓库地址。确认两段独立历史都要保留后，再执行一次合并。

```powershell
git pull origin main --allow-unrelated-histories --no-rebase
```

若 Git 打开 Vim 确认合并说明，按 `Esc`，输入 `:wq` 并回车。合并完成后执行 `git push -u origin main`。

### 上一次合并尚未结束

出现 `MERGE_HEAD exists` 时，先执行 `git status`。逐个解决冲突，用 `git add` 暂存已处理的文件。确认没有未解决的冲突且 Git 仍提示正在合并时，执行 `git commit --no-edit` 完成合并，再推送。

### HTTPS 身份认证失败

出现 `Invalid username or token` 时，检查当前登录的账号是否有仓库写入权限。使用 Git Credential Manager 时，按终端提示在浏览器中完成授权。若终端要求输入 HTTPS 密码，使用具有目标仓库写入权限的个人访问令牌，避免将令牌写入仓库地址或配置文件。

### GH007 阻止公开私人邮箱

`GH007: Your push would publish a private email address` 表示待推送的提交含有受保护的邮箱。先按第五节配置 `noreply` 邮箱，再对比当前配置和最近一次提交的作者、提交者邮箱。

```powershell
git config user.email
git log -1 --format="%h %ae %ce"
```

**修改 Git 配置不会更新已有提交。** 如果仅最近一次未推送的提交需要修正，且该提交由当前用户创建、暂存区为空，可重新写入作者信息后再核对。

```powershell
git commit --amend --reset-author --no-edit
git log -1 --format="%h %ae %ce"
```

若多次本地提交使用了旧邮箱，且远程已有 `main` 分支，先检查待推送的提交和分支关系。

```powershell
git status
git fetch origin
git log --format="%h %ae %ce" origin/main..HEAD
git merge-base --is-ancestor origin/main HEAD
$LASTEXITCODE
```

将多次提交合并为一次前，需同时满足三个条件。

- 当前分支为 `main`，工作区和暂存区干净。
- `$LASTEXITCODE` 为 `0`，说明本地已包含远程 `main` 的全部历史。
- 待推送的提交均由当前用户创建，尚未共享，且无需保留各次提交记录。

先创建本地备份，备份成功后再重置分支。

```powershell
git branch backup-before-email-fix
if ($LASTEXITCODE -eq 0) {
    git reset --soft origin/main
    git diff --cached --stat
}
```

`--soft` 将本地分支指向 `origin/main`，保留工作区和暂存区。确认重置成功、暂存内容正确后，重新提交并检查邮箱。

```powershell
git commit -m "初始化 Hexo 博客"
git log -1 --format="%h %ae %ce"
```

确认作者和提交者邮箱均正确后，执行 `git push -u origin main`。备份分支仍含旧邮箱，仅保留在本地。

