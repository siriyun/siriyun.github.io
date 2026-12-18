---
title: 更换 Hexo 博客头像和添加文章配图
date: 2026-12-19 03:30:03
collection: 个人博客搭建记录
collection_order: 3
categories:
  - 技术教程
tags:
  - Hexo
  - NexT
  - Markdown
  - GitHub Pages
---

本站侧栏的个人头像保存在 `source/images/profile/avatar.png`，但 NexT 主题配置里填写的是 `/images/profile/avatar.png`。两个路径相差一个 `source`，原因在于 Hexo 会把源文件目录中的图片复制到网站的对应位置。

文章配图也遵循这条规则。以本站的 Google Play 教程为例，一张截图从上传到显示在正文中，只需要确定文件的存放位置，再在 Markdown 中引用它的访问路径。

## 一、区分图片的存放位置和访问路径

本站部署在 [https://siriyun.github.io/](https://siriyun.github.io/)，网站根路径为 `/`。头像和文章配图都放在 `source/images/` 下，按用途分开管理。

| 用途     | 仓库中的文件路径                         | 网页中的访问路径                   |
| -------- | ---------------------------------------- | ---------------------------------- |
| 侧栏头像 | `source/images/profile/avatar.png`       | `/images/profile/avatar.png`       |
| 教程截图 | `source/images/posts/google-play/01.png` | `/images/posts/google-play/01.png` |

每篇文章可以在 `posts/` 下使用一个独立目录。这样，即使两篇教程都把第一张截图命名为 `01.png`，文件也不会互相覆盖。删除文章时，还可以按目录检查哪些图片已不再使用。

如果博客部署在 `https://用户名.github.io/仓库名/` 这样的子路径下，直接使用以 `/images/` 开头的链接会指向域名根目录。此时应根据实际部署路径调整图片链接。

## 二、更换 NexT 侧栏头像

本站原先使用 NexT 自带的 `logo.svg`。SVG 是一种矢量图片格式，可以直接换成 PNG 或 JPG 照片，无需编辑 SVG 文件。

1. 将照片裁剪为正方形，避免圆形边框遮住主体。
2. 将照片保存为 `source/images/profile/avatar.png`。
3. 打开博客根目录下的 `_config.next.yml`，找到已有的 `avatar` 配置，修改为以下内容。

```yaml
avatar:
  url: /images/profile/avatar.png
  rounded: true
```

`url` 指定头像地址，`rounded: true` 让头像以圆形显示。若要保留方形外观，将其改为 `false`。

以后更换头像时，只要新图片的格式和文件名保持不变，直接替换原文件即可。如果使用 JPG 照片，可以将文件保存为 `avatar.jpg`，同时把 `url` 的末尾改为 `avatar.jpg`。

## 三、在 Markdown 正文中插入截图

以 `Google-Play绑定银联教程.md` 为例，先将两张截图分别保存为 `source/images/posts/google-play/01.png` 和 `02.png`。涉及付款信息的截图，上传前应遮挡银行卡号、手机号和验证码等敏感内容。

打开 `source/_posts/` 下的文章，在对应步骤下方插入图片，示例如下。

```markdown
## 一、打开个人中心

打开 Google Play，点击右上角的个人头像。

![Google Play 首页右上角的个人头像](/images/posts/google-play/01.png)

## 二、进入付款设置

在个人中心中选择“付款和订阅”。

![个人中心菜单中的“付款和订阅”入口](/images/posts/google-play/02.png)
```

方括号中填写图片的替代文本，圆括号中填写访问路径。替代文本应说明截图中需要关注的内容，方便使用屏幕阅读器的读者理解操作步骤。

如果手机截图在电脑上显示过大，可以将对应的 Markdown 图片语句换成 HTML，限制显示宽度。

```html
<img src="/images/posts/google-play/01.png"
     alt="Google Play 首页右上角的个人头像"
     style="display: block; width: 300px; max-width: 100%; height: auto; margin: 0 auto;">
```

这段代码将截图居中显示，宽度最多为 300 像素。当正文区域更窄时，图片会按比例缩小。

## 四、上传图片并检查发布结果

### 通过 GitHub 网页上传

1. 打开[博客源码仓库](https://github.com/siriyun/siriyun.github.io)，进入 `main` 分支的 `source/images/` 目录。
2. 更换头像时进入 `profile/`，添加教程截图时进入 `posts/google-play/`。如果截图目录尚未创建，可在 `source/` 下选择 `Add file → Create new file`，输入 `images/posts/google-play/.gitkeep` 并提交空文件。
3. 在目标目录中选择 `Add file → Upload files`，上传图片并点击 `Commit changes`。
4. 图片提交后，再编辑相应的主题配置或文章。先上传图片，可以避免新文章发布时引用尚不存在的文件。

### 在本地预览后发布

在博客根目录打开 PowerShell，运行以下命令。

```powershell
npm run server
```

打开 [本地博客](http://localhost:4000/)，进入文章详情页，检查侧栏头像和正文截图。修改主题配置后，如果预览没有更新，可按 `Ctrl + C` 停止服务，再重新启动。

确认显示正常后，将图片和引用它的文件一起提交。例如，为 Google Play 教程添加截图时，可以执行以下命令。

```powershell
git add -- source/images/posts/google-play/ "source/_posts/Google-Play绑定银联教程.md"
git diff --cached --stat
git commit -m "为 Google Play 绑定银联教程添加截图"
git push origin main
```

两种方式都会在 `main` 分支更新后触发自动部署。打开 [GitHub Actions](https://github.com/siriyun/siriyun.github.io/actions)，确认对应提交的 `build` 和 `deploy` 均已成功，再访问线上文章。

## 五、图片无法显示时如何排查

先在浏览器中直接访问图片地址。例如，检查头像时打开 `https://siriyun.github.io/images/profile/avatar.png`。

| 现象                             | 检查方法                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------ |
| 图片地址返回 404                 | 检查图片是否已提交到 `main`，部署是否完成，以及路径中是否多写了 `source/`      |
| 图片能单独打开，正文中却不显示   | 对照实际地址检查 Markdown 中的路径，确认方括号前有英文感叹号 `!`               |
| Windows 本地正常，发布后图片丢失 | 逐字核对目录、文件名和扩展名的大小写，例如 `01.PNG` 和 `01.png`                |
| 同名替换后仍显示旧头像           | 确认部署成功后按 `Ctrl + F5` 强制刷新，必要时更换文件名并同步更新 `avatar.url` |

本文采用 Hexo 的全局资源文件夹方案，无需开启 `post_asset_folder`。其他图片管理方式可参考 [Hexo 官方文档《资源文件夹》](https://hexo.io/zh-cn/docs/asset-folders)。
