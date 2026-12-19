---
title: Git分支处理
date: 2026-12-19 23:25:17
collection: Git教程
collection_order:
categories:
  - 技术教程
tags:
  - Git
---

背景：你在本地改了博客的启动说明，同事同时在 GitHub 上更新了安装步骤。两个人都提交了修改，现在该先拉取还是先推送？先确认一件事：**你们把提交写到了同一个分支，还是各自的任务分支？**

如果两个人都改了 `main`，先看第 1～3 节，判断两边的提交如何整合。个人项目的日常操作见第 4 节。团队通过 Pull Request 协作时，按第 5 节从创建分支走到合并。

## 1. 本地分支与远程分支的关系

Git 的分支是指向某次提交的名字。创建分支时，新旧两个名字可以指向同一次提交。之后你在哪条分支上提交，哪条分支就会向前移动。

以从 GitHub 克隆的仓库为例，先分清三个位置：

| 名称               | 在哪里                   | 什么时候更新                               |
| ------------------ | ------------------------ | ------------------------------------------ |
| `main`             | 本地分支                 | 在本地提交、合并或变基时                   |
| `origin/main`      | 本地记录的远程主分支位置 | 从 `origin` 获取更新或成功推送到对应分支时 |
| GitHub 上的 `main` | 远程仓库                 | 有人推送提交或合并 Pull Request 时         |

检查时先刷新远程记录，再看当前分支及其上游分支：

```bash
git fetch origin
git status -sb
git branch -vv
git log --oneline --graph --decorate --all -15
```

`git fetch origin` 不会把同事的提交合进当前分支，也不会改动正在编辑的文件。`git branch -vv` 中带星号的是当前分支，方括号里是它跟踪的上游分支。如果没有设置上游，`git status` 就无法直接告诉你领先或落后多少。

假设当前分支为 `main`，上游是 `origin/main`，并且允许直接推送到主分支。下表只比较已经提交的历史。即使两边的提交一致，工作区里也可能有尚未提交的修改。

| 状态       | 含义                       | 处理方式                  |
| ---------- | -------------------------- | ------------------------- |
| up to date | 本地与远程一致             | 无需同步                  |
| ahead      | 本地领先远程               | `git push`                |
| behind     | 远程领先本地               | `git pull --ff-only`      |
| diverged   | 本地与远程各自存在独立提交 | Merge 或 Rebase 后再 push |

例如，`git status -sb` 显示：

```text
## main...origin/main [ahead 2, behind 2]
 M README.md
```

第一行表示本地和远程各有两个对方没有的提交，分支已经分叉。第二行表示 `README.md` 还有未暂存的修改，这部分没有计入那两个本地提交。

想看清两边各自多了什么，可以分别执行：

```bash
git log --oneline origin/main..HEAD   # 仅本地有的提交
git log --oneline HEAD..origin/main   # 仅远程有的提交
```

## 2. 本地与远程分支发生分叉

双方从共同提交 B 出发，各自产生新的提交：

```text
      C---D  main（本地）
     /
A---B
     \
      E---F  origin/main（远程）
```

此时直接推送会让远程分支从 F 移到 D，而 D 的历史里没有 E 和 F。Git 通常会以 `non-fast-forward` 拒绝这次推送。`git pull --ff-only` 也会停下，因为两边都无法沿现有历史直接前进到对方的位置。

先把手头的修改提交好。如果还不适合提交，可以用 `git stash push -u -m "同步前保存进度"` 临时保存，包括未跟踪的文件。等同步完成并回到原分支后，用 `git stash pop` 恢复，恢复时也可能需要处理冲突。

下面两种方案**选一种即可**。为便于观察每一步，示例把获取和整合拆开，假设已执行 `git fetch origin`，当前分支是 `main`。

### 2.1 Merge（合并）

```bash
git merge origin/main
# 检查合并结果并运行测试，确认通过后再推送
git push
```

合并后的提交历史：

```text
      C---D---M  main
     /       /
A---B---E---F    origin/main（push 前）
```

M 的两个父提交是 D 和 F。双方原有的提交和提交 ID 都保留了下来。下次从头同步当前分支的上游时，可以用 `git pull --no-rebase` 一次完成获取和合并。

### 2.2 Rebase（变基）

```bash
git rebase origin/main
# 检查变基结果并运行测试，确认通过后再推送
git push
```

变基后的提交历史：

```text
A---B---E---F---C'---D'  main
            ↑
       origin/main（push 前）
```

Rebase 将本地独有的提交 C、D 依次重新应用到 F 之后，生成新的提交 C'、D'。下次从头同步当前分支的上游时，可以用 `git pull --rebase` 一次完成获取和变基。

