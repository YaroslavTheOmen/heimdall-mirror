import type {
  ChatsData,
  GroupChat,
  NetworkDirectory,
  PublicUserData,
  RelayData,
} from "../../types";

import { Icon } from "../workspace/workspace";

import "./group-view.css";
import "./overlay-window.css";

interface GroupViewProps {
  closeOverlay: () => void;
  networkDirectory: NetworkDirectory;
  chatsData: ChatsData;
  groupId: number;

  openProfile: () => void;
  openUserProfile: (user: PublicUserData) => void;
  openRelayProfile: (relay: RelayData) => void;
}

function resolveGroupData(
  groupId: number,
  chatsData: ChatsData,
): GroupChat | undefined {
  return chatsData.find(
    (chat): chat is GroupChat =>
      chat.chatType === "group" && chat.publicId === groupId,
  );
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

function resolveRelaysData(
  groupId: number,
  networkDirectory: NetworkDirectory,
): RelayData[] {
  return networkDirectory.relays.filter(
    (relay) => relay.isGlobal || relay.chatIds.includes(groupId),
  );
}

export default function GroupView({
  closeOverlay,
  networkDirectory,
  chatsData,
  groupId,
  openProfile,
  openUserProfile,
  openRelayProfile,
}: GroupViewProps) {
  const groupData = resolveGroupData(groupId, chatsData);

  if (!groupData) {
    return null;
  }

  const participants = groupData.userIds
    .map((nodeId) => resolveUser(nodeId, networkDirectory))
    .filter((user): user is PublicUserData => user !== undefined);

  const relaysData = resolveRelaysData(groupId, networkDirectory);

  function handleParticipantClick(user: PublicUserData) {
    if (user.nodeId === networkDirectory.me.publicData.nodeId) {
      openProfile();
      return;
    }

    openUserProfile(user);
  }

  return (
    <div className="overlay">
      <div className="overlay-content">
        <header className="overlay-header">
          <button
            aria-label="Back"
            className="overlay-back-button icon-button ripple-button"
            onClick={closeOverlay}
            type="button"
          >
            <Icon name="back" size={24} />
          </button>
        </header>

        <div className="overlay-scroll">
          <div className="group-view-card">
            <div
              className="group-view-avatar"
              style={
                groupData.avatarPath
                  ? { backgroundImage: `url(${groupData.avatarPath})` }
                  : undefined
              }
            />

            <p className="group-view-name">{groupData.name}</p>
          </div>

          <div className="overlay-delimiter-line" />

          <section className="group-view-section">
            <p className="group-view-section-name">Participants</p>

            <ul className="group-view-list">
              {participants.map((user) => (
                <li key={user.nodeId}>
                  <button
                    className="group-view-entry-button"
                    onClick={() => handleParticipantClick(user)}
                    type="button"
                  >
                    <div
                      className="group-view-entry-avatar"
                      style={
                        user.avatarPath
                          ? { backgroundImage: `url(${user.avatarPath})` }
                          : undefined
                      }
                    />

                    <div className="group-view-entry-info">
                      <span className="group-view-entry-name">
                        {user.name}
                      </span>

                      <span className="group-view-entry-id">
                        {user.nodeId}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <div className="overlay-delimiter-line" />

          <section className="group-view-section">
            <p className="group-view-section-name">Connected relays</p>

            {relaysData.length > 0 ? (
              <ul className="group-view-list">
                {relaysData.map((relay) => (
                  <li key={relay.publicData.nodeId}>
                    <button
                      className="group-view-entry-button"
                      onClick={() => openRelayProfile(relay)}
                      type="button"
                    >
                      <div className="group-view-relay-icon">
                        <Icon name="relays" size={24} />
                      </div>

                      <div className="group-view-entry-info">
                        <span className="group-view-entry-name">
                          {relay.publicData.nodeId}
                        </span>

                        <span className="group-view-entry-id">
                          {relay.publicData.desc}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="group-view-empty">
                No connected relays
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
