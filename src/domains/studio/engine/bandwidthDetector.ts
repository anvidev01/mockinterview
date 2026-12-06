export interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

export interface NavigatorWithConnection {
  connection?: NetworkInformationLike;
  mozConnection?: NetworkInformationLike;
  webkitConnection?: NetworkInformationLike;
}

export interface BandwidthState {
  saveDataFlag: boolean;
  effectiveType: string | null;
  downlinkMbps: number | null;
  autoDetectedLowBandwidth: boolean;
  manualDataSaver: boolean;
  isLowBandwidth: boolean;
  statusNotice: string | null;
}

export const DATA_SAVER_ACTIVE_NOTICE =
  'Data-Saver Mode active: camera and avatar paused';

const CONSTRAINED_EFFECTIVE_TYPES = new Set(['slow-2g', '2g', '3g']);

export function getNetworkConnection(
  nav?: NavigatorWithConnection | null
): NetworkInformationLike | null {
  const target =
    nav ??
    (typeof navigator !== 'undefined'
      ? (navigator as unknown as NavigatorWithConnection)
      : null);
  if (!target) {
    return null;
  }
  return target.connection ?? target.mozConnection ?? target.webkitConnection ?? null;
}

export function detectBandwidthState(
  manualDataSaver: boolean,
  nav?: NavigatorWithConnection | null
): BandwidthState {
  const conn = getNetworkConnection(nav);
  const saveDataFlag = Boolean(conn?.saveData);
  const effectiveType = typeof conn?.effectiveType === 'string' ? conn.effectiveType : null;
  const downlinkMbps = typeof conn?.downlink === 'number' ? conn.downlink : null;

  const isConstrainedType =
    effectiveType !== null && CONSTRAINED_EFFECTIVE_TYPES.has(effectiveType.toLowerCase());
  const isSlowDownlink = downlinkMbps !== null && downlinkMbps > 0 && downlinkMbps < 1.2;

  const autoDetectedLowBandwidth = saveDataFlag || isConstrainedType || isSlowDownlink;
  const isLowBandwidth = manualDataSaver || autoDetectedLowBandwidth;

  return {
    saveDataFlag,
    effectiveType,
    downlinkMbps,
    autoDetectedLowBandwidth,
    manualDataSaver,
    isLowBandwidth,
    statusNotice: isLowBandwidth ? DATA_SAVER_ACTIVE_NOTICE : null,
  };
}

export function subscribeBandwidthChanges(onChange: () => void): () => void {
  const conn = getNetworkConnection();
  if (!conn || typeof conn.addEventListener !== 'function') {
    return () => undefined;
  }
  conn.addEventListener('change', onChange);
  return () => {
    conn.removeEventListener?.('change', onChange);
  };
}
