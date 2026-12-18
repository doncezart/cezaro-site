/** Which column of the desktop an icon sits in. Phones show the left group first. */
export type DesktopSide = 'left' | 'right';

export type SimpleIcon = {
  id: string;
  type: 'simple';
  icon: string;
  label: string;
  badge?: number;
  target: string;       // internal route or external URL
  external?: boolean;   // if true, opens in _blank
  description?: string; // shown in folders, and on hover on the desktop
  side?: DesktopSide;   // top-level icons only; defaults to 'left'
  bgColor?: string;     // tile background color
  iconColor?: string;   // icon tint override (defaults to white)
};

export type GridFolderIcon = {
  id: string;
  type: 'grid-folder';
  icon: string;
  label: string;
  badge?: number;
  side?: DesktopSide;
  bgColor?: string;
  children: SimpleIcon[];
};

export type ListFolderItem = {
  icon: string;
  title: string;
  subtitle?: string;
  url: string;
};

export type ListFolderIcon = {
  id: string;
  type: 'list-folder';
  icon: string;
  label: string;
  badge?: number;
  side?: DesktopSide;
  bgColor?: string;
  children: ListFolderItem[];
};

export type DesktopIcon = SimpleIcon | GridFolderIcon | ListFolderIcon;

/** Card style for a site in the "My websites & projects" menu. */
export type WebsiteTheme = 'doncezart' | 'designerultau' | 'pandami' | 'cameretrafic' | 'umami' | 'plain';

export type Website = {
  id: string;
  name: string;
  url: string;
  description: string;
  theme: WebsiteTheme;
  hidden?: boolean;     // kept in the list but not shown, e.g. while a domain is down
};