**这里为什么可以直接推送？** 远程仍然停在 F，F 已经是 D' 的祖先。远程只要沿着 F → C' → D' 前进即可，这就是快进（fast-forward）。如果 C、D 早已推送到另一条共享分支，改写它们的历史就会影响那条分支上的其他人。

上述两种方式成功 push 后，远程分支都会更新到本地最新提交（前提是期间没有新的远程提交）。

### 2.3 Merge 与 Rebase 的区别

| 对比项         | Merge              | Rebase                           |
| -------------- | ------------------ | -------------------------------- |
| 原理           | 合并双方历史       | 重新应用本地提交                 |
| 原有 commit ID | 保留               | 被变基的提交 ID 改变             |
| 合并提交       | 分叉合并时产生     | 普通变基不产生                   |
| 提交历史       | 保留分叉结构       | 通常为线性结构                   |
| 冲突处理       | 合并时处理         | 可能逐个提交处理                 |
| 适用场景       | 共享分支、保留历史 | 尚未共享的本地提交、保持历史整洁 |

不要随意对已经发布且被其他人依赖的提交执行变基。

## 3. 代码冲突的处理

分支分叉不等于代码冲突。双方修改不同文件或不同代码区域时，Git 通常可以自动整合；修改相同区域时，则可能需要手动解决冲突。

例如，你和同事都改了 README 中的同一行。执行 `git merge origin/main` 时，Git 在文件中标出两种写法：

> ```text
> <<<<<<< HEAD
> 运行 npm run server，打开 http://localhost:4000/ 预览博客。
> =======
> 首次运行前，用 npm ci 安装锁定版本的依赖。
> >>>>>>> origin/main
> ```

先运行 `git status` 查看当前操作和冲突文件，再用 `git diff` 检查冲突段。以第 2 节为例：

- 合并时，`HEAD` 是本地 D 所在的一侧，另一侧是远程 F。
- 变基时，第一次重放 C 时的 `HEAD` 是 F。重放 D 时，`HEAD` 已经包含成功重放的 C'。另一侧才是正在重放的本地提交。

这个例子里，直接接受任意一侧都会漏掉一个步骤。可以把冲突段改为：

```markdown
1. 首次运行前，用 `npm ci` 安装锁定版本的依赖。
2. 运行 `npm run server`，打开 http://localhost:4000/ 预览博客。
```

### Merge 冲突

假设冲突文件是 `README.md`。编辑文件，删除三行冲突标记，确认内容正确。若有多个冲突文件，对每个文件分别执行 `git add`，再继续合并：

```bash
git add README.md
git diff --cached --check
git merge --continue
```

取消本次合并：`git merge --abort`。

### Rebase 冲突

手动解决冲突后执行：

```bash
git add README.md
git diff --cached --check
git rebase --continue
```

如果后续提交仍有冲突，重复上述步骤。不要为了跳过冲突直接执行 `git rebase --skip`，它会跳过当前正在重放的整个提交。

取消本次变基：`git rebase --abort`。

两种操作完成后都要用 `git status` 确认没有未解决的冲突，再检查实际运行结果。确认无误后，回到原来的流程推送当前分支。

## 4. 日常开发推荐流程（个人项目）

对于个人项目中尚未共享的本地提交，可以采用 Rebase 同步策略：

```bash
# 确认工作区干净，再切换到主分支并同步
git status -sb
git switch main
git pull --ff-only

# 完成代码修改后提交
git diff
git add README.md
git diff --cached
git commit -m "补充博客本地预览步骤"

# 整合开发期间远程新增的提交
git pull --rebase

# 确认整合后的代码正确，再推送
git push
```

如果第一步的快进失败，先按第 1 节检查分叉原因。推送时如果又有人更新了远程分支，重新获取并检查最新提交，再决定如何整合。

如果希望当前仓库默认使用变基，可以选择执行一次：

```bash
git config pull.rebase true
```

这项配置会影响当前仓库中没有单独指定策略的其他分支。多人共享的任务分支建议明确使用合并命令，避免无意中改写同事正在使用的提交。

## 5. 团队开发推荐流程

假设团队使用 GitHub，成员可以推送自己的任务分支，`main` 通过 Pull Request（简称 PR，合并请求）接收改动。这次你的任务是给 `README.md` 补充本地预览步骤，同事负责更新安装说明。

整个过程围绕两条分支展开。你在 `docs/local-preview` 上完成修改，团队评审通过后，再把这条分支的改动合入 `main`。如果团队约定先合入 `develop`，就从 `develop` 创建任务分支，后续也同步它，并把它选作 PR 的目标分支。

### 5.1 获取仓库，从最新主分支开始

第一次参与项目时，从仓库页面的 **Code** 菜单复制 HTTPS 地址。将下面的组织名和仓库名替换为实际值。已有本地仓库的成员直接进入项目目录，跳过克隆。

