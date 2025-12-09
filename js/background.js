// (c) Andrew
// Icon by dunedhel: http://dunedhel.deviantart.com/
// Supporting functions by AdThwart - T. Joseph

//'use strict'; - enable after testing

// Storage wrapper for Manifest V3 compatibility
var localStorage = {};

// Initialize storage from chrome.storage.local
async function initStorage() {
	const data = await chrome.storage.local.get(null);
	Object.assign(localStorage, data);
	return data;
}

// Sync localStorage changes to chrome.storage.local
function syncStorage(key, value) {
	localStorage[key] = value;
	chrome.storage.local.set({ [key]: value });
}

// Override localStorage operations
const localStorageHandler = {
	get(target, prop) {
		return target[prop];
	},
	set(target, prop, value) {
		target[prop] = value;
		chrome.storage.local.set({ [prop]: value });
		return true;
	}
};

var version = chrome.runtime.getManifest().version;
var cloakedTabs = [];
var uncloakedTabs = [];
var contextLoaded = false;
var dpicon = "coffee"; // Default icon
var dptitle = "Decreased Productivity"; // Default title
var blackList, whiteList;

// ----- Supporting Functions

function enabled(tab, dpcloakindex) {
	var dpdomaincheck = domainCheck(extractDomainFromURL(tab.url));
	var dpcloakindex = dpcloakindex || cloakedTabs.indexOf(tab.windowId+"|"+tab.id);
	if ((localStorage["enable"] == "true" || dpdomaincheck == '1') && dpdomaincheck != '0' && (localStorage["global"] == "true" || (localStorage["global"] == "false" && (dpcloakindex != -1 || localStorage["newPages"] == "Cloak" || dpdomaincheck == '1')))) return 'true';
	return 'false';
}
function domainCheck(domain) {
	if (!domain) return '-1';
	if (in_array(domain, whiteList) == '1') return '0';
	if (in_array(domain, blackList) == '1') return '1';
	return '-1';
}
function in_array(needle, haystack) {
	if (!haystack || !needle) return false;
	if (binarySearch(haystack, needle) != -1) return '1';
	if (needle.indexOf('www.') == 0) {
		if (binarySearch(haystack, needle.substring(4)) != -1) return '1';
	}
	for (var i in haystack) {
		if (haystack[i].indexOf("*") == -1 && haystack[i].indexOf("?") == -1) continue;
		if (new RegExp('^(?:www\\.|^)(?:'+haystack[i].replace(/\./g, '\\.').replace(/^\[/, '\\[').replace(/\]$/, '\\]').replace(/\?/g, '.').replace(/\*/g, '[^.]+')+')').test(needle)) return '1';
	}
	return false;
}
function binarySearch(list, item) {
    var min = 0;
    var max = list.length - 1;
    var guess;
	var bitwise = (max <= 2147483647) ? true : false;
	if (bitwise) {
		while (min <= max) {
			guess = (min + max) >> 1;
			if (list[guess] === item) { return guess; }
			else {
				if (list[guess] < item) { min = guess + 1; }
				else { max = guess - 1; }
			}
		}
	} else {
		while (min <= max) {
			guess = Math.floor((min + max) / 2);
			if (list[guess] === item) { return guess; }
			else {
				if (list[guess] < item) { min = guess + 1; }
				else { max = guess - 1; }
			}
		}
	}
    return -1;
}
function extractDomainFromURL(url) {
	if (!url) return "";
	if (url.indexOf("://") != -1) url = url.substr(url.indexOf("://") + 3);
	if (url.indexOf("/") != -1) url = url.substr(0, url.indexOf("/"));
	if (url.indexOf("@") != -1) url = url.substr(url.indexOf("@") + 1);
	if (url.match(/^(?:\[[A-Fa-f0-9:.]+\])(:[0-9]+)?$/g)) {
		if (url.indexOf("]:") != -1) return url.substr(0, url.indexOf("]:")+1);
		return url;
	}
	if (url.indexOf(":") > 0) url = url.substr(0, url.indexOf(":"));
	return url;
}
function domainHandler(domain,action) {
	// Initialize local storage
	if (typeof(localStorage['whiteList'])=='undefined') localStorage['whiteList'] = JSON.stringify([]);
	if (typeof(localStorage['blackList'])=='undefined') localStorage['blackList'] = JSON.stringify([]);
	var tempWhitelist = JSON.parse(localStorage['whiteList']);
	var tempBlacklist = JSON.parse(localStorage['blackList']);
	
	// Remove domain from whitelist and blacklist
	var pos = tempWhitelist.indexOf(domain);
	if (pos>-1) tempWhitelist.splice(pos,1);
	pos = tempBlacklist.indexOf(domain);
	if (pos>-1) tempBlacklist.splice(pos,1);
	
	switch(action) {
		case 0:	// Whitelist
			tempWhitelist.push(domain);
			break;
		case 1:	// Blacklist
			tempBlacklist.push(domain);
			break;
		case 2:	// Remove
			break;
	}
	
	syncStorage('blackList', JSON.stringify(tempBlacklist));
	syncStorage('whiteList', JSON.stringify(tempWhitelist));
	blackList = tempBlacklist.sort();
	whiteList = tempWhitelist.sort();
	return false;
}
// ----- Options
function optionExists(opt) {
	return (typeof localStorage[opt] != "undefined");
}
function defaultOptionValue(opt, val) {
	if (!optionExists(opt)) {
		syncStorage(opt, val);
	}
}
function setDefaultOptions() {
	defaultOptionValue("version", version);
	defaultOptionValue("enable", "true");
	defaultOptionValue("enableToggle", "true");
	defaultOptionValue("hotkey", "CTRL F12");
	defaultOptionValue("paranoidhotkey", "ALT P");
	defaultOptionValue("global", "false");
	defaultOptionValue("newPages", "Uncloak");
	defaultOptionValue("sfwmode", "SFW");
	defaultOptionValue("savedsfwmode", "");
	defaultOptionValue("opacity1", "0.05");
	defaultOptionValue("opacity2", "0.5");
	defaultOptionValue("collapseimage", "false");
	defaultOptionValue("showIcon", "true");
	defaultOptionValue("iconType", "coffee");
	defaultOptionValue("iconTitle", "Decreased Productivity");
	defaultOptionValue("disableFavicons", "false");
	defaultOptionValue("hidePageTitles", "false");
	defaultOptionValue("pageTitleText", "Google Chrome");
	defaultOptionValue("enableStickiness", "false");
	defaultOptionValue("maxwidth", "0");
	defaultOptionValue("maxheight", "0");
	defaultOptionValue("showContext", "true");
	defaultOptionValue("showUnderline", "true");
	defaultOptionValue("removeBold", "false");
	defaultOptionValue("showUpdateNotifications", "true");
	defaultOptionValue("font", "Arial");
	defaultOptionValue("customfont", "");
	defaultOptionValue("fontsize", "12");
	defaultOptionValue("s_bg", "FFFFFF");
	defaultOptionValue("s_link", "000099");
	defaultOptionValue("s_table", "cccccc");
	defaultOptionValue("s_text", "000000");
	defaultOptionValue("customcss", "");
	// fix hotkey shortcut if in old format (if using + as separator instead of space)
	if (localStorage["hotkey"] && localStorage["hotkey"].indexOf('+') != -1) {
		syncStorage("hotkey", localStorage["hotkey"].replace(/\+$/, "APLUSA").replace(/\+/g, " ").replace(/APLUSA/, "+"));
	}
	// delete old option if exists
	if (optionExists("globalEnable")) {
		delete localStorage["globalEnable"];
		chrome.storage.local.remove("globalEnable");
	}
	// delete old option if exists
	if (optionExists("style")) {
		delete localStorage["style"];
		chrome.storage.local.remove("style");
	}
	// set SFW Level to SFW (for new change in v0.46.3)
	if (localStorage["sfwmode"] == "true") {
		syncStorage("sfwmode", "SFW");
	}
	if (!optionExists("blackList")) syncStorage('blackList', JSON.stringify([]));
	if (!optionExists("whiteList")) syncStorage('whiteList', JSON.stringify([]));
}

