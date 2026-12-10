import { useEffect, useState } from "react";

import Network from "./components/overlays/network.tsx";
import ProfileView from "./components/overlays/profile.tsx";
import Settings from "./components/overlays/settings.tsx";
import Workspace from "./components/workspace/workspace.tsx";
import GroupView from "./components/overlays/group-view.tsx";

import type {
  AppSettings,
  ChatsData,
  EditablePublicUserField,
  NetworkDirectory,
  OverlayRoute,
  PublicUserData,
  RelayData,
  VersionData,
} from "./types.ts";

import "./App.css";

const TMP_NETWORK_DIRECTORY: NetworkDirectory = {
  me: {
    publicData: {
      nodeId: "heim:demo-node-1",
      publicKey: "demo-public-key-1",
      name: "Demo User",
      desc: "Local demo profile",
      avatarPath: "",
    },
  },

  contacts: [
    {
      nodeId: "heim:demo-node-2",
      publicKey: "demo-public-key-2",
      name: "Demo Contact A",
      desc: "Sample contact",
      avatarPath: "",
    },
    {
      nodeId: "heim:demo-node-3",
      publicKey: "demo-public-key-3",
      name: "Demo Contact B",
      desc: "Sample contact",
      avatarPath: "",
    },
  ],

  discoveredUsers: [
    {
      nodeId: "heim:demo-node-4",
      publicKey: "demo-public-key-4",
      name: "Demo Contact C",
      desc: "Sample discovered node",
      avatarPath: "",
    },
  ],

  relays: [
    {
      publicData: {
        nodeId: "heim:demo-node-5",
        publicKey: "demo-public-key-5",
        desc: "Demo Global Relay",
      },
      isGlobal: true,
      chatIds: [],
    },
    {
      publicData: {
        nodeId: "heim:demo-node-6",
        publicKey: "demo-public-key-6",
        desc: "Demo Group Relay",
      },
      isGlobal: false,
      chatIds: [41552, 42121],
    },
  ],
};

const TMP_VERSION_DATA: VersionData = {
  appVersion: "0.0.0",
  docsLink: "https://en.wikipedia.org/wiki/Signal_Protocol",
};

const TMP_APP_SETTINGS: AppSettings = {
  searchType: "plain",
  chatPreviewLength: 25,

  theme: {
    textColor: "#ffffff",
    backgroundColor: "#1c1a1c",
    accentColor: "#7c6cff",
    surfaceColor: "#FFFFFF1A",
  },
};

