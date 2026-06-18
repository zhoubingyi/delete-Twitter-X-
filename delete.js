(async function () {
	"use strict";

	const config = {
		maxLoops: 100,
		menuTimeout: 2500,
		confirmTimeout: 3000,
		pageLoadDelay: 1800,
		betweenActionsDelay: 250,
		afterDeleteDelay: 900,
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

	function getTweetUsername(tweet) {
		const userNameBlock = tweet.querySelector('[data-testid="User-Name"]');
		const profileLink = userNameBlock?.querySelector('a[href^="/"]:not([href*="/status/"])');
		const username = profileLink?.getAttribute("href")?.split("/").filter(Boolean)[0];

		return username ? username.toLowerCase() : null;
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
		return [...document.querySelectorAll('article[data-testid="tweet"]')].filter(
			(tweet) => isVisible(tweet) && isTargetTweet(tweet)
		);
	}

	function findTweetMenuButton(tweet) {
		const buttons = [
			...tweet.querySelectorAll(
				[
					'button[data-testid="caret"]',
					'button[aria-haspopup="menu"]',
					'button[aria-label="More"]',
					'button[aria-label="更多"]',
					'button[aria-label="More options"]',
				].join(",")
			),
		];

		return buttons.find((button) => {
			const label = normalizeText(button.getAttribute("aria-label"));
			const testId = button.getAttribute("data-testid");
			const expanded = button.getAttribute("aria-expanded");
			const looksLikeMenu = testId === "caret" || label.includes("more") || label.includes("更多");

			return looksLikeMenu && expanded !== "true" && isVisible(button);
		});
	}

	function getOpenMenu() {
		const menus = [...document.querySelectorAll('div[role="menu"]')].filter(isVisible);
		return menus[menus.length - 1] || null;
	}

	function findDeleteMenuItem(menu) {
		const menuItems = [...menu.querySelectorAll('[role="menuitem"]')].filter(isVisible);

		return menuItems.find((item) => {
			const text = normalizeText(item.innerText || item.textContent);
			return text.includes("delete") || text.includes("删除");
		});
	}

	function findConfirmButton() {
		const candidates = [
			'[data-testid="confirmationSheetConfirm"]',
			'[data-testid="tweetButton"]',
			'button[role="button"]',
		];

		return candidates
			.flatMap((selector) => [...document.querySelectorAll(selector)])
			.find((button) => {
				const text = normalizeText(button.innerText || button.textContent);
				const testId = button.getAttribute("data-testid");
				return isVisible(button) && (testId === "confirmationSheetConfirm" || text === "delete" || text === "删除");
			});
	}

	async function openTweetMenu(tweet, button) {
		tweet.scrollIntoView({ behavior: "instant", block: "center" });
		await delay(config.betweenActionsDelay);

		safeClick(button);
		let menu = await waitFor(getOpenMenu, config.menuTimeout);
		if (menu) return menu;

		dispatchEscape();
		await delay(config.betweenActionsDelay);

		safeClick(button);
		return waitFor(getOpenMenu, config.menuTimeout);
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
		await waitForTweetRemoved(tweet);
		await delay(config.afterDeleteDelay);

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
				await delay(config.afterDeleteDelay);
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

		log("开始执行。需要停止时，在控制台运行 window.__deleteXStop() / Started. Run window.__deleteXStop() to stop.");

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
