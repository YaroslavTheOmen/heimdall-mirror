import { type ReactElement, useEffect, useMemo, useState } from "react";
import type {
  ChatsData,
  VersionData,
  AppSettings,
  IconName,
  IconProps,
  NetworkDirectory,
  PublicUserData,
  SearchType,
} from "../../types.ts";
import "./workspace.css";

interface WorkspaceProps {
  closeOverlay: () => void;
  hasActiveOverlay: boolean;
  openProfile: () => void;
  openNetwork: () => void;
  openSettings: () => void;
  openUserProfile: (user: PublicUserData) => void;
  openGroupProfile: (publicId: number) => void;
  versionData: VersionData;
  appSettings: AppSettings;
  chatsData: ChatsData;
  networkDirectory: NetworkDirectory;
}

const TMP_NAV_ITEMS = [
  { label: "New Connection", icon: "connection" },
  { label: "Saved Messages", icon: "saved" },
] as const satisfies ReadonlyArray<{ label: string; icon: IconName }>;

type SearchMode = "global" | "local";

interface SearchChatResult {
  type: "chat";
  chatId: number;
  chatName: string;
}

interface SearchMessageResult {
  type: "message";
  chatId: number;
  messageId: number;
  chatName: string;
  text: string;
  date: string;
}

type SearchResult = SearchChatResult | SearchMessageResult;
type MobileView = "entries" | "chat";

interface ChatDisplayData {
  name: string;
  avatarPath: string;
}

function resolveUser(
  networkDirectory: NetworkDirectory,
  nodeId: string,
): PublicUserData | undefined {
  if (networkDirectory.me.publicData.nodeId === nodeId) {
    return networkDirectory.me.publicData;
  }

  return (
    networkDirectory.contacts.find((user) => user.nodeId === nodeId) ??
    networkDirectory.discoveredUsers.find((user) => user.nodeId === nodeId)
  );
}

function getChatDisplayData(
  chat: ChatsData[number],
  networkDirectory: NetworkDirectory,
): ChatDisplayData {
  if (chat.chatType === "group") {
    return {
      name: chat.name,
      avatarPath: chat.avatarPath,
    };
  }

  const chatUser = resolveUser(networkDirectory, chat.userId);

  return {
    name: chatUser?.name ?? "Unknown User",
    avatarPath: chatUser?.avatarPath ?? "",
  };
}

const iconShapes: Record<IconName, ReactElement> = {
  menu: <path d="M5 6h14M5 12h14M5 18h14" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="5.5" />
      <path d="m14.5 14.5 4.5 4.5" />
    </>
  ),
  send: <path d="m4 4 16 8-16 8 3-8-3-8Zm3 8h6" />,
  profile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="9" r="2.5" />
      <path d="M6.5 18a6 6 0 0 1 11 0" />
    </>
  ),
  network: (
    <>
      <path d="m10 11-4-4m8 4 4-4m-6 8v4" />
      <circle cx="5" cy="6" r="2" />
      <circle cx="19" cy="6" r="2" />
      <circle cx="12" cy="13" r="2.5" />
      <circle cx="12" cy="20.5" r="1.5" />
    </>
  ),
  saved: <path d="M7 4.5h10v15.2l-5-3.3-5 3.3Z" />,
  back: <path d="m10 5-7 7 7 7m-7-7h15" />,
  settings: (
    <>
      <path d="M10 4h4l.5 2.3 1.6.9 2.3-.7 2 3.5-1.7 1.6v1.8l1.7 1.6-2 3.5-2.3-.7-1.6.9-.5 2.3h-4l-.5-2.3-1.6-.9-2.3.7-2-3.5 1.7-1.6v-1.8L3.6 10l2-3.5 2.3.7 1.6-.9z" />
      <circle cx="12" cy="12.5" r="2.5" />
    </>
  ),
  edit: <path d="m5 16 11-11 3 3L8 19H5zm9-9 3 3" />,
  check: <path d="m5 12 4 4L19 6" />,
  clear: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="m9.5 9.5 5 5m0-5-5 5" />
    </>
  ),
  reset: <path d="M5 11a7 7 0 1 1 2 6m-2-6V6m0 5h5" />,
  relays: (
    <>
      <path d="M6 9a8 8 0 0 1 12 0m-9 2.5a4 4 0 0 1 6 0m-3 2.5v6m-3 0h6" />
      <circle cx="12" cy="13" r=".8" />
    </>
  ),
  connection: (
    <>
      <path d="M7.5 7.5a6 6 0 0 0 0 9m9-9a6 6 0 0 1 0 9M12 15v5" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
};