const TMP_CHATS_DATA: ChatsData = [
  {
    chatType: "chat",
    userId: "heim:demo-node-2",
    publicId: 31420,

    messages: [
      {
        publicId: 100001,
        text: "Hi",
        date: "2026-08-28T16:20:00Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 100002,
        text: "Yo, what's up?",
        date: "2026-08-28T16:21:13Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 100003,
        text: "Can you see the sample conversation?",
        date: "2026-08-28T16:22:41Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 100004,
        text: "Yes, the sample messages are visible.",
        date: "2026-08-28T16:23:19Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 100005,
        text: "Try opening the conversation search.",
        date: "2026-08-28T16:24:02Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 100006,
        text: "I can see the search field.",
        date: "2026-08-28T16:25:44Z",
        senderId: "heim:demo-node-1",
      },
    ],
  },

  {
    chatType: "chat",
    userId: "heim:demo-node-3",
    publicId: 42121,

    messages: [
      {
        publicId: 200001,
        text: "How r u?",
        date: "2026-08-29T09:10:32Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 200002,
        text: "Fine, as usual. And u?",
        date: "2026-08-29T09:11:32Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 200003,
        text: "I'm ok, just working on Heimdall.",
        date: "2026-08-29T09:12:10Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 200004,
        text: "Still working on the desktop client?",
        date: "2026-08-29T09:13:48Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 200005,
        text: "Yeah. I'm implementing global message search right now.",
        date: "2026-08-29T09:15:07Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 200006,
        text: "Nice. Search is one of those things that looks simple until it isn't.",
        date: "2026-08-29T09:16:22Z",
        senderId: "heim:demo-node-3",
      },
    ],
  },

  {
    chatType: "group",
    userIds: [
      "heim:demo-node-1",
      "heim:demo-node-2",
      "heim:demo-node-3",
      "heim:demo-node-4",
    ],
    publicId: 41552,
    name: "Demo Group",
    avatarPath: "",

    messages: [
      {
        publicId: 300001,
        text: "What's up guys?",
        date: "2026-08-29T10:00:00Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300002,
        text: "Nothing, just hanging out.",
        date: "2026-08-29T10:00:31Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 300003,
        text: "Same, nothing special.",
        date: "2026-08-29T10:01:12Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 300004,
        text: "I'm trying a new build.",
        date: "2026-08-29T10:02:04Z",
        senderId: "heim:demo-node-4",
      },
      {
        publicId: 300005,
        text: "For what?",
        date: "2026-08-29T10:02:19Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300006,
        text: "The chat workspace. I am checking the layout.",
        date: "2026-08-29T10:03:01Z",
        senderId: "heim:demo-node-4",
      },
      {
        publicId: 300007,
        text: "Can you see the sample message previews?",
        date: "2026-08-29T10:03:46Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 300008,
        text: "Yes, I am checking the preview length.",
        date: "2026-08-29T10:04:22Z",
        senderId: "heim:demo-node-4",
      },
      {
        publicId: 300009,
        text: "Try adjusting it under Settings.",
        date: "2026-08-29T10:05:03Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 300010,
        text: "That changes the amount of text shown in each row.",
        date: "2026-08-29T10:05:42Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300011,
        text: "Anyway, how is Heimdall going?",
        date: "2026-08-29T10:06:35Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 300012,
        text: "Pretty good. The workspace UI is getting close to what I want.",
        date: "2026-08-29T10:07:13Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300013,
        text: "Does search work already?",
        date: "2026-08-29T10:07:51Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 300014,
        text: "I'm implementing it now. Global search should scan chat names and every message.",
        date: "2026-08-29T10:08:34Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300015,
        text: "And local search?",
        date: "2026-08-29T10:09:03Z",
        senderId: "heim:demo-node-4",
      },
      {
        publicId: 300016,
        text: "Local search only searches messages inside the active chat.",
        date: "2026-08-29T10:09:27Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300017,
        text: "Regex too?",
        date: "2026-08-29T10:10:18Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 300018,
        text: "Yeah. Plain search by default, regex can be enabled in settings.",
        date: "2026-08-29T10:10:57Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300019,
        text: "That's actually useful for logs and technical conversations.",
        date: "2026-08-29T10:11:35Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 300020,
        text: "Exactly.",
        date: "2026-08-29T10:11:48Z",
        senderId: "heim:demo-node-1",
      },

      // Search "TARGET" to test opening a result
      // and scrolling this exact message into the center.
      {
        publicId: 300021,
        text: "TARGET: this message should be centered when opened from search results.",
        date: "2026-08-29T10:12:20Z",
        senderId: "heim:demo-node-4",
      },

      {
        publicId: 300022,
        text: "Did it scroll correctly?",
        date: "2026-08-29T10:12:55Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 300023,
        text: "We need enough messages after it to verify true centering.",
        date: "2026-08-29T10:13:31Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300024,
        text: "Otherwise it will just stop at the bottom and look centered by accident.",
        date: "2026-08-29T10:14:18Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 300025,
        text: "Good point.",
        date: "2026-08-29T10:14:47Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 300026,
        text: "Adding some more conversation below the target.",
        date: "2026-08-29T10:15:20Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300027,
        text: "What database are you planning to use?",
        date: "2026-08-29T10:16:02Z",
        senderId: "heim:demo-node-4",
      },
      {
        publicId: 300028,
        text: "Probably SQLite locally.",
        date: "2026-08-29T10:16:33Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300029,
        text: "That would make full-text search pretty straightforward later.",
        date: "2026-08-29T10:17:06Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 300030,
        text: "Yeah, frontend search is temporary while the backend is still being built.",
        date: "2026-08-29T10:17:59Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300031,
        text: "Are messages going to be encrypted at rest too?",
        date: "2026-08-29T10:18:44Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 300032,
        text: "That's still something I need to design properly.",
        date: "2026-08-29T10:19:21Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300033,
        text: "Makes sense.",
        date: "2026-08-29T10:19:48Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 300034,
        text: "The UI already feels much better than the first version.",
        date: "2026-08-29T10:20:17Z",
        senderId: "heim:demo-node-4",
      },
      {
        publicId: 300035,
        text: "Still a lot to clean up.",
        date: "2026-08-29T10:21:06Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300036,
        text: "That's every software project.",
        date: "2026-08-29T10:21:33Z",
        senderId: "heim:demo-node-2",
      },
      {
        publicId: 300037,
        text: "True.",
        date: "2026-08-29T10:21:58Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300038,
        text: "I'll test search once you're done.",
        date: "2026-08-29T10:22:41Z",
        senderId: "heim:demo-node-3",
      },
      {
        publicId: 300039,
        text: "Try searching for TARGET first.",
        date: "2026-08-29T10:23:09Z",
        senderId: "heim:demo-node-1",
      },
      {
        publicId: 300040,
        text: "Got it.",
        date: "2026-08-29T10:23:26Z",
        senderId: "heim:demo-node-3",
      },
    ],
  },
];

