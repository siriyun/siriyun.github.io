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

## 1. 本地分支与远程分支的关系

假设当前分支为 `main`，且已关联远程分支 `origin/main`。以下讨论的是已经 commit 的提交历史，而不是尚未提交的工作区修改。

| 状态       | 含义                       | 处理方式                  |
| ---------- | -------------------------- | ------------------------- |
| up to date | 本地与远程一致             | 无需同步                  |
| ahead      | 本地领先远程               | `git push`                |
| behind     | 远程领先本地               | `git pull --ff-only`      |
| diverged   | 本地与远程各自存在独立提交 | Merge 或 Rebase 后再 push |

检查分支状态：

```bash
git fetch origin
git status
git log --oneline --graph --all
```

`fetch` 只获取远程更新，不会将其合并到当前分支，也不会修改工作区文件。

## 2. 本地与远程分支发生分叉

双方从共同提交 B 出发，各自产生新的提交：

```text
      C---D  main（本地）
     /
A---B
     \
      E---F  origin/main（远程）
```

此时直接 `git push` 通常会因 non-fast-forward 被拒绝，需要先整合双方的提交。整合前应提交或妥善暂存尚未提交的修改。

### 2.1 Merge（合并）

```bash
git pull --no-rebase
git push
```

合并后的提交历史：

```text
      C---D---M  main
     /       /
A---B---E---F  origin/main（push 前）
```

Merge 保留双方原有提交及其 commit ID，并创建一个具有两个父提交的合并提交 M。适合需要保留真实分支历史的场景。

### 2.2 Rebase（变基）

```bash
git pull --rebase
git push
```

变基后的提交历史：

```text
A---B---E---F---C'---D'  main
            ↑
       origin/main（push 前）
```

Rebase 将本地独有的提交 C、D 重新应用到远程最新提交 F 之后，生成新的提交 C'、D'。提交历史更加线性，但被重新应用的提交 ID 会发生变化。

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

冲突标记示例：

```text
<<<<<<< HEAD
当前一侧的内容
=======
另一侧的内容
>>>>>>> commit-id
```

注意：Merge 和 Rebase 中 HEAD 所代表的一侧不同，不能仅凭 HEAD 判断哪一部分是自己的修改。

### Merge 冲突

手动修改冲突文件，删除冲突标记并保留正确的代码，然后执行：

```bash
git add <冲突文件>
git merge --continue
git push
```

取消本次合并：`git merge --abort`。

### Rebase 冲突

手动解决冲突后执行：

```bash
git add <冲突文件>
git rebase --continue
```

如果后续提交仍有冲突，重复上述步骤，直到变基完成，再执行 `git push`。

取消本次变基：`git rebase --abort`。

## 4. 日常开发推荐流程

对于个人项目中尚未共享的本地提交，可以采用 Rebase 同步策略：

```bash
# 开始开发前同步远程分支
git pull --rebase

# 完成代码修改后提交
git add .
git commit -m "Update project"

# 防止开发期间远程分支产生新的提交
git pull --rebase

# 确认整合后的代码正确，再推送
git push
```

为当前仓库配置默认 pull 策略：

```bash
git config pull.rebase true
```

配置后，普通 `git pull` 默认采用 Rebase 策略。

## 5. 注意事项

- `git commit` 只提交到本地仓库，`git push` 才会更新远程仓库。
- `git pull` 可以理解为 `git fetch` 加上后续的整合操作，具体采用 Merge 还是 Rebase 取决于参数及配置。
- 整合完成后应检查代码并运行必要的测试，再推送。
- 不要使用 `git push --force` 或 `git reset --hard` 作为解决分支分叉的常规手段，否则可能覆盖远程历史或丢失本地修改。
