# siriyun.github.io

## 合集

在文章顶部的 YAML 区域填写合集名和阅读顺序，例如

```yaml
collection: Google Play 使用指南
collection_order: 1
```

同名文章会自动出现在同一合集。序号从小到大排列，未填写序号的排在最后，同序号按发布时间从早到晚排列。留空 `collection` 即可让文章独立发布。

运行 `npm run build` 后，访问 `/collections/` 查看全部合集。
