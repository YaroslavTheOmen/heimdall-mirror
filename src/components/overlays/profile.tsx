import { type KeyboardEvent, useState } from "react";

import type {
  ChatsData,
  EditablePublicUserField,
  GroupChat,
  NetworkDirectory,
  PublicUserData,
  RelayData,
  UpdatePublicUserField,
} from "../../types.ts";
import { Icon } from "../workspace/workspace.tsx";

import "./profile.css";
import "./overlay-window.css";

interface ProfileViewBaseProps {
  closeOverlay: () => void;
}

interface UserProfileViewProps extends ProfileViewBaseProps {
  profileType: "user";
  profile: PublicUserData;
  chatsData: ChatsData;
  networkDirectory: NetworkDirectory;
  openGroupProfile: (publicId: number) => void;
  openRelayProfile: (relay: RelayData) => void;
  onUpdateProfile?: UpdatePublicUserField;
}

interface RelayProfileViewProps extends ProfileViewBaseProps {
  profileType: "relay";
  relayProfile: RelayData;
  chatsData: ChatsData;
  networkDirectory: NetworkDirectory;
  openUserProfile: (profile: PublicUserData) => void;
  openGroupProfile: (publicId: number) => void;
}

type ProfileViewProps = UserProfileViewProps | RelayProfileViewProps;

interface RelayChatDisplayData {
  name: string;
  id: string;
}

function resolveUser(
  nodeId: string,
  networkDirectory: NetworkDirectory,
): PublicUserData | undefined {
  if (networkDirectory.me.publicData.nodeId === nodeId) {
    return networkDirectory.me.publicData;
  }

  return (
    networkDirectory.contacts.find((user) => user.nodeId === nodeId) ??
    networkDirectory.discoveredUsers.find((user) => user.nodeId === nodeId)
  );
}

function resolveDirectChatId(
  userId: string,
  chatsData: ChatsData,
): number | undefined {
  return chatsData.find(
    (chat) => chat.chatType === "chat" && chat.userId === userId,
  )?.publicId;
}

function resolveChatRelays(
  chatId: number | undefined,
  networkDirectory: NetworkDirectory,
): RelayData[] {
  if (chatId === undefined) {
    return [];
  }

  return networkDirectory.relays.filter(
    (relay) => !relay.isGlobal && relay.chatIds.includes(chatId),
  );
}

function resolveSharedGroups(
  userId: string,
  chatsData: ChatsData,
): GroupChat[] {
  return chatsData.filter(
    (chat): chat is GroupChat =>
      chat.chatType === "group" && chat.userIds.includes(userId),
  );
}

function getRelayChatDisplayData(
  chatId: number,
  chatsData: ChatsData,
  networkDirectory: NetworkDirectory,
): RelayChatDisplayData {
  const chat = chatsData.find((item) => item.publicId === chatId);

  if (!chat) {
    return {
      name: "Unknown chat",
      id: `Chat ID: ${chatId}`,
    };
  }

  if (chat.chatType === "group") {
    return {
      name: chat.name,
      id: `Group ID: ${chat.publicId}`,
    };
  }

  const user = resolveUser(chat.userId, networkDirectory);

  return {
    name: user?.name ?? "Unknown User",
    id: user?.nodeId ?? chat.userId,
  };
}