export default function App() {
  const [overlayStack, setOverlayStack] = useState<OverlayRoute[]>([]);
  const [networkDirectory, setNetworkDirectory] = useState<NetworkDirectory>(
    TMP_NETWORK_DIRECTORY,
  );
  const [appSettings, setAppSettings] = useState<AppSettings>(TMP_APP_SETTINGS);
  const [chatsData] = useState<ChatsData>(TMP_CHATS_DATA);

  const currentOverlay = overlayStack.at(-1) ?? null;

  function getOverlayKey(overlay: OverlayRoute): string {
    switch (overlay.type) {
      case "profile":
      case "network":
      case "settings":
        return overlay.type;

      case "otherProfile":
        return `${overlay.type}:${overlay.profile.nodeId}`;

      case "relayProfile":
        return `${overlay.type}:${overlay.relay.publicData.nodeId}`;

      case "groupProfile":
        return `${overlay.type}:${overlay.publicId}`;
    }
  }

  function openOverlay(overlay: OverlayRoute) {
    setOverlayStack((prev) => {
      const overlayKey = getOverlayKey(overlay);

      return [
        ...prev.filter((item) => getOverlayKey(item) !== overlayKey),
        overlay,
      ];
    });
  }

  function closeOverlay() {
    setOverlayStack((prev) => prev.slice(0, -1));
  }

  function openProfile() {
    openOverlay({ type: "profile" });
  }

  function openNetwork() {
    openOverlay({ type: "network" });
  }

  function openSettings() {
    openOverlay({ type: "settings" });
  }

  function openUserProfile(profile: PublicUserData) {
    openOverlay({ type: "otherProfile", profile });
  }

  function openRelayProfile(relay: RelayData) {
    openOverlay({ type: "relayProfile", relay });
  }

  function openGroupProfile(publicId: number) {
    openOverlay({ type: "groupProfile", publicId });
  }

  function updatePublicUserData<K extends EditablePublicUserField>(
    field: K,
    value: PublicUserData[K],
  ) {
    setNetworkDirectory((directory) => ({
      ...directory,
      me: {
        ...directory.me,
        publicData: {
          ...directory.me.publicData,
          [field]: value,
        },
      },
    }));
  }

  useEffect(() => {
    const root = document.documentElement;

    root.style.setProperty("--color-text", appSettings.theme.textColor);
    root.style.setProperty(
      "--color-background",
      appSettings.theme.backgroundColor,
    );
    root.style.setProperty("--color-accent", appSettings.theme.accentColor);
    root.style.setProperty("--color-surface", appSettings.theme.surfaceColor);
  }, [appSettings.theme]);

  return (
    <>
      <Workspace
        appSettings={appSettings}
        chatsData={chatsData}
        closeOverlay={closeOverlay}
        hasActiveOverlay={currentOverlay !== null}
        networkDirectory={networkDirectory}
        openNetwork={openNetwork}
        openProfile={openProfile}
        openSettings={openSettings}
        openUserProfile={openUserProfile}
        openGroupProfile={openGroupProfile}
        versionData={TMP_VERSION_DATA}
      />

      {currentOverlay?.type === "profile" && (
        <ProfileView
          chatsData={chatsData}
          closeOverlay={closeOverlay}
          networkDirectory={networkDirectory}
          onUpdateProfile={updatePublicUserData}
          openGroupProfile={openGroupProfile}
          openRelayProfile={openRelayProfile}
          profile={networkDirectory.me.publicData}
          profileType="user"
        />
      )}

      {currentOverlay?.type === "network" && (
        <Network
          closeOverlay={closeOverlay}
          networkDirectory={networkDirectory}
          openRelayProfile={openRelayProfile}
          openUserProfile={openUserProfile}
        />
      )}

      {currentOverlay?.type === "otherProfile" && (
        <ProfileView
          chatsData={chatsData}
          closeOverlay={closeOverlay}
          networkDirectory={networkDirectory}
          openGroupProfile={openGroupProfile}
          openRelayProfile={openRelayProfile}
          profile={currentOverlay.profile}
          profileType="user"
        />
      )}

      {currentOverlay?.type === "relayProfile" && (
        <ProfileView
          chatsData={chatsData}
          closeOverlay={closeOverlay}
          networkDirectory={networkDirectory}
          openGroupProfile={openGroupProfile}
          openUserProfile={openUserProfile}
          profileType="relay"
          relayProfile={currentOverlay.relay}
        />
      )}

      {currentOverlay?.type === "groupProfile" && (
        <GroupView
          chatsData={chatsData}
          closeOverlay={closeOverlay}
          groupId={currentOverlay.publicId}
          networkDirectory={networkDirectory}
          openProfile={openProfile}
          openRelayProfile={openRelayProfile}
          openUserProfile={openUserProfile}
        />
      )}

      {currentOverlay?.type === "settings" && (
        <Settings
          appSettings={appSettings}
          closeOverlay={closeOverlay}
          setAppSettings={setAppSettings}
        />
      )}
    </>
  );
}