```bash
git clone https://github.com/组织名/仓库名.git
cd 仓库名
```

首次克隆这个 Hexo 项目后，在项目根目录执行 `npm ci` 安装依赖。每次开始新任务前，先检查工作区。上一项任务还有改动时，先在原分支提交或临时保存，避免把改动带进新任务。

```bash
git status -sb
git switch main
git fetch origin
git merge --ff-only origin/main
git status -sb
```

最后一行应显示 `## main...origin/main`，没有 `ahead`、`behind` 或待处理的文件。**快进命令成功也要看一眼状态**，因为本地已经领先时，Git 也可能提示无需更新。发现自己误把提交写进了 `main`，先按第 5.7 节保存这些提交。

### 5.2 创建任务分支，完成一次提交

```bash
git switch -c docs/local-preview
git status -sb
```

创建分支时，`main` 和 `docs/local-preview` 指向同一个提交 B。现在打开 `README.md`，补充启动预览服务的命令和访问地址，再检查并提交。

```bash
git diff -- README.md
git add README.md
git diff --cached
git commit -m "补充本地预览命令和访问地址"
```

此时只有任务分支前进到 C，本地 `main` 仍在 B。以后继续这项任务时，运行 `git switch docs/local-preview` 即可。`-c` 只在创建新分支时使用。

### 5.3 首次推送前，同事已经合并了新代码

开发期间，同事的安装说明已经通过评审，远程主分支从 B 前进到 D。先获取更新，看看两边的提交。

```bash
git fetch origin
git log --oneline --graph --decorate HEAD origin/main -10
```

```text
      C  docs/local-preview（当前分支）
     /
A---B    main（本地）
     \
      D  origin/main
```

此时任务分支和主分支已经分叉。即使直接推送新分支也不会覆盖 D，因为你要创建的是远程的 `docs/local-preview`。为了提前验证两份修改能一起工作，可以先把最新主线整合进来。

这次 C 还没有发布，只有你在使用，适合在任务分支上变基：

```bash
git rebase origin/main
git diff origin/main...HEAD
npm run build
```

变基后，提交关系变为：

```text
A---B---D---C'  docs/local-preview
    ↑   ↑
  main  origin/main
```

`git diff origin/main...HEAD` 展示从共同祖先到当前任务分支的改动。这里应该只剩你补充的预览说明。同事的安装步骤也应该保留在文件中。本文用 Hexo 项目的 `npm run build` 验证构建，其他项目按仓库说明运行测试。

确认结果正确后，把任务分支推送到 GitHub：

```bash
git push -u origin docs/local-preview
git branch -vv
```

`-u` 会把本地任务分支的上游设置为 `origin/docs/local-preview`。此后在这条分支上执行普通的 `git push` 就可以更新远程任务分支。此时 GitHub 上的 `main` 仍然停在 D。

### 5.4 发起 PR，根据评审意见修改

在 GitHub 仓库中打开 **Pull requests → New pull request**，核对合并方向：

| GitHub 字段 | 选择的分支           | 含义                 |
| ----------- | -------------------- | -------------------- |
| base        | `main`               | 改动最终要进入的分支 |
| compare     | `docs/local-preview` | 提供本次改动的分支   |

打开 **Files changed** 检查文件范围。这个任务只改了 README，如果出现其他任务的文件，先检查创建分支时的起点和提交记录。

PR 的说明可以这样写：

> 新成员安装依赖后，不知道如何启动本地博客。本次在 README 中补充了预览命令和默认访问地址。已在本地启动服务，确认首页可以打开，构建也已通过。

只填写实际完成的验证。提交 PR 后邀请同事评审。如果同事要求补充端口被占用时的启动方法，留在原任务分支修改 README，验证后继续提交：

```bash
git add README.md
git diff --cached
git commit -m "补充预览端口被占用时的启动方式"
git push
```

推送到同一个远程任务分支后，原 PR 会自动更新，无需再开一个 PR。

### 5.5 评审期间出现新提交，应该同步哪条分支？

这是团队开发里最容易混淆的一步。始终先确认自己在 `docs/local-preview`，工作区干净，再获取更新。

```bash
git fetch origin
git status -sb
git log --oneline HEAD..origin/docs/local-preview
git log --oneline HEAD..origin/main
```

第一条 `log` 查看同一任务分支上本地缺少的提交，第二条查看主分支上本地缺少的提交。两个方向都有更新时，先同步任务分支，再按需整合主分支。

**情况一：同事直接推送到了同一条任务分支。**

例如你和同事都在维护这份 README，你刚刚提交了端口说明，同事也往远程任务分支推送了新内容。这时 `git push` 可能被拒绝。根据刚才的 `git status -sb` 结果选择一行执行：

