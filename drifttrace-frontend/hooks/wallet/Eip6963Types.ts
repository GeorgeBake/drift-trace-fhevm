export interface Eip6963ProviderInfo {
  rdns: string;
  uuid: string;
  name: string;
  icon: string;
}

export interface Eip6963ProviderDetail {
  info: Eip6963ProviderInfo;
  provider: unknown; // Eip1193Provider
}

export interface Eip6963AnnounceProviderEvent extends Event {
  detail: Eip6963ProviderDetail;
}