export function Icon({ name, size = 24 }: IconProps): ReactElement {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      viewBox="0 0 24 24"
      width={size}
    >
      {iconShapes[name]}
    </svg>
  );
}

export function truncateText(text: string, maxLength: number): string {
  if (maxLength <= 0) {
    return "";
  }

  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
}

function createSearchMatcher(
  query: string,
  searchType: SearchType,
): ((value: string) => boolean) | null {
  if (query.length === 0) {
    return null;
  }

  if (searchType === "regex") {
    if (query.length > 256) {
      return null;
    }

    try {
      const regex = new RegExp(query, "i");

      return (value) => regex.test(value);
    } catch {
      return null;
    }
  }

  const normalizedQuery = query.toLocaleLowerCase();

  return (value) => value.toLocaleLowerCase().includes(normalizedQuery);
}

function findSearchMatch(
  text: string,
  query: string,
  searchType: SearchType,
): { index: number; length: number } | null {
  if (query.length === 0) {
    return null;
  }

  if (searchType === "regex") {
    try {
      const match = new RegExp(query, "i").exec(text);

      if (!match || match[0].length === 0) {
        return null;
      }

      return {
        index: match.index,
        length: match[0].length,
      };
    } catch {
      return null;
    }
  }

  const index = text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());

  if (index === -1) {
    return null;
  }

  return {
    index,
    length: query.length,
  };
}

function getSearchPreview(
  text: string,
  query: string,
  searchType: SearchType,
  maxLength: number,
): string {
  if (text.length <= maxLength) {
    return text;
  }

  const match = findSearchMatch(text, query, searchType);

  if (!match) {
    return truncateText(text, maxLength);
  }

  const availableContext = Math.max(0, maxLength - match.length);

  const beforeLength = Math.floor(availableContext / 2);

  const afterLength = availableContext - beforeLength;

  let start = Math.max(0, match.index - beforeLength);

  let end = Math.min(text.length, match.index + match.length + afterLength);

  if (start === 0) {
    end = Math.min(text.length, maxLength);
  }

  if (end === text.length) {
    start = Math.max(0, text.length - maxLength);
  }

  const prefix = start > 0 ? "…" : "";
  const suffix = end < text.length ? "…" : "";

  return `${prefix}${text.slice(start, end)}${suffix}`;
}

function highlightSearchMatches(
  text: string,
  query: string,
  searchType: SearchType,
): ReactElement {
  if (query.length === 0) {
    return <>{text}</>;
  }

  if (searchType === "regex") {
    try {
      const regex = new RegExp(query, "gi");

      const parts: ReactElement[] = [];
      let lastIndex = 0;
      let match: RegExpExecArray | null;
      let key = 0;

      while ((match = regex.exec(text)) !== null) {
        // Prevent infinite loops for regexes capable
        // of matching an empty string.
        if (match[0].length === 0) {
          regex.lastIndex += 1;
          continue;
        }

        if (match.index > lastIndex) {
          parts.push(
            <span key={key++}>{text.slice(lastIndex, match.index)}</span>,
          );
        }

        parts.push(
          <span className="search-result-match" key={key++}>
            {match[0]}
          </span>,
        );

        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < text.length) {
        parts.push(<span key={key++}>{text.slice(lastIndex)}</span>);
      }

      return <>{parts}</>;
    } catch {
      return <>{text}</>;
    }
  }

  const normalizedText = text.toLocaleLowerCase();

  const normalizedQuery = query.toLocaleLowerCase();

  const parts: ReactElement[] = [];

  let currentIndex = 0;
  let key = 0;

  while (currentIndex < text.length) {
    const matchIndex = normalizedText.indexOf(normalizedQuery, currentIndex);

    if (matchIndex === -1) {
      parts.push(<span key={key++}>{text.slice(currentIndex)}</span>);

      break;
    }

    if (matchIndex > currentIndex) {
      parts.push(
        <span key={key++}>{text.slice(currentIndex, matchIndex)}</span>,
      );
    }

    const matchEnd = matchIndex + query.length;

    parts.push(
      <span className="search-result-match" key={key++}>
        {text.slice(matchIndex, matchEnd)}
      </span>,
    );

    currentIndex = matchEnd;
  }

  return <>{parts}</>;
}