| 任务分支状态               | 操作                                                |
| -------------------------- | --------------------------------------------------- |
| 只有 `behind`              | `git merge --ff-only origin/docs/local-preview`     |
| 同时有 `ahead` 和 `behind` | `git merge origin/docs/local-preview`，保留双方提交 |
| 只有 `ahead`               | 检查本地提交，验证后推送                            |
| 两边一致                   | 任务分支无需同步                                    |

**情况二：同事的另一项任务合入了主分支。**

这时即使 `git status` 显示已经同步，任务分支也可能落后于主线。原因是它跟踪的是 `origin/docs/local-preview`，普通的 `git pull` 默认也只整合这个上游。

如果 PR 提示存在冲突、团队要求合并前跟上主线，或你需要用到同事的新代码，可以在当前任务分支执行：

```bash
git merge origin/main
```

这里合并的方向是 **主分支 → 任务分支**。它只更新当前任务分支，最终把改动送回主分支仍要通过 PR。主线每次前进都不必立刻合并，按项目要求和实际依赖决定即可。

遇到冲突时按第 3 节处理。整合完成后再检查改动、运行测试并推送：

```bash
git status -sb
git diff origin/main...HEAD
npm run build
git push
```

本例在首次推送前使用 Rebase，发布后使用 Merge，方便评审者和其他协作者继续基于已有提交工作。如果团队要求线性历史，先确认任务分支由谁维护、是否允许改写历史。不要在共享分支上擅自变基后强推。

### 5.6 合并 PR，更新本地并清理分支

确认评审通过、仓库要求的自动检查通过且没有未解决的冲突后，由有权限的人在 GitHub 上合并。仓库可能开放以下一种或多种方式：

| 合并方式              | 主分支中保留的历史                          |
| --------------------- | ------------------------------------------- |
| Create a merge commit | 保留任务分支的提交，并新增一个合并提交      |
| Squash and merge      | 把本次 PR 的改动合成一个新提交              |
| Rebase and merge      | 将任务提交依次放到主线末尾，生成新的提交 ID |

等 PR 明确显示 **Merged** 后，回到本地。确认任务分支没有未提交的改动或未推送的新提交，再切换到主分支：

```bash
git status -sb
git switch main
git pull --ff-only
git log --oneline -5
```

打开最新的 README，确认安装步骤和预览说明都已保留。若 GitHub 已自动删除远程任务分支，跳过下面的远程删除命令。否则先确认没有同事继续使用该分支，再执行：

```bash
git push origin --delete docs/local-preview
```

最后清理本地失效的远程跟踪记录，再删除本地任务分支：

```bash
git fetch --prune origin
git branch -d docs/local-preview
```

使用 Squash 或 Rebase 合并后，主分支里的提交 ID 可能和原分支不同，`git branch -d` 因此可能拒绝删除。先核对 PR 的合并状态、最后一次提交和本地分支内容，确认没有遗漏的工作。拿不准时保留分支，仍然可以从更新后的 `main` 开始下一个任务。

### 5.7 如果已经在本地 main 上提交了怎么办？

假设你刚写完预览说明，准备推送时才发现团队要求走 PR。只要这些提交仍在本地，就可以先给它们创建一条任务分支。下面假设 `docs/local-preview` 还不存在，工作区干净：

```bash
git switch main
git fetch origin
git log --oneline origin/main..HEAD
git switch -c docs/local-preview
```

此时两个本地分支仍指向同一个提交。先确认上面列出的提交都属于本次任务。如果混入其他任务，先分开整理，避免把无关内容放进同一个 PR。

创建任务分支不会自动把本地 `main` 移回远程位置。若需要恢复它，在**仍处于任务分支时**先保留备份，再调整本地 `main`：

```bash
git branch --show-current
git branch backup/main-before-sync main
git branch -f main origin/main
```

第一条必须显示 `docs/local-preview`，备份创建成功后才执行最后一条。它只移动本地 `main` 的指针，不会推送到远程。现在回到第 5.3 节，在任务分支上继续同步和推送。

若提交已经进入共享主分支，应先和团队确认是否需要通过 `git revert` 创建撤销提交。

## 6. 注意事项

- `git commit` 只提交到本地仓库，`git push` 才会更新远程仓库。
- `git pull` 可以理解为 `git fetch` 加上后续的整合操作，具体采用 Merge 还是 Rebase 取决于参数及配置。
- 整合完成后应检查代码并运行必要的测试，再推送。
- 不要使用 `git push --force` 或 `git reset --hard` 作为解决分支分叉的常规手段，否则可能覆盖远程历史或丢失本地修改。

想进一步了解 PR 协作，可以阅读 [GitHub Flow](https://docs.github.com/zh/get-started/using-github/github-flow)。分支管理和变基的参数分别见 [git branch](https://git-scm.com/docs/git-branch) 和 [git rebase](https://git-scm.com/docs/git-rebase)。
