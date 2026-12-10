export interface VersionData {
  appVersion: string;
  docsLink: string;
}

export interface ThemeSettings {
  textColor: string;
  backgroundColor: string;
  accentColor: string;
  surfaceColor: string;
}

export interface AppSettings {
  chatPreviewLength: number;
  searchType: SearchType;
  theme: ThemeSettings;
}

export type IconName =
  | "menu"
  | "search"
  | "send"
  | "profile"
  | "network"
  | "saved"
  | "back"
  | "settings"
  | "edit"
  | "check"
  | "clear"
  | "reset"
  | "relays"
  | "connection";

export interface IconProps {
  name: IconName;
  size?: number;
}

export interface Message {
  publicId: number;
  text: string;
  date: string;
  senderId: string;
  image?: string;
}

export interface DirectChat {
  chatType: "chat";
  userId: string;
  publicId: number;
  messages: Message[];
}

export interface GroupChat {
  chatType: "group";
  userIds: string[];
  publicId: number;
  name: string;
  avatarPath: string;
  messages: Message[];
}

export type Chat = DirectChat | GroupChat;
export type ChatsData = Chat[];

export interface PublicUserData {
  nodeId: string;
  publicKey: string;
  name: string;
  desc: string;
  avatarPath: string;
}

export interface UserData {
  publicData: PublicUserData;
}

export interface PublicRelayData {
  nodeId: string;
  publicKey: string;
  desc: string;
}

export interface RelayData {
  publicData: PublicRelayData;
  isGlobal: boolean;
  chatIds: number[];
}

export interface NetworkDirectory {
  me: UserData;
  contacts: PublicUserData[];
  discoveredUsers: PublicUserData[];
  relays: RelayData[];
}

export type EditablePublicUserField = "name" | "desc";

export type UpdatePublicUserField = <K extends EditablePublicUserField>(
  field: K,
  value: PublicUserData[K],
) => void;

export type OverlayRoute =
  | { type: "profile" }
  | { type: "network" }
  | { type: "settings" }
  | { type: "otherProfile"; profile: PublicUserData }
  | { type: "relayProfile"; relay: RelayData }
  | { type: "groupProfile"; publicId: number };

export type OverlayPanel = OverlayRoute["type"] | null;

export type SearchType = "plain" | "regex";
