📄 This README is available in: [中文 (简体)](./README.zh.md) | English (current)

# Delete X Tweets Safely - Tampermonkey Bulk Tweet Deleter

> A Tampermonkey userscript for manually bulk-deleting your own X/Twitter tweets and replies from the web app.

Keywords: Tampermonkey, userscript, X, Twitter, bulk delete tweets, delete Tweets, delete Replies, tweet deleter.

Repository: [https://github.com/zhoubingyi/delete-Twitter-X-](https://github.com/zhoubingyi/delete-Twitter-X-)

Install URL: [delete-x-tampermonkey.user.js](https://github.com/zhoubingyi/delete-Twitter-X-/raw/main/delete-x-tampermonkey.user.js)

## 🧩 Features

- Manual start only; the script never deletes immediately after installation
- Confirmation prompt before a deletion run starts
- Floating start / stop control panel in the bottom-right corner
- Only handles tweets that match the current Profile or Replies page username
- Opens the tweet menu, clicks delete, and confirms deletion
- Retries transient failures and stops automatically when no progress is detected
- Supports `x.com` and `twitter.com`
- Supports English and Chinese delete menu labels

---

## 🧭 Supported Deletion Types

| Type           | Supported | Run Script on Page     |
|----------------|-----------|------------------------|
| Original Tweets | ✅ Yes    | Profile page           |
| Replies         | ✅ Yes    | Replies tab (Profile)  |
| Retweets        | ❌ No     | —                      |
| Likes (Unlike)  | ❌ No     | —                      |

> To delete replies, go to your **Replies tab** under your Twitter profile, then run the script there.

---

## 🌐 Requirements And Files

- Twitter on desktop browser  
- Logged-in account  
- JavaScript-enabled browser (ES6+)
- Tampermonkey is recommended for [`delete-x-tampermonkey.user.js`](./delete-x-tampermonkey.user.js)
- `delete.js` is kept as the console version for debugging or manual execution

---

## 🚀 How to Use

### Tampermonkey Version

1. Install the [Tampermonkey](https://www.tampermonkey.net/) browser extension
2. Open the install URL: [delete-x-tampermonkey.user.js](https://github.com/zhoubingyi/delete-Twitter-X-/raw/main/delete-x-tampermonkey.user.js)
3. Tampermonkey should open the install page; click `Install`
4. Open `https://x.com/` or `https://twitter.com/`
5. Go to your own Profile page or Replies tab
6. Use the `Delete X` panel in the bottom-right corner
7. Click `开始删除`, then confirm the browser prompt
8. Click `停止` if you need to stop the run

> The Tampermonkey version does not auto-delete. You must click start and confirm before deletion begins.

### Manual Install

If the install URL does not open Tampermonkey automatically:

1. Open the Tampermonkey dashboard
2. Click `+` to create a new script
3. Remove the default code
4. Copy all contents from [`delete-x-tampermonkey.user.js`](./delete-x-tampermonkey.user.js)
5. Paste and save

### Console Version

1. Open Twitter and log in to your account  
2. For original tweets: go to your **Profile** page  
3. For replies: go to your **Replies** tab under Profile  
4. Open Developer Tools (`F12` or `Cmd+Option+I`), then go to Console  
5. Paste the script and press Enter – deletion will start automatically  

> You’ll see bilingual logs in the console showing deletion progress.

---

## 🔄 Updates

The Tampermonkey script includes:

```js
// @downloadURL  https://raw.githubusercontent.com/zhoubingyi/delete-Twitter-X-/main/delete-x-tampermonkey.user.js
// @updateURL    https://raw.githubusercontent.com/zhoubingyi/delete-Twitter-X-/main/delete-x-tampermonkey.user.js
```

After new versions are pushed to the GitHub `main` branch, Tampermonkey can check for updates automatically.

---

## 🔎 Discovery

- GitHub search keywords: `Delete X Tweets Safely`, `Tampermonkey Twitter delete tweets`, `X bulk tweet deleter`
- Recommended GitHub topics: `tampermonkey`, `userscript`, `twitter`, `x`, `tweet-deleter`
- For wider userscript discovery, publish the script to [Greasy Fork](https://greasyfork.org/)

---

## ⚠️ Notes

- Deletion is **irreversible** – use with caution  
- Retweets and Likes are **not yet supported**  
- In the Tampermonkey version, only click start on your own Profile or Replies page
- Don’t refresh or navigate away while the script runs  
- Increase the delay in the script if your page loads slowly  
- X/Twitter changes its DOM often; selectors may need updates if buttons stop being detected

---

## ✅ DONE

- [x] Support for deleting original tweets  
- [x] Support for deleting replies (run from Replies tab)  
- [x] Scroll distance increases after every 5 deletions  
- [x] Bilingual (English + Chinese) log output  
- [x] Auto-skip and retry on errors  
- [x] UI support for both English and Chinese Twitter
- [x] Tampermonkey userscript wrapper
- [x] Floating start / stop control panel

---

## 🔧 TODO

- [ ] ❌ Support deleting **Retweets**  
- [ ] ❌ Support unliking **Liked Tweets**  
- [ ] ⏳ Auto-detect current content type (tweet/reply/retweet)  
- [ ] ⏳ Add deletion mode selection to the UI panel

---

## ⚖️ Disclaimer

This script is for **educational and personal use only**.  
Deleting tweets or replies is **permanent and irreversible**.  
Use responsibly. The author is not liable for any data loss or misuse.

---