// Setup context menus
function setupContextMenus() {
	// Remove existing menus first to avoid duplicates
	chrome.contextMenus.removeAll(() => {
		chrome.contextMenus.create({"title": chrome.i18n.getMessage("whitelistdomain"), "contexts": ['action'], "id": "whitelist-domain"});
		chrome.contextMenus.create({"title": chrome.i18n.getMessage("blacklistdomain"), "contexts": ['action'], "id": "blacklist-domain"});
		chrome.contextMenus.create({"title": chrome.i18n.getMessage("removelist"), "contexts": ['action'], "id": "remove-list"});
	});
}

// Context menu click handler
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
	await initStorage(); // Ensure storage is loaded
	if (tab.url.substring(0, 4) != 'http') return;

	if (info.menuItemId === 'whitelist-domain') {
		domainHandler(extractDomainFromURL(tab.url), 0);
		if (localStorage["enable"] == "true") magician('false', tab.id);
	} else if (info.menuItemId === 'blacklist-domain') {
		domainHandler(extractDomainFromURL(tab.url), 1);
		if (localStorage["enable"] == "true") magician('true', tab.id);
	} else if (info.menuItemId === 'remove-list') {
		domainHandler(extractDomainFromURL(tab.url), 2);
		if (localStorage["enable"] == "true")  {
			var flag = 'false';
			if (localStorage['newPages'] == 'Cloak' || localStorage['global'] == 'true') flag = 'true';
			magician(flag, tab.id);
		}
	}
});

