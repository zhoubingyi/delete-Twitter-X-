(async function () {
	"use strict";

	const config = {
		maxLoops: 100,
		menuTimeout: 2500,
		confirmTimeout: 3000,
		pageLoadDelay: 1800,
		betweenActionsDelay: 250,
		afterDeleteMin: 3000,
		afterDeleteMax: 6000,
		errorDelay: 900,
		stuckLimit: 4,
	};

	const state = {
		deleted: 0,
		skipped: 0,
		failures: 0,
		seenTweets: new WeakSet(),
		attempts: new WeakMap(),
		targetUsername: getTargetUsernameFromUrl(),
		stop: false,
	};

	const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

	function log(message) {
		console.log(`[delete-x] ${message}`);
	}

	function warn(message, error) {
		console.warn(`[delete-x] ${message}`, error || "");
	}

	function normalizeText(value) {
		return (value || "").replace(/\s+/g, " ").trim().toLowerCase();
	}

	function isVisible(element) {
		if (!element) return false;
		const rect = element.getBoundingClientRect();
		const style = window.getComputedStyle(element);
		return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
	}

	function getTargetUsernameFromUrl() {
		const reservedPaths = new Set([
			"compose",
			"explore",
			"home",
			"i",
			"messages",
			"notifications",
			"search",
			"settings",
		]);
		const username = location.pathname.split("/").filter(Boolean)[0];

		if (!username || reservedPaths.has(username.toLowerCase())) return null;
		return username.toLowerCase();
	}

	const tweetSelector = 'article, [role="article"], [data-testid="tweet"]';
	const moreSelector = 'button[data-testid="caret"], button[data-slot="xds-menu-trigger"], button[aria-haspopup="menu"], button[aria-label="More"], button[aria-label="更多"], button[aria-label="More options"]';

	function isMoreButton(button) {
		const label = normalizeText(button.getAttribute("aria-label"));
		return button.dataset.testid === "caret" ||
			["more", "more options", "更多", "更多选项"].includes(label) ||
			!!button.querySelector('use[href="#icon-more-dots-hor"]');
	}

	function belongsToTweet(element, tweet) {
		for (let node = element.parentElement; node && node !== tweet; node = node.parentElement) {
			if (node.matches(tweetSelector + ', div[role="link"]')) return false;
		}
		return tweet.contains(element);
	}

	function getTweetUsername(tweet) {
		const profile = [...tweet.querySelectorAll('[data-testid="User-Name"] a[href]')]
			.find((link) => belongsToTweet(link, tweet) && link.origin === location.origin && /^\/\w+\/?$/.test(link.pathname));
		if (profile) return profile.pathname.split("/")[1].toLowerCase();

		const authors = new Set();
		for (const link of tweet.querySelectorAll('a[href*="/status/"]')) {
			if (link.origin !== location.origin || !belongsToTweet(link, tweet)) continue;
			const match = link.pathname.match(/^\/(\w+)\/status\/\d+\/?$/);
			if (!match || match[1] === "i") continue;
			const author = match[1].toLowerCase();
			if (link.querySelector("time")) return author;
			authors.add(author);
		}
		return authors.size === 1 ? [...authors][0] : null;
	}

	function getTweetContainer(button) {
		const article = button.closest(tweetSelector);
		if (article) return article;

		// For layouts without an article, stop before crossing into another post.
		for (let node = button.parentElement; node && !node.matches('main, [role="main"], body'); node = node.parentElement) {
			if (node.querySelector(tweetSelector)) break;
			if ([...node.querySelectorAll(moreSelector)].filter(isMoreButton).length !== 1) break;
			if (node.querySelector('a[href*="/status/"], [data-testid="User-Name"]') && getTweetUsername(node)) return node;
			if (node.matches('div[role="link"]')) break;
		}
		return null;
	}

	function isTargetTweet(tweet) {
		if (!state.targetUsername) return false;
		return getTweetUsername(tweet) === state.targetUsername;
	}

	function dispatchEscape() {
		document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
	}

	function safeClick(element) {
		if (!element) return;

		const targetWindow = element.ownerDocument?.defaultView;
		const MouseEventConstructor = targetWindow?.MouseEvent || MouseEvent;

		for (const eventName of ["mouseover", "mousedown", "mouseup"]) {
			try {
				element.dispatchEvent(
					new MouseEventConstructor(eventName, {
						bubbles: true,
						cancelable: true,
						view: targetWindow,
					})
				);
			} catch (error) {
				element.dispatchEvent(new MouseEventConstructor(eventName, { bubbles: true, cancelable: true }));
			}
		}

		element.click();
	}

	async function waitFor(conditionFn, timeout = 1500, interval = 80) {
		const startedAt = Date.now();

		while (Date.now() - startedAt < timeout) {
			const result = conditionFn();
			if (result) return result;
			await delay(interval);
		}

		return null;
	}

	function getVisibleTweets() {
		const buttons = [...document.querySelectorAll(moreSelector)].filter(isMoreButton);
		const containers = [...new Set(buttons.map(getTweetContainer).filter(Boolean))];
		const visible = containers.filter(isVisible);
		const matches = visible.filter(isTargetTweet);
		if (!matches.length) {
			const known = visible.filter((tweet) => getTweetUsername(tweet)).length;
			log(`诊断 | 更多按钮 ${buttons.length} | 帖子容器 ${containers.length} | 可见 ${visible.length} | 已识别作者 ${known} | 匹配 @${state.targetUsername} 0`);
		}
		return matches;
	}

	function findTweetMenuButton(tweet) {
		return [...tweet.querySelectorAll(moreSelector)].find((button) =>
			isMoreButton(button) && belongsToTweet(button, tweet) && isVisible(button)
		);
	}

	function getOpenMenu(button) {
		const controls = button.getAttribute("aria-controls");
		const menus = [...document.querySelectorAll('[role="menu"], [data-slot="xds-menu-content"]')]
			.filter((menu) => !menu.hasAttribute("data-closed") && isVisible(menu));

		if (controls) return menus.find((menu) => menu.id === controls);
		const linked = menus.find((menu) => button.id && menu.getAttribute("aria-labelledby") === button.id);
		if (linked || button.dataset.slot === "xds-menu-trigger") return linked;

		// Older menus have no explicit association with their trigger.
		if (menus.length === 1 && !menus[0].hasAttribute("aria-labelledby")) return menus[0];
	}

	function isDeleteAction(element) {
		const text = normalizeText(element.innerText || element.textContent);
		return isVisible(element) && ["delete", "删除"].includes(text);
	}

	function findDeleteMenuItem(menu) {
		return [...menu.querySelectorAll('[role="menuitem"], [data-slot="xds-menu-item"]')].find(isDeleteAction);
	}

	function findConfirmButton() {
		const selector = '[data-testid="confirmationSheetConfirm"], :is([role="dialog"], [role="alertdialog"], dialog) :is(button, [role="button"])';
		return [...document.querySelectorAll(selector)].find(isDeleteAction);
	}

	async function openTweetMenu(tweet, button) {
		tweet.scrollIntoView({ behavior: "instant", block: "center" });
		await delay(config.betweenActionsDelay);

		for (let attempt = 0; attempt < 2; attempt++) {
			if (!button.isConnected || !isTargetTweet(tweet)) return null;
			if (button.getAttribute("aria-expanded") !== "true" && !button.hasAttribute("data-popup-open")) {
				safeClick(button);
			}
			const menu = await waitFor(() => getOpenMenu(button), config.menuTimeout);
			if (menu) return menu;
			dispatchEscape();
			await delay(config.betweenActionsDelay);
		}
		return null;
	}

	async function waitForTweetRemoved(tweet) {
		return waitFor(() => !document.body.contains(tweet) || !isVisible(tweet), 2500);
	}

	async function deleteTweet(tweet) {
		if (state.seenTweets.has(tweet)) return "seen";

		const attempts = state.attempts.get(tweet) || 0;
		if (attempts >= 3) {
			state.seenTweets.add(tweet);
			return "max-attempts-reached";
		}

		state.attempts.set(tweet, attempts + 1);

		const menuButton = findTweetMenuButton(tweet);
		if (!menuButton) {
			state.seenTweets.add(tweet);
			return "no-menu";
		}

		const menu = await openTweetMenu(tweet, menuButton);
		if (!menu) return "menu-not-opened";

		const deleteItem = await waitFor(() => findDeleteMenuItem(menu), config.menuTimeout);
		if (!deleteItem) {
			dispatchEscape();
			return "delete-option-not-found";
		}

		safeClick(deleteItem);

		const confirmButton = await waitFor(findConfirmButton, config.confirmTimeout);
		if (!confirmButton) {
			dispatchEscape();
			return "confirm-not-found";
		}

		safeClick(confirmButton);
		if (!(await waitForTweetRemoved(tweet))) return "removal-unverified";
		const { afterDeleteMin, afterDeleteMax } = config;
		await delay(afterDeleteMin + Math.floor(Math.random() * (afterDeleteMax - afterDeleteMin + 1)));

		state.deleted += 1;
		state.seenTweets.add(tweet);
		return "deleted";
	}

	async function processVisibleTweets() {
		const tweets = getVisibleTweets();
		let deletedThisPass = 0;

		log(`找到 ${tweets.length} 条可见推文 / Found ${tweets.length} visible tweets`);

		for (const tweet of tweets) {
			if (state.stop) break;

			try {
				const result = await deleteTweet(tweet);

				if (result === "deleted") {
					deletedThisPass += 1;
					log(`已删除第 ${state.deleted} 条 / Deleted tweet #${state.deleted}`);
				} else if (result !== "seen") {
					state.skipped += 1;
					log(`跳过：${result} / Skipped: ${result}`);
				}
			} catch (error) {
				state.failures += 1;
				warn(`删除失败 / Deletion failed: ${error.message}`, error);
				dispatchEscape();
				await delay(config.errorDelay);
			}
		}

		return deletedThisPass;
	}

	function scrollForMoreContent(loopIndex) {
		const viewportScroll = Math.max(window.innerHeight * 0.9, 700);
		const deletedBoost = Math.floor(state.deleted / 5) * 300;
		const loopBoost = Math.min(loopIndex * 80, 800);

		window.scrollBy({ top: viewportScroll + deletedBoost + loopBoost, behavior: "smooth" });
	}

	async function autoScrollAndDelete() {
		let stuckCount = 0;
		let previousHeight = document.body.scrollHeight;

		window.__deleteXStop = () => {
			state.stop = true;
			log("收到停止信号 / Stop requested");
		};

		log("v1.0.5 开始执行。需要停止时，在控制台运行 window.__deleteXStop() / Started. Run window.__deleteXStop() to stop.");

		if (!state.targetUsername) {
			warn("无法从当前 URL 识别用户名，请在自己的 Profile 或 Replies 页面运行脚本 / Unable to detect username from URL.");
			return;
		}

		log(`目标用户名：@${state.targetUsername} / Target username: @${state.targetUsername}`);

		for (let i = 0; i < config.maxLoops && !state.stop; i += 1) {
			const deletedThisPass = await processVisibleTweets();
			const currentHeight = document.body.scrollHeight;

			if (deletedThisPass === 0 && currentHeight <= previousHeight) {
				stuckCount += 1;
			} else {
				stuckCount = 0;
			}

			if (stuckCount >= config.stuckLimit) {
				log("连续多轮没有新内容或删除进展，自动停止 / No progress for several passes, stopping.");
				break;
			}

			previousHeight = currentHeight;
			scrollForMoreContent(i);
			log("向下滚动加载更多内容 / Scrolling to load more content");
			await delay(config.pageLoadDelay);
		}

		log(
			`完成：已删除 ${state.deleted} 条，跳过 ${state.skipped} 条，失败 ${state.failures} 次 / Done: deleted ${state.deleted}, skipped ${state.skipped}, failures ${state.failures}`
		);
	}

	await autoScrollAndDelete();
})();
