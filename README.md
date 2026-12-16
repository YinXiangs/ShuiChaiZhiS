# 风格化水材质 · UE 5.6

**注意**　此版本按字节还原上传的 RAR，保留了 Android 文件服务的 SecurityToken、本机日志、缓存和编辑器设置。若要公开，请优先使用移除了这些内容的发布版网站。

首页是场景插画。点击「工程内容」可查看资源清单、工程缩略图和文件校验值。

## 在 GitHub Pages 上发布

1. 解压网站压缩包。打开包含 `index.html` 的目录。网页、样式、脚本、`images` 和 `parts` 在同一层。无需安装依赖、配置仓库名或运行构建。
2. 公开仓库和网页上的资源可以被他人下载。上传前请确认工程内容适合公开，且你有权分发项目内的素材。
3. 新建一个 GitHub 仓库。打开 **Add file → Upload files**，将解压后的所有文件和文件夹拖进上传区，提交到 `main` 分支。首次创建空仓库也可用 **uploading an existing file**。不要把外层网站 ZIP 当作网站上传。仓库根目录应直接显示 `index.html`、`images/` 和 `parts/`。
4. 若一次上传失败，可以先上传网页和图片，再分批上传 `parts` 中的文件，确保全部 8 个 .bin 文件直接位于 `parts/` 下。也可以用 GitHub Desktop 提交并推送整个目录。无需再上传完整的工程压缩包。
5. 在仓库 **Settings → Pages** 中，选择 **Deploy from a branch**、**main** 和 **/(root)**，点击 **Save**。部署完成后，使用 **Visit site** 打开网页。项目站点地址通常形如 `https://用户名.github.io/仓库名/`。
6. 点击「下载工程包」。网页会下载分片，逐个核对 SHA-256，并按顺序合成一个文件。访客无需手动合并。使用「分享页面」可复制当前下载页网址。

[GitHub Pages 发布源设置](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [文件大小说明](https://docs.github.com/zh/repositories/working-with-files/managing-large-files/about-large-files-on-github) · [Pages 用量限制](https://docs.github.com/zh/pages/getting-started-with-github-pages/github-pages-limits)

## 测试和排查

- 双击 `index.html` 可在本地预览。浏览器限制本地网页直接读取磁盘，测试下载时请在文件选择框中进入 `parts` 文件夹，全选 8 个 .bin 文件。各分片仅在本机读取。正式的 HTTPS 页面会自动请求它们。
- 如已安装 Python，也可以在网站目录运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地预览](http://127.0.0.1:8000/) 测试线上下载流程。
- 下载需要现代浏览器、JavaScript 和 HTTPS 或本机回环地址。暂停和失败重试仅保留当前页中已经校验通过的分片，刷新或关闭页面后需要重新开始。
- 如果显示校验失败，请核对 `parts/` 中的 8 个分片和 `package.js` 是否来自同一版本，保持文件名和目录层级不变。不要把这些分片设为 Git LFS 指针。
- 启动工程需 Unreal Engine 5.6。完整解压后打开 `风格化水材质.uproject`，水体示例位于 `Content/SoStylized/Maps/Water`。

## 访客下载的文件

| 项目 | 内容 |
| --- | --- |
| 文件名 | `风格化水材质.rar` |
| 文件大小 | 162,746,303 字节（155.2 MiB） |
| SHA-256 | `fa42513a591ee89ea7a4fc20e405f0dac68f51e09fd7a183e600d5ea5d67009f` |
