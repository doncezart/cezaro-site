export type SimpleIcon = {
  id: string;
  type: 'simple';
  icon: string;
  label: string;
  badge?: number;
  target: string;       // internal route or external URL
  external?: boolean;   // if true, opens in _blank
};

export type GridFolderIcon = {
  id: string;
  type: 'grid-folder';
  icon: string;
  label: string;
  badge?: number;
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
  children: ListFolderItem[];
};

export type DesktopIcon = SimpleIcon | GridFolderIcon | ListFolderIcon;
