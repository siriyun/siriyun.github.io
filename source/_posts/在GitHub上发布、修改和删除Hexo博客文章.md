---
title: 在 GitHub 上发布、修改和删除 Hexo 博客文章
date: 2026-12-19 03:23:55
collection: 个人博客搭建记录
collection_order: 2
categories:
  - 技术教程
tags:
  - Hexo
  - GitHub Pages
  - GitHub Actions
  - Git
---

要从 Hexo 博客中删除默认的 Hello World 文章，可以直接在 GitHub 网页端删除 `source/_posts/hello-world.md`，将改动提交到 `main` 分支。等自动部署完成，文章就会从网站上下线，整个过程无需打开本地终端。

这种做法的前提是博客已配置自动部署。本站的 GitHub Actions 工作流会在 `main` 分支更新后运行 Hexo，生成静态网页并发布到 GitHub Pages。通过网页提交和从本地推送都能触发这套流程。

## 一、在 GitHub 上删除文章

1. 打开博客源码仓库，切换到 `main` 分支，进入 [source/_posts](https://github.com/siriyun/siriyun.github.io/tree/main/source/_posts) 目录。
2. 打开 `hello-world.md`，核对文件开头的 `title` 和正文。文章标题与文件名可能不同。
3. 展开文件右上角的 `…` 菜单，选择 `Delete file`。
4. 填写提交说明，例如“删除默认的 Hello World 文章”，选择直接提交到 `main`，点击 `Commit changes`。

如果仓库要求通过拉取请求（Pull Request）修改主分支，先将删除操作提交到新分支，再创建拉取请求。合并到 `main` 后，本站才会开始部署。

打开仓库的 [Actions 页面](https://github.com/siriyun/siriyun.github.io/actions)，找到与本次提交对应的 `Pages` 运行记录。确认 `build` 和 `deploy` 都成功后，查看博客归档，再访问原文链接，检查旧页面是否已下线。

**为什么只删 `public/` 里的网页没有用？** Hexo 每次构建都会读取文章源文件。只要 Markdown 文件还在 `source/_posts/` 中，下次构建就能重新生成对应的网页。

## 二、在网页端发布和修改文章

### 发布新文章

进入 `source/_posts/`，选择 `Add file` → `Create new file`，输入文件名，例如 `hexo-preview.md`。网页端新建文件时，需要手动填写文章头部的元数据（Front Matter）。

```markdown
---
title: 如何在本地预览 Hexo 博客
date: 2026-12-19 10:00:00
categories:
  - 实用教程
tags:
  - Hexo
---

发布文章前，可以在本地检查代码高亮、图片路径和目录层级。

## 启动预览服务

在博客根目录执行 `npm run server`，然后访问 http://localhost:4000/。
```

将 `date` 改为实际发布时间。本站首页会展示文章全文。确认内容后，点击 `Commit changes`，提交到 `main` 即可。

### 修改已有文章

打开对应的 Markdown 文件，点击铅笔图标进入编辑模式。修改后可切换到 `Preview` 检查 Markdown 排版，再提交改动。GitHub 的预览不包含博客主题样式，涉及图片布局或主题效果时，建议在本地预览。

本站的文章地址由发布日期和文件名生成。修正标题时，通常只需修改 `title`。如果同时重命名文件或改动发布日期，原有链接可能失效。

## 三、切回本地前先同步仓库

在 GitHub 网页端提交后，本地文件不会自动更新。下次打开 PowerShell，先进入博客目录，检查当前分支和工作区状态。

```powershell
Set-Location ~/my-blog
git status
```

确认当前分支为 `main`，并妥善保存尚未提交的修改后，再同步远程提交。

```powershell
git pull --ff-only origin main
```

如果 Git 提示无法快进合并，说明本地和远程分支各有新提交。此时应先核对两边的改动，避免强制推送覆盖网页端的更新。

### 在本地删除并预览

如果已经在网页端删除了文章，同步后就能看到结果。以下命令适用于选择在本地删除的情况，仍以 `hello-world.md` 为例。

```powershell
Get-ChildItem source/_posts
git rm -- "source/_posts/hello-world.md"
npm run server
```

打开 [本地博客](http://localhost:4000/)，确认归档中已没有这篇文章，按 `Ctrl + C` 停止预览。由于 `git rm` 已将删除操作加入暂存区，检查后即可提交并推送。

```powershell
git diff --cached --name-status
git commit -m "删除默认的 Hello World 文章"
git push origin main
```

## 四、临时下架文章，保留原稿

如果文章还要修订，可以跳过删除步骤，直接把源文件移到草稿目录。本站的 `_config.yml` 设置了 `render_drafts: false`，正常构建时会跳过草稿。

```powershell
New-Item -ItemType Directory -Force -Path source/_drafts
git mv -- "source/_posts/hello-world.md" "source/_drafts/hello-world.md"
git commit -m "将 Hello World 转为草稿"
git push origin main
```

修订完成后，使用 Hexo 的发布命令把草稿移回文章目录，再将这次变更同步到 GitHub。

```powershell
npx hexo publish "hello-world"
git add -A -- "source/_drafts/hello-world.md" "source/_posts/hello-world.md"
git commit -m "重新发布 Hello World"
git push origin main
```

**下架后，源码仍可能公开。** 公开仓库中的草稿可以直接浏览，删除的文章也可能从 Git 历史中找回。需要保密的内容应存放在公开仓库之外。