// Called by clicking on the context menu item
function newCloak(info, tab) {
	// Enable cloaking (in case its been disabled) and open the link in a new tab
	syncStorage("enable", "true");
	// If it's an image, load the "src" attribute
	if (info.mediaType) chrome.tabs.create({'url': info.srcUrl}, function(tab){ cloakedTabs.push(tab.windowId+"|"+tab.id);recursiveCloak('true', localStorage["global"], tab.id); });
	// Else, it's a normal link, so load the linkUrl.
	else chrome.tabs.create({'url': info.linkUrl}, function(tab){ cloakedTabs.push(tab.windowId+"|"+tab.id);recursiveCloak('true', localStorage["global"], tab.id); });
}
// Add context menu item that shows only if you right-click on links/images.
function dpContext() {
	if (localStorage["showContext"] == 'true' && !contextLoaded) {
		chrome.contextMenus.create({
			"title": chrome.i18n.getMessage("opensafely"),
			"contexts": ['link', 'image'],
			"id": "open-safely"
		}, () => {
			// Ignore error if menu already exists
			if (chrome.runtime.lastError) {
				console.log('Menu already exists:', chrome.runtime.lastError.message);
			}
		});
		contextLoaded = true;
	}
}

// Context menu handler for links/images
chrome.contextMenus.onClicked.addListener((info, tab) => {
	if (info.menuItemId === 'open-safely') {
		newCloak(info, tab);
	}
});
// ----- Main Functions
function checkChrome(url) {
	if (url.substring(0, 6) == 'chrome') return true;
	return false;
}
function hotkeyChange() {
	chrome.windows.getAll({"populate":true}, function(windows) {
		windows.map(function(window) {
			window.tabs.map(function(tab) {
				if (!checkChrome(tab.url)) {
					chrome.scripting.executeScript({
						target: { tabId: tab.id, allFrames: true },
						func: (enableToggle, hotkey, paranoidhotkey) => {
							if (typeof hotkeySet === 'function') {
								hotkeySet(enableToggle, hotkey, paranoidhotkey);
							}
						},
						args: [localStorage["enableToggle"], localStorage["hotkey"], localStorage["paranoidhotkey"]]
					}).catch(() => {}); // Ignore errors for pages where scripts can't run
				}
			});
		});
	});
}
function optionsSaveTrigger(prevglob, newglob) {
	var enable = localStorage["enable"];
	var global = newglob;
	if (prevglob == 'true' && newglob == 'false') {
		global = 'true';
		enable = 'false';
	}
	if (global == 'false') {
		for (var i=cloakedTabs.length-1; i>=0; --i) {
			magician(enable, parseInt(cloakedTabs[i].split("|")[1]));
		}
		if (enable == 'false') cloakedTabs = [];
	} else recursiveCloak(enable, global);
}
function recursiveCloak(enable, global, tabId) {
	if (global == 'true') {
		chrome.windows.getAll({"populate":true}, function(windows) {
			windows.map(function(window) {
				window.tabs.map(function(tab) {
					if (!checkChrome(tab.url)) {
						var enabletemp = enable;
						var dpdomaincheck = domainCheck(extractDomainFromURL(tab.url));
						// Ensure whitelisted or blacklisted tabs stay as they are
						if (enabletemp == 'true' && dpdomaincheck == '0') enabletemp = 'false';
						else if (enabletemp == 'false' && dpdomaincheck == '1') enabletemp = 'true';
						magician(enabletemp, tab.id);
						var dpTabId = tab.windowId+"|"+tab.id;
						var dpcloakindex = cloakedTabs.indexOf(dpTabId);
						var dpuncloakindex = uncloakedTabs.indexOf(dpTabId);
						if (enabletemp == 'false') {
							if (dpuncloakindex == -1) uncloakedTabs.push(dpTabId);
							if (dpcloakindex != -1) cloakedTabs.splice(dpcloakindex, 1);
						} else {
							if (dpcloakindex == -1) cloakedTabs.push(dpTabId);
							if (dpuncloakindex != -1) uncloakedTabs.splice(dpuncloakindex, 1);
						}
					}
				});
			});
		});
	} else {
		if (tabId) magician(enable, tabId);
	}
}
function magician(enable, tabId) {
	if (enable == 'true') {
		const disableFavicons = localStorage["disableFavicons"] == 'true';
		const hidePageTitles = localStorage["hidePageTitles"] == 'true';
		const pageTitleText = localStorage["pageTitleText"];

		chrome.scripting.executeScript({
			target: { tabId: tabId, allFrames: true },
			func: (disableFavicons, hidePageTitles, pageTitleText) => {
				// These functions are defined in dp.js content script
				if (typeof init === 'function') init();

				if (disableFavicons) {
					if (typeof faviconblank === 'function') faviconblank();
				} else {
					if (typeof faviconrestore === 'function') faviconrestore();
				}

				if (hidePageTitles) {
					if (typeof replaceTitle === 'function') replaceTitle(pageTitleText);
					if (typeof titleBind === 'function') titleBind(pageTitleText);
				} else {
					if (typeof titleRestore === 'function') titleRestore();
				}
			},
			args: [disableFavicons, hidePageTitles, pageTitleText]
		}).catch(() => {}); // Ignore errors for restricted pages
	} else {
		chrome.scripting.executeScript({
			target: { tabId: tabId, allFrames: true },
			func: () => { if (typeof removeCss === 'function') removeCss(); }
		}).catch(() => {});
	}

	if (localStorage["showIcon"] == 'true') {
		try {
			if (enable == 'true') {
				chrome.action.setIcon({path: "img/addressicon/"+dpicon+".png", tabId: tabId}).catch(e => {
					console.log('Icon error:', e);
				});
			} else {
				chrome.action.setIcon({path: "img/addressicon/"+dpicon+"-disabled.png", tabId: tabId}).catch(e => {
					console.log('Icon error:', e);
				});
			}
			chrome.action.setTitle({title: dptitle, tabId: tabId});
		} catch (e) {
			console.log('Error setting icon:', e);
		}
	}
}
function dpHandle(tab) {
	if (checkChrome(tab.url)) return;
	if (localStorage["global"] == "true" && domainCheck(extractDomainFromURL(tab.url)) != 1) {
		if (localStorage["enable"] == "true") {
			recursiveCloak('false', 'true');
			syncStorage("enable", "false");
		} else {
			recursiveCloak('true', 'true');
			syncStorage("enable", "true");
		}
	} else {
		var dpTabId = tab.windowId+"|"+tab.id;
		var dpcloakindex = cloakedTabs.indexOf(dpTabId);
		var dpuncloakindex = uncloakedTabs.indexOf(dpTabId);
		syncStorage("enable", "true");
		if (dpcloakindex != -1) {
			magician('false', tab.id);
			if (dpuncloakindex == -1) uncloakedTabs.push(dpTabId);
			cloakedTabs.splice(dpcloakindex, 1);
		} else {
			magician('true', tab.id);
			cloakedTabs.push(dpTabId);
			if (dpuncloakindex != -1) uncloakedTabs.splice(dpuncloakindex, 1);
		}
	}
}
function setDPIcon() {
	dpicon = localStorage["iconType"] || "coffee";
	dptitle = localStorage["iconTitle"] || "Decreased Productivity";
	chrome.windows.getAll({"populate":true}, function(windows) {
		windows.map(function(window) {
			window.tabs.map(function(tab) {
				try {
					if (cloakedTabs.indexOf(tab.windowId+"|"+tab.id) != -1) {
						chrome.action.setIcon({path: "img/addressicon/"+dpicon+".png", tabId: tab.id}).catch(e => {
							console.log('Icon error for tab', tab.id, e);
						});
					} else {
						chrome.action.setIcon({path: "img/addressicon/"+dpicon+"-disabled.png", tabId: tab.id}).catch(e => {
							console.log('Icon error for tab', tab.id, e);
						});
					}
					chrome.action.setTitle({title: dptitle, tabId: tab.id});
				} catch (e) {
					console.log('Error setting icon for tab', tab.id, e);
				}
			});
		});
	});
}
function initLists() {
	blackList = JSON.parse(localStorage['blackList']).sort();
	whiteList = JSON.parse(localStorage['whiteList']).sort();	
}
// ----- Request library to support content script communication
chrome.tabs.onUpdated.addListener(function(tabid, changeinfo, tab) {
	if (changeinfo.status == "loading") {
		var dpTabId = tab.windowId+"|"+tabid;
		var dpcloakindex = cloakedTabs.indexOf(dpTabId);
		var enable = enabled(tab, dpcloakindex);
		if (localStorage["showIcon"] == "true") {
			try {
				if (enable == "true") {
					chrome.action.setIcon({path: "img/addressicon/"+dpicon+".png", tabId: tabid}).catch(() => {});
				} else {
					chrome.action.setIcon({path: "img/addressicon/"+dpicon+"-disabled.png", tabId: tabid}).catch(() => {});
				}
				chrome.action.setTitle({title: dptitle, tabId: tabid});
			} catch (e) {
				console.log('Error setting icon on tab update:', e);
			}
		}
		if (checkChrome(tab.url)) return;
		var dpuncloakindex = uncloakedTabs.indexOf(dpTabId);
		if (enable == "true") {
			magician('true', tabid);
			if (localStorage["global"] == "false" && localStorage["enable"] == "false") syncStorage("enable", "true");
			if (dpcloakindex == -1) cloakedTabs.push(dpTabId);
			if (dpuncloakindex != -1) uncloakedTabs.splice(dpuncloakindex, 1);
		} else {
			if (localStorage["enableStickiness"] == "true") {
				if (tab.openerTabId) {
					if (cloakedTabs.indexOf(tab.windowId+"|"+tab.openerTabId) != -1 && dpuncloakindex == -1) {
						if (domainCheck(extractDomainFromURL(tab.url)) != '0') {
							magician('true', tabid);
							cloakedTabs.push(dpTabId);
							return;
						}
					}
					if (dpuncloakindex == -1) uncloakedTabs.push(dpTabId);
					if (dpcloakindex != -1) cloakedTabs.splice(dpcloakindex, 1);
				} else {
					chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
						if (tabs[0].windowId == tab.windowId && cloakedTabs.indexOf(tabs[0].windowId+"|"+tabs[0].id) != -1 && dpuncloakindex == -1) {
							if (domainCheck(extractDomainFromURL(tab.url)) != '0') {
								magician('true', tabid);
								cloakedTabs.push(dpTabId);
								return;
							}
						}
						if (dpuncloakindex == -1) uncloakedTabs.push(dpTabId);
						if (dpcloakindex != -1) cloakedTabs.splice(dpcloakindex, 1);
					});
				}
			}
		}
	}
});	
chrome.tabs.onRemoved.addListener(function(tabid, windowInfo) {
	var dpTabId = windowInfo.windowId+"|"+tabid;
	var dpcloakindex = cloakedTabs.indexOf(dpTabId);
	var dpuncloakindex = uncloakedTabs.indexOf(dpTabId);
	if (dpcloakindex != -1) cloakedTabs.splice(dpcloakindex, 1);
	if (dpuncloakindex != -1) uncloakedTabs.splice(dpuncloakindex, 1);
});
var requestDispatchTable = {
	"get-enabled": function(request, sender, sendResponse) {
		var dpTabId = sender.tab.windowId+"|"+sender.tab.id;
		var dpcloakindex = cloakedTabs.indexOf(dpTabId);
		var enable = enabled(sender.tab, dpcloakindex);
		if (enable == 'true' && dpcloakindex == -1) cloakedTabs.push(dpTabId);
		sendResponse({enable: enable, background: localStorage["s_bg"], favicon: localStorage["disableFavicons"], hidePageTitles: localStorage["hidePageTitles"], pageTitleText: localStorage["pageTitleText"], enableToggle: localStorage["enableToggle"], hotkey: localStorage["hotkey"], paranoidhotkey: localStorage["paranoidhotkey"]});
	},
	"toggle": function(request, sender, sendResponse) {
		if (localStorage["savedsfwmode"] != "") {
			syncStorage("sfwmode", localStorage["savedsfwmode"]);
			syncStorage("savedsfwmode", "");
			if (localStorage["global"] == "true") recursiveCloak('true', 'true');
			else {
				magician('true', sender.tab.id);
				var dpTabId = sender.tab.windowId+"|"+sender.tab.id;
				var dpuncloakindex = uncloakedTabs.indexOf(dpTabId);
				if (dpuncloakindex != -1) uncloakedTabs.splice(dpuncloakindex, 1);
				if (cloakedTabs.indexOf(dpTabId) == -1) cloakedTabs.push(dpTabId);
			}
			syncStorage("enable", "true");
		} else {
			dpHandle(sender.tab);
		}
	},
	"toggleparanoid": function(request, sender, sendResponse) {
		if (localStorage["savedsfwmode"] == "") {
			syncStorage("savedsfwmode", localStorage["sfwmode"]);
			syncStorage("sfwmode", "Paranoid");
			if (localStorage["global"] == "true") recursiveCloak('true', 'true');
			else {
				magician('true', sender.tab.id);
				var dpTabId = sender.tab.windowId+"|"+sender.tab.id;
				var dpuncloakindex = uncloakedTabs.indexOf(dpTabId);
				if (dpuncloakindex != -1) uncloakedTabs.splice(dpuncloakindex, 1);
				if (cloakedTabs.indexOf(dpTabId) == -1) cloakedTabs.push(dpTabId);
			}
			syncStorage("enable", "true");
		} else {
			syncStorage("sfwmode", localStorage["savedsfwmode"]);
			syncStorage("savedsfwmode", "");
			dpHandle(sender.tab);
		}
	},
	"get-settings": function(request, sender, sendResponse) {
		var enable, fontface;
		if (localStorage["font"] == '-Custom-') {
			if (localStorage["customfont"]) fontface = localStorage["customfont"];
			else fontface = 'Arial';
		} else fontface = localStorage["font"];
		if (localStorage["global"] == "false") enable = 'true';
		else enable = enabled(sender.tab);
		sendResponse({enable: enable, sfwmode: localStorage["sfwmode"], font: fontface, fontsize: localStorage["fontsize"], underline: localStorage["showUnderline"], background: localStorage["s_bg"], text: localStorage["s_text"], table: localStorage["s_table"], link: localStorage["s_link"], bold: localStorage["removeBold"], opacity1: localStorage["opacity1"], opacity2: localStorage["opacity2"], collapseimage: localStorage["collapseimage"], maxheight: localStorage["maxheight"], maxwidth: localStorage["maxwidth"], customcss: localStorage["customcss"]});
	}
}
chrome.runtime.onMessage.addListener(function(request, sender, sendResponse) {
	// Handle options page messages
	if (request.action) {
		switch(request.action) {
			case 'setDPIcon':
				setDPIcon();
				sendResponse({success: true});
				break;
			case 'optionsSaveTrigger':
				optionsSaveTrigger(request.data.prevglob, request.data.newglob);
				sendResponse({success: true});
				break;
			case 'hotkeyChange':
				hotkeyChange();
				sendResponse({success: true});
				break;
			case 'domainHandler':
				domainHandler(request.data.domain, request.data.action);
				sendResponse({success: true});
				break;
			case 'initLists':
				initLists();
				sendResponse({success: true});
				break;
		}
		return true;
	}

	// Handle content script messages
	if (request.reqtype in requestDispatchTable) requestDispatchTable[request.reqtype](request, sender, sendResponse);
	else sendResponse({});
});
// ----- If action icon is clicked, either enable or disable the cloak
chrome.action.onClicked.addListener(async function(tab) {
	await initStorage(); // Ensure storage is loaded
	dpHandle(tab);
});

// Initialize extension on install/startup
chrome.runtime.onInstalled.addListener(async () => {
	await initStorage();
	setDefaultOptions();
	initLists();
	setupContextMenus();
	setDPIcon();
	dpContext();

	if ((!optionExists("version") || localStorage["version"] != version) && localStorage["showUpdateNotifications"] == 'true') {
		syncStorage("version", version);
	}
});

// Initialize on startup
chrome.runtime.onStartup.addListener(async () => {
	await initStorage();
	initLists();
	setupContextMenus();
	setDPIcon();
	dpContext();
});
chrome.runtime.onUpdateAvailable.addListener(function (details) {
	// an update is available, but wait until user restarts their browser as to not disrupt their current session and cloaked tabs.
});
