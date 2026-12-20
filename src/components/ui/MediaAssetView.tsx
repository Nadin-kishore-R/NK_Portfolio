import React, { useEffect, useState } from 'react';
import { MdPlayCircle, MdBrokenImage, MdVideocam } from 'react-icons/md';
import type { MediaAsset } from '../../types/content';
import { mediaService, formatFileSize } from '../../services/mediaStore';

interface MediaImageProps {
  asset: MediaAsset;
  alt?: string;
  className?: string;
  onResolved?: (assetId: string, url: string) => void;
  onClick?: (resolvedUrl: string) => void;
}

/**
 * Renders a MediaAsset image, resolving Firebase RTDB stored images lazily
 * with IndexedDB caching and a clean loading/error state.
 */
export function MediaImage({
  asset,
  alt,
  className = 'w-full h-full object-cover',
  onResolved,
  onClick,
}: MediaImageProps) {
  const [src, setSrc] = useState<string | null>(asset.url ?? null);
  const [loading, setLoading] = useState<boolean>(!asset.url && asset.storage === 'rtdb');
  const [error, setError] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    if (asset.url) {
      setSrc(asset.url);
      setLoading(false);
      setError(false);
      onResolved?.(asset.id, asset.url);
      return;
    }

    setLoading(true);
    setError(false);
    mediaService
      .resolveMediaUrl(asset)
      .then((resolved) => {
        if (!active) return;
        if (resolved) {
          setSrc(resolved);
          onResolved?.(asset.id, resolved);
        } else {
          setError(true);
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [asset.id, asset.url, asset.storage]);

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-800/30 animate-pulse">
        <span className="text-[11px] font-medium text-slate-400">Loading…</span>
      </div>
    );
  }

  if (error || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-800/30 text-slate-400 gap-1">
        <MdBrokenImage size={22} />
        <span className="text-[10px]">Preview unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt ?? asset.name}
      loading="lazy"
      decoding="async"
      className={className}
      onClick={onClick ? () => onClick(src) : undefined}
    />
  );
}

interface MediaVideoPlayerProps {
  asset: MediaAsset;
  autoLoad?: boolean;
  isDark?: boolean;
}

/**
 * Embedded HTML5 video player supporting MP4 / WebM stored in Firebase RTDB
 * (loaded on demand with chunk progress) or external direct URLs.
 */
export function MediaVideoPlayer({
  asset,
  autoLoad = false,
  isDark = true,
}: MediaVideoPlayerProps) {
  const [src, setSrc] = useState<string | null>(
    asset.storage === 'external' || asset.storage === 'inline' ? asset.url ?? null : null
  );
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const loadVideo = React.useCallback(async () => {
    if (src || loading) return;
    setLoading(true);
    setError(null);
    setProgress(5);
    try {
      const resolved = await mediaService.resolveMediaUrl(asset, (pct) => {
        setProgress(pct);
      });
      if (!resolved) {
        setError('Unable to load video. It may have been removed.');
      } else {
        setSrc(resolved);
      }
    } catch {
      setError('Failed to load video stream.');
    } finally {
      setLoading(false);
    }
  }, [asset, src, loading]);

  useEffect(() => {
    if (autoLoad && !src && asset.storage === 'rtdb') {
      loadVideo();
    }
  }, [autoLoad, src, asset.storage, loadVideo]);

  if (src) {
    return (
      <div className="rounded-xl overflow-hidden border border-white/15 bg-black shadow-lg">
        <video
          src={src}
          controls
          playsInline
          preload="metadata"
          className="w-full max-h-[380px] object-contain bg-black"
        >
          Your browser does not support embedded MP4/WebM video playback.
        </video>
        <div
          className="px-3 py-2 flex items-center justify-between text-xs border-t border-white/10"
          style={{
            background: isDark ? 'rgba(15,23,42,0.92)' : 'rgba(15,23,42,0.88)',
            color: '#e2e8f0',
          }}
        >
          <span className="truncate font-medium flex items-center gap-1.5">
            <MdVideocam size={15} className="text-sky-400 flex-shrink-0" />
            {asset.name}
          </span>
          {asset.size ? (
            <span className="text-slate-400 flex-shrink-0 ml-2">{formatFileSize(asset.size)}</span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className="rounded-xl border border-white/15 p-5 flex flex-col items-center justify-center gap-3 text-center aspect-video"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, rgba(15,23,42,0.95), rgba(30,41,59,0.9))'
          : 'linear-gradient(135deg, rgba(15,23,42,0.88), rgba(14,116,144,0.82))',
      }}
    >
      {loading ? (
        <div className="w-full max-w-xs space-y-2">
          <p className="text-xs font-semibold text-white">Loading video… {progress}%</p>
          <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-300 truncate">{asset.name}</p>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={loadVideo}
            className="flex flex-col items-center gap-2 text-white hover:scale-105 transition-transform cursor-pointer"
          >
            <MdPlayCircle size={52} className="text-sky-400 drop-shadow-lg" />
            <span className="text-sm font-semibold">Click to Load &amp; Play Video</span>
          </button>
          <p className="text-xs text-slate-300 truncate max-w-full px-2">
            {asset.name}
            {asset.size ? ` · ${formatFileSize(asset.size)}` : ''}
          </p>
          {error && <p className="text-xs text-red-300 font-medium">{error}</p>}
        </>
      )}
    </div>
  );
}
