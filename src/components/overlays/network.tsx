import type {
  NetworkDirectory,
  PublicUserData,
  RelayData,
} from "../../types.ts";
import { Icon } from "../workspace/workspace.tsx";

import "./network.css";
import "./overlay-window.css";

interface NetworkProps {
  closeOverlay: () => void;
  networkDirectory: NetworkDirectory;
  openUserProfile: (user: PublicUserData) => void;
  openRelayProfile: (relay: RelayData) => void;
}

export default function Network({
  closeOverlay,
  networkDirectory,
  openUserProfile,
  openRelayProfile,
}: NetworkProps) {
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
          <section className="network-relays-section">
            <p className="network-section-name">Relays</p>
            <span className="network-section-desc">
              Relay nodes that temporarily store and forward messages when
              recipients are offline.
            </span>

            <ul className="network-section-list">
              {networkDirectory.relays.map((relay) => (
                <li
                  className="network-relay-entry"
                  key={relay.publicData.nodeId}
                >
                  <Icon name="relays" size={32} />

                  <div className="network-relay-info">
                    <button
                      className="network-relay-name-button"
                      onClick={() => openRelayProfile(relay)}
                      type="button"
                    >
                      {relay.publicData.desc || "UNIDENTIFIED Relay"}
                    </button>

                    <span className="network-relay-id">
                      {relay.publicData.nodeId}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <div className="overlay-delimiter-line" />

          <UserSection
            className="network-contacts-section"
            description="Nodes you’ve already connected or chatted with."
            name="Contact Nodes"
            onOpenProfile={openUserProfile}
            users={networkDirectory.contacts}
          />

          <div className="overlay-delimiter-line" />

          <UserSection
            className="network-discovered-section"
            description="Nodes discovered through shared groups or network activity who you haven’t started a chat with yet."
            name="Discovered Nodes"
            onOpenProfile={openUserProfile}
            users={networkDirectory.discoveredUsers}
          />
        </div>
      </div>
    </div>
  );
}

interface UserSectionProps {
  className: string;
  name: string;
  description: string;
  users: PublicUserData[];
  onOpenProfile: (user: PublicUserData) => void;
}

function UserSection({
  className,
  name,
  description,
  users,
  onOpenProfile,
}: UserSectionProps) {
  return (
    <section className={className}>
      <p className="network-section-name">{name}</p>
      <span className="network-section-desc">{description}</span>

      <ul className="network-section-list">
        {users.map((user) => (
          <li className="network-user-entry" key={user.nodeId}>
            <span
              aria-hidden="true"
              className="network-user-avatar avatar"
              style={
                user.avatarPath === ""
                  ? { backgroundColor: "white" }
                  : {
                      backgroundImage: `url(${user.avatarPath})`,
                      backgroundPosition: "center",
                      backgroundSize: "cover",
                    }
              }
            />

            <button
              className="network-name-button"
              onClick={() => onOpenProfile(user)}
              type="button"
            >
              {user.name}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
