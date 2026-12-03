# Morrow 慢慢 · 情绪日记

一个轻量的情绪记录与自我关怀网页原型，面向希望低门槛观察日常情绪的年轻人。

## 目前包含

- 情绪打卡、感受强度、自由书写和触发因素记录
- 浏览器本地保存、历史记录和近 7 天情绪回顾
- 基于用户自己选择的情绪提供温和的自我关怀建议
- 呼吸练习、音乐入口和散步计时
- 响应式布局与支持资源入口

这是一个前端原型，不提供诊断或治疗。记录只保存在使用者当前浏览器的 `localStorage`，清除浏览器数据会删除记录。

## GitHub Pages

仓库通过 `.github/workflows/pages.yml` 使用 GitHub Actions 发布。首次部署时，在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。之后向 `main` 分支推送更新会自动部署。