function formatChatDate(dateString: string, now = new Date()): string {
  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const elapsedDays = (now.getTime() - date.getTime()) / millisecondsPerDay;

  if (elapsedDays >= 0 && elapsedDays < 7) {
    return date.toLocaleDateString([], { weekday: "short" });
  }

  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString([], {
      month: "short",
      day: "numeric",
    });
  }

  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function Workspace({
  closeOverlay,
  hasActiveOverlay,
  openProfile,
  openNetwork,
  openSettings,
  openUserProfile,
  openGroupProfile,
  versionData,
  appSettings,
  chatsData,
  networkDirectory,
}: WorkspaceProps) {
  const [isNavOpen, setIsNavOpen] = useState(false);

  const [activeChatId, setActiveChatId] = useState<number | null>(null);

  const [searchMode, setSearchMode] = useState<SearchMode>("global");

  const [searchQuery, setSearchQuery] = useState<string>("");

  const [message, setMessage] = useState<string>("");

  const [focusedMessageId, setFocusedMessageId] = useState<number | null>(null);

  const [mobileView, setMobileView] = useState<MobileView>("entries");

  const activeChat =
    chatsData.find((chat) => chat.publicId === activeChatId) ?? null;

  const activeChatDisplayData = activeChat
    ? getChatDisplayData(activeChat, networkDirectory)
    : null;

  const normalizedSearchQuery = searchQuery.trim();
  const hasSearchQuery = searchQuery.length > 0;
  const isSearching = normalizedSearchQuery.length > 0;
  const isBackdropVisible = isNavOpen || hasActiveOverlay;

  function switchSearchMode() {
    setSearchMode((prev) => (prev === "global" ? "local" : "global"));
    setSearchQuery("");
  }

  const searchResults = useMemo<SearchResult[]>(() => {
    const matches = createSearchMatcher(
      normalizedSearchQuery,
      appSettings.searchType,
    );

    if (!matches) {
      return [];
    }

    const results: SearchResult[] = [];

    const chats =
      searchMode === "local" ? (activeChat ? [activeChat] : []) : chatsData;

    for (const chat of chats) {
      const { name } = getChatDisplayData(chat, networkDirectory);

      if (searchMode === "global" && matches(name)) {
        results.push({
          type: "chat",
          chatId: chat.publicId,
          chatName: name,
        });
      }

      for (const chatMessage of chat.messages) {
        if (!matches(chatMessage.text)) {
          continue;
        }

        results.push({
          type: "message",
          chatId: chat.publicId,
          messageId: chatMessage.publicId,
          chatName: name,
          text: chatMessage.text,
          date: chatMessage.date,
        });
      }
    }

    return results;
  }, [
    normalizedSearchQuery,
    searchMode,
    activeChat,
    chatsData,
    networkDirectory,
    appSettings.searchType,
  ]);

  function openChatProfile(chat: ChatsData[number]) {
    switch (chat.chatType) {
      case "chat": {
        const user = resolveUser(networkDirectory, chat.userId);

        if (!user) {
          return;
        }

        openUserProfile(user);
        break;
      }

      case "group": {
        openGroupProfile(chat.publicId);
        break;
      }
    }
  }

  useEffect(() => {
    if (!isNavOpen) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsNavOpen(false);
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isNavOpen]);

  function handleOpenProfile() {
    setIsNavOpen(false);
    openProfile();
  }

  function handleOpenNetwork() {
    setIsNavOpen(false);
    openNetwork();
  }

  function handleOpenSettings() {
    setIsNavOpen(false);
    openSettings();
  }

  function mobileSwitchView() {
    setMobileView((currentView) => {
      if (currentView === "chat") {
        return "entries";
      }

      return activeChat ? "chat" : "entries";
    });
  }

  function openChat(chatId: number) {
    setActiveChatId(chatId);
    setMobileView("chat");
  }

  function openChatAtMessage(chatId: number, messageId: number) {
    setFocusedMessageId(messageId);
    setSearchQuery("");

    openChat(chatId);
  }

  useEffect(() => {
    if (focusedMessageId === null) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      const element = document.querySelector<HTMLElement>(
        `[data-message-id="${focusedMessageId}"]`,
      );

      if (!element) {
        return;
      }

      element.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    });

    const timeout = window.setTimeout(() => {
      setFocusedMessageId(null);
    }, 1500);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [activeChatId, focusedMessageId]);

  useEffect(() => {
    if (isSearching) {
      setMobileView("entries");
    }
  }, [isSearching]);

  return (
    <main className="workspace-container">
      <header className="menu-window">
        <button
          aria-controls="workspace-navigation"
          aria-expanded={isNavOpen}
          aria-label="Open navigation"
          className="icon-button ripple-button menu-button"
          onClick={() => setIsNavOpen((isOpen) => !isOpen)}
          type="button"
        >
          <Icon name="menu" size={30} />
        </button>
      </header>

      <div className="search-window">
        <input
          aria-label={
            searchMode === "global" ? "Search chats" : "Search messages"
          }
          className="text-input search-input"
          enterKeyHint="search"
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder={
            searchMode === "global"
              ? "Search globally"
              : `Search in ${truncateText(activeChatDisplayData?.name ?? "chat", appSettings.chatPreviewLength)}`
          }
          role="searchbox"
          type="text"
          value={searchQuery}
        />
        {hasSearchQuery && (
          <button
            aria-label="Clear search"
            className="search-cancel-button icon-button ripple-button"
            onClick={() => setSearchQuery("")}
            type="button"
          >
            <Icon name="clear" />
          </button>
        )}
      </div>

      <section
        aria-label="Current chat"
        className={[
          "chat-window",
          activeChat ? "chat-window--active" : "chat-window--empty",
          mobileView === "chat" ? "mobile-view--visible" : "",
        ].join(" ")}
      >
        {activeChat && activeChatDisplayData ? (
          <>
            <header className="chat-header">
              <button
                className="chat-name-button"
                onClick={() => openChatProfile(activeChat)}
                type="button"
              >
                {truncateText(
                  activeChatDisplayData.name,
                  appSettings.chatPreviewLength,
                )}
              </button>

              <button
                aria-label="Search messages"
                className={[
                  "icon-button",
                  "ripple-button",
                  searchMode === "local" ? "chat-search-button--active" : "",
                ].join(" ")}
                onClick={switchSearchMode}
                type="button"
              >
                <Icon name="search" />
              </button>
            </header>

            <div className="messages">
              <ul>
                {activeChat.messages.map((message) => {
                  const sender = resolveUser(
                    networkDirectory,
                    message.senderId,
                  );
                  const isMe =
                    message.senderId === networkDirectory.me.publicData.nodeId;

                  return (
                    <li
                      className={[
                        "message",
                        `message--${isMe ? "me" : "them"}`,
                        message.publicId === focusedMessageId
                          ? "message--focused"
                          : "",
                      ].join(" ")}
                      data-message-id={message.publicId}
                      key={message.publicId}
                    >
                      {activeChat.chatType === "group" && !isMe && (
                        <span className="message-sender">
                          {sender?.name ?? "Unknown User"}
                        </span>
                      )}

                      <span className="message-text">{message.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="editor">
              <input
                aria-label="Message"
                className="text-input message-input"
                placeholder="Write a message..."
                type="text"
                onChange={(event) => setMessage(event.target.value)}
                value={message}
              />
              {message.length > 0 && (
                <>
                  <button
                    aria-label="Clear message"
                    className="icon-button ripple-button"
                    onClick={() => setMessage("")}
                    type="button"
                  >
                    <Icon name="clear" />
                  </button>
                  <button
                    aria-label="Send message"
                    className="icon-button ripple-button"
                    type="button"
                  >
                    <Icon name="send" />
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <p className="info">Select a chat to start messaging</p>
        )}
      </section>

      <aside
        aria-label="Chats"
        className={[
          "entries-window",
          mobileView === "entries" ? "mobile-view--visible" : "",
        ].join(" ")}
      >
        {isSearching ? (
          searchResults.length === 0 ? (
            <p className="info">No search results</p>
          ) : (
            <div className="search-results">
              <ul>
                {searchResults.map((result) => {
                  if (result.type === "chat") {
                    return (
                      <li key={`chat-${result.chatId}`}>
                        <button
                          className="search-result-button ripple-button"
                          onClick={() => {
                            setSearchQuery("");
                            openChat(result.chatId);
                          }}
                          type="button"
                        >
                          <span className="search-result-chat-name">
                            {highlightSearchMatches(
                              result.chatName,
                              normalizedSearchQuery,
                              appSettings.searchType,
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  }

                  const preview = getSearchPreview(
                    result.text,
                    normalizedSearchQuery,
                    appSettings.searchType,
                    appSettings.chatPreviewLength * 2,
                  );

                  return (
                    <li key={`message-${result.chatId}-${result.messageId}`}>
                      <button
                        className="search-result-button ripple-button"
                        onClick={() =>
                          openChatAtMessage(result.chatId, result.messageId)
                        }
                        type="button"
                      >
                        {searchMode === "global" && (
                          <span className="search-result-chat-name">
                            {highlightSearchMatches(
                              result.chatName,
                              normalizedSearchQuery,
                              appSettings.searchType,
                            )}
                          </span>
                        )}

                        <span className="search-result-message">
                          {highlightSearchMatches(
                            preview,
                            normalizedSearchQuery,
                            appSettings.searchType,
                          )}
                        </span>

                        <span className="search-result-date">
                          {formatChatDate(result.date)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )
        ) : chatsData.length === 0 ? (
          <p className="info">You don&apos;t have any chats yet</p>
        ) : (
          <div className="chat-entries">
            <ul>
              {chatsData.map((chat) => {
                const lastMessage = chat.messages[chat.messages.length - 1];

                const { name, avatarPath } = getChatDisplayData(
                  chat,
                  networkDirectory,
                );

                return (
                  <li key={chat.publicId}>
                    <button
                      aria-pressed={chat.publicId === activeChatId}
                      className="chat-entry-button ripple-button"
                      onClick={() => openChat(chat.publicId)}
                      type="button"
                    >
                      <span
                        aria-hidden="true"
                        className="avatar"
                        style={
                          avatarPath === ""
                            ? {
                                backgroundColor: "white",
                              }
                            : {
                                backgroundImage: `url(${avatarPath})`,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                              }
                        }
                      />

                      <span className="chat-name">
                        {truncateText(name, appSettings.chatPreviewLength)}
                      </span>

                      <span className="chat-date">
                        {lastMessage ? formatChatDate(lastMessage.date) : ""}
                      </span>

                      <span className="chat-last-message">
                        {lastMessage
                          ? truncateText(
                              lastMessage.text,
                              appSettings.chatPreviewLength,
                            )
                          : "No messages yet"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </aside>

      <button
        aria-label={mobileView === "chat" ? "Show chats" : "Show current chat"}
        className="mobile-view-change-button ripple-button"
        onClick={mobileSwitchView}
        type="button"
      >
        <Icon name="back" size={24} />
      </button>

      <button
        aria-hidden={!isBackdropVisible}
        aria-label={isNavOpen ? "Close navigation" : "Close overlay"}
        className={`backdrop ${isBackdropVisible ? "backdrop--visible" : ""}`}
        onClick={() => {
          if (isNavOpen) {
            setIsNavOpen(false);
            return;
          }

          if (hasActiveOverlay) {
            closeOverlay();
          }
        }}
        tabIndex={isBackdropVisible ? 0 : -1}
        type="button"
      />

      <nav
        aria-hidden={!isNavOpen}
        className={`nav-window ${isNavOpen ? "nav-window--open" : ""}`}
        id="workspace-navigation"
      >
        <span aria-hidden="true" className="avatar avatar-nav" />
        <div className="name-nav">{networkDirectory.me.publicData.name}</div>

        <ul className="list-nav">
          <li>
            <button
              className="nav-item-button ripple-button"
              onClick={handleOpenProfile}
              tabIndex={isNavOpen ? 0 : -1}
              type="button"
            >
              <Icon name="profile" />
              <span>Profile</span>
            </button>
          </li>
          {TMP_NAV_ITEMS.map((item) => (
            <li key={item.label}>
              <button
                className="nav-item-button ripple-button"
                tabIndex={isNavOpen ? 0 : -1}
                type="button"
              >
                <Icon name={item.icon} />
                <span>{item.label}</span>
              </button>
            </li>
          ))}
          <li>
            <button
              className="nav-item-button ripple-button"
              onClick={handleOpenNetwork}
              tabIndex={isNavOpen ? 0 : -1}
              type="button"
            >
              <Icon name="network" />
              <span>Network</span>
            </button>
          </li>
          <li>
            <button
              className="nav-item-button ripple-button"
              onClick={handleOpenSettings}
              tabIndex={isNavOpen ? 0 : -1}
              type="button"
            >
              <Icon name="settings" />
              <span>Settings</span>
            </button>
          </li>
        </ul>

        <div className="version-nav">
          <span>Heimdall desktop</span>
          <span>
            Version {versionData.appVersion} –{" "}
            <a
              href={versionData.docsLink}
              rel="noreferrer"
              tabIndex={isNavOpen ? 0 : -1}
              target="_blank"
            >
              About
            </a>
          </span>
        </div>
      </nav>
    </main>
  );
}
