---
title: 用 Hexo 和 GitHub Pages 搭建个人博客
date: 2026-12-19 02:46:11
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

从第一篇 Markdown 文章到公开访问的博客，需要完成三件事。先用 Hexo 在本地生成网页，再把源码推送到 GitHub，最后让 GitHub Actions 自动构建并发布到 GitHub Pages。

本文按 Hexo 官方的[建站](https://hexo.io/zh-cn/docs/setup)和 [GitHub Pages 部署](https://hexo.io/zh-cn/docs/github-pages)流程，以本站首次上线为例，演示如何在 Windows PowerShell 中完成搭建。前五节按操作顺序排列。首次推送遇到合并、认证或邮箱隐私问题时，再查阅第六节。

## 一、创建 GitHub 仓库

登录 GitHub，点击右上角的 **+ → New repository**，将仓库名称设为 `用户名.github.io`。这里使用 GitHub 登录名。将下表中的“用户名”替换为自己的 GitHub 登录名。

| 用途            | 地址示例                                         |
| --------------- | ------------------------------------------------ |
| 查看源码        | `https://github.com/用户名/用户名.github.io`     |
| 通过 HTTPS 推送 | `https://github.com/用户名/用户名.github.io.git` |
| 阅读博客        | `https://用户名.github.io/`                      |

选择 **Public**，跳过 README、`.gitignore` 和许可证，点击 **Create repository**。复制仓库首页显示的 HTTPS 地址，第四步会用到。

如果仓库已经建好并包含 README，保留原文件即可。首次推送前需要先合并这次远程提交，具体操作见第六节。

## 二、安装 Hexo 并初始化博客

安装 [Node.js](https://nodejs.org/zh-cn/download) 和 [Git for Windows](https://git-scm.com/downloads/win)，重新打开 PowerShell，检查三个命令能否输出版本号。

```powershell
node --version
npm --version
git --version
```

记下 Node.js 的主版本号。本站的开发环境使用 `v24.18.0`，因此第五步的自动构建环境也选用 `24`。

全局安装 Hexo 命令行工具，在用户主目录下创建项目。

```powershell
Set-Location $HOME
npm install -g hexo-cli
hexo init my-blog
Set-Location my-blog
npm install
```

`my-blog` 是本地文件夹名，可以和 GitHub 仓库名不同。打开该文件夹，确认能看到 `_config.yml`、`package.json` 和 `source/`。**后续命令均在这个目录执行。** 重新打开 PowerShell 后，用 `Set-Location $HOME/my-blog` 返回项目目录。

## 三、写一篇文章，在本地验证

打开根目录的 `_config.yml`，找到以下字段并修改。将示例中的站名、作者和网址换成自己的信息。

```yaml
title: Siri's Blog
author: Siri
language: zh-CN
timezone: Asia/Shanghai
url: https://用户名.github.io
root: /
```

`url` 填写读者访问的博客地址。按第一步的命名方式，网站位于域名根目录，`root` 保持为 `/`。

创建第一篇文章。

```powershell
hexo new "第一篇博客"
```

打开 `source/_posts/第一篇博客.md`。保留自动生成的标题和日期，在第二个 `---` 下方写正文。完整示例如下。

```markdown
---
title: 第一篇博客
date: 2026-12-18 20:00:00
---

## 建站记录

这篇文章用于验证 Hexo 本地预览和 GitHub Pages 自动部署。
```

保存文件，启动本地预览。

```powershell
npm run server
```

打开 [http://localhost:4000/](http://localhost:4000/)，点击“第一篇博客”，确认能看到刚写的正文。返回 PowerShell，按 `Ctrl + C` 停止服务，再执行一次构建。

```powershell
npm run build
Test-Path .\public\index.html
```

本站的 `package.json` 将 `npm run server` 和 `npm run build` 分别映射到 `hexo server` 和 `hexo generate`。构建成功且最后一行返回 `True`，表示 Hexo 已生成静态首页。接下来要上传的是生成网页所需的源码，GitHub Actions 会在服务器上重新生成 `public/`。

## 四、首次推送博客源码

### 初始化 Git 仓库

本站搭建时，Hexo 已能正常预览，执行 `git status` 却提示 `fatal: not a git repository`。原因是 `hexo init` 已创建博客文件，但当前目录还没有 Git 仓库。

在新建的 `my-blog` 中执行以下命令。将 `origin` 后的示例地址替换为第一步复制的 HTTPS 地址。

```powershell
git init -b main
git remote add origin https://github.com/用户名/用户名.github.io.git
git remote -v
```

检查输出中的 `fetch` 和 `push` 是否都指向目标仓库。若项目已经通过 `git clone` 下载，直接用 `git remote -v` 核对地址即可。

### 设置提交身份

打开 GitHub 的 [Settings → Emails](https://github.com/settings/emails)，复制账号对应的 `noreply` 邮箱。首次提交前配置好邮箱，可以避免提交记录包含私人地址。将下方两个示例值换成实际信息。

```powershell
git config user.name "GitHub用户名"
git config user.email "数字ID+用户名@users.noreply.github.com"
```

### 检查并提交文件

确认项目根目录的 `.gitignore` 包含以下三项，避免把依赖、构建结果和本地缓存上传到 GitHub。

```text
node_modules/
public/
db.json
```

将源码加入暂存区，检查文件清单。

```powershell
git add .
git diff --cached --name-status
```

清单应包含 `_config.yml`、`package.json`、`package-lock.json` 和 `source/_posts/` 中的文章。确认没有私人文件和上述忽略项后，创建首次提交。

```powershell
git commit -m "Initialize Hexo blog"
```

**远程仓库为空时**，直接执行下面的推送命令。**远程已有 README 时**，先按第六节合并，再回到这里推送。

```powershell
git push -u origin main
```

若终端提示 `please complete authentication in your browser...`，在浏览器中登录 GitHub 并授权。推送成功后，刷新仓库首页，确认 `main` 分支中能打开 `source/_posts/第一篇博客.md`。

此时 GitHub 已保存博客源码。下一步配置自动部署，才能通过博客域名访问生成的网页。

## 五、配置 GitHub Pages 自动部署

### 选择发布方式

进入博客仓库的 **Settings → Pages**，在 **Build and deployment** 下将 **Source** 设为 **GitHub Actions**。

回到 PowerShell，在项目根目录创建工作流目录和文件。

```powershell
New-Item -ItemType Directory -Force -Path .github/workflows
New-Item -ItemType File -Path .github/workflows/pages.yml
```

打开 `.github/workflows/pages.yml`，写入以下内容。`branches` 对应源码分支，`node-version` 对应第二步记下的 Node.js 主版本号。

```yaml
name: Pages
on:
  push:
    branches:
      - main
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          token: ${{ secrets.GITHUB_TOKEN }}
          submodules: recursive
      - name: Use Node.js 24
        uses: actions/setup-node@v4
        with:
          node-version: "24"
      - name: Cache NPM dependencies
        uses: actions/cache@v4
        with:
          path: node_modules
          key: ${{ runner.OS }}-npm-cache
          restore-keys: |
            ${{ runner.OS }}-npm-cache
      - name: Install Dependencies
        run: npm install
      - name: Build
        run: npm run build
      - name: Upload Pages artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./public
  deploy:
    needs: build
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

### 提交工作流并检查上线结果

```powershell
git add .github/workflows/pages.yml
git commit -m "Configure GitHub Pages deployment"
git push
```

这次推送会触发第一次部署。打开仓库的 **Actions → Pages**，点击与刚才提交对应的运行记录，依次检查两个任务。

| 任务     | 成功后完成的工作                                        | 失败时先检查                                        |
| -------- | ------------------------------------------------------- | --------------------------------------------------- |
| `build`  | 安装依赖，执行 `npm run build`，上传 `public/` 中的网页 | 查看报错步骤，核对 Node.js 版本、依赖和本地构建结果 |
| `deploy` | 将构建产物发布到 GitHub Pages                           | 核对 Pages 的发布方式和工作流中的 `permissions`     |

如果 Actions 里没有运行记录，先检查 `pages.yml` 是否已推送到 `main` 分支的 `.github/workflows/` 目录，再确认 `branches` 中的分支名拼写正确。

两个任务都成功后，点击 `deploy` 给出的地址，打开“第一篇博客”。**关闭本地预览服务后，仍能通过 `https://用户名.github.io/` 读到正文，即可确认上线成功。**

以后更新文章，只需修改 `source/_posts/` 中的 Markdown 文件并推送到 `main`。例如，修改刚才的测试文章后执行以下命令，GitHub Actions 就会重新构建并发布。

```powershell
git add -- "source/_posts/第一篇博客.md"
git commit -m "更新第一篇博客"
git push
```

## 六、首次推送遇到的问题

### 远程仓库已有 README，如何保留两边的文件？

本站的远程仓库创建时已有一份 README，本地又独立提交了 Hexo 源码。两边的首次提交没有共同祖先。完成本地首次提交，核对 `git remote -v` 输出，确认两边的文件都要保留后执行以下命令。

```powershell
git pull origin main --allow-unrelated-histories --no-rebase
```

如果终端出现 `Merge branch 'main' ...` 并进入 Vim，按 `Esc`，输入 `:wq`，回车保存默认合并说明。

若再次执行 `git pull` 时提示 `MERGE_HEAD exists`，说明上次合并还没结束。运行 `git status` 检查冲突，逐个编辑冲突文件并用 `git add 文件名` 标记为已解决。只有在 Git 提示冲突已解决、仍处于合并状态时，才需要执行 `git commit --no-edit`。

合并完成后，回到第四节执行 `git push -u origin main`。以后在 GitHub 网页端编辑文章，本地没有新提交时，用 `git pull --ff-only origin main` 同步即可。

### HTTPS 推送提示 Invalid username or token

GitHub 的 HTTPS 推送不接受账号密码。本站首次推送时出现 `Authentication failed`，再次推送后，按 Git Credential Manager 的提示在浏览器中完成了授权。登录时应确认当前账号对目标仓库有写入权限。

### 已经登录成功，为什么还会出现 GH007？

本站首次推送时，终端先显示 `Writing objects: 100%`，随后出现以下提示。

```text
remote: error: GH007: Your push would publish a private email address.
! [remote rejected] main -> main (push declined due to email privacy restrictions)
```

文件传输已完成，但 GitHub 拒绝了包含私人邮箱的提交。浏览器授权决定账号能否推送，Git 提交中的作者邮箱则在创建提交时写入。修改 `user.email` 只影响以后的提交。

先按第四节配置好 `noreply` 邮箱，再检查当前配置和最近一次提交。

```powershell
git config user.email
git log -1 --format="%h %ae %ce"
```

**只有最后一次提交需要修正时**，确认该提交由当前用户创建、尚未推送，且暂存区为空，再执行以下命令。

```powershell
git commit --amend --reset-author --no-edit
git log -1 --format="%h %ae %ce"
```

**本站当时已有多次本地提交**，其中还包括一次合并。由于远程 `main` 只有初始 README，且本地初始化记录都未发布，可以保留远程历史，将本地新增内容重新提交一次。

```powershell
git status
git fetch origin
git log --oneline origin/main..HEAD
git merge-base --is-ancestor origin/main HEAD
$LASTEXITCODE
```

仅当当前分支为 `main`、工作区和暂存区干净、最后返回 `0`，且待推送的提交都可以合并为一次时，才适用下面的操作。远程为空或需要保留每次提交记录时，跳过此步骤。

```powershell
git branch backup-before-email-fix
if ($LASTEXITCODE -eq 0) {
    git reset --soft origin/main
    git diff --cached --stat
}
```

`git reset --soft` 将分支移回远程已有的提交，保留博客文件和暂存内容。确认备份和重置成功、文件清单正确后，重新提交。

```powershell
git commit -m "Initialize Hexo blog"
git log -1 --format="%an <%ae>"
```

确认邮箱正确后，再执行 `git push -u origin main`。本次实操最终得到以下输出。

```text
3d6bbdf..25a1727  main -> main
branch 'main' set up to track 'origin/main'.
```

其中 `3d6bbdf` 是远程仓库原有的 README 提交，`25a1727` 是首次推送成功的博客源码提交。备份分支仍含旧邮箱，仅保留在本地。

