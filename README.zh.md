# Delete X Tweets Safely - Tampermonkey 批量删除 X/Twitter 推文脚本

> 一个用于 X/Twitter 网页端的 Tampermonkey userscript，可以手动批量删除自己的推文和回复。

关键词：Tampermonkey、Userscript、X、Twitter、批量删除推文、删除 Tweets、删除 Replies、Tweet deleter。

仓库地址：[https://github.com/zhoubingyi/delete-Twitter-X-](https://github.com/zhoubingyi/delete-Twitter-X-)

一键安装地址：[delete-x-tampermonkey.user.js](https://github.com/zhoubingyi/delete-Twitter-X-/raw/main/delete-x-tampermonkey.user.js)

## 🧩 功能特色

- 手动点击开始，不会安装后自动删除
- 开始前二次确认，降低误操作风险
- 页面右下角提供开始 / 停止控制面板
- 只处理当前 Profile 或 Replies 页面中匹配目标用户名的推文
- 自动点击更多菜单、删除按钮和确认按钮
- 出错自动重试，连续无进展时自动停止
- 支持 `x.com` 和 `twitter.com`
- 支持中文和英文界面的删除入口

---

## 🧭 支持的删除类型

| 类型     | 是否支持 | 执行页面               |
|----------|----------|------------------------|
| 原创推文 | ✅ 支持  | 个人主页（Profile 页） |
| 回复评论 | ✅ 支持  | 回复页面（Replies 页） |
| 转推     | ❌ 不支持 | —                      |
| 点赞     | ❌ 不支持 | —                      |

> 删除“回复”需要进入你个人主页的 **Replies** 页面，然后运行脚本。

---

## 🌐 使用环境与文件

- Twitter 网页端（desktop web）
- 需要登录你的账号，并访问需要删除内容的页面
- 浏览器需支持 JavaScript ES6+
- 推荐使用 Tampermonkey 安装 [`delete-x-tampermonkey.user.js`](./delete-x-tampermonkey.user.js)
- `delete.js` 保留为控制台版本，适合调试或手动粘贴运行

---

## 🚀 使用方法

### Tampermonkey 插件版

1. 安装浏览器扩展 [Tampermonkey](https://www.tampermonkey.net/)
2. 打开一键安装地址：[delete-x-tampermonkey.user.js](https://github.com/zhoubingyi/delete-Twitter-X-/raw/main/delete-x-tampermonkey.user.js)
3. Tampermonkey 会打开安装页面，点击 `Install` / `安装`
4. 打开 `https://x.com/` 或 `https://twitter.com/`
5. 进入你自己的 Profile 页面或 Replies 页面
6. 页面右下角会出现 `Delete X` 控制面板
7. 点击「开始删除」，确认弹窗后开始执行
8. 需要中断时点击「停止」

> 插件版不会自动开始删除，必须手动点击「开始删除」并二次确认。

### 手动复制安装

如果浏览器没有自动弹出 Tampermonkey 安装页面：

1. 打开 Tampermonkey 管理面板
2. 点击 `+` 新建脚本
3. 删除默认代码
4. 复制 [`delete-x-tampermonkey.user.js`](./delete-x-tampermonkey.user.js) 的全部内容
5. 粘贴后保存

### 控制台版

1. 打开浏览器，登录你的 Twitter 账号  
2. 删除原创推文：访问你的「个人主页」  
3. 删除回复评论：访问你的「Replies」页面  
4. 按 `F12` 或 `Cmd+Option+I` 打开开发者工具，切换到「Console 控制台」  
5. 粘贴脚本并回车执行，脚本将自动开始清理推文或回复  

> 控制台中将显示中英双语的实时删除进度提示。

---

## 🔄 自动更新

Tampermonkey 版本已经配置：

```js
// @downloadURL  https://raw.githubusercontent.com/zhoubingyi/delete-Twitter-X-/main/delete-x-tampermonkey.user.js
// @updateURL    https://raw.githubusercontent.com/zhoubingyi/delete-Twitter-X-/main/delete-x-tampermonkey.user.js
```

以后只要把新版本推送到 GitHub 的 `main` 分支，Tampermonkey 就可以检查并更新脚本。

---

## 🔎 如何让别人搜到

- GitHub 搜索关键词可以搜：`Delete X Tweets Safely`、`Tampermonkey Twitter delete tweets`、`X bulk tweet deleter`
- 推荐在 GitHub 仓库设置 Topics：`tampermonkey`、`userscript`、`twitter`、`x`、`tweet-deleter`
- 想让 Tampermonkey 用户更容易发现，可以再发布到 [Greasy Fork](https://greasyfork.org/)

---

## ⚠️ 注意事项

- 推文删除不可撤销，请谨慎使用  
- 转推和点赞目前尚不支持  
- 插件版请只在自己的 Profile 或 Replies 页面点击「开始删除」
- 执行过程中请勿刷新页面或跳转页面  
- 若页面加载较慢，可调高脚本内 `delay` 参数  
- X/Twitter 页面结构经常变动，如果按钮找不到，需要更新选择器

---

## ✅ 已完成

- [x] 支持删除原创推文  
- [x] 支持删除评论 / 回复（需在 Replies 页面执行）  
- [x] 每删除 5 条自动加大滚动范围  
- [x] 中英双语提示输出  
- [x] 跳过错误，自动重试  
- [x] 支持中英文界面
- [x] Tampermonkey 插件封装

---

## 🔧 待办事项

- [ ] ❌ 支持删除 **转推（Retweets）**
- [ ] ❌ 支持取消 **点赞（Unlike Tweets）**
- [ ] ⏳ 自动识别当前内容类型（原创 / 回复 / 转推）
- [x] 提供 UI 控制面板开始 / 停止删除
- [x] 浏览器插件化

---

## ⚖️ 免责声明

本脚本仅用于学习和个人用途，删除操作不可逆。  
请谨慎使用，作者不对任何因使用本脚本造成的后果负责。

---