export default function ProfileView(props: ProfileViewProps) {
  const publicData =
    props.profileType === "relay"
      ? props.relayProfile.publicData
      : props.profile;

  const [editingField, setEditingField] =
    useState<EditablePublicUserField | null>(null);
  const [nameDraft, setNameDraft] = useState(
    props.profileType === "user" ? props.profile.name : "",
  );
  const [descDraft, setDescDraft] = useState(publicData.desc);

  const isEditableUser =
    props.profileType === "user" && props.onUpdateProfile !== undefined;

  const isOtherUserProfile =
    props.profileType === "user" &&
    props.profile.nodeId !== props.networkDirectory.me.publicData.nodeId;

  const directChatId =
    props.profileType === "user"
      ? resolveDirectChatId(props.profile.nodeId, props.chatsData)
      : undefined;

  const connectedRelays =
    props.profileType === "user"
      ? resolveChatRelays(directChatId, props.networkDirectory)
      : [];

  const sharedGroups =
    props.profileType === "user"
      ? resolveSharedGroups(props.profile.nodeId, props.chatsData)
      : [];

  function startFieldEdit(field: EditablePublicUserField) {
    if (props.profileType !== "user" || !props.onUpdateProfile) {
      return;
    }

    if (field === "name") {
      setNameDraft(props.profile.name);
    } else {
      setDescDraft(props.profile.desc);
    }

    setEditingField(field);
  }

  function cancelFieldEdit(field: EditablePublicUserField) {
    if (props.profileType !== "user") {
      return;
    }

    if (field === "name") {
      setNameDraft(props.profile.name);
    } else {
      setDescDraft(props.profile.desc);
    }

    setEditingField(null);
  }

  function openRelayChatProfile(
    chatId: number,
    chatsData: ChatsData,
    networkDirectory: NetworkDirectory,
    openUserProfile: (profile: PublicUserData) => void,
    openGroupProfile: (publicId: number) => void,
  ) {
    const chat = chatsData.find((item) => item.publicId === chatId);

    if (!chat) {
      return;
    }

    switch (chat.chatType) {
      case "chat": {
        const user = resolveUser(chat.userId, networkDirectory);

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

  function saveField(field: EditablePublicUserField) {
    if (props.profileType !== "user" || !props.onUpdateProfile) {
      return;
    }

    if (field === "name") {
      props.onUpdateProfile("name", nameDraft);
    } else {
      props.onUpdateProfile("desc", descDraft);
    }

    setEditingField(null);
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    field: EditablePublicUserField,
  ) {
    if (event.key === "Enter") {
      saveField(field);
      return;
    }

    if (event.key === "Escape") {
      cancelFieldEdit(field);
    }
  }

  return (
    <div className="overlay">
      <div className="overlay-content">
        <header className="overlay-header">
          <button
            aria-label="Back"
            className="overlay-back-button icon-button ripple-button"
            onClick={props.closeOverlay}
            type="button"
          >
            <Icon name="back" size={24} />
          </button>
        </header>

        <div className="overlay-scroll">
          {props.profileType === "user" && (
            <>
              <div className="profile-card">
                <div className="profile-avatar" />

                <div className="profile-name-button-wrapper">
                  {editingField === "name" ? (
                    <input
                      aria-label="Profile name"
                      className="profile-name-input"
                      maxLength={30}
                      onChange={(event) =>
                        setNameDraft(event.currentTarget.value)
                      }
                      onKeyDown={(event) => handleKeyDown(event, "name")}
                      type="text"
                      value={nameDraft}
                    />
                  ) : (
                    <p className="profile-name">{props.profile.name}</p>
                  )}

                  {isEditableUser &&
                    (editingField === "name" ? (
                      <FieldActions
                        iconSize={16}
                        variant="name"
                        onCancel={() => cancelFieldEdit("name")}
                        onSave={() => saveField("name")}
                      />
                    ) : (
                      <button
                        aria-label="Edit profile name"
                        className="profile-name-edit-button icon-button ripple-button"
                        onClick={() => startFieldEdit("name")}
                        type="button"
                      >
                        <Icon name="edit" size={16} />
                      </button>
                    ))}
                </div>
              </div>

              <div className="overlay-delimiter-line" />
            </>
          )}

          <ul className="profile-info-list">
            <li className="profile-info-field">
              <p className="profile-p">{publicData.nodeId}</p>
              <span className="profile-label">Public node ID</span>
            </li>

            <li className="profile-info-field">
              <p className="profile-p">{publicData.publicKey}</p>
              <span className="profile-label">Public Key</span>
            </li>

            <li className="profile-info-field profile-desc-fields">
              {editingField === "desc" && props.profileType === "user" ? (
                <input
                  aria-label="Profile description"
                  className="profile-desc-input"
                  maxLength={50}
                  onChange={(event) => setDescDraft(event.currentTarget.value)}
                  onKeyDown={(event) => handleKeyDown(event, "desc")}
                  type="text"
                  value={descDraft}
                />
              ) : (
                <p className="profile-desc-field">{publicData.desc}</p>
              )}

              <span className="profile-label profile-desc-label">Desc</span>

              {isEditableUser &&
                (editingField === "desc" ? (
                  <FieldActions
                    iconSize={24}
                    variant="desc"
                    onCancel={() => cancelFieldEdit("desc")}
                    onSave={() => saveField("desc")}
                  />
                ) : (
                  <button
                    aria-label="Edit profile description"
                    className="profile-desc-edit-button icon-button ripple-button"
                    onClick={() => startFieldEdit("desc")}
                    type="button"
                  >
                    <Icon name="edit" size={24} />
                  </button>
                ))}
            </li>
          </ul>

          {props.profileType === "user" && isOtherUserProfile && (
            <>
              <div className="overlay-delimiter-line" />

              <section className="profile-related-section">
                <p className="profile-related-section-name">
                  Connected DM relays
                </p>

                {directChatId === undefined ? (
                  <p className="profile-related-empty">No direct chat</p>
                ) : connectedRelays.length > 0 ? (
                  <ul className="profile-related-list">
                    {connectedRelays.map((relay) => (
                      <li
                        className="profile-related-item"
                        key={relay.publicData.nodeId}
                      >
                        <button
                          className="profile-related-button profile-related-button-with-icon"
                          onClick={() => props.openRelayProfile(relay)}
                          type="button"
                        >
                          <div className="profile-related-icon">
                            <Icon name="relays" size={24} />
                          </div>

                          <div className="profile-related-info">
                            <span className="profile-related-name">
                              {relay.publicData.nodeId}
                            </span>

                            <span className="profile-related-detail">
                              {relay.publicData.desc}
                            </span>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="profile-related-empty">
                    No connected relays
                  </p>
                )}
              </section>

              <div className="overlay-delimiter-line" />

              <section className="profile-related-section">
                <p className="profile-related-section-name">Shared groups</p>

                {sharedGroups.length > 0 ? (
                  <ul className="profile-related-list">
                    {sharedGroups.map((group) => (
                      <li
                        className="profile-related-item"
                        key={group.publicId}
                      >
                        <button
                          className="profile-related-button"
                          onClick={() => props.openGroupProfile(group.publicId)}
                          type="button"
                        >
                          <span className="profile-related-name">
                            {group.name}
                          </span>

                          <span className="profile-related-detail">
                            Group ID: {group.publicId}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="profile-related-empty">No shared groups</p>
                )}
              </section>
            </>
          )}

          {props.profileType === "relay" && (
            <>
              <div className="overlay-delimiter-line" />

              <ul className="profile-info-list">
                {props.relayProfile.isGlobal && (
                  <li>
                    <p className="profile-p">All chats</p>
                    <span className="profile-label">Coverage</span>
                  </li>
                )}

                {!props.relayProfile.isGlobal && (
                  <li>
                    {props.relayProfile.chatIds.length > 0 ? (
                      <ul className="profile-relay-chat-list">
                        {props.relayProfile.chatIds.map((chatId) => {
                          const chat = getRelayChatDisplayData(
                            chatId,
                            props.chatsData,
                            props.networkDirectory,
                          );

                          return (
                            <li
                              className="profile-relay-chat-item"
                              key={chatId}
                            >
                              <button
                                className="profile-relay-chat-button"
                                onClick={() =>
                                  openRelayChatProfile(
                                    chatId,
                                    props.chatsData,
                                    props.networkDirectory,
                                    props.openUserProfile,
                                    props.openGroupProfile,
                                  )
                                }
                                type="button"
                              >
                                <span className="profile-relay-chat-name">
                                  {chat.name}
                                </span>

                                <span className="profile-relay-chat-id">
                                  {chat.id}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="profile-p profile-relay-empty">
                        No chats configured
                      </p>
                    )}
                  </li>
                )}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface FieldActionsProps {
  iconSize: number;
  variant: "name" | "desc";
  onSave: () => void;
  onCancel: () => void;
}

function FieldActions({
  iconSize,
  variant,
  onSave,
  onCancel,
}: FieldActionsProps) {
  return (
    <div className={`profile-${variant}-actions`}>
      <button
        aria-label="Save"
        className={
          variant === "name"
            ? "profile-name-edit-button icon-button ripple-button"
            : "profile-desc-edit-button icon-button ripple-button"
        }
        onClick={onSave}
        type="button"
      >
        <Icon name="check" size={iconSize} />
      </button>

      <button
        aria-label="Cancel"
        className={
          variant === "name"
            ? "profile-name-cancel-button icon-button ripple-button"
            : "profile-desc-cancel-button icon-button ripple-button"
        }
        onClick={onCancel}
        type="button"
      >
        <Icon name="reset" size={variant === "name" ? 18 : iconSize} />
      </button>
    </div>
  );
}
