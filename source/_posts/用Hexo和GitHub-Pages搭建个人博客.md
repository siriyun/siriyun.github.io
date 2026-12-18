---
title: 用 Hexo 和 GitHub Pages 搭建个人博客
date: 2026-12-18 23:46:11
collection: 个人博客搭建记录
collection_order: 1
categories:
  - 实用教程
tags:
  - Hexo
  - GitHub Pages
  - GitHub Actions
  - Git
---

第一次想在 GitHub 上写博客，我先找到了 GitHub Blog，翻了半天也没找到写文章的入口。后来才弄明白，GitHub Blog 是官方发布消息的地方，搭个人网站要用的是 **GitHub Pages**。

我用 Hexo 把 Markdown 文章生成网页，再让 GitHub Actions 在每次推送代码后自动构建，最后交给 GitHub Pages 托管。这样，平时写博客只需要一个编辑器和 Git。

整个过程中，最费时间的是第一次把代码推上去。尤其是最后一次报错，明明已经在浏览器里登录成功了，GitHub 还是拒绝了我的提交。

## 一、准备仓库和本地环境

我的 GitHub 用户名是 `siriyun`，所以我创建了一个名为 [siriyun.github.io](https://github.com/siriyun/siriyun.github.io) 的公开仓库。按 `用户名.github.io` 命名，博客就可以直接从 [https://siriyun.github.io](https://siriyun.github.io/) 访问。

如果你也准备在本地初始化 Hexo，可以先建一个空仓库，跳过 README、许可证和 `.gitignore`。我当时的远程仓库已经有了一次提交，后面就多了一步合并。

我用的是 Windows。安装好 Node.js 和 Git 后，打开 PowerShell 检查版本，再安装 Hexo 命令行工具。

```powershell
node -v
npm -v
git --version
npm install -g hexo-cli
hexo version
```

## 二、在本地写第一篇文章

在准备存放博客的目录下执行以下命令。

```powershell
hexo init my-blog
Set-Location my-blog
npm install
```

第一次打开项目，先关注这几个位置就够了。

| 路径                | 用途                                   |
| ------------------- | -------------------------------------- |
| `_config.yml`       | 设置站点名称、地址、语言和主题         |
| `scaffolds/post.md` | 新建文章时使用的模板                   |
| `source/_posts/`    | 存放博客文章                           |
| `public/`           | 构建后生成的网页，下次构建时可能被覆盖 |

打开根目录的 `_config.yml`，找到对应字段并修改。下面是我博客的配置，照着做时记得替换作者和网址。

```yaml
title: Siri's Blog
author: siriyun
language: zh-CN
timezone: Asia/Shanghai
url: https://siriyun.github.io
root: /
```

我先保留了默认的 Landscape 主题，创建了一篇测试文章。

```powershell
npx hexo new "我的第一篇博客"
```

打开 `source/_posts/我的第一篇博客.md`，保留顶部自动生成的日期，在第二个 `---` 下面写正文。文件开头两条横线之间的配置叫 Front Matter，标题、分类和标签都写在这里。

```markdown
---
title: 我的第一篇博客
date: 2026-12-18 20:00:00
categories:
  - 个人记录
tags:
  - Hexo
---

## 关于这个博客

今天把博客跑起来了。第一篇就从记录搭建过程开始。
```

运行 `npx hexo server`，打开 [本地预览](http://localhost:4000/)，点进文章检查标题和正文。看完按 `Ctrl + C` 停止服务。

## 三、第一次提交就遇到了 Git 报错

### 1. 当前目录没有 Git 仓库

我在 `my-blog` 里连续执行了 `git status`、`git add .` 和 `git commit`，得到的都是同一句话。

```text
fatal: not a git repository (or any of the parent directories): .git
```

这时 Hexo 已经能正常预览了，但目录里还没有 `.git`。确认当前目录能看到 `_config.yml` 和 `package.json` 后，我初始化了 Git 仓库，并关联到 GitHub。

```powershell
git init
git branch -M main
git remote add origin https://github.com/siriyun/siriyun.github.io.git
git remote -v
```

有一步我当时做晚了，建议放在第一次提交之前。打开 GitHub 的 [Settings → Emails](https://github.com/settings/emails)，复制自己账号对应的 `noreply` 邮箱，替换下面的示例。这里的设置只对当前仓库生效。

```powershell
git config user.name "你的 GitHub 用户名"
git config user.email "你的数字ID+用户名@users.noreply.github.com"
```

检查 `.gitignore`，确认已经忽略 `node_modules/`、`public/` 和 `db.json`。再看一遍准备提交的文件清单，确认只有要公开的内容。

```powershell
git add .
git status
git commit -m "Initialize Hexo blog"
```

### 2. 合并时突然进入了 Vim

如果远程仓库是空的，可以直接跳到下一节推送。我的本地和远程各有一次独立的初始提交，所以先执行了合并。

```powershell
git pull origin main --allow-unrelated-histories --no-rebase
```

终端突然出现了一行 `Merge branch 'main' ...`，下面还有一大段以 `#` 开头的文字。这是 Git 打开了 Vim，让我确认合并提交的说明。保留默认内容，按 `Esc`，输入 `:wq`，再按回车，就能保存并退出。

我中途又执行了一次 `git pull`，结果收到了新的提示。

```text
error: You have not concluded your merge (MERGE_HEAD exists).
```

这句话的意思是上一次合并还没结束。先用 `git status` 查看进度。如果有冲突，打开对应文件，整理好需要保留的内容，删除冲突标记，再用 `git add 文件名` 标记已解决。确认所有冲突都处理完、Git 仍提示正在合并时，执行以下命令完成提交。

```powershell
git commit --no-edit
git status
```

后来我再拉取时，终端显示 `Already up to date.`，这才继续推送。

## 四、同一条推送命令，两种失败原因

### 1. 浏览器登录解决了身份认证问题

```powershell
git push -u origin main
```

第一次推送，GitHub 返回了这两行。

```text
remote: Invalid username or token. Password authentication is not supported for Git operations.
fatal: Authentication failed
```

我用的是 HTTPS 仓库地址。再次推送时，终端提示 `please complete authentication in your browser...`。我在浏览器里登录 GitHub 并完成授权，回到终端，已经能看到 Git 开始打包和上传文件了。

### 2. 登录成功后，推送又被 GH007 拒绝

这次进度已经到了 `Writing objects: 100%`，最后却出现了另一条错误。

```text
remote: error: GH007: Your push would publish a private email address.
! [remote rejected] main -> main (push declined due to email privacy restrictions)
```

浏览器登录解决了“谁在推送”的问题。提交记录里还写着“作者用了哪个邮箱”。我之前的本地提交带着私人邮箱，触发了 GitHub 的邮箱隐私保护。

我保留了隐私保护，按第三节的方法配置好 `noreply` 邮箱，再对比当前配置和最近一次提交。

```powershell
git config user.email
git log -1 --format="%an <%ae>"
```

**修改 Git 配置只会影响之后创建的提交。** 即使下一次提交用了新邮箱，之前准备一起推送的提交里仍然可能留着旧邮箱。

当时我只有几个尚未推送的初始化提交，远程 `main` 已经合并到本地，工作区也是干净的。我决定把本地新增内容整理成一次提交。先检查状态，更新远程分支信息，再查看即将重新整理的提交。

```powershell
git status
git fetch origin
git log --oneline origin/main..HEAD
git merge-base --is-ancestor origin/main HEAD
$LASTEXITCODE
```

最后输出 `0` 表示当前分支已经包含远程 `main` 的历史。如果工作区有未提交的修改、远程有尚未合并的更新，或者需要保留每次提交的历史，就先停在这里。下面这组命令只适合我当时的情况。

```powershell
git branch backup-before-email-fix
git reset --soft origin/main
git diff --cached --stat
```

第一条命令给旧记录留了一个本地备份。第二条把当前分支退回远程 `main` 所在的提交，同时保留暂存区和工作区。这样，博客文件还在，新增内容也已经暂存好了。核对变更清单后，重新提交并推送。

```powershell
git commit -m "Initialize Hexo blog"
git log -1 --format="%an <%ae>"
git push -u origin main
```

这次我确认作者邮箱以 `@users.noreply.github.com` 结尾，终于看到了这两行。

```text
3d6bbdf..25a1727  main -> main
branch 'main' set up to track 'origin/main'.
```

到这里，博客源码已经推送成功。备份分支里仍然有旧邮箱，我只把它留在本地。

## 五、让 GitHub Actions 自动发布博客

源码推上去后，还差一步才能让读者看到网页。进入仓库的 **Settings → Pages**，在 **Build and deployment** 下把 **Source** 设为 **GitHub Actions**。

接着在项目根目录创建 `.github/workflows/pages.yml`。这是我搭建博客时使用的工作流。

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

这里有两个关键位置。`branches` 决定哪些推送会触发构建，我用的是 `main`。`path: ./public` 指定了要上传的网页目录，正好对应 Hexo 的构建输出。

提交之前，我先在本地跑了一遍构建。

```powershell
npm run build
git add .github/workflows/pages.yml
git commit -m "Configure GitHub Pages deployment"
git push
```

推送后打开仓库的 [Actions 页面](https://github.com/siriyun/siriyun.github.io/actions)，找到这次提交对应的 Pages 任务。先看 `build` 是否成功，再看 `deploy`。两步都通过后，打开 [博客首页](https://siriyun.github.io/)，点进文章，检查正文和样式是否正常。

## 六、以后怎么发一篇新文章

第一次搭建需要处理仓库、登录和部署。以后写文章，我只需要在 `my-blog` 目录里新建一篇 Markdown 文件。

```powershell
npx hexo new "第二篇博客"
```

编辑 `source/_posts/第二篇博客.md`，写完运行 `npx hexo server` 预览。确认没问题后按 `Ctrl + C`，再执行以下命令。

```powershell
git add "source/_posts/第二篇博客.md"
git commit -m "新增第二篇博客"
git push
```

如果文章配了本地图片，记得把图片一起提交。否则本地预览能看到，发布后读者却看不到。

这次搭博客给我留下印象最深的，是那行 `Writing objects: 100%`。当时我以为已经成功了，再往下看才发现推送被拒绝。现在每次发完文章，我都会看一眼终端最后几行，再去 Actions 确认部署结果。

参考文档：[Hexo 部署到 GitHub Pages](https://hexo.io/zh-cn/docs/github-pages)

